// Problems in context: units of time, rounding large numbers, common multiples, best value,
// and finding every pair of values that fits an equation.
import { rat } from '../../math/rational';
import { gcd, lcm, retry } from '../build';
import type { Rng } from '../rng';
import type { NumberBox, ReasoningDraft, ReasoningType } from '../types';
import { choices, draft, fmt, money, NAMES, number, nums, plural, steps, text, timeBox, twoNames } from './helpers';

const hhmm = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
/** Each line of a solution ends with a full stop. */
const lines = (...parts: string[]) => steps(...parts.map((l) => (/[.?!]\)?$/.test(l) ? l : `${l}.`)));
const range = (lo: number, hi: number) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A larger and a smaller unit of time. */
const TIME_UNITS = [
  { big: 'hours', small: 'minutes', one: 'hour', factor: 60 },
  { big: 'minutes', small: 'seconds', one: 'minute', factor: 60 },
  { big: 'weeks', small: 'days', one: 'week', factor: 7 },
  { big: 'years', small: 'months', one: 'year', factor: 12 },
  { big: 'days', small: 'hours', one: 'day', factor: 24 },
];

/** "2 × 60 = 120, and 120 + 35 = 155" (or "60 + 35 = 95" for one of the larger unit). */
const inSmallUnits = (big: number, small: number, factor: number) =>
  big === 1 ? `${factor} + ${small} = ${factor + small}` : `${big} × ${factor} = ${big * factor}, and ${big * factor} + ${small} = ${big * factor + small}`;

