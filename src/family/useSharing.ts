import { useEffect, useState } from 'react';
import type { Profile, StoreData } from '../store/model';
import { linkKey, links, oldKey, receipts, saveLinks, type Link } from './links';

function readLinks() {
  try { return links(localStorage); } catch { return []; }
}

export function useSharing(data: StoreData, testing: boolean) {
  const [devices, setDevices] = useState(readLinks);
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
    if (testing || !devices.length) return;
    let stopped = false;
    async function sync(link: Link) {
      const active = () => !stopped && readLinks().some(item => item.profile === link.profile && item.child === link.child && item.owner === link.owner);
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

  async function connect(profile: Profile, code: string) {
    const current = links(localStorage);
    if (current.some(link => link.profile === profile.id)) throw new Error('Already linked');
    const cloud = await import('./cloud');
    const link = await cloud.pair(profile, code);
    const next = [...links(localStorage), link];
    saveLinks(localStorage, next);
    setDevices(next);
  }

  async function disconnect(profile: string) {
    const current = links(localStorage);
    const next = current.filter(link => link.profile !== profile);
    saveLinks(localStorage, next);
    setDevices(next);
    for (const link of current) if (link.profile === profile) localStorage.removeItem(receipts(link));
    if (!next.length) await (await import('./cloud')).logout();
  }

  return { devices, statuses, connect, disconnect, retry: () => retry(n => n + 1) };
}
