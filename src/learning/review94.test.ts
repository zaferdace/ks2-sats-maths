import { it, expect } from 'vitest';
import { createRng } from '../gen/rng';
import { getReasoningType } from '../gen/reasoning/registry';
import type { Difficulty, ItemQuestion } from '../gen/types';
import { hintsFor } from './hints';
import { GPS_ITEMS, READING_TEXTS, SPELLING_WORDS } from '../english/bank';
import { fromGpsItem } from '../english/gps/paper';
import { GENERATORS } from '../english/gps/generated';
import { readingQuestions } from '../english/reading';
import { spellingQuestion } from '../english/spelling';

function sample(name: string, difficulty: Difficulty, n: number) {
  const typeId = 'r-' + name;
  const q: ItemQuestion = {
    format: 'reasoning',
    typeId,
    difficulty,
    marks: 1,
    ...getReasoningType(typeId).generate(createRng('R93-' + n), difficulty),
  };
  const [num, den] = q.answer.split('/').map(Number);
  return {
    q,
    h: hintsFor(q)
      .join(' ')
      .replace(/,(?=\d{3})/g, ''),
    answer: num / den,
  };
}
const operands = (s: string, re: RegExp) => {
  const m = s.match(re);
  if (!m) throw Error('Missing ' + re + ' in ' + s);
  return m.slice(1).map(Number);
};
it('uses the two actual angles, including implied right angles', () => {
  for (let n = 0; n < 1000; n++)
    for (const d of [1, 2] as const) {
      const { h, q, answer } = sample('angles-triangle', d, n);
      if (q.body.length > 1) continue;
      const [x, y] = operands(h, /180° − (\d+)° − (\d+)°/);
      expect(180 - x - y).toBe(answer);
    }
});
it('executes the grouping, portion and decimal instructions against the marked value', () => {
  for (let n = 0; n < 500; n++)
    for (const d of [1, 2, 3] as const) {
      const r = sample('remainders', d, n);
      const [x, y] = operands(r.h, /(\d+) ÷ (\d+)/);
      expect(d === 3 ? x % y : d === 2 ? Math.floor(x / y) : Math.ceil(x / y)).toBe(r.answer);
      const p = sample('recipe', d, n);
      if (p.h.includes('scale factor using')) {
        const [to, from, amt] = operands(p.h, /scale factor using (\d+) ÷ (\d+).*Multiply ([\d.]+)/);
        expect(to % from).toBe(0);
        expect(amt * (to / from)).toBeCloseTo(p.answer);
      } else {
        const [amt, from, to] = operands(p.h, /([\d.]+) ÷ (\d+).*multiply by (\d+)/i);
        expect((amt / from) * to).toBeCloseTo(p.answer);
      }
      if (d === 3) continue;
      const dec = sample('decimal-context', d, n);
      const [a, b] = operands(dec.h, d === 1 ? /([\d.]+) − (\d+\.\d+)\./ : /([\d.]+) \+ (\d+\.\d+)\./);
      expect(d === 1 ? a - b : a + b).toBeCloseTo(dec.answer);
    }
});
it('scales from a visible graph point and converts in the requested direction', () => {
  for (let n = 0; n < 500; n++) {
    const { h, q, answer } = sample('conversion-graph', 3, n);
    const graph = q.body.find((b) => b.b === 'line')!;
    const [point, k] = operands(h, /Start at (\d+) .*multiply .* by (\d+)/i);
    expect(graph.values[graph.labels.indexOf(String(point))] * k).toBe(answer);
    const s = sample('scale', 3, n);
    const [factor, len] = operands(s.h, /1 : (\d+).*Start with ([\d.]+) /);
    expect(
      s.h.includes('divide by ' + factor + ' to shrink') ? (len * 100) / factor : (len * factor) / 100,
    ).toBeCloseTo(s.answer);
    const miles = sample('convert', 3, n);
    if (miles.q.body.some((b) => b.b === 'text' && b.text.includes('miles'))) {
      const [dist, unit, mult] = operands(miles.h, /Divide (\d+) by (\d+) .*Multiply .* by (\d+)/);
      expect((dist / unit) * mult).toBe(miles.answer);
    }
  }
});
it('addresses the actual condition or misconception', () => {
  expect(sample('factors', 2, 2).h).toMatch(/square.*cube/i);
  expect(sample('explain', 2, 3).h).toContain('12 × 12');
  expect(sample('explain', 3, 1).h).toContain('7 × 3');
  expect(sample('time', 3, 0).h).toMatch(/add 18 minutes/i);
  expect(sample('compare-signs', 3, 1).h).toMatch(/7 × 0.2.*0.3 \+ 0.9/);
  expect(sample('inverse', 2, 7).h).not.toContain('32');
  expect(sample('multistep', 3, 9).h).not.toContain('A × A');
});
it('protects answers, teaches double consonants and focuses on the requested pair', () => {
  const h = hintsFor(GENERATORS['g-find-word'](createRng('E93-1'), 1)!).join(' ');
  expect(h).not.toMatch(/“we”|“hand”/);
  expect(hintsFor(spellingQuestion(SPELLING_WORDS.find((w) => w.word === 'occurred')!))[1]).toMatch(
    /double c.*double r/i,
  );
  for (const x of GPS_ITEMS.filter((x) => x.id.startsWith('gi-past-2026-011'))) {
    if (x.input.kind === 'choice') expect(hintsFor(fromGpsItem(x))[0]).toContain(x.input.options.join(' / '));
  }
  for (const [id, a, b] of [
    ['01#q13', 2, 4],
    ['02#q11', 3, 6],
    ['02#q12', 1, 6],
    ['02#q13', 1, 4],
    ['03#q10', 4, 5],
  ]) {
    const q = READING_TEXTS.flatMap((t) => readingQuestions(t)).find(
      (q) => q.sourceId === 'rt-poetry-' + id,
    )!;
    expect(hintsFor(q).join(' ')).toMatch(new RegExp('verse ' + a + '.*verse ' + b, 'i'));
  }
});
it('adds the actual delay to the right timetable cell, including hour boundaries', () => {
  let checked = 0;
  for (let n = 0; n < 1000; n++) {
    const { q, h } = sample('time', 3, n);
    if (!q.body.some((x) => x.b === 'text' && x.text.includes(' late.'))) continue;
    const [delay, hour, min] = operands(h, /Add (\d+) minutes to (\d+):(\d+)/);
    const total = hour * 60 + min + delay;
    expect(q.answer).toBe(Math.floor(total / 60) + '/1;' + (total % 60) + '/1');
    checked++;
  }
  expect(checked).toBe(162); // R93-0…999, excluding “latest” departure questions
});
it('teaches the deciding digit and uses the original comparison expressions', () => {
  for (const d of [1, 2, 3] as const)
    for (let n = 0; n < 150; n++) {
      const { h, q } = sample('rounding', d, n);
      const [digit] = operands(h, /Compare that digit \((\d)\)/);
      expect(q.explain).toContain(': ' + digit + ' ');
      const cmp = sample('compare-signs', d, n);
      const block = cmp.q.body[0];
      if (block.b !== 'text') throw Error();
      for (const side of block.text
        .split('\n')
        .at(-1)!
        .replace(/[*[\],]/g, '')
        .split('□'))
        expect(cmp.h).toContain(side.trim());
    }
});
it('does not single out the answer or bracket it with adjacent tokens', () => {
  for (const x of GPS_ITEMS.filter((x) => ['gi-verb-forms-033', 'gi-verb-forms-037'].includes(x.id)))
    expect(hintsFor(fromGpsItem(x)).join(' ')).not.toMatch(/\bwill\b/i);
  for (let n = 0; n < 300; n++) {
    const q = GENERATORS['g-find-word'](createRng('E93-' + n), 1);
    if (!q || q.input.kind !== 'words' || q.input.pick !== 1) continue;
    const i = Number(q.answer);
    const hints = hintsFor(q).join(' ');
    expect(hints).not.toContain('“' + q.input.tokens[i + 1] + '”, “' + q.input.tokens[i - 1] + '”');
  }
});
