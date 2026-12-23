// Ratio and proportion; algebra.
import { rat } from '../../math/rational';
import { gcd, retry } from '../build';
import type { NumberBox, ReasoningDraft, ReasoningType } from '../types';
import { choices, draft, fmt, money, moneyBox, NAMES, number, nums, penceAnswer, plural, steps, text, twoNames } from './helpers';

/** Each line of a solution ends with a full stop. */
const lines = (...parts: string[]) => steps(...parts.map((l) => (/[.?!]\)?$/.test(l) ? l : `${l}.`)));
const range = (lo: number, hi: number, step = 1) => Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** "480 g", "600 ml", "6" (things that are counted have no unit). */
const qty = (n: number, unit: string) => (unit ? `${fmt(n)} ${unit}` : fmt(n));

/** One ingredient scaled up a whole number of times: what is made, the ingredient, and how much of it one needs. */
interface ScaleUp {
  say: (n: string, x: string, m: string, name: string) => string;
  counts: number[];
  /** Amount for one, least and most, and what the amount in the recipe is rounded to. */
  per: [number, number];
  round: number;
  unit: string;
  /** After the answer box when the ingredient is counted: "lemons". */
  suffix?: string;
}

const RECIPE_TIMES: ScaleUp[] = [
  { say: (n, x, m) => `A recipe for ${n} pancakes uses ${x} of flour.\nHow much flour is needed for ${m} pancakes?`, counts: [6, 8, 10, 12], per: [15, 25], round: 10, unit: 'g' },
  { say: (n, x, m) => `${n} cupcakes need ${x} of butter.\nHow much butter do ${m} cupcakes need?`, counts: [6, 12], per: [8, 15], round: 10, unit: 'g' },
  { say: (n, x, m, name) => `${name} uses ${x} of milk to make ${n} scones.\nHow much milk does ${name} need to make ${m} scones?`, counts: [6, 8, 10], per: [20, 30], round: 10, unit: 'ml' },
  { say: (n, x, m) => `A soup recipe for ${n} people uses ${x} of stock.\nHow much stock is needed for ${m} people?`, counts: [2, 3, 4], per: [200, 300], round: 50, unit: 'ml' },
  { say: (n, x, m) => `It takes ${x} of rice to make a meal for ${n} people.\nHow much rice is needed for ${m} people?`, counts: [2, 3, 4], per: [60, 90], round: 10, unit: 'g' },
  {
    say: (n, x, m, name) => `${name} makes ${n} glasses of smoothie with ${x} of strawberries.\nHow many grams of strawberries are needed for ${m} glasses?`,
    counts: [2, 3, 4], per: [50, 90], round: 10, unit: 'g',
  },
  { say: (n, x, m) => `A baker uses ${x} of flour to make ${n} loaves of bread.\nHow much flour does the baker need for ${m} loaves?`, counts: [2, 3], per: [400, 550], round: 50, unit: 'g' },
  { say: (n, x, m) => `A recipe for ${n} flapjacks uses ${x} of oats.\nHow many grams of oats are needed for ${m} flapjacks?`, counts: [8, 10, 12], per: [15, 25], round: 10, unit: 'g' },
  {
    say: (n, x, m, name) => `${name} uses ${x} lemons to make ${n} jugs of lemonade.\nHow many lemons does ${name} need to make ${m} jugs?`,
    counts: [2, 3, 4], per: [3, 5], round: 1, unit: '', suffix: 'lemons',
  },
];

/** A recipe scaled through the amount for one: for people, or for things that are baked. */
interface ScaleVia {
  say: (from: string, x: string, to: string, name: string) => string;
  /** Amount for one (a multiple of 5, or of 10 from 100 up): least, most. */
  per: [number, number];
  unit: 'g' | 'ml';
  one: string;
}

const UNIT_WORD = { g: 'grams', ml: 'millilitres' };
const FOR_PEOPLE: [string, number, number, 'g' | 'ml'][] = [
  ['pasta', 70, 100, 'g'],
  ['rice', 60, 90, 'g'],
  ['potatoes', 150, 250, 'g'],
  ['cheese', 20, 50, 'g'],
  ['mince', 100, 150, 'g'],
  ['stock', 150, 300, 'ml'],
  ['milk', 100, 200, 'ml'],
];
const FOR_BAKING: [string, string, number, number][] = [
  ['pancakes', 'flour', 15, 25],
  ['muffins', 'sugar', 10, 20],
  ['cookies', 'butter', 10, 15],
  ['flapjacks', 'oats', 20, 30],
];

const RECIPE_VIA_ONE: ScaleVia[] = [
  ...FOR_PEOPLE.flatMap(([food, lo, hi, unit]): ScaleVia[] => [
    {
      say: (from, x, to) => `A recipe for ${from} people uses ${x} of ${food}.\nHow many ${UNIT_WORD[unit]} of ${food} are needed for ${to} people?`,
      per: [lo, hi], unit, one: 'one person',
    },
    {
      say: (from, x, to, name) => `${name} cooks a meal for ${from} people and uses ${x} of ${food}.\nHow many ${UNIT_WORD[unit]} of ${food} does ${name} need for ${to} people?`,
      per: [lo, hi], unit, one: 'one person',
    },
  ]),
  ...FOR_BAKING.map(([things, food, lo, hi]): ScaleVia => ({
    say: (from, x, to) => `${from} ${things} need ${x} of ${food}.\nHow many grams of ${food} do ${to} ${things} need?`, per: [lo, hi], unit: 'g', one: `one of the ${things}`,
  })),
];

/** A list of ingredients: what it makes, how the pupil is asked for a different number, and each amount (least, most, step, unit). */
interface RecipeTable {
  intro: (n: string) => string;
  want: (m: string) => string;
  base: number[];
  rows: [string, number, number, number, 'g' | 'ml'][];
}

const RECIPE_TABLES: RecipeTable[] = [
  { intro: (n) => `These ingredients make ${n} biscuits.`, want: (m) => `${m} biscuits`, base: [8, 10, 12, 16], rows: [['Butter', 60, 150, 10, 'g'], ['Sugar', 30, 90, 10, 'g'], ['Flour', 100, 250, 10, 'g']] },
  { intro: (n) => `Here is a recipe for ${n} flapjacks.`, want: (m) => `${m} flapjacks`, base: [6, 8, 12], rows: [['Oats', 150, 300, 10, 'g'], ['Butter', 60, 140, 10, 'g'], ['Syrup', 40, 100, 10, 'g']] },
  { intro: (n) => `This recipe makes ${n} pancakes.`, want: (m) => `${m} pancakes`, base: [4, 6, 8, 12], rows: [['Flour', 100, 200, 10, 'g'], ['Milk', 200, 400, 20, 'ml'], ['Butter', 20, 60, 10, 'g']] },
  { intro: (n) => `These ingredients make ${n} muffins.`, want: (m) => `${m} muffins`, base: [6, 8, 12], rows: [['Flour', 150, 300, 10, 'g'], ['Sugar', 80, 160, 10, 'g'], ['Blueberries', 100, 200, 10, 'g']] },
  { intro: (n) => `This soup recipe is for ${n} people.`, want: (m) => `the soup for ${m} people`, base: [4, 6], rows: [['Carrots', 300, 600, 20, 'g'], ['Potatoes', 200, 500, 20, 'g'], ['Stock', 600, 1200, 100, 'ml']] },
  {
    intro: (n) => `These ingredients make ${n} glasses of smoothie.`, want: (m) => `${m} glasses of smoothie`, base: [2, 4],
    rows: [['Strawberries', 120, 300, 20, 'g'], ['Yoghurt', 100, 240, 20, 'g'], ['Milk', 200, 480, 40, 'ml']],
  },
];

