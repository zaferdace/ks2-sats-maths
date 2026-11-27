// Number and place value, factors and estimation.
import { rat } from '../../math/rational';
import { digitsOf, nDigits, retry } from '../build';
import type { Rng } from '../rng';
import type { ReasoningDraft, ReasoningType } from '../types';
import { choices, draft, fmt, number, numberWords, nums, ordering, roman, steps, text } from './helpers';

const PLACE_NAMES = ['ones', 'tens', 'hundreds', 'thousands', 'ten thousands', 'hundred thousands', 'millions'];
const DECIMAL_PLACES = ['tenths', 'hundredths', 'thousandths'];
const ORDINALS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th'];

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
/** "3 hundreds", "1 hundred". */
const lots = (n: number, place: string) => `${n} ${n === 1 ? place.slice(0, -1) : place}`;

export const digitValue: ReasoningType = {
  id: 'r-digit-value',
  label: 'Place value in large numbers',
  topic: 'place-value',
  generate(rng, d) {
    if (d === 3 && rng.chance(0.5)) {
      // Write in digits from words.
      const n = retry(() => {
        const v = nDigits(rng, 7);
        const ds = digitsOf(v);
        ds[1] = 0; // a zero placeholder makes it a real place-value question
        if (rng.chance(0.5)) ds[4] = 0;
        const made = Number(ds.join(''));
        return made % 1000 ? made : undefined;
      });
      const millions = Math.floor(n / 1_000_000);
      const thousands = Math.floor((n % 1_000_000) / 1000);
      const rest = n % 1000;
      const three = (v: number) => String(v).padStart(3, '0');
      return draft(
        [text(`Write this number in digits:\n**${numberWords(n)}**`)],
        number(),
        nums(n),
        steps(
          `Split the words into three parts: ${millions} million, ${thousands} thousand, and ${rest}.`,
          `The thousands part and the last part each need three digits. Fill the gaps with zeros: ${three(thousands)} and ${three(rest)}.`,
          `Put the parts together: ${millions} ${three(thousands)} ${three(rest)} is **${fmt(n)}**.`,
        ),
      );
    }
    if (d === 3) {
      // Value of a digit in a decimal: the 5 in 12.358 is worth 0.05.
      return retry(() => {
        const scaled = rng.int(10001, 99999); // two whole digits, three decimal places
        const ds = digitsOf(scaled);
        const pos = rng.int(2, 4); // a decimal place
        const digit = ds[pos];
        if (digit === 0 || ds.filter((x) => x === digit).length > 1) return undefined;
        const value = rat(digit, 10 ** (pos - 1));
        const place = DECIMAL_PLACES[pos - 2];
        return draft(
          [text(`What is the value of the digit **${digit}** in the number **${fmt(rat(scaled, 1000))}**?`)],
          number({ decimal: true }),
          nums(value),
          steps(
            'After the decimal point the places are tenths, hundredths, then thousandths.',
            `In ${fmt(rat(scaled, 1000))} the digit ${digit} is in the ${place} place.`,
            `${lots(digit, place)} = **${fmt(value)}**.`,
          ),
        );
      });
    }
    const len = d === 1 ? 6 : 7;
    const kind = rng.pick(['value', 'value', 'digit', 'change']);
    if (kind === 'change') {
      // "What number is twenty thousand more than 345,678?" At level 1 only one digit changes.
      return retry(() => {
        const n = nDigits(rng, len);
        const place = rng.int(2, len - 2);
        const k = rng.int(1, 9);
        const more = rng.chance(0.5);
        const digit = digitsOf(n)[len - 1 - place];
        const sum = more ? digit + k : digit - k;
        const crosses = sum > 9 || sum < 0;
        if (d === 1 && crosses) return undefined;
        const amount = k * 10 ** place;
        const result = more ? n + amount : n - amount;
        const name = PLACE_NAMES[place];
        const column = !crosses
          ? `Only the ${name} digit changes: ${digit} ${more ? '+' : '−'} ${k} = ${sum}.`
          : more
            ? `In the ${name} column ${digit} + ${k} = ${sum}. That is more than 9, so 1 is carried into the next column.`
            : `In the ${name} column ${digit} − ${k} cannot be done, so exchange 1 from the next column: ${digit + 10} − ${k} = ${digit + 10 - k}.`;
        return draft(
          [text(`What number is **${numberWords(amount)}** ${more ? 'more' : 'less'} than **${fmt(n)}**?`)],
          number(),
          nums(result),
          steps(
            `${cap(numberWords(amount))} is ${fmt(amount)}, which is ${lots(k, name)}.`,
            column,
            `${fmt(n)} ${more ? '+' : '−'} ${fmt(amount)} = **${fmt(result)}**.`,
          ),
        );
      });
    }
    return retry(() => {
      const n = nDigits(rng, len);
      const ds = digitsOf(n);
      const pos = rng.int(0, ds.length - 2);
      const digit = ds[pos];
      if (digit === 0 || ds.filter((x) => x === digit).length > 1) return undefined;
      const place = ds.length - 1 - pos;
      const counting = `Count the places from the right: ${PLACE_NAMES.slice(0, place + 1).join(', ')}.`;
      if (kind === 'digit') {
        return draft(
          [text(`In the number **${fmt(n)}**, which digit is in the **${PLACE_NAMES[place]}** place?`)],
          number(),
          nums(digit),
          steps(counting, `The ${PLACE_NAMES[place]} digit is the ${ORDINALS[place]} digit from the right of ${fmt(n)}.`, `That digit is **${digit}**.`),
        );
      }
      return draft(
        [text(`What is the value of the digit **${digit}** in **${fmt(n)}**?`)],
        number(),
        nums(digit * 10 ** place),
        steps(
          counting,
          `In ${fmt(n)} the digit ${digit} is the ${ORDINALS[place]} from the right, so it is in the ${PLACE_NAMES[place]} place.`,
          `${lots(digit, PLACE_NAMES[place])} = **${fmt(digit * 10 ** place)}**.`,
        ),
      );
    });
  },
};

