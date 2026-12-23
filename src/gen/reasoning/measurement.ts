// Measurement: converting units, time and timetables, perimeter and area, volume.
import { rat } from '../../math/rational';
import { retry } from '../build';
import type { Rng } from '../rng';
import type { Block, ReasoningDraft, ReasoningType } from '../types';
import { withArticle } from '../wording';
import { draft, fmt, NAMES, number, nums, plural, steps, text, timeBox, twoNames } from './helpers';

const capitalise = (s: string) => s[0].toUpperCase() + s.slice(1);

/** A w × h rectangle figure; a square is drawn as one. */
const rectangle = (w: number, h: number): Block => ({ b: 'rect', labels: [`${w} cm`, `${h} cm`], ...(w === h && { square: true }) });

const hhmm = (minutes: number) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

/** "1 hour 5 minutes", "2 hours", "35 minutes". */
const duration = (minutes: number) =>
  [minutes >= 60 ? plural(Math.floor(minutes / 60), 'hour') : '', minutes % 60 ? plural(minutes % 60, 'minute') : ''].filter(Boolean).join(' ');

// ---- Converting units ----

interface Unit {
  big: string;
  one: string;
  small: string;
  abbrBig: string;
  abbrSmall: string;
  factor: number;
}

const LITRES: Unit = { big: 'litres', one: 'litre', small: 'millilitres', abbrBig: 'l', abbrSmall: 'ml', factor: 1000 };
const KILOGRAMS: Unit = { big: 'kilograms', one: 'kilogram', small: 'grams', abbrBig: 'kg', abbrSmall: 'g', factor: 1000 };
const KILOMETRES: Unit = { big: 'kilometres', one: 'kilometre', small: 'metres', abbrBig: 'km', abbrSmall: 'm', factor: 1000 };
const METRES: Unit = { big: 'metres', one: 'metre', small: 'centimetres', abbrBig: 'm', abbrSmall: 'cm', factor: 100 };
const CENTIMETRES: Unit = { big: 'centimetres', one: 'centimetre', small: 'millimetres', abbrBig: 'cm', abbrSmall: 'mm', factor: 10 };
const UNITS = [LITRES, KILOGRAMS, KILOMETRES, METRES, CENTIMETRES];

/** "3 places": how far the digits move when multiplying or dividing by 10, 100 or 1,000. */
const places = (factor: number) => plural(String(factor).length - 1, 'place');

const timesRule = (u: Unit) => [
  `There are ${fmt(u.factor)} ${u.small} in 1 ${u.one}, so multiply by ${fmt(u.factor)}.`,
  `To multiply by ${fmt(u.factor)}, move every digit ${places(u.factor)} to the left.`,
];

const divideRule = (u: Unit) => [
  `There are ${fmt(u.factor)} ${u.small} in 1 ${u.one}, so divide by ${fmt(u.factor)}.`,
  `To divide by ${fmt(u.factor)}, move every digit ${places(u.factor)} to the right.`,
];

/** A measurement in a story: the range it can sensibly take and the sentence around it. */
interface Amount {
  u: Unit;
  lo: number;
  hi: number;
  step: number;
  say: (v: string, name: string) => string;
}

/** Larger unit to smaller: lo, hi and step are hundredths of the larger unit. */
const BIG_TO_SMALL: Amount[] = [
  { u: LITRES, lo: 25, hi: 250, step: 5, say: (v) => `A bottle holds **${v} litres** of juice.\nHow many millilitres of juice is that?` },
  { u: LITRES, lo: 450, hi: 950, step: 10, say: (v) => `A watering can holds **${v} litres** of water.\nHow many millilitres does it hold?` },
  { u: LITRES, lo: 110, hi: 240, step: 5, say: (v, n) => `${n} drinks **${v} litres** of water in a day.\nHow many millilitres is this?` },
  { u: KILOGRAMS, lo: 150, hi: 750, step: 10, say: (v) => `A bag of potatoes has a mass of **${v} kilograms**.\nWhat is its mass in grams?` },
  { u: KILOGRAMS, lo: 320, hi: 580, step: 5, say: (v, n) => `${n}'s cat has a mass of **${v} kg**.\nWhat is the mass of the cat in grams?` },
  { u: KILOGRAMS, lo: 35, hi: 475, step: 5, say: (v) => `A parcel has a mass of **${v} kg**.\nWrite its mass in grams.` },
  { u: KILOMETRES, lo: 120, hi: 680, step: 5, say: (v, n) => `${n} cycles **${v} kilometres** to school.\nHow many metres is this?` },
  { u: KILOMETRES, lo: 40, hi: 960, step: 10, say: (v) => `A road sign says the beach is **${v} kilometres** away.\nHow far away is the beach in metres?` },
  { u: KILOMETRES, lo: 125, hi: 375, step: 5, say: (v) => `A bridge is **${v} km** long.\nHow long is the bridge in metres?` },
  { u: METRES, lo: 45, hi: 375, step: 5, say: (v) => `A piece of ribbon is **${v} metres** long.\nHow long is the ribbon in centimetres?` },
  { u: METRES, lo: 126, hi: 158, step: 1, say: (v, n) => `${n} is **${v} metres** tall.\nHow tall is ${n} in centimetres?` },
  { u: METRES, lo: 205, hi: 395, step: 5, say: (v, n) => `${n} jumps **${v} m** in the long jump.\nHow many centimetres is that?` },
  { u: CENTIMETRES, lo: 950, hi: 1850, step: 10, say: (v) => `A pencil is **${v} centimetres** long.\nWhat is its length in millimetres?` },
  { u: CENTIMETRES, lo: 240, hi: 960, step: 10, say: (v) => `A leaf is **${v} cm** wide.\nHow wide is the leaf in millimetres?` },
  { u: CENTIMETRES, lo: 40, hi: 90, step: 10, say: (v) => `A ladybird is **${v} centimetres** long.\nHow long is the ladybird in millimetres?` },
];