export const recipes: ReasoningType = {
  id: 'r-recipe',
  label: 'Scaling recipes',
  topic: 'ratio',
  generate(rng, d) {
    const name = rng.pick(NAMES);
    if (d === 1) {
      const story = rng.pick(RECIPE_TIMES);
      const count = rng.pick(story.counts);
      const k = rng.int(2, 5);
      const x = Math.round((count * rng.int(...story.per)) / story.round) * story.round;
      return draft(
        [text(story.say(`**${count}**`, `**${qty(x, story.unit)}**`, `**${count * k}**`, name))],
        number({ suffix: story.suffix ?? story.unit }),
        nums(x * k),
        lines(
          `${count * k} ÷ ${count} = ${k}, so ${k} times as much of everything is needed`,
          `${k} × ${fmt(x)} = **${fmt(x * k)}** ${story.suffix ?? story.unit}`,
        ),
      );
    }
    if (d === 2) {
      return retry(() => {
        const story = rng.pick(RECIPE_VIA_ONE);
        const [from, to] = rng.pick([[6, 4], [4, 6], [6, 9], [8, 6], [3, 5], [5, 8], [4, 10], [8, 12], [6, 15], [10, 4], [12, 9], [4, 7], [2, 5], [5, 3], [8, 10]]);
        const round = story.per[0] >= 100 ? 10 : 5; // larger helpings are rounder numbers
        const per = rng.int(story.per[0] / round, story.per[1] / round) * round;
        const x = per * from;
        const answer = per * to;
        if (x > 2000 || answer > 2000) return undefined;
        return draft(
          [text(story.say(`**${from}**`, `**${qty(x, story.unit)}**`, `**${to}**`, name))],
          number({ suffix: story.unit }),
          nums(answer),
          lines(
            `First find the amount for ${story.one}: ${fmt(x)} ÷ ${from} = ${per} ${story.unit}`,
            `Then multiply by ${to}: ${to} × ${per} = **${fmt(answer)}** ${story.unit}`,
          ),
        );
      });
    }
    return retry(() => {
      const recipe = rng.pick(RECIPE_TABLES);
      const base = rng.pick(recipe.base);
      const factor = rng.pick(base === 2 ? [1.5, 2.5, 3, 3.5] : [1.5, 2.5, 3]);
      const make = base * factor;
      const amounts = recipe.rows.map(([, lo, hi, step]) => rng.int(lo / step, hi / step) * step);
      const i = rng.int(0, recipe.rows.length - 1);
      const [ingredient, , , , unit] = recipe.rows[i];
      const x = amounts[i];
      const answer = x * factor;
      if (!Number.isInteger(make) || !Number.isInteger(answer) || (x / 2) % 5 !== 0) return undefined;
      const whole = Math.floor(factor);
      const times = `${make} ÷ ${base} = ${fmt(rat(make, base))}, so ${name} needs ${fmt(rat(make, base))} times as much of everything`;
      const explain =
        factor === whole
          ? lines(times, `${whole} × ${fmt(x)} = **${fmt(answer)}** ${unit} of ${ingredient.toLowerCase()}`)
          : lines(
              times,
              whole === 1 ? `Half of ${fmt(x)} is ${fmt(x / 2)}` : `${whole} × ${fmt(x)} = ${fmt(whole * x)}, and half of ${fmt(x)} is ${fmt(x / 2)}`,
              `${fmt(whole * x)} + ${fmt(x / 2)} = **${fmt(answer)}** ${unit} of ${ingredient.toLowerCase()}`,
            );
      return draft(
        [
          text(recipe.intro(`**${base}**`)),
          { b: 'table', head: ['Ingredient', 'Amount'], rows: recipe.rows.map(([label, , , , u], j) => [label, `${fmt(amounts[j])} ${u}`]) },
          text(`${name} wants to make ${recipe.want(`**${make}**`)}. How many ${UNIT_WORD[unit]} of **${ingredient.toLowerCase()}** are needed?`),
        ],
        number({ suffix: unit }),
        nums(answer),
        explain,
      );
    });
  },
};

/** Two kinds of thing in a fixed proportion: "for every 3 red beads there are 4 blue beads". */
interface ForEvery {
  where: string;
  a: [string, string];
  b: [string, string];
  /** There are always more of the second kind (more children than adults). */
  moreOfSecond?: boolean;
}

const FOR_EVERY: ForEvery[] = [
  { where: 'In a necklace,', a: ['red bead', 'red beads'], b: ['blue bead', 'blue beads'] },
  { where: 'On a farm,', a: ['cow', 'cows'], b: ['sheep', 'sheep'] },
  { where: 'In a car park,', a: ['van', 'vans'], b: ['car', 'cars'] },
  { where: 'In a pattern of tiles,', a: ['white tile', 'white tiles'], b: ['black tile', 'black tiles'] },
  { where: 'In a fruit bowl,', a: ['orange', 'oranges'], b: ['plum', 'plums'] },
  { where: 'In a school choir,', a: ['boy', 'boys'], b: ['girl', 'girls'] },
  { where: 'In a fish tank,', a: ['red fish', 'red fish'], b: ['blue fish', 'blue fish'] },
  { where: 'On a school trip,', a: ['adult', 'adults'], b: ['child', 'children'], moreOfSecond: true },
  { where: 'In a box of pencils,', a: ['red pencil', 'red pencils'], b: ['blue pencil', 'blue pencils'] },
  { where: 'In a flower bed,', a: ['tulip', 'tulips'], b: ['daffodil', 'daffodils'] },
];

/** A total split in a ratio: the story, a question about one part, and a question about the difference. */
interface ShareStory {
  say: (t: string, r: string, p: string, q: string) => string;
  parts: (p: string, q: string) => [string, string];
  ask: (part: string) => string;
  more: (big: string, small: string) => string;
  /** The size one part can have. */
  ks: number[];
  suffix: string;
  unit?: string;
  money?: boolean;
  /** The first number of the ratio is the larger one (more sand than cement). */
  bigFirst?: boolean;
  /** The parts are things that are counted, named in the plural: the answer box says which ("sheep"). */
  counted?: boolean;
  /** The largest total that makes sense (a jug of drink, a bucket of paint). */
  most?: number;
}

const names = (p: string, q: string): [string, string] => [p, q];

const SHARES: ShareStory[] = [
  {
    say: (t, r, p, q) => `${p} and ${q} share ${t} sweets in the ratio ${r}.`, parts: names, ask: (w) => `How many sweets does ${w} get?`,
    more: (b, s) => `How many **more** sweets does ${b} get than ${s}?`, ks: range(2, 9), suffix: 'sweets',
  },
  {
    say: (t, r, p, q) => `${p} and ${q} share ${t} in the ratio ${r}.`, parts: names, ask: (w) => `How much money does ${w} get?`,
    more: (b, s) => `How much **more** money does ${b} get than ${s}?`, ks: range(2, 12), suffix: '', money: true,
  },
  {
    say: (t, r, p) => `A drink is made from orange juice and water in the ratio ${r}. ${p} makes ${t} of the drink.`, parts: () => ['orange juice', 'water'],
    ask: (w) => `How much ${w} is in the drink?`, more: (b, s) => `How much **more** ${b} than ${s} is in the drink?`, ks: range(50, 250, 50), suffix: 'ml', unit: 'ml', most: 1500,
  },
  {
    say: (t, r) => `A builder mixes sand and cement in the ratio ${r}. The builder makes ${t} of the mix.`, parts: () => ['sand', 'cement'],
    ask: (w) => `How much ${w} is in the mix?`, more: (b, s) => `How much **more** ${b} than ${s} is in the mix?`, ks: range(5, 20, 5), suffix: 'kg', unit: 'kg', bigFirst: true, most: 150,
  },
  {
    say: (t, r) => `A chess club has ${t} members. The ratio of adults to children is ${r}.`, parts: () => ['adults', 'children'], counted: true,
    ask: (w) => `How many ${w} are in the club?`, more: (b, s) => `How many **more** ${b} than ${s} are in the club?`, ks: range(2, 9), suffix: 'members',
  },
  {
    say: (t, r) => `A bag has red marbles and blue marbles in the ratio ${r}. There are ${t} marbles in the bag.`, parts: () => ['red', 'blue'],
    ask: (w) => `How many ${w} marbles are in the bag?`, more: (b, s) => `How many **more** ${b} marbles than ${s} marbles are in the bag?`, ks: range(2, 10), suffix: 'marbles',
  },
  {
    say: (t, r, p) => `${p} mixes red paint and white paint in the ratio ${r} to make ${t} of pink paint.`, parts: () => ['red', 'white'],
    ask: (w) => `How much ${w} paint does the mix use?`, more: (b, s) => `How much **more** ${b} paint than ${s} paint does the mix use?`, ks: range(2, 6), suffix: 'litres', unit: 'litres', most: 30,
  },
  {
    say: (t, r) => `A farmer has ${t} animals. They are all cows or sheep. The ratio of cows to sheep is ${r}.`, parts: () => ['cows', 'sheep'], counted: true,
    ask: (w) => `How many ${w} does the farmer have?`, more: (b, s) => `How many **more** ${b} than ${s} does the farmer have?`, ks: range(4, 20), suffix: 'animals',
  },
  {
    say: (t, r) => `A fruit stall has ${t} pieces of fruit. They are apples and oranges in the ratio ${r}.`, parts: () => ['apples', 'oranges'], counted: true,
    ask: (w) => `How many ${w} are on the stall?`, more: (b, s) => `How many **more** ${b} than ${s} are on the stall?`, ks: range(4, 15), suffix: 'pieces of fruit',
  },
  {
    say: (t, r, p, q) => `${p} and ${q} share ${t} football cards in the ratio ${r}.`, parts: names, ask: (w) => `How many cards does ${w} get?`,
    more: (b, s) => `How many **more** cards does ${b} get than ${s}?`, ks: range(3, 12), suffix: 'cards',
  },
  {
    say: (t, r) => `A box has red and green counters in the ratio ${r}. There are ${t} counters in the box.`, parts: () => ['red', 'green'],
    ask: (w) => `How many ${w} counters are in the box?`, more: (b, s) => `How many **more** ${b} counters than ${s} counters are there?`, ks: range(2, 9), suffix: 'counters',
  },
];

