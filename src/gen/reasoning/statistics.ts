// Statistics: bar charts, line graphs, pie charts, tables and the mean.
import { rat } from '../../math/rational';
import { retry } from '../build';
import type { Rng } from '../rng';
import type { Block, NumberBox, ReasoningType } from '../types';
import { choices, draft, fmt, NAMES, number, numberWords, nums, steps, text } from './helpers';

const capitalise = (s: string) => s[0].toUpperCase() + s.slice(1);
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// ---- Bar charts ----

/** What a bar chart is about, and how each kind of question about it is worded. */
interface Survey {
  title: string;
  axis: string;
  labels: string[];
  intro: string;
  /** What the bars count: "children", "books". */
  things: string;
  more: (a: string, b: string) => string;
  both: (a: string, b: string) => string;
  total: string;
  except: (a: string) => string;
}

const favourite = (what: string, labels: string[]): Survey => ({
  title: `Favourite ${what}`,
  axis: 'Number of children',
  labels,
  intro: `Some children were asked to choose their favourite ${what}. The bar chart shows the results.`,
  things: 'children',
  more: (a, b) => `How many more children chose **${a}** than **${b}**?`,
  both: (a, b) => `How many children altogether chose **${a}** or **${b}**?`,
  total: 'How many children were asked **altogether**?',
  except: (a) => `How many children did **not** choose **${a}**?`,
});

const low = (s: string) => s.toLowerCase();

const SURVEYS: Survey[] = [
  favourite('fruit', ['Apple', 'Banana', 'Grapes', 'Orange', 'Pear']),
  favourite('sport', ['Football', 'Swimming', 'Tennis', 'Netball', 'Cricket']),
  favourite('school lunch', ['Pizza', 'Pasta', 'Curry', 'Salad', 'Roast']),
  {
    title: 'Books read in a week',
    axis: 'Number of books',
    labels: ['Class 3', 'Class 4', 'Class 5', 'Class 6'],
    intro: 'The bar chart shows how many books each class read in a week.',
    things: 'books',
    more: (a, b) => `How many more books did **${a}** read than **${b}**?`,
    both: (a, b) => `How many books did **${a}** and **${b}** read altogether?`,
    total: 'How many books were read **altogether**?',
    except: (a) => `How many books were read by the classes **other than ${a}**?`,
  },
  {
    title: 'Vehicles passing a school',
    axis: 'Number of vehicles',
    labels: ['Cars', 'Vans', 'Buses', 'Bikes', 'Lorries'],
    intro: 'The bar chart shows the vehicles that passed a school in one hour.',
    things: 'vehicles',
    more: (a, b) => `How many more **${low(a)}** than **${low(b)}** passed the school?`,
    both: (a, b) => `How many **${low(a)}** and **${low(b)}** passed the school altogether?`,
    total: 'How many vehicles passed the school **altogether**?',
    except: (a) => `How many of the vehicles were **not ${low(a)}**?`,
  },
  {
    title: 'Birds seen in a school garden',
    axis: 'Number of birds',
    labels: ['Robins', 'Sparrows', 'Pigeons', 'Magpies', 'Starlings'],
    intro: 'The bar chart shows the birds seen in a school garden in one month.',
    things: 'birds',
    more: (a, b) => `How many more **${low(a)}** than **${low(b)}** were seen?`,
    both: (a, b) => `How many **${low(a)}** and **${low(b)}** were seen altogether?`,
    total: 'How many birds were seen **altogether**?',
    except: (a) => `How many of the birds were **not ${low(a)}**?`,
  },
  {
    title: 'Ice creams sold',
    axis: 'Number of ice creams',
    labels: DAYS.slice(0, 5),
    intro: 'The bar chart shows how many ice creams a shop sold each day.',
    things: 'ice creams',
    more: (a, b) => `How many more ice creams were sold on **${a}** than on **${b}**?`,
    both: (a, b) => `How many ice creams were sold on **${a}** and **${b}** altogether?`,
    total: 'How many ice creams were sold in the five days **altogether**?',
    except: (a) => `How many ice creams were sold on the days **other than ${a}**?`,
  },
  {
    title: 'House points this week',
    axis: 'Number of points',
    labels: ['Red', 'Blue', 'Green', 'Yellow'],
    intro: 'The bar chart shows the points each school house won in a week.',
    things: 'points',
    more: (a, b) => `How many more points did **${a}** house win than **${b}** house?`,
    both: (a, b) => `How many points did **${a}** house and **${b}** house win altogether?`,
    total: 'How many points did the four houses win **altogether**?',
    except: (a) => `How many points did the houses **other than ${a}** win altogether?`,
  },
  {
    title: 'Pets owned by children in a school',
    axis: 'Number of pets',
    labels: ['Dogs', 'Cats', 'Rabbits', 'Fish', 'Hamsters'],
    intro: 'The bar chart shows the pets owned by the children in a school.',
    things: 'pets',
    more: (a, b) => `How many more **${low(a)}** than **${low(b)}** are there?`,
    both: (a, b) => `How many **${low(a)}** and **${low(b)}** are there altogether?`,
    total: 'How many pets are there **altogether**?',
    except: (a) => `How many of the pets are **not ${low(a)}**?`,
  },
];

/** Two bars whose total no other two bars make, or undefined when every total is shared. */
function uniquePair(rng: Rng, values: number[]): [number, number] | undefined {
  const pairs = values.flatMap((_, i) => values.slice(i + 1).map((__, k) => [i, i + 1 + k] as [number, number]));
  const total = ([i, j]: [number, number]) => values[i] + values[j];
  const alone = pairs.filter((p) => pairs.filter((q) => total(q) === total(p)).length === 1);
  return alone.length ? rng.pick(alone) : undefined;
}

