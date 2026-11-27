// Comparing fractions, decimals and percentages (<, > and =; true or false), mixed numbers and
// improper fractions, and ordering numbers written in different ways.
import { add, cmp, eq, mul, rat, sub, toDecimalString, type Rational } from '../../math/rational';
import { gcd, retry } from '../build';
import type { Rng } from '../rng';
import type { ReasoningType } from '../types';
import { draft, fmt, NAMES, number, nums, ordering, steps, text } from './helpers';

/** A number as a pupil reads it, with its exact value. */
interface Term {
  text: string;
  value: Rational;
  /** Worked out or converted, ready to compare: "0.375", "15". */
  as?: string;
  /** The line of a worked solution that gets from `text` to `as`. */
  how?: string;
}

const frac = (n: number, d: number): Term => ({ text: `[[${n}/${d}]]`, value: rat(n, d) });
/** A value as a fraction in its simplest form, or a whole number. */
const fracText = (v: Rational): string => (v.d === 1 ? String(v.n) : `[[${v.n}/${v.d}]]`);
const mixed = (w: number, n: number, d: number): Term => ({ text: `[[${w} ${n}/${d}]]`, value: rat(w * d + n, d) });
const dec = (v: Rational): Term => ({ text: fmt(v), value: v });
const pct = (p: number): Term => ({ text: `${p}%`, value: rat(p, 100) });

const terminates = (v: Rational) => toDecimalString(v) !== null;
const cap = (s: string) => (s.startsWith('[[') ? s : s[0].toUpperCase() + s.slice(1));

/** A value as a decimal a pupil can compare: 0.375, or 0.666… when it never ends (cut after three places). */
const asDecimal = (v: Rational): string => (terminates(v) ? fmt(v) : `${(Math.floor((v.n * 1000) / v.d) / 1000).toFixed(3)}…`);
/** The same as a percentage: 37.5%, 66.6…%. */
const asPercent = (v: Rational): string => (terminates(v) ? `${fmt(mul(v, rat(100)))}%` : `${(Math.floor((v.n * 1000) / v.d) / 10).toFixed(1)}…%`);

/** How a fraction becomes a decimal (or a percentage): through hundredths when it can, otherwise by dividing. */
function fractionHow(n: number, den: number, percent: boolean): string {
  const f = `[[${n}/${den}]]`;
  const v = rat(n, den);
  const shown = percent ? asPercent(v) : asDecimal(v);
  if (100 % den === 0 && den !== 100) return `${f} = [[${(n * 100) / den}/100]] = ${shown}`;
  return percent ? `${f} = ${n} ÷ ${den} = ${asDecimal(v)}, which is ${shown}` : `${f} = ${n} ÷ ${den} = ${shown}`;
}

const PLACES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands'];
/** Ways to work out a percentage of an amount: 25% is a quarter. */
const PERCENT_AS: Record<number, [number, number]> = { 10: [10, 1], 20: [5, 1], 25: [4, 1], 50: [2, 1], 75: [4, 3] };

/** Proper fractions in their simplest form with these denominators. */
const properFractions = (dens: number[]): [number, number][] =>
  dens.flatMap((d) => Array.from({ length: d - 1 }, (_, i) => [i + 1, d] as [number, number]).filter(([n]) => gcd(n, d) === 1));

/** A proper fraction in its simplest form: the denominator first, so twentieths do not crowd out halves. */
const someFraction = (rng: Rng, dens: number[]): [number, number] => rng.pick(properFractions([rng.pick(dens)]));

const SIGNS = ['<', '>', '='];
const signOf = (a: Rational, b: Rational) => SIGNS[[-1, 1, 0].indexOf(cmp(a, b))];

/** The same number written as a decimal (hundredths) or a percentage. */
const hundredths = (rng: Rng, h: number): Term => (rng.chance(0.5) ? dec(rat(h, 100)) : pct(h));

