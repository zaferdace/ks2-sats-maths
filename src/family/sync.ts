export type SyncState = 'syncing' | 'synced' | 'offline' | 'failed';

export const syncMessages: Record<SyncState, string> = {
  syncing: 'Checking for new results…',
  synced: 'Submitted results synced',
  offline: 'Offline · results will sync when this app is online.',
  failed: 'Sync paused. Retrying automatically. Check your connection and family access.',
};

export const retryDelay = (failures: number) => Math.min(300_000, 5000 * 2 ** failures);

// One independent retry chain per linked child. Firestore commits can remain
// pending offline. Late completions must not update receipts or the new status.
export function startSync(
  publish: (active: () => boolean) => Promise<void>,
  connected: () => boolean,
  online: () => boolean,
  status: (state: SyncState) => void,
) {
  let stopped = false;
  let failures = 0;
  let timer: ReturnType<typeof setTimeout>;
  async function run() {
    if (stopped || !connected()) return;
    if (!online()) {
      status('offline');
      return; // the online event restarts this chain
    }
    let current = true;
    const active = () => current && !stopped && connected();
    const fail = () => {
      if (!active()) return;
      current = false;
      clearTimeout(timer);
      status(online() ? 'failed' : 'offline');
      timer = setTimeout(run, retryDelay(failures++));
    };
    status('syncing');
    timer = setTimeout(fail, 60_000);
    try {
      await publish(active);
      if (!active()) return;
      clearTimeout(timer);
      current = false;
      status('synced');
    } catch {
      fail();
    }
  }
  void run();
  return () => { stopped = true; clearTimeout(timer); };
}
