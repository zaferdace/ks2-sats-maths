// Persistence (IndexedDB, with a localStorage copy while it fits) plus backup/restore.
// Local persistence is independent of optional parent reports.
import { awaitingMark, isBlank } from '../answer/answer';
import { PAPER_KINDS } from '../gen/types';
import { idbGet, idbSet } from './idb';
import { DEFAULT_TARGETS, emptyStore, paperOf, SCHEMA_VERSION, SCHOOL_PAPERS, type Attempt, type Profile, type SchoolPaper, type SchoolTest, type Targets, type StoreData } from './model';

// The key name predates schema 2; it stays so existing results are found.
export const STORAGE_KEY = 'ks2-arithmetic/v1';

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const isRatString = (s: unknown): boolean => typeof s === 'string' && /^-?\d+\/\d+$/.test(s);
const isIndexList = (s: unknown, size: number): boolean =>
  typeof s === 'string' && (s === '' || s.split(',').every((v) => /^\d+$/.test(v) && Number(v) < size));
const strings = (x: unknown): x is string[] => Array.isArray(x) && x.every((v) => typeof v === 'string');

function isProfile(x: unknown): x is Profile {
  return isObject(x) && typeof x.id === 'string' && typeof x.name === 'string' && typeof x.createdAt === 'number';
}

function validTargets(value: unknown): value is Targets {
  if (!isObject(value)) return false;
  return (Object.keys(DEFAULT_TARGETS) as (keyof Targets)[]).every((key) => {
    const mark = value[key];
    return typeof mark === 'number' && Number.isInteger(mark) && mark >= 0 && mark <= SCHOOL_PAPERS[key].max;
  });
}

const BLOCKS = new Set(['text', 'table', 'bar', 'line', 'pie', 'coords', 'angles', 'rect', 'lshape', 'cuboid', 'grid', 'numberline', 'scale', 'column', 'cubes', 'polygon', 'angleset', 'speak', 'passage']);

/** An input and its encoded answer, checked closely enough that marking and display cannot throw. */
function isInputAndAnswer(input: unknown, answer: unknown): boolean {
  if (!isObject(input) || typeof answer !== 'string') return false;
  switch (input.kind) {
    case 'number':
      return Array.isArray(input.boxes) && input.boxes.every(isObject) && answer.split(';').every(isRatString);
    case 'fraction':
      return isRatString(answer);
    case 'choice':
      return strings(input.options) && isIndexList(answer, input.options.length);
    case 'order':
      return strings(input.items) && isIndexList(answer, input.items.length);
    case 'words':
    case 'gap':
      return strings(input.tokens) && isIndexList(answer, input.tokens.length);
    case 'tf':
      return strings(input.statements) && /^[01](,[01])*$|^$/.test(answer);
    case 'text':
      return true;
    case 'self':
      return typeof input.model === 'string' && strings(input.points);
    default:
      return false; // an input this version does not know
  }
}

function isQuestion(x: unknown): boolean {
  if (!isObject(x) || typeof x.typeId !== 'string' || ![1, 2, 3].includes(x.difficulty as number)) return false;
  if ('format' in x) {
    return (
      (x.format === 'reasoning' || x.format === 'english') &&
      typeof x.marks === 'number' &&
      Array.isArray(x.body) &&
      x.body.every((b) => isObject(b) && BLOCKS.has(b.b as string)) &&
      isInputAndAnswer(x.input, x.answer)
    );
  }
  return Array.isArray(x.parts) && x.parts.every(isObject) && ['int', 'dec', 'frac'].includes(x.kind as string) && isRatString(x.answer);
}