/** "5 or more: round up." */
const roundRule = (decider: number) => (decider >= 5 ? `${decider} is 5 or more, so round up` : `${decider} is less than 5, so round down`);

export const rounding: ReasoningType = {
  id: 'r-rounding',
  label: 'Rounding',
  topic: 'place-value',
  generate(rng, d) {
    if (d === 3) {
      const scaled = retry(() => {
        const v = rng.int(1001, 99999);
        return v % 10 === 0 ? undefined : v;
      });
      const n = rat(scaled, 1000);
      if (rng.chance(0.5)) {
        const rounded = Math.floor(scaled / 100 + 0.5); // tenths
        const lower = Math.floor(scaled / 100);
        const decider = Math.floor(scaled / 10) % 10;
        return draft(
          [text(`Round **${fmt(n)}** to one decimal place.`)],
          number({ decimal: true, dp: 1 }),
          nums(rat(rounded, 10)),
          steps(
            `One decimal place means tenths. ${fmt(n)} is between ${fmt(rat(lower, 10))} and ${fmt(rat(lower + 1, 10))}.`,
            `Look at the next digit, the hundredths digit: ${roundRule(decider)}.`,
            `${fmt(n)} rounds to **${(rounded / 10).toFixed(1)}**.${rounded % 10 === 0 ? ' Keep the .0 to show one decimal place.' : ''}`,
          ),
        );
      }
      const rounded = Math.floor(scaled / 1000 + 0.5);
      const lower = Math.floor(scaled / 1000);
      const decider = Math.floor(scaled / 100) % 10;
      return draft(
        [text(`Round **${fmt(n)}** to the nearest whole number.`)],
        number({ decimal: true }),
        nums(rounded),
        steps(
          `${fmt(n)} is between the whole numbers ${lower} and ${lower + 1}.`,
          `Look at the first digit after the decimal point, the tenths digit: ${roundRule(decider)}.`,
          `${fmt(n)} rounds to **${rounded}**.`,
        ),
      );
    }
    return retry(() => {
      const n = d === 1 ? nDigits(rng, 4) : nDigits(rng, rng.pick([6, 7]));
      const to = d === 1 ? rng.pick([10, 100, 1000]) : rng.pick([1000, 10000, 100000]);
      if (n % to === 0) return undefined;
      const rounded = Math.floor(n / to + 0.5) * to;
      const lower = Math.floor(n / to) * to;
      const decider = Math.floor(n / (to / 10)) % 10;
      return draft(
        [text(`Round **${fmt(n)}** to the nearest **${fmt(to)}**.`)],
        number(),
        nums(rounded),
        steps(
          `${fmt(n)} is between ${fmt(lower)} and ${fmt(lower + to)}.`,
          `To round to the nearest ${fmt(to)}, look at the ${PLACE_NAMES[Math.log10(to) - 1]} digit: ${roundRule(decider)}.`,
          `${fmt(n)} rounds to **${fmt(rounded)}**.`,
        ),
      );
    });
  },
};

/** Midday temperatures a city can have on a winter's day, in °C. */
const WINTER_MIDDAY: [string, number, number][] = [
  ['London', -2, 9],
  ['Berlin', -6, 6],
  ['Oslo', -10, 3],
  ['Helsinki', -14, 1],
  ['Moscow', -16, -2],
  ['Toronto', -12, 4],
  ['Madrid', 3, 14],
  ['Rome', 4, 15],
];
const COLD_CITIES = ['Oslo', 'Helsinki', 'Moscow', 'Toronto', 'Montreal', 'Warsaw'];
const MILD_CITIES = ['Madrid', 'Rome', 'Lisbon', 'Athens', 'London', 'Paris'];

/**
 * Moving from `start` by `change` (up when positive), in two jumps when zero is crossed.
 * `deg` is " degrees" for temperatures and `unit` is printed after the answer.
 */