export const timeUnits: ReasoningType = {
  id: 'r-time-units',
  label: 'Converting units of time',
  topic: 'measurement',
  generate(rng, d) {
    const u = rng.pick(TIME_UNITS);
    const fact = `There are ${u.factor} ${u.small} in 1 ${u.one}`;
    if (d === 1) {
      // 3 hours = 180 minutes; [[2 1/2]] years = 30 months; [[3/4]] of an hour = 45 minutes.
      if (u.big === 'hours' && rng.chance(0.25)) {
        const [n, den] = rng.pick([[1, 4], [3, 4], [1, 3], [2, 3], [1, 5], [2, 5], [1, 6], [5, 6], [1, 10], [3, 10]]);
        return draft(
          [text(`How many **minutes** are there in [[${n}/${den}]] of an hour?`)],
          number({ suffix: 'minutes' }),
          nums((60 * n) / den),
          lines(fact, n === 1 ? `[[1/${den}]] of 60 is 60 ÷ ${den} = **${60 / den}** minutes` : `60 ÷ ${den} = ${60 / den}, and ${n} × ${60 / den} = **${(60 * n) / den}** minutes`),
        );
      }
      // The amount in quarters of the larger unit: a whole number, or with a half or a quarter.
      const quarters = u.factor % 4 === 0 && rng.chance(0.15) ? rng.pick([1, 3]) : u.factor % 2 === 0 && rng.chance(0.4) ? 2 : 0;
      const whole = rng.int(quarters ? 1 : 2, u.factor === 60 ? 9 : 12);
      const part = quarters === 2 ? '1/2' : `${quarters}/4`;
      const extra = (u.factor * quarters) / 4;
      const answer = whole * u.factor + extra;
      return draft(
        [text(`How many **${u.small}** are there in **${quarters ? `[[${whole} ${part}]]` : whole} ${u.big}**?`)],
        number({ suffix: u.small }),
        nums(answer),
        quarters
          ? lines(
              whole === 1 ? fact : `${fact}, so ${whole} ${u.big} is ${whole} × ${u.factor} = ${fmt(whole * u.factor)} ${u.small}`,
              `[[${part}]] of ${u.factor} is ${extra}`,
              `${fmt(whole * u.factor)} + ${extra} = **${fmt(answer)}** ${u.small}`,
            )
          : lines(fact, `${whole} × ${u.factor} = **${fmt(answer)}** ${u.small}`),
      );
    }
    if (d === 2) {
      // 200 minutes = 3 hours 20 minutes: two boxes, both at least 2 so the units read right.
      const big = rng.int(2, u.factor === 24 ? 4 : 9);
      const small = rng.int(2, u.factor - 1);
      const total = big * u.factor + small;
      return draft(
        [text(`Write **${fmt(total)} ${u.small}** in ${u.big} and ${u.small}.`)],
        { kind: 'number', boxes: [{ suffix: u.big }, { suffix: u.small }] },
        nums(big, small),
        lines(
          `${fact}, so see how many lots of ${u.factor} fit into ${fmt(total)}`,
          `${big} × ${u.factor} = ${fmt(big * u.factor)} fits, but ${big + 1} × ${u.factor} = ${fmt((big + 1) * u.factor)} is too many. So there are **${big}** ${u.big}`,
          `${fmt(total)} − ${fmt(big * u.factor)} = **${small}** ${u.small} left over`,
        ),
      );
    }
    const [p, q] = twoNames(rng);
    const kind = rng.pick(['films', 'practice', 'ages', 'race'] as const);
    if (kind === 'films') {
      const first = rng.int(1, 2) * 60 + rng.int(5, 55);
      const diff = rng.int(3, 25);
      return draft(
        [text(`${p}'s film lasts **${plural(Math.floor(first / 60), 'hour')} ${plural(first % 60, 'minute')}**. ${q}'s film lasts **${first + diff} minutes**.\nHow many minutes longer is ${q}'s film?`)],
        number({ suffix: 'minutes' }),
        nums(diff),
        lines(
          `There are 60 minutes in 1 hour. Change ${p}'s film to minutes: ${inSmallUnits(Math.floor(first / 60), first % 60, 60)} minutes`,
          `${first + diff} − ${first} = **${diff}** minutes`,
        ),
      );
    }
    if (kind === 'practice') {
      return retry(() => {
        const each = rng.pick([10, 15, 20, 25, 30, 35, 40, 45]);
        const weeks = rng.int(2, 4);
        const total = each * 7 * weeks;
        const [h, m] = [Math.floor(total / 60), total % 60];
        if (h < 2 || m < 2) return undefined;
        return draft(
          [text(`${p} practises the piano for **${each} minutes** every day for **${weeks} weeks**.\nHow long is that altogether, in hours and minutes?`)],
          { kind: 'number', boxes: [{ suffix: 'hours' }, { suffix: 'minutes' }] },
          nums(h, m),
          lines(
            `There are 7 days in 1 week, so ${weeks} weeks is ${weeks} × 7 = ${weeks * 7} days`,
            `${weeks * 7} × ${each} = ${fmt(total)} minutes altogether`,
            `There are 60 minutes in 1 hour: ${h} × 60 = ${fmt(h * 60)}, and ${fmt(total)} − ${fmt(h * 60)} = ${m} left over`,
            `So it is **${h}** hours **${m}** minutes`,
          ),
        );
      });
    }
    if (kind === 'ages') {
      const older = rng.int(9, 11) * 12 + rng.int(1, 11);
      const younger = older - rng.int(14, 40);
      return draft(
        [text(`${p} is **${plural(Math.floor(older / 12), 'year')} ${plural(older % 12, 'month')}** old. ${q} is **${younger} months** old.\nHow many months older is ${p} than ${q}?`)],
        number({ suffix: 'months' }),
        nums(older - younger),
        lines(
          `There are 12 months in 1 year. Change ${p}'s age to months: ${inSmallUnits(Math.floor(older / 12), older % 12, 12)} months`,
          `${older} − ${younger} = **${older - younger}** months`,
        ),
      );
    }
    const slow = rng.int(2, 4) * 60 + rng.int(5, 55);
    const fast = slow - rng.int(3, 30);
    return draft(
      [text(`${p} runs a race in **${plural(Math.floor(slow / 60), 'minute')} ${plural(slow % 60, 'second')}**. ${q} runs the same race in **${fast} seconds**.\nHow many seconds faster is ${q}?`)],
      number({ suffix: 'seconds' }),
      nums(slow - fast),
      lines(
        `There are 60 seconds in 1 minute. Change ${p}'s time to seconds: ${inSmallUnits(Math.floor(slow / 60), slow % 60, 60)} seconds`,
        `${slow} − ${fast} = **${slow - fast}** seconds`,
      ),
    );
  },
};

const roundTo = (n: number, to: number) => Math.floor(n / to + 0.5) * to;

/** The name of the digit that decides the rounding: one place to the right of the place rounded to. */
const DECIDING_DIGIT: Record<number, string> = { 10_000: 'thousands', 100_000: 'ten thousands', 1_000_000: 'hundred thousands' };