export const barCharts: ReasoningType = {
  id: 'r-bar-chart',
  label: 'Bar charts',
  topic: 'statistics',
  generate(rng, d) {
    const theme = rng.pick(SURVEYS);
    // Hard charts have bars ending between gridlines, so their scale goes up in tens.
    const step = d === 1 ? 2 : d === 3 ? 10 : rng.pick([5, 10]);
    const values = retry(() => {
      const v = theme.labels.map(() => rng.int(1, 9) * step + (d === 3 && rng.chance(0.5) ? step / 2 : 0));
      return new Set(v).size === v.length && v.every(Number.isInteger) ? v : undefined;
    });
    const max = Math.ceil((Math.max(...values) + 1) / step) * step;
    const chart = { b: 'bar' as const, title: theme.title, labels: theme.labels, values, axis: theme.axis, max, step };
    const scale =
      d === 3
        ? 'The scale goes up in 10s. A bar that stops halfway between two lines is 5 more than the lower line.'
        : `The scale goes up in ${step}s, so each line is ${step} more than the one below it.`;
    const named = theme.labels.map((l, k) => `${l} ${values[k]}`).join(', ');
    if (d === 2) {
      const kind = rng.pick(['total', 'total', 'except', 'pair', 'pair'] as const);
      const pair = kind === 'pair' ? uniquePair(rng, values) : undefined;
      if (pair) {
        const [i, j] = pair;
        const { input, answer } = choices(rng, [theme.labels[i], theme.labels[j]], theme.labels.filter((_, k) => k !== i && k !== j));
        return draft(
          [text(theme.intro), chart, text(`Which **two** bars show a total of **${values[i] + values[j]}** ${theme.things}? Tick two.`)],
          input,
          answer,
          steps(
            `${scale} Read every bar: ${named}.`,
            `Try pairs of bars until two add up to ${values[i] + values[j]}: ${values[i]} + ${values[j]} = ${values[i] + values[j]}.`,
            `So the two bars are **${theme.labels[i]}** and **${theme.labels[j]}**.`,
          ),
        );
      }
      if (kind === 'except') {
        const i = rng.int(0, values.length - 1);
        const others = values.filter((_, k) => k !== i);
        return draft(
          [text(theme.intro), chart, text(theme.except(theme.labels[i]))],
          number(),
          nums(sum(others)),
          steps(`${scale} Read every bar: ${named}.`, `Leave out ${theme.labels[i]} and add the others: ${others.join(' + ')} = **${fmt(sum(others))}**.`),
        );
      }
      return draft(
        [text(theme.intro), chart, text(theme.total)],
        number(),
        nums(sum(values)),
        steps(`${scale} Read every bar: ${named}.`, `Add them all: ${values.join(' + ')} = **${fmt(sum(values))}**.`),
      );
    }
    const [i, j] = rng.shuffle(theme.labels.map((_, k) => k)).slice(0, 2);
    const [hi, lo] = values[i] > values[j] ? [i, j] : [j, i];
    const read = `Read the tops of the two bars: the ${theme.labels[hi]} bar is ${values[hi]} and the ${theme.labels[lo]} bar is ${values[lo]}.`;
    if (rng.chance(0.35)) {
      return draft(
        [text(theme.intro), chart, text(theme.both(theme.labels[i], theme.labels[j]))],
        number(),
        nums(values[i] + values[j]),
        steps(scale, read, `"Altogether" means add: ${values[hi]} + ${values[lo]} = **${values[hi] + values[lo]}**.`),
      );
    }
    return draft(
      [text(theme.intro), chart, text(theme.more(theme.labels[hi], theme.labels[lo]))],
      number(),
      nums(values[hi] - values[lo]),
      steps(scale, read, `"How many more" means find the difference: ${values[hi]} − ${values[lo]} = **${values[hi] - values[lo]}**.`),
    );
  },
};

// ---- Line graphs ----

const HOURS = ['08:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September'];
/** Under the graph there is room for about five letters, so days and months are shortened there: Mon, Apr. */
const short = (names: string[]) => names.map((n) => n.slice(0, 3));

/** What a line graph shows: its shape over time, its scale and how each question about it is worded. */
interface Trend {
  title: string;
  axis: string;
  /** The six times along the bottom, as the questions name them (the graph may shorten them). */
  labels: string[];
  /** Up to a peak and down again, always rising, or always falling. */
  shape: 'peak' | 'rise' | 'fall';
  /** The graph is drawn from 0 to 24 × scale, with a line every 2 × scale. */
  scale: number;
  /** The lowest value allowed, before scaling (no museum with 0 visitors). */
  floor: number;
  intro: string;
  /** "at 10:00", "in Week 3", "on Monday". */
  when: (label: string) => string;
  at: (label: string) => string;
  change: (a: string, b: string) => string;
  range: string;
  /** A value with its unit, and a difference with its unit. */
  show: (v: number) => string;
  gap: (v: number) => string;
  box: NumberBox;
  gapBox: NumberBox;
}

