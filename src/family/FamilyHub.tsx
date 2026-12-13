import { Check, ChevronRight, Plus, ShieldCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import {
  cancelInvite, disconnect, invite, shareWith, watchChildren, watchLegacy, watchShares,
  type Child, type Parent, type Share,
} from './cloud';
import { SharedReport } from './SharedReport';

function Parents({ parent }: { parent: Parent }) {
  const [people, setPeople] = useState<Share[]>([]);
  const [email, setEmail] = useState('');
  const [pending, setPending] = useState<{ email: string; add: boolean }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => watchShares(parent, false, setPeople, () => setError('Could not load parent access.')), [parent]);

  function check() {
    const recipient = email.trim().toLowerCase();
    if (recipient === parent.email.toLowerCase() || people.some(p => p.email === recipient)) {
      return setError('That account already has access.');
    }
    setError('');
    setPending({ email: recipient, add: true });
  }
  async function confirm() {
    if (!pending) return;
    setBusy(true);
    setError('');
    try {
      await shareWith(parent, pending.email, pending.add);
      setPending(undefined);
      setEmail('');
    } catch { setError('Could not update access. Check the Google address and your connection.'); }
    finally { setBusy(false); }
  }
  return <Card>
    <CardTitle className="flex items-center gap-2"><Users aria-hidden />Parent access</CardTitle>
    <CardDescription>Only you can add children and manage access. Other parents can view every child in this family.</CardDescription>
    {people.map(p => <div key={p.email} className="family-line">
      <span>{p.email}<small>View only</small></span>
      <Button size="sm" disabled={busy} onClick={() => setPending({ email: p.email, add: false })}>Remove</Button>
    </div>)}
    {pending ? <div className="family-confirm">
      <p>{pending.add ? 'Share all past and future reports, including answers, with' : 'Remove report access for'} <strong>{pending.email}</strong>?</p>
      {pending.add && <p>Check the address carefully. They will see your email and reports when they sign in with that Google account. No email will be sent.</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" disabled={busy} onClick={confirm}>{pending.add ? 'Share reports' : 'Remove access'}</Button>
        <Button disabled={busy} onClick={() => setPending(undefined)}>Cancel</Button>
      </div>
    </div> : <form onSubmit={e => { e.preventDefault(); check(); }} className="grid min-w-0 gap-3">
      <label className="grid min-w-0 gap-2 font-bold">Other parent’s Google email
        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoCapitalize="none"
          maxLength={254} autoComplete="off" placeholder="parent@example.com" className="w-full min-w-0" />
      </label>
      <Button className="justify-self-start" disabled={!email.trim()} type="submit">Add parent</Button>
    </form>}
    {error && <p role="alert">{error}</p>}
  </Card>;
}

function PairCode({ code, expires, cancel }: { code: string; expires: number; cancel: () => void }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((expires - now) / 1000));
  return <div className="family-confirm">
    <strong>{seconds ? 'Connect one child' : 'Code expired'}</strong>
    {seconds > 0 && <>
      <p>On the iPad, open or create the child’s own profile. Go to Family Hub → Pair this iPad.</p>
      <div className="family-code">{code.match(/.{4}/g)?.join(' ')}</div>
      <p>Use once within {Math.floor(seconds / 60)}m {seconds % 60}s. Keep the code private.</p>
    </>}
    <Button onClick={cancel}>{seconds ? 'Cancel code' : 'Close'}</Button>
  </div>;
}

