import { gpsReview } from './gpsReview';
import { buildDetective } from './detective';
import { GENERATORS } from '../english/gps/generated';
import { it, expect } from 'vitest';
import { createRng } from '../gen/rng';
import { getReasoningType, REASONING_TYPES } from '../gen/reasoning/registry';
import type { Difficulty, ItemQuestion } from '../gen/types';
import { hintsFor } from './hints';
import { undoRow } from './plans';
import { GPS_ITEMS, READING_TEXTS, SPELLING_WORDS } from '../english/bank';
import { fromGpsItem } from '../english/gps/paper';
import { readingQuestions } from '../english/reading';
import { spellingQuestion } from '../english/spelling';
function make(id: string, difficulty: Difficulty, n: number): ItemQuestion {
  const typeId = 'r-' + id;
  return {
    format: 'reasoning',
    typeId,
    difficulty,
    marks: 1,
    ...getReasoningType(typeId).generate(createRng('R94-' + n), difficulty),
  };
}
const values = (q: ItemQuestion) =>
  q.answer.split(';').map((x) => {
    const [a, b] = x.split('/').map(Number);
    return a / b;
  });
const amount = (s: string) => parseFloat(s.replace(/[,£]/g, ''));
// The hint solver emits fully parenthesised subexpressions. Evaluate them independently.
function evaluate(expr: string): number {
  const num = expr.replaceAll(',', '');
  if (/^\d+(\.\d+)?$/.test(num)) return Number(num);
  if (num.includes('(')) return evaluate(num.replace(/\(([^()]+)\)/, (_, inner) => String(evaluate(inner))));
  const [x, op, y, ...extra] = num.split(' ');
  if (extra.length || !y) throw Error(expr);
  const a = Number(x),
    b = Number(y);
  return ({ '+': a + b, '−': a - b, '×': a * b, '÷': a / b } as Record<string, number>)[op];
}
it('checks every isolated letter against its own marked box', () => {
  for (const d of [1, 2, 3] as const)
    for (let i = 0; i < 1000; i++) {
      const q = make('missing-boxes', d, i),
        block = q.body[1],
        h = hintsFor(q).join(' ');
      if (block.b !== 'text') throw Error();
      const answers = values(q);
      block.text
        .replaceAll('*', '')
        .split('\n')
        .forEach((line, k) => {
          const isolated = undoRow(line);
          if (
            !h.includes(isolated) ||
            !isolated.startsWith('ABC'[k] + ' = ') ||
            !(Math.abs(evaluate(isolated.split(' = ')[1]) - answers[k]) < 1e-7)
          )
            throw Error([d, i, line, isolated, q.answer].join(' '));
        });
    }
});
it('computes expected areas, shares, counts, clock times and inverse moves across independent seeds', () => {
  const covered = new Set<string>();
  for (let n = 0; n < 500; n++)
    for (const d of [1, 2, 3] as const)
      for (const name of ['area-formula', 'lcm', 'pairs', 'two-unknowns', 'transform', 'explain']) {
        const q = make(name, d, n),
          p = q.plan;
        if (!p) continue;
        const h = hintsFor(q).join(' ');
        covered.add(p.kind);
        const [a, b] = values(q);
        switch (p.kind) {
          case 'claim':
            covered.add(p.skill);
            break;
          case 'parts': {
            if (q.input.kind !== 'number') throw Error();
            const part = amount(p.total) / (1 + p.factor);
            expect(q.input.boxes[0].label === p.small ? [a, b] : [b, a]).toEqual([part, part * p.factor]);
            expect(h).toContain('by ' + (1 + p.factor) + ' for');
            break;
          }
          case 'difference':
            expect(a + b).toBeCloseTo(amount(p.total) / (p.perimeter ? 2 : 1));
            expect(a - b).toBeCloseTo(amount(p.gap));
            if (p.perimeter) expect(h).toContain('half the perimeter');
            break;
          case 'area':
            expect((h.includes('Halve') ? 0.5 : 1) * p.base * p.height).toBe(a);
            break;
          case 'undo':
            expect([p.x - p.dx, p.y - p.dy]).toEqual([a, b]);
            expect(h).toContain('backwards');
            break;
          case 'prices': {
            const budget = Math.round(amount(p.budget) * 100);
            let ways = 0;
            for (let x = p.first; x < budget; x += p.first) if ((budget - x) % p.second === 0) ways++;
            expect(ways).toBe(a);
            break;
          }
          case 'interval':
          case 'clock':
          case 'packs': {
            let m = p.first;
            while (m % p.second) m += p.first;
            if (p.kind === 'packs') {
              expect([m / p.first, m / p.second]).toEqual([a, b]);
              expect(h).not.toMatch(/time|interval/);
            } else if (p.kind === 'clock') {
              const [hr, min] = p.start!.split(':').map(Number);
              expect(hr * 60 + min + m).toBe(a * 60 + b);
              expect(h).toContain('minutes to ' + p.start);
            } else expect(m).toBe(a);
          }
        }
      }
  expect(covered.size).toBe(33);
});
it('keeps archived questions readable when plan metadata is absent', () => {
  for (const type of REASONING_TYPES)
    for (const difficulty of [1, 2, 3] as const)
      for (let i = 0; i < 40; i++) {
        const q = make(type.id.slice(2), difficulty, i);
        for (const sample of [q, { ...q, plan: undefined }]) {
          const trio = hintsFor(sample);
          if (new Set(trio).size !== 3 || /undefined|NaN|Infinity|\[object|\*\*|“”/.test(trio.join(' ')))
            throw Error(JSON.stringify([type.id, difficulty, i, trio]));
        }
      }
});
it('recognises tags, progressive verbs and silent final e without giving the completion', () => {
  for (const item of GPS_ITEMS) {
    const q = fromGpsItem(item);
    const task = q.body.flatMap((b) => (b.b === 'text' ? [b.text] : [])).join(' ');
    if (/question tag/i.test(task)) expect(hintsFor(q).join(' ')).not.toMatch(/formal|informal/);
    if (/future progressive/i.test(task)) {
      const h = hintsFor(q).join(' ');
      expect(h).toContain('-ing');
      expect(h).not.toContain('base form after the modal');
      if (q.input.kind === 'text') expect(h).not.toContain(q.answer.split('|')[0]);
    }
  }
  expect(hintsFor(spellingQuestion(SPELLING_WORDS.find((w) => w.word === 'breathe')!))[1]).toMatch(
    /silent e at the very end/,
  );
  for (const q of READING_TEXTS.flatMap((t) => readingQuestions(t)))
    expect(hintsFor(q).join(' ')).not.toMatch(/Read the lines on either side|“of land that/);
});

it('distinguishes known equal angles from two unknown equal angles', () => {
  const seen = new Set();
  for (let n = 0; n < 200; n++) {
    const q = make('angles-triangle', 3, n),
      t = q.body[0];
    if (t.b !== 'text') continue;
    if (t.text.includes('other two angles are equal')) {
      expect(hintsFor(q)[2]).toMatch(/halve/i);
      seen.add('halve');
    }
    if (t.text.includes('equal angles are each')) {
      expect(hintsFor(q)[1]).toMatch(/twice/i);
      seen.add('double');
    }
  }
  expect(seen.size).toBe(2);
});
it('keeps clock direction, rounding and decimal operations independent of explanation wording', () => {
  const seen = new Set();
  const mins = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    return h * 60 + m;
  };
  for (let n = 0; n < 150; n++)
    for (const d of [1, 2, 3] as const)
      for (const id of ['time', 'remainders', 'decimal-context']) {
        const q = make(id, d, n),
          p = q.plan;
        if (!p) continue;
        const [a, b] = values(q);
        const h = hintsFor({ ...q, explain: '' });
        expect(h).toEqual(hintsFor(q));
        seen.add(p.kind);
        if (p.kind === 'duration') {
          expect(h[1]).toContain(p.back ? 'Count back' : 'Count on');
          expect(a * 60 + b < mins(p.given)).toBe(p.back);
        }
        if (p.kind === 'elapsed') expect(mins(p.end) - mins(p.start)).toBe(a);
        if (p.kind === 'groups')
          expect(
            d === 1 ? Math.ceil(p.total / p.size) : d === 2 ? Math.floor(p.total / p.size) : p.total % p.size,
          ).toBe(a);
        if (p.kind === 'decimal')
          expect(Number(p.left) + (p.op === '+' ? 1 : -1) * Number(p.right)).toBeCloseTo(a);
      }
  expect(seen.size).toBe(4);
});
it('anchors modal clues to the actual actions and identifies both helpers', () => {
  for (const item of GPS_ITEMS) {
    const q = fromGpsItem(item);
    if (q.typeId !== 'g-modals' || q.input.kind !== 'words') continue;
    const actions = [...hintsFor(q)[1].matchAll(/“(\w+)”/g)].map((m) => m[1]);
    expect(actions.length).toBe(q.input.pick);
    for (const action of actions) expect(q.input.tokens).toContain(action);
  }
});

