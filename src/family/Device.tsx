import { useState } from 'react';
import { Cloud, Smartphone } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import type { Profile } from '../store/model';
import { normaliseCode, validCode } from './report';
import type { useSharing } from './useSharing';

export function Device({ profile, sharing, open }: {
  profile: Profile; sharing: ReturnType<typeof useSharing>; open?: () => void;
}) {
  const [form, show] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const paired = sharing.devices.some(link => link.profile === profile.id);
  const clean = normaliseCode(code);
  async function submit() {
    setBusy(true);
    setError('');
    try {
      if (paired) await sharing.disconnect(profile.id);
      else await sharing.connect(profile, clean);
      setCode('');
      show(false);
    } catch {
      setError('Check the code and connection. Sign out of parent mode on this device before pairing.');
    } finally { setBusy(false); }
  }
  return (
    <Card>
      <CardTitle className="flex items-center gap-2"><Smartphone aria-hidden />Family sync · {profile.name}</CardTitle>
      {paired ? <>
        <p role="status">{sharing.statuses.get(profile.id) ?? 'Connecting…'}</p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={sharing.retry}><Cloud aria-hidden />Sync now</Button>
          <Button disabled={busy} onClick={submit}>Stop sharing</Button>
        </div>
        <CardDescription>Stopping affects only {profile.name}. Existing reports are kept. Use Disconnect on the parent phone to revoke access.</CardDescription>
      </> : form ? <form className="grid min-w-0 gap-3" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <p>On your phone, open Parent report → Add child. Only use a code from your own family. Pairing shares {profile.name}’s name, targets and all submitted papers, answers and timings with that family’s parents through Firebase. The service operator can access stored data. Local results stay here.</p>
        <label className="grid min-w-0 gap-1 font-bold">Pairing code
          <input className="w-full min-w-0" value={code} onChange={e => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={24} placeholder="XXXX XXXX XXXX XXXX" />
        </label>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="primary" disabled={!validCode(clean) || busy}>{busy ? 'Connecting…' : 'Pair and share'}</Button>
          <Button disabled={busy} onClick={() => { show(false); setError(''); setCode(''); }}>Cancel</Button>
        </div>
      </form> : <>
        <CardDescription>Sharing is off for {profile.name}. Each child needs their own code, even on a shared iPad.</CardDescription>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => show(true)}>Pair this iPad</Button>
          {open && <Button onClick={open}>Family link</Button>}
        </div>
      </>}
      {error && <p role="alert">{error}</p>}
    </Card>
  );
}