function isAttempt(x: unknown): x is Attempt {
  if (!isObject(x) || !Array.isArray(x.questions)) return false;
  const n = x.questions.length;
  const list = (k: string, ok: (v: unknown) => boolean) => Array.isArray(x[k]) && (x[k] as unknown[]).length === n && (x[k] as unknown[]).every(ok);
  return (
    typeof x.id === 'string' &&
    typeof x.profileId === 'string' &&
    typeof x.paperCode === 'string' &&
    (x.mode === 'daily' || x.mode === 'full' || x.mode === 'practice') &&
    typeof x.createdAt === 'number' &&
    (x.completedAt === undefined || x.completedAt === null || typeof x.completedAt === 'number') &&
    (x.paper === undefined || (PAPER_KINDS as readonly unknown[]).includes(x.paper)) &&
    x.questions.every(isQuestion) &&
    list('answers', (v) => v === null || isObject(v)) &&
    list('flagged', (v) => typeof v === 'boolean') &&
    list('timeMs', (v) => typeof v === 'number') &&
    list('marks', (v) => v === null || typeof v === 'number') &&
    list('markedAt', (v) => v === null || typeof v === 'number')
  );
}

/** Fills in what older versions did not store. */
const normalise = (a: Attempt): Attempt => ({
  ...a,
  ...(a.hintLevels !== undefined && {hintLevels: a.questions.map((_, i) => {
    const level = Array.isArray(a.hintLevels) ? a.hintLevels[i] : null;
    return level != null && [0, 1, 2, 3].includes(level) ? level : null;
  })}),
  paper: a.paper ?? paperOf(a.questions),
  completedAt: a.completedAt ?? null,
  current: typeof a.current === 'number' && a.current >= 0 && a.current < Math.max(a.questions.length, 1) ? a.current : 0,
});

/**
 * Reads unknown JSON (a backup, localStorage or IndexedDB) into StoreData, or null when it is not
 * a store at all. Each profile and paper is checked on its own: one this version cannot read (from a
 * newer version, say) is kept aside in `unreadable` and saved with the rest, never dropped, and is
 * read again by later versions. Version 1 data (arithmetic only, before `paper` existed) is migrated.
 */
export function parseStore(json: unknown): StoreData | null {
  if (!isObject(json) || typeof json.schemaVersion !== 'number' || json.schemaVersion < 1) return null;
  if (!Array.isArray(json.profiles) || !Array.isArray(json.attempts)) return null;
  const unreadable: unknown[] = [];
  const profiles: Profile[] = [];
  for (const p of json.profiles) {
    if (!isProfile(p)) unreadable.push(p);
    else if (p.targets !== undefined && !validTargets(p.targets)) profiles.push({ ...p, targets: undefined });
    else profiles.push(p);
  }
  const attempts = new Map<string, Attempt>();
  const earlier = Array.isArray(json.unreadable) ? json.unreadable : [];
  for (const a of [...json.attempts, ...earlier]) {
    if (!isAttempt(a)) unreadable.push(a);
    else if (!attempts.has(a.id)) attempts.set(a.id, normalise(a));
  }
  const currentProfileId = typeof json.currentProfileId === 'string' ? json.currentProfileId : null;
  const schoolTests = Array.isArray(json.schoolTests) ? json.schoolTests.filter(isSchoolTest).map(tidySchoolTest) : [];
  return {
    schemaVersion: SCHEMA_VERSION,
    profiles,
    attempts: [...attempts.values()],
    currentProfileId,
    ...(unreadable.length > 0 && { unreadable }),
    ...(schoolTests.length > 0 && { schoolTests }),
  };
}

function isSchoolTest(x: unknown): x is SchoolTest {
  return (
    isObject(x) &&
    typeof x.id === 'string' &&
    typeof x.profileId === 'string' &&
    typeof x.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(x.date) &&
    isObject(x.marks) &&
    isObject(x.scaled)
  );
}