export const compareSigns: ReasoningType = {
  id: 'r-compare-signs',
  label: 'Comparing with <, > and =',
  topic: 'place-value',
  generate(rng, d) {
    const [left, right] = retry((): [Term, Term] | undefined => {
      if (d === 1) {
        const kind = rng.pick(['whole', 'whole', 'decimal', 'decimal', 'zero']);
        if (kind === 'whole') {
          // The same digits with two swapped: 45,302 and 45,320.
          const digits = String(rng.int(10_000, 999_999)).split('');
          const i = rng.int(1, digits.length - 2);
          if (digits[i] === digits[i + 1]) return undefined;
          const swapped = [...digits];
          [swapped[i], swapped[i + 1]] = [swapped[i + 1], swapped[i]];
          const place = PLACES[digits.length - 1 - i];
          const how = `Compare the digits from the left. They are the same until the ${place} place: ${digits[i]} ${place} against ${swapped[i]} ${place}.`;
          return [{ ...dec(rat(Number(digits.join('')))), how }, dec(rat(Number(swapped.join(''))))];
        }
        const whole = rng.int(0, 9);
        const a = rng.int(2, 8);
        if (kind === 'zero') {
          // 4.6 and 4.60 are the same number.
          const v = rat(whole * 10 + a, 10);
          const how = `A zero on the end of a decimal does not change its value: ${fmt(v)}0 is ${whole} ones, ${a} tenths and 0 hundredths, the same as ${fmt(v)}.`;
          return [{ ...dec(v), how }, { text: `${fmt(v)}0`, value: v }];
        }
        // One decimal place against two or three: 0.5 and 0.45, 3.7 and 3.07, 0.5 and 0.505.
        const shorter = rat(whole * 10 + a, 10);
        const longer = rng.pick([
          rat(whole * 100 + (a - 1) * 10 + rng.int(1, 9), 100),
          rat(whole * 100 + a * 10 + rng.int(1, 9), 100),
          rat(whole * 100 + a, 100),
          rat(whole * 1000 + a * 100 + rng.int(1, 9), 1000),
          rat(whole * 1000 + (a - 1) * 100 + rng.int(11, 99), 1000),
        ]);
        const places = fmt(longer).split('.')[1].length;
        const padded = `${fmt(shorter)}${'0'.repeat(places - 1)}`;
        const parts = places === 2 ? 'hundredths' : 'thousandths';
        const count = (t: string) => fmt(Number(t.replace('.', '')));
        return [
          { ...dec(shorter), how: `Give both numbers ${places === 2 ? 'two' : 'three'} decimal places: ${fmt(shorter)} = ${padded}.` },
          { ...dec(longer), how: `Now compare ${padded} with ${fmt(longer)}: that is ${count(padded)} ${parts} against ${count(fmt(longer))} ${parts}.` },
        ];
      }
      if (d === 2) {
        // A fraction against a decimal or a percentage close to it, or equal to it.
        const [n, den] = someFraction(rng, [2, 3, 4, 5, 8, 10, 20, 25]);
        const f = frac(n, den);
        /** The fraction changed into the form of the number it is compared with. */
        const against = (other: Term): [Term, Term] => {
          const percent = other.text.endsWith('%');
          return [
            { ...f, as: percent ? asPercent(f.value) : asDecimal(f.value), how: `Change the fraction to a ${percent ? 'percentage' : 'decimal'}: ${fractionHow(n, den, percent)}.` },
            other,
          ];
        };
        if (terminates(f.value) && rng.chance(0.3)) {
          const h = mul(f.value, rat(100));
          return against(h.d === 1 ? hundredths(rng, h.n) : dec(f.value));
        }
        const near = Math.round((n * 100) / den) + rng.pick([-10, -5, -2, -1, 1, 2, 5, 10]);
        if (near <= 0 || near >= 100 || eq(rat(near, 100), f.value)) return undefined;
        return against(hundredths(rng, near));
      }
      const kind = rng.pick(['of', 'times', 'negative']);
      if (kind === 'of') {
        // 25% of 60 and 2/3 of 24.
        const p = rng.pick([10, 20, 25, 50, 75]);
        const x = rng.int(1, 10) * 20;
        const [n, den] = rng.pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5]]);
        const target = (p * x) / 100 + rng.pick([0, 0, -1, 1, -2, 2, 3]);
        if ((target * den) % n !== 0 || target <= 0) return undefined;
        const y = (target * den) / n;
        if (y === x) return undefined;
        const [by, times] = PERCENT_AS[p];
        const part = (p * x) / 100;
        return [
          {
            text: `${p}% of ${fmt(x)}`,
            value: rat(part),
            as: fmt(part),
            how: `${p}% is [[${times}/${by}]], so ${p}% of ${fmt(x)} = ${fmt(x)} ÷ ${by}${times > 1 ? ` × ${times}` : ''} = ${fmt(part)}.`,
          },
          {
            text: `[[${n}/${den}]] of ${fmt(y)}`,
            value: rat(target),
            as: fmt(target),
            how: `[[${n}/${den}]] of ${fmt(y)} = ${fmt(y)} ÷ ${den}${n > 1 ? ` × ${n}` : ''} = ${fmt(target)}.`,
          },
        ];
      }
      if (kind === 'times') {
        // 4 × 0.3 and 0.5 + 0.8.
        const k = rng.int(2, 9);
        const m = rng.int(1, 9);
        const product = rat(k * m, 10);
        const total = add(product, rat(rng.pick([0, 0, -1, 1, -2, 2]), 10));
        const first = rat(rng.int(1, 9), 10);
        const second = sub(total, first);
        if (second.n <= 0 || eq(second, first)) return undefined;
        return [
          {
            text: `${k} × ${fmt(rat(m, 10))}`,
            value: product,
            as: fmt(product),
            how: `${k} × ${m} = ${k * m}, and ${fmt(rat(m, 10))} is ten times smaller than ${m}, so ${k} × ${fmt(rat(m, 10))} = ${fmt(product)}.`,
          },
          { text: `${fmt(first)} + ${fmt(second)}`, value: total, as: fmt(total), how: `${fmt(first)} + ${fmt(second)} = ${fmt(total)}.` },
        ];
      }
      // Below zero: 3 − 8 and −4.
      const a = rng.int(1, 6);
      const b = rng.int(a + 2, a + 9);
      const other = a - b + rng.pick([-2, -1, 0, 1, 2]);
      if (other >= 0) return undefined;
      return [
        { text: `${a} − ${b}`, value: rat(a - b), as: fmt(a - b), how: `${a} − ${b}: from ${a} down to 0 is ${a}, then ${b - a} more, so the answer is ${fmt(a - b)}.` },
        { ...dec(rat(other)), how: 'With negative numbers, the one further below zero is the smaller one.' },
      ];
    });
    const [l, r] = rng.chance(0.5) ? [left, right] : [right, left];
    const sign = signOf(l.value, r.value);
    const [lv, rv] = [l.as ?? l.text, r.as ?? r.text];
    const verdict =
      sign === '='
        ? `They are equal, so **${l.text} = ${r.text}**.`
        : `${lv} is ${sign === '<' ? 'less' : 'more'} than ${rv}, so **${l.text} ${sign} ${r.text}**. The pointed end of the sign faces the smaller number.`;
    return draft(
      [text(`Which sign makes this statement correct? Tick one.\n**${l.text}  □  ${r.text}**`)],
      { kind: 'choice', options: [...SIGNS], pick: 1 },
      String(SIGNS.indexOf(sign)),
      // The steps in the order they were made, not the order the numbers are printed in.
      steps(...[left.how, right.how].flatMap((h) => (h ? [h] : [])), verdict),
    );
  },
};

