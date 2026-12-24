import { emptyStore, type Attempt, type Profile, type SchoolTest, type StoreData } from '../store/model';
import { mergeStores, parseStore } from '../store/persist';

const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const normaliseCode = (value: string) => value.replace(/[\s-]/g, '').toUpperCase();
export const validCode = (code: string) => /^[A-HJ-NP-Z2-9]{16}$/.test(code);
export const validId = (id: string) => /^[a-zA-Z0-9_-]{1,128}$/.test(id);

export function newCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), n => alphabet[n % 32]).join('');
}

export interface Report {
  skipped?:number;
  devices?:{name:string;at:number}[];
  profile: Profile;
  attempts: Attempt[];
  schoolTests: SchoolTest[];
}

// A daily paper may still be open. Never include draft answers from the next day.
function submitted(a: Attempt) {
  const marked = (i: number) => a.markedAt[i] != null;
  return {
    ...a,
    ...(a.reflections && {reflections:Object.fromEntries(Object.entries(a.reflections).filter(([k])=>marked(Number(k))))}),
    current: 0,
    ...(a.hintLevels && { hintLevels: a.hintLevels.map((v, i) => marked(i) ? v : null) }),
    answers: a.answers.map((v, i) => marked(i) ? v : null),
    flagged: a.flagged.map((v, i) => marked(i) && v),
    timeMs: a.timeMs.map((v, i) => marked(i) ? v : 0),
    marks: a.marks.map((v, i) => marked(i) ? v : null),
  };
}

export function reportItems(data: StoreData, id: string, sync = false) {
  const profile = data.profiles.find(p => p.id === id);
  if (!profile || !validId(id)) throw new Error('Missing linked profile');
  const schoolTests = sync ? (data.schoolTests ?? []).filter(t => t.profileId === id) : undefined;
  const items = new Map([['profile', JSON.stringify({ ...profile, schoolTests })]]);
  for (const a of data.attempts) {
    if (a.profileId !== id || !a.markedAt.some(t => t !== null)) continue;
    if (!validId(a.id)) throw new Error('Invalid paper ID');
    items.set('a-' + a.id, JSON.stringify(submitted(a)));
  }
  return items;
}

// Keep the remote view separate. Never merge results into the phone's local practice store.
export function readReport(items: Map<string, string>, id: string, partial=false): Report | null {
  if (!items.has('profile')) return null;
  let skipped=0;
  const attempts: unknown[] = [];
  for (const [key, value] of items) {
    if (key === 'profile') continue;
    let paper;
    try {paper=JSON.parse(value)}
    catch(error){if(!partial)throw error;skipped++;continue}
    if(partial && (!paper || typeof paper!=='object')){skipped++;continue}
    if (paper.profileId !== id || key !== 'a-' + paper.id) throw new Error('Unexpected paper');
    attempts.push(paper);
  }
  const { schoolTests = [], ...profile } = JSON.parse(items.get('profile')!);
  const data = parseStore({ ...emptyStore(), profiles: [profile], attempts, schoolTests });
  if (!data || (!partial && data.unreadable?.length) || data.profiles[0]?.id !== id) throw new Error('Invalid report');
  if (!Array.isArray(schoolTests) || (data.schoolTests?.length ?? 0) !== schoolTests.length ||
    data.schoolTests?.some(t => t.profileId !== id)) throw new Error('Unexpected school test');
  skipped+=data.unreadable?.length??0;
  return { ...(skipped?{skipped}:{}), profile: data.profiles[0], schoolTests: data.schoolTests ?? [], attempts: data.attempts.sort((a, b) => b.createdAt - a.createdAt) };
}

// A device owns its papers. Only the view is combined, never the persisted
// store or upload queue. Restoring a backup on two devices must count once.
export function combineReports(profile: Profile, reports: Report[]): Report {
  let data = emptyStore();
  for (const report of reports) {
    const remap = <T extends { profileId: string }>(row: T) => ({ ...row, profileId: profile.id });
    data = mergeStores(data, {
      ...emptyStore(), profiles: [{ ...report.profile, id: profile.id }],
      attempts: report.attempts.map(remap), schoolTests: report.schoolTests.map(remap),
    });
  }
  return {
    profile: { ...data.profiles[0], id: profile.id, name: profile.name, createdAt: profile.createdAt },
    attempts: data.attempts.reverse(), schoolTests: data.schoolTests ?? [],
  };
}

export function progressView(local: StoreData, profile: Profile, remote: Report): StoreData {
  const own = local.attempts.filter(a => a.profileId === profile.id);
  const schoolTests = (local.schoolTests ?? []).filter(t => t.profileId === profile.id);
  const combined = combineReports({ ...profile, name: remote.profile.name }, [
    { profile, attempts: own, schoolTests }, remote,
  ]);
  const ids = new Set(own.map(a => a.id));
  const unrelated = new Set(local.attempts.filter(a => a.profileId !== profile.id).map(a => a.id));
  return {
    ...local,
    profiles: local.profiles.map(p => p.id === profile.id ? combined.profile : p),
    attempts: combined.attempts.filter(a => !unrelated.has(a.id)).map(a =>
      !ids.has(a.id) && a.completedAt === null ? { ...a, abandonedAt: a.createdAt } : a
    ).reverse(),
    schoolTests: combined.schoolTests,
  };
}