const TRENDS: Trend[] = [
  {
    title: 'Temperature in the playground', axis: 'Temperature (°C)', labels: HOURS, shape: 'peak', scale: 1, floor: 0,
    intro: 'The graph shows the temperature during one day.',
    when: (l) => `at ${l}`,
    at: (l) => `What was the temperature at **${l}**?`,
    change: (a, b) => `How many degrees did the temperature change between **${a}** and **${b}**?`,
    range: 'What is the difference between the **highest** and the **lowest** temperature?',
    show: (v) => `${v}°C`, gap: (v) => `${v} degrees`, box: { suffix: '°C' }, gapBox: { suffix: 'degrees' },
  },
  {
    title: 'Height of a sunflower', axis: 'Height (cm)', labels: MONTHS.slice(3, 9), shape: 'rise', scale: 5, floor: 2,
    intro: 'The graph shows the height of a sunflower at the start of each month.',
    when: (l) => `in ${l}`,
    at: (l) => `How tall was the sunflower in **${l}**?`,
    change: (a, b) => `How many centimetres did the sunflower grow between **${a}** and **${b}**?`,
    range: 'How many centimetres did the sunflower grow from **April** to **September**?',
    show: (v) => `${v} cm`, gap: (v) => `${v} cm`, box: { suffix: 'cm' }, gapBox: { suffix: 'cm' },
  },
  {
    title: 'Depth of water in a paddling pool', axis: 'Depth (cm)', labels: ['10:00', '11:00', '12:00', '13:00', '14:00', '15:00'], shape: 'peak', scale: 1, floor: 0,
    intro: 'The graph shows the depth of the water in a paddling pool during one day.',
    when: (l) => `at ${l}`,
    at: (l) => `How deep was the water at **${l}**?`,
    change: (a, b) => `By how many centimetres did the depth of the water change between **${a}** and **${b}**?`,
    range: 'What is the difference between the **deepest** and the **shallowest** water shown on the graph?',
    show: (v) => `${v} cm`, gap: (v) => `${v} cm`, box: { suffix: 'cm' }, gapBox: { suffix: 'cm' },
  },
  {
    title: 'Visitors to a museum', axis: 'Number of visitors', labels: DAYS, shape: 'peak', scale: 10, floor: 2,
    intro: 'The graph shows how many people visited a museum each day.',
    when: (l) => `on ${l}`,
    at: (l) => `How many people visited the museum on **${l}**?`,
    change: (a, b) => `What is the difference between the number of visitors on **${a}** and on **${b}**?`,
    range: 'What is the difference between the **highest** and the **lowest** number of visitors?',
    show: (v) => `${v}`, gap: (v) => `${v} visitors`, box: { suffix: 'visitors' }, gapBox: { suffix: 'visitors' },
  },
  {
    title: 'Mass of a puppy', axis: 'Mass (kg)', labels: MONTHS.slice(0, 6), shape: 'rise', scale: 1, floor: 2,
    intro: 'The graph shows the mass of a puppy at the start of each month.',
    when: (l) => `in ${l}`,
    at: (l) => `What was the mass of the puppy in **${l}**?`,
    change: (a, b) => `How many kilograms did the puppy gain between **${a}** and **${b}**?`,
    range: 'How many kilograms did the puppy gain from **January** to **June**?',
    show: (v) => `${v} kg`, gap: (v) => `${v} kg`, box: { suffix: 'kg' }, gapBox: { suffix: 'kg' },
  },
  {
    title: 'Height of a burning candle', axis: 'Height (cm)', labels: ['18:00', '18:30', '19:00', '19:30', '20:00', '20:30'], shape: 'fall', scale: 1, floor: 2,
    intro: 'The graph shows the height of a candle as it burns.',
    when: (l) => `at ${l}`,
    at: (l) => `How tall was the candle at **${l}**?`,
    change: (a, b) => `How many centimetres shorter was the candle at **${b}** than at **${a}**?`,
    range: 'How many centimetres did the candle burn down between **18:00** and **20:30**?',
    show: (v) => `${v} cm`, gap: (v) => `${v} cm`, box: { suffix: 'cm' }, gapBox: { suffix: 'cm' },
  },
  {
    title: 'Money in a savings jar', axis: 'Money (£)', labels: MONTHS.slice(0, 6), shape: 'rise', scale: 5, floor: 2,
    intro: 'The graph shows how much money was in a savings jar at the end of each month.',
    when: (l) => `in ${l}`,
    at: (l) => `How much money was in the jar in **${l}**?`,
    change: (a, b) => `How much more money was in the jar in **${b}** than in **${a}**?`,
    range: 'How much did the money in the jar go up from **January** to **June**?',
    show: (v) => `£${v}`, gap: (v) => `£${v}`, box: { prefix: '£' }, gapBox: { prefix: '£' },
  },
  {
    title: 'People in a swimming pool', axis: 'Number of people', labels: ['09:00', '10:00', '11:00', '12:00', '13:00', '14:00'], shape: 'peak', scale: 5, floor: 2,
    intro: 'The graph shows how many people were in a swimming pool during one morning.',
    when: (l) => `at ${l}`,
    at: (l) => `How many people were in the pool at **${l}**?`,
    change: (a, b) => `What is the difference between the number of people in the pool at **${a}** and at **${b}**?`,
    range: 'What is the difference between the **highest** and the **lowest** number of people in the pool?',
    show: (v) => `${v}`, gap: (v) => `${v} people`, box: { suffix: 'people' }, gapBox: { suffix: 'people' },
  },
];

/** Six readings from 0 to 24, all even (so every point sits on a line of the grid), in the trend's shape. */
function readings(rng: Rng, shape: Trend['shape'], floor: number): number[] {
  return retry(() => {
    let v: number[];
    if (shape === 'peak') {
      const peak = rng.int(2, 4);
      v = [rng.int(1, 5) * 2];
      for (let i = 1; i < 6; i++) v.push(v[i - 1] + (i <= peak ? 1 : -1) * rng.pick([2, 4]));
    } else {
      v = [rng.int(1, 3) * 2];
      for (let i = 1; i < 6; i++) v.push(v[i - 1] + rng.pick([0, 2, 2, 4, 4, 6]));
      if (shape === 'fall') v.reverse();
    }
    return v.every((x) => x >= floor && x <= 24) && new Set(v).size >= 4 ? v : undefined;
  });
}

