// The five "other format" templates, checked from the outside: every answer is worked out again
// from the printed question alone (its text, table and figure), with plain numbers and brute
// force, sharing nothing with the generators. The sums in the worked solutions are checked too.
import { describe, expect, it } from 'vitest';
import { ratFromString, toNumber } from '../../math/rational';
import { createRng } from '../rng';
import type { Block, Difficulty, ItemQuestion, ReasoningType } from '../types';
import { problems, solutionProblems } from './checks';
import { completeTable, explainWhy, halfway, missingBoxes, statements } from './formats';
import { reasoningKey } from './paper';

const SEEDS = 600;
const LEVELS: Difficulty[] = [1, 2, 3];

const make = (type: ReasoningType, d: Difficulty, s: number): ItemQuestion => ({
  format: 'reasoning',
  typeId: type.id,
  difficulty: d,
  marks: 1,
  ...type.generate(createRng(`formats/${type.id}/${d}/${s}`), d),
});

/** Runs a check over many questions of every level and reports the first few that fail. */
function forEvery(type: ReasoningType, check: (q: ItemQuestion) => void): void {
  for (const d of LEVELS) {
    for (let s = 0; s < SEEDS; s++) {
      const q = make(type, d, s);
      try {
        check(q);
      } catch (e) {
        throw new Error(`${type.id} d${d} seed ${s}: ${(e as Error).message}\n${reasoningKey(q).slice(0, 600)}\n${q.explain ?? ''}`, { cause: e });
      }
    }
  }
}

const textOf = (q: ItemQuestion): string => q.body.flatMap((b) => (b.b === 'text' ? [b.text] : [])).join('\n');
const answersOf = (q: ItemQuestion): number[] => q.answer.split(';').map((a) => toNumber(ratFromString(a)));
const bolds = (text: string): string[] => [...text.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]);

/** A printed number without its unit: "1,500" · "−2.5" · "£3.10" · "−7°C" · "150 m". */
function num(printed: string): number {
  const m = /−?\d[\d,]*(?:\.\d+)?/.exec(printed);
  if (!m) throw new Error(`no number in "${printed}"`);
  return Number(m[0].replace(/,/g, '').replace('−', '-'));
}

/** Money in pence: "5p" · "£1.35" · "£5". */
const pence = (printed: string): number => (printed.includes('£') ? Math.round(num(printed) * 100) : num(printed));

const close = (a: number, b: number): boolean => Math.abs(a - b) < 1e-9;

function expectAnswers(q: ItemQuestion, expected: number[]): void {
  const given = answersOf(q);
  if (given.length !== expected.length || given.some((v, i) => !close(v, expected[i]))) {
    throw new Error(`answer ${given.join(', ')} but the question gives ${expected.join(', ')}`);
  }
}

// ---- The sums written in a worked solution -----------------------------------------------------

const FRACTION = '\\[\\[\\d+\\/\\d+\\]\\]';
const NUMBER = '−?£?\\d[\\d,]*(?:\\.\\d+)?(?:p\\b|%)?';
const UNIT = '(?:°C|°| degrees?| cm²| cm| km| ml| m\\b| g\\b)?';
const TERM = `(?:${FRACTION}|${NUMBER})${UNIT}`;
const SIDE = `${TERM}(?: (?:[+−×÷]|of) ${TERM})*`;
/** "45 ÷ 10 = 4.5", "20% = [[20/100]] = [[1/5]]", "£3.30 − 3 × 50p = £1.80": one side must have a sum in it. */
const EQUALITY = new RegExp(`(?<![+−×÷] |of |[\\d.,£−])${SIDE}(?: = ${SIDE})+`, 'g');

function termValue(term: string): number {
  const f = /\[\[(\d+)\/(\d+)\]\]/.exec(term);
  if (f) return Number(f[1]) / Number(f[2]);
  if (term.includes('£')) return pence(term);
  return term.includes('%') ? num(term) / 100 : num(term);
}

