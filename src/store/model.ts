// App data and the pure functions that change it. React state holds one StoreData value;
// persist.ts writes it to localStorage.
import { allowsMethod, isBlank, awaitingMark, emptyAnswer, markFor, maxMarks, type AnswerInput } from '../answer/answer';
import type { GrammarTopicId } from '../english/types';
import { DAYS } from '../gen/blueprint';
import { isItem, SUBJECT_OF, type AnyQuestion, type LevelChoice, type PaperKind, type Subject } from '../gen/types';

/** 2: attempts carry `paper` and marks can be 0-2. Version 1 data is migrated on load. */
export const SCHEMA_VERSION = 2;

export const DEFAULT_TARGETS = { arithmetic: 38, reasoning2: 29, reasoning3: 29 };
export type Targets = typeof DEFAULT_TARGETS;

export interface Profile {
  targets?: Targets;
  targetsUpdatedAt?: number;
  id: string;
  name: string;
  createdAt: number;
}

/** A daily paper (five sessions), a whole paper in one go, or a short practice of one topic. */
export type Mode = 'daily' | 'full' | 'practice';

/** What the home screen asks for. */
export type PathMode='adaptive'|'checkup'|'challenge';
export interface PathTask {mode:PathMode; skill?:string}
export interface StartRequest {
  path?:PathTask;
  retry?: AnyQuestion[];
  detective?: boolean;
  mission?: boolean;
  focusSkill?: string;
  paper: PaperKind;
  mode: Mode;
  level?: LevelChoice;
  /** Words in a spelling test, texts in a reading paper. */
  size?: number;
  /** Practice: the GPS question types or spelling groups to draw from, and their name. */
  types?: string[];
  groups?: string[];
  topic?: string;
  /** A grammar topic practice (English Topics screen): narrows the types to that topic. */
  grammarTopic?: GrammarTopicId;
  /** A timed mock test: the real paper's length, time and (English) mixed level. */
  mock?: boolean;
  smart?: boolean;
}

export interface Attempt {
  path?:PathTask;
  // Only the original answer is marked. These are the pupil's optional reflections.
  reflections?: Record<number,string>;
  followUp?: number[];
  together?: boolean;
  togetherAt?: number;
  paused?: boolean;
  cutoff?: {score: number; total: number; pending: number};
  late?: boolean[];
  /** Highest hint opened per question. Missing or null means no tracking. */
  hintLevels?: (number | null)[];
  mock?: boolean;
  /** Guided activities have independent resume slots alongside other practice. */
  detective?: boolean;
  mission?: boolean;
  id: string;
  profileId: string;
  paperCode: string;
  paper: PaperKind;
  mode: Mode;
  /** English only: the level picked when the paper was made. */
  level?: LevelChoice;
  /** Practice only: what is being practised ("Commas", "Silent letters"). */
  topic?: string;
  createdAt: number;
  completedAt: number | null;
  /** Set when a new paper of the same kind was started instead: it no longer counts as in progress. */
  abandonedAt?: number;
  /** A mock test's time allowed, as in the real test. */
  timeLimitMs?: number;
  smart?: boolean;
  questions: AnyQuestion[]; // snapshot of the paper
  answers: (AnswerInput | null)[];
  flagged: boolean[];
  timeMs: number[]; // time spent on each question
  marks: (number | null)[]; // awarded marks; null until that question's session is submitted
  markedAt: (number | null)[];
  current: number; // question on screen
}

export interface StoreData {
  schemaVersion: number;
  profiles: Profile[];
  attempts: Attempt[];
  currentProfileId: string | null;
  /** Papers this version could not read (e.g. saved by a newer version): kept and saved, never dropped. */
  unreadable?: unknown[];
  /** Results of tests sat at school (mock SATs), typed in by a grown-up. */
  schoolTests?: SchoolTest[];
}

/** The papers of the real tests, with their marks: what a school mock is marked out of. */
export const SCHOOL_PAPERS = {
  arithmetic: { label: 'Maths Paper 1: arithmetic', max: 40, subject: 'maths' },
  reasoning2: { label: 'Maths Paper 2: reasoning', max: 35, subject: 'maths' },
  reasoning3: { label: 'Maths Paper 3: reasoning', max: 35, subject: 'maths' },
  reading: { label: 'Reading', max: 50, subject: 'reading' },
  gps1: { label: 'Grammar and punctuation (Paper 1)', max: 50, subject: 'gps' },
  spelling: { label: 'Spelling (Paper 2)', max: 20, subject: 'gps' },
} as const;
export type SchoolPaper = keyof typeof SCHOOL_PAPERS;
export type SchoolSubject = 'maths' | 'reading' | 'gps';