export const lineGraphs: ReasoningType = {
  id: 'r-line-graph',
  label: 'Line graphs',
  topic: 'statistics',
  generate(rng, d) {
    const t = rng.pick(TRENDS);
    const values = readings(rng, t.shape, t.floor).map((v) => v * t.scale);
    const labels = t.labels;
    // As drawn under the graph: "Wed" for Wednesday, "Apr" for April.
    const drawn = labels.some((l) => l.length > 5) ? short(labels) : labels;
    const chart = { b: 'line' as const, title: t.title, labels: drawn, values, axis: t.axis, min: 0, max: 24 * t.scale, step: 2 * t.scale };
    if (d === 1) {
      const i = rng.int(0, labels.length - 1);
      return draft(
        [text(t.intro), chart, text(t.at(labels[i]))],
        number(t.box),
        nums(values[i]),
        steps(
          `Find ${drawn[i] === labels[i] ? labels[i] : `${labels[i]} (${drawn[i]})`} along the bottom and go straight up to the point on the line.`,
          `From the point, go straight across to the scale at the side. It reads **${t.show(values[i])}**.`,
        ),
      );
    }
    if (d === 2) {
      const [i, j] = retry(() => {
        const a = rng.int(0, 2);
        const b = rng.int(a + 1, labels.length - 1);
        return values[a] !== values[b] ? [a, b] : undefined;
      });
      const [hi, lo] = [Math.max(values[i], values[j]), Math.min(values[i], values[j])];
      return draft(
        [text(t.intro), chart, text(t.change(labels[i], labels[j]))],
        number(t.gapBox),
        nums(hi - lo),
        steps(
          `Read both points on the line: ${t.when(labels[i])} it was ${t.show(values[i])} and ${t.when(labels[j])} it was ${t.show(values[j])}.`,
          `Find the difference: ${hi} − ${lo} = **${t.gap(hi - lo)}**.`,
        ),
      );
    }
    const [hi, lo] = [Math.max(...values), Math.min(...values)];
    const [first, last] = [labels[0], labels[labels.length - 1]];
    return draft(
      [text(t.intro), chart, text(t.range)],
      number(t.gapBox),
      nums(hi - lo),
      steps(
        t.shape === 'peak'
          ? `Find the highest point on the line and the lowest point: they are at ${t.show(hi)} and ${t.show(lo)}.`
          : `Read the first and the last point: ${t.when(first)} it was ${t.show(values[0])} and ${t.when(last)} it was ${t.show(values[values.length - 1])}.`,
        `Find the difference: ${hi} − ${lo} = **${t.gap(hi - lo)}**.`,
      ),
    );
  },
};

// ---- Pie charts ----

/** What the children chose (the wording keeps to "children chose …", which the checks read). */
const CHOICES = [
  { title: 'Favourite sport', chose: 'their favourite sport', labels: ['Football', 'Swimming', 'Tennis', 'Dance', 'Cricket'] },
  { title: 'Favourite fruit', chose: 'their favourite fruit', labels: ['Apple', 'Banana', 'Grapes', 'Orange', 'Pear'] },
  { title: 'Favourite pet', chose: 'the pet they like best', labels: ['Dog', 'Cat', 'Rabbit', 'Fish', 'Hamster'] },
  { title: 'Favourite subject', chose: 'their favourite subject', labels: ['Maths', 'English', 'Science', 'Art', 'PE'] },
  { title: 'School trip', chose: 'where to go on a school trip', labels: ['Zoo', 'Museum', 'Beach', 'Farm', 'Castle'] },
  { title: 'After-school clubs', chose: 'an after-school club', labels: ['Art', 'Chess', 'Choir', 'Coding', 'Drama'] },
  { title: 'Favourite ice cream', chose: 'their favourite ice cream', labels: ['Vanilla', 'Chocolate', 'Mint', 'Lemon', 'Toffee'] },
  { title: 'Favourite colour', chose: 'their favourite colour', labels: ['Red', 'Blue', 'Green', 'Yellow', 'Purple'] },
];

/** Shares of the circle as [numerator, denominator]: halves and quarters, then eighths, then any angle. */
const SHARES: Record<1 | 2 | 3, [number, number][][]> = {
  1: [[[1, 2], [1, 4], [1, 4]], [[1, 4], [1, 2], [1, 4]], [[1, 4], [1, 4], [1, 2]], [[1, 4], [1, 4], [1, 4], [1, 4]]],
  2: [
    [[1, 2], [1, 8], [1, 4], [1, 8]], [[3, 8], [1, 8], [1, 4], [1, 4]], [[1, 4], [3, 8], [1, 8], [1, 4]],
    [[1, 2], [1, 4], [1, 8], [1, 8]], [[3, 8], [3, 8], [1, 8], [1, 8]], [[1, 2], [3, 8], [1, 8]],
  ],
  3: [
    [[1, 3], [1, 6], [1, 4], [1, 4]], [[5, 12], [1, 4], [1, 6], [1, 6]], [[1, 3], [1, 3], [1, 4], [1, 12]],
    [[1, 2], [1, 3], [1, 6]], [[1, 3], [1, 4], [1, 4], [1, 6]], [[5, 12], [1, 3], [1, 4]],
    [[2, 5], [3, 10], [3, 10]], [[3, 10], [3, 10], [1, 5], [1, 5]],
  ],
};

