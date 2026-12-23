// Other ways the real reasoning papers ask a question: several missing numbers in related
// calculations, statements to judge true or false, a table to complete, a written explanation
// (marked by the pupil against a model answer) and the number halfway between two others.
import { add, decimalPlaces, div, mul, rat, sub, type Rational } from '../../math/rational';
import { gcd, intNoTrailingZero, lcm, retry } from '../build';
import type { Rng } from '../rng';
import type { Block, Difficulty, InputSpec, NumberBox, ReasoningDraft, ReasoningType } from '../types';
import { draft, fmt, money, NAMES, nums, penceAnswer, steps, text, twoNames } from './helpers';

const LETTERS = ['A', 'B', 'C'] as const;

/** "**A**", "**A** and **B**", "**A**, **B** and **C**". */
function letterList(count: number): string {
  const ls = LETTERS.slice(0, count).map((l) => `**${l}**`);
  return ls.length === 1 ? ls[0] : `${ls.slice(0, -1).join(', ')} and ${ls[ls.length - 1]}`;
}

/** One number box for each lettered gap: "A =", "B =". */
const letterBoxes = (count: number, decimal: boolean): InputSpec => ({
  kind: 'number',
  layout: 'row',
  boxes: LETTERS.slice(0, count).map((label): NumberBox => (decimal ? { label, decimal: true } : { label })),
});

const places = (power: number): string => ({ 10: '1 place', 100: '2 places', 1000: '3 places' })[power] ?? `${power}`;

const distinct = <T>(items: T[]): boolean => new Set(items).size === items.length;

// ---- Missing numbers in calculations ----------------------------------------------------------

/** A calculation with ? for the missing number, and how to find it, up to the last equals sign. */
interface Calc {
  line: string;
  value: Rational;
  how: string;
}

const calc = (line: string, value: Rational, how: string): Calc => ({ line, value, how });

/** The four ways of hiding one number of x × y = p. */
function factForms(x: Rational, y: Rational): Calc[] {
  const p = mul(x, y);
  const [X, Y, P] = [x, y, p].map(fmt);
  return [
    calc(`${X} × ? = ${P}`, y, `${P} ÷ ${X} =`),
    calc(`? × ${Y} = ${P}`, x, `${P} ÷ ${Y} =`),
    calc(`${P} ÷ ? = ${X}`, y, `${P} ÷ ${X} =`),
    calc(`? ÷ ${Y} = ${X}`, p, `${X} × ${Y} =`),
  ];
}

/** As 2026 Paper 2 question 15: 24 ÷ □ = 2.4, 24 ÷ □ = 1.2, 2.4 ÷ □ = 1.2 (or the same with ×). */
function chainCalcs(rng: Rng): Calc[] {
  const k = rng.pick([2, 3, 4, 5]);
  const n = retry(() => {
    const v = k * rng.int(3, 24);
    return v % 10 && v < 100 ? v : undefined;
  });
  const s = rng.pick([10, 10, 100]);
  const [N, a, b] = [rat(n), rat(n, s), rat(n, s * k)].map(fmt);
  if (rng.chance(0.6)) {
    return [
      calc(`${N} ÷ ? = ${a}`, rat(s), `${N} → ${a}: the digits move ${places(s)} to the right, so divide by`),
      calc(`${N} ÷ ? = ${b}`, rat(s * k), `${N} ÷ ${s} = ${a} and ${a} ÷ ${k} = ${b}, so divide by ${s} × ${k} =`),
      calc(`${a} ÷ ? = ${b}`, rat(k), `${b} × ${k} = ${a}, so the missing number is`),
    ];
  }
  return [
    calc(`${a} × ? = ${N}`, rat(s), `${a} → ${N}: the digits move ${places(s)} to the left, so multiply by`),
    calc(`${b} × ? = ${N}`, rat(s * k), `${b} × ${k} = ${a} and ${a} × ${s} = ${N}, so multiply by ${k} × ${s} =`),
    calc(`${b} × ? = ${a}`, rat(k), `${b} × ${k} = ${a}, so the missing number is`),
  ];
}

/** A decimal with one or two decimal places and no zero on the end: 0.45, 3.7, 12.08. */
const smallDecimal = (rng: Rng): Rational => (rng.chance(0.5) ? rat(intNoTrailingZero(rng, 2, 199), 10) : rat(intNoTrailingZero(rng, 2, 999), 100));

/** A decimal times or divided by 10, 100 or 1,000 with one number hidden. */
function shiftCalc(rng: Rng): Calc {
  const v = smallDecimal(rng);
  const p = rng.pick([10, 100, 1000]);
  const [V, P, VP] = [v, rat(p), mul(v, rat(p))].map(fmt);
  return rng.pick([
    calc(`${V} × ? = ${VP}`, rat(p), `${V} → ${VP}: the digits move ${places(p)} to the left, so multiply by`),
    calc(`? × ${P} = ${VP}`, v, `${VP} ÷ ${P} =`),
    calc(`${VP} ÷ ? = ${V}`, rat(p), `${VP} → ${V}: the digits move ${places(p)} to the right, so divide by`),
    calc(`? ÷ ${P} = ${V}`, mul(v, rat(p)), `${V} × ${P} =`),
  ]);
}

/** As 2024 Paper 2 question 15: 3.207 × 100 = □ × 10. */
function balanceCalc(rng: Rng): Calc {
  const [p, q] = rng.shuffle([10, 100, 1000]);
  if (rng.chance(0.6)) {
    const v = rng.chance(0.5) ? smallDecimal(rng) : rat(intNoTrailingZero(rng, 1001, 9999), 1000);
    const vp = mul(v, rat(p));
    const [V, P, Q, VP] = [v, rat(p), rat(q), vp].map(fmt);
    const how = `${V} × ${P} = ${VP}, then ${VP} ÷ ${Q} =`;
    return rng.chance(0.5) ? calc(`${V} × ${P} = ? × ${Q}`, div(vp, rat(q)), how) : calc(`? × ${Q} = ${V} × ${P}`, div(vp, rat(q)), how);
  }
  const v = rat(intNoTrailingZero(rng, 11, 999), 10);
  const part = div(v, rat(p));
  const [V, P, Q, PART] = [v, rat(p), rat(q), part].map(fmt);
  return calc(`${V} ÷ ${P} = ? ÷ ${Q}`, mul(part, rat(q)), `${V} ÷ ${P} = ${PART}, then ${PART} × ${Q} =`);
}

/** A times-table fact in tenths or hundredths: 0.6 × □ = 4.2. */
function decimalFact(rng: Rng): Calc {
  const a = rng.int(2, 9);
  const b = rng.int(2, 9);
  const scale = rng.pick([10, 10, 100]);
  const x = rat(a, scale);
  const [X, B, P] = [x, rat(b), mul(x, rat(b))].map(fmt);
  return rng.pick([
    calc(`${X} × ? = ${P}`, rat(b), `${a} × ${b} = ${a * b}, so ${X} × ${b} = ${P}. The missing number is`),
    calc(`? × ${B} = ${P}`, x, `${P} ÷ ${B} =`),
    calc(`${P} ÷ ? = ${X}`, rat(b), `${X} × ${b} = ${P}, so the missing number is`),
    calc(`? ÷ ${B} = ${X}`, mul(x, rat(b)), `${X} × ${B} =`),
  ]);
}

/** A whole number or so many and a half. */
const wholeOrHalf = (rng: Rng, max: number): Rational => (rng.chance(0.5) ? rat(rng.int(2, max)) : rat(rng.int(1, max) * 2 + 1, 2));

/** A whole number, or a decimal in halves or (less often) tenths. */
const wholeOrDecimal = (rng: Rng, max: number): Rational => (rng.chance(0.75) ? wholeOrHalf(rng, max) : rat(intNoTrailingZero(rng, 11, max * 10), 10));

/** Two steps to undo, with brackets: (□ + 3) × 5 = 40. */
function bracketCalc(rng: Rng): Calc | undefined {
  const x = wholeOrDecimal(rng, 12);
  const a = x.d === 1 && rng.chance(0.5) ? rat(rng.int(1, 9) * 2 + 1, 2) : rat(rng.int(2, 12));
  const b = rat(rng.int(2, 9));
  const plus = rng.chance(0.5);
  const inner = plus ? add(x, a) : sub(x, a);
  if (inner.n <= 0) return undefined;
  const [A, B, IN] = [a, b, inner].map(fmt);
  const back = plus ? '−' : '+';
  const sign = plus ? '+' : '−';
  if (rng.chance(0.6)) {
    const c = fmt(mul(inner, b));
    const how = `${c} ÷ ${B} = ${IN}, then ${IN} ${back} ${A} =`;
    return rng.pick([calc(`(? ${sign} ${A}) × ${B} = ${c}`, x, how), calc(`${B} × (? ${sign} ${A}) = ${c}`, x, how), calc(`${c} ÷ (? ${sign} ${A}) = ${B}`, x, how)]);
  }
  // (□ − 4) ÷ 3 = 2.5: the number in the brackets is the answer times the divisor.
  const q = div(inner, b);
  if ((decimalPlaces(q) ?? 9) > 1) return undefined;
  return calc(`(? ${sign} ${A}) ÷ ${B} = ${fmt(q)}`, x, `${fmt(q)} × ${B} = ${IN}, then ${IN} ${back} ${A} =`);
}

/** Two steps to undo, no brackets: □ × 4 + 1.5 = 9.5 (the × or ÷ is done first). */
function orderCalc(rng: Rng): Calc | undefined {
  const b = rat(rng.int(2, 9));
  const a = wholeOrDecimal(rng, 12);
  const B = fmt(b);
  const A = fmt(a);
  if (rng.chance(0.65)) {
    const x = a.d === 1 ? wholeOrDecimal(rng, 12) : rat(rng.int(2, 12));
    const xb = mul(x, b);
    const XB = fmt(xb);
    const kind = rng.int(0, 3);
    if (kind === 0) return calc(`? × ${B} + ${A} = ${fmt(add(xb, a))}`, x, `${fmt(add(xb, a))} − ${A} = ${XB}, then ${XB} ÷ ${B} =`);
    if (kind === 1) return calc(`${A} + ? × ${B} = ${fmt(add(xb, a))}`, x, `${fmt(add(xb, a))} − ${A} = ${XB}, then ${XB} ÷ ${B} =`);
    if (kind === 2) return sub(xb, a).n > 0 ? calc(`? × ${B} − ${A} = ${fmt(sub(xb, a))}`, x, `${fmt(sub(xb, a))} + ${A} = ${XB}, then ${XB} ÷ ${B} =`) : undefined;
    const from = add(xb, a);
    return calc(`${fmt(from)} − ? × ${B} = ${A}`, x, `${fmt(from)} − ${A} = ${XB}, then ${XB} ÷ ${B} =`);
  }
  const q = wholeOrDecimal(rng, 9);
  const x = mul(q, b);
  const Q = fmt(q);
  if (rng.chance(0.5)) return calc(`? ÷ ${B} + ${A} = ${fmt(add(q, a))}`, x, `${fmt(add(q, a))} − ${A} = ${Q}, then ${Q} × ${B} =`);
  return sub(q, a).n > 0 ? calc(`? ÷ ${B} − ${A} = ${fmt(sub(q, a))}`, x, `${fmt(sub(q, a))} + ${A} = ${Q}, then ${Q} × ${B} =`) : undefined;
}

/** A calculation on each side of the equals sign: □ × 6 = 30 + 18. */
function twoSidedCalc(rng: Rng): Calc | undefined {
  const b = rat(rng.int(2, 9));
  const m = wholeOrHalf(rng, 9);
  const bm = mul(b, m);
  const [B, M, BM] = [b, m, bm].map(fmt);
  const kind = rng.int(0, 4);
  if (kind === 0) {
    // □ × b = u + v
    const u = wholeOrDecimal(rng, 20);
    const v = sub(bm, u);
    return v.n > 0 ? calc(`? × ${B} = ${fmt(u)} + ${fmt(v)}`, m, `${fmt(u)} + ${fmt(v)} = ${BM}, then ${BM} ÷ ${B} =`) : undefined;
  }
  if (kind === 1) {
    const x = wholeOrDecimal(rng, 20);
    const u = add(bm, x);
    return calc(`${fmt(u)} − ? = ${B} × ${M}`, x, `${B} × ${M} = ${BM}, then ${fmt(u)} − ${BM} =`);
  }
  if (kind === 2) {
    const u = wholeOrDecimal(rng, 20);
    const x = sub(bm, u);
    return x.n > 0 ? calc(`${fmt(u)} + ? = ${B} × ${M}`, x, `${B} × ${M} = ${BM}, then ${BM} − ${fmt(u)} =`) : undefined;
  }
  if (kind === 3) {
    const k = rat(rng.int(2, 6));
    return calc(`? ÷ ${fmt(k)} = ${B} × ${M}`, mul(bm, k), `${B} × ${M} = ${BM}, then ${BM} × ${fmt(k)} =`);
  }
  // c ÷ □ = u − v
  const x = rat(rng.int(2, 12));
  const diff = rat(rng.int(2, 9));
  const v = wholeOrDecimal(rng, 12);
  const c = mul(x, diff);
  return calc(`${fmt(c)} ÷ ? = ${fmt(add(diff, v))} − ${fmt(v)}`, x, `${fmt(add(diff, v))} − ${fmt(v)} = ${fmt(diff)}, then ${fmt(c)} ÷ ${fmt(diff)} =`);
}