interface Statement {
  text: string;
  truth: boolean;
  /** Why it is true or false: the working, ending without a full stop. */
  why: string;
}

/** "…, not 0.4" for a false statement. */
const not = (truth: boolean, shown: string) => (truth ? '' : `, not ${shown}`);

/** "0.25 = 25%", "[[1/4]] = 0.4": equivalent forms, and the usual mix-ups. */
function equivalence(rng: Rng): Statement {
  const [n, den] = rng.pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [1, 20], [1, 8], [3, 8]]);
  const f = frac(n, den);
  const percent = mul(f.value, rat(100));
  const kind = rng.pick(['fraction-decimal', 'fraction-percent', 'decimal-percent'] as const);
  const truth = rng.chance(0.5);
  if (kind === 'decimal-percent') {
    const h = rng.pick([5, 7, 20, 35, 40, 50, 70, 75]);
    // 0.4 = 4%, 0.35 = 3.5% and 0.05 = 50% move the digits the wrong way.
    const shown = truth ? rat(h) : h < 10 ? rat(h * 10) : rat(h, 10);
    const right = eq(shown, rat(h));
    return {
      text: `${fmt(rat(h, 100))} = ${fmt(shown)}%`,
      truth: right,
      why: `multiply by 100 to get a percentage: ${fmt(rat(h, 100))} × 100 = ${h}, so it is ${h}%${not(right, `${fmt(shown)}%`)}`,
    };
  }
  if (kind === 'fraction-percent' && percent.d === 1) {
    // [[1/5]] = 15% and [[3/4]] = 34% read the digits instead of the value.
    const slip = Number(`${n}${den}`);
    const shown = truth || slip >= 100 ? percent.n : slip;
    return {
      text: `${f.text} = ${shown}%`,
      truth: shown === percent.n,
      why: `${f.text} = [[${percent.n}/100]], which is ${percent.n}%${not(shown === percent.n, `${shown}%`)}`,
    };
  }
  // [[1/4]] = 0.4 (the denominator), [[3/4]] = 0.34 (both digits), [[3/5]] = 0.3 (the numerator).
  const wrong = [...(den < 10 ? [`0.${den}`] : []), `0.${n}${den}`, `0.${n}`]
    .map((s) => ({ s, v: rat(Number(s.replace('0.', '')), 10 ** (s.length - 2)) }))
    .filter((w) => !eq(w.v, f.value));
  const shown = truth || !wrong.length ? dec(f.value) : dec(rng.pick(wrong).v);
  const right = eq(shown.value, f.value);
  return { text: `${f.text} = ${shown.text}`, truth: right, why: `${fractionHow(n, den, false)}${not(right, shown.text)}` };
}