/** Smaller unit to larger: lo, hi and step are in the smaller unit. */
const SMALL_TO_BIG: Amount[] = [
  { u: KILOGRAMS, lo: 1250, hi: 2750, step: 50, say: (v) => `A bag of flour has a mass of **${v} grams**.\nWhat is its mass in kilograms?` },
  { u: KILOGRAMS, lo: 2100, hi: 7900, step: 50, say: (v) => `A pumpkin has a mass of **${v} g**.\nWrite its mass in kilograms.` },
  { u: KILOGRAMS, lo: 350, hi: 950, step: 50, say: (v) => `A box of cereal has a mass of **${v} grams**.\nWhat is this in kilograms?` },
  { u: KILOMETRES, lo: 650, hi: 2850, step: 50, say: (v, n) => `${n} walks **${v} metres** to school.\nHow far is this in kilometres?` },
  { u: KILOMETRES, lo: 1200, hi: 9800, step: 100, say: (v) => `A running race is **${v} metres** long.\nHow long is the race in kilometres?` },
  { u: LITRES, lo: 1100, hi: 2900, step: 50, say: (v) => `A jug holds **${v} millilitres** of water.\nHow many litres is this?` },
  { u: LITRES, lo: 150, hi: 750, step: 10, say: (v) => `A can of lemonade holds **${v} ml**.\nWrite this in litres.` },
  { u: METRES, lo: 105, hi: 245, step: 1, say: (v) => `A table is **${v} centimetres** long.\nWhat is its length in metres?` },
  { u: METRES, lo: 126, hi: 158, step: 1, say: (v, n) => `${n} is **${v} cm** tall.\nWhat is ${n}'s height in metres?` },
  { u: METRES, lo: 190, hi: 215, step: 1, say: (v) => `A door is **${v} cm** high.\nHow high is the door in metres?` },
  { u: CENTIMETRES, lo: 25, hi: 95, step: 1, say: (v) => `A nail is **${v} millimetres** long.\nHow long is the nail in centimetres?` },
  { u: CENTIMETRES, lo: 64, hi: 79, step: 1, say: (v) => `A phone is **${v} mm** wide.\nWrite its width in centimetres.` },
  { u: CENTIMETRES, lo: 12, hi: 48, step: 1, say: (v) => `A book is **${v} mm** thick.\nHow thick is the book in centimetres?` },
];

/** Two-step problems: change the unit, then calculate (or use "5 miles is about 8 km"). */
const CONVERT_PROBLEMS: ((rng: Rng) => ReasoningDraft)[] = [
  (rng) => {
    const miles = rng.int(2, 12) * 5;
    const lots = miles / 5;
    return draft(
      [text(`**5 miles** is about **8 kilometres**.\nAbout how many kilometres is **${miles} miles**?`)],
      number({ suffix: 'km' }),
      nums(lots * 8),
      steps(`Find how many lots of 5 miles there are: ${miles} ÷ 5 = ${lots}.`, `Each 5 miles is about 8 km: ${lots} × 8 = **${lots * 8}** km.`),
    );
  },
  (rng) => {
    const lots = rng.int(2, 15);
    const km = lots * 8;
    const town = rng.pick(['Paris', 'Lyon', 'Calais', 'Nice']);
    return draft(
      [text(`A road sign in France says that ${town} is **${km} km** away. **8 kilometres** is about **5 miles**.\nAbout how many miles away is ${town}?`)],
      number({ suffix: 'miles' }),
      nums(lots * 5),
      steps(`Find how many lots of 8 km there are: ${km} ÷ 8 = ${lots}.`, `Each 8 km is about 5 miles: ${lots} × 5 = **${lots * 5}** miles.`),
    );
  },
  (rng) => {
    const bottle = rng.pick([250, 500, 750, 200]);
    const litres = retry(() => {
      const l = rng.int(2, 9);
      return (l * 1000) % bottle === 0 ? l : undefined;
    });
    const n = (litres * 1000) / bottle;
    return draft(
      [text(`A bottle holds **${bottle} ml**. How many bottles can be filled from **${litres} litres** of water?`)],
      number({ suffix: 'bottles' }),
      nums(n),
      steps(`Change the litres into millilitres: ${litres} × 1,000 = ${fmt(litres * 1000)} ml.`, `Then see how many ${bottle} ml fit: ${fmt(litres * 1000)} ÷ ${bottle} = **${n}** bottles.`),
    );
  },
  (rng) => {
    // A carton of 1, 1.5 or 2 litres (in millilitres) and a glass that fills from it a whole number of times.
    const [carton, glass] = rng.pick([[1000, 125], [1000, 200], [1000, 250], [1500, 125], [1500, 150], [1500, 250], [1500, 300], [2000, 125], [2000, 200], [2000, 250]]);
    const juice = rng.pick(['orange juice', 'apple juice', 'milk', 'lemonade']);
    const litres = fmt(rat(carton, 1000));
    const n = carton / glass;
    return draft(
      [text(`A carton holds **${litres} ${carton === 1000 ? 'litre' : 'litres'}** of ${juice}. A glass holds **${glass} ml**.\nHow many glasses can be filled from the carton?`)],
      number({ suffix: 'glasses' }),
      nums(n),
      steps(`Change the ${carton === 1000 ? 'litre' : 'litres'} into millilitres: ${litres} × 1,000 = ${fmt(carton)} ml.`, `Then divide by the size of a glass: ${fmt(carton)} ÷ ${glass} = **${n}** glasses.`),
    );
  },
  (rng) => {
    const tins = rng.pick([6, 8, 12, 15, 20, 24]);
    const [food, grams] = rng.pick([['beans', 400], ['soup', 400], ['tomatoes', 400], ['tuna', 150], ['sweetcorn', 200], ['peaches', 250]] as const);
    const total = tins * grams;
    return draft(
      [text(`A box holds **${tins} tins** of ${food}. Each tin has a mass of **${grams} g**.\nWhat is the total mass of the tins, in kilograms?`)],
      number({ decimal: true, suffix: 'kg' }),
      nums(rat(total, 1000)),
      steps(`Find the total in grams: ${tins} × ${grams} = ${fmt(total)} g.`, `There are 1,000 g in 1 kg, so divide by 1,000: ${fmt(total)} ÷ 1,000 = **${fmt(rat(total, 1000))}** kg.`),
    );
  },
  (rng) => {
    const name = rng.pick(NAMES);
    const what = rng.pick(['ribbon', 'string', 'wood', 'tape']);
    const [metres, piece] = retry(() => {
      const m = rng.int(2, 8);
      const p = rng.pick([20, 25, 40, 50, 80]);
      return (m * 100) % p === 0 ? [m, p] : undefined;
    });
    const n = (metres * 100) / piece;
    return draft(
      [text(`${name} cuts **${metres} m** of ${what} into pieces that are each **${piece} cm** long.\nHow many pieces does ${name} cut?`)],
      number({ suffix: 'pieces' }),
      nums(n),
      steps(`Change the metres into centimetres: ${metres} × 100 = ${metres * 100} cm.`, `Then divide by the length of one piece: ${metres * 100} ÷ ${piece} = **${n}** pieces.`),
    );
  },
  (rng) => {
    const name = rng.pick(NAMES);
    const lap = rng.pick([200, 400]);
    const laps = rng.int(3, 12);
    const total = lap * laps;
    return draft(
      [text(`One lap of a running track is **${lap} m**. ${name} runs **${laps} laps**.\nHow far does ${name} run, in kilometres?`)],
      number({ decimal: true, suffix: 'km' }),
      nums(rat(total, 1000)),
      steps(`Find the distance in metres: ${laps} × ${lap} = ${fmt(total)} m.`, `There are 1,000 m in 1 km, so divide by 1,000: ${fmt(total)} ÷ 1,000 = **${fmt(rat(total, 1000))}** km.`),
    );
  },
  (rng) => {
    const tenths = retry(() => {
      const t = rng.int(11, 38);
      return t % 10 ? t : undefined;
    });
    const grams = rng.int(5, 19) * 50;
    return draft(
      [text(`One parcel has a mass of **${fmt(rat(tenths, 10))} kg**. Another parcel has a mass of **${grams} g**.\nWhat is the total mass of the two parcels, in grams?`)],
      number({ suffix: 'g' }),
      nums(tenths * 100 + grams),
      steps(
        'The units are different, so change the kilograms into grams first.',
        `${fmt(rat(tenths, 10))} × 1,000 = ${fmt(tenths * 100)} g.`,
        `${fmt(tenths * 100)} + ${grams} = **${fmt(tenths * 100 + grams)}** g.`,
      ),
    );
  },
  (rng) => {
    const [a, b] = twoNames(rng);
    const tall = retry(() => {
      const cm = rng.int(134, 158);
      return cm % 10 ? cm : undefined;
    });
    const short = tall - rng.int(3, 14);
    return draft(
      [text(`${a} is **${fmt(rat(tall, 100))} m** tall. ${b} is **${short} cm** tall.\nHow many centimetres taller is ${a} than ${b}?`)],
      number({ suffix: 'cm' }),
      nums(tall - short),
      steps(
        'The units are different, so change the metres into centimetres first.',
        `${fmt(rat(tall, 100))} × 100 = ${tall} cm.`,
        `${tall} − ${short} = **${tall - short}** cm.`,
      ),
    );
  },
  (rng) => {
    const name = rng.pick(NAMES);
    const bottle = rng.pick([75, 125, 150, 175, 200, 225]); // hundredths of a litre
    const drunk = rng.int(15, Math.min(60, Math.floor(bottle / 2))) * 10;
    return draft(
      [text(`A bottle holds **${fmt(rat(bottle, 100))} litres** of water. ${name} drinks **${drunk} ml** of it.\nHow many millilitres of water are left?`)],
      number({ suffix: 'ml' }),
      nums(bottle * 10 - drunk),
      steps(
        'The units are different, so change the litres into millilitres first.',
        `${fmt(rat(bottle, 100))} × 1,000 = ${fmt(bottle * 10)} ml.`,
        `${fmt(bottle * 10)} − ${drunk} = **${fmt(bottle * 10 - drunk)}** ml.`,
      ),
    );
  },
  (rng) => {
    const [thing, side, sizes] = rng.pick([
      ['pizza', 'wide', [8, 10, 12, 14, 16]],
      ['television screen', 'wide', [24, 32, 40, 48]],
      ['ruler', 'long', [6, 12, 18]],
    ] as const);
    const inches = rng.pick(sizes);
    return draft(
      [text(`${capitalise(withArticle(thing))} is **${inches} inches** ${side}. **1 inch** is about **2.5 cm**.\nAbout how ${side} is the ${thing} in centimetres?`)],
      number({ suffix: 'cm' }),
      nums((inches * 5) / 2),
      steps(
        `Each inch is about 2.5 cm, so work out ${inches} × 2.5.`,
        `${inches} × 2 = ${inches * 2} and ${inches} × 0.5 = ${inches / 2} (half of ${inches}).`,
        `${inches * 2} + ${inches / 2} = **${(inches * 5) / 2}** cm.`,
      ),
    );
  },
];

