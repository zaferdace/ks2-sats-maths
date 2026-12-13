import { describe, expect, it } from 'vitest';
import { emptyAnswer } from '../answer/answer';
import { typesOf } from '../gen/catalog';
import { scaledScore, STANDARD } from '../gen/exam';
import { isItem, SUBJECT_OF, type PaperKind } from '../gen/types';
import { makePaper } from '../makePaper';
import { addAttempt, addProfile, emptyStore, saveSchoolTest, scoreOf, setAnswer, setSelfMark, submitSession } from '../store/model';
import { mergeStores, parseStore, restoreBackup } from '../store/persist';
import { dailyPlan, slowCorrect } from './daily';
import { mathsMarks, mockResults, periodReport } from './parent';
import { recentShare } from './readiness';
import { collectRecords, type QuestionRecord } from './stats';

const now = new Date(2026, 11, 13, 12).getTime();
const day = 86_400_000;
const make = (paper: PaperKind, size?: number) =>
  makePaper('p', [], { paper, size, mode: 'full', mock: size === undefined }, now, 'MERT26')!;

describe('daily practice', () => {
  it.each(['arithmetic', 'reasoning', 'gps', 'spelling', 'reading'] as const)('revisits missed %s skills and fills ten slots', (paper) => {
    const subject = SUBJECT_OF[paper];
    for (const type of typesOf(paper)) {
      const missed = { paper, typeId: type.id, correct: false, at: now - 3 * day, timeMs: 0 } as QuestionRecord;
      const plan = dailyPlan([missed], subject, now);
      expect(plan.types?.[0]).toBe(type.id);
      const attempt = makePaper('p', [], plan, now, 'SMART1')!;
      expect(attempt?.questions, type.id).toHaveLength(10);
      expect(attempt.questions.some((q) => q.typeId === type.id), type.id).toBe(true);
      expect(attempt.mode).toBe('practice');
      expect(dailyPlan([missed], subject, now - day).types).not.toContain(type.id);
    }
  });

  it('distinguishes a slow correct answer from a missed mark and compares adjacent periods', () => {
    const paper = submitSession(make('arithmetic'), now);
    const [first, second] = collectRecords([paper]);
    const slow = { ...first, marks: 1, correct: true, timeMs: 70_000 };
    expect(slowCorrect(slow)).toBe(true);
    const stats = periodReport([slow, second, { ...second, at: now - 7 * day }], 7, now);
    expect(stats.current.rate).toBe(50);
    expect(stats.previous.rate).toBe(0);
    expect(stats.lost[0][1]).toBe(1);
    expect(stats.slow).toEqual([slow]);
    expect(periodReport([slow], 30, now).previous.rate).toBeNull();
  });
});

describe('marked results and backups', () => {
  it('keeps a same-name school-only profile and its scores connected after restore', () => {
    const local = saveSchoolTest(addProfile(emptyStore(), 'Mert', now, 'here'), {
      id: 'school', profileId: 'here', date: '2026-12-10', marks: { arithmetic: 36 }, scaled: {},
    });
    const backup = addAttempt(addProfile(emptyStore(), 'Mert', now, 'p'), make('reasoning'));
    const restored = parseStore(JSON.parse(JSON.stringify(restoreBackup(local, backup))))!;
    expect(restored.profiles.map((p) => p.id)).toEqual(['here', 'p']);
    expect(restored.schoolTests).toEqual(local.schoolTests);
    expect(restored.attempts).toEqual(backup.attempts);
  });

  it('combines reviews of different answers without counting unfinished marking in estimates', () => {
    let paper = make('reading');
    const [i, j] = paper.questions.flatMap((q, index) => isItem(q) && q.input.kind === 'self' ? [index] : []);
    for (const index of [i, j]) paper = setAnswer(paper, index, { ...emptyAnswer(), text: 'Here is my answer.' });
    paper = submitSession(paper, now);
    const local = addAttempt(emptyStore(), setSelfMark(paper, i, 1));
    const other = addAttempt(emptyStore(), setSelfMark(paper, j, 0));
    expect(recentShare(local.attempts, 'reading')).toBeNull();
    const merged = mergeStores(local, other);
    expect(scoreOf(merged.attempts[0])).toMatchObject({ pending: 0, score: 1 });
    expect(recentShare(merged.attempts, 'reading')?.papers).toBe(1);
    expect(recentShare([submitSession(make('reading', 1), now)], 'reading')).toBeNull();
    expect(recentShare([submitSession(make('spelling', 10), now)], 'spelling')).toBeNull();
  });

  it('requires distinct timed papers and uses the official 2026 scale', () => {
    const first = submitSession(make('arithmetic'), now);
    const second = submitSession(make('reasoning'), now + 1);
    const third = submitSession(make('reasoning'), now + 2);
    expect(mathsMarks(mockResults([first, second])).total).toBeNull();
    const result = mathsMarks(mockResults([first, second, third]));
    expect(result.reasoning2?.id).toBe(second.id);
    expect(result.reasoning3?.id).toBe(third.id);
    expect(result.total).toBe(0);
    expect(scaledScore('maths', 2)).toBeNull();
    expect(scaledScore('maths', 78)).toBe(105);
    expect(scaledScore('maths', 94)).toBe(110);
    expect(scaledScore('maths', 110)).toBe(120);
    expect(STANDARD.reading).toEqual({ max: 50, expected: 25, higher: 39 });
    expect(STANDARD.gps).toEqual({ max: 70, expected: 34, higher: 55 });
  });
});
