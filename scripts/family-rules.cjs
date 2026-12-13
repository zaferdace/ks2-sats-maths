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
  await allow('primary device sees own sync setting', device.get(child));
  await deny('primary device cannot list children', device.list(children));
  await deny('other devices cannot see this child', second.get(child));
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

  const mac = client('mac', null, 'anonymous');
  const spare = client('spare', null, 'anonymous');
  const devices = child + '/devices';
  const source = devices + '/mac';
  const macItem = source + '/items/a-1';
  const macPaper = { ...paper, profile: 'local-Mac' };
  const pin = 'ABCD2345EFGH6785';
  const key = 'tickets/' + pin;
  const signIn = { ...invitation, child: code, name: 'Sam' };
  const entry = { ...link, device: 'mac', profile: macPaper.profile, name: 'Old name', code: pin };
  const addDevice = d => ({ [source]: d, [key]: null });
  const enabled = { ...(await owner.get(child)).data(), sync: true };
  await deny('no device listing without sync', device.list(devices));
  await deny('owner must opt in first', owner.set(key, signIn));
  await deny('no anonymous opt-in', device.update(child, { sync: true }));
  await deny('no viewer opt-in', partner.update(child, { sync: true }));
  await deny('no ownership change on opt-in', owner.set(child, { ...enabled, device: 'second' }));
  await deny('no name change on opt-in', owner.set(child, { ...enabled, name: 'Other' }));
  await deny('boolean opt-in only', owner.update(child, { sync: 'true' }));
  await deny('no orphan device ticket', owner.set(key, { ...signIn, child: pin }));
  await allow('owner enables sync with sign-in', owner.batch({ [child]: enabled, [key]: signIn }));
  await allow('primary reads own items after opt-in', device.list(child + '/items'));
  await deny('same device still cannot read non-enabled sibling results', device.list(sibling + '/items'));
  await deny('no results before device claim', mac.list(child + '/items'));
  await deny('anonymous guest cannot read preview', guest.get(key));
  await allow('device reads sign-in preview', mac.get(key));
  await deny('targeted ticket cannot add a child', mac.batch({
    [children + '/' + pin]: { ...link, device: 'mac' }, [key]: null,
  }));
  await deny('no consumption without claim', mac.remove(key));
  await deny('no claim without consumption', mac.set(source, entry));
  await deny('device cannot replace primary', mac.update(child, { device: 'mac' }));
  await deny('primary cannot double-pair', device.batch({
    [devices + '/device']: { ...entry, device: 'device' }, [key]: null,
  }));
  await deny('device path mismatch', mac.batch({ [devices + '/other']: entry, [key]: null }));
  await deny('device UID mismatch', mac.batch(addDevice({ ...entry, device: 'second' })));
  await deny('device missing profile', mac.batch(addDevice({ ...link, device: 'mac', profile: '', code: pin })));
  await deny('device name too long', mac.batch(addDevice({ ...entry, name: 'a'.repeat(61) })));
  await deny('device cannot backdate', mac.batch(addDevice({ ...entry, linkedAt: Timestamp.fromMillis(1) })));
  await deny('device cannot add fields', mac.batch(addDevice({ ...entry, admin: true })));
  await deny('no device before claim', mac.set(macItem, macPaper));
  await allow('sibling opted in separately', owner.update(sibling, { sync: true }));
  await deny('ticket bound to one child', mac.batch({ [sibling + '/devices/mac']: entry, [key]: null }));
  await deny('ticket cannot grant two children in one batch', mac.batch({
    ...addDevice(entry), [sibling + '/devices/mac']: entry,
  }));
  await allow('different local name and profile', mac.batch(addDevice(entry)));
  await deny('sign-in replay', spare.batch({ [devices + '/spare']: { ...entry, device: 'spare' }, [key]: null }));
  await allow('extra reads this child', mac.get(child));
  await allow('extra sees device list', mac.list(devices));
  await allow('extra sees primary results', mac.list(child + '/items'));
  await deny('extra cannot list siblings', mac.list(children));
  await deny('extra cannot read sibling', mac.get(sibling));
  await deny('extra cannot read sibling items', mac.get(siblingItem));
  await deny('extra cannot read sibling devices', mac.list(sibling + '/devices'));
  await deny('extra cannot see viewer emails', mac.list(viewers));
  await deny('extra cannot write primary results', mac.set(item, paper));
  await deny('primary cannot write extra results', device.set(macItem, macPaper));
  await deny('extra cannot write as primary profile', mac.set(macItem, paper));
  await deny('viewer cannot write extra results', partner.set(macItem, macPaper));
  await allow('extra uploads to own path', mac.set(macItem, macPaper));
  await allow('extra updates own results', mac.update(macItem, data));
  await deny('extra cannot change source profile', mac.set(macItem, paper));
  await deny('extra cannot update oversized result', mac.update(macItem, { ...data, json: 'X'.repeat(900001) }));
  await deny('extra cannot add fields to results', mac.update(macItem, { ...data, extra: true }));
  await deny('extra cannot delete results', mac.remove(macItem));
  await allow('primary sees devices', device.list(devices));
  await allow('primary reads extra results', device.list(source + '/items'));
  await allow('owner sees extra results', owner.list(source + '/items'));
  await allow('viewer sees devices', partner.list(devices));
  await allow('viewer reads extra results', partner.list(source + '/items'));
  await deny('other home cannot read extra results', other.get(macItem));
  await deny('unlinked device cannot read extra results', spare.get(macItem));
  await deny('unauthenticated device cannot list extra results', guest.list(source + '/items'));
  await deny('viewer cannot revoke extra', partner.update(source, { device: '' }));
  await deny('extra cannot change local profile', mac.update(source, { profile: 'sam' }));
  await deny('no relabel on revoke', owner.update(source, { device: '', name: 'Other' }));
  await deny('no delete source', owner.remove(source));
  const spareCode = 'ABCD2345EFGH6786';
  const spareTicket = 'tickets/' + spareCode;
  const sparePath = devices + '/spare';
  const spareClaim = { [sparePath]: { ...entry, code: spareCode, device: 'spare' }, [spareTicket]: null };
  await deny('viewer cannot issue sign-in', partner.set(spareTicket, signIn));
  await deny('cannot forge target name', owner.set(spareTicket, { ...signIn, name: 'Alex' }));
  await deny('target name required', owner.set(spareTicket, { ...invitation, child: code }));
  await allow('issue ordinary child ticket', owner.set(spareTicket, invitation));
  await deny('ordinary ticket cannot add device', spare.batch(spareClaim));
  await allow('cancel ordinary ticket', owner.remove(spareTicket));
  await allow('new sign-in for another source', owner.set(spareTicket, signIn));
  await expire(spareTicket);
  await deny('expired device ticket cannot be claimed', spare.batch(spareClaim));
  await allow('cancel expired sign-in', owner.remove(spareTicket));
  await allow('reissue sign-in', owner.set(spareTicket, signIn));
  await allow('add a third device', spare.batch(spareClaim));
  await allow('extra can see other extra results', spare.get(macItem));
  await deny('extra cannot write to other extra results', spare.set(macItem, macPaper));
  await allow('owner revokes one extra', owner.update(source, { device: '' }));
  await deny('revoked extra cannot read primary', mac.get(item));
  await deny('revoked extra cannot read child', mac.get(child));
  await deny('revoked extra cannot list devices', mac.list(devices));
  await deny('revoked extra cannot read own source', mac.get(macItem));
  await deny('revoked extra cannot upload', mac.set(macItem, macPaper));
  await deny('no silent reactivation', owner.update(source, { device: 'mac' }));
  await allow('history retained for other sources', spare.get(macItem));
  await allow('primary continues after extra revoked', device.set(item, paper));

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
  await deny('co-parent loses all extra reports', partner.get(macItem));
  await deny('legacy co-parent revoked', partner.get(oldItem));
  await allow('restore co-parent', owner.batch(pair(grant)));
  await allow('disconnect legacy', owner.set(access, reset));
  await deny('legacy disconnected', partner.get(oldItem));
  await deny('legacy write disconnected', device.set(oldItem, data));
  await allow('previous v4 reports retained', owner.get(oldItem));
  await allow('issue sign-in before revocation', owner.set(spareTicket, signIn));
  await allow('revoke device', owner.update(child, { device: '' }));
  await deny('revoked write', device.set(item, paper));
  await deny('primary loses access to child', device.get(child));
  await deny('primary loses extra history', device.get(macItem));
  await deny('all extras lose access to primary', spare.get(item));
  await deny('all extras lose access to other reports', spare.get(macItem));
  await deny('all extras stop uploading', spare.set(sparePath + '/items/profile', macPaper));
  await deny('no claim after revocation', second.batch({
    [devices + '/second']: { ...entry, code: spareCode, device: 'second' }, [spareTicket]: null,
  }));
  await deny('no new ticket after revocation', owner.set(key, signIn));
  await allow('owner retains extra history', owner.get(macItem));
  await allow('viewer retains extra history', partner.get(macItem));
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