export const pieCharts: ReasoningType = {
  id: 'r-pie-chart',
  label: 'Pie charts',
  topic: 'statistics',
  generate(rng, d) {
    return retry(() => {
      const theme = rng.pick(CHOICES);
      const shares = rng.pick(SHARES[d]);
      const labels = rng.shuffle(theme.labels).slice(0, shares.length);
      const turns = shares.map(([n, den]) => n / den);
      const total = rng.pick(d === 3 ? [36, 40, 48, 60, 72, 80, 90, 120, 180, 240] : [24, 32, 40, 48, 64, 80, 96, 120, 160, 200]);
      const i = rng.int(0, labels.length - 1);
      const answer = total * turns[i];
      // Every sector stands for a whole number of children.
      if (turns.some((turn) => !Number.isInteger(total * turn)) || shares.some(([n, den]) => (total * n) % den !== 0)) return undefined;
      // Every sector must be readable without judging by eye. Right angles carry a mark, but a
      // 45° or 135° sector cannot be told from its neighbours, so at difficulty 2 every sector
      // that is not a right angle shows its angle (at difficulty 3 every sector does).
      const rightAngle = (turn: number) => Math.abs(turn - 1 / 4) < 1e-9;
      const showAngle = (turn: number) => d === 3 || (d === 2 && !rightAngle(turn));
      const slices = labels.map((label, k) => ({ label: showAngle(turns[k]) ? `${label} ${Math.round(turns[k] * 360)}°` : label, turn: turns[k] }));
      const chart = { b: 'pie' as const, title: theme.title, slices };
      const note = d === 3 ? 'The angle of each sector is shown.' : d === 2 ? 'Right angles are marked and the other angles are shown.' : 'Right angles are marked.';
      // The sector as a fraction of the circle, then that fraction of the children.
      const [n, den] = shares[i];
      const angle = (360 * n) / den;
      const one = total / den;
      const fraction =
        !showAngle(turns[i]) && den === 4
          ? `The ${labels[i]} sector has a right-angle mark. A right angle is 90°, which is [[1/4]] of the full turn of 360°.`
          : !showAngle(turns[i])
            ? `The two straight edges of the ${labels[i]} sector make one straight line, so it is [[1/2]] of the circle.`
            : n === 1
              ? `A full turn is 360°. 360 ÷ ${angle} = ${den}, so the ${labels[i]} sector (${angle}°) is [[1/${den}]] of the circle.`
              : `A full turn is 360°. ${360 / den}° is [[1/${den}]] of it (360 ÷ ${360 / den} = ${den}), and ${angle}° is ${n} lots of ${360 / den}°, so ${labels[i]} is [[${n}/${den}]] of the circle.`;
      const share =
        n === 1
          ? `[[1/${den}]] of ${total} = ${total} ÷ ${den} = **${answer}** children.`
          : `[[1/${den}]] of ${total} is ${total} ÷ ${den} = ${one}, so [[${n}/${den}]] is ${n} × ${one} = **${answer}** children.`;
      return draft(
        [text(`**${total}** children chose ${theme.chose}. The pie chart shows the results. ${note}`), chart, text(`How many children chose **${labels[i]}**?`)],
        number({ suffix: 'children' }),
        nums(answer),
        steps(fraction, share),
      );
    });
  },
};

// ---- Mean ----

const count = (n: number) => numberWords(n);
const ORDINAL: Record<number, string> = { 4: 'fourth', 5: 'fifth' };

/** A set of values in a story: how many, their range, the question, and the unit of the answer. */
interface DataSet {
  lo: number;
  hi: number;
  say: (list: string, n: number, name: string) => string;
  box?: NumberBox;
}

const MEAN_OF: DataSet[] = [
  { lo: 5, hi: 30, say: (list) => `Find the **mean** of these numbers:\n**${list}**` },
  { lo: 5, hi: 30, say: (list, n) => `Here are ${count(n)} numbers.\n**${list}**\nWhat is their **mean**?` },
  { lo: 8, hi: 20, say: (list, n, name) => `${name} takes ${count(n)} spelling tests. The scores are **${list}**.\nWhat is ${name}'s **mean** score?` },
  { lo: 12, hi: 40, say: (list, n) => `The heights of ${count(n)} bean plants, in centimetres, are **${list}**.\nWhat is the **mean** height of the plants?`, box: { suffix: 'cm' } },
  { lo: 3, hi: 16, say: (list, n) => `${capitalise(count(n))} cousins are aged **${list}**.\nWhat is their **mean** age?`, box: { suffix: 'years' } },
  { lo: 15, hi: 60, say: (list, n) => `A shop sells **${list}** ice creams on ${count(n)} days.\nWhat is the **mean** number of ice creams sold each day?` },
  { lo: 2, hi: 15, say: (list, n) => `${capitalise(count(n))} parcels have masses, in kilograms, of **${list}**.\nWhat is the **mean** mass of a parcel?`, box: { suffix: 'kg' } },
  { lo: 8, hi: 26, say: (list, n) => `The midday temperatures on ${count(n)} days, in °C, were **${list}**.\nWhat was the **mean** midday temperature?`, box: { suffix: '°C' } },
  { lo: 2, hi: 12, say: (list, n, name) => `${name} goes running on ${count(n)} days. The distances, in kilometres, are **${list}**.\nWhat is the **mean** distance ${name} runs?`, box: { suffix: 'km' } },
  { lo: 6, hi: 30, say: (list, n) => `${capitalise(count(n))} children count their stickers. They have **${list}** stickers.\nWhat is the **mean** number of stickers?` },
  { lo: 5, hi: 40, say: (list, n) => `${capitalise(count(n))} friends have saved these amounts, in pounds: **${list}**.\nWhat is the **mean** amount saved?`, box: { prefix: '£' } },
];