export const ratioShare: ReasoningType = {
  id: 'r-ratio-share',
  label: 'Sharing in a ratio',
  topic: 'ratio',
  generate(rng, d) {
    return retry((): ReasoningDraft | undefined => {
      const [a0, b0] = [rng.int(1, 5), rng.int(2, 7)];
      if (a0 === b0 || a0 >= b0 + 3) return undefined;
      if (gcd(a0, b0) !== 1) return undefined; // a ratio is given in its simplest form: 2 : 1, never 4 : 2
      const forEvery = rng.pick(FOR_EVERY);
      const [a, b] = d === 1 && forEvery.moreOfSecond ? [Math.min(a0, b0), Math.max(a0, b0)] : [a0, b0];
      if (d === 1 && forEvery.moreOfSecond && a > 2) return undefined; // one or two adults to a group of children
      if (d === 1) {
        const story = forEvery;
        const k = rng.int(a === 1 ? 5 : 3, 12);
        const rule = `${story.where} for every **${plural(a, ...story.a)}** there are **${plural(b, ...story.b)}**.`;
        const kind = rng.pick(['second', 'second', 'first', 'total'] as const);
        // Each group of a comes with b of the other kind.
        const groups = (n: number, per: number, thing: [string, string]) =>
          per === 1 ? `Every ${thing[0]} is one group, so there are ${n} groups` : `The ${thing[1]} come in groups of ${per}: ${n} ÷ ${per} = ${n / per} groups`;
        if (kind === 'first') {
          return draft(
            [text(`${rule}\nThere are **${b * k}** ${story.b[1]}. How many ${story.a[1]} are there?`)],
            number({ suffix: story.a[1] }),
            nums(a * k),
            lines(groups(b * k, b, story.b), `Each group goes with ${plural(a, ...story.a)}: ${k} × ${a} = **${a * k}** ${story.a[1]}`),
          );
        }
        const found = `Each group goes with ${plural(b, ...story.b)}: ${k} × ${b} = ${kind === 'total' ? b * k : `**${b * k}**`} ${story.b[1]}`;
        if (kind === 'second') {
          return draft([text(`${rule}\nThere are **${a * k}** ${story.a[1]}. How many ${story.b[1]} are there?`)], number({ suffix: story.b[1] }), nums(b * k), lines(groups(a * k, a, story.a), found));
        }
        return draft(
          [text(`${rule}\nThere are **${a * k}** ${story.a[1]}. How many ${story.a[1]} and ${story.b[1]} are there altogether?`)],
          number(),
          nums((a + b) * k),
          lines(groups(a * k, a, story.a), found, `Add the two amounts: ${a * k} + ${b * k} = **${(a + b) * k}** altogether`),
        );
      }
      const story = rng.pick(SHARES);
      const k = rng.pick(story.ks);
      // The ratio as printed: first part, second part.
      const [first, second] = story.bigFirst || rng.chance(0.5) ? [Math.max(a, b), Math.min(a, b)] : [Math.min(a, b), Math.max(a, b)];
      const [p, q] = twoNames(rng);
      const labels = story.parts(p, q);
      const total = (a + b) * k;
      if (story.most && total > story.most) return undefined;
      const show = (v: number) => (story.money ? `£${fmt(v)}` : fmt(v));
      const printed = story.money ? `**£${fmt(total)}**` : `**${qty(total, story.unit ?? '')}**`;
      const intro = story.say(printed, `**${first} : ${second}**`, p, q);
      const input = story.money ? moneyBox() : number({ suffix: story.unit ?? story.suffix });
      const partsLine = `Add the numbers in the ratio: ${first} + ${second} = ${a + b} equal parts`;
      const oneLine = `One part is ${show(total)} ÷ ${a + b} = ${show(k)}`;
      if (d === 2) {
        const i = rng.int(0, 1);
        const share = [first, second][i];
        const value = share * k;
        return draft(
          [text(`${intro}\n${story.ask(labels[i])}`)],
          story.counted ? number({ suffix: labels[i] }) : input,
          story.money ? penceAnswer(value * 100) : nums(value),
          lines(
            partsLine,
            oneLine,
            `${cap(labels[i])}: ${share === 1 ? '1 part' : `${share} parts`}, so ${share} × ${show(k)} = ${story.money ? `**${money(value * 100)}**` : `**${fmt(value)}** ${story.counted ? labels[i] : (story.unit ?? story.suffix)}`}`,
          ),
        );
      }
      const [big, small] = first > second ? [labels[0], labels[1]] : [labels[1], labels[0]];
      const [hi, lo] = [Math.max(a, b), Math.min(a, b)];
      const value = (hi - lo) * k;
      return draft(
        [text(`${intro}\n${story.more(big, small)}`)],
        input,
        story.money ? penceAnswer(value * 100) : nums(value),
        lines(
          `${partsLine}, and one part is ${show(total)} ÷ ${a + b} = ${show(k)}`,
          `${cap(big)}: ${hi} × ${show(k)} = ${show(hi * k)}. ${cap(small)}: ${lo} × ${show(k)} = ${show(lo * k)}`,
          `The difference is ${show(hi * k)} − ${show(lo * k)} = ${story.money ? `**${money(value * 100)}**` : `**${fmt(value)}** ${story.unit ?? story.suffix}`}`,
        ),
      );
    });
  },
};

/** Things that are modelled, with their real size in centimetres and the scales a model of them uses. */
const MODELS: { what: string; lo: number; hi: number; scales: number[]; dim: 'long' | 'tall' }[] = [
  { what: 'car', lo: 350, hi: 500, scales: [10, 20, 25, 50], dim: 'long' },
  { what: 'bus', lo: 1000, hi: 1200, scales: [50, 100], dim: 'long' },
  { what: 'lorry', lo: 1200, hi: 1650, scales: [50, 100], dim: 'long' },
  { what: 'plane', lo: 3000, hi: 7000, scales: [100, 200, 500], dim: 'long' },
  { what: 'ship', lo: 10000, hi: 30000, scales: [500, 1000], dim: 'long' },
  { what: 'train carriage', lo: 2000, hi: 2600, scales: [50, 100, 200], dim: 'long' },
  { what: 'sailing boat', lo: 600, hi: 1500, scales: [20, 25, 50], dim: 'long' },
  { what: 'house', lo: 700, hi: 1200, scales: [50, 100], dim: 'tall' },
  { what: 'tower', lo: 6000, hi: 32000, scales: [500, 1000], dim: 'tall' },
  { what: 'dinosaur', lo: 800, hi: 2600, scales: [20, 40, 50, 100], dim: 'long' },
];

