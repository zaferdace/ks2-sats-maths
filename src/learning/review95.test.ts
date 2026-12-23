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