/** "[[3/8]] < 0.4", "65% > [[2/3]]": two forms, close in size. */
function comparison(rng: Rng): Statement {
  return retry(() => {
    const [n, den] = rng.pick(properFractions([3, 4, 5, 6, 8, 10, 12]));
    const f = frac(n, den);
    const near = Math.round((n * 100) / den) + rng.pick([-8, -5, -3, -2, 2, 3, 5, 8]);
    if (near <= 0 || near >= 100) return undefined;
    const other = rng.chance(0.3) ? frac(...rng.pick(properFractions([3, 4, 5, 6, 8, 10, 12]))) : hundredths(rng, near);
    if (eq(other.value, f.value)) return undefined;
    const [a, b] = rng.chance(0.5) ? [f, other] : [other, f];
    const sign = rng.pick(['<', '>']);
    const truth = cmp(a.value, b.value) === (sign === '<' ? -1 : 1);
    // As decimals: a decimal stays as it is, anything else is changed.
    const changed = [a, b].filter((t) => t.text !== asDecimal(t.value)).map((t) => `${t.text} = ${asDecimal(t.value)}`);
    const smaller = cmp(a.value, b.value) < 0 ? a : b;
    return {
      text: `${a.text} ${sign} ${b.text}`,
      truth,
      why: `as decimals, ${changed.join(' and ')}, so ${smaller.text} is the smaller one${truth ? '' : `. The sign should be ${sign === '<' ? '>' : '<'}`}`,
    };
  });
}

