// Fractions, decimals and percentages in context.
import { rat, type Rational } from '../../math/rational';
import { gcd, lcm, retry } from '../build';
import type { Rng } from '../rng';
import type { ReasoningDraft, ReasoningType } from '../types';
import { choices, draft, fmt, money, moneyBox, NAMES, number, nums, ordering, penceAnswer, steps, text, twoNames } from './helpers';

const frac = (n: number, d: number) => `[[${n}/${d}]]`;
/** A fraction in its simplest form. */
const simple = (n: number, d: number) => frac(n / gcd(n, d), d / gcd(n, d));
/** Whole pounds as "£12", other amounts as money: "£12.50", "85p". */
const pounds = (pence: number) => (pence % 100 === 0 ? `£${fmt(pence / 100)}` : money(pence));
/** A top number for a fraction with this bottom number, in its simplest form. */
const topFor = (rng: Rng, den: number) =>
  retry(() => {
    const n = rng.int(1, den - 1);
    return gcd(n, den) === 1 ? n : undefined;
  });
/** A total between lo and hi that is a multiple of every number in `of`. */
const multipleIn = (rng: Rng, lo: number, hi: number, ...of: number[]) => {
  const m = of.reduce(lcm, 1);
  return Math.ceil(lo / m) <= Math.floor(hi / m) ? m * rng.int(Math.ceil(lo / m), Math.floor(hi / m)) : undefined;
};
const isAre = (n: number) => (n === 1 ? 'is' : 'are');
/** Each line of a solution ends with a full stop. */
const lines = (...parts: string[]) => steps(...parts.map((l) => (/[.?!]\)?$/.test(l) ? l : `${l}.`)));

export const shadedFraction: ReasoningType = {
  id: 'r-shaded',
  label: 'Fractions of shapes',
  topic: 'fractions',
  generate(rng, d) {
    const [cols, rows] =
      d === 2 ? rng.pick([[5, 4], [4, 5], [10, 2], [5, 5], [10, 5], [5, 2]]) : rng.pick([[4, 3], [4, 2], [3, 3], [5, 2], [6, 2], [4, 4], [5, 3], [6, 3]]);
    const cells = cols * rows;
    const k = retry(() => {
      const count = rng.int(1, cells - 1);
      return d === 2 && (count * 100) % cells !== 0 ? undefined : count;
    });
    const shaded = rng.shuffle(Array.from({ length: cells }, (_, i) => i)).slice(0, k).sort((a, b) => a - b);
    const grid = { b: 'grid' as const, cols, rows, shaded };
    if (d === 2) {
      const m = 100 / cells;
      return draft(
        [text('What **percentage** of this shape is shaded?'), grid],
        number({ suffix: '%' }),
        nums(k * m),
        lines(
          `${k} of the ${cells} equal squares ${isAre(k)} shaded: ${frac(k, cells)}`,
          `Per cent means "out of 100", so multiply the top and bottom by ${m}: ${frac(k * m, 100)}`,
          `${frac(k * m, 100)} is **${k * m}%**`,
        ),
      );
    }
    const part = d === 3 ? cells - k : k;
    const what = d === 3 ? 'not shaded' : 'shaded';
    const count =
      d === 3
        ? `The shape has ${cells} equal squares. ${k} ${isAre(k)} shaded, so ${cells} − ${k} = ${part} ${isAre(part)} not shaded`
        : `The shape has ${cells} equal squares and ${k} of them ${isAre(k)} shaded`;
    const g = gcd(part, cells);
    const explain =
      g === 1
        ? lines(count, `So **${frac(part, cells)}** of the shape is ${what}`)
        : lines(count, `So ${frac(part, cells)} of the shape is ${what}`, `Divide the top and bottom by ${g} to write it in its simplest form: **${simple(part, cells)}**`);
    return draft(
      [text(d === 3 ? 'What fraction of this shape is **not** shaded?' : 'What fraction of this shape is shaded?'), grid],
      { kind: 'fraction' },
      nums(rat(part, cells)),
      explain,
    );
  },
};

export const compareFractions: ReasoningType = {
  id: 'r-compare-fractions',
  label: 'Comparing fractions',
  topic: 'fractions',
  generate(rng, d) {
    if (d === 1) {
      return retry(() => {
        const den = rng.pick([3, 4, 5, 6, 8, 10]);
        const num = topFor(rng, den);
        const k = rng.int(2, 5);
        const right = frac(num * k, den * k);
        const wrong = [frac(num * k + 1, den * k), frac(num + k, den + k), frac(num * k, den * k + k)].filter((w) => w !== right);
        const { input, answer } = choices(rng, [right], wrong);
        return draft(
          [text(`Tick the fraction that is **equivalent** to ${frac(num, den)}.`)],
          input,
          answer,
          lines(
            'Equivalent fractions are equal in value. To make one, multiply the top and the bottom by the same number',
            `${num} × ${k} = ${num * k} and ${den} × ${k} = ${den * k}, so ${frac(num, den)} = **${right}**`,
            `Adding the same number to the top and the bottom, as in ${frac(num + k, den + k)}, does not keep the fraction equal`,
          ),
        );
      });
    }
    if (d === 2) {
      return retry(() => {
        const pool: [number, number][] = [];
        for (const den of [5, 6, 7, 8, 9, 10, 12]) for (let n = 1; n < den; n++) if (gcd(n, den) === 1 && 2 * n !== den) pool.push([n, den]);
        const picked = rng.shuffle(pool).slice(0, 5);
        const bigger = picked.filter(([n, den]) => 2 * n > den);
        if (bigger.length !== 2) return undefined;
        const smaller = picked.filter(([n, den]) => 2 * n < den);
        const { input, answer } = choices(
          rng,
          bigger.map(([n, den]) => frac(n, den)),
          smaller.map(([n, den]) => frac(n, den)),
        );
        return draft(
          [text(`Tick the **two** fractions that are **greater than** ${frac(1, 2)}.`)],
          input,
          answer,
          lines(
            `A fraction is greater than ${frac(1, 2)} when its top number is more than half of its bottom number`,
            ...bigger.map(([n, den]) => `**${frac(n, den)}**: half of ${den} is ${fmt(rat(den, 2))}, and ${n} is more than ${fmt(rat(den, 2))}`),
            'In each of the other fractions the top number is less than half of the bottom number',
          ),
        );
      });
    }
    return retry(() => {
      const pool: [number, number][] = [];
      for (const den of [3, 4, 5, 6, 8, 10, 12]) for (let n = 1; n < den; n++) if (gcd(n, den) === 1) pool.push([n, den]);
      const picked = rng.shuffle(pool).slice(0, 4);
      const values = picked.map(([n, den]) => Math.round((n / den) * 1_000_000));
      // The pupil compares them with a common denominator: keep it one they can reach.
      const common = picked.reduce((m, [, den]) => lcm(m, den), 1);
      if (new Set(values).size !== 4 || common > 60) return undefined;
      const { input, answer } = ordering(
        rng,
        picked.map(([n, den], i) => ({ text: frac(n, den), value: values[i] })),
      );
      const dens = [...new Set(picked.map(([, den]) => den))].sort((x, y) => x - y);
      const inOrder = [...picked].sort((x, y) => x[0] / x[1] - y[0] / y[1]);
      const explain =
        dens.length === 1
          ? lines('These fractions all have the same bottom number, so compare the top numbers', `Smallest first: **${inOrder.map(([n, den]) => frac(n, den)).join(', ')}**`)
          : lines(
              `Give every fraction the same bottom number. ${dens.slice(0, -1).join(', ')} and ${dens.at(-1)} all go into ${common}`,
              picked.map(([n, den]) => (den === common ? `${frac(n, den)} stays the same` : `${frac(n, den)} = ${frac((n * common) / den, common)}`)).join(', '),
              `Now put the top numbers in order, smallest first: **${inOrder.map(([n, den]) => frac(n, den)).join(', ')}**`,
            );
      return draft([text('Write these fractions in order, starting with the **smallest**.')], input, answer, explain);
    });
  },
};