/** One side of an equality: × ÷ and "of" before + and −. */
function sideValue(side: string): number {
  const tokens = side.split(/ ([+−×÷]|of) /);
  const sums: number[] = [termValue(tokens[0])];
  const signs: number[] = [1];
  for (let i = 1; i < tokens.length; i += 2) {
    const v = termValue(tokens[i + 1]);
    const op = tokens[i];
    if (op === '×' || op === 'of') sums[sums.length - 1] *= v;
    else if (op === '÷') sums[sums.length - 1] /= v;
    else {
      sums.push(v);
      signs.push(op === '+' ? 1 : -1);
    }
  }
  return sums.reduce((total, v, i) => total + signs[i] * v, 0);
}

/** Every equality written in a text that does not hold: "9 × 9 = 80". */
function wrongSums(text: string): string[] {
  const out: string[] = [];
  const clean = text.replace(/\*\*/g, '');
  for (const m of clean.matchAll(EQUALITY)) {
    const sides = m[0].split(' = ');
    const rest = clean.slice(m.index + m[0].length);
    const remainder = /^ remainder (\d+)/.exec(rest);
    if (remainder && sides.length === 2) {
      // "37 ÷ 4 = 9 remainder 1"
      const [a, b] = sides[0].split(' ÷ ').map(num);
      if (b * num(sides[1]) + Number(remainder[1]) !== a || Number(remainder[1]) >= b) out.push(`${m[0]} remainder ${remainder[1]}`);
      continue;
    }
    const values = sides.map(sideValue);
    if (values.some((v) => !close(v, values[0]))) out.push(m[0]);
  }
  return out;
}

const COUNT_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const divisors = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1).filter((f) => n % f === 0);

/** Things a solution says about numbers, each with a test of whether it is so. */
const FACTS: [RegExp, (...m: string[]) => boolean][] = [
  [/(\d+),? (?:and \d+ |which )?is (even|odd)\b/g, (n, word) => (num(n) % 2 === 0) === (word === 'even')],
  [/(\d+) is a multiple of (\d+) but not of (\d+)/g, (n, a, b) => num(n) % num(a) === 0 && num(n) % num(b) !== 0],
  [/(\d+) is a factor of (\d+) but not of (\d+)/g, (k, a, b) => num(a) % num(k) === 0 && num(b) % num(k) !== 0],
  [/(\d+) ends in (\d) but is not a multiple of (\d+)/g, (n, d, k) => n.endsWith(d) && num(n) % num(k) !== 0],
  [/(\d+) is a multiple of (\d+) and of (\d+), but not of (\d+)/g, (n, a, b, c) => num(n) % num(a) === 0 && num(n) % num(b) === 0 && num(n) % num(c) !== 0],
  [/the factors of (\d+) are ([\d, and]+): (\w+) of them/g, (n, list, count) => list.replace(' and ', ', ') === divisors(num(n)).join(', ') && COUNT_WORDS[divisors(num(n)).length] === count],
  [/(\d+) has (\w+) factors but (\d+) has (\w+)/g, (a, x, b, y) => COUNT_WORDS[divisors(num(a)).length] === x && COUNT_WORDS[divisors(num(b)).length] === y],
  [/^(?:True|False): ([\d,]+) ends in (\d)/gm, (n, d) => n.endsWith(d)],
];

/** Statements in a solution that are not so: "14 − 9 = 5, which is even". */
function wrongFacts(text: string): string[] {
  const clean = text.replace(/\*\*/g, '');
  return FACTS.flatMap(([pattern, holds]) => [...clean.matchAll(pattern)].filter((m) => !holds(...m.slice(1))).map((m) => m[0]));
}

