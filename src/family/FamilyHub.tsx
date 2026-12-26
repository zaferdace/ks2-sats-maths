import { scoreOf } from '../store/model';
import { formatDateTime } from '../ui/time';
import { Check, ChevronRight, Plus, Link2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import {
  watchReport, cancelInvite, disconnect, invite, revokeDevice, watchDevices, type LinkedDevice, shareWith, watchChildren, watchLegacy, watchShares,
  type Child, type Parent, type Share,
} from './cloud';
import './parent.css';
import { House,ChartColumn,ClipboardList } from 'lucide-react';
import { SharedReport, type Section } from './SharedReport';

function Parents({ parent }: { parent: Parent }) {
  const [adding,setAdding]=useState(false);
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
    <div className="family-line"><CardTitle>Parents</CardTitle><button className="p15-link" aria-expanded={adding} onClick={()=>setAdding(!adding)}>{adding?'Close':'+ Invite'}</button></div>
    <div className="family-line"><span>{parent.email}<small>Owner</small></span></div>
    {adding&&<CardDescription>Only you can add children and manage access. Other parents can view every child in this family.</CardDescription>}
    {people.map(p => <div key={p.email} className="family-line">
      <span>{p.email}<small>Parent · View only</small></span>
      <Button size="sm" disabled={busy} onClick={() => setPending({ email: p.email, add: false })}>Remove</Button>
    </div>)}
    {pending ? <div className="family-confirm">
      <p>{pending.add ? 'Share all past and future reports, including answers, with' : 'Remove report access for'} <strong>{pending.email}</strong>?</p>
      {pending.add && <p>Check the address carefully. They will see your email and reports when they sign in with that Google account. No email will be sent.</p>}
      <div className="flex flex-wrap gap-3">
        <Button variant="primary" disabled={busy} onClick={confirm}>{pending.add ? 'Share reports' : 'Remove access'}</Button>
        <Button disabled={busy} onClick={() => setPending(undefined)}>Cancel</Button>
      </div>
    </div> : adding&&<form onSubmit={e => { e.preventDefault(); check(); }} className="grid min-w-0 gap-3">
      <label className="grid min-w-0 gap-2 font-bold">Other parent’s Google email
        <input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoCapitalize="none"
          maxLength={254} autoComplete="off" placeholder="parent@example.com" className="w-full min-w-0" />
      </label>
      <Button className="justify-self-start" disabled={!email.trim()} type="submit">Add parent</Button>
    </form>}
    {error && <p role="alert">{error}</p>}
  </Card>;
}

function PairCode({ code, expires, name, cancel }: { name?: string; code: string; expires: number; cancel: () => void }) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const seconds = Math.max(0, Math.ceil((expires - now) / 1000));
  return <div className="family-confirm">
    <strong>{seconds ? name ? 'Child sign-in · ' + name : 'Connect one child' : 'Code expired'}</strong>
    {seconds > 0 && <>
      <p>{name ? 'On the other device, open the profile with the saved results, if any.' : 'Open or create the child’s practice profile.'} Go to Family Hub → Enter child code.</p>
      <div className="family-code">{code.match(/.{4}/g)?.join(' ')}</div>
      <p>Use once within {Math.floor(seconds / 60)}m {seconds % 60}s. Keep the code private.</p>
    </>}
    <Button onClick={cancel}>{seconds ? 'Cancel code' : 'Close'}</Button>
  </div>;
}

function remember(key:string,value?:string){
  try{if(value!==undefined)localStorage.setItem(key,value);return localStorage.getItem(key)??''}catch{return ''}
}