/** "[[3/4]] of 60 = 45", "1 − 0.35 = 0.75": calculations, right or with a usual slip. */
function calculation(rng: Rng): Statement {
  const truth = rng.chance(0.5);
  const kind = rng.pick(['of', 'percent', 'add', 'subtract', 'times', 'divide'] as const);
  if (kind === 'of') {
    const [n, den] = rng.pick([[2, 3], [3, 4], [2, 5], [3, 5], [5, 8], [3, 10]]);
    const x = den * rng.int(3, 12);
    const right = (x / den) * n;
    // Slips: one part only, or a part too many or too few.
    const shown = truth ? right : rng.pick([x / den, (x / den) * (n + 1), (x / den) * (n - 1)]);
    return {
      text: `[[${n}/${den}]] of ${x} = ${shown}`,
      truth: shown === right,
      why: `divide by the denominator, then multiply by the numerator: ${x} ÷ ${den} = ${x / den} and ${x / den} × ${n} = ${right}${not(shown === right, String(shown))}`,
    };
  }
  if (kind === 'percent') {
    const p = rng.pick([10, 20, 25, 50]);
    const x = p === 10 ? rng.int(12, 99) : rng.int(3, 19) * (p === 25 ? 4 : p === 20 ? 5 : 2);
    const right = rat(p * x, 100); // at least 1.2
    // Slips: dividing by the percentage (20% of 30 = 1.5; 10% of 45 = 0.45), or out by one.
    const offByOne = add(right, rat(rng.pick([-1, 1])));
    const shown = truth ? right : p === 50 ? offByOne : rng.pick([rat(x, p === 10 ? 100 : p), offByOne]);
    return {
      text: `${p}% of ${x} = ${fmt(shown)}`,
      truth: eq(shown, right),
      why: `${p}% is [[1/${100 / p}]], so divide by ${100 / p}: ${x} ÷ ${100 / p} = ${fmt(right)}${not(eq(shown, right), fmt(shown))}`,
    };
  }
  if (kind === 'add') {
    // [[1/2]] + [[1/4]] is not [[2/6]]: denominators are not added.
    const [a, b] = rng.pick([[2, 4], [3, 6], [2, 8], [4, 8], [5, 10], [3, 9]]);
    const right = add(rat(1, a), rat(1, b));
    // Written as the slip gives it, not simplified: [[2/6]].
    const shown = truth ? { text: fracText(right), value: right } : { text: `[[2/${a + b}]]`, value: rat(2, a + b) };
    const sum = `[[${b / a + 1}/${b}]]`;
    return {
      text: `[[1/${a}]] + [[1/${b}]] = ${shown.text}`,
      truth: eq(shown.value, right),
      why:
        `use the same denominator: [[1/${a}]] = [[${b / a}/${b}]], and [[${b / a}/${b}]] + [[1/${b}]] = ${sum}${sum === fracText(right) ? '' : ` = ${fracText(right)}`}` +
        (eq(shown.value, right) ? '' : '. Never add the denominators'),
    };
  }
  if (kind === 'subtract') {
    const tenths = rng.int(1, 8);
    const hundredthsDigit = rng.int(1, 9);
    const x = rat(tenths * 10 + hundredthsDigit, 100);
    const right = sub(rat(1), x);
    // 1 − 0.35 = 0.75: each digit taken from 10, forgetting the exchange.
    const slip = rat((10 - tenths) * 10 + (10 - hundredthsDigit), 100);
    const shown = truth ? right : slip;
    return {
      text: `1 − ${fmt(x)} = ${fmt(shown)}`,
      truth: eq(shown, right),
      why: eq(shown, right)
        ? `check by adding: ${fmt(right)} + ${fmt(x)} = 1`
        : `check by adding: ${fmt(shown)} + ${fmt(x)} = ${fmt(add(shown, x))}, which is not 1. The right answer is ${fmt(right)}`,
    };
  }
  if (kind === 'times') {
    const k = rng.int(3, 9);
    const m = rng.int(2, 9);
    const right = rat(k * m, 10);
    const shown = truth ? right : rat(k * m, 100); // the point moved one place too far
    return {
      text: `${fmt(rat(m, 10))} × ${k} = ${fmt(shown)}`,
      truth: eq(shown, right),
      why: `${m} × ${k} = ${m * k}, and ${fmt(rat(m, 10))} is ten times smaller than ${m}, so the answer is ${fmt(right)}${not(eq(shown, right), fmt(shown))}`,
    };
  }
  const [n, den] = rng.pick([[1, 4], [1, 3], [2, 5], [3, 4], [1, 2]]);
  const k = rng.int(2, 4);
  const right = rat(n, den * k);
  const shown = truth ? right : rat(n * k, den); // multiplied instead of divided
  return {
    text: `[[${n}/${den}]] ÷ ${k} = ${fracText(shown)}`,
    truth: eq(shown, right),
    why: `to divide a fraction by ${k}, multiply the denominator by ${k}: ${den} × ${k} = ${den * k}, giving [[${n}/${den * k}]]${right.d === den * k ? '' : ` = ${fracText(right)}`}${not(eq(shown, right), fracText(shown))}`,
  };
}

export const trueFalse: ReasoningType = {
  id: 'r-true-false',
  label: 'True or false: fractions, decimals and percentages',
  topic: 'fractions',
  generate(rng, d) {
    const make = d === 1 ? equivalence : d === 2 ? comparison : calculation;
    const count = rng.int(3, 4);
    const statements = retry(() => {
      const list: Statement[] = [];
      for (let tries = 0; list.length < count && tries < 40; tries++) {
        const s = make(rng);
        if (!list.some((x) => x.text === s.text)) list.push(s);
      }
      return list.length === count && list.some((s) => s.truth) && list.some((s) => !s.truth) ? list : undefined;
    });
    return draft(
      [text('Tick **true** or **false** for each statement.')],
      { kind: 'tf', statements: statements.map((s) => s.text) },
      statements.map((s) => (s.truth ? '1' : '0')).join(','),
      // One line for each statement, in the order they are printed.
      steps(...statements.map((s) => `${s.text} is **${s.truth ? 'true' : 'false'}**. ${cap(s.why)}.`)),
    );
  },
};

/** Names of the parts, for "how many quarters are there in [[2 3/4]]?" */
const PARTS: Record<number, string> = {
  2: 'halves', 3: 'thirds', 4: 'quarters', 5: 'fifths', 6: 'sixths', 7: 'sevenths', 8: 'eighths', 9: 'ninths', 10: 'tenths', 12: 'twelfths',
};

/** "1 half", "3 quarters". */
const partsText = (count: number, den: number) => `${count} ${count === 1 ? (den === 2 ? 'half' : PARTS[den].slice(0, -1)) : PARTS[den]}`;