describe('the checker of written sums', () => {
  it('accepts sums that are right', () => {
    const right = [
      'A: 45 ÷ 10 = 4.5 and 4.5 ÷ 5 = 0.9, so divide by 10 × 5 = **50**',
      'A: £3.30 − 3 × 50p = £1.80, and £1.80 ÷ 20p = **9**',
      '−14°C − 10 degrees = **−24°C**',
      '20% = [[20/100]] = [[1/5]]',
      '50% of 30 = 15 and 30% of 50 = 15',
      '37 ÷ 4 = 9 remainder 1.',
      '3³ means 3 × 3 × 3 = 27, not 3 × 3.',
      '64 = 8 × 8 and 64 = 4 × 4 × 4.',
      '130 − 10 × 10 = 30, and 30 ÷ 6 = **5**',
      '[[8/10]] + [[1/10]] = [[9/10]]',
      '150 m + 120 m = **270 m**',
    ];
    for (const line of right) expect(wrongSums(line), line).toEqual([]);
  });

  it('finds sums that are wrong', () => {
    const wrong = ['9 × 9 = 80', '14 − 9 = 5, which is even: 14 − 9 = 6', '37 ÷ 4 = 9 remainder 2', '£3.30 − 3 × 50p = £1.70', '[[1/4]] + [[1/4]] = [[2/8]]', '30% of 50 = 20', '15 = 3 × 6'];
    for (const line of wrong) expect(wrongSums(line), line).toHaveLength(1);
  });

  it('finds statements about numbers that are wrong', () => {
    expect(wrongFacts('**False**: 14 − 9 = 5, which is even.')).toHaveLength(1);
    expect(wrongFacts('**False**: 13 − 9 = 4, which is even.\n**True**: 4 is even, so 4 times any whole number is even.')).toEqual([]);
    expect(wrongFacts('**False**: 20 is a multiple of 4 but not of 5.')).toHaveLength(1);
    expect(wrongFacts('**False**: the factors of 32 are 1, 2, 4, 8, 16 and 32: six of them.')).toEqual([]);
    expect(wrongFacts('**False**: the factors of 32 are 1, 2, 4, 8 and 32: five of them.')).toHaveLength(1);
    expect(wrongFacts('**True**: 4,643 ends in 4, so it is even.')).toHaveLength(1);
  });
});

// ---- Every template ----------------------------------------------------------------------------

const TYPES = [missingBoxes, statements, completeTable, explainWhy, halfway];

describe.each(TYPES.map((t) => [t.id, t] as const))('%s', (_id, type) => {
  it('makes valid questions with a worked solution of two to four lines whose sums are right', () => {
    forEvery(type, (q) => {
      expect([...problems(q), ...solutionProblems(q)]).toEqual([]);
      const lines = (q.explain ?? '').split('\n');
      expect(lines.length).toBeGreaterThanOrEqual(2);
      expect(lines.length).toBeLessThanOrEqual(4);
      // The answer, or the key idea, stands out.
      expect(lines[lines.length - 1]).toMatch(/\*\*[^*]+\*\*/);
      const written = q.input.kind === 'self' ? [q.explain ?? '', q.input.model, ...q.input.points] : [q.explain ?? ''];
      expect(written.flatMap(wrongSums)).toEqual([]);
      expect(written.flatMap(wrongFacts)).toEqual([]);
    });
  });

  it.each(LEVELS)('difficulty %i: at least 30 different questions in 400', (d) => {
    const keys = new Set<string>();
    for (let s = 0; s < 400; s++) keys.add(reasoningKey(make(type, d, s)));
    expect(keys.size).toBeGreaterThanOrEqual(30);
  });
});

// ---- Missing numbers in calculations ------------------------------------------------------------

type Tree = number | 'x' | { op: string; l: Tree; r: Tree };

/** Reads "(x + 3) × 5", "20 − x × 3": brackets, then × and ÷, then + and −. */
function parseSide(side: string): Tree {
  const tokens = side.match(/x|\d[\d,]*(?:\.\d+)?|[()+−×÷]/g) ?? [];
  if (tokens.join('') !== side.replace(/ /g, '')) throw new Error(`cannot read "${side}"`);
  let i = 0;
  const atom = (): Tree => {
    const t = tokens[i++];
    if (t === '(') {
      const inside = sum();
      if (tokens[i++] !== ')') throw new Error(`bracket not closed in "${side}"`);
      return inside;
    }
    if (t === 'x') return 'x';
    if (t === undefined || !/^\d/.test(t)) throw new Error(`cannot read "${side}"`);
    return Number(t.replace(/,/g, ''));
  };
  const product = (): Tree => {
    let l = atom();
    while (tokens[i] === '×' || tokens[i] === '÷') l = { op: tokens[i++], l, r: atom() };
    return l;
  };
  const sum = (): Tree => {
    let l = product();
    while (tokens[i] === '+' || tokens[i] === '−') l = { op: tokens[i++], l, r: product() };
    return l;
  };
  const tree = sum();
  if (i !== tokens.length) throw new Error(`cannot read "${side}"`);
  return tree;
}