/** The mean is given and one value is missing: `say(mean, list of the known values, how many in all, name)`. */
const MISSING_VALUE: { lo: number; hi: number; say: (m: number, list: string, n: number, name: string) => string; box?: NumberBox }[] = [
  {
    lo: 2, hi: 25,
    say: (m, list, n) => `The mean of **${count(n)}** numbers is **${m}**. ${capitalise(count(n - 1))} of the numbers are **${list}**.\nWhat is the ${ORDINAL[n]} number?`,
  },
  {
    lo: 8, hi: 20,
    say: (m, list, n, name) => `${name} takes ${count(n)} spelling tests and has a mean score of **${m}**. The first ${count(n - 1)} scores are **${list}**.\nWhat is the score in the last test?`,
  },
  {
    lo: 2, hi: 15, box: { suffix: 'kg' },
    say: (m, list, n) => `The mean mass of ${count(n)} parcels is **${m} kg**. ${capitalise(count(n - 1))} of the parcels have masses, in kilograms, of **${list}**.\nWhat is the mass of the other parcel?`,
  },
  {
    lo: 3, hi: 16, box: { suffix: 'years' },
    say: (m, list, n) => `The mean age of ${count(n)} cousins is **${m}**. ${capitalise(count(n - 1))} of them are aged **${list}**.\nHow old is the other cousin?`,
  },
  {
    lo: 6, hi: 24, box: { suffix: 'goals' },
    say: (m, list, n) => `A netball team plays ${count(n)} matches and scores a mean of **${m}** goals. In the first ${count(n - 1)} matches it scores **${list}** goals.\nHow many goals does the team score in the last match?`,
  },
  {
    lo: 2, hi: 12, box: { suffix: 'km' },
    say: (m, list, n, name) => `${name} walks a mean distance of **${m} km** a day for ${count(n)} days. On the first ${count(n - 1)} days the distances, in kilometres, are **${list}**.\nHow far does ${name} walk on the last day?`,
  },
  {
    lo: 8, hi: 45, box: { suffix: 'passengers' },
    say: (m, list, n) => `A bus makes ${count(n)} journeys. The mean number of passengers is **${m}**. On ${count(n - 1)} of the journeys there are **${list}** passengers.\nHow many passengers are on the other journey?`,
  },
  {
    lo: 5, hi: 40, box: { suffix: 'pages' },
    say: (m, list, n) => `${capitalise(count(n))} children read a mean of **${m}** pages each in one evening. ${capitalise(count(n - 1))} of them read **${list}** pages.\nHow many pages does the other child read?`,
  },
  {
    lo: 20, hi: 60, box: { suffix: 'cm' },
    say: (m, list, n) => `The mean height of ${count(n)} bean plants is **${m} cm**. ${capitalise(count(n - 1))} of the plants have heights, in centimetres, of **${list}**.\nHow tall is the other plant?`,
  },
];

/** A table of values to find the mean of. `rows` gives the row labels (and so how many values). */
const MEAN_TABLES: { intro: (name: string) => string; head: [string, string]; rows: (rng: Rng) => string[]; lo: number; hi: number; ask: string; box?: NumberBox }[] = [
  {
    intro: () => 'The table shows how many goals a team scored in five matches.', head: ['Match', 'Goals'],
    rows: () => [1, 2, 3, 4, 5].map((k) => `Match ${k}`), lo: 0, hi: 6, ask: 'What was the **mean** number of goals per match?',
  },
  {
    intro: (name) => `The table shows how many minutes ${name} spent reading on five days.`, head: ['Day', 'Minutes'],
    rows: () => DAYS.slice(0, 5), lo: 10, hi: 45, ask: 'What was the **mean** number of minutes per day?', box: { suffix: 'minutes' },
  },
  {
    intro: () => 'The table shows the temperature at midday on five days.', head: ['Day', 'Temperature (°C)'],
    rows: () => DAYS.slice(0, 5), lo: 9, hi: 24, ask: 'What was the **mean** midday temperature?', box: { suffix: '°C' },
  },
  {
    intro: () => 'The table shows how many books five children read in one term.', head: ['Name', 'Books read'],
    rows: (rng) => rng.shuffle(NAMES).slice(0, 5), lo: 2, hi: 15, ask: 'What is the **mean** number of books read?',
  },
  {
    intro: () => 'The table shows the distance that five friends travel to school each day.', head: ['Name', 'Distance (km)'],
    rows: (rng) => rng.shuffle(NAMES).slice(0, 5), lo: 1, hi: 9, ask: 'What is the **mean** distance they travel to school each day?', box: { suffix: 'km' },
  },
  {
    intro: (name) => `The table shows the points ${name} scored in four basketball games.`, head: ['Game', 'Points'],
    rows: () => [1, 2, 3, 4].map((k) => `Game ${k}`), lo: 4, hi: 20, ask: 'What was the **mean** number of points per game?',
  },
  {
    intro: () => 'The table shows the rainfall in a town on five days.', head: ['Day', 'Rainfall (mm)'],
    rows: () => DAYS.slice(0, 5), lo: 0, hi: 18, ask: 'What was the **mean** rainfall per day?', box: { suffix: 'mm' },
  },
  {
    intro: () => 'The table shows how many tickets were sold for a school play on four nights.', head: ['Night', 'Tickets sold'],
    rows: () => DAYS.slice(2, 6), lo: 40, hi: 120, ask: 'What was the **mean** number of tickets sold per night?',
  },
  {
    intro: () => 'The table shows how many lengths six children swam in a swimming lesson.', head: ['Name', 'Lengths'],
    rows: (rng) => rng.shuffle(NAMES).slice(0, 6), lo: 4, hi: 24, ask: 'What is the **mean** number of lengths swum?',
  },
];