export const convertUnits: ReasoningType = {
  id: 'r-convert',
  label: 'Converting units',
  topic: 'measurement',
  generate(rng, d) {
    const name = rng.pick(NAMES);
    if (d === 1) {
      // Big → small: 2.5 litres = 2,500 ml
      const story = rng.chance(0.35) ? undefined : rng.pick(BIG_TO_SMALL);
      const u = story?.u ?? rng.pick(UNITS);
      const hundredths = retry(() => {
        const k = story
          ? story.lo + story.step * rng.int(0, (story.hi - story.lo) / story.step)
          : rng.pick([rng.int(11, 99) * 10, rng.int(11, 99) * 10, rng.int(101, 999), rng.int(11, 99)]);
        // Not a whole number, and tenths only for centimetres (so the answer is whole millimetres).
        return k % 100 !== 0 && (u.factor > 10 || k % 10 === 0) ? k : undefined;
      });
      const big = rat(hundredths, 100);
      const small = rat(hundredths * u.factor, 100);
      const question = story
        ? story.say(fmt(big), name)
        : rng.pick([
            `How many **${u.small}** are in **${fmt(big)} ${u.big}**?`,
            `Write **${fmt(big)} ${u.abbrBig}** in ${u.small}.`,
            `Convert **${fmt(big)} ${u.big}** to ${u.small}.`,
          ]);
      return draft(
        [text(question)],
        number({ suffix: u.abbrSmall }),
        nums(small),
        steps(...timesRule(u), `${fmt(big)} × ${fmt(u.factor)} = **${fmt(small)}** ${u.abbrSmall}.`),
      );
    }
    if (d === 2) {
      // Small → big: 3,450 g = 3.45 kg
      const story = rng.chance(0.35) ? undefined : rng.pick(SMALL_TO_BIG);
      const u = story?.u ?? rng.pick(UNITS);
      const small = retry(() => {
        const v = story ? story.lo + story.step * rng.int(0, (story.hi - story.lo) / story.step) : rng.int(u.factor + 1, u.factor * 9);
        // A decimal answer with at most two places.
        return v % u.factor !== 0 && (u.factor < 1000 || v % 10 === 0) ? v : undefined;
      });
      const big = rat(small, u.factor);
      const question = story
        ? story.say(fmt(small), name)
        : rng.pick([
            `Write **${fmt(small)} ${u.abbrSmall}** in **${u.big}**.`,
            `How many **${u.big}** is **${fmt(small)} ${u.small}**?`,
            `Convert **${fmt(small)} ${u.small}** to ${u.big}.`,
          ]);
      return draft(
        [text(question)],
        number({ decimal: true, suffix: u.abbrBig }),
        nums(big),
        steps(...divideRule(u), `${fmt(small)} ÷ ${fmt(u.factor)} = **${fmt(big)}** ${u.abbrBig}.`),
      );
    }
    return rng.pick(CONVERT_PROBLEMS)(rng);
  },
};

// ---- Time ----

/** Adding a length of time to a clock time: the hours first, then the minutes through the next hour. */
function addingTime(start: number, length: number): string[] {
  const hours = Math.floor(length / 60);
  const mins = length % 60;
  const lines: string[] = [];
  let t = start;
  if (hours) {
    if (!mins) return [`${hhmm(t)} + ${plural(hours, 'hour')} = **${hhmm(t + length)}**.`];
    lines.push(`Add the ${hours === 1 ? 'hour' : 'hours'} first: ${hhmm(t)} + ${plural(hours, 'hour')} = ${hhmm(t + hours * 60)}.`);
    t += hours * 60;
  }
  const add = hours ? 'Then add' : 'Add';
  const toHour = 60 - (t % 60);
  if (toHour < 60 && mins > toHour) {
    lines.push(`${add} the ${mins} minutes in two jumps: ${plural(toHour, 'minute')} gets to ${hhmm(t + toHour)}, then another ${plural(mins - toHour, 'minute')} makes **${hhmm(t + mins)}**.`);
  } else {
    lines.push(`${add} the ${mins === 1 ? 'minute' : 'minutes'}: ${hhmm(t)} + ${plural(mins, 'minute')} = **${hhmm(t + mins)}**.`);
  }
  return lines;
}