/** A wrong option with the value it stands for, so one that happens to be right can be dropped. */
type Trap = [text: string, value: number];

/** Three wrong options that differ from each other and from the right value. */
function pickTraps(rng: Rng, right: number, traps: Trap[]): string[] | undefined {
  const usable = [...new Map(traps.filter(([, v]) => Math.abs(v - right) > 1e-9).map((t) => [t[0], t])).keys()];
  return usable.length < 3 ? undefined : rng.shuffle(usable).slice(0, 3);
}

/** How a fraction becomes hundredths: "[[7/20]] = [[35/100]] (multiply the top and bottom by 5)". */
const asHundredths = (n: number, den: number) => `${frac(n, den)} = ${frac((n * 100) / den, 100)} (multiply the top and bottom by ${100 / den})`;

/** The steps from a fraction to its decimal; the last one ends at the decimal (in bold when it is the answer). */
function decimalSteps(n: number, den: number, bold: boolean): string[] {
  const value = bold ? `**${fmt(rat(n, den))}**` : fmt(rat(n, den));
  if (den === 8) {
    return n === 1
      ? [`${frac(1, 8)} is half of ${frac(1, 4)}, and ${frac(1, 4)} = 0.25`, `0.25 ÷ 2 = ${value}`]
      : [`${frac(1, 8)} is half of ${frac(1, 4)}: 0.25 ÷ 2 = 0.125`, `${frac(n, 8)} is ${n} lots of ${frac(1, 8)}: ${n} × 0.125 = ${value}`];
  }
  if (den === 10) return [`${frac(n, 10)} means ${n} tenths`, `The tenths digit comes straight after the decimal point: ${value}`];
  if (den === 100) return [`${frac(n, 100)} means ${n} hundredths`, `Hundredths fill the two places after the decimal point: ${value}`];
  return [`Change the fraction to hundredths: ${asHundredths(n, den)}`, `${(n * 100) / den} hundredths is ${value}`];
}

export const fdpConvert: ReasoningType = {
  id: 'r-fdp',
  label: 'Fractions, decimals and percentages',
  topic: 'percentages',
  generate(rng, d) {
    return retry((): ReasoningDraft | undefined => {
      if (d === 1) {
        // Decimals and percentages: tenths (0.4 = 40%), small ones (0.07 = 7%) and the rest.
        const p = rng.chance(0.25) ? rng.int(1, 9) * 10 : rng.chance(0.2) ? rng.int(1, 9) : rng.int(11, 99);
        const dec = fmt(rat(p, 100));
        const kind = rng.pick(['percent', 'decimal', 'tick decimal', 'tick percent'] as const);
        const toPercent = [
          'Per cent means "out of 100", so multiply the decimal by 100',
          `${dec} × 100 = ${p}, so ${dec} = **${p}%**`,
          ...(p % 10 === 0 ? [`(${dec} is ${p / 10} tenths, which is ${p} hundredths: ${p}%, not ${p / 10}%.)`] : []),
        ];
        const toDecimal = [
          'Per cent means "out of 100", so divide the percentage by 100',
          `${p} ÷ 100 = **${dec}**`,
          ...(p < 10 ? [`(${p} hundredths needs a zero in the tenths place: ${dec}, not ${fmt(rat(p, 10))}.)`] : []),
        ];
        if (kind === 'percent') return draft([text(`Write **${dec}** as a percentage.`)], number({ suffix: '%' }), nums(p), lines(...toPercent));
        if (kind === 'decimal') return draft([text(`Write **${p}%** as a decimal.`)], number({ decimal: true }), nums(rat(p, 100)), lines(...toDecimal));
        if (kind === 'tick decimal') {
          const { input, answer } = choices(rng, [dec], [fmt(rat(p, 10)), fmt(rat(p, 1000)), fmt(p)]);
          return draft([text(`Which decimal is equal to **${p}%**? Tick one.`)], input, answer, lines(...toDecimal));
        }
        const { input, answer } = choices(rng, [`${p}%`], [`${fmt(rat(p, 10))}%`, `${fmt(p * 10)}%`, `${dec}%`]);
        return draft([text(`Which percentage is equal to **${dec}**? Tick one.`)], input, answer, lines(...toPercent));
      }
      if (d === 2) {
        // A fraction as a decimal or a percentage: halves to fiftieths, and eighths as decimals.
        const den = rng.pick([2, 4, 4, 5, 5, 8, 8, 10, 20, 20, 25, 25, 50, 100]);
        const n = topFor(rng, den);
        const value = rat(n, den);
        const p = (n * 100) / den;
        const f = frac(n, den);
        const dec = fmt(value);
        const kind = den === 8 ? rng.pick(['decimal', 'tick'] as const) : rng.pick(['decimal', 'percent', 'tick'] as const);
        const percentSteps = [
          den === 100 ? 'Per cent means "out of 100", and this fraction is already out of 100' : 'Per cent means "out of 100", so change the fraction to hundredths',
          ...(den === 100 ? [] : [asHundredths(n, den)]),
          `${frac(p, 100)} is **${p}%**`,
        ];
        if (kind === 'decimal') return draft([text(`Write ${f} as a decimal.`)], number({ decimal: true }), nums(value), lines(...decimalSteps(n, den, true)));
        if (kind === 'percent') return draft([text(`Write ${f} as a percentage.`)], number({ suffix: '%' }), nums(p), lines(...percentSteps));
        // "Which of these is equal to …": the right decimal or percentage among likely slips.
        const asDecimal = den === 8 || rng.chance(0.5);
        const joined = Number(`${n}.${den}`); // 3/5 read as 3.5
        const traps: Trap[] = asDecimal
          ? [[fmt(rat(Math.round(joined * 100), 100)), joined], [fmt(rat(n, 10)), n / 10], [fmt(rat(den, 100)), den / 100], [fmt(rat(n * 1000, den * 10000)), n / den / 10], [fmt(rat(n * 10, den)), (n * 10) / den]]
          : [[`${n}%`, n / 100], [`${den}%`, den / 100], [`${n * 10}%`, n / 10], [`${dec}%`, n / den / 100], [`${fmt(rat(p, 10))}%`, p / 1000]];
        const wrong = pickTraps(rng, n / den, traps);
        if (!wrong) return undefined;
        const { input, answer } = choices(rng, [asDecimal ? dec : `${p}%`], wrong);
        return draft([text(`Which of these is equal to ${f}? Tick one.`)], input, answer, lines(...(asDecimal ? decimalSteps(n, den, true) : percentSteps)));
      }
      // To a fraction in its simplest form: from a percentage, from a decimal, or spotting what is equal.
      const kind = rng.pick(['percent', 'percent', 'decimal', 'tick fraction', 'tick two'] as const);
      if (kind === 'tick two') {
        const den = rng.pick([2, 4, 5, 10, 20, 25, 50]);
        const n = topFor(rng, den);
        const p = (n * 100) / den;
        const dec = fmt(rat(n, den));
        const joined = Number(`${n}.${den}`);
        const wrong = pickTraps(rng, n / den, [
          [`${dec}%`, n / den / 100], [fmt(rat(p, 10)), p / 10], [`${fmt(rat(p, 10))}%`, p / 1000], [fmt(rat(Math.round(joined * 100), 100)), joined],
          [`${den}%`, den / 100], [fmt(rat(n, 10)), n / 10], [`${n * 10}%`, n / 10], [fmt(rat(p, 1000)), p / 1000],
        ]);
        if (!wrong) return undefined;
        const { input, answer } = choices(rng, [dec, `${p}%`], wrong);
        return draft(
          [text(`Tick the **two** that are equal to ${frac(n, den)}.`)],
          input,
          answer,
          lines(`Change the fraction to hundredths: ${asHundredths(n, den)}`, `${p} hundredths is the decimal **${dec}**`, `${p} out of 100 is **${p}%**`),
        );
      }
      if (kind === 'decimal' && rng.chance(0.15)) {
        const n = rng.pick([1, 3, 5, 7]);
        const dec = fmt(rat(n, 8));
        return draft(
          [text(`Write **${dec}** as a fraction.`)],
          { kind: 'fraction' },
          nums(rat(n, 8)),
          n === 1
            ? lines(`${frac(1, 4)} = 0.25, and 0.125 is half of 0.25`, `Half of ${frac(1, 4)} is **${frac(1, 8)}**`)
            : lines(`0.125 is half of 0.25, so 0.125 = ${frac(1, 8)}`, `${dec} = ${n} × 0.125, so ${dec} = **${frac(n, 8)}**`),
        );
      }
      const p = retry(() => {
        const x = rng.int(2, 98);
        return gcd(x, 100) > 1 ? x : undefined; // so there is something to simplify
      });
      const g = gcd(p, 100);
      const right = simple(p, 100);
      const dec = fmt(rat(p, 100));
      const fromPercent = [`Per cent means "out of 100", so ${p}% = ${frac(p, 100)}`, `Divide the top and bottom by ${g} to write it in its simplest form: **${right}**`];
      const fromDecimal =
        p % 10 === 0
          ? [`${dec} is ${p / 10} tenths: ${frac(p / 10, 10)}`, gcd(p / 10, 10) === 1 ? `This cannot be made simpler, so the answer is **${right}**` : `Divide the top and bottom by ${gcd(p / 10, 10)} to write it in its simplest form: **${right}**`]
          : [`${dec} is ${p} hundredths: ${frac(p, 100)}`, `Divide the top and bottom by ${g} to write it in its simplest form: **${right}**`];
      if (kind === 'percent') return draft([text(`Write **${p}%** as a fraction.`)], { kind: 'fraction' }, nums(rat(p, 100)), lines(...fromPercent));
      if (kind === 'decimal') return draft([text(`Write **${dec}** as a fraction.`)], { kind: 'fraction' }, nums(rat(p, 100)), lines(...fromDecimal));
      const usePercent = rng.chance(0.5);
      const [a, b] = [p / g, 100 / g];
      const candidates: Rational[] = [rat(1, p), rat(p, 10), rat(p, 1000), rat(a + 1, b), rat(a, b + 1), rat(a, b * 10)];
      const wrong = pickTraps(rng, p / 100, candidates.filter((r) => r.d !== 1).map((r): Trap => [frac(r.n, r.d), r.n / r.d]));
      if (!wrong) return undefined;
      const { input, answer } = choices(rng, [right], wrong);
      return draft([text(`Which fraction is equal to **${usePercent ? `${p}%` : dec}**? Tick one.`)], input, answer, lines(...(usePercent ? fromPercent : fromDecimal)));
    });
  },
};