export const scale: ReasoningType = {
  id: 'r-scale',
  label: 'Scale and scale factors',
  topic: 'ratio',
  generate(rng, d) {
    const name = rng.pick(NAMES);
    if (d === 1) {
      const f = rng.int(2, 6);
      const rule = `A scale factor of ${f} means every length is multiplied by ${f}`;
      const kind = rng.pick(['rectangle', 'rectangle', 'photo', 'square', 'triangle', 'back', 'factor', 'logo'] as const);
      const enlarged = (what: string, length: number) =>
        draft([text(what)], number({ suffix: 'cm' }), nums(length * f), lines(rule, `${length} × ${f} = **${length * f}** cm`));
      if (kind === 'rectangle') {
        const w = rng.int(2, 8);
        const l = rng.int(w + 1, 12);
        const longer = rng.chance(0.6);
        return draft(
          [text(`A rectangle is **${w} cm** wide and **${l} cm** long. It is enlarged by a **scale factor of ${f}**.\nHow long is the **${longer ? 'longer' : 'shorter'}** side of the new rectangle?`)],
          number({ suffix: 'cm' }),
          nums((longer ? l : w) * f),
          lines(rule, `The ${longer ? 'longer' : 'shorter'} side is ${longer ? l : w} cm: ${longer ? l : w} × ${f} = **${(longer ? l : w) * f}** cm`),
        );
      }
      if (kind === 'photo') {
        const w = rng.int(4, 12);
        const h = rng.int(w + 1, 18);
        const wide = rng.chance(0.5);
        return draft(
          [text(`A photo is **${w} cm** wide and **${h} cm** tall. ${name} enlarges it by a **scale factor of ${f}**.\nHow ${wide ? 'wide' : 'tall'} is the enlarged photo?`)],
          number({ suffix: 'cm' }),
          nums((wide ? w : h) * f),
          lines(rule, `The photo is ${wide ? w : h} cm ${wide ? 'wide' : 'tall'}: ${wide ? w : h} × ${f} = **${(wide ? w : h) * f}** cm`),
        );
      }
      if (kind === 'square') {
        const side = rng.int(2, 12);
        return enlarged(`A square has sides of **${side} cm**. It is enlarged by a **scale factor of ${f}**.\nHow long is each side of the new square?`, side);
      }
      if (kind === 'triangle') {
        const [a, b, c] = rng.pick([[3, 4, 5], [5, 6, 7], [4, 6, 8], [6, 8, 10], [5, 12, 13], [4, 5, 7], [6, 7, 9], [7, 9, 11]]);
        return draft(
          [text(`A triangle has sides of **${a} cm**, **${b} cm** and **${c} cm**. It is enlarged by a **scale factor of ${f}**.\nHow long is the **longest** side of the new triangle?`)],
          number({ suffix: 'cm' }),
          nums(c * f),
          lines(rule, `The longest side is ${c} cm: ${c} × ${f} = **${c * f}** cm`),
        );
      }
      if (kind === 'logo') {
        const h = rng.int(3, 9);
        const big = rng.int(4, 10);
        return draft(
          [text(`A logo is **${h} cm** tall. On a poster it is enlarged by a **scale factor of ${big}**.\nHow tall is the logo on the poster?`)],
          number({ suffix: 'cm' }),
          nums(h * big),
          lines(`A scale factor of ${big} means every length is multiplied by ${big}`, `${h} × ${big} = **${h * big}** cm`),
        );
      }
      const s = rng.int(3, 12);
      if (kind === 'back') {
        return draft(
          [text(`A shape is enlarged by a **scale factor of ${f}**. One side of the new shape is **${s * f} cm** long.\nHow long was this side on the original shape?`)],
          number({ suffix: 'cm' }),
          nums(s),
          lines(`Enlarging by a scale factor of ${f} multiplied every length by ${f}`, `To go back to the original, divide by ${f}: ${s * f} ÷ ${f} = **${s}** cm`),
        );
      }
      return draft(
        [text(`A rectangle **${s} cm** wide is enlarged. The new rectangle is **${s * f} cm** wide.\nWhat is the scale factor of the enlargement?`)],
        number(),
        nums(f),
        lines('The scale factor is the number every length has been multiplied by', `${s} × ? = ${s * f}, so divide: ${s * f} ÷ ${s} = **${f}**`),
      );
    }
    if (d === 2) {
      // A map or plan where 1 cm stands for a real distance; some lengths end in a half.
      const kind = rng.pick(['towns', 'playground', 'library', 'island', 'bridge', 'villages', 'garden'] as const);
      const half = rng.chance(0.4);
      const whole = rng.int(3, 12);
      const onMap = half ? rat(whole * 2 + 1, 2) : rat(whole);
      const forward = (question: string, per: number, unit: string, thing: string) => {
        const real = rat(onMap.n * per, onMap.d);
        return draft(
          [text(question)],
          number({ decimal: true, suffix: unit }),
          nums(real),
          lines(
            `Each 1 cm on the ${thing} is ${per} ${unit} in real life, so multiply by ${per}`,
            ...(half ? [`${whole} × ${per} = ${whole * per}, and half of ${per} is ${fmt(rat(per, 2))}`] : []),
            `${fmt(onMap)} × ${per} = **${fmt(real)}** ${unit}`,
          ),
        );
      };
      const back = (question: (real: string) => string, per: number, unit: string, thing: string) => {
        const real = rat(onMap.n * per, onMap.d);
        return draft(
          [text(question(`${fmt(real)} ${unit}`))],
          number({ decimal: true, suffix: 'cm' }),
          nums(onMap),
          lines(`Each ${per} ${unit} in real life is 1 cm on the ${thing}, so divide by ${per}`, `${fmt(real)} ÷ ${per} = **${fmt(onMap)}** cm`),
        );
      };
      const cm = `**${fmt(onMap)} cm**`;
      if (kind === 'towns') {
        const km = rng.pick([2, 4, 5, 10, 20]);
        return forward(`On a map, **1 cm** stands for **${km} km**. Two towns are ${cm} apart on the map.\nHow far apart are they in real life?`, km, 'km', 'map');
      }
      if (kind === 'playground') {
        const m = rng.pick([2, 4, 5, 10]);
        return forward(`On a plan of a school, **1 cm** stands for **${m} m**. The playground is ${cm} long on the plan.\nHow long is the real playground?`, m, 'm', 'plan');
      }
      if (kind === 'library') {
        const m = rng.pick([50, 100, 200]);
        return forward(
          `On a street map, **1 cm** stands for **${m} m**. The library is ${cm} from the school on the map.\nHow far is the library from the school in real life?`,
          m,
          'm',
          'map',
        );
      }
      if (kind === 'island') {
        const km = rng.pick([2, 5, 10]);
        return forward(`On a map of an island, **1 cm** stands for **${km} km**. The island is ${cm} wide on the map.\nHow wide is the real island?`, km, 'km', 'map');
      }
      if (kind === 'bridge') {
        const m = rng.pick([5, 10, 20, 50]);
        return forward(`In a scale drawing of a bridge, **1 cm** stands for **${m} m**. The drawing of the bridge is ${cm} long.\nHow long is the real bridge?`, m, 'm', 'drawing');
      }
      if (kind === 'villages') {
        const km = rng.pick([2, 4, 5, 10, 20]);
        return back((real) => `On a map, **1 cm** stands for **${km} km**. Two villages are **${real}** apart in real life.\nHow far apart are they on the map?`, km, 'km', 'map');
      }
      const m = rng.pick([2, 4, 10]);
      return back(
        (real) => `${name} draws a plan of a garden. **1 cm** on the plan stands for **${m} m** in the garden. The real garden is **${real}** long.\nHow long is the garden on the plan?`,
        m,
        'm',
        'plan',
      );
    }
    // A scale given as a ratio, with a change between centimetres and metres.
    return retry(() => {
      const kind = rng.pick(['model', 'model', 'build', 'real', 'real', 'room'] as const);
      if (kind === 'room') {
        const room = rng.pick(['kitchen', 'bedroom', 'hall', 'classroom']);
        const ratioTo = rng.pick([50, 100]);
        const planCm = rng.int(Math.ceil(300 / ratioTo), Math.floor(900 / ratioTo));
        const realCm = planCm * ratioTo;
        return draft(
          [text(`A plan of a building is drawn to a scale of **1 : ${ratioTo}**. On the plan, the ${room} is **${planCm} cm** long.\nHow long is the real ${room} in **metres**?`)],
          number({ decimal: true, suffix: 'm' }),
          nums(rat(realCm, 100)),
          lines(
            `A scale of 1 : ${ratioTo} means the real ${room} is ${ratioTo} times as long as it is on the plan`,
            `${ratioTo} × ${planCm} cm = ${fmt(realCm)} cm`,
            `There are 100 cm in 1 m, so ${fmt(realCm)} cm = **${fmt(rat(realCm, 100))}** m`,
          ),
        );
      }
      const model = rng.pick(MODELS);
      const ratioTo = rng.pick(model.scales);
      const [least, most] = [Math.max(4, Math.ceil(model.lo / ratioTo)), Math.min(60, Math.floor(model.hi / ratioTo))];
      if (least > most) return undefined;
      const modelCm = rng.int(least, most);
      const realCm = modelCm * ratioTo;
      const metres = fmt(rat(realCm, 100));
      const { what, dim } = model;
      if (kind === 'real') {
        return draft(
          [text(`A real ${what} is **${metres} m** ${dim}. A model of it is made to a scale of **1 : ${fmt(ratioTo)}**.\nHow ${dim} is the model in **centimetres**?`)],
          number({ suffix: 'cm' }),
          nums(modelCm),
          lines(
            `Change the real length to centimetres: ${metres} m = ${fmt(realCm)} cm`,
            `A scale of 1 : ${fmt(ratioTo)} means the model is ${fmt(ratioTo)} times smaller, so divide by ${fmt(ratioTo)}`,
            `${fmt(realCm)} ÷ ${fmt(ratioTo)} = **${modelCm}** cm`,
          ),
        );
      }
      const question =
        kind === 'model'
          ? `A model ${what} is made to a scale of **1 : ${fmt(ratioTo)}**. The model is **${modelCm} cm** ${dim}.\nHow ${dim} is the real ${what} in **metres**?`
          : `${name} builds a model of a ${what} using a scale of **1 : ${fmt(ratioTo)}**. The model is **${modelCm} cm** ${dim}.\nWhat is the ${dim === 'long' ? 'length' : 'height'} of the real ${what}, in **metres**?`;
      return draft(
        [text(question)],
        number({ decimal: true, suffix: 'm' }),
        nums(rat(realCm, 100)),
        lines(
          `A scale of 1 : ${fmt(ratioTo)} means the real ${what} is ${fmt(ratioTo)} times as ${dim} as the model`,
          `${fmt(ratioTo)} × ${modelCm} cm = ${fmt(realCm)} cm`,
          `There are 100 cm in 1 m, so ${fmt(realCm)} cm = **${metres}** m`,
        ),
      );
    });
  },
};

/** A fixed charge plus a charge for each one: the rule, the question forwards, and the question backwards. */
interface Charge {
  rule: (fixed: string, per: string) => string;
  ask: (n: number) => string;
  back: (total: string, name: string) => string;
  fixed: number[];
  per: number[];
  n: [number, number];
  each: string;
  suffix: string;
  /** Minutes rather than pounds (cooking times). */
  minutes?: boolean;
}

