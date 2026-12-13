// Run with node scripts/family-rules.cjs against a local emulator loaded with
// firestore.rules. The demo project is unique per run. No live credentials.
const { initializeApp, deleteApp } = require('firebase/app');
const {
  initializeFirestore, connectFirestoreEmulator, collection, doc, getDocFromServer, getDocsFromServer,
  deleteDoc, setDoc, updateDoc, writeBatch, serverTimestamp, Timestamp, setLogLevel,
} = require('firebase/firestore');

const projectId = 'demo-sats-' + Date.now().toString(36);
const port = Number(process.env.FAMILY_TEST_PORT || 18537);
const apps = [];
setLogLevel('silent');

function client(uid, email, provider = 'google.com', verified = true) {
  const app = initializeApp({ projectId }, uid);
  apps.push(app);
  const db = initializeFirestore(app, {});
  const token = { sub: uid, firebase: { sign_in_provider: provider } };
  if (email) Object.assign(token, { email, email_verified: verified });
  connectFirestoreEmulator(db, '127.0.0.1', port, provider ? { mockUserToken: token } : {});
  return {
    get: path => getDocFromServer(doc(db, path)),
    list: path => getDocsFromServer(collection(db, path)),
    set: (path, value) => setDoc(doc(db, path), value),
    update: (path, value) => updateDoc(doc(db, path), value),
    remove: path => deleteDoc(doc(db, path)),
    batch(writes) {
      const batch = writeBatch(db);
      for (const [key, value] of Object.entries(writes)) {
        if (value === null) batch.delete(doc(db, key));
        else batch.set(doc(db, key), value);
      }
      return batch.commit();
    },
  };
}

let count = 0;
async function check(label, expected, task) {
  try {
    await task;
    if (!expected) throw new Error('Unexpectedly allowed');
  } catch (err) {
    if (expected || err.code !== 'permission-denied') throw new Error(label, { cause: err });
  }
  count++;
}
const allow = (name, task) => check(name, true, task);
const deny = (name, task) => check(name, false, task);

async function expire(path) {
  // Seed an expired timestamp directly via the emulator's local fixture endpoint.
  const url = 'http://127.0.0.1:' + port + '/v1/projects/' + projectId +
    '/databases/(default)/documents/' + path + '?updateMask.fieldPaths=issuedAt';
  const response = await fetch(url, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: { issuedAt: { timestampValue: new Date(Date.now() - 601000).toISOString() } } }),
  });
  if (!response.ok) throw new Error(await response.text());
}