/**
 * Finding p% of an amount without a calculator, from 50%, 25%, 10% and 5%. `show` prints an
 * amount in the question's unit; the amount the steps end at is printed as `last`.
 */
function percentSteps(p: number, total: number, show: (v: Rational) => string, last?: string): string[] {
  const part = (num: number, den: number) => show(rat(total * num, den));
  const whole = show(rat(total));
  const value = last ?? part(p, 100);
  if (p === 50) return ['50% is the same as one half', `${whole} ÷ 2 = ${value}`];
  if (p === 25) return ['25% is the same as one quarter', `${whole} ÷ 4 = ${value}`];
  if (p === 10) return ['10% is the same as one tenth', `${whole} ÷ 10 = ${value}`];
  if (p === 75) return [`25% is one quarter: ${whole} ÷ 4 = ${part(1, 4)}`, `75% is three quarters: 3 × ${part(1, 4)} = ${value}`];
  const tenth = `10% is one tenth: ${whole} ÷ 10 = ${part(1, 10)}`;
  if (p % 10 === 0) return [tenth, `${p}% is ${p / 10} lots of 10%: ${p / 10} × ${part(1, 10)} = ${value}`];
  if (p === 5) return [tenth, `5% is half of 10%: ${part(1, 10)} ÷ 2 = ${value}`];
  const half = `5% is half of 10%: ${part(1, 10)} ÷ 2 = ${part(1, 20)}`;
  const tens = Math.floor(p / 10);
  return [
    tenth,
    half,
    tens === 1
      ? `15% is 10% and 5% together: ${part(1, 10)} + ${part(1, 20)} = ${value}`
      : `${p}% is ${tens} lots of 10% and one 5%: ${tens} × ${part(1, 10)} + ${part(1, 20)} = ${value}`,
  ];
}

/** An amount of money given in pounds, which may have pence. */
const showPounds = (v: Rational) => pounds(Math.round((v.n * 100) / v.d));

/** How a quantity is printed in a question: 240 · £240 · 240 ml. */
type Unit = 'count' | 'money' | 'ml' | 'cm' | 'km' | 'litres';
const amount = (n: number, unit: Unit = 'count') => (unit === 'money' ? `£${fmt(n)}` : unit === 'count' ? fmt(n) : `${fmt(n)} ${unit}`);

/** A percentage of an amount: the story, what is counted, and totals that are sensible for it. */
interface PercentStory {
  say: (t: string, p: string, name: string) => string;
  /** After the answer box: "children", "pages". Money has a £ box instead. */
  suffix: string;
  lo: number;
  hi: number;
  step: number;
  unit?: Unit;
}