/** Going back a length of time from a clock time: the hours first, then the minutes through the hour. */
function goingBack(end: number, length: number): string[] {
  const hours = Math.floor(length / 60);
  const mins = length % 60;
  const lines: string[] = [];
  let t = end;
  if (hours) {
    if (!mins) return [`${hhmm(t)} − ${plural(hours, 'hour')} = **${hhmm(t - length)}**.`];
    lines.push(`Go back the ${hours === 1 ? 'hour' : 'hours'} first: ${hhmm(t)} − ${plural(hours, 'hour')} = ${hhmm(t - hours * 60)}.`);
    t -= hours * 60;
  }
  const back = hours ? 'Then go back' : 'Go back';
  const past = t % 60;
  if (past === 0) {
    lines.push(`${back} ${plural(mins, 'minute')} from ${hhmm(t)}: 60 − ${mins} = ${60 - mins}, so the time is **${hhmm(t - mins)}**.`);
  } else if (mins > past) {
    lines.push(`${back} the ${mins} minutes in two jumps: ${plural(past, 'minute')} back gets to ${hhmm(t - past)}, then another ${plural(mins - past, 'minute')} back makes **${hhmm(t - mins)}**.`);
  } else {
    lines.push(`${back} the ${mins === 1 ? 'minute' : 'minutes'}: ${hhmm(t)} − ${plural(mins, 'minute')} = **${hhmm(t - mins)}**.`);
  }
  return lines;
}

/** The minutes from one clock time to a later one, counted up through the next hour. */
function countingUp(from: number, to: number): string[] {
  const total = to - from;
  const [fromMins, toMins] = [from % 60, to % 60];
  if (Math.floor(from / 60) === Math.floor(to / 60)) {
    return [`Both times are in the same hour, so subtract the minutes: ${toMins} − ${fromMins} = **${total}** minutes.`];
  }
  if (fromMins === 0) {
    const hours = Math.floor(total / 60);
    if (!toMins) return [`From ${hhmm(from)} to ${hhmm(to)} is ${plural(hours, 'hour')}.`, `${hours} × 60 = **${total}** minutes.`];
    return [`From ${hhmm(from)} to ${hhmm(to)} is ${duration(total)}.`, `${plural(hours, 'hour')} is ${hours * 60} minutes: ${hours * 60} + ${toMins} = **${total}** minutes.`];
  }
  const nextHour = from + 60 - fromMins;
  const first = 60 - fromMins;
  const rest = to - nextHour;
  if (rest === 0) return [`Count up to the next hour: from ${hhmm(from)} to ${hhmm(to)} is 60 − ${fromMins} = **${first}** minutes.`];
  return [
    `Count up to the next hour: from ${hhmm(from)} to ${hhmm(nextHour)} is ${plural(first, 'minute')}.`,
    rest < 60
      ? `From ${hhmm(nextHour)} to ${hhmm(to)} is another ${plural(rest, 'minute')}.`
      : `From ${hhmm(nextHour)} to ${hhmm(to)} is ${duration(rest)}, which is ${rest} minutes.`,
    `${first} + ${rest} = **${total}** minutes.`,
  ];
}

/** A time and a length of time: find the finishing time ('on') or the starting time ('back'). */
interface ClockStory {
  dir: 'on' | 'back';
  /** The time printed, in minutes after midnight: earliest, latest and what it is a multiple of. */
  from: number;
  to: number;
  every: number;
  /** How long it lasts, in minutes: shortest, longest and what it is a multiple of. */
  shortest: number;
  longest: number;
  by: number;
  say: (time: string, lasts: string, name: string) => string;
}

const event = (what: string, shortest: number, longest: number, from: number, to: number): ClockStory => ({
  dir: 'on', from: from * 60, to: to * 60, every: 5, shortest, longest, by: 1,
  say: (t, lasts) => `${capitalise(withArticle(what))} starts at **${t}**. It lasts **${lasts}**.\nWhat time does it finish?`,
});

/** Train journeys and how long they really take, in minutes. */
const JOURNEYS = [
  ['London', 'York', 110, 135],
  ['Leeds', 'Edinburgh', 175, 200],
  ['Bristol', 'London', 95, 115],
  ['Cardiff', 'Manchester', 190, 215],
  ['Glasgow', 'Aberdeen', 155, 175],
] as const;

const CLOCK_STORIES: ClockStory[] = [
  event('film', 80, 160, 10, 20),
  event('football match', 95, 115, 12, 19),
  event('concert', 70, 150, 17, 20),
  event('play', 70, 150, 13, 19),
  {
    dir: 'on', from: 9 * 60, to: 17 * 60, every: 5, shortest: 35, longest: 75, by: 5,
    say: (t, lasts, name) => `${name} puts a cake in the oven at **${t}**. It takes **${lasts}** to bake.\nAt what time is the cake ready?`,
  },
  {
    dir: 'on', from: 8 * 60, to: 15 * 60, every: 5, shortest: 90, longest: 270, by: 30,
    say: (t, lasts, name) => `${name} parks a car at **${t}** and pays to stay for **${lasts}**.\nAt what time does the parking ticket run out?`,
  },
  {
    dir: 'on', from: 8 * 60 + 30, to: 10 * 60, every: 5, shortest: 50, longest: 110, by: 5,
    say: (t, lasts) => `A coach leaves school at **${t}** for a trip to the museum. The journey takes **${lasts}**.\nWhat time does the coach arrive at the museum?`,
  },
  {
    dir: 'on', from: 9 * 60, to: 14 * 60, every: 5, shortest: 100, longest: 170, by: 5,
    say: (t, lasts) => `A swimming gala begins at **${t}** and goes on for **${lasts}**.\nAt what time does it end?`,
  },
  {
    dir: 'on', from: 9 * 60, to: 14 * 60, every: 5, shortest: 75, longest: 200, by: 1,
    say: (t, lasts, name) => `${name} sets off on a walk at **${t}**. The walk takes **${lasts}**.\nWhat time does ${name} finish the walk?`,
  },
  {
    dir: 'back', from: 13 * 60, to: 22 * 60, every: 5, shortest: 80, longest: 160, by: 1,
    say: (t, lasts) => `A film finishes at **${t}**. It lasted **${lasts}**.\nWhat time did the film start?`,
  },
  {
    dir: 'back', from: 8 * 60 + 40, to: 9 * 60, every: 5, shortest: 12, longest: 38, by: 1,
    say: (t, lasts, name) => `School starts at **${t}**. It takes ${name} **${lasts}** to walk to school.\nWhat is the latest time ${name} can leave home?`,
  },
  {
    dir: 'back', from: 12 * 60, to: 19 * 60, every: 15, shortest: 80, longest: 115, by: 5,
    say: (t, lasts, name) => `A roast chicken needs **${lasts}** in the oven. ${name} wants it to be ready at **${t}**.\nWhat time should the chicken go into the oven?`,
  },
  {
    dir: 'back', from: 17 * 60, to: 20 * 60, every: 15, shortest: 50, longest: 95, by: 5,
    say: (t, lasts, name) => `${name}'s football training ends at **${t}**. It lasts **${lasts}**.\nWhat time does the training start?`,
  },
];