/** Keeps only marks and scaled scores that are whole numbers in range, so display cannot break. */
function tidySchoolTest(t: SchoolTest): SchoolTest {
  const marks: SchoolTest['marks'] = {};
  for (const p of Object.keys(SCHOOL_PAPERS) as SchoolPaper[]) {
    const v = (t.marks as Record<string, unknown>)[p];
    if (typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= SCHOOL_PAPERS[p].max) marks[p] = v;
  }
  const scaled: SchoolTest['scaled'] = {};
  for (const s of ['maths', 'reading', 'gps'] as const) {
    const v = (t.scaled as Record<string, unknown>)[s];
    if (typeof v === 'number' && Number.isInteger(v) && v >= 80 && v <= 120) scaled[s] = v;
  }
  return { id: t.id, profileId: t.profileId, date: t.date, ...(typeof t.label === 'string' && t.label.trim() && { label: t.label.trim().slice(0, 40) }), marks, scaled };
}

/** How far an attempt has got: marked questions, then answered questions, then time spent. */
const progress = (a: Attempt): number[] => [
  a.marks.filter((m) => m !== null).length,
  a.mission || a.detective ? a.answers.filter(x => x?.checked).length : 0,
  a.answers.filter((x) => !isBlank(x)).length,
  a.timeMs.reduce((s, t) => s + t, 0),
];

const ahead = (x: number[], y: number[]): boolean => {
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
};

const keyOf = (x: unknown): string => (isObject(x) && typeof x.id === 'string' ? `id:${x.id}` : JSON.stringify(x));

// Backups can come from two devices where different answers were marked after submission.
// Start with the furthest paper and carry across only reviews of the same submitted answer.
function mergeAttempt(local: Attempt, incoming: Attempt): Attempt {
  const newer = ahead(progress(incoming), progress(local)) ? incoming : local;
  const other = newer === local ? incoming : local;
  if (newer.paperCode !== other.paperCode || newer.questions.length !== other.questions.length) return newer;
  const hintLevels = newer.questions.map((_, i) => {
    const level = newer.hintLevels?.[i] ?? null;
    const alt = other.hintLevels?.[i];
    return alt != null && newer.markedAt[i] === other.markedAt[i] ? Math.max(level ?? 0, alt) : level;
  });
  const base = (other.togetherAt ?? 0) > (newer.togetherAt ?? 0)
    ? {...newer,togetherAt:other.togetherAt,together:other.together} : newer;
  const merged = hintLevels.some((v, i) => v !== (newer.hintLevels?.[i] ?? null))
    ? { ...base, hintLevels } : base;
  const answers = [...newer.answers];
  const marks = [...newer.marks];
  let changed = false;
  for (const [i, q] of newer.questions.entries()) {
    const current = answers[i];
    const candidate = other.answers[i];
    if (!current || !candidate || current.text !== candidate.text || marks[i] === null ||
        newer.markedAt[i] !== other.markedAt[i] || other.marks[i] === null) continue;
    const pending = awaitingMark(q, current) && !awaitingMark(q, candidate);
    const updated = (candidate.reviewedAt ?? 0) > (current.reviewedAt ?? 0);
    const accepted = candidate.accepted && !current.accepted && !current.reviewedAt;
    if (pending || updated || accepted) {
      answers[i] = candidate;
      marks[i] = other.marks[i];
      changed = true;
    }
  }
  return changed ? { ...merged, answers, marks } : merged;
}

