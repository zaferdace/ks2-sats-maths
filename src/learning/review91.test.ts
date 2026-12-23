import { it, expect } from 'vitest';
import { hintsFor } from './hints';
import { GPS_ITEMS, READING_TEXTS, SPELLING_WORDS } from '../english/bank';
import { readingQuestions } from '../english/reading';
import { spellingQuestion } from '../english/spelling';
import { fromGpsItem } from '../english/gps/paper';
import { REASONING_ITEMS, fromReasoningItem } from '../gen/reasoning/bank';
import { getReasoningType } from '../gen/reasoning/registry';
import { createRng } from '../gen/rng';
import type { ItemQuestion, Difficulty } from '../gen/types';
import { emptyAnswer, markFor } from '../answer/answer';
import { createAttempt, submitSession, setAnswer, setMethodMark, addProfile, emptyStore } from '../store/model';
import { mergeStores, parseStore } from '../store/persist';
import { reportItems, readReport } from '../family/report';
const gps = (id: string) => fromGpsItem(GPS_ITEMS.find((x) => x.id === 'gi-' + id)!);
const past = (id: string) => fromReasoningItem(REASONING_ITEMS.find((x) => x.id === 'rp-' + id)!);
const generated = (type: string, difficulty: Difficulty, seed: number): ItemQuestion => {
  const typeId = 'r-' + type;
  return {
    format: 'reasoning',
    typeId,
    difficulty,
    marks: 2,
    ...getReasoningType(typeId).generate(createRng('V9' + seed), difficulty),
  };
};
it('does not quote a tick count as evidence in GPS or reading', () => {
  const all = [...GPS_ITEMS.map((x) => fromGpsItem(x)), ...READING_TEXTS.flatMap((x) => readingQuestions(x))];
  const failed = all.filter((q) => /\btick (one|two|three)\b/i.test(hintsFor(q).join(' '))).map((q) => q.sourceId);
  expect(failed).toEqual([]);
  expect(hintsFor(gps('past-2025-043')).join(' ')).toMatch(/local park.*council/);
  const poem = readingQuestions(READING_TEXTS.find((t) => t.id === 'rt-poetry-05')!).find((q) =>
    q.sourceId?.endsWith('#q12'),
  )!;
  const trio = hintsFor(poem).join(' ');
  expect(trio).toMatch(/verses 4 to 7.*verse 7/);
  expect(trio).not.toMatch(/paragraph|dog/i);
});
it('keeps the target out of the subjunctive and spelling clues', () => {
  for (const id of ['003', '006', '027'])
    expect(hintsFor(gps('subjunctive-' + id)).join(' ')).not.toMatch(/\bwere\b/i);
  for (const w of SPELLING_WORDS) {
    if (
      hintsFor(spellingQuestion(w))
        .join(' ')
        .toLowerCase()
        .split(/[^a-z'-]+/)
        .includes(w.word.toLowerCase())
    )
      throw Error(w.word);
  }
});
it('respects spelling variants without silently dropping extra words', () => {
  for (const word of ['co-ordinate', 'co-operate', 'environment']) {
    const q = spellingQuestion(SPELLING_WORDS.find((x) => x.word === word)!);
    for (const text of [word, word.replace('-', '')]) expect(markFor(q, { ...emptyAnswer(), text })).toBe(1);
    expect(markFor(q, { ...emptyAnswer(), text: 'the ' + word })).toBe(0);
  }
});
it('removes ambiguous distractors and identifies possessive determiners consistently', () => {
  for (const [id, removed] of [
    ['determiners-044', 'my'],
    ['prepositions-033', 'of'],
  ]) {
    const q = gps(id);
    if (q.input.kind !== 'choice') throw Error(id);
    expect(q.input.options).not.toContain(removed);
    expect(markFor(q, { ...emptyAnswer(), sel: q.answer.split(',').map(Number) })).toBe(1);
  }
  expect(
    GPS_ITEMS.filter((q) => q.type === 'g-determiners' && /possessive pronoun/i.test(q.explain ?? '')),
  ).toHaveLength(0);
});
it('selects the correct operation for unshaded areas, reverse midpoints, right angles and negative shifts', () => {
  const hits = [0, 0, 0, 0];
  for (let n = 0; n < 400; n++) {
    const q = generated('shaded', 3, n);
    const grid = q.body.find((x) => x.b === 'grid')!;
    const [top, bottom] = q.answer.split('/').map(Number);
    const total = grid.cols * grid.rows;
    expect(top * total).toBe((total - grid.shaded.length) * bottom);
    expect(hintsFor(q)[2]).toContain('unshaded count');
    for (const type of ['halfway', 'angles-line', 'negative']) {
      const x = generated(type, type === 'halfway' ? 3 : 1, n);
      const line = x.body.flatMap((b) => (b.b === 'text' ? [b.text.replaceAll('**', '')] : [])).join(' ');
      const step = hintsFor(x)[2];
      if (
        /another number|missing number and|between their two numbers is|midnight temperature and the midday/.test(
          line,
        )
      ) {
        const numbers = step.match(/2 × \((.*?)\) − \((.*?)\)/);
        if (!numbers) throw Error(line + ' ' + step);
        const num = (v: string) => Number(v.replaceAll(',', '').replace('−', '-').replace('°C', ''));
        const [p, d] = x.answer.split('/').map(Number);
        expect(2 * num(numbers[1]) - num(numbers[2])).toBeCloseTo(p / d, 6);
        hits[0]++;
      } else if (type === 'halfway') {
        expect(step).toContain('half the gap');
        hits[1]++;
      }
      if (line.includes('right angle is split')) {
        expect(step).toMatch(/90° − \d+°/);
        hits[2]++;
      }
      const less = line.match(/(\d+) less than ([−\d]+)/);
      if (less) {
        expect(step).toContain(less[2] + ' − ' + less[1]);
        hits[3]++;
      }
    }
  }
  expect(hits.every(Boolean)).toBe(true);
});
it('guides a pupil to use the given part, not assume the whole is known', () => {
  expect(hintsFor(past('2026-3-03b'))[2]).toContain('5°C − 6°');
  expect(hintsFor(past('2026-3-03a'))[0]).toMatch(/Auckland.*Queenstown/);
  expect(hintsFor(past('2024-2-14'))[2]).toContain('quarter');
  expect(hintsFor(past('2025-2-23'))[2]).toContain('24 by 3');
  expect(hintsFor(past('2026-2-21'))[1]).toContain('dividing by 2');
  expect(hintsFor(past('2024-3-15'))[2]).toMatch(/159.*Subtract/);
  expect(hintsFor(past('2025-2-06a')).join(' ')).not.toMatch(/multiply/i);
  expect(hintsFor(generated('regular-polygon', 3, 0))[2]).toContain('(180° − (360° ÷ 5)) ÷ 2');
  for (let n = 0; n < 100; n++) {
    const q = generated('decimal-context', 3, n);
    expect(hintsFor(q)[2]).toContain(q.explain?.includes('p ÷') ? 'Divide' : 'Multiply');
    const table = generated('complete-table', 3, n);
    const t = table.body[0];
    if (t.b === 'text' && /rule|machine/.test(t.text))
      expect(hintsFor(table).join(' ')).not.toContain('scale factor');
  }
});
it('allows an explicit, reversible method mark only after submission and preserves old marks across sync', () => {
  const q = past('2026-2-21');
  expect(q.marks).toBe(2);
  const a = createAttempt('p', 'practice', 'V91', [q, q, q], 100, 'example', 'reasoning');
  const draft = setAnswer(setAnswer(a, 0, { ...emptyAnswer(), boxes: ['123'] }), 1, {
    ...emptyAnswer(),
    boxes: ['5.25'],
  });
  expect(setMethodMark(draft, 0, true)).toBe(draft);
  const old = submitSession(draft, 200);
  expect(old.marks).toEqual([0, 2, 0]);
  for (const j of [1, 2]) expect(setMethodMark(old, j, true)).toBe(old);
  const reviewed = setMethodMark(old, 0, true);
  expect(reviewed.marks).toEqual([1, 2, 0]);
  expect(old.marks).toEqual([0, 2, 0]);
  const store = addProfile(emptyStore(), 'Student', 1, 'p');
  store.attempts = [reviewed];
  const saved = parseStore(JSON.parse(JSON.stringify(store)))!;
  expect(readReport(reportItems(saved, 'p'), 'p')!.attempts[0].marks).toEqual([1, 2, 0]);
  const undone = setMethodMark(reviewed, 0, false);
  expect(mergeStores(saved, { ...store, attempts: [undone] }).attempts[0].marks).toEqual(old.marks);
  expect(mergeStores(saved, { ...store, attempts: [old] }).attempts[0].marks).toEqual(reviewed.marks);
});