/** Train journeys go both ways: when does it arrive, and when did it leave? */
const trainStory = (rng: Rng): ClockStory => {
  const [a, b, shortest, longest] = rng.pick(JOURNEYS);
  return rng.chance(0.5)
    ? {
        dir: 'on', from: 6 * 60, to: 18 * 60, every: 1, shortest, longest, by: 1,
        say: (t, lasts) => `A train leaves ${a} at **${t}**. The journey to ${b} takes **${lasts}**.\nWhat time does the train arrive in ${b}?`,
      }
    : {
        dir: 'back', from: 10 * 60, to: 21 * 60, every: 1, shortest, longest, by: 1,
        say: (t, lasts) => `A train arrives in ${b} at **${t}**. The journey from ${a} took **${lasts}**.\nWhat time did the train leave ${a}?`,
      };
};

/** Two times: how many minutes from one to the other? Times in minutes after midnight. */
interface GapStory {
  from: number;
  to: number;
  /** The first time is a multiple of this many minutes (a film starts at 17:45, not 17:43). */
  on: number;
  shortest: number;
  longest: number;
  /** The length is a multiple of this many minutes. */
  by?: number;
  say: (a: string, b: string, name: string) => string;
}

const GAP_STORIES: GapStory[] = [
  { from: 6 * 60, to: 16 * 60, on: 5, shortest: 35, longest: 150, say: (a, b) => `A bus leaves at **${a}** and arrives at **${b}**.\nHow many minutes does the journey take?` },
  { from: 10 * 60, to: 19 * 60, on: 5, shortest: 85, longest: 135, say: (a, b) => `A film starts at **${a}** and ends at **${b}**.\nHow many minutes long is the film?` },
  { from: 16 * 60, to: 20 * 60, on: 1, shortest: 18, longest: 55, say: (a, b, n) => `${n} starts reading at **${a}** and stops at **${b}**.\nFor how many minutes does ${n} read?` },
  { from: 9 * 60, to: 17 * 60, on: 1, shortest: 25, longest: 70, say: (a, b) => `A cake goes into the oven at **${a}** and comes out at **${b}**.\nHow many minutes is the cake in the oven?` },
  { from: 11 * 60, to: 19 * 60, on: 15, shortest: 95, longest: 115, say: (a, b) => `A football match kicks off at **${a}**. The final whistle goes at **${b}**.\nHow many minutes is that?` },
  { from: 7 * 60 + 30, to: 8 * 60 + 20, on: 1, shortest: 8, longest: 40, say: (a, b, n) => `${n} leaves home at **${a}** and gets to school at **${b}**.\nHow many minutes does it take ${n} to get to school?` },
  { from: 15 * 60, to: 18 * 60, on: 5, shortest: 30, longest: 55, by: 5, say: (a, b) => `A swimming lesson starts at **${a}** and finishes at **${b}**.\nHow many minutes does the lesson last?` },
  { from: 7 * 60, to: 21 * 60, on: 1, shortest: 6, longest: 48, say: (a, b) => `A train should arrive at **${a}**. It arrives late, at **${b}**.\nHow many minutes late is the train?` },
  { from: 10 * 60, to: 16 * 60, on: 1, shortest: 25, longest: 95, say: (a, b, n) => `${n} falls asleep in the car at **${a}** and wakes up at **${b}**.\nFor how many minutes was ${n} asleep?` },
  { from: 6 * 60, to: 20 * 60, on: 5, shortest: 55, longest: 170, say: (a, b) => `A plane takes off at **${a}** and lands at **${b}**.\nHow long is the flight, in minutes?` },
];

/** Timetables: what runs, where it stops, the minutes between stops and between one departure and the next. */
interface Route {
  kind: string;
  many: string;
  head: string;
  gap: [number, number];
  every: number[];
  first: [number, number];
  on: number;
  stops: string[][];
}

const ROUTES: Route[] = [
  {
    kind: 'bus', many: 'buses', head: 'Stop', gap: [6, 18], every: [20, 25, 30, 35, 40], first: [7 * 12, 9 * 12], on: 5,
    stops: [['Market Square', 'Hill Road', 'Park Lane', 'Station Road'], ['High Street', 'Mill Lane', 'Church Road', 'Bridge Street']],
  },
  {
    kind: 'train', many: 'trains', head: 'Station', gap: [11, 28], every: [30, 45, 60], first: [6 * 60 + 30, 10 * 60], on: 1,
    stops: [['Ashby', 'Milton', 'Kirkby', 'Seaford'], ['Oakham', 'Redhill', 'Stanton', 'Westport']],
  },
  {
    kind: 'tram', many: 'trams', head: 'Stop', gap: [3, 9], every: [10, 12, 15, 20], first: [8 * 12, 11 * 12], on: 5,
    stops: [['Castle', 'Museum', 'Riverside', 'Stadium'], ['Harbour', 'Old Town', 'University', 'Airport']],
  },
];

