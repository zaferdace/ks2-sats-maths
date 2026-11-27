// Reading number lines, measuring scales and conversion graphs.
import { add, mul, rat, type Rational } from '../../math/rational';
import { retry } from '../build';
import type { Block, NumberBox, ReasoningDraft, ReasoningType } from '../types';
import { draft, fmt, NAMES, number, nums, steps, text } from './helpers';

const ARROW = 'What number is the arrow pointing to?';

/** Tick indexes 1 … ticks − 1 that carry no label. */
const unlabelled = (ticks: number, per: number): number[] => Array.from({ length: ticks - 1 }, (_, i) => i + 1).filter((i) => i % per !== 0);

/**
 * A number line from `start` in `ticks` equal steps of `step`, labelled every `per` ticks, with the
 * arrow at `arrow` (a tick index, or halfway between two: 3.5). Returns the figure, the value at the
 * arrow and how to read it: what one step is worth, then counting from the nearer label.
 */
function numberLine(start: Rational, step: Rational, per: number, segments: number, arrow: number) {
  const ticks = per * segments;
  const at = (i: number) => add(start, mul(step, rat(Math.round(i * 2), 2)));
  const block: Block = {
    b: 'numberline',
    ticks,
    labels: Array.from({ length: segments + 1 }, (_, k) => ({ at: k * per, text: fmt(at(k * per)) })),
    arrow,
  };
  const value = at(arrow);
  const lo = Math.floor(arrow / per) * per;
  const hi = lo + per;
  const span = mul(step, rat(per));
  const stepLine = `From ${fmt(at(lo))} to ${fmt(at(hi))} is ${fmt(span)}, in ${per} equal steps, so each step is ${fmt(span)} ÷ ${per} = ${fmt(step)}.`;
  if (!Number.isInteger(arrow)) {
    const below = Math.floor(arrow);
    const half = mul(step, rat(1, 2));
    return {
      block,
      value,
      explain: steps(
        stepLine,
        `The arrow is halfway between the marks for ${fmt(at(below))} and ${fmt(at(below + 1))}.`,
        `Half a step is ${fmt(half)}: ${fmt(at(below))} + ${fmt(half)} = **${fmt(value)}**.`,
      ),
    };
  }
  const up = arrow - lo;
  const down = hi - arrow;
  /** The marks passed on the way to the arrow: 220 → 240 → **260**. */
  const chain = (from: number, dir: 1 | -1, count: number) =>
    Array.from({ length: count }, (_, k) => fmt(at(from + dir * (k + 1))))
      .map((v, k) => (k === count - 1 ? `**${v}**` : v))
      .join(' → ');
  const countLine =
    up <= down
      ? up === 1
        ? `The arrow is 1 step after ${fmt(at(lo))}: ${fmt(at(lo))} + ${fmt(step)} = **${fmt(value)}**.`
        : `Count on ${up} steps from ${fmt(at(lo))}: ${chain(lo, 1, up)}.`
      : down === 1
        ? `The arrow is 1 step before ${fmt(at(hi))}: ${fmt(at(hi))} − ${fmt(step)} = **${fmt(value)}**.`
        : `The arrow is nearer to ${fmt(at(hi))}, so count back ${down} steps from it: ${chain(hi, -1, down)}.`;
  return { block, value, explain: steps(stepLine, countLine) };
}

