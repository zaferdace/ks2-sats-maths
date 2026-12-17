import { useEffect, useMemo, useState } from 'react';
import { newId, type Profile, type StoreData } from '../store/model';
import { progressView, type Report } from './report';
import { retryDelay, startSync, type SyncState } from './sync';
import type { Invitation } from './cloud';
import { linkKey, links, oldKey, receipts, saveLinks, type Link } from './links';

function readLinks() {
  try { return links(localStorage); } catch { return []; }
}

export function useSharing(data: StoreData, testing: boolean) {
  const [devices, setDevices] = useState(readLinks);
  const [history, setHistory] = useState<{ link: Link; report?: Report; failed?: boolean }>();
  const profile = data.profiles.find(p => p.id === data.currentProfileId);
  const current = devices.find(link => link.profile === profile?.id);
  const account = history?.link === current ? history : undefined;
  const view = useMemo(() => !testing && profile && account?.report ? progressView(data, profile, account.report) : data,
    [data, profile, account, testing]);
  const [statuses, setStatuses] = useState(new Map<string, SyncState>());
  // Keep sending the last submitted snapshot while the next paper is open.
  // Typing answers must neither cancel the upload nor start a new one.
  const [snapshot, setSnapshot] = useState(data);
  if (!testing && snapshot !== data) setSnapshot(data);
  const [attempt, retry] = useState(0);
  const failedLink = account?.failed ? current : undefined;
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const resume = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (failedLink && navigator.onLine) setDevices(readLinks());
        retry(n => n + 1);
      }, 150);
    };
    const visible = () => { if (document.visibilityState === 'visible') resume(); };
    document.addEventListener('visibilitychange', visible);
    window.addEventListener('focus', visible);
    const reload = (event: StorageEvent) => {
      if (event.key === null || event.key === linkKey || event.key === oldKey) setDevices(readLinks());
    };
    window.addEventListener('storage', reload);
    window.addEventListener('online', resume);
    window.addEventListener('offline', resume);
    window.addEventListener('pageshow', resume);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', visible);
      window.removeEventListener('focus', visible);
      window.removeEventListener('storage', reload);
      window.removeEventListener('online', resume);
      window.removeEventListener('offline', resume);
      window.removeEventListener('pageshow', resume);
    };
  }, [failedLink]);

  useEffect(() => {
    if (!current || current.child === 'legacy') return;
    const link = current;
    let stopped = false;
    let stop: (() => void) | undefined;
    let failures = 0;
    let timer: ReturnType<typeof setTimeout>;
    let enabled = false;
    function subscribe() {
      let live = true;
      const fail = () => {
        if (stopped || !live) return;
        live = false;
        stop?.();
        setHistory({ link, failed: true });
        timer = setTimeout(subscribe, retryDelay(failures++));
      };
      void import('./cloud').then(async cloud => {
        await cloud.auth.authStateReady();
        if (stopped || !live) return;
        if (!cloud.auth.currentUser?.isAnonymous) return fail();
        stop = cloud.watchAccount(link, report => {
          if (stopped || !live) return;
          failures = 0;
          setHistory({ link, report: report ?? undefined });
          // Multi-device sharing may be enabled while the app is open.
          if (report && !enabled) { enabled = true; retry(n => n + 1); }
        }, fail);
      }).catch(fail);
    }
    subscribe();
    return () => { stopped = true; clearTimeout(timer); stop?.(); };
  }, [current]);

  useEffect(() => {
    const cancel = devices.filter(link => snapshot.profiles.some(p => p.id === link.profile)).map(link =>
      startSync(
        async active => {
          const cloud = await import('./cloud');
          if (active()) await cloud.publish(snapshot, link, active);
        },
        () => readLinks().some(item => item.profile === link.profile && item.child === link.child &&
          item.owner === link.owner && item.source === link.source),
        () => navigator.onLine,
        state => setStatuses(old => new Map(old).set(link.profile, state)),
      ));
    return () => cancel.forEach(stop => stop());
  }, [devices, snapshot, attempt]);

  const state = current && statuses.get(current.profile);
  const syncState: SyncState | undefined = !current ? undefined : state === 'offline' ? state :
    account?.failed ? 'failed' : state ?? 'syncing';

  async function connect(existing: Profile | undefined, invitation: Invitation) {
    if (!existing && !invitation.child) throw new Error('Select a profile');
    const profile = existing ?? { id: newId(), name: invitation.name!, createdAt: Date.now() };
    const current = links(localStorage);
    if (current.some(link => link.child === invitation.child && link.owner === invitation.owner)) throw new Error('Already here');
    if (current.some(link => link.profile === profile.id)) throw new Error('Already linked');
    const cloud = await import('./cloud');
    const link = await cloud.pair(profile, invitation);
    const next = [...links(localStorage), link];
    saveLinks(localStorage, next);
    setDevices(next);
    return { ...profile, name: invitation.name ?? profile.name };
  }

  async function disconnect(profile: string) {
    const current = links(localStorage);
    const next = current.filter(link => link.profile !== profile);
    saveLinks(localStorage, next);
    setDevices(next);
    for (const link of current) if (link.profile === profile) localStorage.removeItem(receipts(link));
    if (!next.length) await (await import('./cloud')).logout();
  }

  return { devices, syncState, connect, disconnect, view, account,
    retry: () => { setDevices(readLinks()); retry(n => n + 1); } };
}