function timetable(rng: Rng): ReasoningDraft {
  const route = rng.pick(ROUTES);
  const stops = rng.pick(route.stops);
  const Kind = capitalise(route.kind);
  const gaps = stops.slice(1).map(() => rng.int(route.gap[0], route.gap[1]));
  const start = rng.int(route.first[0], route.first[1]) * route.on;
  const leave = [start, 0, 0];
  for (let k = 1; k < 3; k++) leave[k] = leave[k - 1] + rng.pick(route.every);
  /** When vehicle k is at stop s. */
  const at = (s: number, k: number) => leave[k] + gaps.slice(0, s).reduce((x, y) => x + y, 0);
  const vehicle = (k: number) => `${Kind} ${'ABC'[k]}`;
  const table: Block = {
    b: 'table',
    head: [route.head, vehicle(0), vehicle(1), vehicle(2)],
    rows: stops.map((stop, s) => [stop, hhmm(at(s, 0)), hhmm(at(s, 1)), hhmm(at(s, 2))]),
  };
  const intro = text(`Here is part of a ${route.kind} timetable.`);
  const name = rng.pick(NAMES);
  const row = (s: number) => `Look along the ${stops[s]} row: the ${route.many} are there at ${hhmm(at(s, 0))}, ${hhmm(at(s, 1))} and ${hhmm(at(s, 2))}.`;
  const minutes = number({ suffix: 'minutes' });
  const time = (t: number) => nums(Math.floor(t / 60), t % 60);
  // Getting to a stop a few minutes before a vehicle that is not the first one.
  const waiting = () => {
    const s = rng.int(0, 2);
    const k = rng.int(1, 2);
    const wait = rng.int(2, Math.min(12, leave[k] - leave[k - 1] - 2));
    return { s, k, wait, arrive: at(s, k) - wait };
  };

  switch (rng.pick(['travel', 'next', 'latest', 'wait', 'late', 'missed'] as const)) {
    case 'travel': {
      const from = rng.int(0, 1);
      const to = rng.int(from + 2, 3);
      return draft(
        [intro, table, text(`How many minutes does it take a ${route.kind} to travel from **${stops[from]}** to **${stops[to]}**?`)],
        minutes,
        nums(at(to, 0) - at(from, 0)),
        steps(`Read down one column: ${vehicle(0)} is at ${stops[from]} at ${hhmm(at(from, 0))} and at ${stops[to]} at ${hhmm(at(to, 0))}.`, ...countingUp(at(from, 0), at(to, 0))),
      );
    }
    case 'next': {
      const { s, k, arrive } = waiting();
      const to = rng.int(s + 1, 3);
      return draft(
        [intro, table, text(`${name} gets to **${stops[s]}** at **${hhmm(arrive)}** and catches the next ${route.kind}.\nWhat time does ${name} get to **${stops[to]}**?`)],
        timeBox(),
        time(at(to, k)),
        steps(row(s), `The next one after ${hhmm(arrive)} is ${vehicle(k)}, at ${hhmm(at(s, k))}.`, `Go down the ${vehicle(k)} column to the ${stops[to]} row: **${hhmm(at(to, k))}**.`),
      );
    }
    case 'latest': {
      // In time for vehicle k (the first or second), too early for the one after it.
      const k = rng.int(0, 1);
      const from = rng.int(0, 1);
      const to = rng.int(from + 1, 3);
      const by = at(to, k) + rng.int(2, Math.min(9, leave[k + 1] - leave[k] - 1));
      return draft(
        [intro, table, text(`${name} needs to be at **${stops[to]}** by **${hhmm(by)}**.\nWhat is the latest time ${name} can catch a ${route.kind} from **${stops[from]}**?`)],
        timeBox(),
        time(at(from, k)),
        steps(
          row(to),
          `${vehicle(k)} gets there at ${hhmm(at(to, k))}, in time for ${hhmm(by)}. ${vehicle(k + 1)} gets there at ${hhmm(at(to, k + 1))}, which is too late.`,
          `Go up the ${vehicle(k)} column to the ${stops[from]} row: **${hhmm(at(from, k))}**.`,
        ),
      );
    }
    case 'wait': {
      const { s, k, wait, arrive } = waiting();
      return draft(
        [intro, table, text(`${name} gets to **${stops[s]}** at **${hhmm(arrive)}**.\nHow many minutes does ${name} wait for the next ${route.kind}?`)],
        minutes,
        nums(wait),
        steps(row(s), `The next one after ${hhmm(arrive)} is ${vehicle(k)}, at ${hhmm(at(s, k))}.`, ...countingUp(arrive, at(s, k))),
      );
    }
    case 'late': {
      const k = rng.int(0, 2);
      const s = rng.int(1, 3);
      const late = rng.int(4, 25);
      return draft(
        [intro, table, text(`${vehicle(k)} is running **${late} minutes** late.\nWhat time does it get to **${stops[s]}**?`)],
        timeBox(),
        time(at(s, k) + late),
        steps(`Find the ${stops[s]} row and the ${vehicle(k)} column: it should be there at ${hhmm(at(s, k))}.`, ...addingTime(at(s, k), late)),
      );
    }
    default: {
      const s = rng.int(0, 3);
      const k = rng.int(0, 1);
      return draft(
        [intro, table, text(`${name} just misses ${vehicle(k)} at **${stops[s]}**.\nHow many minutes is it until ${vehicle(k + 1)} gets there?`)],
        minutes,
        nums(leave[k + 1] - leave[k]),
        steps(`Look along the ${stops[s]} row: ${vehicle(k)} is there at ${hhmm(at(s, k))} and ${vehicle(k + 1)} at ${hhmm(at(s, k + 1))}.`, ...countingUp(at(s, k), at(s, k + 1))),
      );
    }
  }
}

export const timeProblems: ReasoningType = {
  id: 'r-time',
  label: 'Time and timetables',
  topic: 'measurement',
  generate(rng, d) {
    const name = rng.pick(NAMES);
    if (d === 1) {
      const story = rng.chance(0.15) ? trainStory(rng) : rng.pick(CLOCK_STORIES);
      const given = rng.int(story.from / story.every, story.to / story.every) * story.every;
      const length = retry(() => {
        const m = rng.int(Math.ceil(story.shortest / story.by), Math.floor(story.longest / story.by)) * story.by;
        return m % 60 === 0 ? undefined : m;
      });
      const answer = story.dir === 'on' ? given + length : given - length;
      return draft(
        [text(story.say(hhmm(given), duration(length), name))],
        timeBox(),
        nums(Math.floor(answer / 60), answer % 60),
        steps(
          story.dir === 'on' ? `Start at ${hhmm(given)} and count on ${duration(length)}.` : `Start at ${hhmm(given)} and count back ${duration(length)}.`,
          ...(story.dir === 'on' ? addingTime(given, length) : goingBack(given, length)),
        ),
        { kind: 'duration', given: hhmm(given), back: story.dir !== 'on', span: duration(length) },
      );
    }
    if (d === 2) {
      const story = rng.pick(GAP_STORIES);
      const start = rng.int(story.from / story.on, story.to / story.on) * story.on;
      const by = story.by ?? 1;
      const length = rng.int(story.shortest / by, story.longest / by) * by;
      const lines = countingUp(start, start + length);
      return draft(
        [text(story.say(hhmm(start), hhmm(start + length), name))],
        number({ suffix: 'minutes' }),
        nums(length),
        steps(...(lines.length > 1 ? lines : [`Find how long it is from ${hhmm(start)} to ${hhmm(start + length)}.`, ...lines])),
        { kind: 'elapsed', start: hhmm(start), end: hhmm(start + length) },
      );
    }
    return timetable(rng);
  },
};

// ---- Perimeter and area ----

/** Rectangles and squares in a story, with the unit their sides are measured in. */
const RECTANGLES = [
  { a: 'A rectangle', u: 'cm' },
  { a: 'A rectangular photo', u: 'cm' },
  { a: 'A rectangular garden', u: 'm' },
  { a: 'A rectangular swimming pool', u: 'm' },
];
const SQUARES = [
  { a: 'A square', u: 'cm' },
  { a: 'A square tile', u: 'cm' },
  { a: 'A square patio', u: 'm' },
];

