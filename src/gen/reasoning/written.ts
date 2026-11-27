// Written methods: missing digits in column calculations, and using a known fact.
import { rat, type Rational } from '../../math/rational';
import { carries, exchanges, retry } from '../build';
import type { Rng } from '../rng';
import type { Block, ReasoningType } from '../types';
import { draft, fmt, nums, steps, text } from './helpers';

type ColumnOp = Extract<Block, { b: 'column' }>['op'];

/**
 * Every way of putting digits in the lettered boxes that makes `rows[0] op rows[1] = total`, where
 * no number of two or more digits starts with 0. Letters in alphabetical order.
 */
function columnSolutions(op: ColumnOp, rows: string[], total: string): number[][] {
  const lines = [...rows, total];
  const letters = [...new Set(lines.join('').replace(/[^A-Z]/g, ''))].sort();
  const out: number[][] = [];
  for (let code = 0; code < 10 ** letters.length; code++) {
    const digits = letters.map((_, i) => Math.floor(code / 10 ** (letters.length - 1 - i)) % 10);
    const values = lines.map((l) => l.replace(/[A-Z]/g, (ch) => String(digits[letters.indexOf(ch)])));
    if (values.some((v) => v.length > 1 && v.startsWith('0'))) continue;
    const [a, b, c] = values.map(Number);
    if (op === '+' ? a + b === c : op === '−' ? a - b === c : a * b === c) out.push(digits);
  }
  return out;
}

/**
 * Hides `count` digits of the calculation, no two in the same column (a column with two gaps has
 * more than one answer), and keeps it only when exactly one set of digits works.
 */
function hideDigits(rng: Rng, op: ColumnOp, make: () => number[] | undefined, count: number, hideable: boolean[]) {
  return retry(() => {
    const numbers = make();
    if (!numbers) return undefined;
    const lines = numbers.map(String);
    const spots = lines.flatMap((l, row) => (hideable[row] ? [...l].map((_, i) => ({ row, i, place: l.length - 1 - i })) : []));
    const chosen: typeof spots = [];
    for (const s of rng.shuffle(spots)) if (chosen.length < count && !chosen.some((c) => c.place === s.place)) chosen.push(s);
    if (chosen.length < count) return undefined;
    // Letters go in reading order: top row first, left to right.
    chosen.sort((p, q) => p.row - q.row || p.i - q.i);
    const digits = chosen.map((s) => Number(lines[s.row][s.i]));
    chosen.forEach((s, k) => {
      const l = lines[s.row];
      lines[s.row] = l.slice(0, s.i) + 'ABC'[k] + l.slice(s.i + 1);
    });
    const rows = lines.slice(0, -1);
    const total = lines[lines.length - 1];
    if (columnSolutions(op, rows, total).length !== 1) return undefined;
    const gaps: Gap[] = chosen.map((s, k) => ({ row: s.row, place: s.place, letter: 'ABC'[k] }));
    return { block: { b: 'column', op, rows, total } as Block, digits, numbers, gaps };
  });
}

const WORD: Record<ColumnOp, string> = { '+': 'addition', '−': 'subtraction', '×': 'multiplication' };

/** A missing digit: its row (0 = top), its column (0 = ones) and the letter in its box. */
interface Gap {
  row: number;
  place: number;
  letter: string;
}

const COLUMNS = ['Ones', 'Tens', 'Hundreds', 'Thousands', 'Ten thousands'];
const digitAt = (v: number, place: number) => Math.floor(v / 10 ** place) % 10;
const has = (v: number, place: number) => v >= 10 ** place;

/**
 * One line for a missing digit of the column addition `x + y = sum`: the digits of its column added,
 * with what was carried in. `where` says which of x, y or the sum holds the gap.
 */
function addColumn(x: number, y: number, gap: Gap, where: 'x' | 'y' | 'sum'): string {
  const p = gap.place;
  const carried = Math.floor(((x % 10 ** p) + (y % 10 ** p)) / 10 ** p);
  const [dx, dy] = [digitAt(x, p), digitAt(y, p)];
  const total = dx + dy + carried;
  const plus = carried ? ` + 1 carried from the ${COLUMNS[p - 1].toLowerCase()}` : '';
  const short = carried ? ' + 1' : '';
  const carry = total >= 10 ? ' Carry 1.' : '';
  const col = COLUMNS[p];
  if (where === 'sum') {
    if (!has(x, p) && !has(y, p)) return `${col}: only the 1 that was carried goes here, so ${gap.letter} = **1**.`;
    const added = [has(x, p) ? dx : null, has(y, p) ? dy : null].filter((v) => v !== null).join(' + ');
    return `${col}: ${added}${plus} = ${total}, so ${gap.letter} = **${total % 10}**.${carry}`;
  }
  const mine = where === 'x' ? dx : dy;
  const other = where === 'x' ? (has(y, p) ? dy : null) : has(x, p) ? dx : null;
  const target = digitAt(x + y, p);
  if (other === null) return `${col}: ${gap.letter}${plus} = ${target}, so ${gap.letter} = **${mine}**.`;
  const withLetter = where === 'x' ? `${gap.letter} + ${other}` : `${other} + ${gap.letter}`;
  const worked = where === 'x' ? `${mine} + ${other}` : `${other} + ${mine}`;
  return `${col}: ${withLetter}${plus} must end in ${target}. ${worked}${short} = ${total}, so ${gap.letter} = **${mine}**.${carry}`;
}