function throughZero(start: number, change: number, deg: string, unit: string): string[] {
  const end = start + change;
  const size = Math.abs(change);
  const answer = `**${fmt(end)}${unit}**`;
  /** "6 degrees", "1 degree", or the bare number. */
  const by = (n: number) => `${n}${n === 1 && deg ? ' degree' : deg}`;
  const across = 'Picture a number line (or a thermometer) and jump to 0 first.';
  const oneSide = 'Picture a number line (or a thermometer) with 0 marked on it.';
  if (start < 0 && change > 0) {
    if (end > 0) return [across, `From ${fmt(start)} up to 0 is ${by(-start)}. That leaves ${size} − ${-start} = ${end} more.`, `${end} above 0 is ${answer}.`];
    if (end === 0) return [across, `From ${fmt(start)} up to 0 is exactly ${by(size)}.`, `So the answer is ${answer}.`];
    return [oneSide, `It takes ${by(-start)} to get from ${fmt(start)} up to 0, so going up ${size} does not reach 0.`, `${-start} − ${size} = ${-end}, so it stops ${-end} below 0: ${answer}.`];
  }
  if (start > 0 && end < 0) return [across, `From ${start} down to 0 is ${by(start)}. That leaves ${size} − ${start} = ${-end} more.`, `${-end} below 0 is ${answer}.`];
  if (start <= 0 && change < 0) return [oneSide, `${fmt(start)} is ${-start} below 0. Going down ${size} more takes it further below 0.`, `${-start} + ${size} = ${-end}, so the answer is ${answer}.`];
  return [`${fmt(start)} ${change < 0 ? '−' : '+'} ${size} = ${answer}.`];
}

/** The gap between two numbers, at least one of them below zero. */
function gapLines(low: number, high: number, deg: string): string[] {
  const by = (n: number) => `${n}${n === 1 && deg ? ' degree' : deg}`;
  if (high > 0) return [`From ${fmt(low)} up to 0 is ${by(-low)}, and from 0 up to ${high} is ${by(high)}.`, `${-low} + ${high} = **${high - low}**${deg}.`];
  if (high === 0) return [`From ${fmt(low)} up to 0 is **${-low}**${deg}.`];
  return [`Both are below zero: ${fmt(low)} is ${-low} below and ${fmt(high)} is ${-high} below.`, `${-low} − ${-high} = **${high - low}**${deg}.`];
}

/** Level 1: one change of temperature (or one step along the number line) that involves a negative number. */
function oneChange(rng: Rng): ReasoningDraft {
  const celsius = number({ negative: true, suffix: '°C' });
  const told = (question: string, start: number, change: number, plain = false) =>
    draft([text(question)], plain ? number({ negative: true }) : celsius, nums(start + change), steps(...throughZero(start, change, plain ? '' : ' degrees', plain ? '' : '°C')));
  const kind = rng.pick(['midday', 'evening', 'freezer', 'cities', 'mountain', 'night', 'number']);
  if (kind === 'midday') {
    const start = -rng.int(2, 12);
    const rise = rng.int(4, 18);
    return told(`At midnight the temperature was **${fmt(start)}°C**. By midday it had risen by **${rise}** degrees.\nWhat was the temperature at midday?`, start, rise);
  }
  if (kind === 'evening') {
    const start = rng.int(1, 8);
    const fall = rng.int(start + 1, start + 12);
    return told(`At 6 pm the temperature was **${start}°C**. By midnight it had fallen by **${fall}** degrees.\nWhat was the temperature at midnight?`, start, -fall);
  }
  if (kind === 'freezer') {
    const start = -rng.int(15, 22);
    const rise = rng.int(3, 12);
    return told(`The temperature inside a freezer is **${fmt(start)}°C**. The door is left open and the temperature rises by **${rise}** degrees.\nWhat is the temperature inside the freezer now?`, start, rise);
  }
  if (kind === 'cities') {
    const cold = rng.pick(COLD_CITIES);
    const mild = rng.pick(MILD_CITIES);
    const start = -rng.int(2, 14);
    const rise = rng.int(-start + 2, -start + 14);
    return told(`The temperature in ${cold} is **${fmt(start)}°C**. In ${mild} it is **${rise}** degrees warmer.\nWhat is the temperature in ${mild}?`, start, rise);
  }
  if (kind === 'mountain') {
    const start = rng.int(1, 9);
    const fall = rng.int(start + 2, start + 14);
    return told(`At the bottom of a mountain the temperature is **${start}°C**. At the top it is **${fall}** degrees colder.\nWhat is the temperature at the top of the mountain?`, start, -fall);
  }
  if (kind === 'night') {
    const start = -rng.int(1, 8);
    const fall = rng.int(2, 9);
    return told(`At 9 pm the temperature was **${fmt(start)}°C**. By 3 am it had fallen by another **${fall}** degrees.\nWhat was the temperature at 3 am?`, start, -fall);
  }
  if (rng.chance(0.5)) {
    const start = -rng.int(2, 15);
    const up = rng.int(-start + 1, -start + 15);
    return told(`What number is **${up} more** than **${fmt(start)}**?`, start, up, true);
  }
  const start = rng.int(1, 12);
  const down = rng.int(start + 1, start + 15);
  return told(`What number is **${down} less** than **${start}**?`, start, -down, true);
}