/** One test sat at school: raw marks per paper and scaled scores per subject, whichever are known. */
export interface SchoolTest {
  id: string;
  profileId: string;
  /** The day it was sat, "2026-11-20". */
  date: string;
  /** "Autumn mock", "Practice week"... */
  label?: string;
  marks: Partial<Record<SchoolPaper, number>>;
  /** Scaled scores, 80 to 120 (100 is the expected standard). */
  scaled: Partial<Record<SchoolSubject, number>>;
}

/** Adds a school test, or replaces the one with the same id. Newest first. */
export function saveSchoolTest(data: StoreData, test: SchoolTest): StoreData {
  const others = (data.schoolTests ?? []).filter((t) => t.id !== test.id);
  return { ...data, schoolTests: [...others, test].sort((a, b) => b.date.localeCompare(a.date)) };
}

export function removeSchoolTest(data: StoreData, id: string): StoreData {
  return { ...data, schoolTests: (data.schoolTests ?? []).filter((t) => t.id !== id) };
}

/** Raw marks for a subject when every one of its papers has a mark, with the marks available. */
export function schoolSubjectMarks(test: SchoolTest, subject: SchoolSubject): { marks: number; max: number } | null {
  const papers = (Object.keys(SCHOOL_PAPERS) as SchoolPaper[]).filter((p) => SCHOOL_PAPERS[p].subject === subject);
  if (papers.some((p) => test.marks[p] === undefined)) return null;
  return { marks: papers.reduce((s, p) => s + test.marks[p]!, 0), max: papers.reduce((s, p) => s + SCHOOL_PAPERS[p].max, 0) };
}

/** A contiguous block of questions answered and submitted together. */
export interface Session {
  from: number; // inclusive index
  to: number; // exclusive index
  day: number | null; // 1-5 in daily mode
}

export const emptyStore = (): StoreData => ({
  schemaVersion: SCHEMA_VERSION,
  profiles: [],
  attempts: [],
  currentProfileId: null,
});

export const newId = (): string =>
  typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export function addProfile(data: StoreData, name: string, now: number, id = newId()): StoreData {
  const profile: Profile = { id, name: name.trim(), createdAt: now };
  return { ...data, profiles: [...data.profiles, profile], currentProfileId: id };
}

export const selectProfile = (data: StoreData, id: string | null): StoreData => ({ ...data, currentProfileId: id });

export const renameProfile = (data: StoreData, id: string, name: string): StoreData =>
  name.trim() ? { ...data, profiles: data.profiles.map((p) => (p.id === id ? { ...p, name: name.trim() } : p)) } : data;

/** Removes a profile, but only one with no papers: results are never deleted from here. */
export function removeProfile(data: StoreData, id: string): StoreData {
  if (data.attempts.some((a) => a.profileId === id) || (data.schoolTests ?? []).some((t) => t.profileId === id)) return data;
  return {
    ...data,
    profiles: data.profiles.filter((p) => p.id !== id),
    currentProfileId: data.currentProfileId === id ? null : data.currentProfileId,
  };
}

/** Paper of attempts saved before `paper` existed (maths only). */
export const paperOf = (questions: AnyQuestion[]): PaperKind =>
  questions.length > 0 && isItem(questions[0]) ? 'reasoning' : 'arithmetic';

export function createAttempt(
  profileId: string,
  mode: Mode,
  paperCode: string,
  questions: AnyQuestion[],
  now: number,
  id = newId(),
  paper: PaperKind = paperOf(questions),
  level?: LevelChoice,
): Attempt {
  const n = questions.length;
  return {
    id,
    profileId,
    paperCode,
    paper,
    mode,
    ...(level !== undefined && { level }),
    createdAt: now,
    completedAt: null,
    questions,
    answers: Array(n).fill(null),
    flagged: Array(n).fill(false),
    timeMs: Array(n).fill(0),
    marks: Array(n).fill(null),
    markedAt: Array(n).fill(null),
    current: 0,
  };
}