function missingCalcs(rng: Rng, d: Difficulty): Calc[] {
  if (d === 1) {
    const kind = rng.pick(['tens', 'facts', 'scaled'] as const);
    const count = rng.int(2, 3);
    if (kind === 'tens') {
      // One number times and divided by 10, 100 and 1,000.
      const n = rat(intNoTrailingZero(rng, 12, 480));
      return rng.shuffle([10, 100, 1000]).slice(0, count).map((p) => rng.pick(factForms(n, rat(p))));
    }
    return Array.from({ length: count }, () => {
      if (kind === 'facts') {
        const [a, b] = rng.shuffle([3, 4, 5, 6, 7, 8, 9, 11, 12]);
        return rng.pick(factForms(rat(a), rat(b)));
      }
      // 60 × □ = 4,200: a times-table fact with tens or hundreds.
      const [a, b] = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]);
      const [sa, sb] = rng.pick([[10, 1], [1, 10], [10, 10], [100, 1], [1, 100]]);
      return rng.pick(factForms(rat(a * sa), rat(b * sb)));
    });
  }
  if (d === 2) {
    const kind = rng.pick(['chain', 'chain', 'shift', 'balance', 'facts'] as const);
    if (kind === 'chain') return rng.chance(0.5) ? chainCalcs(rng) : rng.shuffle(chainCalcs(rng));
    if (kind === 'shift') return Array.from({ length: 3 }, () => shiftCalc(rng));
    if (kind === 'balance') return Array.from({ length: 2 }, () => balanceCalc(rng));
    return Array.from({ length: 3 }, () => decimalFact(rng));
  }
  const makers = [bracketCalc, orderCalc, twoSidedCalc];
  return Array.from({ length: rng.int(2, 3) }, () => retry(() => rng.pick(makers)(rng)));
}

export const missingBoxes: ReasoningType = {
  id: 'r-missing-boxes',
  label: 'Missing numbers in calculations',
  topic: 'mul-div',
  generate(rng, d) {
    const calcs = retry(() => {
      const list = missingCalcs(rng, d);
      const ok = list.every((c) => c.value.n > 0 && (decimalPlaces(c.value) ?? 9) <= 3 && !/\d\.\d{4}/.test(c.line + c.how));
      return ok && distinct(list.map((c) => c.line)) && distinct(list.map((c) => fmt(c.value))) ? list : undefined;
    });
    const ops = new Set(calcs.flatMap((c) => c.line.match(/[×÷+−]/g) ?? []));
    const word = ops.size > 1 ? 'calculations' : ops.has('×') ? 'multiplications' : 'divisions';
    const intro = rng.chance(0.5)
      ? `Write the missing numbers ${letterList(calcs.length)} to make these ${word} correct.`
      : `Each letter stands for a missing number.\nWrite the numbers ${letterList(calcs.length)} that make these ${word} correct.`;
    return draft(
      [text(intro), text(calcs.map((c, i) => c.line.replace('?', `**${LETTERS[i]}**`)).join('\n'))],
      letterBoxes(calcs.length, d > 1),
      nums(...calcs.map((c) => c.value)),
      steps(...calcs.map((c, i) => `${LETTERS[i]}: ${c.how} **${fmt(c.value)}**`)),
    );
  },
};

// ---- True statements about numbers -------------------------------------------------------------

/** A statement, whether it is true, and why (a calculation or a counter-example). */
interface Claim {
  text: string;
  truth: boolean;
  why: string;
}

type ClaimMaker = (rng: Rng) => Claim;

const claim = (t: string, truth: boolean, why: string): Claim => ({ text: t, truth, why });

const factorsOf = (n: number): number[] => Array.from({ length: n }, (_, i) => i + 1).filter((f) => n % f === 0);
const smallestFactor = (n: number): number => factorsOf(n)[1];
const digitSum = (n: number): number => [...String(n)].reduce((s, ch) => s + Number(ch), 0);

const multipleOf: ClaimMaker = (rng) => {
  const k = rng.pick([3, 4, 6, 7, 8, 9]);
  if (rng.chance(0.5)) {
    const m = rng.int(4, 12);
    return claim(`${k * m} is a multiple of ${k}.`, true, `${k} × ${m} = ${k * m}`);
  }
  // "46 is a multiple of 6 because it ends in 6."
  const n = retry(() => {
    const v = rng.chance(0.6) ? rng.int(1, 9) * 10 + k : rng.int(3 * k, 12 * k);
    return v % k && v < 12 * k ? v : undefined;
  });
  const m = Math.floor(n / k);
  return claim(`${n} is a multiple of ${k}.`, false, `${k} × ${m} = ${k * m} and ${k} × ${m + 1} = ${k * (m + 1)}, so ${n} is not in the ${k} times table`);
};

const factorOf: ClaimMaker = (rng) => {
  const k = rng.pick([3, 4, 6, 7, 8, 9]);
  const m = rng.int(3, 9);
  const n = k * m;
  const kind = rng.int(0, 2);
  if (kind === 0) return claim(`${k} is a factor of ${n}.`, true, `${n} ÷ ${k} = ${m}`);
  // Factor and multiple mixed up.
  if (kind === 1) return claim(`${n} is a factor of ${k}.`, false, `${n} is a multiple of ${k}, not a factor: a factor of ${k} cannot be bigger than ${k}`);
  const other = n + rng.int(1, k - 1);
  return claim(`${k} is a factor of ${other}.`, false, `${other} ÷ ${k} = ${m} remainder ${other - n}`);
};

const oddOrEven: ClaimMaker = (rng) => {
  // Often a first digit that is even and a last digit that is odd, or the other way round.
  const n = retry(() => {
    const v = rng.int(101, 9998);
    return rng.chance(0.3) || (Number(String(v)[0]) + v) % 2 ? v : undefined;
  });
  const even = n % 2 === 0;
  const say = rng.chance(0.5) ? 'even' : 'odd';
  return claim(`${fmt(n)} is an ${say} number.`, (say === 'even') === even, `${fmt(n)} ends in ${n % 10}, so it is ${even ? 'even' : 'odd'}`);
};

const squareNumber: ClaimMaker = (rng) => {
  if (rng.chance(0.5)) {
    const r = rng.int(4, 12);
    return claim(`${r * r} is a square number.`, true, `${r} × ${r} = ${r * r}`);
  }
  // Doubling instead of squaring (2 × 9 = 18), or a near miss.
  const n = retry(() => {
    const r = rng.int(5, 12);
    const v = rng.pick([2 * r, r * (r + 1), r * r + rng.pick([-2, -1, 1, 2, 4])]);
    return Number.isInteger(Math.sqrt(v)) ? undefined : v;
  });
  const a = Math.floor(Math.sqrt(n));
  return claim(`${n} is a square number.`, false, `${a} × ${a} = ${a * a} and ${a + 1} × ${a + 1} = ${(a + 1) ** 2}, so ${n} is not a square number`);
};

const primeClaim = (yes: number[], no: number[]): ClaimMaker => (rng) => {
  if (rng.chance(0.5)) {
    const n = rng.pick(yes);
    const why = n === 2 ? 'its only factors are 1 and 2 (it is the only even prime number)' : n > 50 ? `${n} cannot be divided exactly by 2, 3, 5 or 7` : `its only factors are 1 and ${n}`;
    return claim(`${n} is a prime number.`, true, why);
  }
  const n = rng.pick(no);
  const a = n > 1 ? smallestFactor(n) : 1;
  const why = n === 1 ? '1 has only one factor, and a prime number has exactly two' : `${a} × ${n / a} = ${n}, so ${n} has more than two factors`;
  return claim(`${n} is a prime number.`, false, why);
};

const smallPrime = primeClaim([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47], [1, 9, 15, 21, 27, 33, 35, 39, 45, 49]);
const largePrime = primeClaim([53, 59, 61, 67, 71, 73, 79, 83, 89, 97], [51, 57, 63, 69, 77, 87, 91, 93, 99]);

const ENDINGS: Record<number, string> = { 2: '0, 2, 4, 6 or 8', 5: '0 or 5', 10: '0' };

const dividesExactly: ClaimMaker = (rng) => {
  const k = rng.pick([2, 5, 5, 10]);
  // Often a number with a 5 in it that does not end in 5, or one ending in 5 for "divided by 10".
  const n = retry(() => {
    const v = rng.int(101, 999);
    if (rng.chance(0.4)) return v;
    if (k === 5) return String(v).includes('5') || v % 5 === 0 ? v : undefined;
    return v % 5 === 0 || v % 2 === 0 ? v : undefined;
  });
  return claim(`${n} can be divided exactly by ${k}.`, n % k === 0, `${n} ends in ${n % 10}, and multiples of ${k} end in ${ENDINGS[k]}`);
};

/** [a, b] with a a multiple of b: every multiple of a is a multiple of b. */
const NESTED = [[10, 5], [20, 10], [6, 3], [6, 2], [8, 4], [8, 2], [9, 3], [12, 6], [12, 4], [12, 3], [15, 5], [15, 3], [100, 10], [100, 50], [50, 25], [4, 2], [20, 5], [30, 10], [14, 7], [18, 9]];
const NOT_NESTED = [[9, 6], [6, 4], [4, 6], [10, 4], [6, 9], [8, 6], [10, 8], [15, 10], [12, 8]];
const NESTED_HARD = [[24, 8], [18, 6], [30, 15], [16, 8], [36, 12], [21, 7], [45, 9], [60, 12], [24, 6], [40, 8]];
const NOT_NESTED_HARD = [[12, 8], [15, 6], [18, 12], [20, 8], [16, 12], [25, 10], [30, 12]];

const allMultiples = (nested: number[][], others: number[][]): ClaimMaker => (rng) => {
  if (rng.chance(0.45)) {
    const [a, b] = rng.pick(nested);
    return claim(`All multiples of ${a} are multiples of ${b}.`, true, `${a} = ${b} × ${a / b}, so every multiple of ${a} is also a multiple of ${b}`);
  }
  // The other way round ("all multiples of 5 are multiples of 10"), or two numbers that only share some multiples.
  const [a, b] = rng.chance(0.6) ? [...rng.pick(nested)].reverse() : rng.pick(others);
  const example = [3, 5, 1].map((m) => m * a).find((v) => v % b)!;
  return claim(`All multiples of ${a} are multiples of ${b}.`, false, `${example} is a multiple of ${a} but not of ${b}`);
};

const allFactors: ClaimMaker = (rng) => {
  const [a, b] = rng.pick([[6, 12], [4, 8], [5, 10], [8, 24], [10, 20], [9, 18], [6, 18], [12, 24], [10, 30], [4, 12], [15, 30], [6, 30], [8, 12], [9, 12], [10, 15], [6, 9]]);
  const [x, y] = rng.chance(0.5) ? [a, b] : [b, a];
  const odd = factorsOf(x).find((f) => y % f);
  if (odd === undefined) return claim(`All factors of ${x} are factors of ${y}.`, true, `${y} = ${x} × ${y / x}, so every number that divides into ${x} also divides into ${y}`);
  return claim(`All factors of ${x} are factors of ${y}.`, false, `${odd} is a factor of ${x} but not of ${y}`);
};

const parityRule: ClaimMaker = (rng) => {
  const o = rng.int(1, 6) * 2 + 1;
  const p = o + rng.int(1, 6) * 2;
  const e = rng.int(2, 8) * 2;
  const rules: [string, boolean, string][] = [
    ['The sum of two odd numbers is always even.', true, `for example ${o} + ${o + 2} = ${2 * o + 2}: the two odd ones make a pair`],
    ['The sum of two odd numbers is always odd.', false, `${o} + ${o + 2} = ${2 * o + 2}, which is even`],
    ['The sum of an odd number and an even number is always odd.', true, `for example ${o} + ${e} = ${o + e}: there is always one left over`],
    ['The sum of an odd number and an even number is always even.', false, `${o} + ${e} = ${o + e}, which is odd`],
    ['The sum of two even numbers is always odd.', false, `${e} + ${e + 2} = ${2 * e + 2}, which is even`],
    ['The product of two odd numbers is always odd.', true, `for example ${o} × ${o + 2} = ${o * (o + 2)}: neither number has 2 as a factor`],
    ['The product of two odd numbers is always even.', false, `${o} × ${o + 2} = ${o * (o + 2)}, which is odd`],
    ['The product of an odd number and an even number is always even.', true, `for example ${o} × ${e} = ${o * e}: the even number makes it a multiple of 2`],
    ['The product of an odd number and an even number is always odd.', false, `${o} × ${e} = ${o * e}, which is even`],
    ['The difference between two odd numbers is always odd.', false, `${p} − ${o} = ${p - o}, which is even`],
    ['The difference between two odd numbers is always even.', true, `for example ${p} − ${o} = ${p - o}`],
    ['Double any whole number is always even.', true, `doubling makes a multiple of 2, for example 2 × ${o} = ${2 * o}`],
    ['Half of an even number is always even.', false, `half of ${2 * o} is ${o}, which is odd`],
    ['Half of an even number is always odd.', false, `half of ${2 * e} is ${e}, which is even`],
  ];
  return claim(...rng.pick(rules));
};

const endsIn: ClaimMaker = (rng) => {
  const [d, k, why] = rng.pick<[number, number, string]>([
    [5, 5, '5, 15, 25, 35, … are all in the 5 times table'],
    [0, 10, '10, 20, 30, 40, … are all in the 10 times table'],
    [0, 5, 'a number ending in 0 is a multiple of 10, and 10 = 2 × 5'],
    [0, 2, 'a number ending in 0 is even, so it is a multiple of 2'],
    [4, 2, 'a number ending in 4 is even, so it is a multiple of 2'],
    [6, 2, 'a number ending in 6 is even, so it is a multiple of 2'],
    [3, 3, ''], [4, 4, ''], [6, 6, ''], [9, 9, ''], [8, 8, ''], [7, 7, ''], [5, 10, ''], [6, 3, ''], [2, 4, ''], [8, 4, ''], [9, 3, ''],
  ]);
  const text = `Every whole number that ends in ${d} is a multiple of ${k}.`;
  if (why) return claim(text, true, why);
  const example = [10 + d, 20 + d, 30 + d].find((v) => v % k)!;
  return claim(text, false, `${example} ends in ${d} but is not a multiple of ${k}`);
};