export const perimeterArea: ReasoningType = {
  id: 'r-perimeter-area',
  label: 'Perimeter and area',
  topic: 'measurement',
  generate(rng, d) {
    if (d === 1) {
      const w = rng.int(3, 15);
      const h = rng.int(2, 12);
      const shape = w === h ? 'square' : 'rectangle';
      if (rng.chance(0.5)) {
        return draft(
          [text(`Calculate the **area** of this ${shape}.`), rectangle(w, h)],
          number({ suffix: 'cm²' }),
          nums(w * h),
          steps(
            w === h ? 'Area of a square = side × side.' : 'Area of a rectangle = length × width.',
            `${w} × ${h} = **${w * h}** cm².`,
          ),
        );
      }
      return draft(
        [text(`Calculate the **perimeter** of this ${shape}.`), rectangle(w, h)],
        number({ suffix: 'cm' }),
        nums(2 * (w + h)),
        steps(
          'The perimeter is the distance all the way round, so add all four sides.',
          w === h
            ? `A square has four equal sides: 4 × ${w} = **${4 * w}** cm.`
            : `There are two sides of ${w} cm and two sides of ${h} cm: ${w} + ${h} + ${w} + ${h} = **${2 * (w + h)}** cm.`,
        ),
      );
    }
    if (d === 2) {
      const w = rng.int(3, 12);
      const l = rng.int(w + 1, 20);
      const [perimeter, area, half] = [2 * (w + l), w * l, w + l];
      const kind = rng.pick(['length', 'perimeter', 'area', 'square area', 'square perimeter'] as const);
      if (kind === 'square area' || kind === 'square perimeter') {
        const { a, u } = rng.pick(SQUARES);
        // Not 4: a 4 by 4 square has perimeter 16 and area 16, which hides whether the method was right.
        const side = rng.pick([3, 5, 6, 7, 8, 9, 10, 11, 12]);
        if (kind === 'square area') {
          return draft(
            [text(`${a} has a perimeter of **${4 * side} ${u}**.\nWhat is its area?`)],
            number({ suffix: `${u}²` }),
            nums(side * side),
            steps(`A square has four equal sides, so each side is ${4 * side} ÷ 4 = ${side} ${u}.`, `Area = side × side = ${side} × ${side} = **${side * side}** ${u}².`),
          );
        }
        return draft(
          [text(`${a} has an area of **${side * side} ${u}²**.\nWhat is its perimeter?`)],
          number({ suffix: u }),
          nums(4 * side),
          steps(
            `The area of a square is side × side. ${side} × ${side} = ${side * side}, so each side is ${side} ${u}.`,
            `The perimeter is four equal sides: 4 × ${side} = **${4 * side}** ${u}.`,
          ),
        );
      }
      const { a, u } = rng.pick(RECTANGLES);
      if (kind === 'length') {
        return draft(
          [text(`${a} has a perimeter of **${perimeter} ${u}**. It is **${w} ${u}** wide.\nHow long is it?`)],
          number({ suffix: u }),
          nums(l),
          steps(
            `The perimeter is two lengths and two widths, so one length and one width make half of it: ${perimeter} ÷ 2 = ${half} ${u}.`,
            `Take away the width: ${half} − ${w} = **${l}** ${u}.`,
          ),
        );
      }
      if (kind === 'perimeter') {
        return draft(
          [text(`${a} has an area of **${area} ${u}²**. It is **${w} ${u}** wide.\nWhat is its perimeter?`)],
          number({ suffix: u }),
          nums(perimeter),
          steps(
            `Area = length × width, so the length is ${area} ÷ ${w} = ${l} ${u}.`,
            `The perimeter is all four sides: ${l} + ${w} + ${l} + ${w} = **${perimeter}** ${u}.`,
          ),
        );
      }
      return draft(
        [text(`${a} has a perimeter of **${perimeter} ${u}**. It is **${l} ${u}** long.\nWhat is its area?`)],
        number({ suffix: `${u}²` }),
        nums(area),
        steps(
          `One length and one width make half the perimeter: ${perimeter} ÷ 2 = ${half} ${u}.`,
          `So the width is ${half} − ${l} = ${w} ${u}.`,
          `Area = length × width = ${l} × ${w} = **${area}** ${u}².`,
        ),
      );
    }
    // L-shape: a W × H rectangle with a w × h corner cut from the top right. (Triangles and
    // parallelograms, one formula each, are the 1-mark r-area-formula questions.)
    return retry(() => {
      const W = rng.int(6, 14);
      const H = rng.int(5, 12);
      const w = rng.int(2, W - 3);
      const h = rng.int(2, H - 2);
      const sides = [W - w, h, w, H - h, W, H]; // clockwise from the top edge
      // Two edges are left unlabelled, as on the test: the pupil works them out.
      const labels = sides.map((v, i) => (i === 0 || i === 3 ? '' : `${v} cm`));
      const area = W * H - w * h;
      if (rng.chance(0.5)) {
        return draft(
          [text('Calculate the **area** of this shape. All the corners are right angles.'), { b: 'lshape', labels }],
          number({ suffix: 'cm²' }),
          nums(area),
          steps(
            `Imagine the missing corner filled in. The whole rectangle would be ${W} cm by ${H} cm: ${W} × ${H} = ${W * H} cm².`,
            `The missing corner is ${w} cm by ${h} cm: ${w} × ${h} = ${w * h} cm².`,
            `Take the corner away: ${W * H} − ${w * h} = **${area}** cm².`,
          ),
        );
      }
      return draft(
        [text('Calculate the **perimeter** of this shape. All the corners are right angles.'), { b: 'lshape', labels }],
        number({ suffix: 'cm' }),
        nums(2 * (W + H)),
        steps(
          `Find the two sides with no label. Top: ${W} − ${w} = ${W - w} cm. Right-hand side: ${H} − ${h} = ${H - h} cm.`,
          `Add all six sides: ${sides.join(' + ')} = **${2 * (W + H)}** cm.`,
        ),
      );
    });
  },
};

// ---- Area of triangles and parallelograms ----

type Sized = (b: number, h: number, u: string) => string;

const PARALLELOGRAMS: { units: string[]; say: Sized }[] = [
  { units: ['cm', 'm', 'mm'], say: (b, h, u) => `A parallelogram has a base of **${b} ${u}** and a perpendicular height of **${h} ${u}**.\nWhat is its area?` },
  { units: ['cm', 'm', 'mm'], say: (b, h, u) => `The base of a parallelogram is **${b} ${u}** long. Its perpendicular height is **${h} ${u}**.\nCalculate the area of the parallelogram.` },
  { units: ['cm'], say: (b, h, u) => `A tile is in the shape of a parallelogram. Its base is **${b} ${u}** and its perpendicular height is **${h} ${u}**.\nWhat is the area of the tile?` },
  { units: ['m'], say: (b, h, u) => `A flower bed is in the shape of a parallelogram. It has a base of **${b} ${u}** and a perpendicular height of **${h} ${u}**.\nWhat is the area of the flower bed?` },
];