export const addAttempt = (data: StoreData, attempt: Attempt): StoreData => ({
  ...data,
  attempts: [...data.attempts, attempt],
});

export const replaceAttempt = (data: StoreData, attempt: Attempt): StoreData => ({
  ...data,
  attempts: data.attempts.map((a) => (a.id === attempt.id ? attempt : a)),
});

export const findAttempt = (data: StoreData, id: string): Attempt | undefined =>
  data.attempts.find((a) => a.id === id);

const inProgress = (a: Attempt) => a.completedAt === null && a.abandonedAt === undefined;

export function hintsAllowed(a: Attempt) {
  return a.path?.mode!=='checkup' && a.path?.mode!=='challenge' && !isMock(a) && !a.mock && a.paper !== 'arithmetic';
}

export function recordHint(a: Attempt, i: number, level: number): Attempt {
  if (!hintsAllowed(a) || !a.questions[i] || a.marks[i] !== null || a.answers[i]?.checked ||
      ![1, 2, 3].includes(level) || (a.hintLevels?.[i] ?? 0) >= level) return a;
  const hintLevels = a.hintLevels?.slice() ?? a.questions.map(() => null);
  hintLevels[i] = level;
  return { ...a, hintLevels };
}

export const isMock = (a: Attempt): boolean => a.timeLimitMs !== undefined || !!a.mock;

/**
 * The profile's unfinished paper of one kind, if any (the most recent one). Practice is separate, and
 * so are mock tests: starting a mock never puts a daily paper aside.
 */
export function activeAttempt(data: StoreData, profileId: string, paper: PaperKind, mock = false): Attempt | undefined {
  return data.attempts
    .filter((a) => a.profileId === profileId && a.paper === paper && a.mode !== 'practice' && isMock(a) === mock && inProgress(a))
    .sort((a, b) => b.createdAt - a.createdAt)[0];
}

/** The profile's unfinished topic practice in a subject, if any. */
export function activePractice(data: StoreData, profileId: string, subject: Subject): Attempt | undefined {
  return data.attempts
    .filter((a) => a.profileId === profileId && a.mode === 'practice' && !a.path && !a.mission && !a.detective && SUBJECT_OF[a.paper] === subject && inProgress(a))
    .sort((a, b) => b.createdAt - a.createdAt)[0];
}

/** The unfinished paper, mock or practice a new start would replace. */
export function replacedBy(data: StoreData, profileId: string, paper: PaperKind, mode: Mode, mock = false): Attempt | undefined {
  return mode === 'practice' ? activePractice(data, profileId, SUBJECT_OF[paper]) : activeAttempt(data, profileId, paper, mock);
}

/** Starts a paper: the unfinished one of the same kind is put aside (kept, but no longer in progress). */
export function startAttempt(data: StoreData, attempt: Attempt, now: number): StoreData {
  if (attempt.path || attempt.mission || attempt.detective) return addAttempt(data, attempt);
  const old = replacedBy(data, attempt.profileId, attempt.paper, attempt.mode, isMock(attempt));
  const kept = old ? replaceAttempt(data, { ...old, abandonedAt: now }) : data;
  return addAttempt(kept, attempt);
}

/** Questions in one day of a daily paper: 8 for arithmetic, 5 for reasoning. */
export const perDay = (attempt: Attempt): number => Math.ceil(attempt.questions.length / DAYS);

/** Session containing a question index. */
export function sessionAt(attempt: Attempt, index: number): Session {
  if (attempt.mode !== 'daily') return { from: 0, to: attempt.questions.length, day: null };
  const size = perDay(attempt);
  const day = Math.floor(index / size) + 1;
  return { from: (day - 1) * size, to: Math.min(day * size, attempt.questions.length), day };
}

/** The session still to be submitted, or null when the paper is complete. */
export function openSession(attempt: Attempt): Session | null {
  const first = attempt.marks.findIndex((m) => m === null);
  return first === -1 ? null : sessionAt(attempt, first);
}

const setAt = <T>(list: T[], index: number, value: T): T[] => list.map((v, i) => (i === index ? value : v));

export const setAnswer = (attempt: Attempt, index: number, answer: AnswerInput | null): Attempt => ({
  ...attempt,
  answers: setAt(attempt.answers, index, answer),
  ...(attempt.cutoff && {late: setAt(attempt.late ?? attempt.questions.map(()=>false),index,true)}),
});