/** Level 2: the difference between two temperatures (or numbers), at least one below zero. */
function oneDifference(rng: Rng): ReasoningDraft {
  const told = (question: string, low: number, high: number, plain = false) =>
    draft(
      [text(question)],
      plain ? number() : number({ suffix: 'degrees' }),
      nums(high - low),
      steps('The difference is how far apart the two numbers are on a number line.', ...gapLines(low, high, plain ? '' : ' degrees')),
    );
  const kind = rng.pick(['day', 'house', 'cities', 'night', 'fridge', 'number', 'colder']);
  if (kind === 'day') {
    // A cold winter morning to the afternoon: a rise of 5 to 16 degrees.
    const cold = -rng.int(2, 9);
    const warm = cold + rng.int(Math.max(5, 2 - cold), 16);
    return told(`At 6 am the temperature was **${fmt(cold)}°C**. At 3 pm it was **${fmt(warm)}°C**.\nHow many degrees warmer was it at 3 pm?`, cold, warm);
  }
  if (kind === 'house') {
    const inside = rng.int(16, 22);
    const outside = -rng.int(1, 9);
    return told(`Inside a house the temperature is **${inside}°C**. Outside it is **${fmt(outside)}°C**.\nHow many degrees colder is it outside than inside?`, outside, inside);
  }
  if (kind === 'cities') {
    const cold = rng.pick(COLD_CITIES);
    const mild = rng.pick(MILD_CITIES);
    const low = -rng.int(3, 16);
    const high = rng.int(2, 14);
    return told(`One morning the temperature is **${fmt(low)}°C** in ${cold} and **${high}°C** in ${mild}.\nWhat is the difference between these two temperatures?`, low, high);
  }
  if (kind === 'night') {
    const low = -rng.int(2, 11);
    const high = rng.int(2, 12);
    return told(`The lowest temperature last night was **${fmt(low)}°C**. The highest temperature today was **${high}°C**.\nWhat is the difference between these two temperatures?`, low, high);
  }
  if (kind === 'fridge') {
    const freezer = -rng.int(15, 22);
    const fridge = rng.int(2, 6);
    return told(`A freezer is at **${fmt(freezer)}°C** and a fridge is at **${fridge}°C**.\nHow many degrees warmer is the fridge than the freezer?`, freezer, fridge);
  }
  if (kind === 'number') {
    const low = -rng.int(2, 18);
    const high = rng.int(2, 18);
    return told(`What is the difference between **${fmt(low)}** and **${high}**?`, low, high, true);
  }
  const [first, second] = rng.shuffle(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  const high = -rng.int(1, 6);
  const low = high - rng.int(3, 11);
  return told(`At midnight on ${first} the temperature was **${fmt(high)}°C**. At midnight on ${second} it was **${fmt(low)}°C**.\nHow many degrees colder was it on ${second}?`, low, high);
}

export const negatives: ReasoningType = {
  id: 'r-negative',
  label: 'Negative numbers',
  topic: 'place-value',
  generate(rng, d) {
    if (d === 1) return oneChange(rng);
    if (d === 2) return oneDifference(rng);
    // Midday on one winter's day: each city stays within what it really gets.
    const places = rng.shuffle(WINTER_MIDDAY).slice(0, 5);
    const cities = places.map(([city]) => city);
    const temps = retry(() => {
      const t = places.map(([, lo, hi]) => rng.int(lo, hi));
      return new Set(t).size === t.length && t.some((x) => x < 0) && t.some((x) => x > 0 && x <= 6) ? t : undefined;
    });
    const table = [
      text('The table shows the temperature in five cities at midday.'),
      { b: 'table' as const, head: ['City', 'Temperature'], rows: cities.map((c, i) => [c, `${fmt(temps[i])}°C`]) },
    ];
    const kind = rng.pick(['range', 'fall', 'colder']);
    if (kind === 'range') {
      const high = Math.max(...temps);
      const low = Math.min(...temps);
      return draft(
        [...table, text('What is the difference between the highest and the lowest temperature?')],
        number({ suffix: 'degrees' }),
        nums(high - low),
        steps(
          `The highest temperature is ${fmt(high)}°C (${cities[temps.indexOf(high)]}). The lowest is ${fmt(low)}°C (${cities[temps.indexOf(low)]}): the negative number furthest from 0.`,
          ...gapLines(low, high, ' degrees'),
        ),
      );
    }
    if (kind === 'colder') {
      // Two of the cities, the colder one below zero.
      const [i, k] = retry(() => {
        const [x, y] = rng.shuffle([0, 1, 2, 3, 4]);
        const [lo, hi] = temps[x] < temps[y] ? [x, y] : [y, x];
        return temps[lo] < 0 && temps[hi] !== 0 ? ([lo, hi] as const) : undefined;
      });
      return draft(
        [...table, text(`How many degrees colder is it in **${cities[i]}** than in **${cities[k]}**?`)],
        number({ suffix: 'degrees' }),
        nums(temps[k] - temps[i]),
        steps(`${cities[i]} is ${fmt(temps[i])}°C and ${cities[k]} is ${fmt(temps[k])}°C. Find how far apart they are on a number line.`, ...gapLines(temps[i], temps[k], ' degrees')),
      );
    }
    // A mild city that drops a few degrees below freezing overnight.
    const i = temps.findIndex((t) => t > 0 && t <= 6);
    const fall = rng.int(temps[i] + 1, temps[i] + 5);
    return draft(
      [
        ...table,
        text(`By midnight the temperature in **${cities[i]}** had fallen by **${fall}** degrees.\nWhat was the temperature in ${cities[i]} at midnight?`),
      ],
      number({ negative: true, suffix: '°C' }),
      nums(temps[i] - fall),
      steps(`The table shows ${cities[i]} was ${temps[i]}°C at midday.`, ...throughZero(temps[i], -fall, ' degrees', '°C')),
    );
  },
};

/** The parts of a Roman numeral, biggest first: 1947 → M = 1000, CM = 900, XL = 40, VII = 7. */
const romanParts = (n: number): [string, number][] =>
  [1000, 100, 10, 1].flatMap((unit) => {
    const v = (Math.floor(n / unit) % 10) * unit;
    return v ? [[roman(v), v] as [string, number]] : [];
  });

const SUBTRACTED: Record<string, string> = { IV: '5 − 1', IX: '10 − 1', XL: '50 − 10', XC: '100 − 10', CD: '500 − 100', CM: '1000 − 100' };
const NUMERALS: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };

/** One part worked out: "L = 50", "XX = 10 + 10 = 20", "IV = 5 − 1 = 4". */
function partWorked([s, v]: [string, number]): string {
  if (SUBTRACTED[s]) return `${s} = ${SUBTRACTED[s]} = ${v}`;
  return s.length > 1 ? `${s} = ${[...s].map((ch) => NUMERALS[ch]).join(' + ')} = ${v}` : `${s} = ${v}`;
}

/** "M = 1000, CM = 1000 − 100 = 900, XL = 50 − 10 = 40, VII = 5 + 1 + 1 = 7" */
const romanSplit = (n: number) => romanParts(n).map(partWorked).join(', ');

/** The rule for a smaller numeral in front of a bigger one, when these numbers use it. */
const subtractedNote = (...ns: number[]): string[] =>
  ns.some((n) => romanParts(n).some(([s]) => SUBTRACTED[s])) ? ['A smaller numeral in front of a bigger one is taken away. Numerals in order of size are added.'] : [];

/** How to read one Roman numeral: split it, work out each part, add up. */
function readRoman(n: number): string[] {
  const parts = romanParts(n);
  const places = n >= 1000 ? 'thousands, hundreds, tens and ones' : n >= 100 ? 'hundreds, tens and ones' : 'tens and ones';
  const total = parts.length > 1 ? `${parts.map(([, v]) => v).join(' + ')} = **${n}**.` : `So ${roman(n)} is **${n}**.`;
  return [`Split it into ${places}: ${romanSplit(n)}.`, ...subtractedNote(n), total];
}

const ROMAN_NUMBERS: ((numeral: string) => string)[] = [
  (x) => `What number is written as **${x}** in Roman numerals?`,
  (x) => `Write the Roman numeral **${x}** as a number in digits.`,
  (x) => `A page in an old book is numbered **${x}**.\nWrite this page number in digits.`,
  (x) => `The last chapter of a book is Chapter **${x}**.\nWrite this chapter number in digits.`,
  (x) => `A ticket for a Roman theatre is for seat **${x}**.\nWrite the seat number in digits.`,
  (x) => `A Roman soldier counts **${x}** coins.\nWrite the number of coins in digits.`,
];

const ROMAN_YEARS: [(numeral: string) => string, number, number][] = [
  [(x) => `A building has the year **${x}** carved above the door.\nWrite this year in digits.`, 1700, 2020],
  [(x) => `At the end of a film, the year it was made is shown as **${x}**.\nWrite this year in digits.`, 1930, 2024],
  [(x) => `An old book was printed in the year **${x}**.\nWrite this year in digits.`, 1750, 1999],
  [(x) => `A coin has the year **${x}** stamped on it.\nWrite this year in digits.`, 1700, 2020],
  [(x) => `A statue in a park has the year **${x}** on its base.\nWrite this year in digits.`, 1750, 2015],
  [(x) => `The first stone of a town hall shows the year **${x}**.\nWrite this year in digits.`, 1800, 2010],
];

/** Two years in Roman numerals and the number of years between them: wording, range of the first year, range of the gap. */
const ROMAN_GAPS: [(a: string, b: string) => string, number, number, number, number][] = [
  [(a, b) => `A bridge was built in **${a}** and repaired in **${b}**.\nHow many years after it was built was it repaired?`, 1890, 1999, 15, 110],
  [(a, b) => `A school opened in **${a}**. A new hall was added in **${b}**.\nHow many years after the school opened was the hall added?`, 1900, 1995, 12, 95],
  [(a, b) => `A film was made in **${a}**. It was shown in cinemas again in **${b}**.\nHow many years after it was made was the film shown again?`, 1935, 1999, 12, 80],
  [(a, b) => `A lighthouse was built in **${a}**. Its lamp was last lit in **${b}**.\nFor how many years was the lighthouse used?`, 1790, 1899, 45, 160],
  [(a, b) => `A football club was started in **${a}**. It won its first cup in **${b}**.\nHow many years did the club wait for its first cup?`, 1870, 1960, 8, 75],
  [(a, b) => `The year stamped on a coin is **${a}**. The coin is found in a garden in **${b}**.\nHow old is the coin when it is found?`, 1720, 1950, 40, 250],
];