const multiplesParity: ClaimMaker = (rng) => {
  const k = rng.pick([3, 4, 5, 6, 7, 8, 9, 12]);
  const say = k % 2 || rng.chance(0.7) ? rng.pick(['even', 'odd']) : 'even';
  const text = `Every multiple of ${k} is an ${say} number.`;
  if (k % 2 === 0) return say === 'even' ? claim(text, true, `${k} is even, so ${k} times any whole number is even`) : claim(text, false, `${k} × 3 = ${k * 3}, which is even`);
  return say === 'even' ? claim(text, false, `${k} × 3 = ${k * 3}, which is odd`) : claim(text, false, `${k} × 2 = ${k * 2}, which is even`);
};

const fixedClaims = (list: [string, boolean, string][]): ClaimMaker => (rng) => claim(...rng.pick(list));

const generalFacts = fixedClaims([
  ['All prime numbers are odd.', false, '2 is a prime number and it is even'],
  ['All odd numbers are prime numbers.', false, '9 is odd, but 9 = 3 × 3, so it is not prime'],
  ['All square numbers are even.', false, '9 is a square number (3 × 3) and it is odd'],
  ['A prime number has exactly two factors.', true, 'a prime number can only be divided exactly by 1 and by itself'],
  ['The number 1 is a prime number.', false, '1 has only one factor, and a prime number has exactly two'],
  ['Every whole number has 1 as a factor.', true, 'any whole number divided by 1 gives a whole number'],
  ['2 is the only even prime number.', true, 'every other even number can be divided by 2, so it has more than two factors'],
  ['Every even number is a multiple of 4.', false, '6 is even but it is not a multiple of 4'],
]);

const harderFacts = fixedClaims([
  ['The sum of two prime numbers is always even.', false, '2 + 3 = 5, which is odd'],
  ['The product of two prime numbers is never a prime number.', true, 'both primes are factors of the product, so it has more than two factors'],
  ['Every square number has an odd number of factors.', true, 'factors come in pairs, but the square root pairs with itself: 9 has 1, 3 and 9'],
  ['Every whole number has an even number of factors.', false, '9 has three factors: 1, 3 and 9'],
  ['The larger a number is, the more factors it has.', false, '17 has two factors but 12 has six'],
  ['A cube number can also be a square number.', true, '64 = 8 × 8 and 64 = 4 × 4 × 4'],
  ['Every prime number greater than 2 is odd.', true, 'an even number greater than 2 has 2 as a factor, so it is not prime'],
]);

const COMMON_PAIRS = [[4, 6], [6, 8], [3, 4], [6, 9], [4, 10], [8, 12], [5, 6], [3, 8], [9, 12], [6, 10], [10, 15], [6, 15], [4, 5], [3, 5], [2, 7]];

const commonMultiple: ClaimMaker = (rng) => {
  const [a, b] = rng.pick(COMMON_PAIRS);
  if (rng.chance(0.5)) {
    const n = lcm(a, b) * rng.int(1, 3);
    return claim(`${n} is a common multiple of ${a} and ${b}.`, true, `${a} × ${n / a} = ${n} and ${b} × ${n / b} = ${n}`);
  }
  const [x, y] = rng.chance(0.5) ? [a, b] : [b, a];
  const n = retry(() => {
    const v = x * rng.int(2, 12);
    return v % y ? v : undefined;
  });
  return claim(`${n} is a common multiple of ${a} and ${b}.`, false, `${n} is a multiple of ${x} but not of ${y}`);
};

const commonFactor: ClaimMaker = (rng) =>
  retry(() => {
    const g = rng.pick([4, 6, 8, 9, 12]);
    const [p, q] = rng.shuffle([2, 3, 4, 5, 7]);
    if (gcd(p, q) !== 1) return undefined;
    const [m, n] = [g * p, g * q];
    if (rng.chance(0.5)) {
      const k = rng.pick(factorsOf(g).slice(1));
      return claim(`${k} is a common factor of ${m} and ${n}.`, true, `${m} ÷ ${k} = ${m / k} and ${n} ÷ ${k} = ${n / k}`);
    }
    const [x, y] = rng.chance(0.5) ? [m, n] : [n, m];
    const only = factorsOf(x).filter((f) => f > 1 && f <= 12 && f < x && y % f);
    if (!only.length) return undefined;
    const k = rng.pick(only);
    return claim(`${k} is a common factor of ${m} and ${n}.`, false, `${k} is a factor of ${x} but not of ${y}`);
  });

const lowestCommonMultiple: ClaimMaker = (rng) => {
  const [a, b] = rng.pick(COMMON_PAIRS);
  const l = lcm(a, b);
  const text = (v: number) => `The lowest common multiple of ${a} and ${b} is ${v}.`;
  const kind = rng.int(0, 2);
  if (kind === 1 && l !== a * b) return claim(text(a * b), false, `${a * b} is a common multiple, but ${l} is a smaller one`);
  if (kind === 2 && gcd(a, b) > 1) return claim(text(gcd(a, b)), false, `${gcd(a, b)} is a common factor; the lowest common multiple is ${l}`);
  return claim(text(l), true, `${l} is the first number in both the ${a} and the ${b} times tables`);
};

const divisibility: ClaimMaker = (rng) => {
  const k = rng.pick([3, 4, 6, 9, 25]);
  const want = rng.chance(0.5);
  const n = retry(() => {
    const v = want ? k * rng.int(40, Math.floor(9998 / k)) : rng.int(201, 9998);
    if ((v % k === 0) !== want) return undefined;
    // False ones often end in the digit ("3,146 is a multiple of 6") or come close.
    return want || rng.chance(0.3) || v % 10 === k % 10 || (k === 4 && v % 2 === 0) || (k === 25 && v % 5 === 0) ? v : undefined;
  });
  const N = fmt(n);
  const sum = digitSum(n);
  const not = want ? '' : 'not ';
  let why: string;
  if (k === 3 || k === 9) why = `its digits add up to ${sum}, which is ${not}a multiple of ${k}`;
  else if (k === 4) why = `its last two digits make ${n % 100}, which is ${not}a multiple of 4`;
  else if (k === 25) why = `it ends in ${String(n).slice(-2)}, and multiples of 25 end in 00, 25, 50 or 75`;
  else if (n % 2) why = 'it is odd, so it is not a multiple of 2 or of 6';
  else why = `it is even and its digits add up to ${sum}, which is ${sum % 3 ? 'not ' : ''}a multiple of 3`;
  return claim(`${N} is a multiple of ${k}.`, want, why);
};

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

const factorCount: ClaimMaker = (rng) => {
  const n = rng.pick([6, 8, 9, 10, 12, 13, 15, 16, 17, 18, 20, 23, 24, 25, 28, 30, 32, 36, 49]);
  const fs = factorsOf(n);
  const want = rng.chance(0.5);
  // A prime "has one factor"; a square "has an even number of factors".
  const said = want ? fs.length : fs.length === 2 ? 1 : fs.length + rng.pick([-1, 1]);
  return claim(`${n} has exactly ${said} ${said === 1 ? 'factor' : 'factors'}.`, want, `the factors of ${n} are ${fs.slice(0, -1).join(', ')} and ${n}: ${NUMBER_WORDS[fs.length]} of them`);
};

const powers: ClaimMaker = (rng) => {
  const cube = rng.chance(0.4);
  const n = cube ? rng.pick([2, 3, 4, 5, 10]) : rng.int(3, 12);
  const [mark, value, times]: [string, number, string] = cube ? ['³', n ** 3, `${n} × ${n} × ${n}`] : ['²', n * n, `${n} × ${n}`];
  if (rng.chance(0.5)) return claim(`${n}${mark} = ${fmt(value)}.`, true, `${n}${mark} means ${times}, which is ${fmt(value)}`);
  const wrong = n * (cube ? 3 : 2);
  return claim(`${n}${mark} = ${wrong}.`, false, `${n}${mark} means ${times} = ${fmt(value)}, not ${n} × ${cube ? 3 : 2}`);
};

const bothMultiples: ClaimMaker = (rng) => {
  const yes = rng.chance(0.4);
  const [a, b] = rng.pick(yes ? [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [2, 7], [2, 9]] : [[2, 4], [4, 6], [3, 6], [6, 9], [2, 6], [4, 8], [6, 8], [2, 10]]);
  const text = `Any number that is a multiple of both ${a} and ${b} is also a multiple of ${a * b}.`;
  if (yes) return claim(text, true, `${a} and ${b} share no factor except 1, so their common multiples are the multiples of ${a} × ${b}`);
  return claim(text, false, `${lcm(a, b)} is a multiple of ${a} and of ${b}, but not of ${a * b}`);
};

const CLAIMS: Record<Difficulty, ClaimMaker[]> = {
  1: [multipleOf, factorOf, oddOrEven, squareNumber, smallPrime, dividesExactly],
  2: [allMultiples(NESTED, NOT_NESTED), allFactors, parityRule, endsIn, multiplesParity, generalFacts],
  3: [commonMultiple, commonFactor, lowestCommonMultiple, divisibility, factorCount, powers, largePrime, bothMultiples, harderFacts, allMultiples(NESTED_HARD, NOT_NESTED_HARD)],
};

const STATEMENT_INTROS = [
  'Tick **true** or **false** for each statement.',
  'Here are some statements about numbers.\nTick **true** or **false** for each one.',
  'Decide whether each statement is **true** or **false**.',
];

export const statements: ReasoningType = {
  id: 'r-statements',
  label: 'True statements about numbers',
  topic: 'mul-div',
  generate(rng, d) {
    const count = rng.int(3, 4);
    // As 2026 Paper 2 question 9: sometimes every statement is about multiples.
    const multiples = d === 2 && rng.chance(0.25);
    const list = retry(() => {
      // Otherwise each statement is of a different kind, so no two say nearly the same thing.
      const makers = multiples ? Array.from({ length: count }, () => CLAIMS[2][0]) : rng.shuffle(CLAIMS[d]).slice(0, count);
      const made = makers.map((make) => make(rng));
      return distinct(made.map((c) => c.text)) && made.some((c) => c.truth) && made.some((c) => !c.truth) ? made : undefined;
    });
    return draft(
      [text(multiples ? 'Here are some statements about multiples.\nTick **true** or **false** for each one.' : rng.pick(STATEMENT_INTROS))],
      { kind: 'tf', statements: list.map((c) => c.text) },
      list.map((c) => (c.truth ? '1' : '0')).join(','),
      steps(...list.map((c) => `${c.truth ? '**True**' : '**False**'}: ${c.why}.`)),
    );
  },
};

// ---- Completing a table ------------------------------------------------------------------------

/** A gap in a table: its value and how to find it, up to the last equals sign. */
interface Gap {
  gap: Rational;
  how: string;
}

type Cell = number | Rational | string | Gap;

const gap = (value: number | Rational, how: string): Gap => ({ gap: typeof value === 'number' ? rat(value) : value, how });
const isGap = (c: Cell): c is Gap => typeof c === 'object' && 'gap' in c;

/** The table with lettered gaps (reading order), a box for each letter and a line of working for each. */
function tableQuestion(rng: Rng, intro: string, head: string[], rows: Cell[][], decimal = false): ReasoningDraft {
  const values: Rational[] = [];
  const lines: string[] = [];
  const printed = rows.map((row) =>
    row.map((cell) => {
      if (!isGap(cell)) return typeof cell === 'string' ? cell : fmt(cell);
      const letter = LETTERS[values.length];
      values.push(cell.gap);
      lines.push(`${letter}: ${cell.how} **${fmt(cell.gap)}**`);
      return letter;
    }),
  );
  const done = rng.pick(['The first row has been done for you.', 'One row has been done for you.']);
  return draft(
    [text(`${intro}\nComplete the table. ${done}`), { b: 'table', head, rows: printed }, text(`Write the missing numbers ${letterList(values.length)}.`)],
    letterBoxes(values.length, decimal),
    nums(...values),
    steps(...lines),
  );
}

type Sym = '×' | '÷' | '+' | '−';

interface Step {
  sym: Sym;
  n: Rational;
}

const INVERSE: Record<Sym, Sym> = { '×': '÷', '÷': '×', '+': '−', '−': '+' };
const DOES: Record<Sym, string> = { '×': 'multiplies by', '÷': 'divides by', '+': 'adds', '−': 'subtracts' };

const applyStep = (x: Rational, s: Step): Rational => (s.sym === '×' ? mul(x, s.n) : s.sym === '÷' ? div(x, s.n) : s.sym === '+' ? add(x, s.n) : sub(x, s.n));
const through = (x: Rational, chain: Step[]): Rational => chain.reduce(applyStep, x);
const backwards = (chain: Step[]): Step[] => [...chain].reverse().map((s) => ({ sym: INVERSE[s.sym], n: s.n }));

/** "6 × 3 = 18, then 18 + 4 =": each step of a chain, up to the last equals sign. */
function working(x: Rational, chain: Step[]): string {
  let v = x;
  return chain
    .map((s, i) => {
      const before = v;
      v = applyStep(v, s);
      return `${fmt(before)} ${s.sym} ${fmt(s.n)} =${i < chain.length - 1 ? ` ${fmt(v)}` : ''}`;
    })
    .join(', then ');
}

const step = (sym: Sym, n: number | Rational): Step => ({ sym, n: typeof n === 'number' ? rat(n) : n });

/**
 * Rows for a rule from input to output: one done, one output to find and one input to find
 * (or, when working backwards would mean dividing by a decimal, two outputs to find).
 */
