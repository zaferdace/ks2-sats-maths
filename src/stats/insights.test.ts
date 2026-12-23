import { expect, it } from 'vitest';
import { makePaper } from '../makePaper';
import { addProfile, emptyStore, submitSession, setAnswer } from '../store/model';
import { combineReports, readReport, reportItems } from '../family/report';
import { resultAward } from '../report/eraser/awards';
import { recentShare } from './readiness';
import { insights, support } from './insights';

const mock = submitSession(makePaper('p', [], { paper: 'gps', mode: 'full', mock: true }, 10, 'CODE01')!, 100);
const practice = submitSession(makePaper('p', [], { paper: 'gps', mode: 'full' }, 10, 'CODE02')!, 101);
it('never inflates mock results with easy, late, supported or paused work', () => {
  const scores = { ...mock, marks: mock.questions.map((_, i) => (i < 30 ? 1 : 0)) };
  const assisted = { ...practice, marks: practice.questions.map(() => 1), hintLevels: practice.questions.map(() => 3) };
  expect(
    recentShare(
      [
        scores,
        assisted,
        { ...mock, paused: true },
        { ...mock, together: true },
        { ...mock, level: 1 },
        { ...mock, timeMs: mock.questions.map(() => 90000) },
      ],
      'gps',
    ),
  ).toEqual({ share: 0.6, papers: 1 });
  expect(support(assisted, 0)).toBe('Hint');
  expect(support({ ...practice, hintLevels: undefined }, 0)).toBe('Unknown');
  expect(insights([assisted]).sessions[0].detail).toContain('50 with hints');
  expect(insights([scores]).blank).toBe(50);
});
it('keeps all eight independent result scenes', () => {
  expect(new Set(Array.from({ length: 101 }, (_, i) => resultAward(i)!.drawing)).size).toBe(8);
});
it('keeps snapshots and sharing labels through merged histories without discarding or duplicating old papers', () => {
  const before = { ...practice, hintLevels: undefined };
  const store = addProfile(emptyStore(), 'Sam', 1, 'p');
  store.attempts = [before, mock];
  const original = JSON.stringify(store);
  const copy = readReport(reportItems(store, 'p', true), 'p')!;
  const late = setAnswer({ ...mock, cutoff: { score: 0, total: 50, pending: 0 } }, 1, null);
  expect(late.late?.[1]).toBe(true);
  const edited = { ...before, together: true, togetherAt: 120 };
  const combined = combineReports(store.profiles[0], [copy, { ...copy, attempts: [edited] }]);
  expect(combined.attempts).toHaveLength(2);
  expect(combined.attempts.find((a) => a.id === before.id)?.together).toBe(true);
  expect(JSON.stringify(store)).toBe(original);
  const broken = reportItems(store, 'p');
  broken.set('a-bad', '{');
  expect(readReport(broken, 'p', true)).toMatchObject({ skipped: 1, attempts: expect.any(Array) });
  expect(readReport(broken, 'p', true)?.attempts).toHaveLength(2);
  expect(() => readReport(broken, 'p')).toThrow();
});