export const romanNumerals: ReasoningType = {
  id: 'r-roman',
  label: 'Roman numerals',
  topic: 'place-value',
  generate(rng, d) {
    if (d === 1) {
      const n = rng.int(11, 99);
      return draft([text(rng.pick(ROMAN_NUMBERS)(roman(n)))], number(), nums(n), steps(...readRoman(n)));
    }
    if (d === 2) {
      const [ask, from, to] = rng.pick(ROMAN_YEARS); // on something old, so in the past
      const year = rng.int(from, to);
      return draft([text(ask(roman(year)))], number({ plain: true }), nums(year), steps(...readRoman(year)));
    }
    const [ask, from, to, least, most] = rng.pick(ROMAN_GAPS);
    const a = rng.int(from, to);
    const b = Math.min(a + rng.int(least, most), 2025);
    return draft(
      [text(ask(roman(a), roman(b)))],
      number({ suffix: 'years' }),
      nums(b - a),
      steps(`${roman(a)}: ${romanSplit(a)}. That is ${a}.`, `${roman(b)}: ${romanSplit(b)}. That is ${b}.`, ...subtractedNote(a, b), `${b} − ${a} = **${b - a}** years.`),
    );
  },
};

export const orderNumbers: ReasoningType = {
  id: 'r-order-numbers',
  label: 'Ordering numbers',
  topic: 'place-value',
  generate(rng, d) {
    let values: number[];
    let labels: string[];
    let why: string[];
    if (d === 1 && rng.chance(0.6)) {
      // The same thousands, then the same three digits rearranged: 45,302 / 45,230 / 45,320 / 45,023.
      const base = rng.int(10, 98) * 1000;
      const digits = rng.shuffle([0, ...rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 2)]);
      const perms = [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ].map(([x, y, z]) => base + digits[x] * 100 + digits[y] * 10 + digits[z]);
      values = rng.shuffle(perms).slice(0, 4);
      labels = values.map((v) => fmt(v));
      why = [`All four numbers start with ${base / 1000} thousands, so look further along.`, 'Compare the hundreds digits. When they are the same, compare the tens, and then the ones.'];
    } else if (d === 1) {
      // Two digits and zeros, in four- and five-digit numbers: 47,000 / 40,700 / 7,400 / 4,700.
      const [p, q] = rng.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const long = rng.shuffle([p * 10000 + q * 1000, p * 10000 + q * 100, q * 10000 + p * 100, p * 10000 + q * 10, q * 10000 + p * 1000]).slice(0, 2);
      const short = rng.shuffle([q * 1000 + p * 100, p * 1000 + q * 100, p * 1000 + q * 10, q * 1000 + p]).slice(0, 2);
      values = [...long, ...short];
      labels = values.map((v) => fmt(v));
      why = [
        `Count the digits first. ${fmt(short[0])} and ${fmt(short[1])} have 4 digits, so they are smaller than the 5-digit numbers.`,
        'For numbers with the same number of digits, compare the digits from the left.',
      ];
    } else if (d === 2) {
      // Decimals with different numbers of places: 0.5, 0.54, 0.504, 0.45
      const whole = rng.int(0, 3);
      const a = rng.int(1, 8);
      const b = rng.pick([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => x !== a));
      values = [a * 100, a * 100 + b * 10, a * 100 + b, b * 100 + a * 10].map((x) => whole * 1000 + x);
      labels = values.map((v) => fmt(rat(v, 1000)));
      why = [
        `Write every number with three decimal places: ${values.map((v) => (v / 1000).toFixed(3)).join(', ')}.`,
        `Now compare the three digits after the decimal point like whole numbers: ${values.map((v) => v - whole * 1000).join(', ')}.`,
      ];
    } else {
      // Negatives and decimals: −2.35, −2, 0.7, −0.5
      values = retry(() => {
        const v = [0, 0, 0, 0].map(() => rng.int(-60, 20) * 5); // hundredths in steps of 0.05
        return new Set(v).size === 4 && v.filter((x) => x < 0).length >= 2 ? v : undefined;
      });
      labels = values.map((v) => fmt(rat(v, 100)));
      const below = [...values].filter((v) => v < 0).sort((x, y) => x - y);
      why = [
        'Negative numbers are smaller than zero. The further below zero, the smaller the number.',
        `So ${fmt(rat(below[0], 100))} is the smallest: it is the furthest below zero. ${fmt(rat(below[below.length - 1], 100))} is the negative number closest to zero.`,
      ];
    }
    const largest = rng.chance(0.3);
    const { input, answer } = ordering(
      rng,
      values.map((v, i) => ({ text: labels[i], value: largest ? -v : v })),
      largest ? 'largest' : 'smallest',
    );
    const sorted = values
      .map((v, i) => ({ v, label: labels[i] }))
      .sort((x, y) => (largest ? y.v - x.v : x.v - y.v))
      .map((x) => x.label);
    return draft(
      [text(`Write these numbers in order, starting with the **${largest ? 'largest' : 'smallest'}**.`)],
      input,
      answer,
      steps(...why, `${largest ? 'Largest' : 'Smallest'} first: **${sorted.join(largest ? ' > ' : ' < ')}**.`),
    );
  },
};

