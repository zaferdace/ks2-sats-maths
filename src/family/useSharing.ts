import { useEffect, useMemo, useState } from 'react';
import { newId, type Profile, type StoreData } from '../store/model';
import { progressView, type Report } from './report';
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
  const [statuses, setStatuses] = useState(new Map<string, string>());
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const resume = () => retry(n => n + 1);
    const reload = (event: StorageEvent) => {
      if (event.key === null || event.key === linkKey || event.key === oldKey) setDevices(readLinks());
    };
    window.addEventListener('storage', reload);
    window.addEventListener('online', resume);
    window.addEventListener('offline', resume);
    window.addEventListener('pageshow', resume);
    return () => {
      window.removeEventListener('storage', reload);
      window.removeEventListener('online', resume);
      window.removeEventListener('offline', resume);
      window.removeEventListener('pageshow', resume);
    };
  }, []);

  useEffect(() => {
    if (!current || current.child === 'legacy') return;
    let stop: (() => void) | undefined;
    let live = true;
    const fail = () => {
      if (!live) return;
      live = false;
      stop?.();
      setHistory({ link: current, failed: true });
    };
    void import('./cloud').then(async cloud => {
      await cloud.auth.authStateReady();
      if (!live) return;
      if (!cloud.auth.currentUser?.isAnonymous) return fail();
      let enabled = false;
      stop = cloud.watchAccount(current, report => {
        if (!live) return;
        setHistory({ link: current, report: report ?? undefined });
        // The owner may enable multi-device sync while this app is open.
        if (report && !enabled) { enabled = true; retry(n => n + 1); }
      }, fail);
    }).catch(fail);
    return () => { live = false; stop?.(); };
  }, [current]);

  useEffect(() => {
    if (testing || !devices.length) return;
    let stopped = false;
    async function sync(link: Link) {
      const active = () => !stopped && readLinks().some(item => item.profile === link.profile && item.child === link.child && item.owner === link.owner && item.source === link.source);
      const status = (message: string) => {
        if (active()) setStatuses(old => new Map(old).set(link.profile, message));
      };
      status('Checking for new results…');
      if (!navigator.onLine) return status('Offline · results will sync when this app is online.');
      try {
        await (await import('./cloud')).publish(data, link, active);
        status('Submitted results synced');
      } catch {
        status('Sync paused. Check your connection or stop sharing and pair again.');
      }
    }
    // Isolate errors. Revoking one child must not block a sibling.
    for (const link of devices) void sync(link);
    return () => { stopped = true; };
  }, [devices, data, testing, attempt]);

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

  return { devices, statuses, connect, disconnect, view, account,
    retry: () => { setDevices(readLinks()); retry(n => n + 1); } };
}