function ruleRows(chain: Step[], inputs: Rational[]): Cell[][] | undefined {
  const outputs = inputs.map((x) => through(x, chain));
  const all = [...inputs, ...outputs];
  if (all.some((v) => v.n <= 0 || (decimalPlaces(v) ?? 9) > 2) || !distinct(inputs.map(fmt)) || !distinct(outputs.map(fmt))) return undefined;
  const [x0, x1, x2] = inputs;
  const [y0, y1, y2] = outputs;
  const forwardOnly = chain.some((s) => s.sym === '×' && s.n.d !== 1);
  return [
    [x0, y0],
    [x1, gap(y1, working(x1, chain))],
    forwardOnly ? [x2, gap(y2, working(x2, chain))] : [gap(x2, working(y2, backwards(chain))), y2],
  ];
}

const machineText = (chain: Step[]): string =>
  `**${chain.map((s) => `${DOES[s.sym]} ${fmt(s.n)}`).join('** and then **')}**.\n**input → ${chain.map((s) => `${s.sym} ${fmt(s.n)}`).join(' → ')} → output**`;

/** One thing made of so many others: 7 days in a week. */
const PER: { fact: (k: number) => string; head: [string, string]; ks: number[] }[] = [
  { fact: (k) => `There are **${k}** days in every week.`, head: ['Number of weeks', 'Number of days'], ks: [7] },
  { fact: (k) => `Each box holds **${k}** eggs.`, head: ['Number of boxes', 'Number of eggs'], ks: [6, 12] },
  { fact: (k) => `Each pack has **${k}** pencils in it.`, head: ['Number of packs', 'Number of pencils'], ks: [8, 12, 15, 20, 24] },
  { fact: (k) => `Every spider has **${k}** legs.`, head: ['Number of spiders', 'Number of legs'], ks: [8] },
  { fact: (k) => `Each minibus has **${k}** seats.`, head: ['Number of minibuses', 'Number of seats'], ks: [14, 15, 16, 18] },
  { fact: (k) => `There are **${k}** minutes in every hour.`, head: ['Number of hours', 'Number of minutes'], ks: [60] },
  { fact: (k) => `Each table seats **${k}** children.`, head: ['Number of tables', 'Number of children'], ks: [4, 6, 8] },
  { fact: (k) => `Each team has **${k}** players.`, head: ['Number of teams', 'Number of players'], ks: [5, 7, 11] },
  { fact: (k) => `Each ticket costs **£${k}**.`, head: ['Number of tickets', 'Total cost (£)'], ks: [3, 4, 6, 7, 9] },
  { fact: (k) => `Each tray holds **${k}** plants.`, head: ['Number of trays', 'Number of plants'], ks: [9, 12, 16, 25] },
  { fact: (k) => `A machine makes **${k}** badges every minute.`, head: ['Number of minutes', 'Number of badges'], ks: [25, 30, 40, 50] },
  { fact: (k) => `There are **${k}** millimetres in every centimetre.`, head: ['Centimetres', 'Millimetres'], ks: [10] },
];

function perTable(rng: Rng): ReasoningDraft {
  const c = rng.pick(PER);
  const k = rng.pick(c.ks);
  const [n, m, extra] = rng.shuffle([4, 5, 6, 7, 8, 9, 11, 12, 15, 20]);
  const done = rng.int(2, 3);
  const rows: Cell[][] = [
    [done, done * k],
    [n, gap(n * k, `${n} × ${k} =`)],
    [gap(m, `${fmt(m * k)} ÷ ${k} =`), m * k],
  ];
  if (rng.chance(0.4)) rows.splice(2, 0, [extra, gap(extra * k, `${extra} × ${k} =`)]);
  return tableQuestion(rng, c.fact(k), c.head, rows);
}

function oneStepMachine(rng: Rng): ReasoningDraft {
  return retry(() => {
    const sym = rng.pick<Sym>(['×', '×', '÷', '+', '−']);
    const n = sym === '×' || sym === '÷' ? rng.int(3, 9) : rng.int(12, 75);
    const chain = [step(sym, n)];
    const inputs = Array.from({ length: 3 }, () => rat(sym === '÷' ? n * rng.int(2, 12) : sym === '−' ? n + rng.int(3, 60) : sym === '+' ? rng.int(8, 90) : rng.int(2, 12)));
    const rows = ruleRows(chain, inputs);
    return rows && tableQuestion(rng, `This function machine ${machineText(chain)}`, ['Input', 'Output'], rows);
  });
}

function twoStepMachine(rng: Rng, decimals: boolean): ReasoningDraft {
  return retry(() => {
    let chain: Step[];
    let inputs: Rational[];
    const three = <T>(make: () => T): T[] => Array.from({ length: 3 }, make);
    if (decimals) {
      const half = () => rat(rng.int(0, 4) * 2 + 1, 2);
      const kind = rng.int(0, 3);
      if (kind === 0) chain = [step('×', rng.pick([rat(3, 2), rat(5, 2), rat(1, 2), rat(7, 2)])), step(rng.pick<Sym>(['+', '−']), rng.int(1, 6))];
      else if (kind === 1) chain = [step('÷', rng.pick([2, 4, 5, 10])), step('+', half())];
      else if (kind === 2) chain = [step('+', half()), step('×', rng.int(2, 6))];
      else chain = [step('×', rng.int(2, 6)), step(rng.pick<Sym>(['+', '−']), half())];
      inputs = three(() => (kind === 3 && rng.chance(0.5) ? rat(rng.int(1, 9) * 2 + 1, 2) : rat(rng.int(1, 12) * (kind === 1 ? 1 : 2))));
    } else {
      const a = rng.int(2, 9);
      const b = rng.int(1, 12);
      const kind = rng.int(0, 4);
      chain = [
        [step('×', a), step('+', b)],
        [step('×', a), step('−', b)],
        [step('+', b), step('×', a)],
        [step('−', b), step('×', a)],
        [step('÷', a), step('+', b)],
      ][kind];
      inputs = three(() => rat(kind === 4 ? a * rng.int(2, 12) : kind === 3 ? b + rng.int(1, 10) : rng.int(2, 12)));
    }
    const rows = ruleRows(chain, inputs);
    return rows && tableQuestion(rng, `A function machine ${machineText(chain)}`, ['Input', 'Output'], rows, decimals);
  });
}

/** Rules in words, as 2024 Paper 3 question 22: black = (white × 3) + 4. */
const WORD_RULES: { intro: (name: string) => string; rule: string; head: [string, string]; as: number[]; bs: number[]; max: number }[] = [
  { intro: (name) => `${name} makes necklaces and uses this rule to work out how many black beads to use.`, rule: 'black beads = white beads', head: ['White beads', 'Black beads'], as: [2, 3, 4], bs: [1, 2, 3, 4, 5, 6], max: 12 },
  { intro: () => 'A taxi firm uses this rule to work out the cost of a journey.', rule: 'cost in pounds = miles', head: ['Miles', 'Cost (£)'], as: [2, 3], bs: [2, 3, 4, 5], max: 15 },
  { intro: () => 'A cookery book gives this rule for the time to roast a chicken.', rule: 'minutes = kilograms', head: ['Mass (kg)', 'Time (minutes)'], as: [40, 45, 50], bs: [20, 25, 30], max: 5 },
  { intro: () => 'A shop uses this rule to work out the cost of hiring a bike.', rule: 'cost in pounds = hours', head: ['Hours', 'Cost (£)'], as: [3, 4, 5, 6], bs: [5, 8, 10, 12], max: 9 },
  { intro: (name) => `${name} makes a row of squares with matchsticks and finds this rule.`, rule: 'matchsticks = squares', head: ['Squares', 'Matchsticks'], as: [3], bs: [1], max: 20 },
  { intro: (name) => `${name} makes a row of triangles with matchsticks and finds this rule.`, rule: 'matchsticks = triangles', head: ['Triangles', 'Matchsticks'], as: [2], bs: [1], max: 20 },
  { intro: () => 'A plumber uses this rule to work out what to charge for a job.', rule: 'charge in pounds = hours', head: ['Hours', 'Charge (£)'], as: [20, 25, 30], bs: [15, 20, 40], max: 8 },
  { intro: () => 'A school uses this rule to work out how many pencils to order.', rule: 'pencils = children', head: ['Children', 'Pencils'], as: [2, 3, 4], bs: [10, 20, 25], max: 60 },
];

function wordRule(rng: Rng): ReasoningDraft {
  return retry(() => {
    const c = rng.pick(WORD_RULES);
    const [a, b] = [rng.pick(c.as), rng.pick(c.bs)];
    const chain = [step('×', a), step('+', b)];
    const rows = ruleRows(chain, Array.from({ length: 3 }, () => rat(rng.int(2, c.max))));
    return rows && tableQuestion(rng, `${c.intro(rng.pick(NAMES))}\n**${c.rule} × ${a} + ${b}**`, c.head, rows);
  });
}

/** Two kinds of thing making a total, as 2026 Paper 2 question 20 (5p and 2p coins making 41p). */
const SPLITS: { intro: (u: string, v: string, total: string, name: string) => string; head: (u: string, v: string) => [string, string]; pairs: number[][]; show: (v: number) => string }[] = [
  {
    intro: (u, v, total, name) => `${name} has some **${u}** coins and some **${v}** coins. The coins make a total of **${total}**.\nThe table shows how many of each coin ${name} could have.`,
    head: (u, v) => [`${u} coins`, `${v} coins`],
    pairs: [[5, 2], [10, 2], [20, 5], [50, 20], [10, 5], [20, 10], [50, 10]],
    show: money,
  },
  {
    intro: (u, v, total, name) => `In a quiz, a hard question scores **${u}** points and an easy question scores **${v}** points. ${name} scores **${total}** points altogether.\nThe table shows how many questions of each kind ${name} could have got right.`,
    head: () => ['Hard questions', 'Easy questions'],
    pairs: [[5, 2], [5, 3], [3, 2], [4, 3]],
    show: String,
  },
  {
    intro: (u, v, total) => `Large boxes hold **${u}** cakes and small boxes hold **${v}** cakes. A baker fills boxes with exactly **${total}** cakes.\nThe table shows how many boxes of each size the baker could use.`,
    head: () => ['Large boxes', 'Small boxes'],
    pairs: [[6, 4], [8, 6], [5, 3], [10, 4], [12, 5]],
    show: String,
  },
  {
    intro: (u, v, total) => `An adult ticket costs **${u}** and a child ticket costs **${v}**. A group spends exactly **${total}** on tickets.\nThe table shows how many tickets of each kind the group could have bought.`,
    head: () => ['Adult tickets', 'Child tickets'],
    pairs: [[5, 3], [7, 4], [8, 5], [9, 4], [6, 5]],
    show: (v) => `£${v}`,
  },
  {
    intro: (u, v, total) => `Big tables seat **${u}** children and small tables seat **${v}** children. Exactly **${total}** children sit down and no seat is empty.\nThe table shows how many tables of each size there could be.`,
    head: () => ['Big tables', 'Small tables'],
    pairs: [[6, 4], [8, 6], [5, 4], [7, 4], [10, 6]],
    show: String,
  },
];

function splitTable(rng: Rng): ReasoningDraft {
  return retry(() => {
    const c = rng.pick(SPLITS);
    const [u, v] = rng.pick(c.pairs);
    const total = u * rng.int(1, 7) + v * rng.int(1, 12);
    const ways = Array.from({ length: Math.floor(total / u) }, (_, i) => i + 1).filter((x) => (total - u * x) % v === 0 && total > u * x);
    if (ways.length < 3) return undefined;
    const [x0, x1, x2] = rng.shuffle(ways);
    const y = (x: number) => (total - u * x) / v;
    const [U, V, T] = [u, v, total].map(c.show);
    const rest1 = c.show(total - x1 * u);
    const rest2 = c.show(total - y(x2) * v);
    return tableQuestion(rng, c.intro(U, V, T, rng.pick(NAMES)), c.head(U, V), [
      [x0, y(x0)],
      [x1, gap(y(x1), `${T} − ${x1} × ${U} = ${rest1}, and ${rest1} ÷ ${V} =`)],
      [gap(x2, `${T} − ${y(x2)} × ${V} = ${rest2}, and ${rest2} ÷ ${U} =`), y(x2)],
    ]);
  });
}

const RATIO_THINGS: { where: string; x: string; y: string }[] = [
  { where: 'On a necklace', x: 'red beads', y: 'blue beads' },
  { where: 'On a school trip', x: 'adults', y: 'children' },
  { where: 'In an orchard', x: 'pear trees', y: 'apple trees' },
  { where: 'In a flower bed', x: 'tulips', y: 'daffodils' },
  { where: 'In a box of counters', x: 'green counters', y: 'yellow counters' },
  { where: 'At a rescue centre', x: 'cats', y: 'dogs' },
  { where: 'In a fruit salad', x: 'strawberries', y: 'grapes' },
];

const capital = (s: string): string => s[0].toUpperCase() + s.slice(1);

function ratioTable(rng: Rng): ReasoningDraft {
  const c = rng.pick(RATIO_THINGS);
  const [a, b] = rng.pick([[2, 3], [2, 5], [3, 4], [3, 5], [2, 7], [4, 5], [3, 2], [5, 2], [4, 3], [5, 3], [3, 7], [2, 9], [3, 8]]);
  const [m, n] = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]);
  return tableQuestion(rng, `${c.where}, for every **${a}** ${c.x} there are **${b}** ${c.y}.`, [capital(c.x), capital(c.y)], [
    [a, b],
    [a * m, gap(b * m, `${a * m} ÷ ${a} = ${m}, then ${m} × ${b} =`)],
    [gap(a * n, `${b * n} ÷ ${b} = ${n}, then ${n} × ${a} =`), b * n],
  ]);
}

