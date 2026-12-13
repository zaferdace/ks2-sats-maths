import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInAnonymously, signInWithPopup, signOut } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDocFromServer, getFirestore, onSnapshot, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { receipts, type Link } from './links';
import type { Profile, StoreData } from '../store/model';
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

export const login = () => signInWithPopup(auth, new GoogleAuthProvider().setCustomParameters({ prompt: 'select_account' }));
export const logout = () => signOut(auth);
export interface Parent { uid: string; email: string }
export interface Share { owner: string; from: string; email: string }
export interface Child extends Link { name: string; connected: boolean; at: number }
type Fail = () => void;

const childRef = ({ owner, child }: Link) => doc(db, 'homes', owner, 'children', child);
const itemsRef = (link: Link) => link.child === 'legacy'
  ? collection(db, 'reports', link.profile, 'items') : collection(childRef(link), 'items');

export function watchChildren(owner: string, next: (children: Child[]) => void, fail: Fail) {
  return onSnapshot(collection(db, 'homes', owner, 'children'), { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    next(snap.docs.map(row => {
      const { name, profile, device, linkedAt } = row.data();
      return { owner, child: row.id, profile, name, connected: !!device, at: linkedAt.toMillis() };
    }).sort((a, b) => b.at - a.at));
  }, fail);
}

export function watchShares(parent: Parent, incoming: boolean, next: (shares: Share[]) => void, fail: Fail) {
  const list = incoming ? collection(db, 'inboxes', parent.email.toLowerCase(), 'homes')
    : collection(db, 'homes', parent.uid, 'viewers');
  return onSnapshot(list, { includeMetadataChanges: true }, snap => {
    if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) next(snap.docs.map(row => row.data() as Share));
  }, fail);
}

// Only the family owner can grant or revoke report access. The inbox is for
// discovery by the recipient. Rules check the owner's viewer record on every read.
export async function shareWith(parent: Parent, address: string, enable: boolean) {
  const email = address.trim().toLowerCase();
  if (!/^[^/\s@]+@[^/\s@]+\.[^/\s@]+$/.test(email) || email === parent.email.toLowerCase()) throw new Error('Invalid recipient');
  const batch = writeBatch(db);
  const viewer = doc(db, 'homes', parent.uid, 'viewers', email);
  const inbox = doc(db, 'inboxes', email, 'homes', parent.uid);
  for (const ref of [viewer, inbox]) {
    if (enable) batch.set(ref, { owner: parent.uid, email, from: parent.email });
    else batch.delete(ref);
  }
  await batch.commit();
}

const access = doc(db, 'family/access');
const pointer = doc(db, 'family/legacy');

// v4 used a single private path. Only the original verified account may bind
// its existing report to its own family. No copy, delete or tablet re-pair.
export function watchLegacy(owner: string, own: boolean, next: (child: Child | null) => void, fail: Fail) {
  let live = true;
  const stop = onSnapshot(own ? access : pointer, { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    const data = snap.data();
    if (!data?.profile || (!own && data.owner !== owner)) return next(null);
    const profile = data.profile as string;
    next({ owner, profile, child: 'legacy', name: 'Original profile', connected: true, at: 0 });
    if (own) void getDocFromServer(pointer).then(current => {
      if (live && (current.data()?.owner !== owner || current.data()?.profile !== profile)) {
        return setDoc(pointer, { owner, profile });
      }
    }).catch(() => { if (live) fail(); });
  }, error => {
    // Ordinary new families have no permission on the private v4 documents.
    if (error.code === 'permission-denied') next(null);
    else fail();
  });
  return () => { live = false; stop(); };
}

export function disconnect(child: Child) {
  return child.child === 'legacy' ? setDoc(access, { device: '', profile: '' })
    : updateDoc(childRef(child), { device: '' });
}

export async function invite(owner: string) {
  const code = newCode();
  await setDoc(doc(db, 'tickets', code), { owner, issuedAt: serverTimestamp() });
  return code;
}
export const cancelInvite = (code: string) => deleteDoc(doc(db, 'tickets', code));

export async function pair(profile: Profile, code: string): Promise<Link> {
  if (!validCode(code) || !validId(profile.id) || !navigator.onLine) throw new Error('Invalid link');
  await auth.authStateReady();
  const existing = auth.currentUser;
  if (existing && !existing.isAnonymous) throw new Error('Parent signed in');
  const user = existing ?? (await signInAnonymously(auth)).user;
  try {
    const ticket = doc(db, 'tickets', code);
    const owner = (await getDocFromServer(ticket)).data()?.owner;
    if (!owner || !validId(owner)) throw new Error('Unknown family');
    const link = { owner, child: code, profile: profile.id };
    const batch = writeBatch(db);
    batch.set(childRef(link), { profile: profile.id, device: user.uid, name: profile.name, linkedAt: serverTimestamp() });
    batch.delete(ticket);
    await batch.commit();
    return link;
  } catch (error) {
    // An invalid code for a sibling must never log out an already linked iPad.
    if (!existing) await logout();
    throw error;
  }
}

export function watchReport(link: Link, next: (report: Report | null, at: number) => void, fail: () => void) {
  return onSnapshot(itemsRef(link), { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache) return;
    try {
      const items = new Map<string, string>();
      let at = 0;
      for (const item of snap.docs) {
        const { json, updatedAt } = item.data();
        items.set(item.id, json);
        at = Math.max(at, updatedAt.toMillis());
      }
      next(readReport(items, link.profile), at);
    } catch { fail(); }
  }, fail);
}

async function digest(json: string) {
  const bytes = new TextEncoder().encode(json);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return btoa(String.fromCharCode(...new Uint8Array(hash)));
}

// Only record fingerprints after the server acknowledges the batch. Unsent results
// stay in the existing local store and are retried even after closing the app offline.
export async function publish(data: StoreData, link: Link, active: () => boolean) {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user?.isAnonymous) throw new Error('Link lost');
  const items = reportItems(data, link.profile);
  const receiptKey = receipts(link);
  let sent = new Map<string, string>();
  try { sent = new Map(JSON.parse(localStorage.getItem(receiptKey) ?? '[]')); } catch { /* resend */ }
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
      const fields = { json, updatedAt: serverTimestamp() };
      batch.set(doc(itemsRef(link), key), link.child === 'legacy' ? fields : { ...fields, profile: link.profile });
    }
    await batch.commit();
    if (!active()) return;
    for (const [key, , hash] of chunk) sent.set(key, hash);
    localStorage.setItem(receiptKey, JSON.stringify([...sent]));
  }
}