const hasX = (t: Tree): boolean => t === 'x' || (typeof t === 'object' && (hasX(t.l) || hasX(t.r)));

function valueOf(t: Tree, x?: number): number {
  if (t === 'x') {
    if (x === undefined) throw new Error('a missing number on both sides');
    return x;
  }
  if (typeof t === 'number') return t;
  const [l, r] = [valueOf(t.l, x), valueOf(t.r, x)];
  return t.op === '+' ? l + r : t.op === '−' ? l - r : t.op === '×' ? l * r : l / r;
}

/** The x that gives the tree this value, undoing one operation at a time. */
function solve(t: Tree, target: number): number {
  if (t === 'x') return target;
  if (typeof t === 'number') throw new Error('no missing number');
  const left = hasX(t.l);
  if (left && hasX(t.r)) throw new Error('the missing number appears twice');
  const other = valueOf(left ? t.r : t.l);
  const inner = left ? t.l : t.r;
  if (t.op === '+') return solve(inner, target - other);
  if (t.op === '×') return solve(inner, target / other);
  if (t.op === '−') return solve(inner, left ? target + other : other - target);
  return solve(inner, left ? target * other : other / target);
}

describe('r-missing-boxes', () => {
  it('each missing number is the only one that makes its calculation correct', () => {
    forEvery(missingBoxes, (q) => {
      if (q.input.kind !== 'number') throw new Error('not number boxes');
      const lines = (q.body[1] as Extract<Block, { b: 'text' }>).text.split('\n');
      expect(lines.length).toBeGreaterThanOrEqual(2);
      expect(lines.length).toBeLessThanOrEqual(3);
      // The gaps are lettered in order and each has its own box.
      expect(lines.map((l) => bolds(l).join())).toEqual(q.input.boxes.map((b) => b.label));
      expect(bolds(textOf(q).split('\n')[textOf(q).startsWith('Each') ? 1 : 0])).toEqual(q.input.boxes.map((b) => b.label));
      const found = lines.map((line) => {
        const [l, r] = line.replace(/\*\*[A-C]\*\*/, 'x').split(' = ').map(parseSide);
        if (hasX(l) === hasX(r)) throw new Error(`no single gap in "${line}"`);
        const x = hasX(l) ? solve(l, valueOf(r)) : solve(r, valueOf(l));
        // Put back in, it makes both sides equal.
        if (!close(valueOf(l, x), valueOf(r, x))) throw new Error(`${x} does not fit "${line}"`);
        return x;
      });
      expectAnswers(q, found);
      // Easy questions keep to whole numbers; the others show a decimal somewhere.
      const decimals = /\d\.\d/.test(lines.join(' ')) || answersOf(q).some((v) => !Number.isInteger(v));
      if (q.difficulty === 1) expect(decimals).toBe(false);
      if (q.difficulty === 2) expect(decimals).toBe(true);
      if (q.difficulty === 3) expect(lines.every((l) => (l.match(/[+−×÷]/g) ?? []).length >= 2)).toBe(true);
    });
  });
});

// ---- True statements about numbers --------------------------------------------------------------

const upTo = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1);
const factors = (n: number): number[] => upTo(n).filter((f) => n % f === 0);
const prime = (n: number): boolean => factors(n).length === 2;
const square = (n: number): boolean => Number.isInteger(Math.sqrt(n));
const even = (n: number): boolean => n % 2 === 0;
const odds = upTo(60).filter((n) => !even(n));
const evens = upTo(60).filter(even);
const primes = upTo(60).filter(prime);
const pairs = <T>(xs: T[], ys: T[]): [T, T][] => xs.flatMap((x) => ys.map((y): [T, T] => [x, y]));
const parity = (word: string) => (n: number) => even(n) === (word === 'even');