/** "[[2 3/8]]", and "[[1 2/8]] = [[1 1/4]]" when the fraction part can be made simpler. */
function mixedText(num: number, den: number): string {
  const w = Math.floor(num / den);
  const r = num % den;
  const g = gcd(r, den);
  return g === 1 ? `**[[${w} ${r}/${den}]]**` : `[[${w} ${r}/${den}]] = **[[${w} ${r / g}/${den / g}]]**`;
}

/** The two lines that turn an improper fraction into a mixed number. */
const toMixedLines = (num: number, den: number): string[] => [
  `${den} ${PARTS[den]} make one whole, so divide the numerator by the denominator: ${num} ÷ ${den} = ${Math.floor(num / den)} remainder ${num % den}.`,
  `That is ${Math.floor(num / den)} ${Math.floor(num / den) === 1 ? 'whole' : 'wholes'} and ${partsText(num % den, den)} left over: ${mixedText(num, den)}.`,
];

/** The two lines that turn a mixed number into an improper fraction; `as` prints the answer. */
const toImproperLines = (w: number, n: number, den: number, answer: string): string[] => [
  `Each whole is ${den} ${PARTS[den]}, so ${w} ${w === 1 ? 'whole is' : 'wholes are'} ${w} × ${den} = ${w * den} ${PARTS[den]}.`,
  `Add the ${n} more: ${w * den} + ${n} = ${answer}.`,
];

/** Things cut into equal parts: "19 slices are left. How many pizzas is that?" */
const CUT: ((rng: Rng) => { den: number; ask: (count: number) => string; whole: string; wholes: string; part: string })[] = [
  (rng) => {
    const food = rng.pick([
      { one: 'pizza', many: 'pizzas', slices: [6, 8] },
      { one: 'cake', many: 'cakes', slices: [8, 10, 12] },
      { one: 'pie', many: 'pies', slices: [4, 6] },
      { one: 'quiche', many: 'quiches', slices: [6, 8] },
    ]);
    const den = rng.pick(food.slices);
    return {
      den,
      ask: (count) => `At a party, each ${food.one} is cut into **${den}** equal slices. At the end, **${count}** slices are left.\nHow many ${food.many} is that?`,
      whole: food.one,
      wholes: food.many,
      part: 'slices',
    };
  },
  () => ({
    den: 4,
    ask: (count) => `Oranges are cut into quarters for a football team. At half-time the players eat **${count}** quarters.\nHow many oranges is that?`,
    whole: 'orange',
    wholes: 'oranges',
    part: 'quarters',
  }),
  (rng) => {
    const den = rng.pick([6, 8, 10, 12]);
    const name = rng.pick(NAMES);
    return {
      den,
      ask: (count) => `A bar of chocolate is made of **${den}** equal pieces. In one week ${name} eats **${count}** pieces.\nHow many bars of chocolate is that?`,
      whole: 'bar',
      wholes: 'bars',
      part: 'pieces',
    };
  },
  (rng) => {
    const den = rng.pick([4, 6]);
    return {
      den,
      ask: (count) => `Sandwiches for a picnic are each cut into **${den}** equal pieces. There are **${count}** pieces on a plate.\nHow many sandwiches are on the plate?`,
      whole: 'sandwich',
      wholes: 'sandwiches',
      part: 'pieces',
    };
  },
  (rng) => {
    const den = rng.pick([5, 8, 10]);
    return {
      den,
      ask: (count) => `A baker cuts each loaf of bread into **${den}** equal slices. A café uses **${count}** slices at lunchtime.\nHow many loaves is that?`,
      whole: 'loaf',
      wholes: 'loaves',
      part: 'slices',
    };
  },
];

/** The same fraction of something, several times: "[[3/4]] of a metre for each bow, 5 bows". */
const REPEATED: ((rng: Rng) => { fractions: [number, number][]; ask: (f: string, count: number) => string; counts: [number, number] })[] = [
  (rng) => {
    const name = rng.pick(NAMES);
    return {
      fractions: [[3, 4], [1, 4], [2, 5], [3, 5], [1, 2], [4, 5]],
      ask: (f, count) => `${name} drinks ${f} of a litre of water every day.\nHow many litres does ${name} drink in **${count}** days?`,
      counts: [3, 9],
    };
  },
  () => ({
    fractions: [[3, 4], [2, 3], [3, 5], [5, 8], [1, 2]],
    ask: (f, count) => `One gift bow uses ${f} of a metre of ribbon.\nHow many metres of ribbon are needed for **${count}** bows?`,
    counts: [3, 9],
  }),
  (rng) => {
    const name = rng.pick(NAMES);
    return {
      fractions: [[2, 5], [3, 4], [3, 5], [1, 4], [7, 10], [3, 8]],
      ask: (f, count) => `One lap of a park is ${f} of a mile. ${name} runs **${count}** laps.\nHow many miles does ${name} run?`,
      counts: [3, 9],
    };
  },
  () => ({
    fractions: [[2, 3], [3, 4], [1, 3], [1, 2], [1, 4]],
    ask: (f, count) => `A recipe for one cake uses ${f} of a cup of sugar.\nHow many cups of sugar are needed for **${count}** cakes?`,
    counts: [2, 7],
  }),
  (rng) => {
    const name = rng.pick(NAMES);
    return {
      fractions: [[3, 4], [1, 2], [1, 4], [2, 3]],
      ask: (f, count) => `${name} practises the piano for ${f} of an hour every day.\nHow many hours does ${name} practise in **${count}** days?`,
      counts: [3, 7],
    };
  },
  () => ({
    fractions: [[2, 5], [3, 10], [3, 4], [3, 5], [1, 4]],
    ask: (f, count) => `One tin of beans has a mass of ${f} of a kilogram.\nWhat is the mass of **${count}** tins, in kilograms?`,
    counts: [3, 9],
  }),
];