it('does not nominate the first reading choice, even when choices are reordered', () => {
  for (const q of READING_TEXTS.flatMap((t) => readingQuestions(t))) {
    if (q.input.kind !== 'choice') continue;
    const reversed = { ...q, input: { ...q.input, options: [...q.input.options].reverse() } };
    expect(hintsFor(reversed)).toEqual(hintsFor(q));
    if (q.sourceId === 'rt-fiction-01#q6') expect(hintsFor(q)[1]).toContain('“sleek”');
  }
});

function auditCase(id: string, difficulty: Difficulty, n: number) {
  const typeId = 'r-' + id;
  return hintsFor({
    format: 'reasoning',
    typeId,
    difficulty,
    marks: 1,
    ...getReasoningType(typeId).generate(createRng('D95-' + n), difficulty),
  }).join(' ');
}
it('preserves the actual operations and units in the independent review cases', () => {
  const cases: [string, Difficulty, number, RegExp][] = [
    ['regular-polygon', 3, 64, /360° − 120° − 90°/],
    ['angles-cross', 3, 0, /180° − 67° − 75°/],
    ['coordinates', 1, 2, /share the same x/],
    ['bar-chart', 2, 1, /Leave out “Fish”/],
    ['bar-chart', 3, 0, /Halfway.*5/],
    ['line-graph', 2, 0, /Subtract the smaller reading from the larger/],
    ['statements', 1, 4, /prime.*after “of”/i],
    ['statements', 3, 0, /positive multiples/],
    ['statements', 3, 2, /n × n/],
    ['true-false', 3, 1, /multiplying its denominator/],
    ['missing-digits', 3, 0, /given units.*tens column/],
    ['estimate', 3, 0, /Round 61/],
    ['scales', 3, 280, /Add the rise/],
    ['scales', 3, 299, /poured out/],
    ['scales', 3, 293, /Count up from −20°C/],
    ['scales', 3, 297, /Add the extra/],
    ['scales', 3, 0, /subtract.*8 degrees/],
    ['scales', 3, 2, /Divide.*4 glasses/],
    ['scales', 3, 4, /Subtract.*16°C/],
    ['scales', 3, 7, /Subtract.*600/],
    ['inverse', 3, 1, /366.*15.*by 7/],
    ['multistep', 3, 1, /24 × 30.*2 × 74.*74 \+/],
    ['money', 3, 0, /£19 \+ £16/],
    ['complete-table', 2, 6, /Scale both entries/],
    ['perimeter-area', 2, 1, /81 cm²/],
    ['formula', 1, 1, /45 minutes per kilogram/],
    ['shapes', 2, 8, /isosceles triangle/],
  ];
  for (const [id, d, n, pattern] of cases) expect(auditCase(id, d, n), id).toMatch(pattern);
  expect(auditCase('roman', 1, 20)).not.toContain('50');
  expect(auditCase('shapes', 1, 1)).not.toContain('scalene has none');
  for (let n = 0; n < 100; n++)
    for (const type of ['order-numbers', 'compare-fractions', 'order-fdp'])
      for (const d of [1, 2, 3] as const) {
        const q = make(type, d, n);
        if (q.input.kind === 'order') expect(q.answer).not.toBe(q.input.items.map((_, i) => i).join(','));
      }
  const detective = buildDetective('D95-0');
  expect(new Set(detective.slice(0, 5).map((q) => hintsFor(q)[1])).size).toBe(5);
  expect(JSON.stringify(detective)).not.toContain('a 84 page');
});
it('resolves prepositions by context and does not centre the correct punctuation gap', () => {
  const examples: Record<string, string> = {
    gs523: 'when',
    gs054: 'when',
    gs059: 'how long',
    gs534: 'how long',
    gs343: 'when',
    gs409: 'when',
    gs031: 'topic',
    gs217: 'where',
    gs442: 'care',
    gs109: 'when',
  };
  for (const [id, cue] of Object.entries(examples)) {
    const q = GENERATORS['g-find-word'](createRng('D95'), 3, {
      targets: ['prep'],
      candidates: (items) => items.filter((s) => s.id === id),
    })!;
    expect(q?.sourceId).toBe(id);
    expect(hintsFor(q)[0]).toContain(cue);
  }
  for (const item of GPS_ITEMS) {
    const q = fromGpsItem(item);
    if (q.input.kind === 'gap') expect(hintsFor(q)).toEqual(hintsFor({ ...q, answer: '0' }));
  }
});
it('teaches the spelling trap without spelling out an answer', () => {
  const details: Record<string, RegExp> = {
    library: /two separate r/,
    receive: /e before i/,
    forty: /loses its u/,
    possible: /-ible/,
    official: /-cial/,
    essential: /-tial/,
    accessible: /-ible/,
    eighth: /only once/,
    ought: /rhymes/,
    knowledge: /silent k/,
    guarantee: /gua-/,
    harass: /one r/,
  };
  for (const w of SPELLING_WORDS) {
    const h = hintsFor(spellingQuestion(w));
    expect(h.join(' ')).not.toMatch(/first 0 letters|eight plus h|british english|\bi have\b/);
    if (details[w.word]) expect(h[1]).toMatch(details[w.word]);
  }
});