const PERCENT_OF: PercentStory[] = [
  { say: (t, p) => `There are ${t} children in a school. ${p} of them walk to school.\nHow many children walk to school?`, suffix: 'children', lo: 80, hi: 800, step: 20 },
  { say: (t, p) => `A library has ${t} books. ${p} of the books are story books.\nHow many story books does the library have?`, suffix: 'story books', lo: 200, hi: 3000, step: 100 },
  { say: (t, p) => `A car park has ${t} spaces. ${p} of the spaces are empty.\nHow many spaces are empty?`, suffix: 'spaces', lo: 40, hi: 600, step: 20 },
  { say: (t, p) => `A cinema has ${t} seats. For one film, ${p} of the seats are sold.\nHow many seats are sold?`, suffix: 'seats', lo: 100, hi: 500, step: 20 },
  { say: (t, p, n) => `${n} is reading a book with ${t} pages. So far, ${n} has read ${p} of the book.\nHow many pages has ${n} read?`, suffix: 'pages', lo: 80, hi: 400, step: 20 },
  { say: (t, p, n) => `${n} needs ${t} to buy a tablet. ${n} has saved ${p} of the money.\nHow much money has ${n} saved?`, suffix: '', lo: 60, hi: 300, step: 20, unit: 'money' },
  { say: (t, p) => `${t} people watch a football match. ${p} of them support the home team.\nHow many people support the home team?`, suffix: 'people', lo: 400, hi: 6000, step: 200 },
  { say: (t, p) => `A farmer has ${t} sheep. ${p} of the sheep are lambs.\nHow many lambs does the farmer have?`, suffix: 'lambs', lo: 40, hi: 400, step: 20 },
  { say: (t, p) => `A bottle holds ${t} of water when it is full. Now it is ${p} full.\nHow much water is in the bottle?`, suffix: 'ml', lo: 200, hi: 1000, step: 50, unit: 'ml' },
  { say: (t, p) => `A baker makes ${t} loaves in a day. ${p} of them are brown loaves.\nHow many brown loaves does the baker make?`, suffix: 'brown loaves', lo: 60, hi: 400, step: 20 },
  { say: (t, p) => `There are ${t} houses in a village. ${p} of the houses have solar panels.\nHow many houses have solar panels?`, suffix: 'houses', lo: 100, hi: 900, step: 20 },
  { say: (t, p) => `A wood has ${t} trees. ${p} of the trees are oak trees.\nHow many oak trees are in the wood?`, suffix: 'oak trees', lo: 200, hi: 1600, step: 40 },
];

/** A percentage taken off or added on: the answer is what is left, or the new amount. */
interface ChangeStory extends PercentStory {
  up?: boolean;
  /** After the answer in the solution: "apples left". */
  after?: string;
  percents?: number[];
}

/** Things in a sale and their usual price range, in pounds (multiples of 5). */
const SALE_ITEMS: [string, number, number][] = [
  ['coat', 30, 120],
  ['tent', 60, 300],
  ['bike', 100, 400],
  ['scooter', 40, 150],
  ['guitar', 60, 250],
  ['pair of trainers', 30, 90],
  ['tablet', 80, 300],
  ['skateboard', 30, 80],
];

const MONEY_PERCENTS = [5, 10, 15, 20, 25, 30, 40];
const COUNT_PERCENTS = [10, 15, 20, 25, 30, 35, 40, 45, 60, 70, 75];

const saleStory = ([item, lo, hi]: [string, number, number]): ChangeStory => ({
  say: (t, p) => `A ${item} costs ${t}. In a sale, the price is reduced by ${p}.\nWhat is the sale price?`, suffix: '', lo, hi, step: 5, unit: 'money',
});

const PERCENT_CHANGE: ChangeStory[] = [
  { say: (t, p) => `It costs ${t} a year to join a swimming club. Next year the price will go up by ${p}.\nWhat will the new price be?`, suffix: '', lo: 40, hi: 200, step: 5, unit: 'money', up: true, percents: [5, 10, 15, 20, 25] },
  { say: (t, p) => `A train ticket costs ${t}. The price of the ticket is increased by ${p}.\nWhat is the new price of the ticket?`, suffix: '', lo: 20, hi: 160, step: 5, unit: 'money', up: true, percents: [5, 10, 15, 20, 25] },
  { say: (t, p) => `A family holiday costs ${t}. The family pays a deposit of ${p} of the cost.\nHow much is left to pay?`, suffix: '', lo: 400, hi: 2400, step: 100, unit: 'money', after: 'left to pay' },
  { say: (t, p, n) => `${n} has ${t}. ${n} spends ${p} of the money on a present.\nHow much money does ${n} have left?`, suffix: '', lo: 20, hi: 90, step: 5, unit: 'money', after: 'left' },
  { say: (t, p) => `A market stall has ${t} apples. ${p} of them are sold in the morning.\nHow many apples are left?`, suffix: 'apples', lo: 80, hi: 400, step: 20, after: 'apples left' },
  {
    say: (t, p) => `There are ${t} pupils in a school. ${p} of the pupils bring a packed lunch. The rest have a school dinner.\nHow many pupils have a school dinner?`,
    suffix: 'pupils', lo: 120, hi: 600, step: 20, after: 'pupils have a school dinner',
  },
  { say: (t, p) => `A water tank holds ${t}. ${p} of the water is used to water a garden.\nHow much water is left in the tank?`, suffix: 'litres', lo: 100, hi: 800, step: 20, unit: 'litres', after: 'litres left' },
  { say: (t, p, n) => `${n} has a book with ${t} pages. ${n} has read ${p} of it.\nHow many pages does ${n} still have to read?`, suffix: 'pages', lo: 80, hi: 400, step: 20, after: 'pages still to read' },
  { say: (t, p) => `A sunflower is ${t} tall. In one month its height increases by ${p}.\nHow tall is the sunflower now?`, suffix: 'cm', lo: 40, hi: 160, step: 20, unit: 'cm', up: true, after: 'cm', percents: [10, 15, 20, 25, 30, 40, 50] },
  { say: (t, p) => `${t} runners start a fun run. ${p} of them stop before the end.\nHow many runners finish the run?`, suffix: 'runners', lo: 100, hi: 600, step: 20, after: 'runners finish', percents: [5, 10, 15, 20, 25, 30] },
];

/** One amount as a percentage of another: the story and the totals it can have. */
interface OutOfStory {
  say: (s: string, n: string, name: string) => string;
  totals: number[];
  money?: boolean;
  /** The question asks about the rest: the ones that are not counted in the story. */
  rest?: string;
}

const PERCENT_OUT_OF: OutOfStory[] = [
  ...['spelling', 'maths', 'science'].map((test): OutOfStory => ({
    say: (s, n, name) => `${name} scores ${s} out of ${n} in a ${test} test.\nWhat percentage is that?`, totals: [20, 25, 50],
  })),
  { say: (s, n) => `There are ${n} children in a class. ${s} of them are girls.\nWhat percentage of the class are girls?`, totals: [20, 25] },
  { say: (s, n) => `A football team plays ${n} matches in a season and wins ${s} of them.\nWhat percentage of its matches does the team win?`, totals: [20, 25, 50] },
  { say: (s, n, name) => `${name} takes ${n} shots at a basketball hoop. ${s} of the shots go in.\nWhat percentage of the shots go in?`, totals: [10, 20, 25, 50] },
  { say: (s, n) => `A bag has ${n} marbles. ${s} of the marbles are green.\nWhat percentage of the marbles are green?`, totals: [20, 25, 50] },
  { say: (s, n) => `In a survey, ${s} out of ${n} people say they like swimming.\nWhat percentage of the people is that?`, totals: [200, 300, 400, 500] },
  { say: (s, n, name) => `${name} wants to save ${n} for a new bike. So far, ${name} has saved ${s}.\nWhat percentage of the money has ${name} saved?`, totals: [50, 200, 300], money: true },
  { say: (s, n) => `A car park has ${n} spaces. ${s} of the spaces are being used.\nWhat percentage of the spaces are being used?`, totals: [50, 200, 500] },
  { say: (s, n, name) => `There are ${n} questions in a quiz. ${name} gets ${s} of them wrong.\nWhat percentage of the questions does ${name} get right?`, totals: [20, 25, 50], rest: 'questions are right' },
];