/** Union by id; for the same attempt the incoming copy wins only when it has got further. */
export function mergeStores(base: StoreData, incoming: StoreData): StoreData {
  const profiles = new Map(base.profiles.map((p) => [p.id, p]));
  for (const p of incoming.profiles) {
    const here = profiles.get(p.id);
    if (here?.targets && (here.targetsUpdatedAt ?? 0) >= (p.targetsUpdatedAt ?? 0)) {
      profiles.set(p.id, { ...p, targets: here.targets, targetsUpdatedAt: here.targetsUpdatedAt });
    } else profiles.set(p.id, p);
  }
  const attempts = new Map(base.attempts.map((a) => [a.id, a]));
  for (const a of incoming.attempts) {
    const existing = attempts.get(a.id);
    attempts.set(a.id, existing ? mergeAttempt(existing, a) : a);
  }
  const unreadable = new Map([...(base.unreadable ?? []), ...(incoming.unreadable ?? [])].map((x) => [keyOf(x), x]));
  for (const a of attempts.values()) unreadable.delete(`id:${a.id}`);
  // School tests: union by id; what is here wins over the backup's copy of the same entry.
  const schoolTests = new Map((incoming.schoolTests ?? []).map((t) => [t.id, t]));
  for (const t of base.schoolTests ?? []) schoolTests.set(t.id, t);
  return {
    schemaVersion: SCHEMA_VERSION,
    profiles: [...profiles.values()],
    attempts: [...attempts.values()].sort((x, y) => x.createdAt - y.createdAt),
    currentProfileId: base.currentProfileId ?? incoming.currentProfileId,
    ...(unreadable.size > 0 && { unreadable: [...unreadable.values()] }),
    ...(schoolTests.size > 0 && { schoolTests: [...schoolTests.values()].sort((a, b) => b.date.localeCompare(a.date)) }),
  };
}

const resultCount = (data: StoreData, profileId: string | null) =>
  data.attempts.filter((a) => a.profileId === profileId).length +
  (data.schoolTests ?? []).filter((t) => t.profileId === profileId).length +
  (data.unreadable ?? []).filter((entry) => isObject(entry) && entry.profileId === profileId).length;

/**
 * Restores a backup into what is here. When the profile in use has no papers yet (a new iPad), the
 * app switches to the backup's profile, and empty profiles with the same name as a restored one go.
 */
export function restoreBackup(base: StoreData, incoming: StoreData): StoreData {
  const merged = mergeStores(base, incoming);
  if (resultCount(merged, merged.currentProfileId) > 0) return merged;
  const restoredNames = new Set(incoming.profiles.map((p) => p.name.trim().toLowerCase()));
  const incomingIds = new Set(incoming.profiles.map((p) => p.id));
  const profiles = merged.profiles.filter(
    (p) => incomingIds.has(p.id) || p.targets || resultCount(merged, p.id) > 0 || !restoredNames.has(p.name.trim().toLowerCase()),
  );
  const best =
    (incoming.currentProfileId && resultCount(merged, incoming.currentProfileId) > 0 ? incoming.currentProfileId : null) ??
    [...incoming.profiles].sort((x, y) => resultCount(merged, y.id) - resultCount(merged, x.id))[0]?.id ??
    merged.currentProfileId;
  const current = profiles.some((p) => p.id === best) ? best : (profiles[0]?.id ?? null);
  return { ...merged, profiles, currentProfileId: current };
}

/** The localStorage copy, or null when there is none or it cannot be read. */
function readLocal(storage: Storage | undefined): { raw: string | null; data: StoreData | null } {
  try {
    const raw = storage?.getItem(STORAGE_KEY) ?? null;
    if (!raw) return { raw: null, data: null };
    try {
      return { raw, data: parseStore(JSON.parse(raw)) };
    } catch {
      return { raw, data: null };
    }
  } catch {
    return { raw: null, data: null };
  }
}

export function loadStore(storage: Storage | undefined = globalThis.localStorage): StoreData {
  return readLocal(storage).data ?? emptyStore();
}

// Attempt snapshots are immutable. During typing only the open paper needs serialising again.
// Keep the existing JSON shape for older installations and backup readers.
const serialisedPapers = new WeakMap<Attempt, string>();
function storeJson({ attempts, ...rest }: StoreData) {
  const papers = attempts.map((attempt) => {
    let json = serialisedPapers.get(attempt);
    if (json === undefined) {
      json = JSON.stringify(attempt);
      serialisedPapers.set(attempt, json);
    }
    return json;
  });
  return `${JSON.stringify(rest).slice(0, -1)},"attempts":[${papers.join(',')}]}`;
}