it('keeps reviewed GPS clues connected after shuffling options', () => {
  const seen = new Set();
  for (const item of GPS_ITEMS) {
    const q = fromGpsItem(item, createRng('D95-audit'));
    const text = q.body
      .flatMap((b) => (b.b === 'text' ? [b.text] : []))
      .join('\n')
      .replace(/\*\*|__([^_]+)__|\[\[|\]\]/g, '$1');
    const h = gpsReview(q, text);
    if (!h) continue;
    seen.add(q.sourceId);
    expect(hintsFor(q), q.sourceId).toEqual(h);
  }
  expect(seen.size).toBeGreaterThanOrEqual(325);
});

it('reverses each number machine from the stated output without using worked subtotals', () => {
  const lengths = new Set();
  for (const d of [1, 2, 3] as const)
    for (let n = 0; n < 500; n++) {
      const q = make('inverse', d, n);
      const p = q.plan;
      if (p?.kind !== 'chain') continue;
      lengths.add(p.reverse.length);
      const h = hintsFor({ ...q, explain: '' }).join(' ');
      let x = amount(p.output);
      for (const step of p.reverse) {
        expect(h).toContain(step);
        const by = Number(step.split(' ').at(-1));
        if (step === 'halve') x /= 2;
        else if (step === 'double') x *= 2;
        else if (step.startsWith('multiply')) x *= by;
        else if (step.startsWith('divide')) x /= by;
        else if (step.startsWith('subtract')) x -= by;
        else if (step.startsWith('add')) x += by;
        else throw Error(step);
      }
      expect(x).toBe(values(q)[0]);
    }
  expect(lengths.size).toBe(3);
});

