import { expect, it } from 'vitest';
import { emptyAnswer, markFor } from '../answer/answer';
import { readReport, reportItems } from '../family/report';
import type { ItemQuestion } from '../gen/types';
import { makePaper } from '../makePaper';
import { collectRecords, collectSessions } from '../stats/stats';
import { addProfile, emptyStore, setAnswer, startAttempt, submitSession } from '../store/model';
import { parseStore } from '../store/persist';
import { buildDetective } from './detective';
import { senseCheck, signals } from './reasoningSignals';

it('keeps prior scores and a live practice when starting, resuming and syncing detective work', () => {
  const data = addProfile(emptyStore(), 'A', 1, 'p');
  const full = makePaper('p', [], { paper: 'arithmetic', mode: 'full' }, 3, 'TESTAB')!;
  const previous = submitSession(full, 5);
  const draft = { ...full, id: 'practice', mode: 'practice' as const };
  data.attempts = [previous, draft];
  const a = makePaper('p', data.attempts, { paper: 'reasoning', mode: 'practice', detective: true }, 7, 'CASE01')!;
  const live = startAttempt(data, a, 7);
  expect(live.attempts.find((x) => x.id === draft.id)).toEqual(draft);
  const picked = a.questions.reduce(
    (att, q, i) => setAnswer(att, i, { ...emptyAnswer(), sel: [Number(q.answer)], checked: true }),
    a,
  );
  const done = submitSession(picked, 20);
  expect(done.marks).toEqual(Array(50).fill(1));
  live.attempts = [done, previous, draft];
  const restored = parseStore(JSON.parse(JSON.stringify(live)))!;
  expect(restored.attempts).toEqual(live.attempts);
  const cloud = readReport(reportItems(restored, 'p'), 'p')!;
  expect(cloud.attempts).toEqual([done, previous]);
  expect(collectRecords(cloud.attempts)).toEqual(collectRecords([previous]));
  expect(collectSessions(cloud.attempts)).toEqual(collectSessions([previous]));
  expect(signals([done], 1).flat()).toHaveLength(0);
});
it('generates ten distinct five-step stories with three unique choices each', () => {
  const items = buildDetective('CASE02');
  expect(new Set(items.map((q) => q.typeId)).size).toBe(10);
  expect(items).toHaveLength(50);
  for (const q of items) expect(q.input.kind === 'choice' && new Set(q.input.options).size).toBe(3);
});
it('marks a whole answer like 45/1 and still enforces explicit fraction forms', () => {
  const q: ItemQuestion = { ...buildDetective('TEST')[0], input: { kind: 'fraction' }, answer: '45/1' };
  const whole = { ...emptyAnswer(), whole: '45', standalone: true };
  expect(markFor(q, whole)).toBe(1);
  expect(markFor(q, { ...emptyAnswer(), num: '45', den: '1' })).toBe(1);
  expect(markFor({ ...q, input: { kind: 'fraction', form: 'improper' } }, whole)).toBe(0);
});
it('checks magnitude, minutes and the target without revealing answers', () => {
  const q: ItemQuestion = {
    ...buildDetective('TEST')[0],
    typeId: 'r-percent-context',
    body: [{ b: 'text', text: 'Chloe has £40 and spends 25%. How much is left?' }],
    input: { kind: 'number', boxes: [{}] },
  };
  const boxes = (...values: string[]) => ({ ...emptyAnswer(), boxes: values });
  expect(senseCheck(q, boxes('10'))).toMatch(/spent/);
  expect(senseCheck(q, boxes('30'))).toBeUndefined();
  expect(senseCheck({ ...q, typeId: 'r-angles-line' }, boxes('410'))).toMatch(/turn/);
  expect(
    senseCheck(
      { ...q, typeId: 'r-convert', body: [{ b: 'text', text: '10 laps in kilometres' }] },
      boxes('40000'),
    ),
  ).toMatch(/Earth/);
  expect(
    senseCheck({ ...q, input: { kind: 'number', layout: 'time', boxes: [{}, {}] } }, boxes('6', '75')),
  ).toMatch(/minutes/);
});

it('separates planning evidence, timing and unclassified errors without guessing the cause', () => {
  const a = makePaper('p', [], { paper: 'reasoning', mode: 'practice', detective: true }, 1, 'CASE02')!;
  const marked = submitSession(a, 2);
  for (let i = 0; i < 5; i++) {
    marked.answers[i] = { ...emptyAnswer(), sel: [(Number(a.questions[i].answer) + 1) % 3] };
  }
  expect(signals([marked], 1).map(row => row.length)).toEqual([2, 0, 1, 1, 1, 0, 0]);
  expect(signals([marked], 3).flat()).toHaveLength(0);
  const timed = { ...marked, detective: false };
  timed.timeMs[0] = 190000;
  expect(signals([timed], 1)[5]).toHaveLength(1);
  expect(signals([timed], 1)[4]).toHaveLength(0);
});