const MEAN_RULE = 'To find the mean, add the values and divide by how many there are.';

/** "**14** cm", "**£14**", "**14**": the answer with the unit of its box. */
const boxed = (value: string, box: NumberBox = {}) => `**${box.prefix ?? ''}${value}**${box.suffix ? (box.suffix === '°C' ? '°C' : ` ${box.suffix}`) : ''}`;

export const mean: ReasoningType = {
  id: 'r-mean',
  label: 'Mean',
  topic: 'statistics',
  generate(rng, d) {
    const name = rng.pick(NAMES);
    return retry(() => {
      if (d === 1) {
        const set = rng.pick(MEAN_OF);
        const n = rng.int(4, 5);
        const values = Array.from({ length: n }, () => rng.int(set.lo, set.hi));
        const total = sum(values);
        if (total % n) return undefined;
        return draft(
          [text(set.say(values.join(', '), n, name))],
          number(set.box),
          nums(total / n),
          steps(MEAN_RULE, `${values.join(' + ')} = ${total}.`, `There are ${n} values: ${total} ÷ ${n} = ${boxed(String(total / n), set.box)}.`),
        );
      }
      if (d === 2) {
        const set = rng.pick(MISSING_VALUE);
        const n = rng.int(4, 5);
        const values = Array.from({ length: n }, () => rng.int(set.lo, set.hi));
        const total = sum(values);
        if (total % n) return undefined;
        const known = values.slice(0, -1);
        const missing = values[n - 1];
        return draft(
          [text(set.say(total / n, known.join(', '), n, name))],
          number(set.box),
          nums(missing),
          steps(
            `The mean is the total divided by how many there are, so the total is the mean × how many: ${total / n} × ${n} = ${total}.`,
            `The ${count(n - 1)} values you know add up to ${known.join(' + ')} = ${sum(known)}.`,
            `The missing value is what is left: ${total} − ${sum(known)} = ${boxed(String(missing), set.box)}.`,
          ),
        );
      }
      const set = rng.pick(MEAN_TABLES);
      const rows = set.rows(rng);
      const n = rows.length;
      const values = rows.map(() => rng.int(set.lo, set.hi));
      const total = sum(values);
      // An answer with at most one decimal place.
      if (!total || (total * 10) % n) return undefined;
      const answer = rat(total, n);
      return draft(
        [text(set.intro(name)), { b: 'table', head: set.head, rows: rows.map((r, i) => [r, String(values[i])]) }, text(set.ask)],
        number({ ...set.box, decimal: true }),
        nums(answer),
        steps(
          MEAN_RULE,
          `${values.join(' + ')} = ${total}.`,
          `There are ${n} values${values.includes(0) ? ' (a 0 still counts as one of them)' : ''}: ${total} ÷ ${n} = ${boxed(fmt(answer), set.box)}.`,
        ),
      );
    });
  },
};

// ---- Tables ----

/** A table with two columns of numbers for each row, and how each kind of question about it is worded. */
interface TwoWay {
  intro: string;
  head: [string, string, string];
  rows: (rng: Rng) => string[];
  lo: number;
  hi: number;
  rowTotal: (row: string) => string;
  colTotal: (col: string) => string;
  /** The question for a missing number: `col` is the column heading in lower case. */
  missing: (col: string, row: string) => string;
  most: string;
  fewest: string;
}

/** Four rows chosen from a list, kept in the order of the list (days stay in order). */
const fourOf = (list: string[]) => (rng: Rng) => {
  const keep = new Set(rng.shuffle(list).slice(0, 4));
  return list.filter((x) => keep.has(x));
};