export const numberLines: ReasoningType = {
  id: 'r-number-line',
  label: 'Number lines',
  topic: 'place-value',
  generate(rng, d) {
    if (d === 1) {
      // Whole numbers: the pupil works out what each small step is worth.
      const [step, per] = rng.pick([[2, 5], [5, 4], [5, 10], [10, 5], [10, 10], [20, 5], [25, 4], [50, 4], [50, 10], [100, 5], [100, 10], [250, 4]]);
      const segments = rng.int(1, 2);
      const start = rat(step * per * rng.int(0, 9));
      const arrow = rng.pick(unlabelled(per * segments, per));
      const { block, value, explain } = numberLine(start, rat(step), per, segments, arrow);
      return draft([text(ARROW), block], number(), nums(value), explain);
    }
    if (d === 2) {
      if (rng.chance(0.5)) {
        // Tenths and hundredths: 3 to 4 in tenths, 2.3 to 2.4 in hundredths, 0 to 1 in quarters.
        const [n, den, per] = rng.pick([[1, 10, 10], [2, 10, 5], [1, 4, 4], [1, 100, 10], [2, 100, 5], [5, 100, 10]]);
        const step = rat(n, den);
        const span = mul(step, rat(per));
        const start = mul(span, rat(span.d === 1 ? rng.int(0, 9) : rng.int(10, 59)));
        const segments = rng.int(1, 2);
        const arrow = rng.pick(unlabelled(per * segments, per));
        const { block, value, explain } = numberLine(start, step, per, segments, arrow);
        return draft([text(ARROW), block], number({ decimal: true }), nums(value), explain);
      }
      // Negative numbers: the line crosses zero and the arrow is below it.
      return retry(() => {
        const [step, per] = rng.pick([[1, 5], [2, 5], [5, 2], [5, 4], [10, 5]]);
        const span = step * per;
        const segments = rng.int(2, 3);
        const start = rat(-span * rng.int(1, segments - 1));
        const arrow = rng.pick(unlabelled(per * segments, per));
        const { block, value, explain } = numberLine(start, rat(step), per, segments, arrow);
        return value.n < 0 ? draft([text(ARROW), block], number({ negative: true }), nums(value), explain) : undefined;
      });
    }
    const kind = rng.pick(['large', 'negative decimal', 'halfway'] as const);
    if (kind === 'large') {
      // 40,000 to 50,000 in four steps of 2,500; KS2 numbers go up to 10,000,000.
      const span = 10 ** rng.int(3, 6);
      const per = rng.pick([4, 5, 8, 10]);
      const segments = rng.int(1, 2);
      const start = rat(span * rng.int(1, Math.min(9, 10 - segments)));
      const arrow = rng.pick(unlabelled(per * segments, per));
      const { block, value, explain } = numberLine(start, rat(span, per), per, segments, arrow);
      return draft([text(ARROW), block], number(), nums(value), explain);
    }
    if (kind === 'negative decimal') {
      return retry(() => {
        const [n, den, per] = rng.pick([[1, 10, 5], [2, 10, 5], [1, 4, 4], [1, 2, 4]]);
        const step = rat(n, den);
        const span = mul(step, rat(per));
        const segments = rng.int(2, 3);
        const start = mul(span, rat(-rng.int(1, segments - 1)));
        const arrow = rng.pick(unlabelled(per * segments, per));
        const { block, value, explain } = numberLine(start, step, per, segments, arrow);
        return value.n < 0 ? draft([text(ARROW), block], number({ negative: true, decimal: true }), nums(value), explain) : undefined;
      });
    }
    // Halfway between two marks: one more decimal place (or a 5 in the next place).
    const [n, den, per] = rng.pick([[1, 10, 10], [1, 1, 10], [10, 1, 10], [100, 1, 10], [1, 10, 5]]);
    const step = rat(n, den);
    const span = mul(step, rat(per));
    const start = mul(span, rat(rng.int(1, 9)));
    const arrow = rng.int(0, per - 1) + 0.5;
    const { block, value, explain } = numberLine(start, step, per, 1, arrow);
    return draft(
      [text(`The arrow points exactly **halfway** between two marks.\n${ARROW}`), block],
      number({ decimal: true }),
      nums(value),
      explain,
    );
  },
};

/** Measuring jugs in millilitres: top mark, a label every `label` ml, a mark every `step` ml. */
const JUGS = {
  easy: [
    { max: 500, label: 100, step: 20 },
    { max: 500, label: 100, step: 50 },
    { max: 400, label: 100, step: 20 },
    { max: 300, label: 100, step: 20 },
    { max: 200, label: 50, step: 10 },
    { max: 250, label: 50, step: 10 },
    { max: 1000, label: 200, step: 50 },
    { max: 1000, label: 100, step: 50 },
    { max: 800, label: 200, step: 50 },
    { max: 600, label: 200, step: 50 },
  ],
  hard: [
    { max: 500, label: 100, step: 25 },
    { max: 1000, label: 250, step: 50 },
    { max: 1000, label: 500, step: 100 },
    { max: 2000, label: 500, step: 100 },
    { max: 1500, label: 500, step: 100 },
    { max: 400, label: 200, step: 25 },
    { max: 600, label: 200, step: 25 },
    { max: 300, label: 100, step: 25 },
    { max: 750, label: 250, step: 50 },
  ],
};