export const percentContext: ReasoningType = {
  id: 'r-percent-context',
  label: 'Percentages in context',
  topic: 'percentages',
  generate(rng, d) {
    const name = rng.pick(NAMES);
    if (d === 1) {
      const story = rng.pick(PERCENT_OF);
      const p = rng.pick([10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90]);
      const total = retry(() => {
        const t = rng.int(story.lo / story.step, story.hi / story.step) * story.step;
        return (t * p) % 100 === 0 ? t : undefined;
      });
      const part = (total * p) / 100;
      const isMoney = story.unit === 'money';
      const last = isMoney ? `**${money(part * 100)}**` : `**${fmt(part)}** ${story.suffix}`;
      return draft(
        [text(story.say(`**${amount(total, story.unit)}**`, `**${p}%**`, name))],
        isMoney ? moneyBox() : number({ suffix: story.suffix }),
        isMoney ? penceAnswer(part * 100) : nums(part),
        lines(...percentSteps(p, total, isMoney ? showPounds : fmt, last)),
      );
    }
    if (d === 2) {
      const story = rng.chance(0.2) ? saleStory(rng.pick(SALE_ITEMS)) : rng.pick(PERCENT_CHANGE); // a sale is one story in five
      const isMoney = story.unit === 'money';
      const p = rng.pick(story.percents ?? (isMoney ? MONEY_PERCENTS : COUNT_PERCENTS));
      const total = retry(() => {
        const t = rng.int(story.lo / story.step, story.hi / story.step) * story.step;
        return (t * p) % 100 === 0 ? t : undefined; // the part is a whole number (whole pounds)
      });
      const part = (total * p) / 100;
      const result = story.up ? total + part : total - part;
      const show = isMoney ? showPounds : fmt;
      const last = isMoney ? `**${money(result * 100)}**` : `**${fmt(result)}**`;
      const sum = `${show(rat(total))} ${story.up ? '+' : '−'} ${show(rat(part))} = ${last}${story.after ? ` ${story.after}` : ''}`;
      return {
        percentChange: story.up ? 'increase' : 'decrease',
        ...draft(
          [text(story.say(`**${amount(total, story.unit)}**`, `**${p}%**`, name))],
          isMoney ? moneyBox() : number({ suffix: story.suffix }),
          isMoney ? penceAnswer(result * 100) : nums(result),
          lines(...percentSteps(p, total, show), story.up ? `Add this on: ${sum}` : `Take this away from the whole amount: ${sum}`),
        ),
      };
    }
    const story = rng.pick(PERCENT_OUT_OF);
    const outOf = rng.pick(story.totals);
    const unit = outOf > 100 ? outOf / 100 : 1;
    const counted = unit * (story.rest ? rng.int(1, Math.floor(outOf / unit / 2)) : rng.int(Math.ceil(outOf / unit / 4), outOf / unit - 1));
    const score = story.rest ? outOf - counted : counted;
    const percent = (score * 100) / outOf;
    const show = (v: number) => `**${story.money ? `£${fmt(v)}` : fmt(v)}**`;
    return draft(
      [text(story.say(show(counted), show(outOf), name))],
      number({ suffix: '%' }),
      nums(percent),
      lines(
        story.rest ? `${outOf} − ${counted} = ${score} ${story.rest}. As a fraction of them all: ${frac(score, outOf)}` : `Write it as a fraction: ${score} out of ${outOf} is ${frac(score, outOf)}`,
        outOf < 100
          ? `Per cent means "out of 100", so multiply the top and bottom by ${100 / outOf}: ${frac(percent, 100)}`
          : `Per cent means "out of 100", so divide the top and bottom by ${outOf / 100}: ${frac(percent, 100)}`,
        `${frac(percent, 100)} is **${percent}%**`,
      ),
    );
  },
};

/** "40 ÷ 5 = 8 and 2 × 8 = 16", or "40 ÷ 4 = 10" for a unit fraction. */
function fractionOf(num: number, den: number, total: number, show: (v: number) => string = fmt, last?: string): string {
  const value = last ?? show((total * num) / den);
  return num === 1 ? `${show(total)} ÷ ${den} = ${value}` : `${show(total)} ÷ ${den} = ${show(total / den)} and ${num} × ${show(total / den)} = ${value}`;
}

/** A fraction of an amount: the story, what is counted, and sensible totals. */
interface FractionStory {
  say: (t: string, f: string, name: string, other: string) => string;
  suffix: string;
  lo: number;
  hi: number;
  unit?: Unit;
  /** The total is a multiple of this as well as of the denominator (round numbers of millilitres). */
  round?: number;
  /** After the answer in the solution, when it is not the suffix: "pages left". */
  after?: string;
}

const classStory = (pet: string): FractionStory => ({
  say: (t, f) => `There are ${t} children in a class. ${f} of them have ${pet}.\nHow many children have ${pet}?`, suffix: 'children', lo: 20, hi: 34,
});

const FRACTION_OF: FractionStory[] = [
  { say: (t, f) => `A baker makes ${t} cakes. ${f} of them are chocolate cakes.\nHow many chocolate cakes does the baker make?`, suffix: 'chocolate cakes', lo: 24, hi: 120, round: 4 },
  { say: (t, f, n) => `${n} is reading a book that has ${t} pages. ${n} has read ${f} of the pages.\nHow many pages has ${n} read?`, suffix: 'pages', lo: 60, hi: 240 },
  { say: (t, f) => `There are ${t} cars in a car park. ${f} of the cars are silver.\nHow many silver cars are there?`, suffix: 'silver cars', lo: 24, hi: 150 },
  { say: (t, f, n) => `${n} makes a necklace with ${t} beads. ${f} of the beads are blue.\nHow many blue beads are in the necklace?`, suffix: 'blue beads', lo: 24, hi: 96 },
  { say: (t, f, n) => `${n} has ${t}. ${n} spends ${f} of the money on a book.\nHow much does the book cost?`, suffix: '', lo: 12, hi: 60, unit: 'money' },
  { say: (t, f, n) => `A cycle ride is ${t} long. By lunchtime, ${n} has cycled ${f} of the way.\nHow far has ${n} cycled?`, suffix: 'km', lo: 24, hi: 90, unit: 'km' },
  { say: (t, f) => `A farmer collects ${t} eggs. ${f} of the eggs are brown.\nHow many brown eggs are there?`, suffix: 'brown eggs', lo: 30, hi: 180, round: 6 },
  { say: (t, f) => `A school play lasts ${t} minutes. The first act takes up ${f} of the play.\nHow many minutes long is the first act?`, suffix: 'minutes', lo: 40, hi: 120, round: 5 },
  { say: (t, f) => `A jug holds ${t} of water when it is full. Now it is ${f} full.\nHow much water is in the jug?`, suffix: 'ml', lo: 400, hi: 2000, unit: 'ml', round: 50 },
  { say: (t, f) => `${t} people are on a train. ${f} of them get off at the first station.\nHow many people get off at the first station?`, suffix: 'people', lo: 60, hi: 480, round: 20 },
  { say: (t, f) => `A garden has ${t} flowers. ${f} of the flowers are roses.\nHow many roses are in the garden?`, suffix: 'roses', lo: 24, hi: 120 },
];