/** A total, a number of groups and the size of each group, as 2024 Paper 2 question 11. */
const SHARES: { intro: string; head: [string, string, string] }[] = [
  { intro: 'This table shows the children and adults on three school trips. On each trip, every adult looks after the same number of children.', head: ['Number of children', 'Number of adults', 'Children for each adult'] },
  { intro: 'This table shows sweets shared equally into bags.', head: ['Sweets', 'Bags', 'Sweets in each bag'] },
  { intro: 'This table shows how many pages three children read. Each child reads the same number of pages every day.', head: ['Pages read', 'Days', 'Pages each day'] },
  { intro: 'This table shows the cost of tickets for three shows.', head: ['Total cost (£)', 'Tickets', 'Cost of one ticket (£)'] },
  { intro: 'This table shows pencils packed into boxes.', head: ['Pencils', 'Boxes', 'Pencils in each box'] },
  { intro: 'This table shows chairs set out in equal rows in three halls.', head: ['Chairs', 'Rows', 'Chairs in each row'] },
  { intro: 'This table shows three teams sharing prize money equally between their players.', head: ['Prize money (£)', 'Players', 'Money for each player (£)'] },
];

function shareTable(rng: Rng): ReasoningDraft {
  const c = rng.pick(SHARES);
  const groups = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
  const each = rng.shuffle([3, 4, 5, 6, 7, 8, 9, 11, 12]).slice(0, 3);
  const row = (i: number, hide: number): Cell[] => {
    const [g, e] = [groups[i], each[i]];
    const t = g * e;
    return [hide === 0 ? gap(t, `${g} × ${e} =`) : t, hide === 1 ? gap(g, `${t} ÷ ${e} =`) : g, hide === 2 ? gap(e, `${t} ÷ ${g} =`) : e];
  };
  const [h1, h2] = rng.shuffle([0, 1, 2]);
  return tableQuestion(rng, c.intro, c.head, [row(0, -1), row(1, h1), row(2, h2)]);
}

function ruleTable(rng: Rng): ReasoningDraft {
  return retry(() => {
    const a = rng.int(2, 6);
    const kind = rng.int(0, 3);
    const xs = [rat(rng.int(2, 9)), rng.chance(0.5) ? rat(rng.int(1, 6) * 2 + 1, 2) : rat(rng.int(10, 20)), rat(rng.int(2, 15))];
    if (kind <= 1) {
      // y = 3x + 2, y = 3x − 2
      const b = rng.int(1, 9);
      const chain = [step('×', a), step(kind ? '−' : '+', b)];
      const rows = ruleRows(chain, xs);
      return rows && tableQuestion(rng, `Here is a rule: **y = ${a}x ${kind ? '−' : '+'} ${b}**`, ['x', 'y'], rows, true);
    }
    if (kind === 2) {
      // y = 30 − 4x
      const c = rat(rng.int(4, 12) * 5);
      const ys = xs.map((x) => sub(c, mul(rat(a), x)));
      if (ys.some((y) => y.n <= 0) || !distinct(xs.map(fmt))) return undefined;
      const [C, ax1, ax2] = [c, mul(rat(a), xs[1]), mul(rat(a), xs[2])].map(fmt);
      return tableQuestion(rng, `Here is a rule: **y = ${C} − ${a}x**`, ['x', 'y'], [
        [xs[0], ys[0]],
        [xs[1], gap(ys[1], `${a} × ${fmt(xs[1])} = ${ax1}, then ${C} − ${ax1} =`)],
        [gap(xs[2], `${C} − ${fmt(ys[2])} = ${ax2}, then ${ax2} ÷ ${a} =`), ys[2]],
      ], true);
    }
    // As 2024 Paper 2 question 25 (3 × b − a = 2), with m and n so the letters are not the gaps A and B.
    const q = rng.int(1, 9);
    const ns = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10, 12]).slice(0, 3);
    const ms = ns.map((n) => a * n - q);
    if (ms.some((v) => v <= 0)) return undefined;
    return tableQuestion(rng, `**m** and **n** are numbers that fit this rule: **${a} × n − m = ${q}**`, ['m', 'n'], [
      [ms[0], ns[0]],
      [gap(ms[1], `${a} × ${ns[1]} = ${a * ns[1]}, then ${a * ns[1]} − ${q} =`), ns[1]],
      [ms[2], gap(ns[2], `${ms[2]} + ${q} = ${ms[2] + q}, then ${ms[2] + q} ÷ ${a} =`)],
    ]);
  });
}

/** An amount for a number of things, to scale by finding the amount for one. */
const SCALES: { intro: (amount: string, n: number, name: string) => string; head: [string, string]; rates: number[]; ns: number[] }[] = [
  { intro: (amount, n) => `**${amount} g** of flour makes **${n}** scones.`, head: ['Flour (g)', 'Scones'], rates: [25, 30, 40, 50], ns: [4, 6, 8] },
  { intro: (amount, n) => `**${amount} ml** of squash makes **${n}** drinks.`, head: ['Squash (ml)', 'Drinks'], rates: [25, 30, 40, 50], ns: [4, 5, 6, 8] },
  { intro: (amount, n) => `**${n}** books that are all the same have a total mass of **${amount} g**.`, head: ['Mass (g)', 'Books'], rates: [150, 250, 350, 450], ns: [2, 4, 6] },
  { intro: (amount, n) => `A printer always works at the same speed. It prints **${amount}** pages in **${n}** minutes.`, head: ['Pages', 'Minutes'], rates: [12, 15, 18, 24], ns: [4, 5, 6] },
  { intro: (amount, n) => `**${n}** tickets for a show cost **£${amount}**. Every ticket costs the same.`, head: ['Cost (£)', 'Tickets'], rates: [7, 8, 9, 12, 15], ns: [3, 4, 5, 6] },
  { intro: (amount, n, name) => `${name} walks at a steady speed and goes **${amount} m** in **${n}** minutes.`, head: ['Distance (m)', 'Minutes'], rates: [60, 70, 80, 90], ns: [4, 5, 6, 8] },
  { intro: (amount, n) => `A tap drips at a steady rate. It fills **${n}** cups in **${amount}** minutes.`, head: ['Minutes', 'Cups'], rates: [12, 15, 25, 35], ns: [2, 4, 6] },
];

function scaleTable(rng: Rng): ReasoningDraft {
  const c = rng.pick(SCALES);
  const r = rng.pick(c.rates);
  const n = rng.pick(c.ns);
  const [n1, n2] = rng.shuffle([3, 5, 7, 9, 10, 11, 12, 14, 15].filter((v) => v % n !== 0));
  const A = fmt(r * n);
  const one = `${A} ÷ ${n} = ${r}`;
  return tableQuestion(rng, c.intro(A, n, rng.pick(NAMES)), c.head, [
    [r * n, n],
    [gap(r * n1, `${one}, then ${n1} × ${r} =`), n1],
    [r * n2, gap(n2, `${one}, then ${fmt(r * n2)} ÷ ${r} =`)],
  ]);
}

export const completeTable: ReasoningType = {
  id: 'r-complete-table',
  label: 'Completing a table',
  topic: 'algebra',
  generate(rng, d) {
    if (d === 1) return rng.chance(0.6) ? perTable(rng) : oneStepMachine(rng);
    if (d === 2) return rng.pick([splitTable, splitTable, ratioTable, shareTable, wordRule, (r: Rng) => twoStepMachine(r, false)])(rng);
    return rng.pick([ruleTable, scaleTable, (r: Rng) => twoStepMachine(r, true)])(rng);
  },
};

// ---- Explain how you know ----------------------------------------------------------------------

/** What someone says, a model answer, what earns the mark and the idea in a line or two. */
interface Explain {
  /** Printed before the speech: a shape, some numbers. */
  lead?: string;
  figure?: Block;
  quote: string;
  /** The statement is right ("Explain why Olivia is correct") rather than a mistake. */
  right?: boolean;
  model: string;
  point: string;
  idea: string[];
}

type ExplainMaker = (rng: Rng) => Explain;

const listOf = (values: (number | string)[]): string => `${values.slice(0, -1).join(', ')} and ${values[values.length - 1]}`;

const decimalSize: ExplainMaker = (rng) => {
  const whole = rng.chance(0.4) ? rng.int(1, 9) : 0;
  const t = rng.int(2, 9);
  const h = intNoTrailingZero(rng, 11, t * 10 - 1);
  const big = fmt(rat(whole * 10 + t, 10));
  const small = fmt(rat(whole * 100 + h, 100));
  return {
    quote: `${small} is bigger than ${big} because ${h} is bigger than ${t}.`,
    model: `${big} is the same as ${big}0. ${t * 10} hundredths is more than ${h} hundredths, so ${big} is bigger than ${small}.`,
    point: `showing that ${big} is bigger than ${small}, for example by writing ${big} as ${big}0, or by comparing the tenths (${t} tenths is more than ${Math.floor(h / 10)} tenths)`,
    idea: [`Give both numbers two decimal places: ${big} = ${big}0.`, `${big}0 is bigger than ${small}, so **${big}** is the bigger number.`],
  };
};

const roundingSlip: ExplainMaker = (rng) => {
  const kind = rng.int(0, 2);
  if (kind === 0) {
    const w = rng.int(1, 49);
    const t = rng.int(5, 9);
    const v = fmt(rat(w * 10 + t, 10));
    return {
      quote: `${v} rounded to the nearest whole number is ${w}.`,
      model: `${v} is more than ${w}.5, so it is closer to ${w + 1} than to ${w}. It rounds up to ${w + 1}.`,
      point: `saying that ${v} rounds up to ${w + 1}, or that it is closer to ${w + 1} than to ${w}, or that a tenths digit of 5 or more rounds up`,
      idea: [`The tenths digit is ${t}, which is 5 or more, so round up.`, `${v} rounds to **${w + 1}**.`],
    };
  }
  if (kind === 1) {
    const tens = rng.int(11, 98);
    const ones = rng.int(5, 9);
    const n = tens * 10 + ones;
    return {
      quote: `${n} rounded to the nearest 10 is ${tens * 10}.`,
      model: `The ones digit is ${ones}, which is 5 or more, so ${n} rounds up. It is closer to ${tens * 10 + 10} than to ${tens * 10}.`,
      point: `saying that ${n} rounds up to ${tens * 10 + 10}, or that it is closer to ${tens * 10 + 10} than to ${tens * 10}`,
      idea: [`The ones digit is ${ones}, which is 5 or more, so round up.`, `${n} rounds to **${tens * 10 + 10}**.`],
    };
  }
  // 347 → 350 → 400: rounding twice instead of looking at the tens digit.
  const hundreds = rng.int(1, 9) * 100;
  const n = hundreds + 40 + rng.int(5, 9);
  return {
    quote: `${n} rounded to the nearest 100 is ${fmt(hundreds + 100)}.`,
    model: `To round to the nearest 100, look at the tens digit. It is 4, which is less than 5, so ${n} rounds down to ${hundreds}. ${n} is closer to ${hundreds} than to ${fmt(hundreds + 100)}.`,
    point: `saying that ${n} rounds down to ${hundreds}, or that it is closer to ${hundreds} than to ${fmt(hundreds + 100)} (it is less than ${hundreds + 50})`,
    idea: ['The tens digit is 4, which is less than 5, so round down.', `${n} rounds to **${hundreds}**.`],
  };
};

const UNIT_PAIRS: { small: string; one: string; many: string; per: number; more: string; less: string }[] = [
  { small: 'millimetres', one: 'metre', many: 'metres', per: 1000, more: 'longer', less: 'shorter' },
  { small: 'centimetres', one: 'metre', many: 'metres', per: 100, more: 'longer', less: 'shorter' },
  { small: 'grams', one: 'kilogram', many: 'kilograms', per: 1000, more: 'heavier', less: 'lighter' },
  { small: 'millilitres', one: 'litre', many: 'litres', per: 1000, more: 'more', less: 'less' },
  { small: 'metres', one: 'kilometre', many: 'kilometres', per: 1000, more: 'longer', less: 'shorter' },
];

const unitSizes: ExplainMaker = (rng) => {
  const u = rng.pick(UNIT_PAIRS);
  const k = rng.chance(0.5) ? 1 : rng.int(2, 5);
  const amount = (k - 1) * u.per + (u.per / 100) * rng.pick([25, 30, 40, 45, 50, 60, 65, 70, 75, 80, 90]);
  const big = `${k} ${k === 1 ? u.one : u.many}`;
  const [A, K] = [fmt(amount), fmt(k * u.per)];
  return {
    quote: `${A} ${u.small} is ${u.more} than ${big}.`,
    model: `${big} is the same as ${K} ${u.small}. ${A} is less than ${K}, so ${A} ${u.small} is ${u.less} than ${big}.`,
    point: `changing both amounts to the same unit and comparing them, for example ${big} = ${K} ${u.small}`,
    idea: [`${big} = ${K} ${u.small}.`, `${A} is less than ${K}, so ${A} ${u.small} is **${u.less}**.`],
  };
};

