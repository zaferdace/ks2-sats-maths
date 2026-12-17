import { CloudCheck, CloudOff, CloudSync } from 'lucide-react';
import { syncMessages, type SyncState } from './sync';

const labels = { syncing: 'Syncing', synced: 'Synced', failed: 'Sync failed', offline: 'Offline' };

export function SyncBadge({ state, retry }: { state: SyncState; retry: () => void }) {
  const Icon = state === 'synced' ? CloudCheck : state === 'syncing' ? CloudSync : CloudOff;
  return <button type="button" className="sync-badge" data-sync={state}
    title={syncMessages[state]} aria-label={labels[state] + ' · Sync now'}
    disabled={state === 'syncing'} onClick={retry}>
    <Icon size={21} aria-hidden />
    <span aria-live="polite">{labels[state]}</span>
  </button>;
}