export const roundLarge: ReasoningType = {
  id: 'r-round-large',
  label: 'Rounding large numbers',
  topic: 'place-value',
  generate(rng, d) {
    return retry(() => {
      if (d < 3) {
        const n = d === 1 ? rng.int(100_001, 999_999) : rng.int(1_000_001, 9_999_999);
        const to = d === 1 ? rng.pick([10_000, 100_000]) : rng.pick([100_000, 1_000_000]);
        if (n % to === 0 || roundTo(n, to) === roundTo(n, to / 10)) return undefined; // the place asked for must matter
        const context =
          d === 1
            ? rng.pick([
                `The population of a ${n < 300_000 ? 'town' : 'city'} is **${fmt(n)}**.`,
                `**${fmt(n)}** people visited a museum last year.`,
                `A football club sold **${fmt(n)}** tickets last season.`,
                `A bakery made **${fmt(n)}** loaves of bread last year.`,
                `**${fmt(n)}** people live on an island.`,
                `A library lent out **${fmt(n)}** books last year.`,
              ])
            : rng.pick([
                `The population of a city is **${fmt(n)}**.`,
                `A website had **${fmt(n)}** visits last month.`,
                `A country has **${fmt(n)}** cars on its roads.`,
                `An airport had **${fmt(n)}** passengers last year.`,
                `A film was watched **${fmt(n)}** times online.`,
                `A factory made **${fmt(n)}** bottles last year.`,
              ]);
        const lower = Math.floor(n / to) * to;
        const digit = Math.floor(n / (to / 10)) % 10;
        return draft(
          [text(`${context}\nRound this number to the nearest **${fmt(to)}**.`)],
          number(),
          nums(roundTo(n, to)),
          lines(
            `${fmt(n)} is between ${fmt(lower)} and ${fmt(lower + to)}`,
            `To see which is nearer, look at the ${DECIDING_DIGIT[to]} digit: it is ${digit}`,
            digit >= 5 ? `${digit} is 5 or more, so round up to **${fmt(lower + to)}**` : `${digit} is less than 5, so round down to **${fmt(lower)}**`,
          ),
        );
      }
      if (rng.chance(0.5)) {
        // What could the number have been?
        const to = rng.pick([10_000, 100_000, 1_000_000]);
        const rounded = to * rng.int(to === 1_000_000 ? 2 : 11, to === 1_000_000 ? 9 : 99);
        const smallest = rng.chance(0.5);
        return draft(
          [text(`A whole number rounded to the nearest **${fmt(to)}** is **${fmt(rounded)}**.\nWhat is the **${smallest ? 'smallest' : 'largest'}** number it could be?`)],
          number(),
          nums(smallest ? rounded - to / 2 : rounded + to / 2 - 1),
          smallest
            ? lines(
                `The numbers that round to ${fmt(rounded)} start halfway up from ${fmt(rounded - to)}`,
                `Halfway between ${fmt(rounded - to)} and ${fmt(rounded)} is ${fmt(rounded - to / 2)}. A halfway number rounds up, so it rounds to ${fmt(rounded)}`,
                `So the smallest number is **${fmt(rounded - to / 2)}**`,
              )
            : lines(
                `The numbers that round to ${fmt(rounded)} stop just before halfway to ${fmt(rounded + to)}`,
                `Halfway between ${fmt(rounded)} and ${fmt(rounded + to)} is ${fmt(rounded + to / 2)}. A halfway number rounds up, so that one rounds to ${fmt(rounded + to)}`,
                `So the largest is one less: ${fmt(rounded + to / 2)} − 1 = **${fmt(rounded + to / 2 - 1)}**`,
              ),
        );
      }
      const million = rng.int(2, 8) * 1_000_000;
      const half = 500_000;
      const right = rng.shuffle([million - half, million + half - 1, million - half + rng.int(1, 9) * 10_000, million + rng.int(1, 49) * 10_000]).slice(0, 2);
      const wrong = rng.shuffle([million - half - 1, million + half, million - half - rng.int(1, 9) * 10_000, million + half + rng.int(1, 9) * 10_000]).slice(0, 3);
      if (new Set([...right, ...wrong]).size !== 5) return undefined;
      const { input, answer } = choices(rng, right.map((v) => fmt(v)), wrong.map((v) => fmt(v)));
      const [first, second] = [...right].sort((x, y) => x - y);
      return draft(
        [text(`Tick the **two** numbers that round to **${fmt(million)}** when rounded to the nearest million.`)],
        input,
        answer,
        lines(
          `A number rounds to ${fmt(million)} when it is at least ${fmt(million - half)} (halfway rounds up) and less than ${fmt(million + half)}`,
          `**${fmt(first)}** and **${fmt(second)}** are both in that range`,
          `The others are below ${fmt(million - half)}, or they are ${fmt(million + half)} or more, so they round to a different million`,
        ),
      );
    });
  },
};

/** Pairs of numbers whose lowest common multiple is neither of them and is reached in a few steps. */
const commonPairs = (values: number[], most: number): [number, number][] =>
  values.flatMap((a) => values.filter((b) => b > a && b % a !== 0 && lcm(a, b) <= most && lcm(a, b) / b <= 8).map((b): [number, number] => [a, b]));