/** Thermometers in °C: bottom and top marks, a label every 10 degrees, a mark every `step` degrees. */
const THERMOMETERS = [
  { lo: -10, hi: 30, step: 2 },
  { lo: -20, hi: 20, step: 2 },
  { lo: -20, hi: 30, step: 5 },
  { lo: -30, hi: 20, step: 5 },
  { lo: -10, hi: 40, step: 5 },
];

function jug(max: number, label: number, step: number, level: number): Block {
  const ticks = max / step;
  const per = label / step;
  return {
    b: 'scale',
    kind: 'jug',
    ticks,
    labels: Array.from({ length: ticks / per }, (_, k) => ({ at: (k + 1) * per, text: fmt((k + 1) * label) })),
    level,
    unit: 'ml',
  };
}

function thermometer(lo: number, hi: number, step: number, level: number): Block {
  const ticks = (hi - lo) / step;
  const per = 10 / step;
  return {
    b: 'scale',
    kind: 'thermometer',
    ticks,
    labels: Array.from({ length: ticks / per + 1 }, (_, k) => ({ at: k * per, text: fmt(lo + k * 10) })),
    level,
    unit: '°C',
  };
}

/**
 * How to read a scale: what one small step is worth, then counting from the nearer label.
 * `base` is the value at the bottom mark; `final` puts the reading in bold, as the answer.
 */
function reading(o: { what: string; base: number; step: number; per: number; level: number; unit: 'ml' | '°C'; final: boolean }): string[] {
  const gap = o.step * o.per;
  const u = o.unit === 'ml' ? ' ml' : '°C';
  const at = (i: number) => fmt(o.base + i * o.step);
  const shown = o.final ? `**${at(o.level)}**` : at(o.level);
  const lo = Math.floor(o.level / o.per) * o.per;
  const up = o.level - lo;
  const down = o.per - up;
  const stepLine = `The labels go up in ${fmt(gap)}s, with ${o.per} small steps from one label to the next, so each small step is ${fmt(gap)} ÷ ${o.per} = ${o.step}${u}.`;
  if (up <= down) {
    // Below the first label of a jug: count up from the bottom, which is 0 ml.
    if (o.unit === 'ml' && lo === 0) return [stepLine, `${o.what} is ${up} small steps up from the bottom of the jug: ${up} × ${o.step} = ${shown}${u}.`];
    const from = `above ${at(lo)}${u}`;
    return [
      stepLine,
      up === 1
        ? `${o.what} is 1 small step ${from}: ${at(lo)} + ${o.step} = ${shown}${u}.`
        : `${o.what} is ${up} small steps ${from}: ${up} × ${o.step} = ${up * o.step}, and ${at(lo)} + ${up * o.step} = ${shown}${u}.`,
    ];
  }
  return [
    stepLine,
    down === 1
      ? `${o.what} is 1 small step below ${at(lo + o.per)}${u}: ${at(lo + o.per)} − ${o.step} = ${shown}${u}.`
      : `${o.what} is ${down} small steps below ${at(lo + o.per)}${u}: ${down} × ${o.step} = ${down * o.step}, and ${at(lo + o.per)} − ${down * o.step} = ${shown}${u}.`,
  ];
}

