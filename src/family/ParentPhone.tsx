import { useEffect, useState } from 'react';
import { ArrowLeft, ChevronRight, ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { PAPER_NAME } from '../gen/catalog';
import { ParentScreen } from '../screens/ParentScreen';
import { ResultScreen } from '../screens/ResultScreen';
import { scoreOf, sessionAt } from '../store/model';
import { formatDateTime } from '../ui/time';
import { auth, invite, login, logout, revoke, watchLink, watchReport, type LinkState } from './cloud';
import type { Report } from './report';

function SharedReport({ id }: { id: string }) {
  const [report, setReport] = useState<Report | null>(null);
  const [updated, setUpdated] = useState(0);
  const [error, setError] = useState(false);
  const [review, setReview] = useState<{ id: string; at: number; index?: number }>();
  useEffect(() => watchReport(id, (data, at) => {
    setReport(data);
    setUpdated(at);
    setError(false);
  }, () => setError(true)), [id]);
  useEffect(() => {
    if (review?.index != null) document.getElementById('review-' + review.index)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [review]);
  if (error) return <p role="alert">Could not load the report. Please reopen this page.</p>;
  if (!report) return <p role="status">Waiting for the iPad to sync…</p>;
  const { profile, attempts } = report;
  const paper = attempts.find(a => a.id === review?.id);
  const back = () => setReview(undefined);
  if (paper && review) return <ResultScreen attempt={paper} at={review.at} justFinished={false}
    fromParent onHome={back} onReport={back} />;
  const sessions = attempts.flatMap(a => [...new Set(a.markedAt)].flatMap(at => {
    if (at === null) return [];
    const { from, to } = sessionAt(a, a.markedAt.indexOf(at));
    return [{ id: a.id, at, name: PAPER_NAME[a.paper], ...scoreOf(a, from, to) }];
  })).sort((a, b) => b.at - a.at);
  return <ParentScreen profile={profile} attempts={attempts}
    onOpen={(id, at, index) => setReview({ id, at, index })}>
    <Card>
      <CardTitle>Recent work</CardTitle>
      <CardDescription>Read only · Last update {formatDateTime(updated)}. Edit marks and targets on the iPad.</CardDescription>
      {!sessions.length && <p>Marked papers will appear here.</p>}
      {sessions.slice(0, 10).map(s =>
        <button key={s.id + s.at} className="parent-row" onClick={() => setReview(s)}>
          <span>{s.name}<small>{formatDateTime(s.at)}</small></span>
          <strong>{s.pending ? 'To mark' : s.score + ' / ' + s.total}</strong><ChevronRight aria-hidden />
        </button>)}
    </Card>
  </ParentScreen>;
}

export default function ParentPhone({ close }: { close: () => void }) {
  const [session, setSession] = useState<'loading' | 'guest' | 'parent' | 'device'>('loading');
  const [link, setLink] = useState<LinkState>();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState('');
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const refresh = () => setOnline(navigator.onLine);
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    return () => {
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
    };
  }, []);
  const [now, setNow] = useState(Date.now);
  useEffect(() => auth.onAuthStateChanged(user => {
    setLink(undefined);
    setError('');
    setSession(!user ? 'guest' : user.isAnonymous ? 'device' : 'parent');
  }), []);
  useEffect(() => {
    if (session !== 'parent') return;
    return watchLink(setLink, () => {
      setLink(undefined);
      setError('Access denied. Sign out and use the authorised parent Google account.');
    });
  }, [session]);
  useEffect(() => {
    if (!link?.code) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [link?.code]);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try { await action(); setConfirm(false); }
    catch { setError('Could not connect. Check your connection and allow the Google sign-in window.'); }
    finally { setBusy(false); }
  }
  const seconds = Math.max(0, Math.ceil(((link?.expiry || 0) - now) / 1000));
  const activeCode = link?.code && seconds > 0;
  return <div className="page family-phone">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Button size="sm" onClick={close}><ArrowLeft aria-hidden />Back to practice</Button>
      {session === 'parent' && <Button size="sm" disabled={busy} onClick={() => run(logout)}>Sign out</Button>}
    </div>
    {!online && <p role="status">Offline · waiting for a connection to refresh this report.</p>}
    {error && <p className="banner" role="alert">{error}</p>}
    {session === 'loading' || (session === 'parent' && !link && !error) ? <p role="status">Connecting…</p> : null}
    {session === 'guest' && <Card>
      <CardTitle className="flex items-center gap-2"><ShieldCheck aria-hidden />Parent report</CardTitle>
      <CardDescription>Use the parent Google account on your phone to view marked papers and track progress. No pupil profile is needed here.</CardDescription>
      <Button variant="primary" className="self-start" disabled={busy} onClick={() => run(login)}>Sign in with Google</Button>
    </Card>}
    {session === 'device' && <p>Open this page on the parent phone. This device is set up for practice.</p>}
    {link && !link.profile && <Card>
      <CardTitle>Connect your iPad</CardTitle>
      <p>On the iPad, open your child’s profile, then My progress → Parent report → Pair this iPad.</p>
      {activeCode ? <>
        <strong className="family-code">{link.code!.match(/.{4}/g)?.join(' ')}</strong>
        <CardDescription>Private one-time code · {Math.floor(seconds / 60)}m {seconds % 60}s left. Keep this page open.</CardDescription>
        <Button onClick={() => run(revoke)} disabled={busy}>Cancel code</Button>
      </> : <Button variant="primary" onClick={() => run(invite)} disabled={busy || !online}>{link.code ? 'Code expired · try again' : 'Create pairing code'}</Button>}
    </Card>}
    {link?.profile && <>
      <SharedReport key={link.profile} id={link.profile} />
      <Card>
        {confirm ? <>
          <p>Stop updates and hide this report? Stored results stay in Firebase and on the iPad. Pair the same profile again to reconnect.</p>
          <Button disabled={busy} onClick={() => run(revoke)}>Confirm disconnect</Button>
          <Button onClick={() => setConfirm(false)}>Cancel</Button>
        </> : <Button onClick={() => setConfirm(true)}>Disconnect iPad</Button>}
      </Card>
    </>}
  </div>;
}
