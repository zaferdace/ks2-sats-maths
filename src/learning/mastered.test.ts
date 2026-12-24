import { describe, it, expect } from 'vitest';
import { emptyAnswer, maxMarks } from '../answer/answer';
import { SUBJECT_OF } from '../gen/types';
import { makePaper } from '../makePaper';
import { localDay } from '../stats/daily';
import type { Attempt } from '../store/model';
import { evidence, skillId, ranking } from './evidence';
import { suggest } from './plan';

const now = new Date(2026, 11, 24, 12).getTime();
const today = localDay(now);
describe('V14 mastery from existing records', () => {
  for (const [paper, id, n] of [
    ['gps', 'g-determiners', 7],
    ['gps', 'g-pronouns', 6],
    ['arithmetic', 'dec-sub', 7],
  ] as const) {
    const subject = SUBJECT_OF[paper];
    const pool = makePaper(
      'p',
      [],
      { mode: 'practice', paper, path: { mode: 'adaptive', skill: id } },
      now,
      'V14OLD',
    )!.questions;
    const mock = makePaper('p', [], { mode: 'full', mock: true, paper }, now, 'V14MIX')!;
    const gap = paper === 'gps' ? 'g-apostrophes' : 'add-three';
    const filler = mock.questions.find((q) => skillId(q) !== id && skillId(q) !== gap && maxMarks(q) === 1)!;
    function record(count: number, day: number, timed: boolean, misses = 0, offset = 0): Attempt {
      const at = now + 86400000 * day;
      const qs = pool.slice(offset, offset + count);
      if (timed) while (qs.length < (paper === 'gps' ? 50 : 40)) qs.push(filler);
      const marks = qs.map((_, i) => (i < misses ? 0 : 1));
      return {
        ...mock,
        id: 'paper' + day,
        createdAt: at,
        completedAt: at,
        questions: qs,
        marks,
        answers: qs.map(() => ({ ...emptyAnswer(), whole: '1' })),
        markedAt: qs.map(() => at),
        timeMs: qs.map(() => 1000),
        flagged: qs.map(() => false),
        ...(timed ? {} : { timeLimitMs: undefined, mock: false, hintLevels: qs.map(() => 0) }),
      };
    }
    const level = (data: Attempt[], day = 0) => evidence(data, subject, today + day).levels.find((l) => l.id === id)!;
    it(id + ' earns Mastered at 88, then a trophy only on a fresh mixed answer after a week', () => {
      const old = record(n, 0, true);
      const json = JSON.stringify(old);
      expect(level([old])).toMatchObject({ score: 88, band: 'mastered', criteria: [true, true, true, false, true] });
      expect(level([old, record(1, 6, false, 0, n)], 6).band).toBe('mastered');
      expect(level([old], 7)).toMatchObject({ band: 'mastered', recallDue: true });
      const later = record(1, 7, false, 0, n);
      expect(level([old, { ...later, together: true }], 7).band).toBe('mastered');
      expect(level([old, { ...later, followUp: [0] }], 7).band).toBe('mastered');
      expect(level([old, { ...later, mode: 'practice' }], 7).band).toBe('mastered');
      const data = [old, later];
      expect(level(data, 7)).toMatchObject({ band: 'fullyMastered', score: 100 });
      expect(level(data, 37).band).toBe('revision');
      expect(ranking(evidence(data, subject, today + 7), paper).at(-1)).toBe(id);
      expect(JSON.stringify(old)).toBe(json);
    });
    it(id + ' requires all milestones for a trophy and honours the threshold', () => {
      expect(level([record(5, 0, true, 1)])).toMatchObject({ band: 'mastered', score: 80 });
      expect(level([record(4, 0, true)]).band).toBe('revision');
      expect(level([record(5, 0, true, 2)]).band).toBe('weak');
      expect(level([record(5, 0, false), record(1, 7, false, 0, 5)], 7)).toMatchObject({ band: 'mastered', score: 88 });
      expect(level([record(5, 0, true, 1), record(1, 7, false, 0, 5)], 7).band).toBe('fullyMastered');
      expect(level([record(5, 0, true), { ...record(1, 7, false, 0, 5), hintLevels: [1], mock: false }], 7).band).toBe(
        'mastered',
      );
    });
    it(id + ' schedules the check in mixed work behind confirmed gaps', () => {
      const old = record(n, 0, true);
      const due = suggest([old], subject, today + 7);
      expect(due[0]).toEqual({ paper, mode: 'adaptive' });
      expect(ranking(evidence([old], subject, today + 7), paper)[0]).toBe(id);
      const a = makePaper('p', [], { mode: 'practice', paper, path: { mode: 'adaptive', skill: gap } }, now, 'V14GAP')!;
      const weak = {
        ...a,
        completedAt: now,
        markedAt: a.questions.map(() => now),
        answers: a.questions.map(() => ({ ...emptyAnswer(), whole: '1' })),
        marks: a.questions.map(() => 0),
      };
      expect(suggest([old, weak], subject, today + 7)[0].skill).toBe(gap);
    });
  }
});