/** Mostly pairs that share a factor (4 and 6), where the answer is not just one times the other. */
const SHORT_PAIRS = commonPairs(range(3, 12), 60).filter(([a, b]) => gcd(a, b) > 1 || a * b <= 36);
const LONG_PAIRS = commonPairs([6, 8, 10, 12, 15, 16, 18, 20, 24, 25, 30, 40, 45], 180);

/** Counting up in the larger number until the smaller one fits too: "Multiples of 8: 8, 16, **24**. 24 is the first one that …". */
function firstCommon(a: number, b: number): string {
  const [small, big] = a < b ? [a, b] : [b, a];
  const n = lcm(a, b);
  const before = Array.from({ length: n / big - 1 }, (_, i) => `${(i + 1) * big}, `).join('');
  return `Multiples of ${big}: ${before}**${n}**. ${n} is the first one that is also a multiple of ${small} (${small} × ${n / small} = ${n})`;
}

/** Two things that happen at regular intervals: when do they next happen together? */
interface Together {
  say: (a: string, b: string, p: string, q: string, c1: string, c2: string) => string;
  unit: 'seconds' | 'minutes' | 'days' | '';
  /** The start of the last line of the solution, before the answer. */
  end: string;
}

const TOGETHER: Together[] = [
  {
    say: (a, b, _p, _q, c1, c2) => `A ${c1} light flashes every ${a}. A ${c2} light flashes every ${b}. They flash together at the start.\nAfter how many seconds will they next flash together?`,
    unit: 'seconds', end: 'They next flash together after',
  },
  { say: (a, b) => `One bell rings every ${a}. Another bell rings every ${b}. They both ring at noon.\nAfter how many minutes will they next ring together?`, unit: 'minutes', end: 'They next ring together after' },
  {
    say: (a, b, p, q) => `${p} goes to the library every ${a}. ${q} goes every ${b}. They both go today.\nIn how many days will they next both go on the same day?`,
    unit: 'days', end: 'They next go on the same day in',
  },
  {
    say: (a, b, p, q) => `${p} cycles round a track every ${a}. ${q} cycles round it every ${b}. They start together at the start line.\nAfter how many minutes will they next be at the start line together?`,
    unit: 'minutes', end: 'They are next at the start line together after',
  },
  { say: (a, b) => `One tap drips every ${a}. Another tap drips every ${b}. They drip together now.\nAfter how many seconds will they next drip at the same time?`, unit: 'seconds', end: 'They next drip together after' },
  { say: (a, b) => `A toy robot beeps every ${a}. A toy car beeps every ${b}. They beep together now.\nAfter how many seconds will they next beep together?`, unit: 'seconds', end: 'They next beep together after' },
  {
    say: (a, b, p, q) => `${p} counts up in steps of ${a}, starting at 0. ${q} counts up in steps of ${b}, starting at 0.\nWhat is the first number above 0 that they both say?`,
    unit: '', end: 'The first number they both say is',
  },
  {
    say: (a, b) => `One lighthouse flashes every ${a}. Another lighthouse flashes every ${b}. They have just flashed together.\nAfter how many seconds will they next flash together?`,
    unit: 'seconds', end: 'They next flash together after',
  },
  {
    say: (a, b, p) => `${p} waters the tomato plants every ${a} and the bean plants every ${b}. Today ${p} waters both.\nIn how many days will ${p} next water both on the same day?`,
    unit: 'days', end: 'Both are next watered on the same day in',
  },
];

/** Two things that leave or start at regular intervals, with a clock time when both happen. */
const TIMETABLES: ((a: string, b: string, at: string, x: string, y: string, u: string, v: string) => string)[] = [
  (a, b, at, x, y) => `Buses to ${x} leave the bus station every ${a}. Buses to ${y} leave every ${b}. One of each leaves at ${at}.\nWhat is the next time that buses to both places leave together?`,
  (a, b, at, _x, _y, u, v) => `Trains to ${u} leave a station every ${a}. Trains to ${v} leave every ${b}. A train to each place leaves at ${at}.\nWhat is the next time that trains to both places leave together?`,
  (a, b, at) => `A red tram passes the town hall every ${a}. A blue tram passes every ${b}. Both pass at ${at}.\nWhat is the next time that both trams pass together?`,
  (a, b, at) => `A car ferry leaves a port every ${a}. A passenger ferry leaves every ${b}. Both leave at ${at}.\nWhat is the next time that both ferries leave together?`,
  (a, b, at) => `One machine fills a box every ${a}. Another machine fills a box every ${b}. They both finish a box at ${at}.\nWhat is the next time that they both finish a box together?`,
  (a, b, at) => `At a museum, a tour starts every ${a} and a film starts every ${b}. A tour and a film both start at ${at}.\nWhat is the next time that a tour and a film start together?`,
  (a, b, at) => `A radio station plays the news every ${a} and the weather every ${b}. It plays both at ${at}.\nWhat is the next time that it plays both together?`,
  (a, b, at) => `A sprinkler comes on every ${a}. A second sprinkler comes on every ${b}. They both come on at ${at}.\nWhat is the next time that they come on together?`,
];

