import { useEffect, useState, type ReactNode } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowLeft, Copy, ShieldCheck } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { auth, login, logout, type Parent } from './cloud';
import { FamilyHub } from './FamilyHub';

function PhoneLink() {
  const url = new URL(import.meta.env.BASE_URL + '#parent', location.origin).href;
  const [label, setLabel] = useState('Copy family link');
  return <Card className="phone-link">
    <QRCodeSVG value={url} size={152} marginSize={4} title="Open Family Hub on your phone" />
    <div>
      <CardTitle>Open on your phone</CardTitle>
      <CardDescription>Scan with your camera, then sign in on your phone. This link contains no child data.</CardDescription>
      <a href={url}>{url}</a>
      <Button size="sm" onClick={async () => {
        try { await navigator.clipboard.writeText(url); setLabel('Copied'); }
        catch { setLabel('Hold the link above to copy'); }
      }}><Copy aria-hidden />{label}</Button>
    </div>
  </Card>;
}

export default function ParentPhone({ close, children, linked }: { linked: boolean; close: () => void; children?: ReactNode }) {
  const [session, setSession] = useState<'loading' | 'guest' | 'device' | Parent>('loading');
  const [busy, setBusy] = useState(false);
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
  useEffect(() => auth.onAuthStateChanged(user => {
    setError('');
    setSession(!user ? 'guest' : user.isAnonymous ? 'device' : { uid: user.uid, email: user.email ?? '' });
  }), []);
  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try { await action(); }
    catch { setError('Could not connect. Check your connection and allow the Google sign-in window.'); }
    finally { setBusy(false); }
  }
  return <div className="page family-phone">
    <div className="p15-account flex flex-wrap items-center justify-between gap-2">
      <Button size="sm" onClick={close}><ArrowLeft aria-hidden />Back to practice</Button>
      {typeof session === 'object' && <Button size="sm" disabled={busy} onClick={() => run(logout)}>Sign out</Button>}
    </div>
    {!online && <p role="status">Offline · waiting for a connection to refresh this report.</p>}
    {error && <p className="banner" role="alert">{error}</p>}
    {session === 'loading' && <p role="status">Connecting…</p>}
    {session === 'guest' && <Card>
      <CardTitle className="flex items-center gap-2"><ShieldCheck aria-hidden />Family Hub · Parent report</CardTitle>
      <CardDescription>Use your own Google account to connect your children’s profiles or view a report shared by another parent.</CardDescription>
      <Button variant="primary" className="self-start" disabled={busy} onClick={() => run(login)}>Sign in with Google</Button>
    </Card>}
    {session === 'device' && <h1>Family Hub</h1>}
    {session === 'device' && !linked && <Button className="self-start" disabled={busy} onClick={() => run(logout)}>Return to parent sign-in</Button>}
    {(session === 'device' || session === 'guest') && children}
    {typeof session === 'object' && <FamilyHub key={session.uid} parent={session} />}
    {(session==='guest'||session==='device')&&<PhoneLink/>}
    {typeof session==='object' && <details className="family-access p15-qr"><summary>Open on another phone · QR code</summary><p>{session.email}</p><PhoneLink /></details>}
  </div>;
}