const CHARGES: Charge[] = [
  {
    rule: (f, p) => `Hiring a bike costs ${f} plus ${p} for each hour.`, ask: (n) => `How much does it cost to hire a bike for **${n} hours**?`,
    back: (t, name) => `${name} pays ${t} to hire a bike.\nFor how many hours does ${name} hire the bike?`, fixed: range(2, 8), per: range(2, 6), n: [2, 7], each: 'hour', suffix: 'hours',
  },
  {
    rule: (f, p) => `A taxi charges ${f} plus ${p} for each mile.`, ask: (n) => `How much does a journey of **${n} miles** cost?`,
    back: (t) => `A journey costs ${t}.\nHow many miles long was the journey?`, fixed: range(2, 6), per: range(2, 4), n: [4, 18], each: 'mile', suffix: 'miles',
  },
  {
    rule: (f, p) => `A plumber charges ${f} to come to a house, plus ${p} for each hour of work.`, ask: (n) => `How much does the plumber charge for a job that takes **${n} hours**?`,
    back: (t) => `The plumber charges ${t} for a job.\nHow many hours did the job take?`, fixed: range(20, 45, 5), per: range(15, 30, 5), n: [2, 6], each: 'hour', suffix: 'hours',
  },
  {
    rule: (f, p) => `At a bowling alley it costs ${f} to hire shoes, plus ${p} for each game.`, ask: (n) => `How much does it cost to hire shoes and play **${n} games**?`,
    back: (t, name) => `${name} hires shoes and pays ${t} altogether.\nHow many games does ${name} play?`, fixed: range(2, 4), per: range(4, 7), n: [2, 6], each: 'game', suffix: 'games',
  },
  {
    rule: (f, p) => `A school trip costs ${f} for the coach, plus ${p} for each child.`, ask: (n) => `How much does the trip cost for **${n} children**?`,
    back: (t) => `The trip costs ${t} altogether.\nHow many children go on the trip?`, fixed: range(80, 200, 10), per: range(4, 9), n: [20, 35], each: 'child', suffix: 'children',
  },
  {
    rule: (f, p) => `A party at a play centre costs ${f} for the room, plus ${p} for each guest.`, ask: (n) => `How much does a party for **${n} guests** cost?`,
    back: (t) => `A party costs ${t}.\nHow many guests are at the party?`, fixed: range(30, 60, 5), per: range(6, 12), n: [8, 20], each: 'guest', suffix: 'guests',
  },
  {
    rule: (f, p) => `A print shop charges ${f} to set up a job, plus ${p} for each poster.`, ask: (n) => `How much does it cost to print **${n} posters**?`,
    back: (t, name) => `${name} pays ${t} for some posters.\nHow many posters does ${name} get?`, fixed: range(5, 15), per: range(2, 4), n: [10, 40], each: 'poster', suffix: 'posters',
  },
  {
    rule: (f, p) => `Hiring a canoe costs ${f} plus ${p} for each hour.`, ask: (n) => `How much does it cost to hire a canoe for **${n} hours**?`,
    back: (t, name) => `${name} pays ${t} to hire a canoe.\nFor how many hours does ${name} hire the canoe?`, fixed: range(5, 12), per: range(4, 9), n: [2, 5], each: 'hour', suffix: 'hours',
  },
  {
    rule: (f, p) => `A delivery company charges ${f} for each parcel, plus ${p} for each kilogram the parcel weighs.`, ask: (n) => `How much does it cost to send a parcel that weighs **${n} kg**?`,
    back: (t) => `It costs ${t} to send a parcel.\nHow many kilograms does the parcel weigh?`, fixed: range(3, 6), per: range(2, 4), n: [2, 12], each: 'kilogram', suffix: 'kg',
  },
  {
    rule: (f, p) => `The time to cook a chicken is ${f} plus ${p} for each kilogram.`, ask: (n) => `How many minutes does a **${n} kg** chicken take to cook?`,
    back: (t) => `A chicken takes ${t} to cook.\nHow many kilograms does the chicken weigh?`, fixed: [20, 25, 30], per: [40, 45, 50], n: [2, 5], each: 'kilogram', suffix: 'kg', minutes: true,
  },
];

/** A formula in letters, y = mx + c (or y = c − mx): the story, the letters, and sensible numbers. */
interface Formula {
  say: (formula: string, n: string, name: string) => string;
  out: string;
  x: string;
  m: number[];
  c: number[];
  n: [number, number];
  /** After the answer: "chairs". Money has a £ box. */
  suffix: string;
  money?: boolean;
  minus?: boolean;
}

const FORMULAE: Formula[] = [
  {
    say: (f, n) => `This formula gives the number of chairs, **c**, needed for **t** tables:\n${f}\nHow many chairs are needed for **${n}** tables?`,
    out: 'c', x: 't', m: range(2, 6), c: range(1, 9), n: [5, 15], suffix: 'chairs',
  },
  {
    say: (f, n) => `The cost in pounds, **C**, of hiring a boat for **h** hours is given by this formula:\n${f}\nWhat is the cost of hiring a boat for **${n}** hours?`,
    out: 'C', x: 'h', m: range(4, 9), c: range(3, 12), n: [2, 8], suffix: '', money: true,
  },
  {
    say: (f, n) => `The number of matchsticks, **m**, in pattern number **n** is given by this formula:\n${f}\nHow many matchsticks are in pattern number **${n}**?`,
    out: 'm', x: 'n', m: range(2, 5), c: range(1, 3), n: [8, 20], suffix: 'matchsticks',
  },
  {
    say: (f, n) => `The time in minutes, **T**, to cook a chicken that weighs **w** kilograms is given by this formula:\n${f}\nHow long does a **${n} kg** chicken take to cook?`,
    out: 'T', x: 'w', m: [40, 45, 50], c: [20, 25, 30], n: [2, 5], suffix: 'minutes',
  },
  {
    say: (f, n) => `This formula is a quick way to change a temperature in degrees Celsius, **C**, to degrees Fahrenheit, **F**:\n${f}\nUse the formula to change **${n}°C** to degrees Fahrenheit.`,
    out: 'F', x: 'C', m: [2], c: [30], n: [4, 38], suffix: '°F',
  },
  {
    say: (f, n) => `The fare in pounds, **f**, for a taxi journey of **m** miles is given by this formula:\n${f}\nWhat is the fare for a journey of **${n}** miles?`,
    out: 'f', x: 'm', m: range(2, 4), c: range(2, 6), n: [4, 18], suffix: '', money: true,
  },
  {
    say: (f, n) => `A gardener works out the number of plants, **p**, needed for **r** rows with this formula:\n${f}\nHow many plants are needed for **${n}** rows?`,
    out: 'p', x: 'r', m: range(4, 9), c: range(2, 8), n: [4, 12], suffix: 'plants',
  },
  {
    say: (f, n, name) => `${name} spends the same amount of money every day. The money left in pounds, **m**, after **d** days is given by this formula:\n${f}\nHow much money is left after **${n}** days?`,
    out: 'm', x: 'd', m: range(3, 8), c: range(50, 90, 5), n: [3, 9], suffix: '', money: true, minus: true,
  },
  {
    say: (f, n) => `The perimeter in centimetres, **P**, of a shape made from **n** tiles is given by this formula:\n${f}\nWhat is the perimeter of the shape made from **${n}** tiles?`,
    out: 'P', x: 'n', m: range(2, 6), c: range(2, 8), n: [5, 15], suffix: 'cm',
  },
];

export const formulae: ReasoningType = {
  id: 'r-formula',
  label: 'Using formulae',
  topic: 'algebra',
  generate(rng, d) {
    const name = rng.pick(NAMES);
    if (d === 2) {
      const story = rng.pick(FORMULAE);
      const [m, c, n] = retry(() => {
        const picked = [rng.pick(story.m), rng.pick(story.c), rng.int(...story.n)];
        return story.minus && picked[1] - picked[0] * picked[2] < 5 ? undefined : picked;
      });
      const { out, x } = story;
      const value = story.minus ? c - m * n : m * n + c;
      const formula = story.minus ? `**${out} = ${c} − ${m}${x}**` : `**${out} = ${m}${x} + ${c}**`;
      const last = story.money ? `**${money(value * 100)}**` : story.suffix.startsWith('°') ? `**${fmt(value)}${story.suffix}**` : `**${fmt(value)}** ${story.suffix}`;
      return draft(
        [text(story.say(formula, String(n), name))],
        story.money ? moneyBox() : number({ suffix: story.suffix }),
        story.money ? penceAnswer(value * 100) : nums(value),
        lines(`Put ${n} in place of ${x}. In algebra, ${m}${x} means ${m} × ${x}`, `${m} × ${n} = ${m * n}`, story.minus ? `${c} − ${m * n} = ${last}` : `${m * n} + ${c} = ${last}`),
      );
    }
    const story = rng.pick(CHARGES);
    const [fixed, per, n] = [rng.pick(story.fixed), rng.pick(story.per), rng.int(...story.n)];
    const show = (v: number) => (story.minutes ? `${v} minutes` : `£${fmt(v)}`);
    const total = fixed + per * n;
    const rule = story.rule(`**${show(fixed)}**`, `**${show(per)}**`);
    if (d === 1) {
      return draft(
        [text(`${rule}\n${story.ask(n)}`)],
        story.minutes ? number({ suffix: 'minutes' }) : moneyBox(),
        story.minutes ? nums(total) : penceAnswer(total * 100),
        lines(
          `First work out the part that changes: ${n} × ${show(per)} = ${show(per * n)}`,
          `Then add the ${show(fixed)} that is always there: ${show(per * n)} + ${show(fixed)} = ${story.minutes ? `**${total}** minutes` : `**${money(total * 100)}**`}`,
        ),
      );
    }
    return draft(
      [text(`${rule}\n${story.back(`**${show(total)}**`, name)}`)],
      number({ suffix: story.suffix }),
      nums(n),
      lines(
        `Take away the ${show(fixed)} that is always there: ${show(total)} − ${show(fixed)} = ${show(total - fixed)}`,
        `The rest is ${show(per)} for each ${story.each}, so divide: ${total - fixed} ÷ ${per} = **${n}** ${story.suffix}`,
      ),
    );
  },
};

