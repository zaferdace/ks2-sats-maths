import { useState } from 'react';
import { Cloud, Smartphone } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import type { Profile } from '../store/model';
import { normaliseCode, validCode } from './report';
import type { useSharing } from './useSharing';

export function Device({ profile, sharing, open }: {
  profile: Profile; sharing: ReturnType<typeof useSharing>; open: () => void;
}) {
  const [form, show] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const clean = normaliseCode(code);
  async function submit() {
    setBusy(true);
    setError('');
    try {
      if (sharing.id) await sharing.disconnect();
      else await sharing.connect(profile.id, clean);
      setCode('');
      show(false);
    } catch {
      setError('Check the code and connection. Sign out of parent mode on this device before pairing.');
    } finally { setBusy(false); }
  }
  return (
    <Card>
      <CardTitle className="flex items-center gap-2"><Smartphone aria-hidden />Family sync</CardTitle>
      {sharing.id ? <>
        <p role="status">{sharing.id === profile.id ? sharing.status : 'Another profile is linked on this device.'}</p>
        <div className="flex flex-wrap gap-3">
          {sharing.id === profile.id && <Button onClick={sharing.retry}><Cloud aria-hidden />Sync now</Button>}
          <Button disabled={busy} onClick={submit}>Stop sharing</Button>
        </div>
        <CardDescription>Stopping keeps existing reports. Use Disconnect on the parent phone to revoke access.</CardDescription>
      </> : form ? <form className="grid min-w-0 gap-3" onSubmit={e => { e.preventDefault(); void submit(); }}>
        <p>On your phone, open Parent report and create a code. Enter it here to share {profile.name}’s name, targets and past and future marked papers, including answers and timings, with the parent via Firebase. Your local results stay here.</p>
        <label className="grid min-w-0 gap-1 font-bold">Pairing code
          <input className="w-full min-w-0" value={code} onChange={e => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={24} placeholder="XXXX XXXX XXXX XXXX" />
        </label>
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="primary" disabled={!validCode(clean) || busy}>{busy ? 'Connecting…' : 'Pair and share'}</Button>
          <Button disabled={busy} onClick={() => { show(false); setError(''); setCode(''); }}>Cancel</Button>
        </div>
      </form> : <>
        <CardDescription>View this profile’s submitted work on a parent’s phone. Sharing is off.</CardDescription>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => show(true)}>Pair this iPad</Button>
          <Button onClick={open}>View as parent</Button>
        </div>
      </>}
      {error && <p role="alert">{error}</p>}
    </Card>
  );
}