function Household({ owner, parent }: { owner: string; parent: Parent }) {
  const own = parent.uid === owner;
  const [children, setChildren] = useState<Child[]>();
  const [legacy, setLegacy] = useState<Child | null>(null);
  const [selected, select] = useState('');
  const [ticket, setTicket] = useState<{ code: string; expires: number }>();
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => watchLegacy(owner, own, setLegacy, () => {
    setLegacy(null);
    setError('Could not load the original profile. Please reopen the report.');
  }), [owner, own]);
  useEffect(() => watchChildren(owner, rows => {
    setChildren(rows);
    if (ticket && rows.some(row => row.child === ticket.code)) {
      select(ticket.code);
      setTicket(undefined);
    }
  }, () => {
    setChildren([]);
    setError('This family is unavailable. Check your access or reopen the report.');
  }), [owner, ticket]);
  const all = legacy ? [legacy, ...(children ?? [])] : children ?? [];
  const current = all.find(c => c.child === selected) ?? all.find(c => c.connected) ?? all[0];

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch { setError('Could not save that change. Check the connection and try again.'); }
    finally { setBusy(false); }
  }

  return <>
    <Card className="family-children">
      <div className="family-line">
        <CardTitle>{own ? 'My children' : 'Shared with me'}</CardTitle>
        {own && !ticket && <Button variant="primary" disabled={busy} onClick={() => run(async () => {
          const code = await invite(owner);
          setTicket({ code, expires: Date.now() + 600000 });
        })}><Plus aria-hidden />Add child</Button>}
      </div>
      {!children && !legacy && <p role="status">Loading profiles…</p>}
      {children && !all.length && !ticket && <CardDescription>{own
        ? 'Choose Add child to connect a profile. Use a separate code for each child, on one iPad or several.'
        : 'The family owner has not linked any profiles yet.'}</CardDescription>}
      {ticket && <PairCode {...ticket} cancel={() => run(async () => {
        await cancelInvite(ticket.code);
        setTicket(undefined);
      })} />}
      {!!all.length && <div className="family-picker" role="group" aria-label="Child">
        {all.map((c, i) => <button type="button" key={c.child} aria-pressed={current === c} onClick={() => { select(c.child); setConfirm(''); }}>
          <span className="family-initial" aria-hidden>{c.name.trim()[0]?.toUpperCase() ?? i + 1}</span>
          <span>{c.name}<small>{c.connected ? 'Connected' : 'Updates stopped'}</small></span>
          {current === c ? <Check aria-hidden /> : <ChevronRight aria-hidden />}
        </button>)}
      </div>}
      {own && current?.connected && (confirm === current.child ? <div className="family-confirm">
        <p>Stop updates for {current.name}? Local results stay on the iPad. {current.child === 'legacy' ? 'The original report will be hidden.' : 'The existing report stays available.'}</p>
        <div className="flex flex-wrap gap-3">
          <Button disabled={busy} onClick={() => run(async () => { await disconnect(current); setConfirm(''); })}>Confirm disconnect</Button>
          <Button disabled={busy} onClick={() => setConfirm('')}>Cancel</Button>
        </div>
      </div> : <Button variant="ghost" size="sm" className="self-start" onClick={() => setConfirm(current.child)}>Disconnect this profile</Button>)}
      {error && <p role="alert">{error}</p>}
    </Card>
    {own && <details className="family-access">
      <summary><ShieldCheck aria-hidden />Manage parent access</summary>
      <Parents parent={parent} />
    </details>}
    {current && <SharedReport key={current.child} child={current} />}
  </>;
}

export function FamilyHub({ parent }: { parent: Parent }) {
  const [shared, setShared] = useState<Share[]>([]);
  const [choice, setChoice] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => watchShares(parent, true, setShared, () => { setShared([]); setError(true); }), [parent]);
  const owner = shared.find(s => s.owner === choice)?.owner ?? parent.uid;
  return <>
    <div className="family-heading"><h1>Family Hub</h1><span>{parent.email}</span></div>
    {error && <p role="alert">Could not check for reports shared with you. Please reopen this page.</p>}
    {!!shared.length && <div className="family-homes" role="group" aria-label="Families">
      <button aria-pressed={owner === parent.uid} onClick={() => setChoice('')}>My family</button>
      {shared.map(s => <button key={s.owner} aria-pressed={owner === s.owner} onClick={() => setChoice(s.owner)}>Shared by {s.from}</button>)}
    </div>}
    <Household key={owner} owner={owner} parent={parent} />
  </>;
}