export const equations: ReasoningType = {
  id: 'r-equation',
  label: 'Solving equations',
  topic: 'algebra',
  generate(rng, d) {
    if (d === 1) {
      const s = rng.pick(['▲', '★', '●', '■', '◆']);
      const kind = rng.pick(['two', 'two', 'three', 'take'] as const);
      const x = rng.int(4, kind === 'three' ? 15 : 25);
      const c = rng.int(3, 20);
      const count = kind === 'three' ? 3 : 2;
      const total = count * x + c;
      const sentence = kind === 'take' ? `${total} − ${s} − ${s} = ${c}` : `${Array(count).fill(s).join(' + ')} + ${c} = ${total}`;
      return draft(
        [text(`${s} stands for a number.\n**${sentence}**\nWhat number is ${s}?`)],
        number({ label: s }),
        nums(x),
        lines(
          kind === 'take'
            ? `Taking away ${s} twice turns ${total} into ${c}, so the two ${s} together are ${total} − ${c} = ${count * x}`
            : `Take ${c} away from both sides: ${Array(count).fill(s).join(' + ')} = ${total} − ${c} = ${count * x}`,
          `${count === 3 ? 'Three' : 'Two'} lots of ${s} make ${count * x}, so ${s} = ${count * x} ÷ ${count} = **${x}**`,
        ),
      );
    }
    if (d === 2) {
      const kind = rng.pick(['plus', 'plus', 'minus', 'flip'] as const);
      const [a, b, n] = retry(() => {
        const [x, y, z] = [rng.int(3, 9), rng.int(2, 30), rng.int(3, 15)];
        return kind === 'minus' && x * z - y < 1 ? undefined : [x, y, z];
      });
      const v = rng.pick(['n', 'x', 'y', 't', 'k']);
      const sentence = kind === 'minus' ? `${a}${v} − ${b} = ${a * n - b}` : kind === 'flip' ? `${b} + ${a}${v} = ${a * n + b}` : `${a}${v} + ${b} = ${a * n + b}`;
      return draft(
        [text(`**${sentence}**\nWhat is the value of **${v}**?`)],
        number({ label: v }),
        nums(n),
        lines(
          kind === 'minus' ? `Add ${b} to both sides: ${a}${v} = ${a * n - b} + ${b} = ${a * n}` : `Take ${b} away from both sides: ${a}${v} = ${a * n + b} − ${b} = ${a * n}`,
          `${a}${v} means ${a} × ${v}, so ${v} = ${a * n} ÷ ${a} = **${n}**`,
        ),
      );
    }
    const a = rng.int(2, 9);
    const b = rng.int(2, 9);
    const p = rng.int(2, 6);
    const q = rng.int(2, 5);
    const kind = rng.pick(['minus', 'minus', 'plus', 'product'] as const);
    if (kind === 'product') {
      return draft(
        [text(`**a = ${a}** and **b = ${b}**\nWhat is the value of **ab + ${p}**?`)],
        number({ negative: true }),
        nums(a * b + p),
        lines(`In algebra, ab means a × b: ${a} × ${b} = ${a * b}`, `${a * b} + ${p} = **${a * b + p}**`),
      );
    }
    const value = kind === 'plus' ? p * a + q * b : p * a - q * b;
    return draft(
      [text(`**a = ${a}** and **b = ${b}**\nWhat is the value of **${p}a ${kind === 'plus' ? '+' : '−'} ${q}b**?`)],
      number({ negative: true }),
      nums(value),
      lines(
        `In algebra, ${p}a means ${p} × a: ${p} × ${a} = ${p * a}`,
        `In the same way, ${q}b means ${q} × b: ${q} × ${b} = ${q * b}`,
        `${p * a} ${kind === 'plus' ? '+' : '−'} ${q * b} = **${fmt(value)}**${value < 0 ? ` (below zero, because ${q * b} is more than ${p * a})` : ''}`,
      ),
    );
  },
};

/** Two amounts with a known total, where one is a known amount more than the other. */
interface SumDifference {
  say: (sum: string, diff: string, p: string, q: string) => string;
  /** The answer boxes: the larger amount first. */
  boxes: (p: string, q: string) => [NumberBox, NumberBox];
  big: [number, number];
  small: [number, number];
  step?: number;
  /** How an amount is printed: "35p", "£12", "40 cm". */
  show?: (v: number) => string;
  /** The total printed in the question is twice the sum (a rectangle's perimeter). */
  perimeter?: boolean;
}

const labelled = (big: string, small: string, extra: NumberBox = {}): [NumberBox, NumberBox] => [{ label: big, ...extra }, { label: small, ...extra }];

const SMALL_SUM_DIFFERENCE: SumDifference[] = [
  ...['stickers', 'marbles', 'football cards', 'shells'].map((things): SumDifference => ({
    say: (s, d, p, q) => `${p} and ${q} have **${s}** ${things} altogether. ${p} has **${d}** more ${things} than ${q}.\nHow many ${things} does each of them have?`,
    boxes: (p, q) => labelled(p, q), big: [8, 25], small: [3, 20],
  })),
  {
    say: (s, d) => `A pen and a pencil cost **${s}** altogether. The pen costs **${d}** more than the pencil.\nHow much does each one cost?`,
    boxes: () => labelled('Pen', 'Pencil', { suffix: 'p' }), big: [6, 11], small: [2, 7], step: 5, show: (v) => `${v}p`,
  },
  {
    say: (s, d) => `There are **${s}** children in a class. There are **${d}** more girls than boys.\nHow many girls and how many boys are in the class?`,
    boxes: () => labelled('Girls', 'Boys'), big: [12, 19], small: [9, 16],
  },
  {
    say: (s, d) => `A piece of string **${s}** long is cut into two pieces. One piece is **${d}** longer than the other.\nHow long is each piece?`,
    boxes: () => labelled('Longer piece', 'Shorter piece', { suffix: 'cm' }), big: [20, 60], small: [8, 50], show: (v) => `${v} cm`,
  },
  {
    say: (s, d, p, q) => `The ages of ${p} and ${q} add up to **${s}**. ${p} is **${d}** years older than ${q}.\nHow old is each of them?`,
    boxes: (p, q) => labelled(p, q), big: [8, 18], small: [3, 14],
  },
  {
    say: (s, d) => `In a netball match, **${s}** goals are scored altogether. The Reds score **${d}** more goals than the Blues.\nHow many goals does each team score?`,
    boxes: () => labelled('Reds', 'Blues'), big: [8, 25], small: [4, 20],
  },
];

const LARGE_SUM_DIFFERENCE: SumDifference[] = [
  { say: (s, d) => `Two numbers add up to **${s}**. The difference between them is **${d}**.\nWhat are the two numbers?`, boxes: () => labelled('Larger', 'Smaller'), big: [20, 90], small: [5, 80] },
  {
    say: (s, d) => `Two suitcases have a total mass of **${s}**. One suitcase is **${d}** heavier than the other.\nWhat is the mass of each suitcase?`,
    boxes: () => labelled('Heavier', 'Lighter', { suffix: 'kg' }), big: [14, 25], small: [8, 20], show: (v) => `${v} kg`,
  },
  {
    say: (s, d) => `A school has **${s}** pupils. There are **${d}** more girls than boys.\nHow many girls and how many boys are in the school?`,
    boxes: () => labelled('Girls', 'Boys'), big: [110, 260], small: [90, 240],
  },
  {
    say: (s, d, p, q) => `${p} and ${q} score **${s}** points altogether in a quiz. ${p} scores **${d}** more points than ${q}.\nHow many points does each of them score?`,
    boxes: (p, q) => labelled(p, q), big: [40, 95], small: [20, 80],
  },
  {
    say: (s, d) => `A shop sells **${s}** ice creams at the weekend. It sells **${d}** more on Sunday than on Saturday.\nHow many ice creams does it sell on each day?`,
    boxes: () => labelled('Sunday', 'Saturday'), big: [80, 200], small: [50, 170],
  },
  {
    say: (s, d) => `A bike and a helmet cost **${s}** altogether. The bike costs **${d}** more than the helmet.\nHow much does each one cost?`,
    boxes: () => labelled('Bike', 'Helmet', { prefix: '£' }), big: [90, 180], small: [15, 40], show: (v) => `£${v}`,
  },
  {
    say: (s, d) => `The perimeter of a rectangle is **${s}**. Its length is **${d}** more than its width.\nWhat are the length and the width of the rectangle?`,
    boxes: () => labelled('Length', 'Width', { suffix: 'cm' }), big: [12, 30], small: [4, 20], show: (v) => `${v} cm`, perimeter: true,
  },
  {
    say: (s, d) => `Two films last **${s}** altogether. The first film is **${d}** longer than the second film.\nHow long is each film?`,
    boxes: () => labelled('First film', 'Second film', { suffix: 'minutes' }), big: [95, 140], small: [80, 120], show: (v) => `${v} minutes`,
  },
  {
    say: (s, d) => `Two books have **${s}** pages altogether. The longer book has **${d}** more pages than the shorter book.\nHow many pages does each book have?`,
    boxes: () => labelled('Longer book', 'Shorter book'), big: [120, 320], small: [60, 250],
  },
];