const FRACTION_LEFT: FractionStory[] = [
  { say: (t, f, n) => `${n} has ${t}. ${n} spends ${f} of it.\nHow much money does ${n} have left?`, suffix: '', lo: 10, hi: 120, unit: 'money', after: 'left' },
  { say: (t, f, n) => `A piece of ribbon is ${t} long. ${n} cuts off ${f} of it.\nHow long is the piece that is left?`, suffix: 'cm', lo: 40, hi: 200, unit: 'cm', after: 'cm left' },
  { say: (t, f) => `There are ${t} children in a school hall. ${f} of them are boys.\nHow many girls are in the hall?`, suffix: 'girls', lo: 60, hi: 300, round: 10 },
  { say: (t, f, n) => `A book has ${t} pages. ${n} reads ${f} of the book on Monday.\nHow many pages are left to read?`, suffix: 'pages', lo: 80, hi: 320, after: 'pages left' },
  { say: (t, f) => `A water tank holds ${t}. ${f} of the water is used.\nHow much water is left in the tank?`, suffix: 'litres', lo: 120, hi: 900, unit: 'litres', round: 10, after: 'litres left' },
  { say: (t, f) => `A bakery makes ${t} loaves. By lunchtime, ${f} of them have been sold.\nHow many loaves are left?`, suffix: 'loaves', lo: 60, hi: 360, round: 12, after: 'loaves left' },
  {
    say: (t, f) => `A lorry driver has a journey of ${t}. The driver stops for a break after ${f} of the journey.\nHow much further does the driver have to go?`,
    suffix: 'km', lo: 120, hi: 480, unit: 'km', round: 10, after: 'km still to go',
  },
  { say: (t, f, n) => `A film lasts ${t} minutes. ${n} has watched ${f} of it.\nHow many minutes of the film are left?`, suffix: 'minutes', lo: 80, hi: 160, round: 5, after: 'minutes left' },
  { say: (t, f) => `A farmer has ${t} sheep. ${f} of the sheep are in the barn. The rest are in the field.\nHow many sheep are in the field?`, suffix: 'sheep', lo: 40, hi: 240, after: 'sheep in the field' },
  {
    say: (t, f, n, o) => `${t} children vote for a class captain. ${f} of them vote for ${n}. The rest vote for ${o}.\nHow many children vote for ${o}?`,
    suffix: 'children', lo: 20, hi: 34, after: 'children',
  },
  { say: (t, f) => `A box holds ${t} apples. ${f} of the apples are red and the rest are green.\nHow many green apples are in the box?`, suffix: 'green apples', lo: 24, hi: 120, round: 12 },
];

/** Two fractions of an amount, and the rest. */
interface RestStory {
  say: (t: string, f1: string, f2: string, name: string) => string;
  suffix: string;
  lo: number;
  hi: number;
  money?: boolean;
  after?: string;
}

const FRACTION_REST: RestStory[] = [
  { say: (t, a, b) => `A bag has ${t} sweets. ${a} of them are red and ${b} are green. The rest are yellow.\nHow many sweets are yellow?`, suffix: 'sweets', lo: 24, hi: 120, after: 'yellow sweets' },
  {
    say: (t, a, b) => `${t} children each choose a sport. ${a} of them choose football and ${b} choose swimming. The rest choose tennis.\nHow many children choose tennis?`,
    suffix: 'children', lo: 24, hi: 180, after: 'children choose tennis',
  },
  { say: (t, a, b) => `A garden centre has ${t} plants. ${a} of the plants are roses and ${b} are tulips. The rest are daisies.\nHow many daisies are there?`, suffix: 'daisies', lo: 60, hi: 480 },
  {
    say: (t, a, b, n) => `${n} has ${t} of birthday money. ${n} spends ${a} of it on a game and ${b} of it on a book.\nHow much money does ${n} have left?`,
    suffix: '', lo: 24, hi: 120, money: true, after: 'left',
  },
  { say: (t, a, b) => `A box holds ${t} crayons. ${a} of the crayons are red, ${b} are blue and the rest are green.\nHow many green crayons are in the box?`, suffix: 'green crayons', lo: 24, hi: 96 },
  { say: (t, a, b) => `There are ${t} vehicles in a car park. ${a} of them are vans and ${b} are motorbikes. The rest are cars.\nHow many cars are in the car park?`, suffix: 'cars', lo: 60, hi: 240 },
  {
    say: (t, a, b) => `In a survey, ${t} people choose their favourite pet. ${a} choose a dog and ${b} choose a cat. The rest choose a rabbit.\nHow many people choose a rabbit?`,
    suffix: 'people', lo: 60, hi: 360, after: 'people choose a rabbit',
  },
  {
    say: (t, a, b, n) => `A book has ${t} pages. ${n} reads ${a} of the book on Saturday and ${b} of the book on Sunday.\nHow many pages does ${n} still have to read?`,
    suffix: 'pages', lo: 60, hi: 360, after: 'pages still to read',
  },
  { say: (t, a, b) => `A farm has ${t} animals. ${a} of the animals are cows and ${b} are sheep. The rest are goats.\nHow many goats are on the farm?`, suffix: 'goats', lo: 40, hi: 240 },
  {
    say: (t, a, b) => `At a cake sale there are ${t} cakes. ${a} of the cakes are chocolate, ${b} are lemon and the rest are vanilla.\nHow many vanilla cakes are there?`,
    suffix: 'vanilla cakes', lo: 24, hi: 120,
  },
];

/** A fraction is known and so is what is left: find the whole. */
const FRACTION_WHOLE: { say: (f: string, r: string, name: string) => string; suffix: string; lo: number; hi: number; money?: boolean; round?: number }[] = [
  { say: (f, r) => `${f} of the children in a class walk to school. The other ${r} children come by bus.\nHow many children are in the class?`, suffix: 'children', lo: 20, hi: 35 },
  { say: (f, r, n) => `${n} has read ${f} of a book. There are ${r} pages left to read.\nHow many pages does the book have?`, suffix: 'pages', lo: 60, hi: 300 },
  { say: (f, r) => `${f} of the seats on a bus are taken. The other ${r} seats are empty.\nHow many seats does the bus have?`, suffix: 'seats', lo: 30, hi: 80 },
  { say: (f, r, n) => `${n} spends ${f} of some money on a present. ${n} has ${r} left.\nHow much money did ${n} have at the start?`, suffix: '', lo: 15, hi: 90, money: true },
  { say: (f, r) => `${f} of the beads on a necklace are red. The other ${r} beads are white.\nHow many beads are on the necklace?`, suffix: 'beads', lo: 24, hi: 96 },
  { say: (f, r) => `A lorry has used ${f} of the fuel in its tank. There are ${r} litres left.\nHow many litres does the tank hold when it is full?`, suffix: 'litres', lo: 60, hi: 400, round: 10 },
];