/** Statements with numbers in them: the pattern, and its truth found by trying numbers. */
const PATTERNS: [RegExp, (...n: number[]) => boolean][] = [
  [/^([\d,]+) is a multiple of (\d+)\.$/, (n, k) => n % k === 0],
  [/^(\d+) is a factor of (\d+)\.$/, (k, n) => n % k === 0],
  [/^(\d+) is a square number\.$/, (n) => square(n)],
  [/^(\d+) is a prime number\.$/, (n) => prime(n)],
  [/^([\d,]+) can be divided exactly by (\d+)\.$/, (n, k) => Number.isInteger(n / k)],
  [/^All multiples of (\d+) are multiples of (\d+)\.$/, (a, b) => upTo(300).every((m) => (a * m) % b === 0)],
  [/^All factors of (\d+) are factors of (\d+)\.$/, (a, b) => factors(a).every((f) => b % f === 0)],
  [/^Every whole number that ends in (\d) is a multiple of (\d+)\.$/, (d, k) => upTo(1000).filter((n) => n % 10 === d).every((n) => n % k === 0)],
  [/^([\d,]+) is a common multiple of (\d+) and (\d+)\.$/, (n, a, b) => n % a === 0 && n % b === 0],
  [/^(\d+) is a common factor of (\d+) and (\d+)\.$/, (k, a, b) => a % k === 0 && b % k === 0],
  [/^The lowest common multiple of (\d+) and (\d+) is (\d+)\.$/, (a, b, l) => upTo(a * b).find((n) => n % a === 0 && n % b === 0) === l],
  [/^(\d+) has exactly (\d+) factors?\.$/, (n, c) => factors(n).length === c],
  [/^Any number that is a multiple of both (\d+) and (\d+) is also a multiple of (\d+)\.$/, (a, b, c) => upTo(2000).filter((n) => n % a === 0 && n % b === 0).every((n) => n % c === 0)],
];

/** Statements in words: truth by trying every case up to 60. */
const IN_WORDS: Record<string, () => boolean> = {
  'The sum of two odd numbers is always even.': () => pairs(odds, odds).every(([a, b]) => even(a + b)),
  'The sum of two odd numbers is always odd.': () => pairs(odds, odds).every(([a, b]) => !even(a + b)),
  'The sum of an odd number and an even number is always odd.': () => pairs(odds, evens).every(([a, b]) => !even(a + b)),
  'The sum of an odd number and an even number is always even.': () => pairs(odds, evens).every(([a, b]) => even(a + b)),
  'The sum of two even numbers is always odd.': () => pairs(evens, evens).every(([a, b]) => !even(a + b)),
  'The product of two odd numbers is always odd.': () => pairs(odds, odds).every(([a, b]) => !even(a * b)),
  'The product of two odd numbers is always even.': () => pairs(odds, odds).every(([a, b]) => even(a * b)),
  'The product of an odd number and an even number is always even.': () => pairs(odds, evens).every(([a, b]) => even(a * b)),
  'The product of an odd number and an even number is always odd.': () => pairs(odds, evens).every(([a, b]) => !even(a * b)),
  'The difference between two odd numbers is always odd.': () => pairs(odds, odds).every(([a, b]) => !even(a - b)),
  'The difference between two odd numbers is always even.': () => pairs(odds, odds).every(([a, b]) => even(a - b)),
  'Double any whole number is always even.': () => upTo(60).every((n) => even(2 * n)),
  'Half of an even number is always even.': () => evens.every((n) => even(n / 2)),
  'Half of an even number is always odd.': () => evens.every((n) => !even(n / 2)),
  'All prime numbers are odd.': () => primes.every((p) => !even(p)),
  'All odd numbers are prime numbers.': () => odds.every(prime),
  'All square numbers are even.': () => upTo(60).filter(square).every(even),
  'A prime number has exactly two factors.': () => primes.every((p) => factors(p).length === 2),
  'The number 1 is a prime number.': () => prime(1),
  'Every whole number has 1 as a factor.': () => upTo(60).every((n) => n % 1 === 0),
  '2 is the only even prime number.': () => primes.filter(even).join() === '2',
  'Every even number is a multiple of 4.': () => evens.every((n) => n % 4 === 0),
  'The sum of two prime numbers is always even.': () => pairs(primes, primes).every(([a, b]) => even(a + b)),
  'The product of two prime numbers is never a prime number.': () => pairs(primes, primes).every(([a, b]) => !prime(a * b)),
  'Every square number has an odd number of factors.': () => upTo(400).filter(square).every((n) => !even(factors(n).length)),
  'Every whole number has an even number of factors.': () => upTo(60).every((n) => even(factors(n).length)),
  'The larger a number is, the more factors it has.': () => pairs(upTo(60), upTo(60)).every(([a, b]) => a >= b || factors(a).length < factors(b).length),
  'A cube number can also be a square number.': () => upTo(12).some((n) => n > 1 && square(n ** 3)),
  'Every prime number greater than 2 is odd.': () => primes.filter((p) => p > 2).every((p) => !even(p)),
};