/** Two things sold in packs of different sizes: [thing, its pack sizes, the other thing, its pack sizes]. */
const PACK_PAIRS: [string, number[], string, number[]][] = [
  ['hot dogs', [8, 10, 12], 'bread rolls', [6, 8, 9]],
  ['burgers', [4, 6, 8], 'burger buns', [6, 10, 12]],
  ['paper cups', [10, 12, 20], 'paper plates', [8, 15]],
  ['pencils', [10, 12], 'rubbers', [4, 8, 9]],
  ['party hats', [6, 8], 'balloons', [10, 15, 20]],
  ['candles', [10, 24], 'cupcakes', [4, 6, 9]],
  ['juice cartons', [4, 6], 'straws', [10, 15, 25]],
  ['badges', [6, 9], 'ribbons', [4, 8, 10]],
  ['glue sticks', [6, 8], 'paintbrushes', [10, 12, 20]],
];

export const commonMultiples: ReasoningType = {
  id: 'r-lcm',
  label: 'Common multiples in context',
  topic: 'mul-div',
  generate(rng, d) {
    const both = (a: number, b: number) => `Look for the first number that is a multiple of both ${a} and ${b}`;
    if (d === 1) {
      const [a, b] = rng.shuffle(rng.pick(SHORT_PAIRS));
      const story = rng.pick(TOGETHER);
      const [p, q] = twoNames(rng);
      const [c1, c2] = rng.shuffle(['red', 'green', 'blue', 'yellow']);
      const show = (v: number) => `**${story.unit ? `${v} ${story.unit}` : v}**`;
      const n = lcm(a, b);
      return draft(
        [text(story.say(show(a), show(b), p, q, c1, c2))],
        number(story.unit ? { suffix: story.unit } : {}),
        nums(n),
        lines(both(a, b), firstCommon(a, b), `${story.end} **${n}**${story.unit ? ` ${story.unit}` : ''}`),
        { kind: 'interval', first: a, second: b },
      );
    }
    if (d === 2) {
      const [a, b] = rng.shuffle(rng.pick(LONG_PAIRS));
      const start = rng.int(14, 32) * 30; // 07:00 to 16:00
      const [x, y] = rng.shuffle(['the park', 'the zoo', 'the beach', 'the hospital', 'the airport', 'the city centre']);
      const [u, v] = rng.shuffle(['the coast', 'the airport', 'the city', 'the mountains']);
      const n = lcm(a, b);
      const next = start + n;
      const length = n < 60 ? '' : ` (${n} minutes is ${plural(Math.floor(n / 60), 'hour')}${n % 60 ? ` ${n % 60} minutes` : ''})`;
      return draft(
        [text(rng.pick(TIMETABLES)(`**${a} minutes**`, `**${b} minutes**`, `**${hhmm(start)}**`, x, y, u, v))],
        timeBox(),
        nums(Math.floor(next / 60), next % 60),
        lines(both(a, b), firstCommon(a, b), `So they are next together ${n} minutes after ${hhmm(start)}, at **${hhmm(next)}**${length}`),
        { kind: 'clock', first: a, second: b, start: hhmm(start) },
      );
    }
    return retry(() => {
      const [thing, sizes, other, otherSizes] = rng.pick(PACK_PAIRS);
      const [a, b] = [rng.pick(sizes), rng.pick(otherSizes)];
      const n = lcm(a, b);
      if (a % b === 0 || b % a === 0 || n > 120 || n / Math.min(a, b) > 10) return undefined; // from 2 to 10 packs of each
      const name = rng.pick(NAMES);
      const box = (label: string): NumberBox => ({ label: cap(label), suffix: 'packs' });
      const question = rng.chance(0.5)
        ? `${cap(thing)} come in packs of **${a}**. ${cap(other)} come in packs of **${b}**.\n${name} wants exactly the same number of ${thing} and ${other}. What is the **smallest** number of packs of each that ${name} can buy?`
        : `${name} is buying ${thing} and ${other}. The ${thing} are sold in packs of **${a}** and the ${other} are sold in packs of **${b}**.\n${name} wants the same number of each, with none left over. What is the **smallest** number of packs of each that ${name} can buy?`;
      return draft(
        [text(question)],
        { kind: 'number', boxes: [box(thing), box(other)] },
        nums(n / a, n / b),
        lines(
          `The number of each must be a multiple of both ${a} and ${b}. The smallest is the first number in both lists of multiples`,
          firstCommon(a, b),
          `${n} ÷ ${a} = **${n / a}** packs of ${thing}, and ${n} ÷ ${b} = **${n / b}** packs of ${other}`,
        ),
        { kind: 'packs', first: a, second: b },
      );
    });
  },
};