/** The smallest factor above 1: 91 → 7. */
const smallestFactor = (n: number): number => {
  for (let f = 2; f * f <= n; f++) if (n % f === 0) return f;
  return n;
};

const SQUARES = [16, 25, 36, 49, 64, 81, 100, 121, 144];
const CUBES = [8, 27, 64, 125, 1000];

export const factorsMultiples: ReasoningType = {
  id: 'r-factors',
  label: 'Factors, multiples and primes',
  topic: 'mul-div',
  generate(rng, d) {
    if (d === 1) {
      const k = rng.int(3, 9);
      const right = rng.shuffle(Array.from({ length: 11 }, (_, i) => k * (i + 2))).slice(0, 2);
      const wrong = rng.shuffle(Array.from({ length: 90 }, (_, i) => i + 10).filter((x) => x % k !== 0)).slice(0, 3);
      const { input, answer } = choices(rng, right.map(String), wrong.map(String));
      const [x, y] = [...right].sort((p, q) => p - q);
      const trap = wrong[0];
      const below = Math.floor(trap / k);
      return draft(
        [text(`Tick the **two** numbers that are multiples of **${k}**.`)],
        input,
        answer,
        steps(
          `A multiple of ${k} is a number in the ${k} times table: it can be divided by ${k} with nothing left over.`,
          `${k} × ${x / k} = **${x}** and ${k} × ${y / k} = **${y}**, so these two are multiples of ${k}.`,
          `${trap} is not: it comes between ${k} × ${below} = ${k * below} and ${k} × ${below + 1} = ${k * (below + 1)}.`,
        ),
      );
    }
    if (d === 2) {
      const kind = rng.pick(['prime', 'prime', 'square', 'cube', 'both']);
      if (kind === 'prime') {
        const primes = rng.shuffle([23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89]).slice(0, 2);
        const composite = rng.shuffle([21, 27, 33, 39, 49, 51, 57, 63, 69, 77, 81, 87, 91]).slice(0, 3);
        const { input, answer } = choices(rng, primes.map(String), composite.map(String));
        const [x, y] = [...primes].sort((p, q) => p - q);
        return draft(
          [text('Tick the **two** prime numbers.')],
          input,
          answer,
          steps(
            'A prime number has exactly two factors: 1 and itself. Nothing else divides into it exactly.',
            `**${x}** and **${y}** cannot be divided exactly by 2, 3, 5 or 7, so they are prime.`,
            `The others are not prime: ${composite.map((c) => `${c} = ${smallestFactor(c)} × ${c / smallestFactor(c)}`).join(', ')}.`,
          ),
        );
      }
      if (kind === 'square') {
        const right = rng.shuffle(SQUARES).slice(0, 2).sort((p, q) => p - q);
        const wrong = rng.shuffle([18, 24, 32, 45, 48, 50, 63, 72, 80, 90, 99, 110, 120, 125, 140]).slice(0, 3);
        const { input, answer } = choices(rng, right.map(String), wrong.map(String));
        const trap = wrong[0];
        const root = Math.floor(Math.sqrt(trap));
        return draft(
          [text('Tick the **two** square numbers.')],
          input,
          answer,
          steps(
            'A square number is a whole number multiplied by itself.',
            `${Math.sqrt(right[0])} × ${Math.sqrt(right[0])} = **${right[0]}** and ${Math.sqrt(right[1])} × ${Math.sqrt(right[1])} = **${right[1]}**.`,
            `${trap} is not a square number: ${root} × ${root} = ${root * root} is too small and ${root + 1} × ${root + 1} = ${(root + 1) * (root + 1)} is too big.`,
          ),
        );
      }
      if (kind === 'cube') {
        const right = rng.shuffle(CUBES).slice(0, 2).sort((p, q) => p - q);
        const wrong = rng.shuffle([9, 16, 25, 36, 81, 100, 144]).slice(0, 3);
        const { input, answer } = choices(rng, right.map((v) => fmt(v)), wrong.map(String));
        const cube = (v: number) => `${Math.round(Math.cbrt(v))} × ${Math.round(Math.cbrt(v))} × ${Math.round(Math.cbrt(v))} = **${fmt(v)}**`;
        const trap = wrong[0];
        return draft(
          [text('Tick the **two** cube numbers.')],
          input,
          answer,
          steps(
            'A cube number is a whole number multiplied by itself, and then by itself again.',
            `${cube(right[0])} and ${cube(right[1])}.`,
            `${trap} is a square number (${Math.sqrt(trap)} × ${Math.sqrt(trap)}), not a cube number.`,
          ),
        );
      }
      const others = rng.shuffle([4, 8, 9, 16, 25, 27, 36, 49, 81, 100, 125]).slice(0, 3);
      const { input, answer } = choices(rng, ['64'], others.map(String));
      const cubes = others.filter((o) => CUBES.includes(o));
      const squares = others.filter((o) => !CUBES.includes(o));
      return draft(
        [text('Which number is **both** a square number and a cube number? Tick one.')],
        input,
        answer,
        steps(
          '8 × 8 = 64, so 64 is a square number.',
          '4 × 4 × 4 = 64, so 64 is a cube number as well. The answer is **64**.',
          [
            squares.length ? `${squares.join(', ')}: square ${squares.length > 1 ? 'numbers' : 'number'} only.` : '',
            cubes.length ? `${cubes.join(', ')}: cube ${cubes.length > 1 ? 'numbers' : 'number'} only.` : '',
          ]
            .filter(Boolean)
            .join(' '),
        ),
      );
    }
    return retry(() => {
      const [a, b] = rng.pick([
        [24, 36],
        [36, 48],
        [30, 45],
        [42, 56],
        [48, 72],
        [40, 60],
        [32, 48],
        [36, 60],
        [45, 60],
        [54, 72],
        [28, 42],
        [18, 30],
      ]);
      const common = Array.from({ length: a }, (_, i) => i + 1).filter((x) => a % x === 0 && b % x === 0 && x > 2);
      const right = rng.shuffle(common).slice(0, 2);
      const factorsOfOne = Array.from({ length: b }, (_, i) => i + 1).filter((x) => (a % x === 0) !== (b % x === 0) && x > 2);
      if (right.length < 2 || factorsOfOne.length < 3) return undefined;
      const wrong = rng.shuffle(factorsOfOne).slice(0, 3);
      const { input, answer } = choices(rng, right.map(String), wrong.map(String));
      const [x, y] = [...right].sort((p, q) => p - q);
      const trap = wrong[0];
      const [fits, fails] = a % trap === 0 ? [a, b] : [b, a];
      return draft(
        [text(`Tick the **two** numbers that are factors of **both ${a} and ${b}**.`)],
        input,
        answer,
        steps(
          'A factor of a number divides into it exactly. A factor of both must divide into each number exactly.',
          `**${x}**: ${a} ÷ ${x} = ${a / x} and ${b} ÷ ${x} = ${b / x}.`,
          `**${y}**: ${a} ÷ ${y} = ${a / y} and ${b} ÷ ${y} = ${b / y}.`,
          `Watch out: ${trap} is a factor of ${fits} but not of ${fails}.`,
        ),
      );
    });
  },
};

