// Invariant tests for every reasoning template, plus independent checks where the figure alone
// determines the answer (angles). Wording is checked by reading printed papers, not here.
import { describe, expect, it } from 'vitest';
import { formNote, formatCorrect, markFor, typedValue } from '../../answer/answer';
import { isInt, ratFromString, toDecimalString } from '../../math/rational';
import { createRng } from '../rng';
import type { Difficulty, ItemQuestion } from '../types';
import { REASONING_BLUEPRINT, REASONING_MARKS, REASONING_QUESTIONS } from './blueprint';
import { correctInput, problems } from './checks';
import { generateReasoningPaper, reasoningKey } from './paper';
import { REASONING_TYPES } from './registry';

const SEEDS = 1000;

describe.each(REASONING_TYPES.map((t) => [t.id, t] as const))('%s', (_id, type) => {
  it.each([1, 2, 3] as Difficulty[])('difficulty %i gives valid questions', (d) => {
    const failures: string[] = [];
    const keys = new Set<string>();
    for (let s = 0; s < SEEDS; s++) {
      const draft = type.generate(createRng(`${type.id}/${d}/${s}`), d);
      const q: ItemQuestion = { format: 'reasoning', typeId: type.id, difficulty: d, marks: 1, ...draft };
      failures.push(...problems(q));
      keys.add(reasoningKey(q));
    }
    expect(failures.slice(0, 5)).toEqual([]);
    expect(keys.size).toBeGreaterThanOrEqual(5);
  });
});

describe('reasoning blueprint', () => {
  it('has 25 questions worth 35 marks, 7 a day', () => {
    expect(REASONING_BLUEPRINT).toHaveLength(REASONING_QUESTIONS);
    expect(REASONING_BLUEPRINT.reduce((s, slot) => s + slot.marks, 0)).toBe(REASONING_MARKS);
    for (let day = 0; day < 5; day++) {
      expect(REASONING_BLUEPRINT.slice(day * 5, day * 5 + 5).reduce((s, slot) => s + slot.marks, 0)).toBe(7);
    }
  });

  it('only names real templates and reaches every one', () => {
    const ids = new Set(REASONING_TYPES.map((t) => t.id));
    const used = new Set(REASONING_BLUEPRINT.flatMap((s) => s.options.map((o) => o.type)));
    expect([...used].filter((u) => !ids.has(u))).toEqual([]);
    expect([...ids].filter((id) => !used.has(id))).toEqual([]);
  });
});

describe('generateReasoningPaper', () => {
  it('is deterministic and serialisable', () => {
    const paper = generateReasoningPaper('ABCDEF');
    expect(generateReasoningPaper('ABCDEF')).toEqual(paper);
    expect(JSON.parse(JSON.stringify(paper))).toEqual(paper);
  });

  it('builds 25 distinct questions worth 35 marks for many codes', () => {
    const rng = createRng('reasoning-papers');
    const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
    for (let i = 0; i < 200; i++) {
      const code = Array.from({ length: 6 }, () => rng.pick([...alphabet])).join('');
      const paper = generateReasoningPaper(code);
      expect(paper).toHaveLength(REASONING_QUESTIONS);
      expect(paper.reduce((s, q) => s + q.marks, 0)).toBe(REASONING_MARKS);
      expect(new Set(paper.map(reasoningKey)).size).toBe(REASONING_QUESTIONS);
      expect(new Set(paper.map((q) => q.typeId)).size).toBeGreaterThanOrEqual(20);
      for (const q of paper) expect(problems(q)).toEqual([]);
    }
  });
});