const oddAndEven: ExplainMaker = (rng) => {
  const a = rng.int(5, 44) * 2 + 1;
  const b = rng.int(5, 44) * 2 + 1;
  const e = rng.int(6, 44) * 2;
  const s = rng.int(1, 4) * 2 + 1;
  const kind = rng.int(0, 4);
  if (kind === 0) {
    return {
      quote: `I know without working it out that ${a} + ${b} is an odd number, because ${a} and ${b} are both odd.`,
      model: `Two odd numbers always add up to an even number. ${a} + ${b} = ${a + b}, and ${a + b} is even.`,
      point: `saying that odd + odd is always even, or working out ${a} + ${b} = ${a + b} and saying that ${a + b} is even`,
      idea: ['Odd + odd is always even.', `${a} + ${b} = **${a + b}**, which is even.`],
    };
  }
  if (kind === 1) {
    return {
      quote: `${s} × ${e} must be an odd number, because ${s} is odd.`,
      model: `Multiplying by an even number always gives an even answer. ${s} × ${e} = ${s * e}, and ${s * e} is even.`,
      point: `saying that a number times an even number is always even, or working out ${s} × ${e} = ${s * e} and saying that ${s * e} is even`,
      idea: ['Any whole number × an even number is even.', `${s} × ${e} = **${s * e}**, which is even.`],
    };
  }
  if (kind === 2) {
    return {
      quote: `${a} + ${e} must be an even number, because ${e} is even.`,
      model: `An odd number plus an even number is always odd. ${a} + ${e} = ${a + e}, and ${a + e} is odd.`,
      point: `saying that odd + even is always odd, or working out ${a} + ${e} = ${a + e} and saying that ${a + e} is odd`,
      idea: ['Odd + even is always odd.', `${a} + ${e} = **${a + e}**, which is odd.`],
    };
  }
  if (kind === 3) {
    return {
      quote: 'When you add two odd numbers, the answer is always odd.',
      model: `For example, ${s} + ${s + 2} = ${2 * s + 2}, and ${2 * s + 2} is even. Two odd numbers always add up to an even number.`,
      point: `an example of two odd numbers with an even total, such as ${s} + ${s + 2} = ${2 * s + 2}, or saying that odd + odd is always even`,
      idea: [`Try it: ${s} + ${s + 2} = ${2 * s + 2}.`, `${2 * s + 2} is **even**, so the answer is not always odd.`],
    };
  }
  const [big, sm] = a > b ? [a, b] : [b + 2, b];
  return {
    quote: `${big} − ${sm} is an odd number, because ${big} and ${sm} are both odd.`,
    model: `The difference between two odd numbers is always even. ${big} − ${sm} = ${big - sm}, and ${big - sm} is even.`,
    point: `saying that odd − odd is always even, or working out ${big} − ${sm} = ${big - sm} and saying that ${big - sm} is even`,
    idea: ['Odd − odd is always even.', `${big} − ${sm} = **${big - sm}**, which is even.`],
  };
};

const multipleByEnding: ExplainMaker = (rng) => {
  const k = rng.pick([3, 4, 6, 7, 8, 9]);
  const n = retry(() => {
    const v = rng.int(1, 9) * 10 + k;
    return v % k && v < 12 * k ? v : undefined;
  });
  const m = Math.floor(n / k);
  return {
    quote: `${n} is a multiple of ${k} because it ends in ${k}.`,
    model: `${n} is not in the ${k} times table. ${k} × ${m} = ${k * m} and ${k} × ${m + 1} = ${k * (m + 1)}, so ${n} is missed out.`,
    point: `showing that ${n} is not in the ${k} times table, for example ${k} × ${m} = ${k * m} and ${k} × ${m + 1} = ${k * (m + 1)}, or ${n} ÷ ${k} = ${m} remainder ${n - k * m}`,
    idea: [`${k} × ${m} = ${k * m} and ${k} × ${m + 1} = ${k * (m + 1)}.`, `${n} comes between them, so it is **not** a multiple of ${k}.`],
  };
};

const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];

const digitWorth: ExplainMaker = (rng) => {
  const digits = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, rng.int(4, 6));
  const n = Number(digits.join(''));
  const i = rng.int(0, digits.length - 2);
  const place = digits.length - 1 - i;
  const value = digits[i] * 10 ** place;
  const wrong = rng.chance(0.5) ? value / 10 : value * 10;
  return {
    quote: `In the number ${fmt(n)}, the digit ${digits[i]} is worth ${fmt(wrong)}.`,
    model: `The ${digits[i]} is in the ${PLACES[place]} place, so it is worth ${fmt(value)}.`,
    point: `saying that the ${digits[i]} is in the ${PLACES[place]} place, or that it is worth ${fmt(value)}`,
    idea: [`Count the places from the right: the ${digits[i]} is in the ${PLACES[place]} place.`, `It is worth **${fmt(value)}**.`],
  };
};

const negativeSize: ExplainMaker = (rng) => {
  const b = rng.int(1, 12);
  const a = b + rng.int(2, 9);
  const [A, B] = [fmt(-a), fmt(-b)];
  const temperature = rng.chance(0.4);
  return {
    quote: temperature ? `A temperature of ${A}°C is warmer than ${B}°C, because ${a} is more than ${b}.` : `${A} is greater than ${B} because ${a} is greater than ${b}.`,
    model: temperature
      ? `${A}°C is further below zero than ${B}°C, so it is colder, not warmer.`
      : `On a number line, ${A} is further to the left of zero than ${B}. That makes ${A} the smaller number.`,
    point: `saying that ${A} is further below zero than ${B} (or further to the left on a number line), so it is ${temperature ? 'colder' : 'less'}`,
    idea: ['Below zero, a number gets smaller the further it is from zero.', `${A} is further from zero than ${B}, so **${A} is ${temperature ? 'colder' : 'less'}**.`],
  };
};

const fractionSize: ExplainMaker = (rng) => {
  const [d1, d2] = rng.shuffle([2, 3, 4, 5, 6, 8, 10, 12]).slice(0, 2).sort((x, y) => x - y);
  const n = d1 > 3 && rng.chance(0.4) ? rng.pick([2, 3].filter((v) => gcd(v, d1) === 1 && gcd(v, d2) === 1).concat(1)) : 1;
  const l = lcm(d1, d2);
  const [big, small] = [`[[${n}/${d1}]]`, `[[${n}/${d2}]]`];
  return {
    quote: `${small} is bigger than ${big} because ${d2} is bigger than ${d1}.`,
    model: `The denominator shows how many equal parts the whole is cut into. Cutting into ${d2} parts makes smaller parts than cutting into ${d1} parts, so ${big} is bigger than ${small}.`,
    point: `saying that more equal parts means smaller parts, or showing it with a diagram or with equivalent fractions (${big} = [[${(n * l) / d1}/${l}]] and ${small} = [[${(n * l) / d2}/${l}]])`,
    idea: ['The more equal parts a whole is cut into, the smaller each part is.', `So **${big}** is the bigger fraction.`],
  };
};

const fractionAdding: ExplainMaker = (rng) => {
  const d = rng.pick([4, 5, 6, 7, 8, 9, 10]);
  const a = rng.int(1, d - 2);
  const b = rng.int(1, d - 1 - a);
  const right = `[[${a + b}/${d}]]`;
  return {
    quote: `[[${a}/${d}]] + [[${b}/${d}]] = [[${a + b}/${2 * d}]]`,
    model: `When the denominators are the same, you add only the numerators: [[${a}/${d}]] + [[${b}/${d}]] = ${right}. The denominator stays as ${d} because the size of the parts does not change.`,
    point: `saying that the denominators are not added (only the numerators), or giving the correct answer ${right}`,
    idea: [`Add the numerators only: ${a} + ${b} = ${a + b}.`, `The denominator stays as ${d}: the answer is **${right}**.`],
  };
};

const timesTen: ExplainMaker = (rng) => {
  const p = rng.pick([10, 10, 100]);
  const v = rat(intNoTrailingZero(rng, 2, 199), 10);
  const [V, VP] = [fmt(v), fmt(mul(v, rat(p)))];
  const wrong = `${V}${p === 10 ? '0' : '00'}`;
  return {
    quote: `${V} × ${p} = ${wrong}, because you just add ${p === 10 ? 'a zero' : 'two zeros'} on the end.`,
    model: `Zeros on the end of a decimal do not change it: ${wrong} is the same as ${V}. Multiplying by ${p} moves every digit ${places(p)} to the left, so ${V} × ${p} = ${VP}.`,
    point: `saying that ${wrong} is equal to ${V}, or that the digits move ${places(p)} to the left, or giving the correct answer ${VP}`,
    idea: [`Multiplying by ${p} moves each digit ${places(p)} to the left.`, `${V} × ${p} = **${VP}**`],
  };
};

const triangleAngles: ExplainMaker = (rng) => {
  const kind = rng.int(0, 3);
  if (kind === 0) {
    return {
      quote: 'A triangle can have two right angles.',
      model: 'The angles in a triangle add up to 180°. Two right angles make 90° + 90° = 180°, so there would be nothing left for the third angle.',
      point: 'using the fact that the angles in a triangle add up to 180°, and that two right angles already make 180°',
      idea: ['Angles in a triangle add up to 180°.', '90° + 90° = **180°** already, with no third angle.'],
    };
  }
  if (kind === 1) {
    const a = rng.int(19, 26) * 5;
    const b = rng.int(19, 26) * 5;
    return {
      quote: `I have drawn a triangle with one angle of ${a}° and another angle of ${b}°.`,
      model: `The angles in a triangle add up to 180°. ${a}° + ${b}° = ${a + b}°, which is already more than 180°, so this cannot be a triangle.`,
      point: `using the fact that the angles in a triangle add up to 180°, and that ${a}° + ${b}° is more than 180°`,
      idea: ['Angles in a triangle add up to 180°.', `${a}° + ${b}° = **${a + b}°**, which is too much.`],
    };
  }
  const a = rng.int(6, 16) * 5;
  const b = rng.int(6, 16) * 5;
  const c = 180 - a - b + rng.pick([-20, -10, 10, 20]);
  if (c < 20) return triangleAngles(rng);
  const sum = a + b + c;
  return {
    quote: `I have drawn a triangle with angles of ${a}°, ${b}° and ${c}°.`,
    model: `The angles in a triangle always add up to 180°. ${a} + ${b} + ${c} = ${sum}, not 180, so these cannot be the angles of a triangle.`,
    point: `adding the three angles (${sum}°) and saying that the angles in a triangle must add up to 180°`,
    idea: ['Angles in a triangle add up to 180°.', `${a} + ${b} + ${c} = **${sum}**, not 180.`],
  };
};

const areaOrPerimeter: ExplainMaker = (rng) =>
  retry(() => {
    const w = rng.int(2, 9);
    const l = w + rng.int(1, 6);
    const [area, perimeter] = [l * w, 2 * (l + w)];
    if (area === perimeter) return undefined;
    const lead = `This rectangle is ${l} cm long and ${w} cm wide.`;
    const figure: Block = { b: 'rect', labels: [`${l} cm`, `${w} cm`] };
    if (rng.chance(0.5)) {
      return {
        lead,
        figure,
        quote: `The area of the rectangle is ${perimeter} cm².`,
        model: `Area is length × width: ${l} × ${w} = ${area} cm². ${perimeter} cm is the perimeter (the distance all the way round), not the area.`,
        point: `working out the area as ${l} × ${w} = ${area} cm², or saying that ${perimeter} is the perimeter`,
        idea: ['Area = length × width.', `${l} × ${w} = **${area} cm²**, not ${perimeter} cm².`],
      };
    }
    return {
      lead,
      figure,
      quote: `The perimeter of the rectangle is ${area} cm.`,
      model: `The perimeter is the distance all the way round: ${l} + ${w} + ${l} + ${w} = ${perimeter} cm. ${l} × ${w} = ${area} is the area, not the perimeter.`,
      point: `working out the perimeter as ${l} + ${w} + ${l} + ${w} = ${perimeter} cm, or saying that ${area} is the area`,
      idea: ['Perimeter = the distance all the way round.', `${l} + ${w} + ${l} + ${w} = **${perimeter} cm**, not ${area} cm.`],
    };
  });

const hoursAndMinutes: ExplainMaker = (rng) => {
  const [part, minutes] = rng.pick([[rat(1, 2), 30], [rat(1, 4), 15], [rat(3, 4), 45], [rat(1, 10), 6], [rat(1, 5), 12]] as [Rational, number][]);
  const h = rng.int(1, 5);
  const wrong = Math.round((part.n / part.d) * 100);
  const [V, P] = [fmt(add(rat(h), part)), fmt(part)];
  const hours = `${h} ${h === 1 ? 'hour' : 'hours'}`;
  return {
    quote: `${V} hours is the same as ${hours} ${wrong} minutes.`,
    model: `There are 60 minutes in an hour, not 100. ${P} of an hour is ${P} × 60 = ${minutes} minutes, so ${V} hours is ${hours} ${minutes} minutes.`,
    point: `using 60 minutes in an hour to show that ${P} of an hour is ${minutes} minutes, not ${wrong}`,
    idea: [`${P} of an hour = ${P} × 60 = ${minutes} minutes.`, `${V} hours = **${hours} ${minutes} minutes**.`],
  };
};

const fractionAsDecimal: ExplainMaker = (rng) => {
  const [n, d] = rng.pick([[1, 4], [1, 5], [3, 4], [1, 8], [2, 5], [3, 5], [4, 5], [1, 20], [1, 25], [3, 8], [1, 2], [7, 8]]);
  const wrong = n === 1 ? `0.${d}` : `0.${n}${d}`;
  const right = fmt(rat(n, d));
  const f = `[[${n}/${d}]]`;
  return {
    quote: `${f} is the same as ${wrong}, because of the ${n === 1 ? d : `${n} and the ${d}`}.`,
    model: `${f} means ${n} ÷ ${d}, which is ${right}, not ${wrong}.`,
    point: `showing that ${f} = ${right}, for example by dividing ${n} by ${d} or by using an equivalent fraction in tenths, hundredths or thousandths`,
    idea: [`${f} means ${n} ÷ ${d}.`, `${n} ÷ ${d} = **${right}**, not ${wrong}.`],
  };
};