/** Price of one item in pence, roughly what shops charge, and the sizes of pack it is sold in. */
const PACKS = [
  { many: 'yoghurts', lo: 25, hi: 60, sizes: [4, 6, 8, 12] },
  { many: 'pencils', lo: 15, hi: 40, sizes: [3, 5, 8, 10, 12] },
  { many: 'batteries', lo: 40, hi: 90, sizes: [2, 4, 6, 8, 10, 12] },
  { many: 'cookies', lo: 20, hi: 50, sizes: [4, 5, 6, 8, 10, 12] },
  { many: 'eggs', lo: 25, hi: 45, sizes: [6, 10, 12, 15] },
  { many: 'bread rolls', lo: 20, hi: 45, sizes: [4, 6, 8, 12] },
  { many: 'tennis balls', lo: 60, hi: 120, sizes: [2, 3, 4, 6] },
  { many: 'cans of lemonade', lo: 35, hi: 70, sizes: [4, 6, 8, 12] },
  { many: 'felt-tip pens', lo: 20, hi: 60, sizes: [4, 6, 10, 12] },
  { many: 'bottles of water', lo: 30, hi: 70, sizes: [4, 6, 8, 12] },
  { many: 'doughnuts', lo: 30, hi: 65, sizes: [2, 4, 5, 6, 12] },
  { many: 'chocolate bars', lo: 40, hi: 80, sizes: [3, 4, 5, 6, 8] },
];

/** Price of 250 g (or 250 ml) in pence, and what the food is sold in. */
const BAGS: { food: string; lo: number; hi: number; holder: string; liquid?: boolean }[] = [
  { food: 'rice', lo: 40, hi: 75, holder: 'bag' },
  { food: 'pasta', lo: 40, hi: 75, holder: 'bag' },
  { food: 'flour', lo: 25, hi: 45, holder: 'bag' },
  { food: 'porridge oats', lo: 25, hi: 50, holder: 'bag' },
  { food: 'sugar', lo: 25, hi: 45, holder: 'bag' },
  { food: 'dog biscuits', lo: 50, hi: 90, holder: 'bag' },
  { food: 'orange juice', lo: 30, hi: 60, holder: 'carton', liquid: true },
  { food: 'milk', lo: 20, hi: 40, holder: 'bottle', liquid: true },
  { food: 'apple juice', lo: 30, hi: 60, holder: 'bottle', liquid: true },
];

/** Prices for the same amount in each size, close together (so the pupil must work them out) but at least `gap` apart. */
function closePrices(rng: Rng, count: number, lo: number, hi: number, gap: number): number[] | undefined {
  const base = rng.int(lo + 6, hi - 6);
  const prices = Array.from({ length: count }, () => base + rng.int(-6, 6));
  const sorted = [...prices].sort((x, y) => x - y);
  return sorted.every((v, i) => i === 0 || v - sorted[i - 1] >= gap) ? prices : undefined;
}

const SAME = 'They are the same value';
/** A price as the pupil divides it: in pence. */
const pence = (p: number) => `${fmt(p)}p`;