export const readingScales: ReasoningType = {
  id: 'r-scales',
  label: 'Reading scales',
  topic: 'measurement',
  generate(rng, d) {
    const name = rng.pick(NAMES);
    const useJug = d === 1 || rng.chance(0.5);
    if (useJug) {
      const { max, label, step } = rng.pick(d === 1 ? JUGS.easy : JUGS.hard);
      const ticks = max / step;
      const level = rng.pick(unlabelled(ticks, label / step).filter((i) => i >= 2 && i <= ticks - 2 && (d < 3 || i * step >= 60)));
      const ml = level * step;
      const figure = jug(max, label, step, level);
      const box = number({ suffix: 'ml' });
      const liquid = d < 3 ? rng.pick(['water', 'milk', 'juice']) : 'water';
      const read = reading({ what: `The ${liquid}`, base: 0, step, per: label / step, level, unit: 'ml', final: d < 3 });
      if (d < 3) return draft([text(`How much ${liquid} is in this measuring jug?`), figure], box, nums(ml), steps(...read));
      const kinds = (['fill', 'pour', 'add', 'share'] as const).filter((k) => (k === 'add' ? max - ml >= 50 : k === 'share' ? ml % 100 === 0 || ml % 250 === 0 : true));
      const kind = rng.pick(kinds);
      if (kind === 'fill') {
        return draft(
          [text(`${name} wants to fill this jug up to the **${fmt(max)} ml** mark.`), figure, text(`How much more water does ${name} need to add?`)],
          box,
          nums(max - ml),
          steps(...read, `To reach ${fmt(max)} ml: ${fmt(max)} − ${fmt(ml)} = **${fmt(max - ml)}** ml.`),
        );
      }
      if (kind === 'add') {
        const extra = rng.int(2, Math.min(30, Math.floor((max - ml) / 10))) * 10;
        return draft(
          [text('This jug has some water in it.'), figure, text(`${name} adds another **${fmt(extra)} ml** of water to the jug.\nHow much water is in the jug now?`)],
          box,
          nums(ml + extra),
          steps(...read, `Add the extra water: ${fmt(ml)} + ${extra} = **${fmt(ml + extra)}** ml.`),
        );
      }
      if (kind === 'share') {
        const glasses = rng.pick([2, 4, 5].filter((n) => ml % n === 0 && ml / n >= 25));
        return draft(
          [text('This jug has some water in it.'), figure, text(`${name} pours all of the water equally into **${glasses}** glasses.\nHow much water is in each glass?`)],
          box,
          nums(ml / glasses),
          steps(...read, `Share it equally between ${glasses} glasses: ${fmt(ml)} ÷ ${glasses} = **${fmt(ml / glasses)}** ml.`),
        );
      }
      const pour = rng.int(2, Math.min(30, Math.floor((ml - 20) / 10))) * 10; // a glass holds up to 300 ml
      return draft(
        [text('This jug has some water in it.'), figure, text(`${name} pours **${fmt(pour)} ml** of the water into a glass.\nHow much water is left in the jug?`)],
        box,
        nums(ml - pour),
        steps(...read, `Take away what was poured out: ${fmt(ml)} − ${pour} = **${fmt(ml - pour)}** ml.`),
      );
    }
    const { lo, hi, step } = rng.pick(THERMOMETERS);
    const ticks = (hi - lo) / step;
    // Outdoor temperatures in the story questions stay between −10°C and 20°C.
    const marks = unlabelled(ticks, 10 / step).filter((i) => d === 2 || (lo + i * step >= -10 && lo + i * step <= 20));
    const below = marks.filter((i) => lo + i * step < 0);
    const level = rng.chance(0.6) && below.length ? rng.pick(below) : rng.pick(marks);
    const t = lo + level * step;
    const figure = thermometer(lo, hi, step, level);
    const box: NumberBox = { negative: true, suffix: '°C' };
    const read = reading({ what: 'The top of the red line', base: lo, step, per: 10 / step, level, unit: '°C', final: d === 2 });
    if (d === 2) return draft([text('What temperature does this thermometer show?'), figure], number(box), nums(t), steps(...read));
    const kind = rng.pick((['fall', 'rise', 'inside', 'freezer'] as const).filter((k) => k !== 'inside' || t <= 12));
    if (kind === 'inside') {
      const inside = rng.int(16, 22);
      return draft(
        [text('The thermometer shows the temperature outside a house.'), figure, text(`Inside the house it is **${inside}°C**.\nHow many degrees warmer is it inside than outside?`)],
        number({ suffix: 'degrees' }),
        nums(inside - t),
        steps(
          ...read,
          t < 0
            ? `From ${fmt(t)}°C up to 0°C is ${-t} degrees, and from 0°C up to ${inside}°C is ${inside} more: ${-t} + ${inside} = **${inside - t}** degrees.`
            : `Find the difference: ${inside} − ${t} = **${inside - t}** degrees.`,
        ),
      );
    }
    if (kind === 'freezer') {
      const freezer = rng.pick([-18, -20, -15]);
      return draft(
        [text('The thermometer shows the temperature outside one morning.'), figure, text(`The temperature inside a freezer is **${fmt(freezer)}°C**.\nHow many degrees colder is it inside the freezer than outside?`)],
        number({ suffix: 'degrees' }),
        nums(t - freezer),
        steps(
          ...read,
          t > 0
            ? `From ${fmt(freezer)}°C up to 0°C is ${-freezer} degrees, and from 0°C up to ${t}°C is ${t} more: ${-freezer} + ${t} = **${t - freezer}** degrees.`
            : t === 0
              ? `From ${fmt(freezer)}°C up to 0°C is **${-freezer}** degrees.`
              : `Both are below zero. ${fmt(freezer)}°C is ${-freezer} below zero and ${fmt(t)}°C is ${-t} below zero: ${-freezer} − ${-t} = **${t - freezer}** degrees.`,
        ),
      );
    }
    const fall = kind === 'fall';
    const change = rng.int(3, fall ? Math.min(12, t + 15) : 12); // never colder than −15°C
    const later = fall
      ? { text: `By the evening the temperature had fallen by **${change}** degrees.`, value: t - change }
      : { text: `By midday the temperature had risen by **${change}** degrees.`, value: t + change };
    const v = later.value;
    const how = fall
      ? t > 0 && v < 0
        ? `Go down ${change} from ${t}°C: ${t} degrees gets to 0°C, then ${change - t} more makes **${fmt(v)}**°C.`
        : t <= 0
          ? `Falling means getting colder, so move further below zero: ${fmt(t)} − ${change} = **${fmt(v)}**°C.`
          : `Falling means subtracting: ${t} − ${change} = **${fmt(v)}**°C.`
      : t < 0 && v > 0
        ? `Go up ${change} from ${fmt(t)}°C: ${-t} degrees gets to 0°C, then ${change + t} more makes **${fmt(v)}**°C.`
        : t < 0
          ? `Rising means getting warmer, so move up towards zero: ${fmt(t)} + ${change} = **${fmt(v)}**°C.`
          : `Rising means adding: ${t} + ${change} = **${fmt(v)}**°C.`;
    return draft(
      [text('The thermometer shows the temperature outside one morning.'), figure, text(`${later.text}\nWhat was the temperature then?`)],
      number(box),
      nums(v),
      steps(...read, how),
    );
  },
};