function isTrue(statement: string): boolean {
  if (statement in IN_WORDS) return IN_WORDS[statement]();
  const words = /^([\d,]+) is an (even|odd) number\.$/.exec(statement);
  if (words) return parity(words[2])(num(words[1]));
  const every = /^Every multiple of (\d+) is an (even|odd) number\.$/.exec(statement);
  if (every) return upTo(100).every((m) => parity(every[2])(Number(every[1]) * m));
  const power = /^(\d+)([²³]) = ([\d,]+)\.$/.exec(statement);
  if (power) return Number(power[1]) ** (power[2] === '²' ? 2 : 3) === num(power[3]);
  for (const [pattern, test] of PATTERNS) {
    const m = pattern.exec(statement);
    if (m) return test(...m.slice(1).map(num));
  }
  throw new Error(`a statement the test cannot read: "${statement}"`);
}

describe('r-statements', () => {
  it('marks each statement as it really is, with three or four statements, some true and some false', () => {
    const seen = new Set<string>();
    forEvery(statements, (q) => {
      if (q.input.kind !== 'tf') throw new Error('not a true/false table');
      const list = q.input.statements;
      expect(list.length).toBeGreaterThanOrEqual(3);
      expect(list.length).toBeLessThanOrEqual(4);
      const truth = list.map(isTrue);
      expect(q.answer).toBe(truth.map((t) => (t ? '1' : '0')).join(','));
      expect(new Set(truth).size).toBe(2);
      // The solution has a line for each statement, saying true or false and why.
      const lines = (q.explain ?? '').split('\n');
      expect(lines.map((l) => /^\*\*(True|False)\*\*: \S/.exec(l)?.[1])).toEqual(truth.map((t) => (t ? 'True' : 'False')));
      list.forEach((s) => seen.add(s.replace(/[\d,]+/g, '#')));
    });
    // Many kinds of statement, not one sentence with new numbers.
    expect(seen.size).toBeGreaterThanOrEqual(40);
  });
});

// ---- Completing a table -------------------------------------------------------------------------

type Row = (number | null)[];