async function run() {
  const owner = client('parent', 'owner@example.com');
  const partner = client('partner', 'Partner@example.com');
  const other = client('other', 'other@example.com');
  const device = client('device', null, 'anonymous');
  const second = client('second', null, 'anonymous');
  const guest = client('guest', null, null);
  const unverified = client('unverified', 'partner@example.com', 'google.com', false);
  const password = client('password', 'partner@example.com', 'password');
  const code = 'ABCD2345EFGH6789';
  const ticket = 'tickets/' + code;
  const invitation = { owner: 'parent', issuedAt: serverTimestamp() };
  const children = 'homes/parent/children';
  const child = children + '/' + code;
  const link = { device: 'device', profile: 'sam', name: 'Sam', linkedAt: serverTimestamp() };
  const claim = { [child]: link, [ticket]: null };
  const item = child + '/items/a-1';
  const data = { json: '{}', updatedAt: serverTimestamp() };
  const paper = { ...data, profile: 'sam' };
  const email = 'partner@example.com';
  const grant = { owner: 'parent', email, from: 'owner@example.com' };
  const viewers = 'homes/parent/viewers';
  const share = viewers + '/' + email;
  const incoming = 'inboxes/' + email + '/homes';
  const inbox = incoming + '/parent';
  const pair = payload => ({ [share]: payload, [inbox]: payload });

  await deny('public list', guest.list(children));
  await deny('create invite for another home', other.set(ticket, invitation));
  await deny('anonymous cannot create', device.set(ticket, invitation));
  await deny('short code', owner.set('tickets/ABC', invitation));
  await deny('spoofed time', owner.set(ticket, { ...invitation, issuedAt: Timestamp.fromMillis(2) }));
  await deny('extra field', owner.set(ticket, { ...invitation, admin: true }));
  await allow('new ticket', owner.set(ticket, invitation));
  await deny('no overwrite', owner.set(ticket, invitation));
  await deny('ticket list', owner.list('tickets'));
  await deny('ticket read by other home', other.get(ticket));
  await allow('ticket get by code', device.get(ticket));
  await deny('cancel by stranger', other.remove(ticket));
  await deny('consume with no child', device.remove(ticket));
  await deny('child without ticket deletion', device.set(child, link));
  await deny('wrong home', device.batch({ [ticket]: null, ['homes/other/children/' + code]: link }));
  await deny('wrong device', second.batch(claim));
  await deny('no name', device.batch({ ...claim, [child]: { ...link, name: '' } }));
  await deny('long name', device.batch({ ...claim, [child]: { ...link, name: 'x'.repeat(61) } }));
  await deny('wrong type', device.batch({ ...claim, [child]: { ...link, profile: 4 } }));
  await deny('invalid profile', device.batch({ ...claim, [child]: { ...link, profile: '../x' } }));
  await deny('role field', device.batch({ ...claim, [child]: { ...link, editor: true } }));
  await deny('orphaned item', device.set(item, paper));
  await allow('atomic child claim', device.batch(claim));
  await deny('replay', device.batch(claim));
  await deny('duplicate code in same home', owner.set(ticket, invitation));
  await deny('device cannot read children', device.get(child));
  await allow('owner lists children', owner.list(children));
  await deny('different home lists children', other.list(children));
  await deny('reassign device', owner.update(child, { device: 'second' }));
  await deny('reassign profile during revoke', owner.update(child, { device: '', profile: 'mallory' }));
  await deny('replace timestamp', owner.update(child, { device: '', linkedAt: serverTimestamp() }));
  await deny('wrong tablet', second.set(item, paper));
  await deny('owner write', owner.set(item, paper));
  await deny('wrong profile', device.set(item, { ...paper, profile: 'alex' }));
  await deny('missing profile', device.set(item, data));
  await deny('invalid item ID', device.set(child + '/items/foo', paper));
  await allow('submit result', device.set(item, paper));
  await allow('update result', device.set(item, { ...paper, json: '{"score":3}' }));
  await deny('oversized update', device.set(item, { ...paper, json: 'X'.repeat(900001) }));
  await deny('update wrong type', device.set(item, { ...paper, json: 3 }));
  await deny('update missing json', device.set(item, { updatedAt: serverTimestamp(), profile: 'sam' }));
  await deny('device read', device.get(item));
  await deny('delete', device.remove(item));
  await allow('parent read', owner.get(item));
  await deny('other family read', other.get(item));
  await deny('partner without grant', partner.get(item));
  const siblingCode = 'ABCD2345EFGH6783';
  const sibling = children + '/' + siblingCode;
  const siblingItem = sibling + '/items/profile';
  await allow('second child invitation', owner.set('tickets/' + siblingCode, invitation));
  await allow('same tablet links sibling', device.batch({
    ['tickets/' + siblingCode]: null,
    [sibling]: { ...link, name: 'Alex', profile: 'alex' },
  }));
  await deny('profile cannot write sibling data', device.set(siblingItem, paper));
  await allow('sibling submission', device.set(siblingItem, { ...paper, profile: 'alex' }));
  const otherCode = 'ABCD2345EFGH6784';
  const otherChild = 'homes/other/children/' + otherCode;
  const otherItem = otherChild + '/items/a-1';
  await allow('another family creates ticket', other.set('tickets/' + otherCode, { ...invitation, owner: 'other' }));
  await allow('another family uses same local profile ID', second.batch({
    ['tickets/' + otherCode]: null,
    [otherChild]: { ...link, device: 'second' },
  }));
  await allow('another family uploads own result', second.set(otherItem, paper));
  await deny('same local profile ID cannot cross families', device.set(otherItem, paper));
  await deny('same local profile ID cannot read another family', owner.get(otherItem));

  await deny('create grant without copy', owner.set(share, grant));
  await deny('create copy without grant', owner.set(inbox, grant));
  await deny('grant by partner', partner.batch(pair(grant)));
  await deny('forge from', owner.batch(pair({ ...grant, from: email })));
  await deny('forge owner', owner.batch(pair({ ...grant, owner: 'partner' })));
  await deny('recipient mismatch', owner.batch(pair({ ...grant, email: 'other@example.com' })));
  await deny('polluted grant', owner.batch(pair({ ...grant, admin: true })));
  await allow('create mirrored grant', owner.batch(pair(grant)));
  await allow('recipient case insensitive list', partner.list(incoming));
  await deny('unverified email', unverified.list(incoming));
  await deny('wrong provider', password.list(incoming));
  await deny('other inbox', other.list(incoming));
  await allow('owner viewers', owner.list(viewers));
  await deny('partner sees other addresses', partner.list(viewers));
  await deny('partner grants access', partner.batch(pair(grant)));
  await allow('co-parent views children', partner.list(children));
  await allow('co-parent views results', partner.list(child + '/items'));
  await allow('co-parent views sibling', partner.get(siblingItem));
  await deny('co-parent cannot see unrelated family', partner.get(otherItem));
  await deny('co-parent writes', partner.set(item, paper));
  await deny('co-parent revokes', partner.update(child, { device: '' }));
  await deny('wrong provider access', password.get(item));
  await deny('unverified access', unverified.get(item));
  await deny('disconnect by viewer', partner.batch(pair(null)));
  await deny('partial viewer removal', owner.remove(share));
  await deny('partial inbox removal', owner.remove(inbox));

  const access = 'family/access';
  const legacy = 'family/legacy';
  const mirror = { owner: 'parent', profile: 'sam' };
  const oldItem = 'reports/sam/items/profile';
  const reset = { profile: '', device: '' };
  const oldClaim = { profile: 'sam', device: 'device', proof: code };
  await deny('unrelated legacy family', other.get(access));
  await allow('legacy invite', owner.set(access, { ...reset, issuedAt: serverTimestamp(), code }));
  await deny('legacy bad proof', device.set(access, { ...oldClaim, proof: 'BAD' }));
  await allow('legacy pair', device.set(access, oldClaim));
  await deny('legacy replay', device.set(access, oldClaim));
  await allow('legacy upload', device.set(oldItem, data));
  await allow('legacy read', owner.get(oldItem));
  await deny('legacy grant before linking', partner.get(oldItem));
  await deny('legacy claim by other', other.set(legacy, { ...mirror, owner: 'other' }));
  await deny('legacy forged owner', owner.set(legacy, { ...mirror, owner: 'other' }));
  await deny('legacy forged profile', owner.set(legacy, { ...mirror, profile: 'alex' }));
  await allow('legacy mirror', owner.set(legacy, mirror));
  await allow('legacy co-parent lookup', partner.get(legacy));
  await allow('legacy co-parent read', partner.list('reports/sam/items'));
  await deny('co-parent cannot access legacy secrets', partner.get(access));
  await deny('legacy wrong profile', partner.get('reports/alex/items/profile'));
  await deny('legacy read another family', other.get(oldItem));
  await allow('revoke co-parent', owner.batch(pair(null)));
  await deny('co-parent revoked', partner.get(item));
  await deny('legacy co-parent revoked', partner.get(oldItem));
  await allow('restore co-parent', owner.batch(pair(grant)));
  await allow('disconnect legacy', owner.set(access, reset));
  await deny('legacy disconnected', partner.get(oldItem));
  await deny('legacy write disconnected', device.set(oldItem, data));
  await allow('previous v4 reports retained', owner.get(oldItem));
  await allow('revoke device', owner.update(child, { device: '' }));
  await deny('revoked write', device.set(item, paper));
  await allow('sibling remains linked', device.set(siblingItem, { ...paper, profile: 'alex' }));
  await allow('read after device revocation', partner.get(item));
  await deny('restore device without ticket', owner.update(child, { device: 'device' }));
  const stale = 'tickets/ABCD2345EFGH6788';
  await allow('new code', owner.set(stale, invitation));
  await expire(stale);
  await deny('expired ticket', second.get(stale));
  await deny('expired claim', device.batch({ [stale]: null, [children + '/ABCD2345EFGH6788']: link }));
  await allow('cancel expired invitation', owner.remove(stale));
  console.log(count + ' family rule checks passed');
}

run().catch(err => {
  console.error(err);
  process.exitCode = 1;
}).finally(() => Promise.all(apps.map(app => deleteApp(app))));