/** One axis of a conversion graph: its title, the unit's name in a sentence, an amount as printed, the answer box. */
interface Axis {
  axis: string;
  name: string;
  show: (v: string) => string;
  box: NumberBox;
}

const measure = (axis: string, name: string, suffix: string): Axis => ({ axis, name, show: (v) => `${v} ${suffix}`, box: { suffix } });
const currency = (axis: string, name: string, sign: string): Axis => ({ axis, name, show: (v) => `${sign}${v}`, box: { prefix: sign } });

/** Conversion graphs: `xStep` units on the x axis match `yStep` on the y axis. */
const CONVERSIONS: { title: string; x: Axis; y: Axis; xStep: number; yStep: number }[] = [
  { title: 'Miles and kilometres', x: measure('Miles', 'miles', 'miles'), y: measure('Kilometres', 'kilometres', 'km'), xStep: 5, yStep: 8 },
  { title: 'Pounds and euros', x: currency('Pounds (£)', 'pounds', '£'), y: currency('Euros (€)', 'euros', '€'), xStep: 5, yStep: 6 },
  { title: 'Pounds and US dollars', x: currency('Pounds (£)', 'pounds', '£'), y: currency('Dollars ($)', 'dollars', '$'), xStep: 4, yStep: 5 },
  { title: 'Inches and centimetres', x: measure('Inches', 'inches', 'inches'), y: measure('Centimetres', 'centimetres', 'cm'), xStep: 2, yStep: 5 },
  { title: 'Kilograms and pounds', x: measure('Kilograms', 'kilograms', 'kg'), y: measure('Pounds (lb)', 'pounds', 'lb'), xStep: 5, yStep: 11 },
  { title: 'Litres and pints', x: measure('Litres', 'litres', 'litres'), y: measure('Pints', 'pints', 'pints'), xStep: 4, yStep: 7 },
  { title: 'Feet and metres', x: measure('Feet', 'feet', 'feet'), y: measure('Metres', 'metres', 'm'), xStep: 10, yStep: 3 },
  { title: 'Gallons and litres', x: measure('Gallons', 'gallons', 'gallons'), y: measure('Litres', 'litres', 'litres'), xStep: 2, yStep: 9 },
];