/** One line for a missing digit of the short multiplication `a × k = product`. */
function timesColumn(a: number, k: number, gap: Gap): string {
  const p = gap.place;
  const carried = Math.floor(((a % 10 ** p) * k) / 10 ** p);
  const da = digitAt(a, p);
  const total = da * k + carried;
  const plus = carried ? ` + ${carried} carried from the ${COLUMNS[p - 1].toLowerCase()}` : '';
  const short = carried ? ` + ${carried}` : '';
  const carry = total >= 10 ? ` Carry ${Math.floor(total / 10)}.` : '';
  const col = COLUMNS[p];
  if (gap.row === 2) {
    if (!has(a, p)) return `${col}: only the ${carried} that was carried goes here, so ${gap.letter} = **${carried}**.`;
    return `${col}: ${da} × ${k}${plus} = ${total}, so ${gap.letter} = **${total % 10}**.${carry}`;
  }
  // Other digits that fit this column alone; the rest of the calculation rules them out.
  const also = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => v !== da && (v * k + carried) % 10 === total % 10);
  const note = also.length ? ', and what is carried must fit the next column' : '';
  return `${col}: ${gap.letter} × ${k}${plus} must end in ${total % 10}${note}. ${da} × ${k}${short} = ${total}, so ${gap.letter} = **${da}**.${carry}`;
}

/** The worked solution of a missing-digit calculation: one column at a time, from the ones. */
function columnWorking(op: ColumnOp, numbers: number[], gaps: Gap[]): string {
  const [a, b, c] = numbers;
  const ordered = [...gaps].sort((x, y) => x.place - y.place);
  if (op === '+') {
    return steps(
      'Work one column at a time, starting with the ones on the right.',
      ...ordered.map((g) => addColumn(a, b, g, g.row === 0 ? 'x' : g.row === 1 ? 'y' : 'sum')),
      `Check: ${fmt(a)} + ${fmt(b)} = ${fmt(c)}.`,
    );
  }
  if (op === '−') {
    // a − b = c is checked as c + b = a: the answer and the bottom number add up to the top number.
    return steps(
      'Use the inverse: the answer + the bottom number = the top number. Add one column at a time, from the ones.',
      ...ordered.map((g) => addColumn(c, b, g, g.row === 0 ? 'sum' : g.row === 1 ? 'y' : 'x')),
      `Check: ${fmt(a)} − ${fmt(b)} = ${fmt(c)}.`,
    );
  }
  return steps(
    `Multiply one column at a time by ${b}, starting with the ones, and add on anything carried.`,
    ...ordered.map((g) => timesColumn(a, b, g)),
    `Check: ${fmt(a)} × ${b} = ${fmt(c)}.`,
  );
}

export const missingDigits: ReasoningType = {
  id: 'r-missing-digits',
  label: 'Missing digits in written methods',
  topic: 'add-sub',
  generate(rng, d) {
    let op: ColumnOp;
    let make: () => number[] | undefined;
    let count: number;
    if (d === 1) {
      op = '+';
      make = () => {
        const a = rng.int(120, 899);
        const b = rng.int(110, 899);
        return carries(a, b) >= 1 ? [a, b, a + b] : undefined;
      };
      count = 2;
    } else if (d === 2) {
      op = '−';
      make = () => {
        const a = rng.int(2000, 9899);
        const b = rng.int(rng.chance(0.5) ? 1000 : 150, a - 100);
        return exchanges(a, b) >= 2 ? [a, b, a - b] : undefined;
      };
      count = rng.int(2, 3);
    } else {
      op = '×';
      make = () => {
        const a = rng.int(112, 989);
        const k = rng.int(3, 9);
        return a % 10 ? [a, k, a * k] : undefined;
      };
      count = rng.int(2, 3);
    }
    // The single-digit multiplier stays: a missing digit goes in the number or the answer.
    const hideable = op === '×' ? [true, false, true] : [true, true, true];
    const { block, digits, numbers, gaps } = hideDigits(rng, op, make, count, hideable);
    const letters = digits.map((_, k) => 'ABC'[k]);
    return draft(
      [text(`Each box is a missing digit. Write the digits that make this **${WORD[op]}** correct.`), block],
      { kind: 'number', layout: 'row', boxes: letters.map((label) => ({ label })) },
      nums(...digits),
      columnWorking(op, numbers, gaps),
    );
  },
};