export const fractionContext: ReasoningType = {
  id: 'r-fraction-context',
  label: 'Fractions of amounts in context',
  topic: 'fractions',
  generate(rng, d) {
    return retry((): ReasoningDraft | undefined => {
      const [name, other] = twoNames(rng);
      if (d < 3) {
        const story = d === 2 ? rng.pick(FRACTION_LEFT) : rng.chance(0.1) ? classStory(rng.pick(['a dog', 'a cat', 'a bike', 'a brother'])) : rng.pick(FRACTION_OF);
        const den = rng.pick(d === 1 ? [3, 4, 5, 6, 8, 10, 7, 9] : [3, 4, 5, 6, 8, 10]);
        const num = topFor(rng, den);
        const total = multipleIn(rng, story.lo, story.hi, den, story.round ?? 1);
        if (!total) return undefined;
        const isMoney = story.unit === 'money';
        const show = isMoney ? (v: number) => `£${fmt(v)}` : fmt;
        const part = (total * num) / den;
        const value = d === 1 ? part : total - part;
        const last = isMoney ? `**${money(value * 100)}**` : `**${fmt(value)}**`;
        const after = story.after ?? story.suffix;
        const f = frac(num, den);
        const body = [text(story.say(`**${amount(total, story.unit)}**`, f, name, other))];
        const input = isMoney ? moneyBox() : number({ suffix: story.suffix });
        const answer = isMoney ? penceAnswer(value * 100) : nums(value);
        if (d === 1) {
          return draft(
            body,
            input,
            answer,
            num === 1
              ? lines(`To find ${f} of an amount, divide it by ${den}`, `${show(total)} ÷ ${den} = ${last}${after ? ` ${after}` : ''}`)
              : lines(
                  `To find ${f} of an amount, divide it by the bottom number, then multiply by the top number`,
                  `${show(total)} ÷ ${den} = ${show(total / den)}`,
                  `${num} × ${show(total / den)} = ${last}${after ? ` ${after}` : ''}`,
                ),
          );
        }
        return draft(
          body,
          input,
          answer,
          lines(
            `Find ${f} of ${show(total)}: ${fractionOf(num, den, total, show)}`,
            `Take this away from the whole amount: ${show(total)} − ${show(part)} = ${last}${after ? ` ${after}` : ''}`,
            `Check: the rest is ${frac(den - num, den)}, and ${frac(den - num, den)} of ${show(total)} is ${show(value)}`,
          ),
        );
      }
      if (rng.chance(0.25)) {
        const story = rng.pick(FRACTION_WHOLE);
        const den = rng.pick([3, 4, 5, 6, 8, 10]);
        const num = topFor(rng, den);
        const total = multipleIn(rng, story.lo, story.hi, den, story.round ?? 1);
        if (!total) return undefined;
        const left = den - num;
        const rest = (total * left) / den;
        if (rest < 2) return undefined;
        const show = story.money ? (v: number) => `£${fmt(v)}` : fmt;
        const last = story.money ? `**${money(total * 100)}**` : `**${fmt(total)}** ${story.suffix}`;
        return draft(
          [text(story.say(frac(num, den), `**${show(rest)}**`, name))],
          story.money ? moneyBox() : number({ suffix: story.suffix }),
          story.money ? penceAnswer(total * 100) : nums(total),
          lines(
            `The whole is ${frac(den, den)}, and ${frac(den, den)} − ${frac(num, den)} = ${frac(left, den)}. So ${frac(left, den)} of the whole is ${show(rest)}`,
            ...(left === 1 ? [] : [`${frac(1, den)} of the whole is ${show(rest)} ÷ ${left} = ${show(rest / left)}`]),
            `The whole is ${den} lots of ${frac(1, den)}: ${den} × ${show(rest / left)} = ${last}`,
          ),
        );
      }
      const story = rng.pick(FRACTION_REST);
      const [a, b] = rng.pick([[2, 3], [2, 5], [3, 4], [4, 5], [3, 6], [4, 6], [5, 10], [4, 8], [2, 8], [3, 5], [2, 6], [4, 10], [3, 9], [2, 10]]);
      const [n1, n2] = [topFor(rng, a), topFor(rng, b)];
      const total = multipleIn(rng, story.lo, story.hi, a, b);
      if (!total || n1 * b + n2 * a >= a * b) return undefined;
      const [first, second] = [(total * n1) / a, (total * n2) / b];
      const rest = total - first - second;
      const show = story.money ? (v: number) => `£${fmt(v)}` : fmt;
      const last = story.money ? `**${money(rest * 100)}**` : `**${fmt(rest)}**`;
      const after = story.after ?? story.suffix;
      return draft(
        [text(story.say(`**${show(total)}**`, frac(n1, a), frac(n2, b), name))],
        story.money ? moneyBox() : number({ suffix: story.suffix }),
        story.money ? penceAnswer(rest * 100) : nums(rest),
        lines(
          `${frac(n1, a)} of ${show(total)}: ${fractionOf(n1, a, total, show)}`,
          `${frac(n2, b)} of ${show(total)}: ${fractionOf(n2, b, total, show)}`,
          `Take both away from the total: ${show(total)} − ${show(first)} − ${show(second)} = ${last} ${after}`,
        ),
      );
    });
  },
};

/** Hundredths as a decimal with two places, so the digits line up: 150 → "1.50". */
const twoPlaces = (h: number) => (h / 100).toFixed(2);
const hundredths = (h: number) => fmt(rat(h, 100));
/** "1 litre", "1.5 litres", "0.48 litres". */
const litres = (h: number) => `${hundredths(h)} ${h === 100 ? 'litre' : 'litres'}`;

/**
 * Two measurements, one with one decimal place and one with two (in hundredths: [least, most]).
 * `a` is the larger one in a subtraction story.
 */
interface DecimalStory {
  say: (a: string, b: string, p: string, q: string) => string;
  unit: string;
  a: [number, number];
  b: [number, number];
  /** Which number has two decimal places. */
  fine: 'a' | 'b';
  /** The larger amounts the story can have, when only some make sense (jug sizes). */
  only?: number[];
}

const DECIMAL_TAKE: DecimalStory[] = [
  { say: (a, b, p) => `A jug holds **${a}** of juice. ${p} pours out **${b}**.\nHow much juice is left in the jug?`, unit: 'litres', a: [100, 300], b: [15, 85], fine: 'b', only: [100, 150, 200, 250, 300] },
  { say: (a, b, p) => `A plank of wood is **${a}** long. ${p} saws off a piece that is **${b}** long.\nHow long is the plank now?`, unit: 'm', a: [150, 400], b: [25, 145], fine: 'b' },
  { say: (a, b, p) => `${p} has **${a}** of ribbon and uses **${b}** to wrap a present.\nHow much ribbon is left?`, unit: 'm', a: [200, 600], b: [35, 195], fine: 'b' },
  { say: (a, b, p) => `A sack holds **${a}** of potatoes. ${p} takes out **${b}**.\nWhat mass of potatoes is left in the sack?`, unit: 'kg', a: [500, 1250], b: [125, 475], fine: 'b' },
  { say: (a, b, p, q) => `${p} runs 100 metres in **${a}**. ${q} runs it in **${b}**.\nHow many seconds faster is ${q}?`, unit: 'seconds', a: [1650, 1980], b: [1405, 1620], fine: 'b' },
  { say: (a, b) => `A young tree was **${b}** tall last year. This year it is **${a}** tall.\nHow much has it grown?`, unit: 'm', a: [120, 290], b: [45, 115], fine: 'b' },
  { say: (a, b, p, q) => `In the long jump, ${p} jumps **${a}** and ${q} jumps **${b}**.\nHow much further does ${p} jump than ${q}?`, unit: 'm', a: [340, 450], b: [255, 335], fine: 'b' },
  { say: (a, b) => `**${a}** of rain fell in April and **${b}** fell in May.\nHow much more rain fell in April than in May?`, unit: 'cm', a: [620, 1280], b: [215, 595], fine: 'b' },
  { say: (a, b) => `A cat weighs **${a}**. Its kitten weighs **${b}**.\nHow much heavier is the cat than the kitten?`, unit: 'kg', a: [350, 590], b: [85, 195], fine: 'b' },
  { say: (a, b, p) => `${p} has a piece of string **${a}** long and cuts off **${b}**.\nHow much string is left?`, unit: 'm', a: [225, 575], b: [40, 190], fine: 'a' },
];