export const conversionGraphs: ReasoningType = {
  id: 'r-conversion-graph',
  label: 'Conversion graphs',
  topic: 'statistics',
  generate(rng, d): ReasoningDraft {
    const c = rng.pick(CONVERSIONS);
    // The same conversion is drawn at two scales and two widths, so the values to read change.
    const scale = rng.pick([1, 2]);
    const n = rng.pick([8, 10]);
    const [xs, ys] = [c.xStep * scale, c.yStep * scale];
    const graph: Block = {
      b: 'line',
      title: c.title,
      labels: Array.from({ length: n + 1 }, (_, i) => String(i * xs)),
      values: Array.from({ length: n + 1 }, (_, i) => i * ys),
      axis: c.y.axis,
      min: 0,
      max: n * ys,
      step: ys,
      xAxis: c.x.axis,
      dots: false,
    };
    const intro = text(`The graph converts between ${c.x.name} and ${c.y.name}.`);
    const i = rng.int(1, n - 1);
    const [x, y] = [c.x.show(fmt(i * xs)), c.y.show(fmt(i * ys))];
    if (d === 1) {
      const ask = rng.pick([`Use the graph to convert **${x}** into ${c.y.name}.`, `Use the graph to find how many ${c.y.name} are the same as **${x}**.`]);
      return draft(
        [intro, graph, text(ask)],
        number(c.y.box),
        nums(i * ys),
        steps(
          `Find ${fmt(i * xs)} on the ${c.x.name} axis, along the bottom, and go straight up to the line.`,
          `From the line, go straight across to the ${c.y.name} axis at the side. It reads **${y}**.`,
        ),
      );
    }
    if (d === 2) {
      const ask = rng.pick([`Use the graph to convert **${y}** into ${c.x.name}.`, `Use the graph to find how many ${c.x.name} are the same as **${y}**.`]);
      return draft(
        [intro, graph, text(ask)],
        number(c.x.box),
        nums(i * xs),
        steps(
          `Find ${fmt(i * ys)} on the ${c.y.name} axis, at the side, and go straight across to the line.`,
          `From the line, go straight down to the ${c.x.name} axis along the bottom. It reads **${x}**.`,
        ),
      );
    }
    // Past the end of the graph: read a pair of values, then scale up.
    const k = rng.pick([3, 4, 5, 6, 10]);
    const v = retry(() => {
      const point = rng.int(2, n);
      return point * k > n ? point : undefined;
    });
    const far = c.x.show(fmt(v * xs * k));
    return draft(
      [intro, graph, text(`The graph stops at ${c.x.show(fmt(n * xs))}.\nUse it to convert **${far}** into ${c.y.name}.`)],
      number(c.y.box),
      nums(v * ys * k),
      steps(
        `${far} is past the end of the graph, so read a smaller amount first: ${c.x.show(fmt(v * xs))} = ${c.y.show(fmt(v * ys))}.`,
        `${far} is ${k} times as much (${k} × ${fmt(v * xs)} = ${fmt(v * xs * k)}).`,
        `So multiply the other amount by ${k} as well: ${k} × ${fmt(v * ys)} = **${c.y.show(fmt(v * ys * k))}**.`,
      ),
    );
  },
};