export const knownFacts: ReasoningType = {
  id: 'r-known-facts',
  label: 'Using a known fact',
  topic: 'mul-div',
  generate(rng, d) {
    return retry(() => {
      const a = rng.int(13, 89);
      const b = rng.int(12, 49);
      if (a % 10 === 0 || b % 10 === 0 || a === b) return undefined;
      const c = a * b;
      const tenth = (v: number) => fmt(rat(v, 10));
      const hundredth = (v: number) => fmt(rat(v, 100));
      const inverseRule = 'Dividing undoes multiplying (they are inverses).';
      // Each calculation to work out, its answer, and how the fact gives it.
      const options: [string, Rational, string[]][] =
        d === 1
          ? [
              [`${fmt(c)} ÷ ${b}`, rat(a), [inverseRule, `${a} × ${b} = ${fmt(c)}, so ${fmt(c)} ÷ ${b} = **${a}**.`]],
              [`${fmt(c)} ÷ ${a}`, rat(b), [inverseRule, `${a} × ${b} = ${fmt(c)}, so ${fmt(c)} ÷ ${a} = **${b}**.`]],
              [`${fmt(a * 10)} × ${b}`, rat(c * 10), [`${fmt(a * 10)} is 10 times ${a}, so the answer is 10 times bigger than ${fmt(c)}.`, `${fmt(c)} × 10 = **${fmt(c * 10)}**.`]],
              [`${a} × ${fmt(b * 10)}`, rat(c * 10), [`${fmt(b * 10)} is 10 times ${b}, so the answer is 10 times bigger than ${fmt(c)}.`, `${fmt(c)} × 10 = **${fmt(c * 10)}**.`]],
            ]
          : d === 2
            ? [
                [`${a} × ${b + 1}`, rat(c + a), [`${a} × ${b + 1} is one more lot of ${a} than ${a} × ${b}.`, `${fmt(c)} + ${a} = **${fmt(c + a)}**.`]],
                [`${a} × ${b - 1}`, rat(c - a), [`${a} × ${b - 1} is one lot of ${a} fewer than ${a} × ${b}.`, `${fmt(c)} − ${a} = **${fmt(c - a)}**.`]],
                [`${a + 1} × ${b}`, rat(c + b), [`${a + 1} × ${b} is one more lot of ${b} than ${a} × ${b}.`, `${fmt(c)} + ${b} = **${fmt(c + b)}**.`]],
                [`${a - 1} × ${b}`, rat(c - b), [`${a - 1} × ${b} is one lot of ${b} fewer than ${a} × ${b}.`, `${fmt(c)} − ${b} = **${fmt(c - b)}**.`]],
                [`${a} × ${2 * b}`, rat(2 * c), [`${2 * b} is double ${b}, so the answer is double ${fmt(c)}.`, `${fmt(c)} × 2 = **${fmt(2 * c)}**.`]],
                [`${2 * a} × ${b}`, rat(2 * c), [`${2 * a} is double ${a}, so the answer is double ${fmt(c)}.`, `${fmt(c)} × 2 = **${fmt(2 * c)}**.`]],
              ]
            : // Decimals times or divided by a whole number, as in KS2 (never by a decimal).
              [
                [`${tenth(a)} × ${b}`, rat(c, 10), [`${tenth(a)} is ${a} ÷ 10, so the answer is 10 times smaller than ${fmt(c)}.`, `${fmt(c)} ÷ 10 = **${tenth(c)}**.`]],
                [`${a} × ${tenth(b)}`, rat(c, 10), [`${tenth(b)} is ${b} ÷ 10, so the answer is 10 times smaller than ${fmt(c)}.`, `${fmt(c)} ÷ 10 = **${tenth(c)}**.`]],
                [`${hundredth(a)} × ${b}`, rat(c, 100), [`${hundredth(a)} is ${a} ÷ 100, so the answer is 100 times smaller than ${fmt(c)}.`, `${fmt(c)} ÷ 100 = **${hundredth(c)}**.`]],
                [
                  `${tenth(c)} ÷ ${b}`,
                  rat(a, 10),
                  [`${inverseRule} ${fmt(c)} ÷ ${b} = ${a}.`, `${tenth(c)} is ${fmt(c)} ÷ 10, so the answer is 10 times smaller: ${a} ÷ 10 = **${tenth(a)}**.`],
                ],
                [
                  `${hundredth(c)} ÷ ${a}`,
                  rat(b, 100),
                  [`${inverseRule} ${fmt(c)} ÷ ${a} = ${b}.`, `${hundredth(c)} is ${fmt(c)} ÷ 100, so the answer is 100 times smaller: ${b} ÷ 100 = **${hundredth(b)}**.`],
                ],
              ];
      const [target, answer, how] = rng.pick(options);
      return draft(
        [text(`**${a} × ${b} = ${fmt(c)}**\nUse this fact to work out **${target}**.`)],
        { kind: 'number', boxes: [d === 3 ? { decimal: true } : {}] },
        nums(answer),
        steps(`Use the fact ${a} × ${b} = ${fmt(c)} instead of working it out from the start.`, ...how),
      );
    });
  },
};