export const toggleFlag = (attempt: Attempt, index: number): Attempt => ({
  ...attempt,
  flagged: setAt(attempt.flagged, index, !attempt.flagged[index]),
});

export const setCurrent = (attempt: Attempt, index: number): Attempt => ({ ...attempt, current: index });

export function addTime(attempt: Attempt, index: number, ms: number): Attempt {
  if (ms <= 0) return attempt;
  return { ...attempt, timeMs: setAt(attempt.timeMs, index, attempt.timeMs[index] + Math.round(ms)) };
}

/** Marks the open session. Completing the last session completes the paper. */
export function submitSession(attempt: Attempt, now: number): Attempt {
  const session = openSession(attempt);
  if (!session) return attempt;
  const inSession = (i: number) => i >= session.from && i < session.to;
  const marks = attempt.marks.map((m, i) => (inSession(i) ? markFor(attempt.questions[i], attempt.answers[i]) : m));
  const markedAt = attempt.markedAt.map((t, i) => (inSession(i) ? now : t));
  const complete = marks.every((m) => m !== null);
  return {
    ...attempt,
    marks,
    markedAt,
    completedAt: complete ? now : null,
    current: complete ? attempt.current : Math.min(session.to, attempt.questions.length - 1),
  };
}

export interface Score {
  score: number; // awarded marks
  total: number; // available marks, not counting answers still to be marked
  pending: number; // written answers still to be marked
  pendingMarks: number; // the marks they are worth
}

/** Awarded and available marks for the questions in [from, to). */
export function scoreOf(attempt: Attempt, from = 0, to = attempt.questions.length): Score {
  const out: Score = { score: 0, total: 0, pending: 0, pendingMarks: 0 };
  for (let i = from; i < to; i++) {
    const q = attempt.questions[i];
    if (attempt.marks[i] !== null && awaitingMark(q, attempt.answers[i])) {
      out.pending++;
      out.pendingMarks += maxMarks(q);
      continue;
    }
    out.score += attempt.marks[i] ?? 0;
    out.total += maxMarks(q);
  }
  return out;
}

// Only change the requested submitted calculation. Do not regrade historical papers.
export function setMethodMark(a: Attempt, i: number, award: boolean): Attempt {
  const q = a.questions[i];
  const previous = a.answers[i];
  if (!q || !previous || isBlank(previous) || !allowsMethod(q) || a.markedAt[i] == null ||
      a.marks[i] !== (award ? 0 : 1) || !!previous.methodMark === award) return a;
  const updated = { ...previous, methodMark: award, reviewedAt: Math.max(Date.now(), (previous.reviewedAt ?? 0) + 1) };
  if (markFor(q, updated) !== (award ? 1 : 0)) return a;
  return { ...a, answers: setAt(a.answers, i, updated), marks: setAt(a.marks, i, award ? 1 : 0) };
}

/** Gives a written explanation its marks (after Finish, or changed later by a grown-up). */
export function setSelfMark(attempt: Attempt, index: number, mark: number): Attempt {
  const q = attempt.questions[index];
  if (!isItem(q) || q.input.kind !== 'self') return attempt;
  const self = Math.max(0, Math.min(Math.round(mark), q.marks));
  const answers = setAt(attempt.answers, index, { ...(attempt.answers[index] ?? emptyAnswer()), self, checked: true, reviewedAt: Date.now() });
  const marks = attempt.marks[index] === null ? attempt.marks : setAt(attempt.marks, index, self);
  return { ...attempt, answers, marks };
}

/** A grown-up accepts (or no longer accepts) a typed reading answer the app marked wrong. */
export function setAccepted(attempt: Attempt, index: number, accepted: boolean): Attempt {
  const q = attempt.questions[index];
  const prev = attempt.answers[index];
  if (!isItem(q) || q.input.kind !== 'text' || !prev) return attempt;
  const answer: AnswerInput = { ...prev, accepted, reviewedAt: Date.now() };
  if (!accepted) delete answer.accepted;
  const answers = setAt(attempt.answers, index, answer);
  const marks = attempt.marks[index] === null ? attempt.marks : setAt(attempt.marks, index, markFor(q, answer));
  return { ...attempt, answers, marks };
}