export const estimating: ReasoningType = {
  id: 'r-estimate',
  label: 'Estimating',
  topic: 'mul-div',
  generate(rng, d) {
    let question: string;
    let best: number;
    let how: string[];
    let wrong: number[];
    const nudge = (max: number) => rng.pick([-1, 1]) * rng.int(1, max);
    if (d === 1) {
      const minus = rng.chance(0.4);
      const ha = minus ? rng.int(5, 9) : rng.int(2, 8);
      const hb = minus ? rng.int(1, ha - 3) : rng.int(2, 8);
      const a = ha * 100 + nudge(12);
      const b = hb * 100 + nudge(12);
      const sign = minus ? '−' : '+';
      question = `${fmt(a)} ${sign} ${fmt(b)}`;
      best = minus ? (ha - hb) * 100 : (ha + hb) * 100;
      // Addition and subtraction estimates differ by hundreds.
      wrong = [best - 100, best + 100, best + 200];
      how = [
        `Round each number to the nearest hundred: ${fmt(a)} is about ${ha * 100} and ${fmt(b)} is about ${hb * 100}.`,
        `${ha * 100} ${sign} ${hb * 100} = **${fmt(best)}**.`,
      ];
    } else if (d === 2) {
      const ta = rng.int(2, 9);
      const tb = rng.int(2, 9);
      const a = ta * 1000 + nudge(30);
      const b = tb * 10 + rng.pick([-1, 1]);
      question = `${fmt(a)} × ${fmt(b)}`;
      best = ta * 1000 * tb * 10;
      wrong = [best / 10, best * 10, best * 100];
      how = [
        `Round each number: ${fmt(a)} is about ${fmt(ta * 1000)} and ${b} is about ${tb * 10}.`,
        `${ta} × ${tb} = ${ta * tb}. Then put back the four zeros: three from ${fmt(ta * 1000)} and one from ${tb * 10}.`,
        `${fmt(ta * 1000)} × ${tb * 10} = **${fmt(best)}**. The other answers have the wrong number of zeros.`,
      ];
    } else {
      const q = rng.int(2, 9) * 100;
      const tens = rng.int(2, 9) * 10;
      const b = tens + rng.pick([-1, 1]);
      const a = q * tens + rng.pick([-1, 1]) * rng.int(5, 40);
      question = `${fmt(a)} ÷ ${fmt(b)}`;
      best = q;
      wrong = [best / 10, best * 10, best * 100];
      how = [
        `Round each number: ${fmt(a)} is about ${fmt(q * tens)} and ${b} is about ${tens}.`,
        `${fmt(q * tens)} ÷ ${tens} is the same as ${fmt((q * tens) / 10)} ÷ ${tens / 10} = **${fmt(best)}**.`,
        `Check with a multiplication: ${fmt(best)} × ${tens} = ${fmt(q * tens)}.`,
      ];
    }
    const { input, answer } = choices(rng, [fmt(best)], wrong.map((x) => fmt(x)));
    return draft([text(`Which is the best estimate for **${question}**? Tick one.`)], input, answer, steps(...how));
  },
};
