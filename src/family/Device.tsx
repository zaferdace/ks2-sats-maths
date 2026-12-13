import { useState } from 'react';
import { Cloud, KeyRound } from 'lucide-react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import type { Profile } from '../store/model';
import type { Invitation } from './cloud';
import { normaliseCode, validCode } from './report';
import type { useSharing } from './useSharing';

export function Device({ profile, sharing, open, onConnect, count }: {
  profile?: Profile; sharing: ReturnType<typeof useSharing>; open?: () => void;
  onConnect: (profile: Profile) => void; count: number;
}) {
  const [form, show] = useState(false);
  const [code, setCode] = useState('');
  const [preview, setPreview] = useState<Invitation>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const paired = profile && sharing.devices.some(link => link.profile === profile.id);
  const clean = normaliseCode(code);
  function reset() {
    setCode('');
    setPreview(undefined);
    setError('');
    show(false);
  }
  async function submit() {
    setBusy(true);
    setError('');
    try {
      if (paired) await sharing.disconnect(profile.id);
      else {
        const invitation = preview ?? await (await import('./cloud')).checkCode(clean);
        if (!profile && !invitation.child) return setError('Open a practice profile first, or ask for a Child sign-in code.');
        if (!preview) return setPreview(invitation);
        onConnect(await sharing.connect(profile, invitation));
      }
      reset();
    } catch {
      setPreview(undefined);
      setError('Check the code and connection. Use a new code for a device that is not already linked. Sign out of parent mode first.');
    } finally { setBusy(false); }
  }
  async function cancel() {
    reset();
    if (!sharing.devices.length) {
      const cloud = await import('./cloud');
      if (cloud.auth.currentUser?.isAnonymous) await cloud.logout();
    }
  }
  return (
    <Card>
      <CardTitle className="flex items-center gap-2"><KeyRound aria-hidden />{paired ? 'Family sync' : 'Child sign-in'}{profile && ' · ' + profile.name}</CardTitle>
      {paired ? <>
        <p role="status">{sharing.account?.failed ? 'Sync paused. Check this device’s access.' : sharing.statuses.get(profile.id) ?? 'Connecting…'}</p>
        {sharing.account?.report && <CardDescription>Signed in as {sharing.account.report.profile.name}. My progress brings together results from all linked devices.</CardDescription>}
        <div className="flex flex-wrap gap-3">
          <Button onClick={sharing.retry}><Cloud aria-hidden />Sync now</Button>
          <Button disabled={busy} onClick={submit}>Stop sharing</Button>
        </div>
        <CardDescription>Stopping signs out this profile here. Local results and family reports are kept. Revoke access on the parent phone.</CardDescription>
      </> : form ? <form className="grid min-w-0 gap-3" onSubmit={e => { e.preventDefault(); void submit(); }}>
        {preview ? <div className="family-confirm bg-page">
          <strong>{preview.child ? (profile ? profile.name + ' → ' : 'Sign in as ') + preview.name : 'Add ' + profile?.name + ' to this family?'}</strong>
          {profile && <p>Only continue if all work here belongs to {preview.name ?? profile.name}. This profile will use the name {preview.name ?? profile.name} and share {count} saved {count === 1 ? 'result' : 'results'} with the family. The originals stay here.</p>}
          <p>This browser will remember the sign-in. Anyone using this profile can see this child’s results from every linked device.</p>
        </div> : <>
          <p>Use a private code from your parent’s Family Hub. This shares the child’s name, targets, submitted papers, answers, timings and synced school marks with the family through Firebase. The service operator can access stored data.</p>
          <label className="grid min-w-0 gap-1 font-bold">Pairing code
            <input className="w-full min-w-0" value={code} onChange={e => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" spellCheck={false} maxLength={24} placeholder="XXXX XXXX XXXX XXXX" />
          </label>
        </>}
        <div className="flex flex-wrap gap-3">
          <Button type="submit" variant="primary" disabled={!validCode(clean) || busy}>{busy ? 'Connecting…' : preview ? (!preview.child ? 'Pair and share' : profile ? 'Sign in and combine' : 'Sign in') : 'Continue'}</Button>
          <Button disabled={busy} onClick={cancel}>Cancel</Button>
        </div>
      </form> : <>
        <CardDescription>{profile ? 'Use Add child for a new child, or Link another device to combine this profile’s work with an existing child.' : 'Use Link another device on the parent phone. If you have saved work here, go back and open that profile first.'}</CardDescription>
        <div className="flex flex-wrap gap-3">
          <Button variant="primary" onClick={() => show(true)}>Enter child code</Button>
          {open && <Button onClick={open}>Family link</Button>}
        </div>
      </>}
      {error && <p role="alert">{error}</p>}
    </Card>
  );
}