export const bestValue: ReasoningType = {
  id: 'r-best-value',
  label: 'Best value',
  topic: 'ratio',
  generate(rng, d) {
    return retry((): ReasoningDraft | undefined => {
      const name = rng.pick(NAMES);
      if (d < 3) {
        // Packs of different sizes; the pupil finds the price of one in each.
        const item = rng.pick(PACKS);
        const sizes = rng.shuffle(item.sizes).slice(0, d === 1 ? 2 : 3).sort((x, y) => x - y);
        const same = d === 1 && rng.chance(0.15);
        const each = closePrices(rng, sizes.length, item.lo, item.hi, 2);
        if (!each) return undefined;
        if (same) each[1] = each[0];
        const sorted = [...each].sort((x, y) => x - y);
        const labels = sizes.map((n) => `${n} ${item.many}`);
        const best = each.indexOf(sorted[0]);
        const table = { b: 'table' as const, head: ['Pack', 'Price'], rows: labels.map((l, i) => [l, money(sizes[i] * each[i])]) };
        const { input, answer } = same
          ? choices(rng, [SAME], labels)
          : choices(rng, [labels[best]], d === 1 ? [...labels.filter((_, i) => i !== best), SAME] : labels.filter((_, i) => i !== best));
        const intro = rng.pick([
          `A shop sells ${item.many} in packs of different sizes.`,
          `${name} wants to buy some ${item.many}. A supermarket sells these packs.`,
          `Here are the prices of ${d === 1 ? 'two' : 'three'} packs of ${item.many}.`,
        ]);
        return draft(
          [text(intro), table, text(d === 1 ? 'Which pack is better value for money? Tick one.' : 'Which pack is the best value for money? Tick one.')],
          input,
          answer,
          lines(
            'Work out the price of one in each pack: divide the price by the number in the pack',
            ...labels.map((l, i) => `${l} for ${money(sizes[i] * each[i])}: ${pence(sizes[i] * each[i])} ÷ ${sizes[i]} = ${pence(each[i])} each`),
            same
              ? `Both packs cost ${pence(each[0])} for one, so **they are the same value**`
              : `${pence(sorted[0])} is the lowest price for one, so the pack of **${labels[best]}** is the ${d === 1 ? 'better' : 'best'} value`,
          ),
        );
      }
      // Bags or bottles by size: compare the price of the same amount in each.
      const { food, lo, hi, holder, liquid } = rng.pick(BAGS);
      const sizes = rng.shuffle([250, 500, 750, 1000, 1500, 2000]).slice(0, 3).sort((x, y) => x - y);
      const per250 = closePrices(rng, 3, lo, hi, 3);
      if (!per250) return undefined;
      const sorted = [...per250].sort((x, y) => x - y);
      const [small, large] = liquid ? ['ml', 'litre'] : ['g', 'kg'];
      const label = (g: number) => (g < 1000 ? `${g} ${small} ${holder}` : `${fmt(rat(g, 1000))} ${large} ${holder}`);
      const labels = sizes.map(label);
      const prices = sizes.map((g, i) => (g / 250) * per250[i]);
      const best = per250.indexOf(sorted[0]);
      const table = { b: 'table' as const, head: [cap(holder), 'Price'], rows: labels.map((l, i) => [l, money(prices[i])]) };
      const { input, answer } = choices(rng, [labels[best]], labels.filter((_, i) => i !== best));
      const intro = rng.pick([
        `A shop sells ${food} in three sizes of ${holder}.`,
        `${name} wants to buy some ${food}. A shop has three sizes of ${holder}.`,
        `Here are the prices of three sizes of ${holder} of ${food}.`,
      ]);
      // The amount to compare: the largest that goes into all three sizes.
      const unit = sizes.reduce(gcd);
      const amount = `${unit} ${small}`;
      return draft(
        [text(intro), table, text(`Which ${holder} is the best value for money? Tick one.`)],
        input,
        answer,
        lines(
          `Compare the price of the same amount in each ${holder}: ${amount}`,
          ...labels.map((l, i) =>
            sizes[i] === unit
              ? `${cap(l)}: ${pence(prices[i])} for ${amount}`
              : `${cap(l)}: it holds ${sizes[i] / unit} lots of ${amount}, so ${pence(prices[i])} ÷ ${sizes[i] / unit} = ${pence((per250[i] * unit) / 250)} for ${amount}`,
          ),
          `${pence((sorted[0] * unit) / 250)} is the lowest price for ${amount}, so the **${labels[best]}** is the best value`,
        ),
      );
    });
  },
};

/** "2a + b", "a + 3b": the left side of an equation in a and b. */
const side = (p: number, q: number) => `${p === 1 ? '' : p}a + ${q === 1 ? '' : q}b`;
const pair = (a: number, b: number) => `a = ${a}, b = ${b}`;
/** The left side worked out for one pair of values: "3 × 2 + 2 × 6 = 6 + 12 = 18", "5 + 2 × 4 = 5 + 8 = 13". */
function worked(p: number, q: number, a: number, b: number): string {
  const term = (k: number, v: number) => (k === 1 ? `${v}` : `${k} × ${v}`);
  return `${term(p, a)} + ${term(q, b)} = ${p * a} + ${q * b} = ${p * a + q * b}`;
}

/** Every pair of whole numbers a, b ≥ 1 with pa + qb = r. */
const solutions = (p: number, q: number, r: number): [number, number][] =>
  Array.from({ length: Math.floor(r / p) }, (_, i) => i + 1).flatMap((a) => ((r - p * a) % q === 0 && r - p * a >= q ? [[a, (r - p * a) / q] as [number, number]] : []));