/** How the columns of a table depend on each other, read from the question: fills the one empty cell of a row. */
function tableRule(q: ItemQuestion, example: number[]): (row: Row) => number[] {
  const text = textOf(q);
  const fillWith = (fns: ((row: number[]) => number)[]) => (row: Row) => {
    const gapAt = row.indexOf(null);
    if (gapAt < 0 || row.lastIndexOf(null) !== gapAt) throw new Error('a row needs exactly one gap');
    const filled = row.map((v) => v ?? NaN);
    filled[gapAt] = fns[gapAt](filled);
    return filled;
  };
  if (example.length === 3) return fillWith([(r) => r[1] * r[2], (r) => r[0] / r[2], (r) => r[0] / r[1]]);

  const machine = /\*\*input → (.+) → output\*\*/.exec(text);
  if (machine) {
    const stepsOf = machine[1].split(' → ').map((s) => ({ op: s[0], n: num(s.slice(2)) }));
    const forward = (x: number) => stepsOf.reduce((v, s) => (s.op === '×' ? v * s.n : s.op === '÷' ? v / s.n : s.op === '+' ? v + s.n : v - s.n), x);
    const back = (y: number) => [...stepsOf].reverse().reduce((v, s) => (s.op === '×' ? v / s.n : s.op === '÷' ? v * s.n : s.op === '+' ? v - s.n : v + s.n), y);
    // The words say the same as the arrows.
    const words = { '×': 'multiplies by', '÷': 'divides by', '+': 'adds', '−': 'subtracts' } as Record<string, string>;
    expect(bolds(text).slice(0, stepsOf.length)).toEqual(machine[1].split(' → ').map((s) => `${words[s[0]]} ${s.slice(2)}`));
    return fillWith([(r) => back(r[1]), (r) => forward(r[0])]);
  }
  const inWords = /\*\*[a-z ]+ = [a-z ]+ × (\d+) \+ (\d+)\*\*/.exec(text);
  if (inWords) {
    const [a, b] = [Number(inWords[1]), Number(inWords[2])];
    return fillWith([(r) => (r[1] - b) / a, (r) => a * r[0] + b]);
  }
  const line = /\*\*y = (\d+)x ([+−]) (\d+)\*\*/.exec(text);
  if (line) {
    const [a, b] = [Number(line[1]), Number(line[3]) * (line[2] === '+' ? 1 : -1)];
    return fillWith([(r) => (r[1] - b) / a, (r) => a * r[0] + b]);
  }
  const falling = /\*\*y = (\d+) − (\d+)x\*\*/.exec(text);
  if (falling) {
    const [c, a] = [Number(falling[1]), Number(falling[2])];
    return fillWith([(r) => (c - r[1]) / a, (r) => c - a * r[0]]);
  }
  const letters = /\*\*(\d+) × n − m = (\d+)\*\*/.exec(text);
  if (letters) {
    // Columns m, n.
    const [a, k] = [Number(letters[1]), Number(letters[2])];
    return fillWith([(r) => a * r[1] - k, (r) => (r[0] + k) / a]);
  }
  const values = bolds(text.split('\nComplete the table')[0]);
  if (values.length === 3) {
    // Two kinds of thing making a total: so many of one and so many of the other.
    const [u, v, total] = values.some((s) => /[£p]/.test(s)) ? values.map(pence) : values.map(num);
    return fillWith([(r) => (total - v * r[1]) / u, (r) => (total - u * r[0]) / v]);
  }
  // In proportion: the row that is done gives the multiplier, and it agrees with the numbers in the text.
  const [x, y] = example;
  if (values.length === 1) expect(y / x).toBe(num(values[0]));
  else expect(values.map(num).sort()).toEqual([...example].sort());
  return fillWith([(r) => (r[1] * x) / y, (r) => (r[0] * y) / x]);
}

describe('r-complete-table', () => {
  it('each gap has the one value the table needs, the first row is done and the letters match the boxes', () => {
    const kinds = new Map<Difficulty, Set<string>>();
    forEvery(completeTable, (q) => {
      if (q.input.kind !== 'number') throw new Error('not number boxes');
      const table = q.body.find((b) => b.b === 'table') as Extract<Block, { b: 'table' }>;
      const cells = table.rows.map((row) => row.map((c) => (/^[A-C]$/.test(c) ? null : num(c))));
      const [example, ...rest] = cells;
      if (example.includes(null)) throw new Error('the first row has a gap');
      expect(textOf(q)).toMatch(/Complete the table\. (The first|One) row has been done for you\./);
      const lettersInTable = table.rows.flat().filter((c) => /^[A-C]$/.test(c));
      expect(lettersInTable).toEqual(q.input.boxes.map((b) => b.label));
      expect(lettersInTable.length).toBeGreaterThanOrEqual(2);
      expect(bolds(textOf(q).split('\n').pop()!)).toEqual(lettersInTable);
      const fill = tableRule(q, example as number[]);
      // The row that is done fits the rule, whichever of its cells is covered.
      example.forEach((_, i) => {
        const again = fill(example.map((v, k) => (k === i ? null : v)));
        if (!close(again[i], example[i] as number)) throw new Error(`the row that is done does not fit: ${example.join(', ')}`);
      });
      const complete = [example as number[], ...rest.map(fill)];
      expectAnswers(q, rest.map((row, i) => complete[i + 1][row.indexOf(null)]));
      // No two rows the same, and nothing a pupil cannot have: no negative or zero amounts.
      expect(new Set(complete.map((row) => row.join())).size).toBe(complete.length);
      expect(complete.flat().every((v) => v > 0)).toBe(true);
      kinds.set(q.difficulty, (kinds.get(q.difficulty) ?? new Set()).add(table.head.join('|')));
    });
    // Several different tables at every level.
    for (const d of LEVELS) expect(kinds.get(d)!.size, `difficulty ${d}`).toBeGreaterThanOrEqual(3);
  });
});

// ---- Halfway between two numbers ----------------------------------------------------------------