export const mixedNumbers: ReasoningType = {
  id: 'r-mixed-numbers',
  label: 'Mixed numbers and improper fractions',
  topic: 'fractions',
  generate(rng, d) {
    return retry(() => {
      if (d === 1) {
        const den = rng.pick([2, 3, 4, 5, 6, 8, 10]);
        const n = rng.int(1, den - 1);
        const w = rng.int(1, 5);
        if (gcd(n, den) !== 1) return undefined;
        const total = w * den + n;
        if (rng.chance(0.5)) {
          // Mixed number to improper fraction: as a number of parts, or written as a fraction.
          if (rng.chance(0.5)) {
            return draft(
              [text(`How many **${PARTS[den]}** are there in ${mixed(w, n, den).text}?\n(This is the numerator when ${mixed(w, n, den).text} is written as an improper fraction.)`)],
              number({ suffix: PARTS[den] }),
              nums(total),
              steps(...toImproperLines(w, n, den, `**${total}** ${PARTS[den]}`)),
            );
          }
          return draft(
            [text(`Write ${mixed(w, n, den).text} as an **improper fraction**.`)],
            { kind: 'fraction', form: 'improper' },
            nums(rat(total, den)),
            steps(...toImproperLines(w, n, den, `${total} ${PARTS[den]}`), `${total} ${PARTS[den]} is written **[[${total}/${den}]]**. The denominator stays the same.`),
          );
        }
        return draft([text(`Write ${frac(total, den).text} as a **mixed number**.`)], { kind: 'fraction', form: 'mixed' }, nums(rat(total, den)), steps(...toMixedLines(total, den)));
      }
      if (d === 2) {
        const den = rng.pick([3, 4, 5, 6, 7, 8, 9, 10, 12]);
        const n = rng.int(1, den - 1);
        const w = rng.int(2, 9);
        if (gcd(n, den) !== 1) return undefined;
        const total = w * den + n;
        if (rng.chance(0.35)) {
          return draft(
            [text(`Write ${mixed(w, n, den).text} as an **improper fraction**.`)],
            { kind: 'fraction', form: 'improper' },
            nums(rat(total, den)),
            steps(...toImproperLines(w, n, den, `${total} ${PARTS[den]}`), `${total} ${PARTS[den]} is written **[[${total}/${den}]]**. The denominator stays the same.`),
          );
        }
        return draft([text(`Write ${frac(total, den).text} as a **mixed number**.`)], { kind: 'fraction', form: 'mixed' }, nums(rat(total, den)), steps(...toMixedLines(total, den)));
      }
      const asMixed = ' Write your answer as a **mixed number**.';
      if (rng.chance(0.5)) {
        const { den, ask, whole, wholes, part } = rng.pick(CUT)(rng);
        const count = rng.int(den + 1, 4 * den - 1);
        if (count % den === 0) return undefined;
        return draft(
          [text(ask(count) + asMixed)],
          { kind: 'fraction', form: 'mixed' },
          nums(rat(count, den)),
          steps(
            `${den} ${part} make one whole ${whole}, so ${count} ${part} is [[${count}/${den}]] of ${whole === 'orange' ? 'an' : 'a'} ${whole}.`,
            `Divide to find the wholes: ${count} ÷ ${den} = ${Math.floor(count / den)} remainder ${count % den}.`,
            `That is ${Math.floor(count / den)} whole ${count < 2 * den ? whole : wholes} and ${count % den} ${count % den === 1 ? part.slice(0, -1) : part} left over: ${mixedText(count, den)}.`,
          ),
        );
      }
      const { fractions, ask, counts } = rng.pick(REPEATED)(rng);
      const [n, den] = rng.pick(fractions);
      const count = rng.int(counts[0], counts[1]);
      if ((n * count) % den === 0 || n * count < den) return undefined;
      return draft(
        [text(ask(`[[${n}/${den}]]`, count) + asMixed)],
        { kind: 'fraction', form: 'mixed' },
        nums(rat(n * count, den)),
        steps(
          `${count} lots of [[${n}/${den}]]: multiply the numerator. ${count} × ${n} = ${count * n}, so the total is [[${count * n}/${den}]].`,
          `Divide to find the wholes: ${count * n} ÷ ${den} = ${Math.floor((count * n) / den)} remainder ${(count * n) % den}.`,
          `So [[${count * n}/${den}]] = ${mixedText(count * n, den)}.`,
        ),
      );
    });
  },
};