/** "twice", "3 times". */
const timesAs = (k: number) => (k === 2 ? 'twice' : `${k} times`);

/** Two amounts with a known total, where one is a whole number of times the other. */
interface TimesAsMuch {
  say: (k: number, total: string, p: string, q: string) => string;
  /** The answer boxes, the larger amount first unless `smallFirst`. */
  boxes: (p: string, q: string) => [NumberBox, NumberBox];
  smallFirst?: boolean;
  ks: number[];
  /** The smaller amount, which may depend on how many times bigger the other is. */
  small: (k: number) => [number, number];
  step?: number;
  show?: (v: number) => string;
}

const TIMES_AS_MUCH: TimesAsMuch[] = [
  ...[['a', 'b'], ['p', 'q'], ['x', 'y'], ['m', 'n']].map(([big, small]): TimesAsMuch => ({
    say: (k, t) => `**${big} = ${k}${small}**\n**${big} + ${small} = ${t}**\nWhat are the values of **${big}** and **${small}**?`,
    boxes: () => labelled(big, small), ks: range(2, 6), small: () => [3, 15],
  })),
  { say: (k, t) => `★ and ● stand for two numbers.\n**★ = ${k} × ●**\n**★ + ● = ${t}**\nWhat are the two numbers?`, boxes: () => labelled('★', '●'), ks: range(2, 6), small: () => [3, 15] },
  {
    say: (k, t, p) => `${p} has two boxes. Box B is **${timesAs(k)}** as heavy as Box A. The total mass of the two boxes is **${t}**.\nWhat is the mass of each box?`,
    boxes: () => [{ label: 'Box A', suffix: 'g' }, { label: 'Box B', suffix: 'g' }], smallFirst: true, ks: range(2, 5), small: () => [5, 25], step: 10, show: (v) => `${fmt(v)} g`,
  },
  {
    say: (k, t) => `An adult ticket costs **${timesAs(k)}** as much as a child ticket. One adult ticket and one child ticket cost **${t}** altogether.\nHow much does each ticket cost?`,
    boxes: () => labelled('Adult', 'Child', { prefix: '£' }), ks: range(2, 4), small: () => [3, 12], show: (v) => `£${v}`,
  },
  {
    say: (k, t, p, q) => `${p} has **${timesAs(k)}** as many marbles as ${q}. Together they have **${t}** marbles.\nHow many marbles does each of them have?`,
    boxes: (p, q) => labelled(p, q), ks: range(2, 6), small: () => [4, 15],
  },
  {
    say: (k, t) => `A rope **${t}** long is cut into two pieces. The longer piece is **${timesAs(k)}** as long as the shorter piece.\nHow long is each piece?`,
    boxes: () => labelled('Longer piece', 'Shorter piece', { suffix: 'm' }), ks: range(2, 5), small: () => [2, 12], show: (v) => `${v} m`,
  },
  {
    say: (k, t, p) => `${p}'s mum is **${timesAs(k)}** as old as ${p}. Their ages add up to **${t}**.\nHow old is each of them?`,
    boxes: (p) => labelled('Mum', p), ks: [3, 4, 5], small: (k) => (k === 3 ? [9, 13] : k === 4 ? [7, 10] : [6, 8]),
  },
  {
    say: (k, t) => `In a car park there are **${timesAs(k)}** as many cars as vans. There are **${t}** cars and vans altogether.\nHow many cars and how many vans are there?`,
    boxes: () => labelled('Cars', 'Vans'), ks: range(2, 6), small: () => [4, 15],
  },
  {
    say: (k, t, p, q) => `In a quiz, ${p} scores **${timesAs(k)}** as many points as ${q}. Together they score **${t}** points.\nHow many points does each of them score?`,
    boxes: (p, q) => labelled(p, q), ks: range(2, 4), small: () => [5, 20],
  },
];

const SYMBOL_PAIRS: [string, string][] = [['□', '△'], ['★', '●'], ['■', '▲'], ['◆', '○']];

export const twoUnknowns: ReasoningType = {
  id: 'r-two-unknowns',
  label: 'Two unknowns',
  topic: 'algebra',
  generate(rng, d) {
    return retry((): ReasoningDraft | undefined => {
      const [p, q] = twoNames(rng);
      if (d === 1 && rng.chance(0.3)) {
        const x = rng.int(6, 25);
        const y = rng.int(2, x - 1);
        const [s, t] = rng.pick(SYMBOL_PAIRS);
        return draft(
          [text(`${s} and ${t} stand for two numbers.\n**${s} + ${t} = ${x + y}**\n**${s} − ${t} = ${x - y}**\nWhat are the two numbers?`)],
          { kind: 'number', boxes: [{ label: s }, { label: t }] },
          nums(x, y),
          lines(
            `Add the two number sentences. ${t} is added once and taken away once, so it disappears: ${s} + ${s} = ${x + y} + ${x - y} = ${2 * x}`,
            `${s} = ${2 * x} ÷ 2 = **${x}**`,
            `${t} = ${x + y} − ${x} = **${y}**`,
          ),
          { kind: 'difference', perimeter: false, total: fmt(x + y), gap: fmt(x - y) },
        );
      }
      if (d === 2) {
        const story = rng.pick(TIMES_AS_MUCH);
        const k = rng.pick(story.ks);
        const small = rng.int(...story.small(k)) * (story.step ?? 1);
        const big = k * small;
        const show = story.show ?? fmt;
        const bold = (v: number) => `**${show(v)}**`;
        const boxes = story.boxes(p, q);
        const [bigLabel, smallLabel] = story.smallFirst ? [boxes[1].label, boxes[0].label] : [boxes[0].label, boxes[1].label];
        return draft(
          [text(story.say(k, show(big + small), p, q))],
          { kind: 'number', boxes },
          story.smallFirst ? nums(small, big) : nums(big, small),
          lines(
            `The larger amount is ${k} lots of the smaller one, so together they make ${k} + 1 = ${k + 1} equal parts`,
            `One part is ${show(big + small)} ÷ ${k + 1} = ${bold(small)}. That is the smaller amount (${smallLabel})`,
            `The larger amount (${bigLabel}) is ${k} × ${show(small)} = ${bold(big)}`,
          ),
          { kind: 'parts', factor: k, total: show(big + small), small: smallLabel!, large: bigLabel! },
        );
      }
      const story = rng.pick(d === 1 ? SMALL_SUM_DIFFERENCE : LARGE_SUM_DIFFERENCE);
      const step = story.step ?? 1;
      const x = rng.int(...story.big) * step;
      const y = rng.int(...story.small) * step;
      if (x - y < 2 * step || (step === 5 && x + y >= 100)) return undefined;
      const show = story.show ?? fmt;
      const bold = (v: number) => `**${show(v)}**`;
      const boxes = story.boxes(p, q);
      const sum = x + y;
      return draft(
        [text(story.say(show(story.perimeter ? 2 * sum : sum), show(x - y), p, q))],
        { kind: 'number', boxes },
        nums(x, y),
        lines(
          ...(story.perimeter ? [`The length and the width together are half of the perimeter: ${show(2 * sum)} ÷ 2 = ${show(sum)}`] : []),
          `Take away the extra ${show(x - y)}: ${show(sum)} − ${show(x - y)} = ${show(2 * y)}. What is left is two equal amounts`,
          `${show(2 * y)} ÷ 2 = ${bold(y)}. That is the smaller amount (${boxes[1].label})`,
          `The larger amount (${boxes[0].label}) is ${show(y)} + ${show(x - y)} = ${bold(x)}`,
        ),
        { kind: 'difference', perimeter: !!story.perimeter, total: show(story.perimeter ? 2 * sum : sum), gap: show(x - y) },
      );
    });
  },
};

/**
 * How to find the missing terms of a sequence with a constant step: the step from two shown
 * terms, then each missing term from a neighbour that is known.
 */