function ChildSummary({child}:{child:Child}){
  const [text,set]=useState('Loading…');
  useEffect(()=>watchReport(child,(report,at)=>{
    const rows=report?.attempts??[];
    const latest=rows.reduce((n,a)=>Math.max(n,...a.markedAt.map(t=>t??0)),0);
    const pending=rows.reduce((n,a)=>n+scoreOf(a).pending,0);
    set([latest?'Last work '+formatDateTime(latest):'No results yet',pending?pending+' to mark':'',at?'Updated '+formatDateTime(at):'',report?.skipped?'Partial history':''].filter(Boolean).join(' · '));
  },()=>set('Report unavailable')),[child]);
  return <small>{text}</small>
}

function Household({ owner, parent, empty }: { owner: string; parent: Parent; empty?:()=>void }) {
  const pref='v11.child.'+parent.uid+'.'+owner;
  const [visit,setVisit]=useState(0);
  const [section,setSection]=useState<Section>('Home');
  const change=(s:Section)=>{setVisit(v=>v+1);setSection(s);window.scrollTo(0,0)};
  const own = parent.uid === owner;
  const [children, setChildren] = useState<Child[]>();
  const [legacy, setLegacy] = useState<Child | null>();
  const [selected, select] = useState(()=>remember(pref));
  const [ticket, setTicket] = useState<{ code: string; expires: number; name?: string }>();
  const [devices, setDevices] = useState<LinkedDevice[]>([]);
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
      select(ticket.code);remember(pref,ticket.code);setSection('Home');
      setTicket(undefined);
    }
  }, () => {
    setChildren([]);
    setError('This family is unavailable. Check your access or reopen the report.');
  }), [owner, ticket,pref]);
  const all = legacy ? [legacy, ...(children ?? [])] : children ?? [];
  useEffect(()=>{if(legacy===null&&children?.length===0&&!ticket&&!error)empty?.()},[legacy,children,ticket,error,empty]);
  const current = all.find(c => c.child === selected) ?? all.find(c => c.connected) ?? all[0];

  useEffect(() => {
    if (!own || !current?.sync) return;
    return watchDevices(current, rows => {
      setDevices(rows);
      if (ticket && rows.some(d => d.code === ticket.code)) setTicket(undefined);
    }, () => setError('Could not check linked devices.'));
  }, [current, own, ticket]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch { setError('Could not save that change. Check the connection and try again.'); }
    finally { setBusy(false); }
  }

  const family=<div className="v-content">
    <Card className="family-children">
      <div className="family-line">
        <CardTitle>{own ? 'Children' : 'Shared with me'}</CardTitle>
        {own && !ticket && <Button variant="ghost" className="p15-link" disabled={busy} onClick={() => run(async () => {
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
        {all.map((c, i) => <button type="button" key={c.child} aria-pressed={current === c} disabled={busy || !!ticket?.name} onClick={() => { select(c.child); remember(pref,c.child); setConfirm(''); }}>
          <span className="family-initial" aria-hidden>{c.name.trim()[0]?.toUpperCase() ?? i + 1}</span>
          <span>{c.name}<small>{c.connected ? 'Connected' : 'Updates stopped'}</small>{section==='Family'&&all.length>1&&<ChildSummary child={c}/>}</span>
          {current === c ? <Check aria-hidden /> : <ChevronRight aria-hidden />}
        </button>)}
      </div>}
    </Card>
    {own && <Parents parent={parent}/>}
    </div>;
  return <>
    {!current&&<h1>Family Hub</h1>}
    {!current&&family}
    {current&&<>
      <SharedReport visit={visit} family={family} key={current.child} child={current} section={section} change={change} picker={
        <label className="p15-picker"><b>{current.name.trim()[0]?.toUpperCase()}</b>
        <select aria-label="Select child" disabled={!!ticket||busy} value={current.child} onChange={e=>{remember(pref,e.target.value);select(e.target.value);setConfirm('')}}>
          {all.map(c=><option key={c.child} value={c.child}>{c.name}</option>)}
        </select>
        </label>}/>
    </>}
    {(!current||section==='Family')&&<>
    <div className="p15-actions">
      {own && current?.connected && current.child !== 'legacy' && <>
        {!ticket && (confirm === 'link' ? <div className="family-confirm">
          <strong>Child sign-in · {current.name}</strong>
          <p>Enable shared history on trusted devices. Each device can see {current.name}’s submitted answers, scores and school marks. Saved results on the new device will join this history.</p>
          <div className="flex flex-wrap gap-3">
            <Button variant="primary" disabled={busy} onClick={() => run(async () => {
              const code = await invite(owner, current);
              setTicket({ code, name: current.name, expires: Date.now() + 600000 });
              setConfirm('');
            })}>Create sign-in code</Button>
            <Button disabled={busy} onClick={() => setConfirm('')}>Cancel</Button>
          </div>
        </div> : <Button variant="primary" className="w-full" disabled={busy} onClick={() => setConfirm('link')}><Link2 aria-hidden />Link a device</Button>)}
        {devices.filter(d => d.child === current.child && d.connected).map(d =>
          <div key={d.source} className="family-line">
            <span>{d.name}<small>Linked {formatDateTime(d.at)}</small></span>
            {confirm === d.source ? <>
              <p>Stop access on this device? Saved results will stay in the report.</p>
              <Button size="sm" disabled={busy} onClick={() => run(async () => { await revokeDevice(d); setConfirm(''); })}>Revoke access</Button>
              <Button size="sm" disabled={busy} onClick={() => setConfirm('')}>Cancel</Button>
            </> : <Button size="sm" onClick={() => setConfirm(d.source)}>Unlink device</Button>}
          </div>)}
      </>}
      {own && !ticket && current?.connected && (confirm === current.child ? <div className="family-confirm">
        <p>Stop updates for {current.name} on all devices? Local results stay on each device. {current.child === 'legacy' ? 'The original report will be hidden.' : 'The existing report stays available.'}</p>
        <div className="flex flex-wrap gap-3">
          <Button disabled={busy} onClick={() => run(async () => { await disconnect(current); setConfirm(''); })}>Confirm disconnect</Button>
          <Button disabled={busy} onClick={() => setConfirm('')}>Cancel</Button>
        </div>
      </div> : <Button variant="ghost" size="sm" className="self-start" onClick={() => setConfirm(current.child)}>Disconnect this profile</Button>)}
      {error && <p role="alert">{error}</p>}
    </div>
    </>}
    {current&&<nav aria-label="Parent pages" className="v-nav">
      {(['Home','Results','Progress','Family'] as const).map((s,i)=>{
        const Icon=[House,ClipboardList,ChartColumn,Users][i];
        return <button key={s} aria-current={section===s?'page':undefined} onClick={()=>change(s)}><Icon size={21}/>{s}</button>
      })}
    </nav>}
  </>;
}

export function FamilyHub({ parent }: { parent: Parent }) {
  const [shared, setShared] = useState<Share[]>([]);
  const pref='v11.home.'+parent.uid;
  const [choice, setChoice] = useState(()=>remember(pref));
  const choose=(id:string)=>{remember(pref,id);setChoice(id)};
  const [error, setError] = useState(false);
  useEffect(() => watchShares(parent, true, setShared, () => { setShared([]); setError(true); }), [parent]);
  const owner = shared.find(s => s.owner === choice)?.owner ?? parent.uid;
  return <>

    {error && <p role="alert">Could not check for reports shared with you. Please reopen this page.</p>}
    {!!shared.length && <div className="family-homes" role="group" aria-label="Families">
      <button aria-pressed={owner === parent.uid} onClick={() => choose(parent.uid)}>My family</button>
      {shared.map(s => <button key={s.owner} aria-pressed={owner === s.owner} onClick={() => choose(s.owner)}>Shared by {s.from}</button>)}
    </div>}
    <Household key={owner} owner={owner} parent={parent} empty={!choice&&shared.length?()=>choose(shared[0].owner):undefined} />
  </>;
}
