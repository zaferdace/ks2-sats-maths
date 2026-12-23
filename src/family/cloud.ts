import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth, GoogleAuthProvider, signInAnonymously, signInWithPopup, signOut } from 'firebase/auth';
import { collection, connectFirestoreEmulator, deleteDoc, doc, getDocFromServer, getFirestore, onSnapshot, runTransaction, serverTimestamp, setDoc, updateDoc, writeBatch } from 'firebase/firestore';
import { receipts, type Link } from './links';
import type { Profile, StoreData } from '../store/model';
import { combineReports, newCode, readReport, reportItems, validCode, validId, type Report } from './report';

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
export interface Child extends Link { name: string; connected: boolean; at: number; sync?: boolean }
export interface LinkedDevice extends Child { source: string; code: string }
type Fail = () => void;

const childRef = ({ owner, child }: Link) => doc(db, 'homes', owner, 'children', child);
const deviceRef = (link: Link, uid: string) => doc(childRef(link), 'devices', uid);
const itemsRef = (link: Link) => link.child === 'legacy'
  ? collection(db, 'reports', link.profile, 'items') : collection(link.source ? deviceRef(link, link.source) : childRef(link), 'items');

export function watchChildren(owner: string, next: (children: Child[]) => void, fail: Fail) {
  return onSnapshot(collection(db, 'homes', owner, 'children'), { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    next(snap.docs.map(row => {
      const { name, profile, device, sync, linkedAt } = row.data();
      return { owner, child: row.id, profile, name, sync, connected: !!device, at: linkedAt.toMillis() };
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

export async function invite(owner: string, child?: Child) {
  const code = newCode();
  const batch = writeBatch(db);
  const ticket = { owner, issuedAt: serverTimestamp() };
  if (child && !child.sync) batch.update(childRef(child), { sync: true });
  batch.set(doc(db, 'tickets', code), child ? { ...ticket, child: child.child, name: child.name } : ticket);
  await batch.commit();
  return code;
}
export const cancelInvite = (code: string) => deleteDoc(doc(db, 'tickets', code));

export interface Invitation { code: string; owner: string; child?: string; name?: string }

export async function checkCode(code: string): Promise<Invitation> {
  if (!validCode(code) || !navigator.onLine) throw new Error('Invalid link');
  await auth.authStateReady();
  const existing = auth.currentUser;
  if (existing && !existing.isAnonymous) throw new Error('Parent signed in');
  if (!existing) await signInAnonymously(auth);
  try {
    // Always validate a short-lived ticket in a fresh server transaction,
    // independent of the open listeners for siblings on this device.
    const data = await runTransaction(db, async tx => (await tx.get(doc(db, 'tickets', code))).data());
    if (!data?.owner || !validId(data.owner) || (data.child && (!validCode(data.child) || !data.name))) {
      throw new Error('Unknown family');
    }
    return { code, owner: data.owner, child: data.child, name: data.name };
  } catch (error) {
    if (!existing) await logout();
    throw error;
  }
}

export async function pair(profile: Profile, invitation: Invitation): Promise<Link> {
  const { code, child, owner } = invitation;
  const user = auth.currentUser;
  if (!user?.isAnonymous || !validId(profile.id) || !navigator.onLine) throw new Error('Invalid link');
  const link = { owner, child: child ?? code, profile: profile.id };
  const batch = writeBatch(db);
  const binding = { profile: profile.id, device: user.uid, name: profile.name, linkedAt: serverTimestamp() };
  if (child) batch.set(deviceRef(link, user.uid), { ...binding, code });
  else batch.set(childRef(link), binding);
  batch.delete(doc(db, 'tickets', code));
  await batch.commit();
  return child ? { ...link, source: user.uid } : link;
}

export const revokeDevice = (link: LinkedDevice) => updateDoc(deviceRef(link, link.source), { device: '' });

export function watchDevices(link: Link, next: (devices: LinkedDevice[]) => void, fail: Fail) {
  return onSnapshot(collection(childRef(link), 'devices'), { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    next(snap.docs.map(row => {
      const { profile, name, code, linkedAt, device } = row.data();
      return { ...link, source: row.id, profile, name, code, at: linkedAt.toMillis(), connected: !!device };
    }).sort((a, b) => a.at - b.at));
  }, fail);
}

function watchSource(link: Link, next: (report: Report | null, at: number) => void, fail: () => void, partial=false) {
  return onSnapshot(itemsRef(link), { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
    try {
      const items = new Map<string, string>();
      let at = 0;
      for (const item of snap.docs) {
        const { json, updatedAt } = item.data();
        items.set(item.id, json);
        at = Math.max(at, updatedAt.toMillis());
      }
      next(readReport(items, link.profile,partial), at);
    } catch { fail(); }
  }, fail);
}

// One source per installation. Keep old work after revocation. On a child
// device its own live, unsent work comes directly from the local store.
export function watchReport(child: Child, next: (report: Report | null, at: number) => void, fail: Fail, local?: Link) {
  if (!child.sync) return watchSource(child, next, fail,!local);
  const stops = new Map<string, () => void>();
  const sources = new Map<string, { report: Report | null; at: number }>();
  let order: Child[] = [];
  const emit = () => {
    const rows = order.map(link => sources.get(link.source ?? ''));
    if (rows.some(row => !row)) return;
    const reports = rows.flatMap(row => row?.report ? [row.report] : []);
    const profile = sources.get('')?.report?.profile ?? { id: child.profile, name: child.name, createdAt: child.at };
    next({...combineReports(profile,reports),skipped:reports.reduce((n,r)=>n+(r.skipped??0),0),
      devices:order.map((d,i)=>({name:(d.source?'Device '+(i+1):'Original device')+' · '+d.name+(d.connected?'':' (stopped)'),at:rows[i]?.at??0}))}, Math.max(0, ...rows.map(row => row?.at ?? 0)));
  };
  const stop = watchDevices(child, devices => {
    if (local?.source && !devices.some(d => d.source === local.source && d.connected)) return fail();
    order = [child, ...devices].filter(d => !local || local.source !== d.source);
    for (const link of order) {
      const key = link.source ?? '';
      if (stops.has(key)) continue;
      stops.set(key, watchSource(link, (report, at) => {
        sources.set(key, { report, at });
        emit();
      }, fail,!local));
    }
    emit();
  }, fail);
  return () => { stop(); stops.forEach(unsubscribe => unsubscribe()); };
}

export function watchAccount(link: Link, next: (report: Report | null) => void, fail: Fail) {
  let stop: (() => void) | undefined;
  const unsubscribe = onSnapshot(childRef(link), { includeMetadataChanges: true }, snap => {
    if (snap.metadata.fromCache || snap.metadata.hasPendingWrites || stop) return;
    const data = snap.data();
    if (!data?.device || (!link.source && data.profile !== link.profile)) return fail();
    if (!data.sync) return next(null);
    const child = { owner: link.owner, child: link.child, profile: data.profile, name: data.name,
      at: data.linkedAt.toMillis(), connected: true, sync: true };
    stop = watchReport(child, next, fail, link);
  }, fail);
  return () => { unsubscribe(); stop?.(); };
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
  if (link.source && link.source !== user.uid) throw new Error('Device changed');
  const child = link.child === 'legacy' ? null : (await getDocFromServer(childRef(link))).data();
  if (child && !link.source && child.profile !== link.profile) throw new Error('Profile changed');
  if (!active()) return;
  if (auth.currentUser !== user || (link.child !== 'legacy' && !child)) throw new Error('Link lost');
  const items = reportItems(data, link.profile, child?.sync === true);
  const receiptKey = receipts(link);
  let sent = new Map<string, string>();
  try { sent = new Map(JSON.parse(localStorage.getItem(receiptKey) ?? '[]')); } catch { /* resend */ }
  const pending: [string, string, string][] = [];
  for (const [key, json] of items) {
    const hash = await digest(json);
    if (sent.get(key) !== hash) pending.push([key, json, hash]);
  }
  for (let start = 0; start < pending.length; start += 8) {
    if (!active()) return;
    if (auth.currentUser !== user) throw new Error('Device changed');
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