const squaresAndCubes: ExplainMaker = (rng) => {
  const cube = rng.chance(0.35);
  const n = cube ? rng.pick([2, 3, 4, 5, 10]) : rng.int(3, 12);
  const [mark, by, value, times]: [string, number, number, string] = cube ? ['³', 3, n ** 3, `${n} × ${n} × ${n}`] : ['²', 2, n * n, `${n} × ${n}`];
  return {
    quote: `${n}${mark} is ${n * by}, because ${n} × ${by} = ${n * by}.`,
    model: `${n}${mark} means ${times}, which is ${fmt(value)}. It does not mean ${n} × ${by}.`,
    point: `saying that ${n}${mark} means ${times} (not ${n} × ${by}), or giving the correct value ${fmt(value)}`,
    idea: [`${n}${mark} means ${times}.`, `${times} = **${fmt(value)}**, not ${n * by}.`],
  };
};

const multiplesAllOdd: ExplainMaker = (rng) => {
  const k = rng.pick([3, 5, 7, 9, 11]);
  const m = rng.pick([2, 4, 6]);
  if (k === 5 && rng.chance(0.5)) {
    return {
      quote: 'Every multiple of 5 ends in a 5.',
      model: `5 × ${m} = ${5 * m}, which ends in 0. Multiples of 5 end in 5 or in 0.`,
      point: `an example of a multiple of 5 that ends in 0, such as ${5 * m}, or saying that multiples of 5 end in 0 or 5`,
      idea: [`5 × ${m} = ${5 * m}.`, `${5 * m} ends in **0**, so not every multiple of 5 ends in 5.`],
    };
  }
  return {
    quote: `All the multiples of ${k} are odd, because ${k} is an odd number.`,
    model: `${k} × ${m} = ${k * m}, and ${k * m} is even. An odd number times an even number is always even.`,
    point: `an example of an even multiple of ${k}, such as ${k} × ${m} = ${k * m}, or saying that odd × even is even`,
    idea: [`${k} × ${m} = ${k * m}.`, `${k * m} is **even**, so not every multiple of ${k} is odd.`],
  };
};

const meanSlip: ExplainMaker = (rng) =>
  retry(() => {
    const count = rng.pick([3, 4, 5]);
    const values = Array.from({ length: count }, () => rng.int(2, 30)).sort((x, y) => x - y);
    const total = values.reduce((s, v) => s + v, 0);
    const mean = total / count;
    if (!distinct(values) || !Number.isInteger(mean)) return undefined;
    const sum = `${values.join(' + ')} = ${total}`;
    const idea = [`Total: ${sum}`, `Mean: ${total} ÷ ${count} = **${mean}**`];
    const point = `working out the mean as the total divided by ${count}: ${total} ÷ ${count} = ${mean}`;
    if (count === 4) {
      return {
        quote: `The mean of ${listOf(values)} is ${total}.`,
        model: `${total} is the total. To find the mean, divide the total by how many numbers there are: ${total} ÷ ${count} = ${mean}.`,
        point,
        idea,
      };
    }
    const middle = values[(count - 1) / 2];
    if (middle === mean) return undefined;
    return {
      quote: `The mean of ${listOf(values)} is ${middle}, because ${middle} is the middle number.`,
      model: `The mean is the total divided by how many numbers there are. ${sum} and ${total} ÷ ${count} = ${mean}, so the mean is ${mean}, not ${middle}.`,
      point,
      idea,
    };
  });

const percentSlip: ExplainMaker = (rng) => {
  if (rng.chance(0.4)) {
    const [p, k] = rng.pick([[20, 5], [25, 4], [5, 20], [50, 2]]);
    const n = rng.int(1, 6) * 100;
    return {
      quote: `To find ${p}% of a number, you divide the number by ${p}.`,
      model: `${p}% means ${p} out of 100, which is [[1/${k}]], so you divide by ${k}. For example, ${p}% of ${n} is ${n / k}, but ${n} ÷ ${p} = ${n / p}.`,
      point: `saying that ${p}% is [[1/${k}]], so you divide by ${k}, or showing with an example that dividing by ${p} gives the wrong answer`,
      idea: [`${p}% = [[${p}/100]] = [[1/${k}]]`, `So divide by **${k}**, not by ${p}.`],
    };
  }
  const [a, b] = rng.shuffle([10, 20, 30, 40, 50, 60, 70, 80, 90]).slice(0, 2).sort((x, y) => y - x);
  const v = (a * b) / 100;
  return {
    quote: `${a}% of ${b} is more than ${b}% of ${a}, because ${a}% is the bigger percentage.`,
    model: `They are equal. ${a}% of ${b} = ${v} and ${b}% of ${a} = ${v}.`,
    point: `working out both amounts (${v} and ${v}) and saying that they are equal`,
    idea: [`${a}% of ${b} = ${v}`, `${b}% of ${a} = ${v}, so they are **equal**.`],
  };
};

const primeSlip: ExplainMaker = (rng) => {
  const kind = rng.int(0, 9);
  if (kind === 0) {
    return {
      quote: 'All prime numbers are odd.',
      model: '2 is a prime number, because its only factors are 1 and 2, and 2 is even.',
      point: 'saying that 2 is a prime number and it is even',
      idea: ['The factors of 2 are 1 and 2, so 2 is prime.', '**2** is an even prime number.'],
    };
  }
  if (kind === 1) {
    return {
      quote: '1 is a prime number, because it can only be divided by 1 and by itself.',
      model: 'A prime number has exactly two different factors. 1 has only one factor (1), so it is not a prime number.',
      point: 'saying that a prime number has exactly two factors and that 1 has only one',
      idea: ['A prime number has exactly two factors.', '1 has only **one** factor, so it is not prime.'],
    };
  }
  const n = rng.pick([27, 33, 39, 49, 51, 57, 63, 69, 77, 87, 91, 93, 99]);
  const a = smallestFactor(n);
  const reason = rng.pick(['because it is an odd number', 'because it is not in the 2, 5 or 10 times tables', 'because it does not end in 0, 2, 4, 5, 6 or 8']);
  return {
    quote: `${n} is a prime number, ${reason}.`,
    model: `${a} × ${n / a} = ${n}, so ${a === n / a ? a + ' is a factor' : a + ' and ' + n / a + ' are factors'} of ${n}. A prime number has only two factors: 1 and itself.`,
    point: `giving a factor of ${n} other than 1 and ${n}, for example ${a} × ${n / a} = ${n}`,
    idea: [`${a} × ${n / a} = ${n}`, `${n} has factors other than 1 and itself, so it is **not prime**.`],
  };
};

const orderOfOperations: ExplainMaker = (rng) => {
  const b = rng.int(2, 9);
  const c = rng.int(2, 9);
  if (rng.chance(0.6)) {
    const a = rng.int(2, 12);
    return {
      quote: `${a} + ${b} × ${c} = ${(a + b) * c}`,
      model: `Multiplication is done before addition. ${b} × ${c} = ${b * c}, then ${a} + ${b * c} = ${a + b * c}. Adding first gives the wrong answer.`,
      point: `saying that the multiplication is done first, or giving the correct answer ${a + b * c}`,
      idea: [`Multiply first: ${b} × ${c} = ${b * c}.`, `Then ${a} + ${b * c} = **${a + b * c}**`],
    };
  }
  const a = b * c + rng.int(2, 20);
  return {
    quote: `${a} − ${b} × ${c} = ${(a - b) * c}`,
    model: `Multiplication is done before subtraction. ${b} × ${c} = ${b * c}, then ${a} − ${b * c} = ${a - b * c}. Subtracting first gives the wrong answer.`,
    point: `saying that the multiplication is done first, or giving the correct answer ${a - b * c}`,
    idea: [`Multiply first: ${b} × ${c} = ${b * c}.`, `Then ${a} − ${b * c} = **${a - b * c}**`],
  };
};

const doubledSides: ExplainMaker = (rng) => {
  if (rng.chance(0.5)) {
    const s = rng.int(2, 9);
    return {
      lead: `A square has sides of ${s} cm.`,
      quote: 'If each side is made twice as long, the area will be twice as big.',
      model: `The area now is ${s} × ${s} = ${s * s} cm². With sides of ${2 * s} cm the area is ${2 * s} × ${2 * s} = ${4 * s * s} cm². That is 4 times as big, not twice as big.`,
      point: `working out both areas (${s * s} cm² and ${4 * s * s} cm²) and saying that the new area is 4 times as big (more than double)`,
      idea: [`Old area: ${s} × ${s} = ${s * s} cm².`, `New area: ${2 * s} × ${2 * s} = ${4 * s * s} cm², which is **4 times** as big.`],
    };
  }
  const w = rng.int(2, 6);
  const l = w + rng.int(1, 5);
  return {
    lead: `A rectangle is ${l} cm long and ${w} cm wide.`,
    quote: 'If the length and the width are both doubled, the area will double.',
    model: `The area now is ${l} × ${w} = ${l * w} cm². Doubling both sides gives ${2 * l} × ${2 * w} = ${4 * l * w} cm². That is 4 times as big, not double.`,
    point: `working out both areas (${l * w} cm² and ${4 * l * w} cm²) and saying that the new area is 4 times as big (more than double)`,
    idea: [`Old area: ${l} × ${w} = ${l * w} cm².`, `New area: ${2 * l} × ${2 * w} = ${4 * l * w} cm², which is **4 times** as big.`],
  };
};

const fractionOrder: ExplainMaker = (rng) => {
  const [a, b, c, d] = rng.pick([
    [3, 4, 2, 3], [2, 3, 3, 5], [4, 5, 3, 4], [5, 6, 3, 4], [3, 5, 1, 2], [5, 8, 1, 2], [2, 3, 5, 8], [7, 10, 2, 3],
    [3, 4, 7, 10], [5, 6, 4, 5], [3, 8, 1, 3], [2, 5, 1, 3], [7, 8, 5, 6], [4, 9, 2, 5], [5, 9, 1, 2], [3, 10, 1, 4],
  ]);
  const l = lcm(b, d);
  const [big, small, bigL, smallL] = [`[[${a}/${b}]]`, `[[${c}/${d}]]`, `[[${(a * l) / b}/${l}]]`, `[[${(c * l) / d}/${l}]]`];
  return {
    right: true,
    quote: rng.chance(0.5) ? `${big} is greater than ${small}.` : `${small} is less than ${big}.`,
    model: `Give both fractions the same denominator: ${big} = ${bigL} and ${small} = ${smallL}. ${bigL} is greater than ${smallL}, so ${big} is greater than ${small}.`,
    point: `comparing the two fractions with the same denominator (for example ${bigL} and ${smallL}), or as decimals or percentages`,
    idea: [`${big} = ${bigL} and ${small} = ${smallL}`, `${bigL} is greater than ${smallL}, so **${big}** is the greater fraction.`],
  };
};

const multiplyingMakesBigger: ExplainMaker = (rng) => {
  const [m, d, name] = rng.pick([[rat(1, 2), 2, 'a half'], [rat(1, 4), 4, 'a quarter'], [rat(1, 10), 10, 'a tenth']] as [Rational, number, string][]);
  const n = d * rng.int(2, 12);
  const M = fmt(m);
  return {
    quote: `${n} × ${M} must be bigger than ${n}, because multiplying always makes a number bigger.`,
    model: `Multiplying by a number less than 1 makes a number smaller. ${M} is ${name}, so ${n} × ${M} = ${n / d}, which is less than ${n}.`,
    point: `working out ${n} × ${M} = ${n / d}, or saying that multiplying by a number less than 1 makes the answer smaller`,
    idea: [`${M} is less than 1, so the answer is less than ${n}.`, `${n} × ${M} = **${n / d}**`],
  };
};

const ratioAsFraction: ExplainMaker = (rng) => {
  const [where, things, x, y] = rng.pick([
    ['In a bag of counters', 'counters', 'red', 'blue'],
    ['On a string of beads', 'beads', 'black', 'white'],
    ['In a jar of sweets', 'sweets', 'mint', 'toffee'],
    ['In a bunch of flowers', 'flowers', 'pink', 'yellow'],
    ['In a bag of marbles', 'marbles', 'green', 'purple'],
  ]);
  const [a, b] = rng.pick([[2, 3], [2, 5], [3, 4], [3, 5], [2, 7], [4, 5], [3, 7], [5, 6], [2, 9]]);
  const right = `[[${a}/${a + b}]]`;
  return {
    lead: `${where}, for every ${a} ${x} ${things} there are ${b} ${y} ${things}.`,
    quote: `[[${a}/${b}]] of the ${things} are ${x}.`,
    model: `Out of every ${a + b} ${things}, ${a} are ${x}, because ${a} + ${b} = ${a + b}. So ${right} of the ${things} are ${x}. [[${a}/${b}]] compares the ${x} ones with the ${y} ones, not with all of them.`,
    point: `saying that there are ${a + b} parts altogether, so the fraction that is ${x} is ${right}`,
    idea: [`Parts altogether: ${a} + ${b} = ${a + b}`, `${capital(x)}: ${a} out of ${a + b}, which is **${right}**.`],
  };
};

const EXPLAINS: Record<Difficulty, Record<string, ExplainMaker>> = {
  1: { decimalSize, roundingSlip, unitSizes, oddAndEven, multipleByEnding, digitWorth, negativeSize },
  2: { fractionSize, fractionAdding, timesTen, triangleAngles, areaOrPerimeter, hoursAndMinutes, fractionAsDecimal, squaresAndCubes, multiplesAllOdd },
  3: { meanSlip, percentSlip, primeSlip, orderOfOperations, doubledSides, fractionOrder, multiplyingMakesBigger, ratioAsFraction },
};

