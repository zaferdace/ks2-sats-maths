import { it, expect } from 'vitest';
import { REASONING_TYPES } from '../gen/reasoning/registry';
import { REASONING_ITEMS, fromReasoningItem } from '../gen/reasoning/bank';
import { createRng } from '../gen/rng';
import { GPS_ITEMS, READING_TEXTS, SPELLING_WORDS } from '../english/bank';
import { readingQuestions } from '../english/reading';
import { spellingQuestion } from '../english/spelling';
import { fromGpsItem } from '../english/gps/paper';
import { GENERATORS } from '../english/gps/generated';
import { makePaper } from '../makePaper';
import { hintsFor } from './hints';
import { hintRows } from './hintRows';
import { mergeStores, parseStore } from '../store/persist';
import { reportItems, readReport } from '../family/report';
import { addProfile, emptyStore, hintsAllowed, recordHint, setAnswer, submitSession } from '../store/model';
import { isItem, type ItemQuestion } from '../gen/types';

it('gives three distinct, well formed stages across the banks and generated levels', () => {
  const rng = createRng('V9');
  function check(q: ItemQuestion) {
    const hints = hintsFor(q);
    if (new Set(hints).size !== 3 || hints.some((t) => !t.trim() || /NaN|undefined|null\b|“”|\*\*|\[\[/.test(t)))
      throw new Error(JSON.stringify([q.sourceId, q.typeId, hints]));
  }
  REASONING_ITEMS.forEach((x) => check(fromReasoningItem(x)));
  GPS_ITEMS.forEach((x) => check(fromGpsItem(x, rng)));
  READING_TEXTS.forEach((x) => readingQuestions(x, rng).forEach(check));
  SPELLING_WORDS.forEach((x) => check(spellingQuestion(x)));
  for (const d of [1, 2, 3] as const)
    for (let n = 0; n < 20; n++) {
      for (const t of REASONING_TYPES)
        check({ ...t.generate(rng, d), marks: 1, format: 'reasoning', typeId: t.id, difficulty: d });
      for (const gen of Object.values(GENERATORS)) {
        const q = gen(rng, d);
        if (q) check(q);
      }
    }
});
it('uses the actual route without printing the two prepositions', () => {
  const q = fromGpsItem(
    GPS_ITEMS.find(
      (x) =>
        x.input.kind === 'words' &&
        x.input.tokens.includes('puppy') &&
        x.input.tokens.includes('Ben') &&
        x.type === 'g-prepositions',
    )!,
  );
  const steps = hintsFor(q);
  expect(steps[2]).toMatch(/the gate.*Ben/);
  expect(steps.join(' ')).not.toMatch(/\b(through|towards)\b/i);
});
it.each(['gps', 'reading', 'spelling', 'reasoning'] as const)(
  'allows untimed %s, never mocks or timers',
  (paper) => {
    for (const mock of [true, false]) {
      const a = makePaper('p', [], { paper, mode: 'full', mock }, 1, 'TESTAB')!;
      expect(hintsAllowed(a)).toBe(!mock);
      expect(hintsAllowed({ ...a, timeLimitMs: 300 })).toBe(false);
      if (mock) expect(recordHint(a, 0, 1)).toBe(a);
    }
  },
);
it.each(['gps', 'reasoning'] as const)(
  'tracks the highest stage even after clearing an answer in a ten question %s set',
  (paper) => {
    const a = makePaper(
      'p',
      [],
      { paper, mode: 'practice', types: [paper === 'gps' ? 'g-prepositions' : 'r-percent-context'] },
      1,
      'TESTAB',
    )!;
    expect(a.questions).toHaveLength(10);
    const sets = a.questions.map((q) => (isItem(q) ? hintsFor(q) : []));
    expect(new Set(sets.map((h) => h.join())).size).toBe(10);
    const b = setAnswer(recordHint(recordHint(a, 0, 3), 0, 1), 0, null);
    const done = submitSession(recordHint(b, 1, 2), 22);
    expect(recordHint(done, 1, 3)).toBe(done);
    const store = addProfile(emptyStore(), 'Mert', 1, 'p');
    const legacy = { ...done, id: 'old', hintLevels: undefined };
    store.attempts = [legacy, done];
    const saved = parseStore(JSON.parse(JSON.stringify(store)))!;
    expect(saved.attempts).toHaveLength(2);
    const remote = readReport(reportItems(saved, 'p'), 'p')!;
    const rows = hintRows(remote.attempts, 1, 'all');
    expect(rows.map((r) => r.level)).toEqual([3, 2, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(hintRows(remote.attempts, 23, 'all')).toEqual([]);
    expect(hintRows(remote.attempts, 1, paper === 'gps' ? 'maths' : 'english')).toEqual([]);
    const merged = mergeStores({ ...store, attempts: [{ ...done, hintLevels: undefined }] }, saved);
    expect(merged.attempts.find((x) => x.id === done.id)?.hintLevels).toEqual(done.hintLevels);
    expect(merged.attempts.find((x) => x.id === 'old')?.marks).toEqual(done.marks);
  },
);
it('never shares draft hints in a partial daily paper', () => {
  const store = addProfile(emptyStore(), 'Mert', 1, 'p');
  const a = makePaper('p', [], { paper: 'reasoning', mode: 'daily' }, 1, 'TESTAB')!;
  store.attempts = [recordHint(submitSession(recordHint(a, 1, 1), 5), 5, 3)];
  const report = readReport(reportItems(store, 'p'), 'p')!;
  expect(report.attempts[0].hintLevels?.slice(0, 6)).toEqual([0, 1, 0, 0, 0, null]);
});

it('uses different guidance for every preposition item, including identical instructions', () => {
  const items = GPS_ITEMS.filter((x) => x.type === 'g-prepositions');
  const seen = new Map<string, string>();
  for (const item of items) {
    const key = hintsFor(fromGpsItem(item)).join('|');
    expect(seen.get(key), item.id).toBeUndefined();
    seen.set(key, item.id);
  }
});
it('guides the percentage calculation and distinguishes a remaining amount from the part', () => {
  const trio = hintsFor({
    format: 'reasoning',
    typeId: 'r-percent-context',
    marks: 2,
    difficulty: 2,
    body: [{ b: 'text', text: 'A stall has **280** apples. **30%** are sold. How many apples are left?' }],
    input: { kind: 'number', boxes: [{}] },
    answer: '196/1',
  });
  expect(trio[0]).toContain('280');
  expect(trio[1]).toContain('30%');
  expect(trio[2]).toMatch(/3 lots.*Subtract/);
  expect(trio.join(' ')).not.toContain('196');
});
it('offers three clues on every Detective step without exposing feedback', () => {
  const a = makePaper('p', [], { paper: 'reasoning', mode: 'practice', detective: true }, 1, 'TESTAB')!;
  for (const q of a.questions)
    if (isItem(q)) {
      const hints = hintsFor(q);
      expect(new Set(hints).size).toBe(3);
      expect(hints.join(' ')).not.toContain(q.explain);
    }
});