/** Four different numbers whose sizes differ by at least `gap`. */
function spread(terms: Term[], gap: number): boolean {
  const v = terms.map((t) => t.value.n / t.value.d).sort((a, b) => a - b);
  return v.every((x, i) => i === 0 || x - v[i - 1] >= gap - 1e-9);
}

export const orderFdp: ReasoningType = {
  id: 'r-order-fdp',
  label: 'Ordering fractions, decimals and percentages',
  topic: 'fractions',
  generate(rng, d) {
    const terms = retry(() => {
      let t: Term[];
      if (d === 1) {
        // Halves, quarters, fifths and tenths with decimals: [[1/4]], 0.3, [[1/2]], 0.45.
        const fs = rng.shuffle(properFractions([2, 4, 5, 10])).slice(0, 2).map(([n, den]) => frac(n, den));
        const ds = [rat(rng.int(1, 9), 10), rat(rng.int(11, 99), 100)].map(dec);
        t = [...fs, ...ds];
        if (!spread(t, 0.03)) return undefined;
      } else if (d === 2) {
        // Different denominators with a decimal and a percentage: [[2/3]], 0.6, 65%, [[5/8]].
        const [n1, d1] = someFraction(rng, [3, 6, 8, 12]);
        const [n2, d2] = someFraction(rng, [5, 20, 25]);
        const centre = Math.round((100 * n1) / d1);
        const decimal = rat(Math.min(Math.max(centre + rng.int(-12, 12), 1), 99), 100);
        const percent = Math.min(Math.max(centre + rng.int(-12, 12), 1), 99);
        t = [frac(n1, d1), frac(n2, d2), dec(decimal), pct(percent)];
        if (!spread(t, 0.01)) return undefined;
      } else {
        // Between 1 and 3: [[1 3/4]], [[7/5]], 1.6, [[13/8]].
        const [n1, d1] = rng.pick(properFractions([3, 4, 5, 8]));
        const w = rng.int(1, 2);
        const [n2, d2] = rng.pick(properFractions([4, 5, 6, 8, 10]));
        const [n3, d3] = rng.pick(properFractions([2, 3, 4, 5]));
        const w2 = rng.int(1, 2);
        const w3 = rng.int(1, 2);
        t = [mixed(w, n1, d1), frac(w2 * d2 + n2, d2), frac(w3 * d3 + n3, d3), dec(rat(rng.int(1, 2) * 100 + rng.int(1, 99), 100))];
        if (!spread(t, 0.02)) return undefined;
      }
      return t;
    });
    const largest = rng.chance(0.3);
    const { input, answer } = ordering(
      rng,
      terms.map((t) => ({ text: t.text, value: (largest ? -1 : 1) * (t.value.n / t.value.d) })),
      largest ? 'largest' : 'smallest',
    );
    const sorted = [...terms].sort((x, y) => (largest ? -1 : 1) * cmp(x.value, y.value));
    const changed = terms.filter((t) => t.text !== asDecimal(t.value)).map((t) => `${t.text} = ${asDecimal(t.value)}`);
    return draft(
      [text(`Write these numbers in order, starting with the **${largest ? 'largest' : 'smallest'}**.`)],
      input,
      answer,
      steps(
        `Change them all to decimals (for a fraction, divide the top by the bottom): ${changed.join(', ')}.`,
        `As decimals, ${largest ? 'largest' : 'smallest'} first: ${sorted.map((t) => asDecimal(t.value)).join(largest ? ' > ' : ' < ')}.`,
        `So the order is **${sorted.map((t) => t.text).join(', ')}**.`,
      ),
    );
  },
};