/** Returns false when the browser refused to save (e.g. storage full). */
export function saveStore(data: StoreData, storage: Storage | undefined = globalThis.localStorage): boolean {
  try {
    storage?.setItem(STORAGE_KEY, storeJson(data));
    return true;
  } catch {
    return false;
  }
}

// ---- Durable storage -------------------------------------------------------

/** Key-value access to IndexedDB (replaceable in tests). */
export interface KeyValue {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
}

const indexedDb: KeyValue = { get: idbGet, set: idbSet };
const DB_KEY = 'store';
const SAVED_AT_KEY = 'ks2-sats/saved-at';
/** Copies that could not be read at all are kept under their own keys, never overwritten. */
export const UNREADABLE_PREFIX = 'unreadable-';

interface Saved {
  savedAt: number;
  data: unknown;
}

function localSavedAt(storage: Storage | undefined): number {
  try {
    return Number(storage?.getItem(SAVED_AT_KEY)) || 0;
  } catch {
    return 0;
  }
}

const hasContent = (d: StoreData | null): d is StoreData =>
  d !== null && (d.profiles.length > 0 || d.attempts.length > 0 || (d.schoolTests?.length ?? 0) > 0 || (d.unreadable?.length ?? 0) > 0);

/**
 * Loads the newest copy that can be read: IndexedDB, or localStorage when that is newer (or
 * IndexedDB is empty, the first time after the move to IndexedDB). Loading never overwrites a stored
 * copy; one that cannot be read at all is kept aside first. `durable` is false when IndexedDB can't
 * be used.
 */
export async function loadDurable(
  db: KeyValue = indexedDb,
  storage: Storage | undefined = globalThis.localStorage,
): Promise<{ data: StoreData; durable: boolean }> {
  const local = readLocal(storage);
  const localAt = localSavedAt(storage);
  try {
    const saved = (await db.get(DB_KEY)) as Saved | undefined;
    const fromDb = isObject(saved) ? parseStore(saved.data) : null;
    const now = Date.now();
    if (local.raw && !local.data) await db.set(`${UNREADABLE_PREFIX}local-${now}`, local.raw);
    if (saved !== undefined && !fromDb) await db.set(`${UNREADABLE_PREFIX}db-${now}`, saved);
    const dbAt = isObject(saved) && typeof saved.savedAt === 'number' ? saved.savedAt : 0;
    if (hasContent(fromDb) && (!hasContent(local.data) || dbAt >= localAt)) return { data: fromDb, durable: true };
    if (hasContent(local.data)) {
      if (saved === undefined) await db.set(DB_KEY, { savedAt: localAt, data: local.data } satisfies Saved);
      return { data: local.data, durable: true };
    }
    return { data: fromDb ?? local.data ?? emptyStore(), durable: true };
  } catch {
    return { data: local.data ?? emptyStore(), durable: false };
  }
}

/** Storages found full: they are not tried again (IndexedDB carries on). */
const full = new WeakSet<Storage>();

/** Saves everywhere it can. Returns false only when nothing could be saved. */
export async function saveDurable(
  data: StoreData,
  now: number,
  db: KeyValue = indexedDb,
  storage: Storage | undefined = globalThis.localStorage,
): Promise<boolean> {
  // localStorage first: it is synchronous, so it lands even if the app is closing.
  let local = false;
  if (storage && !full.has(storage)) {
    local = saveStore(data, storage);
    if (local) {
      try {
        storage.setItem(SAVED_AT_KEY, String(now));
      } catch {
        local = false;
      }
    } else {
      full.add(storage);
    }
  }
  try {
    await db.set(DB_KEY, { savedAt: now, data } satisfies Saved);
    return true;
  } catch {
    return local;
  }
}

/** Asks the browser not to evict our data under storage pressure. */
export function requestPersistentStorage(): void {
  void navigator.storage?.persist?.().catch(() => undefined);
}

export const backupFileName = (now = new Date()): string =>
  `ks2-sats-backup-${now.toISOString().slice(0, 10)}.json`;
