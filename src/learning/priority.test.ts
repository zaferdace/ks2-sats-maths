import { describe, it, expect } from 'vitest';
import { emptyAnswer, maxMarks } from '../answer/answer';
import type { PaperKind } from '../gen/types';
import { makePaper } from '../makePaper';
import { localDay } from '../stats/daily';
import type { Attempt } from '../store/model';
import { evidence, ranking } from './evidence';
import { suggest, codeFor, decode } from './plan';

const now = new Date(2026, 11, 24, 12).getTime(),
  today = localDay(now);
function sample(paper: PaperKind, skill: string, pattern: string, age = 1, seed = 'PRIO01'): Attempt {
  const at = now - age * 86400000;
  const a = makePaper('p', [], { paper, mode: 'practice', path: { mode: 'adaptive', skill } }, at, seed)!;
  return {
    ...a,
    path: undefined,
    completedAt: at,
    answers: a.questions.map((_, i) => (pattern[i] ? { ...emptyAnswer(), whole: '1' } : null)),
    marks: a.questions.map((q, i) => (pattern[i] ? (pattern[i] === '+' ? maxMarks(q) : 0) : null)),
    markedAt: a.questions.map((_, i) => (pattern[i] ? at : null)),
  };
}
describe('V13 priority', () => {
  for (const [subject, paper, id, other] of [
    ['maths', 'arithmetic', 'dec-sub', 'add-three'],
    ['english', 'gps', 'g-prepositions', 'g-apostrophes'],
  ] as const) {
    const level = (...a: Attempt[]) => evidence(a, subject, today).levels[0];
    const create = (pattern: string, age = 1) => sample(paper, id, pattern, age);
    it(subject + ' puts both genuine gaps ahead of an old or untracked skill', () => {
      const missing =
        subject === 'maths'
          ? { ...sample('reasoning', 'r-number-line', '----', 9), together: true }
          : sample('gps', 'g-suffixes', '+', 9);
      const a = [missing, create('--+++'), sample(paper, other, '-+--')];
      const old = JSON.stringify(a);
      expect(level(missing).band).toBe('insufficient');
      const plan = suggest(a, subject, today);
      expect(plan.map((t) => t.skill)).toEqual([other, id]);
      expect(decode(subject, today, codeFor(subject, today, plan))).toEqual(plan);
      expect(ranking(evidence(a, subject, today), paper).slice(0, 2)).toEqual([other, id]);
      expect(JSON.stringify(a)).toBe(old);
    });
    it(subject + ' separates limited evidence, revision and confirmed misses', () => {
      expect(level(create('--')).band).toBe('insufficient');
      expect(level(create('++-')).band).toBe('revision');
      expect(level(create('--+')).band).toBe('weak');
      expect(level(create('--++++++++')).band).toBe('revision');
      expect(level(create('--+', 30)).band).toBe('revision');
      const one = create('-----');
      expect(level({ ...one, questions: one.questions.map(() => one.questions[0]) }).band).toBe('insufficient');
      expect(level({ ...one, followUp: [1, 2, 3] }).band).toBe('insufficient');
      expect(level({ ...one, together: true }).band).toBe('insufficient');
      expect(level({ ...one, topic: 'Retry mistakes' }).band).toBe('insufficient');
    });
    it(subject + ' checks mixed performance separately and requires retention for mastery', () => {
      const focused = create('++++++++++', 10);
      const mixed = { ...sample(paper, id, '--+', 1, 'PRIO02'), mode: 'full' as const };
      expect(level(focused, mixed).band).toBe('weak');
      expect(level(focused, mixed).why).toContain('mixed');
      const good = { ...sample(paper, id, '+++++', 1, 'PRIO02'), mode: 'full' as const };
      expect(level(good).band).toBe('revision');
      expect(level(focused, good).band).toBe('mastered');
      expect(evidence([focused, good], subject, today + 30).levels[0].band).toBe('revision');
    });
    it(subject + ' includes marked sections, keeps both tasks stable and re-evaluates tomorrow', () => {
      const partial = { ...create('--+', 0), mode: 'daily' as const, completedAt: null };
      const plan = suggest([partial], subject, today);
      expect(plan[0].skill).toBe(id);
      const completed = {
        ...sample(paper, id, '++++++++++', 0, 'PRIO03'),
        path: { mode: 'adaptive' as const, skill: id },
        completedAt: now + 1,
        markedAt: Array(10).fill(now + 1),
      };
      expect(suggest([partial, completed], subject, today)).toEqual(plan);
      const tomorrow = suggest([partial, completed], subject, today + 1);
      expect(tomorrow[0]).toEqual({ paper, mode: 'adaptive' });
      expect(ranking(evidence([partial, completed], subject, today + 1), paper)[0]).toBe(id);
    });
  }
  it('does not turn old untracked grammar attempts or hints into weak skills', () => {
    const a = sample('gps', 'g-suffixes', '-----', 8);
    for (const hintLevels of [undefined, Array(10).fill(1)]) {
      const past = [{ ...a, hintLevels }];
      expect(suggest(past, 'english', today).every((t) => t.mode === 'checkup')).toBe(true);
      expect(evidence(past, 'english', today).levels[0].band).toBe('insufficient');
    }
  });
});