const DECIMAL_ADD: DecimalStory[] = [
  { say: (a, b) => `One parcel weighs **${a}**. Another parcel weighs **${b}**.\nWhat is their total mass?`, unit: 'kg', a: [105, 495], b: [150, 950], fine: 'a' },
  { say: (a, b, p) => `${p} walks **${a}** to the shop and then **${b}** to the park.\nHow far does ${p} walk altogether?`, unit: 'km', a: [35, 295], b: [50, 350], fine: 'a' },
  { say: (a, b) => `A recipe uses **${a}** of milk and **${b}** of water.\nHow much liquid is that altogether?`, unit: 'litres', a: [25, 95], b: [30, 180], fine: 'a' },
  { say: (a, b) => `A table is **${a}** long. A second table is **${b}** long. They are put end to end.\nWhat is the total length of the two tables?`, unit: 'm', a: [105, 195], b: [120, 240], fine: 'a' },
  { say: (a, b, p) => `${p}'s school bag weighs **${a}**. ${p} puts in a book that weighs **${b}**.\nHow much does the bag weigh now?`, unit: 'kg', a: [210, 490], b: [35, 125], fine: 'b' },
  { say: (a, b, p, q) => `In a swimming relay, ${p} swims for **${a}** and ${q} swims for **${b}**.\nWhat is their total time?`, unit: 'seconds', a: [2405, 3995], b: [2510, 3890], fine: 'a' },
  { say: (a, b) => `A puppy weighs **${a}**. In one month it puts on **${b}**.\nHow much does the puppy weigh now?`, unit: 'kg', a: [320, 880], b: [45, 195], fine: 'b' },
  { say: (a, b) => `A plant is **${a}** tall. It grows another **${b}**.\nHow tall is the plant now?`, unit: 'm', a: [40, 160], b: [15, 85], fine: 'b' },
  { say: (a, b, p) => `${p} joins a piece of wood **${a}** long to a piece **${b}** long.\nHow long are the two pieces together?`, unit: 'm', a: [80, 240], b: [35, 185], fine: 'b' },
];

/** A price for one and how many are bought: multiply (or, with `share`, the total is given: divide). */
interface PriceStory {
  say: (price: string, n: number, name: string) => string;
  /** Price of one in pence: least, most, step. */
  price: [number, number, number];
  many: number[];
  share?: boolean;
}

const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

const PRICES: PriceStory[] = [
  { say: (c, n) => `Ribbon costs **${c}** per metre.\nHow much do **${n} metres** of ribbon cost?`, price: [45, 195, 5], many: range(4, 15) },
  { say: (c, n) => `Apples cost **${c}** per kilogram.\nHow much do **${n} kg** of apples cost?`, price: [180, 320, 5], many: range(3, 9) },
  { say: (c, n) => `A pencil costs **${c}**.\nHow much do **${n}** pencils cost?`, price: [18, 45, 1], many: range(6, 12) },
  { say: (c, n) => `A child's bus ticket costs **${c}**.\nHow much do tickets for **${n}** children cost?`, price: [85, 240, 5], many: range(5, 12) },
  { say: (c, n) => `One stamp costs **${c}**.\nHow much does a book of **${n}** stamps cost?`, price: [85, 170, 5], many: [4, 6, 8, 12] },
  { say: (c, n) => `Fabric costs **${c}** per metre.\nHow much do **${n} metres** of fabric cost?`, price: [250, 695, 5], many: range(3, 8) },
  { say: (c, n) => `A cinema ticket costs **${c}**.\nHow much do **${n}** tickets cost?`, price: [450, 895, 5], many: range(3, 9) },
  { say: (c, n, p) => `${p} buys **${n}** cartons of juice. Each carton costs **${c}**.\nHow much does ${p} spend?`, price: [55, 135, 5], many: range(4, 12) },
  { say: (c, n, p) => `${p} buys **${n} kg** of pears and spends **${c}**.\nWhat is the cost of one kilogram of pears?`, price: [150, 320, 1], many: range(2, 6), share: true },
  { say: (c, n) => `A pack of **${n}** yoghurts costs **${c}**.\nHow much does one yoghurt cost?`, price: [35, 75, 1], many: [4, 6, 8, 12], share: true },
  { say: (c, n) => `**${n}** friends share the cost of a taxi equally. The taxi costs **${c}**.\nHow much does each friend pay?`, price: [245, 695, 5], many: range(3, 6), share: true },
  { say: (c, n) => `**${n}** tickets for a school play cost **${c}** altogether.\nHow much does one ticket cost?`, price: [250, 650, 25], many: range(3, 9), share: true },
];

export const decimalContext: ReasoningType = {
  id: 'r-decimal-context',
  label: 'Decimals in context',
  topic: 'decimals',
  generate(rng, d) {
    const [p, q] = twoNames(rng);
    if (d < 3) {
      // One number has one decimal place and the other has two: the pupil has to line them up.
      const story = rng.pick(d === 1 ? DECIMAL_TAKE : DECIMAL_ADD);
      const { a, b } = retry(() => {
        const draw = ([lo, hi]: [number, number], fine: boolean) => (fine ? rng.int(lo, hi) : rng.int(Math.ceil(lo / 10), Math.floor(hi / 10)) * 10);
        const x = story.only ? rng.pick(story.only) : draw(story.a, story.fine === 'a');
        const y = draw(story.b, story.fine === 'b');
        const fine = story.fine === 'a' ? x : y;
        return fine % 10 === 0 || (d === 1 && y >= x - 5) ? undefined : { a: x, b: y };
      });
      const show = (h: number) => (story.unit === 'litres' ? litres(h) : `${hundredths(h)} ${story.unit}`);
      const coarse = story.fine === 'a' ? b : a;
      const result = d === 1 ? a - b : a + b;
      return draft(
        [text(story.say(show(a), show(b), p, q))],
        number({ decimal: true, suffix: story.unit }),
        nums(rat(result, 100)),
        lines(
          `Give both numbers two decimal places so that the digits line up: ${hundredths(coarse)} = ${twoPlaces(coarse)}`,
          `${twoPlaces(a)} ${d === 1 ? '−' : '+'} ${twoPlaces(b)} = **${hundredths(result)}** ${story.unit}`,
        ),
        { kind: 'decimal', left: twoPlaces(a), right: twoPlaces(b), op: d === 1 ? '−' : '+' },
      );
    }
    const story = rng.pick(PRICES);
    const [lo, hi, step] = story.price;
    const each = rng.int(lo / step, hi / step) * step;
    const n = rng.pick(story.many);
    const total = each * n;
    if (story.share) {
      const pence = each < 100;
      return draft(
        [text(story.say(money(total), n, p))],
        pence ? number({ suffix: 'p' }) : moneyBox(),
        pence ? nums(each) : penceAnswer(each),
        lines(
          `Share the total equally: divide by ${n}. It is easier in pence: ${money(total)} = ${fmt(total)}p`,
          pence ? `${fmt(total)}p ÷ ${n} = **${each}p**` : `${fmt(total)}p ÷ ${n} = ${fmt(each)}p`,
          ...(pence ? [] : [`There are 100p in £1, so ${fmt(each)}p = **${money(each)}**`]),
        ),
      );
    }
    return draft(
      [text(story.say(money(each), n, p))],
      moneyBox(),
      penceAnswer(total),
      lines(
        each < 100 ? `Multiply the price of one by ${n}` : `Multiply the price of one by ${n}. It is easier in pence: ${money(each)} = ${fmt(each)}p`,
        `${n} × ${fmt(each)}p = ${fmt(total)}p`,
        `There are 100p in £1, so ${fmt(total)}p = **${money(total)}**`,
      ),
    );
  },
};
