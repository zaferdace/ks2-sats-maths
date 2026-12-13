import { useEffect, useState } from 'react';
import type { StoreData } from '../store/model';

const key = 'sats-family/profile-v1';
function linked() {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function useSharing(data: StoreData, testing: boolean) {
  const [id, setId] = useState(linked);
  const [status, setStatus] = useState('Checking connection…');
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!id) return;
    const resume = () => retry(n => n + 1);
    window.addEventListener('online', resume);
    window.addEventListener('offline', resume);
    window.addEventListener('pageshow', resume);
    return () => {
      window.removeEventListener('online', resume);
      window.removeEventListener('offline', resume);
      window.removeEventListener('pageshow', resume);
    };
  }, [id]);

  useEffect(() => {
    if (!id || testing) return;
    let stopped = false;
    const active = () => !stopped && linked() === id;
    void Promise.resolve().then(async () => {
      if (!active()) return;
      setStatus('Checking for new results…');
      if (navigator.onLine) await (await import('./cloud')).publish(data, id, active);
    }).then(() => {
      if (active()) setStatus(navigator.onLine ? 'Submitted results synced' : 'Offline · results will sync when this app is online.');
    }).catch(() => {
      if (active()) setStatus('Sync paused. Check your connection or disconnect and pair again.');
    });
    return () => { stopped = true; };
  }, [id, data, testing, attempt]);

  async function connect(profile: string, code: string) {
    const cloud = await import('./cloud');
    await cloud.pair(profile, code);
    localStorage.removeItem(cloud.receipts);
    localStorage.setItem(key, profile);
    setId(profile);
  }

  async function disconnect() {
    localStorage.removeItem(key);
    setId(null);
    const cloud = await import('./cloud');
    localStorage.removeItem(cloud.receipts);
    await cloud.logout();
  }

  return { id, status, connect, disconnect, retry: () => retry(n => n + 1) };
}