export const findPairs: ReasoningType = {
  id: 'r-pairs',
  label: 'Finding all possible pairs',
  topic: 'algebra',
  generate(rng, d) {
    return retry((): ReasoningDraft | undefined => {
      if (d === 3) {
        if (rng.chance(0.5)) {
          // Money: how many ways to spend an exact amount on two things, at least one of each.
          const [pp, pq] = rng.pick([[20, 30], [20, 50], [30, 50], [40, 30], [15, 20], [25, 10], [30, 20], [50, 20], [15, 25], [40, 50]]);
          const r = rng.int(8, 30) * 10;
          const all = solutions(pp, pq, r);
          const count = all.length;
          if (count < 3 || count > 6) return undefined;
          const [x, y] = rng.pick([['pencils', 'rubbers'], ['stickers', 'badges'], ['apples', 'bananas'], ['lollies', 'chews'], ['stamps', 'postcards'], ['marbles', 'dice']]);
          const name = rng.pick(NAMES);
          return draft(
            [text(`${x[0].toUpperCase() + x.slice(1)} cost **${pp}p** each and ${y} cost **${pq}p** each. ${name} spends exactly **${money(r)}** and buys at least one of each.\nHow many different ways are there for ${name} to do this?`)],
            number({ suffix: 'ways' }),
            nums(count),
            lines(
              `Try 1, 2, 3, … ${x}. Each time, see if the money that is left buys a whole number of ${y}`,
              `The numbers of ${x} and ${y} that work are: ${all.map(([a, b]) => `${a} and ${b}`).join('; ')}`,
              `That is **${count}** ways`,
            ),
            { kind: 'prices', first: pp, second: pq, budget: money(r), items: [x, y] },
          );
        }
        const [p, q] = rng.pick([[2, 3], [3, 2], [2, 5], [5, 2], [3, 4], [4, 3], [3, 5], [5, 3]]);
        const r = rng.int(20, 40);
        const all = solutions(p, q, r);
        const count = all.length;
        if (count < 3 || count > 6) return undefined;
        return draft(
          [text(`**a** and **b** are whole numbers greater than 0.\n**${side(p, q)} = ${r}**\nHow many different pairs of values can **a** and **b** have?`)],
          number({ suffix: 'pairs' }),
          nums(count),
          lines(
            'Try a = 1, 2, 3, … in turn. Keep each one where b comes out as a whole number greater than 0',
            `Written as (a, b), the pairs that work are: ${all.map(([a, b]) => `(${a}, ${b})`).join(', ')}`,
            `That is **${count}** pairs`,
          ),
        );
      }
      const [p, q] = d === 1 ? rng.pick([[2, 1], [1, 2], [3, 1], [1, 3]]) : rng.pick([[2, 3], [3, 2], [3, 4], [4, 3], [2, 5], [5, 2]]);
      const r = rng.int(d === 1 ? 9 : 16, d === 1 ? 20 : 30);
      const all = solutions(p, q, r);
      const pick = d === 1 ? 2 : all.length;
      if (all.length < 2 || (d === 2 && all.length > 4)) return undefined;
      const right = rng.shuffle(all).slice(0, pick);
      // Near misses: one of a right pair's numbers is out by one.
      const misses = all.flatMap(([a, b]) => [[a + 1, b], [a, b + 1], [a - 1, b], [a, b - 1]] as [number, number][]).filter(([a, b]) => a > 0 && b > 0 && p * a + q * b !== r);
      const wrong = [...new Map(misses.map((m) => [pair(...m), m])).values()];
      if (wrong.length < 3) return undefined;
      const wrongShown = rng.shuffle(wrong).slice(0, d === 1 ? 3 : 2);
      const { input, answer } = choices(rng, right.map(([a, b]) => pair(a, b)), wrongShown.map(([a, b]) => pair(a, b)));
      const ask = d === 1 ? 'Tick the **two** pairs of values that make this equation true.' : `There are **${all.length}** pairs of values that make this equation true. Tick all ${all.length}.`;
      const [wa, wb] = wrongShown[0];
      return draft(
        [text(`**a** and **b** are whole numbers greater than 0.\n**${side(p, q)} = ${r}**\n${ask}`)],
        input,
        answer,
        lines(
          `Put each pair of values into ${side(p, q)} and see if the answer is ${r}`,
          ...[...right].sort((x, y) => x[0] - y[0]).map(([a, b]) => `**${pair(a, b)}**: ${worked(p, q, a, b)}, so it works`),
          ...(right.length < 4 ? [`${pair(wa, wb)}: ${worked(p, q, wa, wb)}, not ${r}, so it does not work`] : []),
        ),
      );
    });
  },
};