function sequenceSteps(terms: number[], hidden: number[], show: (v: number) => string): string[] {
  const known = terms.map((_, i) => !hidden.includes(i));
  const step = terms[1] - terms[0];
  const size = show(Math.abs(step));
  const way = step > 0 ? 'up' : 'down';
  const out: string[] = [];
  const next = known.findIndex((k, i) => k && known[i + 1]);
  const change = step > 0 ? 'more' : 'less';
  if (next >= 0) {
    out.push(`Look at two numbers that are next to each other: ${show(terms[next + 1])} is ${size} ${change} than ${show(terms[next])}, so the numbers go ${way} by ${size} each time`);
  } else {
    const i = known.findIndex((k, j) => k && known[j + 2]);
    const twice = show(Math.abs(2 * step));
    out.push(`From ${show(terms[i])} to ${show(terms[i + 2])} is two steps, and ${show(terms[i + 2])} is ${twice} ${change}. So one step is ${twice} ÷ 2 = ${size} (going ${way})`);
  }
  const found: string[] = [];
  for (let pass = 0; pass < hidden.length; pass++) {
    for (const h of hidden) {
      if (known[h]) continue;
      if (h > 0 && known[h - 1]) found.push(`${show(terms[h - 1])} ${step > 0 ? '+' : '−'} ${size} = **${show(terms[h])}**`);
      else if (known[h + 1]) found.push(`${show(terms[h + 1])} ${step > 0 ? '−' : '+'} ${size} = **${show(terms[h])}**`);
      else continue;
      known[h] = true;
    }
  }
  return [...out, ...found];
}

export const sequences: ReasoningType = {
  id: 'r-sequence',
  label: 'Number sequences',
  topic: 'algebra',
  generate(rng, d) {
    const intro = 'The numbers in this sequence go up or down by the same amount each time.\nWrite the missing numbers.';
    if (d === 3) {
      // Decimals, with the two shown neighbours of each gap two steps apart.
      const down = rng.chance(0.35);
      const step = rng.int(2, 9) * 5 * (down ? -1 : 1); // hundredths
      const start = (down ? rng.int(25, 60) : rng.int(1, 30)) * 10;
      const terms = Array.from({ length: 5 }, (_, i) => start + step * i);
      const hidden = [1, 3];
      const show = (v: number) => fmt(rat(v, 100));
      return draft(
        [text(intro)],
        { kind: 'number', layout: 'sequence', boxes: [{ decimal: true }, { decimal: true }], tokens: terms.map((t, i) => (hidden.includes(i) ? null : show(t))) },
        nums(...hidden.map((i) => rat(terms[i], 100))),
        lines(...sequenceSteps(terms, hidden, show)),
      );
    }
    const down = d === 2;
    const { terms, hidden } = retry(() => {
      const step = down ? -rng.int(2, 12) : rng.int(6, 25);
      const start = down ? rng.int(3, 30) : rng.int(3, 60);
      const all = Array.from({ length: 5 }, (_, i) => start + step * i);
      // Going down, the sequence passes zero, so the pupil has to count through it.
      if (down && all[4] >= 0) return undefined;
      return { terms: all, hidden: down ? rng.pick([[2, 4], [3, 4], [0, 4], [0, 3]]) : rng.pick([[1, 2], [2, 3], [3, 4], [0, 1], [0, 4]]) };
    });
    return draft(
      [text(intro)],
      { kind: 'number', layout: 'sequence', boxes: hidden.map(() => ({ negative: down })), tokens: terms.map((t, i) => (hidden.includes(i) ? null : fmt(t))) },
      nums(...hidden.map((i) => terms[i])),
      lines(...sequenceSteps(terms, hidden, fmt)),
    );
  },
};

/** A pattern that grows by the same amount each time: the story, what is counted, and sensible numbers. */
interface Growing {
  say: (first: string, add: string, n: number, name: string) => string;
  /** What the steps go between: "pattern", "week". */
  stage: string;
  first: [number, number];
  add: [number, number];
  n: [number, number];
  suffix: string;
  money?: boolean;
}

const GROWING: Growing[] = [
  {
    say: (f, a, n) => `Pattern 1 uses **${f}** matchsticks. Each new pattern uses **${a}** more matchsticks than the pattern before.\nHow many matchsticks are in **pattern ${n}**?`,
    stage: 'pattern', first: [3, 6], add: [2, 5], n: [6, 12], suffix: 'matchsticks',
  },
  {
    say: (f, a, n) => `Pattern 1 is made from **${f}** tiles. Each new pattern has **${a}** more tiles than the pattern before.\nHow many tiles are in **pattern ${n}**?`,
    stage: 'pattern', first: [2, 9], add: [2, 6], n: [6, 15], suffix: 'tiles',
  },
  {
    say: (f, a, n) => `One table seats **${f}** people. Each extra table that is joined on seats **${a}** more people.\nHow many people can sit at a row of **${n}** tables?`,
    stage: 'table', first: [4, 6], add: [2, 4], n: [5, 12], suffix: 'people',
  },
  {
    say: (f, a, n) => `A plant is **${f} cm** tall at the end of week 1. It grows **${a} cm** every week after that.\nHow tall is the plant at the end of **week ${n}**?`,
    stage: 'week', first: [3, 9], add: [2, 5], n: [6, 12], suffix: 'cm',
  },
  {
    say: (f, a, n, name) => `${name} has **£${f}** in week 1 and saves **£${a}** more every week after that.\nHow much money does ${name} have in **week ${n}**?`,
    stage: 'week', first: [5, 15], add: [2, 6], n: [6, 12], suffix: '', money: true,
  },
  {
    say: (f, a, n) => `A stack of 1 chair is **${f} cm** tall. Each extra chair makes the stack **${a} cm** taller.\nHow tall is a stack of **${n}** chairs?`,
    stage: 'chair', first: [75, 90], add: [6, 12], n: [5, 12], suffix: 'cm',
  },
  {
    say: (f, a, n, name) => `${name} draws a pattern of dots. Row 1 has **${f}** dots. Each new row has **${a}** more dots than the row before.\nHow many dots are in **row ${n}**?`,
    stage: 'row', first: [2, 9], add: [2, 6], n: [6, 15], suffix: 'dots',
  },
];

export const patterns: ReasoningType = {
  id: 'r-pattern',
  label: 'Patterns and rules',
  topic: 'algebra',
  generate(rng, d) {
    if (d === 1) {
      const story = rng.pick(GROWING);
      const [first, add, n] = [rng.int(...story.first), rng.int(...story.add), rng.int(...story.n)];
      const value = first + (n - 1) * add;
      const show = (v: number) => (story.money ? `£${v}` : String(v));
      return draft(
        [text(story.say(String(first), String(add), n, rng.pick(NAMES)))],
        story.money ? moneyBox() : number({ suffix: story.suffix }),
        story.money ? penceAnswer(value * 100) : nums(value),
        lines(
          `From ${story.stage} 1 to ${story.stage} ${n} is ${n - 1} steps (not ${n}), and each step adds ${show(add)}`,
          `${n - 1} × ${show(add)} = ${show((n - 1) * add)}`,
          `Add this to the first amount: ${show(first)} + ${show((n - 1) * add)} = ${story.money ? `**${money(value * 100)}**` : `**${fmt(value)}** ${story.suffix}`}`,
        ),
      );
    }
    if (d === 2) {
      return retry(() => {
        const down = rng.chance(0.3);
        const start = down ? rng.int(80, 200) : rng.int(2, 15);
        const add = rng.int(3, 9);
        const n = rng.int(8, 20);
        const value = down ? start - (n - 1) * add : start + (n - 1) * add;
        if (value < 1) return undefined;
        return draft(
          [text(`A sequence starts at **${start}** and goes ${down ? 'down' : 'up'} by **${add}** each time.\nWhat is the **${n}th** number in the sequence?`)],
          number(),
          nums(value),
          lines(
            `The 1st number is ${start}. Getting to the ${n}th number takes ${n - 1} steps (not ${n}) of ${add}`,
            `${n - 1} × ${add} = ${(n - 1) * add}`,
            `${start} ${down ? '−' : '+'} ${(n - 1) * add} = **${value}**`,
          ),
        );
      });
    }
    return retry(() => {
      const start = rng.int(1, 9);
      const add = rng.int(3, 7);
      const k = rng.int(12, 25);
      const inSeq = start + add * k;
      const wrong = [inSeq + 1, inSeq + 2, inSeq - 1].filter((x) => (x - start) % add !== 0);
      if (wrong.length < 3) return undefined;
      const { input, answer } = choices(rng, [fmt(inSeq)], wrong.map((x) => fmt(x)));
      const shown = Array.from({ length: 4 }, (_, i) => fmt(start + add * i)).join(', ');
      const over = start % add;
      const rule = over === 0 ? `a multiple of ${add}` : `${over} more than a multiple of ${add}`;
      return draft(
        [text(`Here is the start of a sequence: **${shown}, …**\nWhich of these numbers is in the sequence? Tick one.`)],
        input,
        answer,
        lines(
          `The numbers go up by ${add} each time, starting at ${start}. So every number in the sequence is ${rule}`,
          over === 0
            ? `${Math.floor(inSeq / add)} × ${add} = ${inSeq}, so **${inSeq}** is in the sequence`
            : `${Math.floor(inSeq / add)} × ${add} = ${inSeq - over}, and ${inSeq - over} + ${over} = ${inSeq}, so **${inSeq}** is in the sequence`,
          `The other numbers are not ${rule}`,
        ),
      );
    });
  },
};