const MID_THEN_OTHER = /is exactly halfway between the missing number and|is exactly halfway between \*\*[^*]+\*\* and another number/;
const OTHER_THEN_MID = /The number exactly halfway between their two numbers is|which was exactly halfway between the midnight temperature/;

describe('r-halfway', () => {
  it('gives the number halfway, or the number the same distance on the other side', () => {
    const asked = new Map<Difficulty, Set<string>>();
    forEvery(halfway, (q) => {
      const text = textOf(q);
      const [a, b] = bolds(text).map(num);
      expect(bolds(text)).toHaveLength(2);
      const kind = MID_THEN_OTHER.test(text) || OTHER_THEN_MID.test(text) ? 'missing end' : 'halfway';
      const expected = kind === 'halfway' ? (a + b) / 2 : MID_THEN_OTHER.test(text) ? 2 * a - b : 2 * b - a;
      expectAnswers(q, [expected]);
      expect(text).toMatch(/halfway/);
      const line = q.body.find((x) => x.b === 'numberline') as Extract<Block, { b: 'numberline' }> | undefined;
      if (line) {
        // The figure alone gives the same answer: equal steps between the two labels, read at the arrow.
        const [p, r] = line.labels;
        const stepSize = (num(r.text) - num(p.text)) / (r.at - p.at);
        expect(close(num(p.text) + stepSize * (line.arrow - p.at), expected)).toBe(true);
        expect([p.text, r.text].map(num).sort()).toEqual([a, b].sort());
      }
      if (q.input.kind !== 'number') throw new Error('not a number box');
      const box = q.input.boxes[0];
      if (q.difficulty === 1) expect(Number.isInteger(expected) && Math.min(a, b) > 0).toBe(true);
      else expect(box.prefix === '£' || (box.negative && box.decimal)).toBe(true);
      asked.set(q.difficulty, (asked.get(q.difficulty) ?? new Set()).add(`${kind}${line ? ' on a line' : ''}${Math.min(a, b, expected) < 0 ? ' negative' : ''}${Number.isInteger(expected) ? '' : ' decimal'}`));
    });
    expect([...asked.get(2)!].some((k) => k.includes('negative'))).toBe(true);
    expect([...asked.get(2)!].some((k) => k.includes('decimal'))).toBe(true);
    expect([...asked.get(3)!].some((k) => k.startsWith('missing end'))).toBe(true);
    expect([...asked.get(3)!].some((k) => k.startsWith('halfway'))).toBe(true);
  });
});

// ---- Explain how you know -----------------------------------------------------------------------

describe('r-explain', () => {
  it('is a 1-mark written answer with a model answer, a marking point and many different mistakes', () => {
    const said = new Map<Difficulty, Set<string>>();
    forEvery(explainWhy, (q) => {
      if (q.input.kind !== 'self') throw new Error('not self-marked');
      expect(q.answer).toBe('');
      const text = textOf(q);
      const who = /(\w+) says,\n\*\*“(.+)”\*\*\n/.exec(text);
      if (!who) throw new Error('nobody says anything');
      const [, name, quote] = who;
      // "Explain why Jack is not correct." or "Jack is not correct. Explain how you know."
      expect(text).toMatch(new RegExp(`(Explain why ${name} is (not )?correct\\.|${name} is (not )?correct\\.\\nExplain how you know\\.)$`));
      const right = !/is not correct/.test(text);
      expect(q.input.model.length).toBeGreaterThan(30);
      expect(q.input.model.length).toBeLessThan(260);
      expect(q.input.points).toHaveLength(2);
      expect(q.input.points[1]).toContain(`only saying that ${name} is ${right ? 'right' : 'wrong'}`);
      // A wrong statement is never given back as the model answer.
      if (!right) expect(q.input.model).not.toContain(quote);
      said.set(q.difficulty, (said.get(q.difficulty) ?? new Set()).add(quote.replace(/\[\[[^\]]+\]\]/g, 'F').replace(/−?[\d,.]*\d/g, '#')));
    });
    // At least 12 kinds of mistake in all, several at each level.
    for (const d of LEVELS) expect(said.get(d)!.size, `difficulty ${d}`).toBeGreaterThanOrEqual(5);
    expect(new Set(LEVELS.flatMap((d) => [...said.get(d)!])).size).toBeGreaterThanOrEqual(24);
  });
});