it('compares amounts, not ratios, and finds unit rates for non-whole scale factors', () => {
  expect(auditCase('compare-signs', 3, 3)).toMatch(/38.*80.*own whole/);
  expect(auditCase('complete-table', 3, 0)).toContain('Divide 90 by 5');
  expect(auditCase('volume', 2, 0)).toContain('cm³');
  expect(auditCase('perimeter-area', 2, 1)).not.toMatch(/81 cm(?!²)/);
  for (const id of ['money', 'multistep', 'inverse'])
    for (let n = 0; n < 250; n++) {
      const q = make(id, 3, n);
      expect(['story', 'chain']).toContain(q.plan?.kind);
      expect(hintsFor({ ...q, explain: '' })).toEqual(hintsFor(q));
      expect(hintsFor(q).join(' ')).not.toContain('a subtotal');
    }
});
it('distinguishes punctuation inside list entries and gives neutral future examples', () => {
  const clues = (id: string) => hintsFor(fromGpsItem(GPS_ITEMS.find((x) => x.id === id)!)).join(' ');
  expect(clues('gi-colons-023')).toMatch(/city.*country/);
  expect(clues('gi-verb-forms-041')).not.toContain('After will');
  expect(clues('gi-verb-forms-057')).not.toContain('Compare “will play”');
});

it('keeps the second review cases stable across new distractors and units', () => {
  for (const n of [33, 48, 84]) expect(auditCase('multistep', 3, n)).not.toMatch(/subtotal/i);
  expect(auditCase('recipe', 1, 2)).toMatch(/12 ÷ 3.*850 ml/);
  expect(auditCase('formula', 1, 5)).toContain('5 equal groups');
  const cue = (n: number, d: Difficulty) =>
    hintsFor(GENERATORS['g-find-word'](createRng('D95-' + n), d)!).join(' ');
  expect(cue(476, 1)).toContain('directed towards');
  expect(cue(353, 3)).toContain('“the red and yellow flags”');
  expect(cue(2080, 1)).toContain('“me”');
  expect(cue(147, 3)).toContain('how long');
  const whose = GENERATORS['g-word-class'](createRng('D95-2318'), 2)!;
  expect(hintsFor(whose)[2]).toContain('ownership');
  if (whose.input.kind === 'choice') expect(whose.input.options).not.toContain('determiner');
  const items = READING_TEXTS.flatMap((t) => readingQuestions(t));
  expect(hintsFor(items.find((q) => q.sourceId === 'rt-fiction-07#q8')!)[0]).toContain('2, 4 and 8');
  for (const q of items) expect(hintsFor(q).join(' ')).not.toContain('Write the number in words.');
  for (const item of GPS_ITEMS) {
    const q = fromGpsItem(item);
    if (
      q.input.kind === 'words' &&
      q.body.some(
        (b) => b.b === 'text' && /\b(?:subordinating|co-ordinating)\*{0,2} conjunction/i.test(b.text),
      )
    )
      expect(hintsFor(q)[1]).toContain('equal');
    if (
      q.input.kind === 'choice' &&
      q.body.some((b) => b.b === 'text' && /future progressive/i.test(b.text))
    ) {
      expect(hintsFor(q)).toEqual(
        hintsFor({ ...q, input: { ...q.input, options: [...q.input.options].reverse() } }),
      );
    }
  }
});