const TWO_WAY: TwoWay[] = [
  {
    intro: 'The table shows how many boys and girls go to each after-school club.',
    head: ['Club', 'Boys', 'Girls'], rows: (rng) => rng.shuffle(['Art', 'Chess', 'Choir', 'Coding', 'Drama']).slice(0, 4), lo: 3, hi: 19,
    rowTotal: (r) => `How many children go to **${r}** club altogether?`,
    colTotal: (c) => `How many **${c}** go to these four clubs altogether?`,
    missing: (c, r) => `How many ${c} go to **${r}** club?`,
    most: 'Which club has the **most** children altogether? Tick one.',
    fewest: 'Which club has the **fewest** children altogether? Tick one.',
  },
  {
    intro: 'The table shows how many adults and children visited a museum on four days.',
    head: ['Day', 'Adults', 'Children'], rows: fourOf(DAYS), lo: 12, hi: 60,
    rowTotal: (r) => `How many people visited the museum on **${r}**?`,
    colTotal: (c) => `How many **${c}** visited the museum on these four days altogether?`,
    missing: (c, r) => `How many ${c} visited the museum on **${r}**?`,
    most: 'On which day did the **most** people visit the museum? Tick one.',
    fewest: 'On which day did the **fewest** people visit the museum? Tick one.',
  },
  {
    intro: 'The table shows the points four teams scored in the two rounds of a quiz.',
    head: ['Team', 'Round 1', 'Round 2'], rows: fourOf(['Lions', 'Tigers', 'Eagles', 'Sharks', 'Wolves']), lo: 8, hi: 30,
    rowTotal: (r) => `How many points did the **${r}** score altogether?`,
    colTotal: (c) => `How many points did the four teams score in **${c}** altogether?`,
    missing: (c, r) => `How many points did the **${r}** score in ${c}?`,
    most: 'Which team scored the **most** points altogether? Tick one.',
    fewest: 'Which team scored the **fewest** points altogether? Tick one.',
  },
  {
    intro: 'The table shows the story books and the information books each class borrowed from the library.',
    head: ['Class', 'Story books', 'Information books'], rows: () => ['Class 3', 'Class 4', 'Class 5', 'Class 6'], lo: 5, hi: 40,
    rowTotal: (r) => `How many books did **${r}** borrow altogether?`,
    colTotal: (c) => `How many **${c}** did the four classes borrow altogether?`,
    missing: (c, r) => `How many ${c} did **${r}** borrow?`,
    most: 'Which class borrowed the **most** books altogether? Tick one.',
    fewest: 'Which class borrowed the **fewest** books altogether? Tick one.',
  },
  {
    intro: 'The table shows the adult tickets and the child tickets sold for a school play on four nights.',
    head: ['Night', 'Adult tickets', 'Child tickets'], rows: () => DAYS.slice(2, 6), lo: 15, hi: 70,
    rowTotal: (r) => `How many tickets were sold for **${r}** night altogether?`,
    colTotal: (c) => `How many **${c}** were sold for the four nights altogether?`,
    missing: (c, r) => `How many ${c} were sold for **${r}** night?`,
    most: 'For which night were the **most** tickets sold? Tick one.',
    fewest: 'For which night were the **fewest** tickets sold? Tick one.',
  },
  {
    intro: 'The table shows how many kilometres four friends cycled on Saturday and on Sunday.',
    head: ['Name', 'Saturday', 'Sunday'], rows: (rng) => rng.shuffle(NAMES).slice(0, 4), lo: 4, hi: 25,
    rowTotal: (r) => `How many kilometres did **${r}** cycle altogether?`,
    colTotal: (c) => `How many kilometres did the four friends cycle on **${capitalise(c)}** altogether?`,
    missing: (c, r) => `How many kilometres did **${r}** cycle on ${capitalise(c)}?`,
    most: 'Who cycled the **most** kilometres altogether? Tick one.',
    fewest: 'Who cycled the **fewest** kilometres altogether? Tick one.',
  },
];

export const tables: ReasoningType = {
  id: 'r-table',
  label: 'Tables',
  topic: 'statistics',
  generate(rng, d) {
    const t = rng.pick(TWO_WAY);
    const rows = t.rows(rng);
    const [first, second] = retry(() => {
      const a = rows.map(() => rng.int(t.lo, t.hi));
      const b = rows.map(() => rng.int(t.lo, t.hi));
      const totals = a.map((x, i) => x + b[i]);
      // One row with the largest total and one with the smallest.
      const once = (v: number) => totals.filter((x) => x === v).length === 1;
      return once(Math.max(...totals)) && once(Math.min(...totals)) ? [a, b] : undefined;
    });
    const totals = rows.map((_, i) => first[i] + second[i]);
    const cols = [first, second];
    // Column headings inside a sentence: "boys", "information books", but "Round 1".
    const inSentence = (heading: string) => (/\d/.test(heading) ? heading : heading.toLowerCase());
    const plain: Block = { b: 'table', head: t.head, rows: rows.map((r, k) => [r, String(first[k]), String(second[k])]) };
    if (d === 1) {
      if (rng.chance(0.3)) {
        const c = rng.int(0, 1);
        return draft(
          [text(t.intro), plain, text(t.colTotal(inSentence(t.head[c + 1])))],
          number(),
          nums(sum(cols[c])),
          steps(`Go down the "${t.head[c + 1]}" column and add its four numbers.`, `${cols[c].join(' + ')} = **${fmt(sum(cols[c]))}**.`),
        );
      }
      const i = rng.int(0, 3);
      return draft(
        [text(t.intro), plain, text(t.rowTotal(rows[i]))],
        number(),
        nums(totals[i]),
        steps(`Find the ${rows[i]} row and read its two numbers: ${first[i]} and ${second[i]}.`, `"Altogether" means add: ${first[i]} + ${second[i]} = **${totals[i]}**.`),
      );
    }
    if (d === 2) {
      // Total column given, one cell missing.
      const i = rng.int(0, 3);
      const c = rng.chance(0.7) ? 1 : 0;
      const cell = (col: number, k: number) => (col === c && k === i ? '?' : String(cols[col][k]));
      return draft(
        [
          text(`${t.intro} One number is missing.`),
          { b: 'table', head: [...t.head, 'Total'], rows: rows.map((r, k) => [r, cell(0, k), cell(1, k), String(totals[k])]) },
          text(t.missing(inSentence(t.head[c + 1]), rows[i])),
        ],
        number(),
        nums(cols[c][i]),
        steps(
          `Look along the ${rows[i]} row: the total is ${totals[i]} and the number you know is ${cols[1 - c][i]}.`,
          `The two numbers add up to the total, so subtract: ${totals[i]} − ${cols[1 - c][i]} = **${cols[c][i]}**.`,
        ),
      );
    }
    const most = rng.chance(0.6);
    const target = most ? Math.max(...totals) : Math.min(...totals);
    const best = totals.indexOf(target);
    const { input, answer } = choices(rng, [rows[best]], rows.filter((_, k) => k !== best));
    return draft(
      [text(t.intro), plain, text(most ? t.most : t.fewest)],
      input,
      answer,
      steps(
        'Add the two numbers in every row before you compare.',
        `${rows.map((r, k) => `${r}: ${first[k]} + ${second[k]} = ${totals[k]}`).join('; ')}.`,
        `The ${most ? 'largest' : 'smallest'} total is ${target}, so the answer is **${rows[best]}**.`,
      ),
    );
  },
};
