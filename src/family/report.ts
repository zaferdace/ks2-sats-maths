import { emptyStore, type Attempt, type Profile, type StoreData } from '../store/model';
import { parseStore } from '../store/persist';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const normaliseCode = (value: string) => value.replace(/[\s-]/g, '').toUpperCase();
export const validCode = (code: string) => /^[A-HJ-NP-Z2-9]{16}$/.test(code);
export const validId = (id: string) => /^[a-zA-Z0-9_-]{1,128}$/.test(id);

export function newCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => alphabet[n % 32]).join('');
}

export interface Report {
  profile: Profile;
  attempts: Attempt[];
}

// A daily paper may still be open. Never include draft answers from the next day.
function submitted(a: Attempt) {
  const marked = (i: number) => a.markedAt[i] != null;
  return {
    ...a,
    current: 0,
    answers: a.answers.map((v, i) => marked(i) ? v : null),
    flagged: a.flagged.map((v, i) => marked(i) && v),
    timeMs: a.timeMs.map((v, i) => marked(i) ? v : 0),
    marks: a.marks.map((v, i) => marked(i) ? v : null),
  };
}

export function reportItems(data: StoreData, id: string) {
  const profile = data.profiles.find(p => p.id === id);
  if (!profile || !validId(id)) throw new Error('Missing linked profile');
  const items = new Map([['profile', JSON.stringify(profile)]]);
  for (const a of data.attempts) {
    if (a.profileId !== id || !a.markedAt.some(t => t !== null)) continue;
    if (!validId(a.id)) throw new Error('Invalid paper ID');
    items.set('a-' + a.id, JSON.stringify(submitted(a)));
  }
  return items;
}

// Keep the remote view separate. Never merge results into the phone's local practice store.
export function readReport(items: Map<string, string>, id: string): Report | null {
  if (!items.has('profile')) return null;
  const attempts: unknown[] = [];
  for (const [key, value] of items) {
    if (key === 'profile') continue;
    const paper = JSON.parse(value);
    if (paper.profileId !== id || key !== 'a-' + paper.id) throw new Error('Unexpected paper');
    attempts.push(paper);
  }
  const data = parseStore({ ...emptyStore(), profiles: [JSON.parse(items.get('profile')!)], attempts });
  if (!data || data.unreadable?.length || data.profiles[0]?.id !== id) throw new Error('Invalid report');
  return { profile: data.profiles[0], attempts: data.attempts.sort((a, b) => b.createdAt - a.createdAt) };
}
