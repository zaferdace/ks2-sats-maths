import { validCode, validId } from './report';

export type Link = { profile: string; owner: string; child: string; source?: string };
export const oldKey = 'sats-family/profile-v1';
export const linkKey = 'sats-family/links-v5';
export const legacy = (profile: string): Link => ({ profile, owner: '', child: 'legacy' });
export const receipts = (link: Link) => link.child === 'legacy'
  ? 'sats-family/sent-v1' : 'sats-family/sent-v5/' + link.owner + '/' + link.child + (link.source ? '/' + link.source : '');

// Keep the v4 binding, receipts, anonymous UID and database paths intact.
export function links(storage: Storage): Link[] {
  const id = storage.getItem(oldKey);
  const result = id && validId(id) ? [legacy(id)] : [];
  const saved: unknown = JSON.parse(storage.getItem(linkKey) ?? '[]');
  if (!Array.isArray(saved)) throw new Error('Cannot read Family sync links');
  for (const entry of saved) {
    if (!entry || typeof entry.profile !== 'string' || !validId(entry.profile)
      || typeof entry.owner !== 'string' || !validId(entry.owner)
      || typeof entry.child !== 'string' || !validCode(entry.child)
      || (entry.source !== undefined && (typeof entry.source !== 'string' || !validId(entry.source)))
      || result.some(link => link.profile === entry.profile)) throw new Error('Invalid profile link');
    result.push(entry);
  }
  return result;
}

export function saveLinks(storage: Storage, next: Link[]) {
  storage.setItem(linkKey, JSON.stringify(next.filter(link => link.child !== 'legacy')));
  if (!next.some(link => link.child === 'legacy')) storage.removeItem(oldKey);
}