describe('answers are marked as the real test marks them', () => {
  const byId = (id: string) => REASONING_TYPES.find((t) => t.id === id)!;
  const make = (id: string, d: Difficulty, seed: string): ItemQuestion => ({
    format: 'reasoning',
    typeId: id,
    difficulty: d,
    marks: 1,
    ...byId(id).generate(createRng(seed), d),
  });
  const blank = { whole: '', num: '', den: '' };

  it('money needs two digits for the pence', () => {
    let checked = 0;
    for (let s = 0; s < 400 && checked < 20; s++) {
      const q = make('r-money', 2, `money-${s}`);
      if (q.input.kind !== 'number') continue;
      const v = ratFromString(q.answer);
      const short = toDecimalString(v)!; // e.g. 4.4
      if (!/\.\d$/.test(short)) continue;
      checked++;
      expect(markFor(q, { ...blank, boxes: [short] })).toBe(0);
      expect(formNote(q, { ...blank, boxes: [short] })).toMatch(/two digits/);
      expect(markFor(q, { ...blank, boxes: [`${short}0`] })).toBe(q.marks);
    }
    expect(checked).toBeGreaterThan(0);
  });

  it('rounding to one decimal place needs one decimal place, even for a whole number', () => {
    let wholes = 0;
    for (let s = 0; s < 400; s++) {
      const q = make('r-rounding', 3, `round-${s}`);
      if (q.input.kind !== 'number' || q.input.boxes[0].dp !== 1) continue;
      const v = ratFromString(q.answer);
      const exact = typedValue(v, q.input.boxes[0]);
      expect(exact).toMatch(/\.\d$/);
      expect(markFor(q, { ...blank, boxes: [exact] })).toBe(1);
      expect(markFor(q, { ...blank, boxes: [`${exact}0`] })).toBe(0);
      if (isInt(v)) {
        wholes++;
        expect(markFor(q, { ...blank, boxes: [String(v.n)] })).toBe(0);
        expect(formatCorrect(q)).toMatch(/\.0$/);
      }
    }
    expect(wholes).toBeGreaterThan(0);
  });

  it('"write as a fraction" needs a fraction, not a decimal', () => {
    const q = make('r-fdp', 3, 'fdp');
    if (q.input.kind !== 'fraction') return;
    const v = ratFromString(q.answer);
    const decimal = toDecimalString(v);
    expect(markFor(q, correctInput(q))).toBe(1);
    if (decimal) expect(markFor(q, { ...blank, whole: decimal })).toBe(0);
  });
});

describe('reasoning blueprint', () => {
  // One calculation (or one step of reasoning): worth 1 mark, not 2.
  const ONE_STEP = [
    ['r-money', 1],
    ['r-fraction-context', 1],
    ['r-percent-context', 1],
    ['r-recipe', 1],
    ['r-inverse', 1],
    ['r-time', 2],
    ['r-equation', 3],
    ['r-volume', 1],
    ['r-perimeter-area', 1],
    ['r-area-formula', 1],
    ['r-area-formula', 2],
    ['r-area-formula', 3],
    // Reading a value off a number line, scale or graph
    ['r-number-line', 1],
    ['r-number-line', 2],
    ['r-number-line', 3],
    ['r-scales', 1],
    ['r-scales', 2],
    ['r-conversion-graph', 1],
    ['r-conversion-graph', 2],
    // One calculation, fact or comparison
    ['r-known-facts', 1],
    ['r-known-facts', 2],
    ['r-known-facts', 3],
    ['r-compare-signs', 1],
    ['r-compare-signs', 2],
    ['r-mixed-numbers', 1],
    ['r-mixed-numbers', 2],
    ['r-mixed-numbers', 3],
    ['r-order-fdp', 1],
    ['r-order-fdp', 2],
    ['r-order-fdp', 3],
    ['r-true-false', 1],
    ['r-true-false', 2],
    ['r-time-units', 1],
    ['r-time-units', 2],
    ['r-round-large', 1],
    ['r-round-large', 2],
    ['r-round-large', 3],
    ['r-lcm', 1],
    ['r-pairs', 1],
    ['r-missing-digits', 1],
    ['r-missing-digits', 2],
    // One geometric fact, or counting
    ['r-angles-cross', 1],
    ['r-angles-cross', 2],
    ['r-angle-types', 1],
    ['r-angle-types', 2],
    ['r-angle-types', 3],
    ['r-regular-polygon', 1],
    ['r-cubes', 1],
    ['r-cubes', 2],
    ['r-area-squares', 1],
    ['r-area-squares', 2],
    ['r-area-squares', 3],
    // One judgement, one written reason, or one step per box
    ['r-statements', 1],
    ['r-statements', 2],
    ['r-explain', 1],
    ['r-explain', 2],
    ['r-explain', 3],
    ['r-halfway', 1],
    ['r-halfway', 2],
    ['r-halfway', 3],
    ['r-missing-boxes', 1],
    ['r-complete-table', 1],
  ] as const;

  it('keeps one-step problems out of the two-mark slots', () => {
    for (const slot of REASONING_BLUEPRINT.filter((s) => s.marks === 2)) {
      for (const o of slot.options) {
        for (const [type, d] of ONE_STEP) expect(o.type === type && o.d.includes(d), `${type} d${d} in a 2-mark slot`).toBe(false);
      }
    }
  });

  it('still reaches every template at every difficulty it has in a slot', () => {
    for (const [type, d] of ONE_STEP) {
      expect(REASONING_BLUEPRINT.some((s) => s.options.some((o) => o.type === type && o.d.includes(d))), `${type} d${d}`).toBe(true);
    }
  });
});

