import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInAnonymously, signInWithPopup, signOut } from 'firebase/auth';
import { collection, connectFirestoreEmulator, doc, getFirestore, onSnapshot, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore';
import type { StoreData } from '../store/model';
import { newCode, readReport, reportItems, validCode, validId, type Report } from './report';

const demo = import.meta.env.DEV && import.meta.env.VITE_FAMILY_DEMO === 'true';
// Public web app identifiers. Firestore rules enforce the private account and device checks.
const app = initializeApp(demo ? { projectId: 'demo-sats-family', apiKey: 'demo-key', authDomain: 'localhost' } : {
  apiKey: 'AIzaSyAdLc31O3YjuQqJkWok8rGExmuen4gF9RY',
  authDomain: 'mert-sats-2027.firebaseapp.com',
  projectId: 'mert-sats-2027',
  appId: '1:593223048783:web:7032bcc84d59ca96f9d43a',
}, 'family');
export const auth = getAuth(app);
const db = getFirestore(app);
if (demo) {
  connectAuthEmulator(auth, 'http://127.0.0.1:18999');
  connectFirestoreEmulator(db, '127.0.0.1', 18888);
}

const access = doc(db, 'family/access');
export const login = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logout = () => signOut(auth);
export const invite = () => setDoc(access, { device: '', profile: '', code: newCode(), issuedAt: serverTimestamp() });
export const revoke = () => setDoc(access, { device: '', profile: '' });

export interface LinkState {
  profile?: string;
  code?: string;
  expiry?: number;
}

export function watchLink(next: (link: LinkState) => void, fail: () => void) {
  return onSnapshot(access, { includeMetadataChanges: true }, snap => {
    // Never show a locally queued invite or another session's cached result.
    if (snap.metadata.hasPendingWrites || snap.metadata.fromCache) return;
    const data = snap.data();
    next({ profile: data?.profile, code: data?.code, expiry: data?.issuedAt?.toMillis() + 600000 });
  }, fail);
}

export function watchReport(id: string, next: (report: Report | null, at: number) => void, fail: () => void) {
  return onSnapshot(collection(db, 'reports', id, 'items'), { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache) return;
    try {
      const items = new Map<string, string>();
      let at = 0;
      for (const item of snap.docs) {
        const { json, updatedAt } = item.data();
        items.set(item.id, json);
        at = Math.max(at, updatedAt.toMillis());
      }
      next(readReport(items, id), at);
    } catch { fail(); }
  }, fail);
}

export async function pair(profile: string, proof: string) {
  if (!validCode(proof) || !validId(profile) || !navigator.onLine) throw new Error('Invalid link');
  await auth.authStateReady();
  if (auth.currentUser && !auth.currentUser.isAnonymous) throw new Error('Parent signed in');
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  try {
    await setDoc(access, { device: user.uid, profile, proof });
  } catch (error) {
    // A mistyped code must not trap an unpaired phone in practice mode.
    await logout();
    throw error;
  }
}

async function digest(json: string) {
  const bytes = new TextEncoder().encode(json);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return btoa(String.fromCharCode(...new Uint8Array(hash)));
}

// Only record fingerprints after the server acknowledges the batch. Unsent results
// stay in the existing local store and are retried even after closing the app offline.
export const receipts = 'sats-family/sent-v1';
export async function publish(data: StoreData, id: string, active: () => boolean) {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user?.isAnonymous) throw new Error('Link lost');
  const items = reportItems(data, id);
  let sent = new Map<string, string>();
  try { sent = new Map(JSON.parse(localStorage.getItem(receipts) ?? '[]')); } catch { /* resend */ }
  const pending: [string, string, string][] = [];
  for (const [key, json] of items) {
    const hash = await digest(json);
    if (sent.get(key) !== hash) pending.push([key, json, hash]);
  }
  for (let start = 0; start < pending.length; start += 8) {
    if (!active() || auth.currentUser !== user) return;
    const batch = writeBatch(db);
    const chunk = pending.slice(start, start + 8);
    for (const [key, json] of chunk) {
      batch.set(doc(db, 'reports', id, 'items', key), { json, updatedAt: serverTimestamp() });
    }
    await batch.commit();
    if (!active()) return;
    for (const [key, , hash] of chunk) sent.set(key, hash);
    localStorage.setItem(receipts, JSON.stringify([...sent]));
  }
}
