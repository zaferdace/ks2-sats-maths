import { it, expect } from 'vitest';
import { GPS_ITEMS, READING_TEXTS, SPELLING_WORDS } from '../english/bank';
import { fromGpsItem } from '../english/gps/paper';
import { GENERATORS } from '../english/gps/generated';
import { readingQuestions } from '../english/reading';
import { spellingQuestion } from '../english/spelling';
import { createRng } from '../gen/rng';
import { REASONING_TYPES, getReasoningType } from '../gen/reasoning/registry';
import { REASONING_ITEMS, fromReasoningItem } from '../gen/reasoning/bank';
import type { ItemQuestion, Difficulty } from '../gen/types';
import { hintsFor } from './hints';
import { paperHints } from './paperHints';
const gen = (t: string, d: Difficulty, seed: string): ItemQuestion => ({
  format: 'reasoning',
  typeId: 'r-' + t,
  marks: 2,
  difficulty: d,
  ...getReasoningType('r-' + t).generate(createRng(seed), d),
});
const gps = (id: string) => fromGpsItem(GPS_ITEMS.find((x) => x.id === 'gi-' + id)!);
const invalid =
  /Explain why one option fits|Check your working against|Mark the unknown in|Try removing your|undefined|NaN|Infinity|“”|\[\[|\*\*|\[object Object\]/;
function validate(q: ItemQuestion) {
  const h = hintsFor(q);
  if (h.length !== 3 || new Set(h).size !== 3 || h.some((x) => !x.trim() || invalid.test(x)))
    throw Error(JSON.stringify([q.sourceId, q.typeId, h]));
  return h.join(' ');
}
it('keeps a distinct authored path for every past paper item', () => {
  expect(Object.keys(paperHints).sort()).toEqual(REASONING_ITEMS.map((x) => x.id).sort());
  const all = REASONING_ITEMS.map((x) => validate(fromReasoningItem(x)));
  expect(new Set(all).size).toBe(all.length);
  expect(paperHints['rp-2026-3-08b'][1]).toMatch(/Halve/);
  expect(paperHints['rp-2024-3-09'][2]).toContain('105');
});
it('checks every current bank item and shuffled choices, with no repeated hint sets', () => {
  const rng = createRng('v93-order');
  for (const bank of [
    GPS_ITEMS.map((x) => fromGpsItem(x)),
    GPS_ITEMS.map((x) => fromGpsItem(x, rng)),
    READING_TEXTS.flatMap((t) => readingQuestions(t)),
    SPELLING_WORDS.map(spellingQuestion),
  ]) {
    const paths = bank.map(validate);
    expect(new Set(paths).size).toBe(bank.length);
  }
});
it('never sends any current generator to the archived-question fallback', () => {
  for (const d of [1, 2, 3] as const)
    for (let i = 0; i < 60; i++) {
      const rng = createRng('v93-independent-' + d + '-' + i);
      for (const t of REASONING_TYPES)
        validate({ format: 'reasoning', typeId: t.id, marks: 1, difficulty: d, ...t.generate(rng, d) });
      for (const g of Object.values(GENERATORS)) {
        const q = g(rng, d);
        if (q) validate(q);
      }
    }
});
it('distinguishes one more or fewer group from doubling', () => {
  expect(hintsFor(gen('known-facts', 2, 'R92-1'))[2]).toContain('Subtract 19 from 1,254');
  for (let i = 0; i < 1000; i++) {
    const q = gen('known-facts', 2, 'R92-' + i);
    const b = q.body[0];
    if (b.b !== 'text') throw Error();
    const [a, c, total, x, y] = b.text.replaceAll(',', '').match(/\d+/g)!.map(Number);
    const diff = x * y - total;
    const step = hintsFor(q)[2];
    if (Math.abs(diff) === a || Math.abs(diff) === c)
      expect(step).toContain((diff > 0 ? 'Add ' : 'Subtract ') + Math.abs(diff) + ' ');
    else expect(step).toContain('by 2');
  }
});
it('uses all mean observations and distinguishes missing numbers from direct means', () => {
  for (let i = 0; i < 200; i++) {
    const q = gen('mean', 1, 'V9' + i),
      b = q.body[0];
    if (b.b !== 'text') throw Error();
    const values = b.text.match(/\d+/g)!;
    expect(hintsFor(q)[1]).toContain(values.join(' + '));
    expect(hintsFor(q)[2]).toContain('by ' + values.length);
    expect(hintsFor(gen('mean', 2, 'V9' + i))[2]).toContain('Subtract');
  }
  expect(hintsFor(gen('mean', 1, 'V923'))[1]).toContain('20 + 9 + 20 + 23');
});
it('selects conversions and geometry operations from the actual unknown', () => {
  expect(hintsFor(gen('time-units', 2, 'R92-1'))[2]).toContain('44 by 12');
  expect(hintsFor(gen('angles-polygon', 3, 'R92-5'))[2]).toContain('360° by 45°');
  expect(hintsFor(gen('order-numbers', 3, 'R92-0'))[2]).toContain('farther from zero is smaller');
  for (let n = 0; n < 120; n++) {
    const q = gen('perimeter-area', 3, 'R92-' + n);
    const b = q.body[0];
    if (b.b !== 'text') throw Error();
    expect(hintsFor(q)[2]).toContain(b.text.includes('area') ? 'two rectangles' : 'six edges');
    const time = gen('time-units', 2, 'R92-' + n),
      unit = time.body[0];
    if (unit.b !== 'text') throw Error();
    const size = /month/.test(unit.text) ? 12 : /week/.test(unit.text) ? 7 : /day/.test(unit.text) ? 24 : 60;
    expect(hintsFor(time)[2]).toContain('by ' + size + '.');
  }
});
it('preserves quoted punctuation, negatives and a comparison spanning two verses', () => {
  const speech = hintsFor(gps('past-2023-021'))[2];
  expect(speech).toContain('computer?’');
  expect(speech).toContain('computer’?');
  expect(hintsFor(gps('past-2023-005c'))[1]).toContain('negative');
  expect(hintsFor(gps('apostrophes-003'))[1]).toContain('plural');
  const poetry = readingQuestions(READING_TEXTS.find((t) => t.id === 'rt-poetry-04')!);
  expect(hintsFor(poetry[9])[2]).toMatch(/verse 1.*verse 6/);
  for (const t of READING_TEXTS)
    for (const q of readingQuestions(t)) expect(hintsFor(q)[1]).not.toContain('“whether”');
});
it('keeps the dependent verb out of the main tense clue', () => {
  const q = GENERATORS['g-tense'](createRng('E92-19'), 1)!;
  expect(hintsFor(q)[1]).toContain('“played”');
  expect(hintsFor(q).join(' ')).not.toContain('raining');
});