export const explainWhy: ReasoningType = {
  id: 'r-explain',
  label: 'Explain how you know',
  topic: 'place-value',
  generate(rng, d) {
    const [skill, make] = rng.pick(Object.entries(EXPLAINS[d]));
    const e = make(rng);
    const name = rng.pick(NAMES);
    const verdict = e.right ? 'correct' : 'not correct';
    const ask = rng.chance(0.5) ? `Explain why ${name} is ${verdict}.` : `${name} is ${verdict}.\nExplain how you know.`;
    const said = `${name} says,\n**“${e.quote}”**\n${ask}`;
    const body: Block[] = e.figure ? [text(e.lead ?? ''), e.figure, text(said)] : [text(e.lead ? `${e.lead}\n${said}` : said)];
    const points = [
      e.point,
      `Do not give the mark for only saying that ${name} is ${e.right ? 'right' : 'wrong'}, or for repeating the question: there must be a reason, a calculation or an example.`,
    ];
    return draft(body, { kind: 'self', model: e.model, points }, '', steps(...e.idea), { kind: 'claim', skill });
  },
};

// ---- Halfway between two numbers ---------------------------------------------------------------

/** How a value is printed in a context, and the answer box for it. */
interface Measure {
  show: (v: Rational) => string;
  /** A distance between two values: "12 degrees", "70p". */
  distance: (v: Rational) => string;
  suffix?: string;
}

const PLAIN: Measure = { show: fmt, distance: fmt };
const DEGREES: Measure = { show: (v) => `${fmt(v)}°C`, distance: (v) => `${fmt(v)} ${v.n === v.d ? 'degree' : 'degrees'}`, suffix: '°C' };
const POUNDS: Measure = { show: (v) => money(v.n), distance: (v) => money(v.n) };
const lengthIn = (unit: string): Measure => ({ show: (v) => `${fmt(v)} ${unit}`, distance: (v) => `${fmt(v)} ${unit}`, suffix: unit });

const half = (v: Rational): Rational => div(v, rat(2));

/** "From −100 to 20 is 120. Half of 120 is 60. −100 + 60 = −40." */
const middleSteps = (lo: Rational, hi: Rational, m: Measure): string => {
  const apart = sub(hi, lo);
  return steps(
    `From ${m.show(lo)} to ${m.show(hi)} is ${m.distance(apart)}.`,
    `Half of ${m.distance(apart)} is ${m.distance(half(apart))}.`,
    `${m.show(lo)} + ${m.distance(half(apart))} = **${m.show(add(lo, half(apart)))}**`,
  );
};

const halfwayLine = (lo: Rational, hi: Rational): Block => ({
  b: 'numberline',
  ticks: 2,
  labels: [
    { at: 0, text: fmt(lo) },
    { at: 2, text: fmt(hi) },
  ],
  arrow: 1,
});

const THINGS_TO_BUY = ['pizza', 'kite', 'plant pot', 'photo frame', 'tin of paint', 'sketch pad'];
/** The colder temperature comes first. */
const TEMPERATURE_PLACES = [
  ['At midnight the temperature was', 'At midday it was', 'At 6 am the temperature was exactly halfway between these two temperatures.', 'What was the temperature at 6 am?'],
  ['At the top of a mountain the temperature is', 'At the bottom it is', 'At a hut on the way up, the temperature is exactly halfway between these two temperatures.', 'What is the temperature at the hut?'],
  ['On Monday night the lowest temperature was', 'On Tuesday night it was', 'On Wednesday night it was exactly halfway between these two temperatures.', 'What was the lowest temperature on Wednesday night?'],
];
const PATHS = [
  ['On a footpath there is a bench', 'and a bridge', 'A gate is exactly halfway between the bench and the bridge.', 'How far from the start is the gate?'],
  ['On a canal there is a lock', 'and a tunnel', 'A café is exactly halfway between the lock and the tunnel.', 'How far from the start is the café?'],
  ['On a cycle track there is a water tap', 'and a picnic table', 'A signpost is exactly halfway between the tap and the picnic table.', 'How far from the start is the signpost?'],
];

/** The number halfway between two given numbers, in one of several settings. */
function halfwayBetween(rng: Rng, lo: Rational, hi: Rational, d: Difficulty): ReasoningDraft {
  const mid = half(add(lo, hi));
  const whole = [lo, hi, mid].every((v) => v.d === 1);
  const open: NumberBox = d === 1 ? {} : { negative: true, decimal: true };
  const [a, b] = rng.chance(0.5) ? [lo, hi] : [hi, lo];
  const settings = ['line', 'line', 'plain', 'plain', 'think'];
  if (whole && lo.n >= -30 && hi.n <= 35 && (d > 1 || rng.chance(0.3))) settings.push('temperature', 'temperature');
  if (lo.n > 0 && (whole ? lo.n >= 50 && hi.n <= 5000 : (decimalPlaces(mid) ?? 9) <= 2 && hi.n / hi.d <= 30)) settings.push('path', 'path');
  if (lo.n > 0 && !whole && (decimalPlaces(lo) ?? 9) <= 1 && (decimalPlaces(mid) ?? 9) <= 2 && lo.n / lo.d >= 1 && hi.n / hi.d <= 40) settings.push('price', 'price');
  const setting = rng.pick(settings);
  if (setting === 'line') {
    return draft(
      [text(`The arrow points to the number exactly halfway between **${fmt(lo)}** and **${fmt(hi)}**.\nWhat number is the arrow pointing to?`), halfwayLine(lo, hi)],
      { kind: 'number', boxes: [open] },
      nums(mid),
      middleSteps(lo, hi, PLAIN),
    );
  }
  if (setting === 'think') {
    const name = rng.pick(NAMES);
    return draft(
      [text(`${name} thinks of a number. It is exactly halfway between **${fmt(a)}** and **${fmt(b)}**.\nWhat is ${name}'s number?`)],
      { kind: 'number', boxes: [open] },
      nums(mid),
      middleSteps(lo, hi, PLAIN),
    );
  }
  if (setting === 'temperature') {
    const [first, second, third, ask] = rng.pick(TEMPERATURE_PLACES);
    return draft(
      [text(`${first} **${DEGREES.show(lo)}**. ${second} **${DEGREES.show(hi)}**.\n${third}\n${ask}`)],
      { kind: 'number', boxes: [{ ...open, suffix: '°C' }] },
      nums(mid),
      middleSteps(lo, hi, DEGREES),
    );
  }
  if (setting === 'path') {
    const m = lengthIn(whole ? 'm' : 'km');
    const [first, second, third, ask] = rng.pick(PATHS);
    return draft(
      [text(`${first} **${m.show(lo)}** from the start ${second} **${m.show(hi)}** from the start. ${third}\n${ask}`)],
      { kind: 'number', boxes: [{ ...open, suffix: m.suffix }] },
      nums(mid),
      middleSteps(lo, hi, m),
    );
  }
  if (setting === 'price') {
    const thing = rng.pick(THINGS_TO_BUY);
    const [l, h, m] = [lo, hi, mid].map((v) => mul(v, rat(100)));
    return draft(
      [text(`A small ${thing} costs **${money(l.n)}** and a large ${thing} costs **${money(h.n)}**. The price of a medium ${thing} is exactly halfway between these two prices.\nWhat is the price of a medium ${thing}?`)],
      { kind: 'number', boxes: [{ prefix: '£', decimal: true }] },
      penceAnswer(m.n),
      middleSteps(l, h, POUNDS),
    );
  }
  const ask = rng.chance(0.5) ? `What number is exactly halfway between **${fmt(a)}** and **${fmt(b)}**?` : `Write the number that is halfway between **${fmt(a)}** and **${fmt(b)}**.`;
  return draft([text(ask)], { kind: 'number', boxes: [open] }, nums(mid), middleSteps(lo, hi, PLAIN));
}

/** As 2026 Paper 2 question 22: 3 is halfway between the missing number and 10. */
function halfwayMissing(rng: Rng, mid: Rational, known: Rational): ReasoningDraft {
  const distance = sub(known, mid);
  const above = distance.n > 0;
  const missing = sub(mid, distance);
  const [M, K] = [mid, known].map(fmt);
  const apart = above ? distance : sub(mid, known);
  const box: NumberBox = { negative: true, decimal: true };
  const whole = [mid, known, missing].every((v) => v.d === 1);
  const setting = rng.pick(['line', 'line', 'plain', 'think', ...(whole && above && Math.abs(missing.n) <= 30 && known.n <= 40 ? ['temperature'] : [])]);
  const solution = (m: Measure, what = 'missing number') =>
    steps(
      `From ${m.show(mid)} to ${m.show(known)} is ${m.distance(apart)}.`,
      `The ${what} is the same distance from ${m.show(mid)}, on the other side.`,
      `${m.show(mid)} ${above ? '−' : '+'} ${m.distance(apart)} = **${m.show(missing)}**`,
    );
  if (setting === 'line') {
    // The arrow marks the missing number, one step on the other side of the halfway number.
    const line: Block = {
      b: 'numberline',
      ticks: 4,
      labels: above
        ? [
            { at: 2, text: M },
            { at: 3, text: K },
          ]
        : [
            { at: 1, text: K },
            { at: 2, text: M },
          ],
      arrow: above ? 1 : 3,
    };
    return draft(
      [text(`On this number line, **${M}** is exactly halfway between the missing number and **${K}**. The arrow points to the missing number.\nWrite the missing number.`), line],
      { kind: 'number', boxes: [box] },
      nums(missing),
      solution(PLAIN),
    );
  }
  if (setting === 'think') {
    const [n1, n2] = twoNames(rng);
    return draft(
      [text(`${n1} and ${n2} each think of a number. ${n1}'s number is **${K}**. The number exactly halfway between their two numbers is **${M}**.\nWhat is ${n2}'s number?`)],
      { kind: 'number', boxes: [box] },
      nums(missing),
      solution(PLAIN, 'other number'),
    );
  }
  if (setting === 'temperature') {
    return draft(
      [text(`At midday the temperature was **${DEGREES.show(known)}**. At 6 am it was **${DEGREES.show(mid)}**, which was exactly halfway between the midnight temperature and the midday temperature.\nWhat was the temperature at midnight?`)],
      { kind: 'number', boxes: [{ ...box, suffix: '°C' }] },
      nums(missing),
      solution(DEGREES, 'midnight temperature'),
    );
  }
  return draft(
    [text(`**${M}** is exactly halfway between **${K}** and another number.\nWhat is the other number?`)],
    { kind: 'number', boxes: [box] },
    nums(missing),
    solution(PLAIN, 'other number'),
  );
}

export const halfway: ReasoningType = {
  id: 'r-halfway',
  label: 'Halfway between two numbers',
  topic: 'place-value',
  generate(rng, d) {
    if (d === 1) {
      // Whole numbers with a whole number halfway.
      const unit = rng.pick([1, 1, 1, 2, 5, 10, 10, 25, 50, 100, 1000]);
      const lo = rat(unit * rng.int(1, unit === 1 ? 60 : 20));
      return halfwayBetween(rng, lo, add(lo, rat(2 * unit * rng.int(2, 12))), d);
    }
    if (d === 2) {
      const kind = rng.pick(['negative', 'negative', 'tenths', 'tenths', 'half'] as const);
      if (kind === 'negative') {
        // As 2026 Paper 2 question 22: halfway between 20 and −100.
        return retry(() => {
          const unit = rng.pick([1, 1, 2, 5, 10]);
          const lo = -unit * rng.int(1, 12);
          const hi = lo + 2 * unit * rng.int(2, 12);
          return lo + hi === 0 ? undefined : halfwayBetween(rng, rat(lo), rat(hi), d);
        });
      }
      if (kind === 'tenths') {
        // 2.4 and 3 → 2.7; 0.6 and 0.7 → 0.65
        return retry(() => {
          const lo = rng.int(1, 120);
          const hi = lo + rng.int(1, 30);
          return lo % 10 === 0 && hi % 10 === 0 ? undefined : halfwayBetween(rng, rat(lo, 10), rat(hi, 10), d);
        });
      }
      // Whole numbers an odd distance apart: 7 and 12 → 9.5; 4,000 and 9,000 → 6,500
      const unit = rng.pick([1, 1, 10, 100, 1000]);
      const lo = unit * rng.int(1, unit === 1 ? 60 : 9);
      return halfwayBetween(rng, rat(lo), rat(lo + unit * (rng.int(0, 5) * 2 + 1)), d);
    }
    if (rng.chance(0.65)) {
      return retry(() => {
        const kind = rng.pick(['zero', 'negative', 'tenths'] as const);
        const scale = kind === 'tenths' ? 10 : 1;
        const mid = kind === 'negative' ? -rng.int(1, 15) : rng.int(1, kind === 'tenths' ? 80 : 12);
        const away = rng.int(2, kind === 'tenths' ? 25 : 20) * (kind === 'zero' ? 1 : rng.pick([-1, 1]));
        const known = mid + away;
        const missing = mid - away;
        // "zero": the missing number is on the other side of zero from the halfway number.
        if (kind === 'zero' && missing >= 0) return undefined;
        if (kind === 'tenths' && (missing <= 0 || known <= 0 || (mid % 10 === 0 && away % 10 === 0))) return undefined;
        return halfwayMissing(rng, rat(mid, scale), rat(known, scale));
      });
    }
    // Negative decimals, or two decimal places: −3.5 and 1.5 → −1; 1.25 and 1.4 → 1.325
    if (rng.chance(0.6)) {
      return retry(() => {
        const lo = -rng.int(1, 80);
        const hi = lo + 2 * rng.int(3, 40);
        return lo % 10 === 0 && hi % 10 === 0 ? undefined : halfwayBetween(rng, rat(lo, 10), rat(hi, 10), d);
      });
    }
    const lo = intNoTrailingZero(rng, 11, 990);
    return halfwayBetween(rng, rat(lo, 100), rat(lo + rng.int(1, 12) * 5, 100), d);
  },
};