const TRIANGLES: { units: string[]; say: Sized }[] = [
  { units: ['cm', 'm', 'mm'], say: (b, h, u) => `A triangle has a base of **${b} ${u}** and a perpendicular height of **${h} ${u}**.\nWhat is its area?` },
  { units: ['cm', 'm', 'mm'], say: (b, h, u) => `The base of a triangle is **${b} ${u}** long. Its perpendicular height is **${h} ${u}**.\nCalculate the area of the triangle.` },
  { units: ['cm'], say: (b, h, u) => `A triangular flag has a base of **${b} ${u}** and a perpendicular height of **${h} ${u}**.\nWhat is the area of the flag?` },
  { units: ['m'], say: (b, h, u) => `A triangular sail has a base of **${b} ${u}** and a perpendicular height of **${h} ${u}**.\nWhat is the area of the sail?` },
  { units: ['cm', 'mm'], say: (b, h, u) => `A right-angled triangle has two shorter sides of **${b} ${u}** and **${h} ${u}**. They meet at the right angle.\nWhat is the area of the triangle?` },
];

export const areaFormula: ReasoningType = {
  id: 'r-area-formula',
  label: 'Area of triangles and parallelograms',
  topic: 'measurement',
  generate(rng, d) {
    const base = rng.int(d === 3 ? 9 : 4, d === 3 ? 24 : 16);
    const height = rng.int(3, d === 3 ? 15 : 12);
    const area = base * height;
    if (d === 1) {
      const shape = rng.pick(PARALLELOGRAMS);
      const u = rng.pick(shape.units);
      return draft(
        [text(shape.say(base, height, u))],
        number({ suffix: `${u}²` }),
        nums(area),
        steps(
          'Area of a parallelogram = base × perpendicular height.',
          'The perpendicular height is measured straight up from the base. It is not the length of the sloping side.',
          `${base} × ${height} = **${area}** ${u}².`,
        ),
        { kind: 'area', shape: 'parallelogram', base, height, unit: u },
      );
    }
    const shape = rng.pick(TRIANGLES);
    const u = rng.pick(shape.units);
    return draft(
      [text(shape.say(base, height, u))],
      number({ decimal: true, suffix: `${u}²` }),
      nums(rat(area, 2)),
      steps(
        'Area of a triangle = [[1/2]] × base × perpendicular height.',
        `${base} × ${height} = ${area}.`,
        `Do not forget to halve it (a triangle is half of a rectangle): ${area} ÷ 2 = **${fmt(rat(area, 2))}** ${u}².`,
      ),
      { kind: 'area', shape: 'triangle', base, height, unit: u },
    );
  },
};

// ---- Volume ----

const CUBOIDS = ['A cuboid', 'A box in the shape of a cuboid', 'A wooden block in the shape of a cuboid'];
const TANKS = ['fish tank', 'glass tank', 'water tank'];
const PART_FULL = [
  { words: 'half full', n: 1, d: 2 },
  { words: 'one-quarter full', n: 1, d: 4 },
  { words: 'three-quarters full', n: 3, d: 4 },
];

export const volume: ReasoningType = {
  id: 'r-volume',
  label: 'Volume',
  topic: 'measurement',
  generate(rng, d) {
    const l = rng.int(3, 12);
    const w = rng.int(2, 8);
    const h = rng.int(2, 10);
    if (d === 1) {
      return draft(
        [text('What is the volume of this cuboid?'), { b: 'cuboid', labels: [`${l} cm`, `${w} cm`, `${h} cm`] }],
        number({ suffix: 'cm³' }),
        nums(l * w * h),
        steps('Volume of a cuboid = length × width × height.', `${l} × ${w} = ${l * w}.`, `${l * w} × ${h} = **${fmt(l * w * h)}** cm³.`),
      );
    }
    if (d === 2) {
      const v = l * w * h;
      const cuboid = rng.pick(CUBOIDS);
      const [known, asks, a, b, missing] = rng.pick([
        [`**${l} cm** long and **${w} cm** wide`, 'How tall is it?', l, w, h],
        [`**${w} cm** wide and **${h} cm** tall`, 'How long is it?', w, h, l],
        [`**${l} cm** long and **${h} cm** tall`, 'How wide is it?', l, h, w],
      ] as const);
      return draft(
        [text(`${cuboid} has a volume of **${fmt(v)} cm³**. It is ${known}.\n${asks}`)],
        number({ suffix: 'cm' }),
        nums(missing),
        steps(
          'Volume of a cuboid = length × width × height.',
          `Multiply the two sides you know: ${a} × ${b} = ${a * b}.`,
          `${a * b} × the missing side = ${fmt(v)}, so divide: ${fmt(v)} ÷ ${a * b} = **${missing}** cm.`,
        ),
      );
    }
    const L = rng.int(2, 6) * 10;
    const W = rng.int(1, 4) * 10;
    const H = rng.int(2, 4) * 10;
    const tank = rng.pick(TANKS);
    const sizes = `${capitalise(withArticle(tank))} is **${L} cm** long, **${W} cm** wide and **${H} cm** tall.`;
    const figure: Block = { b: 'cuboid', labels: [`${L} cm`, `${W} cm`, `${H} cm`] };
    const box = number({ suffix: 'cm³' });
    const kind = rng.pick(['part', 'part', 'depth', 'space'] as const);
    if (kind === 'part') {
      const part = rng.pick(PART_FULL);
      const whole = L * W * H;
      const answer = (whole / part.d) * part.n;
      return draft(
        [text(`${sizes} It is **${part.words}** of water.\nWhat is the volume of the water?`), figure],
        box,
        nums(answer),
        steps(
          `Find the volume of the whole tank: ${L} × ${W} = ${fmt(L * W)}, then ${fmt(L * W)} × ${H} = ${fmt(whole)} cm³.`,
          part.d === 2
            ? `The water fills half of it: ${fmt(whole)} ÷ 2 = **${fmt(answer)}** cm³.`
            : part.n === 1
              ? `The water fills one quarter of it: ${fmt(whole)} ÷ 4 = **${fmt(answer)}** cm³.`
              : `One quarter is ${fmt(whole)} ÷ 4 = ${fmt(whole / 4)}, so three quarters is 3 × ${fmt(whole / 4)} = **${fmt(answer)}** cm³.`,
        ),
      );
    }
    const depth = rng.int(1, H / 5 - 1) * 5;
    if (kind === 'depth') {
      return draft(
        [text(`${sizes} Water is poured in until it is **${depth} cm** deep.\nWhat is the volume of the water?`), figure],
        box,
        nums(L * W * depth),
        steps(
          `The water makes a cuboid ${L} cm long, ${W} cm wide and ${depth} cm deep. Use the depth of the water, not the height of the tank.`,
          `${L} × ${W} = ${fmt(L * W)}, then ${fmt(L * W)} × ${depth} = **${fmt(L * W * depth)}** cm³.`,
        ),
      );
    }
    return draft(
      [text(`${sizes} The water in it is **${depth} cm** deep.\nWhat volume of water must be added to fill the tank to the top?`), figure],
      box,
      nums(L * W * (H - depth)),
      steps(
        `The empty space above the water is ${H} − ${depth} = ${H - depth} cm tall.`,
        `It is a cuboid ${L} cm long, ${W} cm wide and ${H - depth} cm tall.`,
        `${L} × ${W} = ${fmt(L * W)}, then ${fmt(L * W)} × ${H - depth} = **${fmt(L * W * (H - depth))}** cm³.`,
      ),
    );
  },
};
