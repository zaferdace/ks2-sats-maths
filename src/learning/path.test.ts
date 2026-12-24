import { describe, expect, it } from 'vitest';
import { emptyAnswer } from '../answer/answer';
import { reportItems, readReport } from '../family/report';
import { isItem, SUBJECT_OF, type PaperKind } from '../gen/types';
import { makePaper } from '../makePaper';
import { localDay } from '../stats/daily';
import {
  activePractice,
  addProfile,
  emptyStore,
  hintsAllowed,
  recordHint,
  setAnswer,
  startAttempt,
  submitSession,
  type PathTask,
} from '../store/model';
import { mergeStores, parseStore } from '../store/persist';
import { catalogue, evidence, skillId } from './evidence';
import { checkStep, identity } from './path';
import { choices, codeFor, decode, papers, suggest } from './plan';

const time = Date.now(),
  day = localDay(time);
const make = (paper: PaperKind, mode: PathTask['mode'] = 'adaptive', skill?: string) =>
  makePaper('p', [], { mode: 'practice', paper, path: { mode, skill } }, time, 'PATH01')!;
describe('Independent learning', () => {
  for (const paper of [...papers.maths, ...papers.english]) {
    it(paper + ' covers every available focus', () => {
      for (const id of catalogue(paper)) {
        const a = make(paper, 'adaptive', id);
        expect(
          a.questions.some((q) => isItem(q) && q.input.kind === 'self'),
          id,
        ).toBe(false);
        expect(skillId(a.questions[0]), id).toBe(id);
        expect(new Set(a.questions.map(identity)).size).toBe(10);
      }
    });
    for (const mode of ['adaptive', 'checkup', 'challenge'] as const)
      it(paper + ' ' + mode, () => {
        let a = make(paper, mode);
        expect(a.questions).toHaveLength(mode === 'checkup' ? 6 : 10);
        expect(hintsAllowed(a)).toBe(mode === 'adaptive' && paper !== 'arithmetic');
        if (mode === 'adaptive') {
          for (let i = 0; i < 10; i++) {
            const checked = checkStep({ ...a, current: i }, i);
            expect(checked.answers[i]?.checked).toBe(true);
            expect(checkStep(checked, i)).toBe(checked);
            if (i === 0) expect(checked.followUp).toContain(1);
            a = checked;
          }
        }
        expect(new Set(a.questions.map(identity)).size).toBe(a.questions.length);
        const marked = submitSession(a, time + 20);
        expect(marked.marks.every((m) => m === 0)).toBe(true);
        expect(evidence([marked], SUBJECT_OF[paper], day).badges.some((b) => b.earned)).toBe(false);
      });
  }
  it('adapts up on a correct answer and retains an assisted miss across a family round trip', () => {
    const maths = make('arithmetic', 'adaptive', 'add-column');
    const right = checkStep(setAnswer(maths, 0, { ...emptyAnswer(), whole: maths.questions[0].answer.split('/')[0] }), 0);
    expect(right.questions[1].difficulty).toBeGreaterThan(maths.questions[0].difficulty);
    const old = makePaper('p', [], { mode: 'practice', paper: 'gps', types: ['g-commas'] }, time)!;
    const base = startAttempt(addProfile(emptyStore(), 'P', time, 'p'), old, time);
    const focus = make('gps', 'adaptive', 'g-prepositions');
    const checked = checkStep(recordHint(focus, 0, 2), 0);
    expect(checked.followUp).toEqual([1]);
    const a = { ...checked, reflections: { 0: 'I misread it' } };
    const open = startAttempt(base, a, time);
    expect(activePractice(open, 'p', 'english')).toEqual(old);
    expect(reportItems(open, 'p').has('a-' + a.id)).toBe(false);
    const after = startAttempt(base, submitSession(a, time + 500), time);
    const restored = mergeStores(base, parseStore(JSON.parse(JSON.stringify(after)))!);
    const report = readReport(reportItems(restored, 'p', true), 'p')!;
    const data = evidence(report.attempts, 'english', day);
    expect(data.rows[0].reason).toContain('I misread it');
    expect(data.rows.slice(0, 2).every((r) => !r.independent)).toBe(true);
    expect(restored.attempts.find((a) => a.id === old.id)).toEqual(old);
  });
  it('keeps mixed, retained and mock evidence separate', () => {
    const a = make('gps', 'adaptive', 'g-prepositions');
    const full = {
      ...a,
      answers: a.questions.map(() => ({ ...emptyAnswer(), text: 'x' })),
      marks: a.questions.map(() => 1),
      markedAt: a.questions.map(() => time),
      completedAt: time,
    };
    expect(evidence([full], 'english', day).levels[0].criteria).toEqual([true, true, false, false, false]);
    const later = { ...full, path: undefined, mode: 'full' as const, markedAt: a.questions.map(() => time + 8 * 86400000) };
    expect(evidence([full, later], 'english', day + 8).levels[0].criteria).toEqual([true, true, true, true, false]);
    expect(evidence([{ ...full, together: true }], 'english', day).levels[0].score).toBeNull();
  });
  for (const s of ['maths', 'english'] as const)
    it(s + ' validates daily plan codes and unique options', () => {
      const pair = suggest([], s, day),
        code = codeFor(s, day, pair);
      expect(decode(s, day, code)).toEqual(pair);
      expect(decode(s, day + 1, code)).toBeNull();
      expect(decode(s === 'maths' ? 'english' : 'maths', day, code)).toBeNull();
      expect(decode(s, day, code + '!')).toBeNull();
      for (const t of choices(s).slice(1)) expect(decode(s, day, codeFor(s, day, [choices(s)[0], t]))?.[1]).toEqual(t);
    });
});
