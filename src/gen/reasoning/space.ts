// Volume by counting cubes, and area by counting squares on a grid.
import { rat } from '../../math/rational';
import { retry } from '../build';
import type { Rng } from '../rng';
import type { Block, ReasoningType } from '../types';
import { draft, fmt, NAMES, number, nums, steps, text } from './helpers';

/**
 * Heights of a shape made of stacks of cubes, back row first. Each stack is no taller than the one
 * behind it or to its left, so the top of every stack can be seen in the drawing.
 */
function staircase(rng: Rng, missing: number): number[][] {
  return retry(() => {
    const rows = rng.int(2, 3);
    const cols = rng.int(2, 4);
    const hs: number[][] = [];
    for (let r = 0; r < rows; r++) {
      hs.push([]);
      for (let c = 0; c < cols; c++) {
        const most = Math.min(r ? hs[r - 1][c] : 3, c ? hs[r][c - 1] : 3);
        hs[r].push(r === 0 && c === 0 ? rng.int(2, 3) : rng.int(0, most));
      }
    }
    const total = hs.flat().reduce((s, h) => s + h, 0);
    const cuboid = hs.every((row) => row.every((h) => h === hs[0][0]));
    // Every row and column keeps at least one cube, so the drawing shows the full length and width.
    const full = hs.every((row) => row[0] > 0) && hs[0].every((h) => h > 0);
    // At least `missing` cubes short of the smallest cuboid round it.
    const gap = rows * cols * hs[0][0] - total;
    return !cuboid && full && total >= 7 && total <= 20 && gap >= missing ? hs : undefined;
  });
}

/** The cubes in each row of stacks, as a pupil counts them: "Back row: 3 + 2 + 1 = 6. Front row: 2." */
function countByRow(heights: number[][]) {
  const names = heights.length === 2 ? ['Back row', 'Front row'] : ['Back row', 'Middle row', 'Front row'];
  const rows = heights.map((row) => row.filter((h) => h > 0));
  const totals = rows.map((row) => row.reduce((s, h) => s + h, 0));
  return {
    rows: rows.map((row, r) => (row.length > 1 ? `${names[r]}: ${row.join(' + ')} = ${totals[r]}.` : `${names[r]}: ${totals[r]}.`)).join(' '),
    sum: totals.join(' + '),
    count: totals.reduce((s, t) => s + t, 0),
  };
}

export const cubeVolume: ReasoningType = {
  id: 'r-cubes',
  label: 'Volume by counting cubes',
  topic: 'measurement',
  generate(rng, d) {
    if (d === 1) {
      const [l, w, h] = [rng.int(2, 6), rng.int(2, 4), rng.int(1, 4)];
      const heights = Array.from({ length: w }, () => Array.from({ length: l }, () => h));
      const size = `The cuboid is ${l} cubes long, ${w} cubes wide and ${h === 1 ? '1 cube' : `${h} cubes`} high.`;
      if (rng.chance(0.3)) {
        return draft(
          [text('This cuboid is made from centimetre cubes.\nHow many cubes were used to make it?'), { b: 'cubes', heights }],
          number({ suffix: 'cubes' }),
          nums(l * w * h),
          steps(
            size,
            `One layer has ${l} × ${w} = ${l * w} cubes.`,
            h === 1 ? `There is only 1 layer, so there are **${l * w}** cubes.` : `There are ${h} layers, and some cubes are hidden inside: ${l * w} × ${h} = **${l * w * h}** cubes.`,
          ),
        );
      }
      return draft(
        [text('This cuboid is made from centimetre cubes.\nWhat is its volume?'), { b: 'cubes', heights }],
        number({ suffix: 'cm³' }),
        nums(l * w * h),
        steps(size, 'Each cube is 1 cm³. Volume of a cuboid = length × width × height.', `${l} × ${w} × ${h} = **${l * w * h}** cm³.`),
      );
    }
    const heights = staircase(rng, d === 3 ? 3 : 1);
    const { rows, sum, count } = countByRow(heights);
    const shape: Block = { b: 'cubes', heights };
    if (d === 2) {
      return draft(
        [text('This shape is made from centimetre cubes stacked on a table. There are no gaps.\nWhat is its volume?'), shape],
        number({ suffix: 'cm³' }),
        nums(count),
        steps(
          'Count the cubes in each stack. Remember the hidden cubes underneath the ones you can see.',
          rows,
          `${sum} = ${count} cubes. Each cube is 1 cm³, so the volume is **${count}** cm³.`,
        ),
      );
    }
    const long = heights[0].length;
    const wide = heights.length;
    const high = heights[0][0];
    const name = rng.pick(NAMES);
    return draft(
      [
        text('This shape is made from cubes stacked on a table. There are no gaps.'),
        shape,
        text(`${name} adds more cubes to make a cuboid **${long} cubes long**, **${wide} cubes wide** and **${high} cubes high**.\nHow many more cubes does ${name} need?`),
      ],
      number({ suffix: 'cubes' }),
      nums(long * wide * high - count),
      steps(
        `The finished cuboid needs ${long} × ${wide} × ${high} = ${long * wide * high} cubes.`,
        `Count the cubes already there, stack by stack (some are hidden). ${rows}`,
        `That is ${sum} = ${count} cubes, so ${name} needs ${long * wide * high} − ${count} = **${long * wide * high - count}** more.`,
      ),
    );
  },
};

/** Twice the area of a polygon with corners on grid points (shoelace formula). */
const twiceArea = (pts: [number, number][]) =>
  Math.abs(pts.reduce((s, [x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    return s + x * ny - nx * y;
  }, 0));

/** Moves a shape to a random place on a cols × rows grid with at least one square around it. */
function place(rng: Rng, pts: [number, number][], cols: number, rows: number): [number, number][] | undefined {
  const w = Math.max(...pts.map(([x]) => x));
  const h = Math.max(...pts.map(([, y]) => y));
  if (w + 2 > cols || h + 2 > rows) return undefined;
  const dx = rng.int(1, cols - 1 - w);
  const dy = rng.int(1, rows - 1 - h);
  return pts.map(([x, y]) => [x + dx, y + dy]);
}

/** Flips a shape left to right, so slopes go both ways. */
const mirror = (pts: [number, number][]): [number, number][] => {
  const w = Math.max(...pts.map(([x]) => x));
  return pts.map(([x, y]) => [w - x, y]);
};

/** Shapes whose sloping sides cut squares exactly in half: triangles, parallelograms, trapeziums, a house. */
function halfSquareShape(rng: Rng): [number, number][] {
  const kind = rng.pick(['right triangle', 'parallelogram', 'trapezium', 'house', 'triangle']);
  if (kind === 'right triangle') {
    const k = rng.int(3, 6);
    return rng.pick([
      [[0, 0], [0, k], [k, k]],
      [[0, k], [k, k], [k, 0]],
      [[0, 0], [k, 0], [0, k]],
      [[0, 0], [k, 0], [k, k]],
    ] as [number, number][][]);
  }
  if (kind === 'parallelogram') {
    const b = rng.int(3, 6);
    const h = rng.int(2, 4);
    return [[0, h], [b, h], [b + h, 0], [h, 0]];
  }
  if (kind === 'trapezium') {
    const h = rng.int(2, 3);
    const top = rng.int(1, 4);
    return rng.chance(0.5) ? [[0, h], [top + 2 * h, h], [top + h, 0], [h, 0]] : [[0, h], [top + h, h], [top + h, 0], [h, 0]];
  }
  if (kind === 'house') {
    const half = rng.int(1, 3);
    const wall = rng.int(2, 4);
    return [[0, half], [half, 0], [2 * half, half], [2 * half, half + wall], [0, half + wall]];
  }
  const k = rng.int(2, 4);
  return [[0, k], [2 * k, k], [k, 0]];
}

/** Triangles and parallelograms with sides at other slopes: area from base × height. */
function formulaShape(rng: Rng): { pts: [number, number][]; base: number; height: number } {
  const b = rng.int(3, 8);
  const h = rng.int(3, 6);
  if (rng.chance(0.6)) return { pts: [[0, h], [b, h], [rng.int(0, b), 0]], base: b, height: h }; // the top corner anywhere above the base
  const slant = rng.pick([1, 2].filter((s) => s !== h));
  return { pts: [[0, h], [b, h], [b + slant, 0], [slant, 0]], base: b, height: h };
}

/** Whether a point is inside a polygon (a ray to the right crosses its edge an odd number of times). */
function inside(pts: [number, number][], px: number, py: number): boolean {
  let hit = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/**
 * The whole squares and half squares a shape covers, when its sloping sides cut squares corner to
 * corner. Each square is tested at the middle of its four quarters (the triangles its diagonals
 * make): all four inside is a whole square, two a half. Anything else: not that kind of shape.
 */
function wholeAndHalf(pts: [number, number][], cols: number, rows: number): { whole: number; half: number } | undefined {
  let [whole, half] = [0, 0];
  for (let x = 0; x < cols; x++) {
    for (let y = 0; y < rows; y++) {
      const hits = [[1 / 2, 1 / 6], [1 / 2, 5 / 6], [1 / 6, 1 / 2], [5 / 6, 1 / 2]].filter(([dx, dy]) => inside(pts, x + dx, y + dy)).length;
      if (hits === 4) whole++;
      else if (hits === 2) half++;
      else if (hits) return undefined;
    }
  }
  return whole * 2 + half === twiceArea(pts) ? { whole, half } : undefined;
}

export const areaBySquares: ReasoningType = {
  id: 'r-area-squares',
  label: 'Area by counting squares',
  topic: 'measurement',
  generate(rng, d) {
    const cols = rng.int(9, 10);
    const rows = rng.int(7, 8);
    if (d === 1) {
      // Two rectangles joined into an L, T or plus shape.
      const cells = retry(() => {
        const set = new Set<number>();
        const add = (x: number, y: number, w: number, h: number) => {
          for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) set.add((y + j) * cols + x + i);
        };
        const w1 = rng.int(2, 6);
        const h1 = rng.int(1, 3);
        const x1 = rng.int(1, cols - 1 - w1);
        const y1 = rng.int(1, rows - 1 - h1);
        add(x1, y1, w1, h1);
        const w2 = rng.int(1, 3);
        const h2 = rng.int(2, 4);
        const x2 = rng.int(x1 - w2 + 1, x1 + w1 - 1);
        const y2 = rng.pick([y1 - h2 + 1, y1 + h1 - 1, y1]);
        if (x2 < 1 || y2 < 1 || x2 + w2 > cols - 1 || y2 + h2 > rows - 1) return undefined;
        add(x2, y2, w2, h2);
        const xs = [...set].map((i) => i % cols);
        const ys = [...set].map((i) => Math.floor(i / cols));
        const box = (Math.max(...xs) - Math.min(...xs) + 1) * (Math.max(...ys) - Math.min(...ys) + 1);
        return set.size >= 8 && set.size <= 22 && box !== set.size ? [...set].sort((a, b) => a - b) : undefined;
      });
      // The shaded squares in each row of the grid that has any, top to bottom.
      const perRow = Array.from({ length: rows }, (_, y) => cells.filter((i) => Math.floor(i / cols) === y).length).filter((c) => c > 0);
      return draft(
        [text('The shaded shape is drawn on a grid of 1 cm squares.\nWhat is its area?'), { b: 'grid', cols, rows, shaded: cells }],
        number({ suffix: 'cm²' }),
        nums(cells.length),
        steps(
          'Each square is 1 cm², so the area is the number of shaded squares.',
          `Count them one row at a time, from the top: ${perRow.join(' + ')} = ${cells.length}.`,
          `The area is **${cells.length}** cm².`,
        ),
      );
    }
    const { shape, base, height, counted } = retry(() => {
      const raw = d === 2 ? { pts: halfSquareShape(rng), base: 0, height: 0 } : formulaShape(rng);
      const placed = place(rng, rng.chance(0.5) ? mirror(raw.pts) : raw.pts, cols, rows);
      if (!placed) return undefined;
      // Difficulty 2 is counted in whole and half squares; difficulty 3 needs base × height.
      const squares = d === 2 ? wholeAndHalf(placed, cols, rows) : undefined;
      return d === 2 && !squares ? undefined : { ...raw, shape: placed, counted: squares };
    });
    const grid: Block = { b: 'grid', cols, rows, shaded: [], shape };
    const what = shape.length === 3 ? 'triangle' : 'shape';
    const area = rat(twiceArea(shape), 2);
    const explain = counted
      ? steps(
          `Count the whole shaded squares: ${counted.whole}.`,
          `Count the half squares along the sloping ${counted.half === 1 ? 'side' : 'sides'}: ${counted.half}. Two halves make one whole square, so they are worth ${fmt(rat(counted.half, 2))} ${counted.half === 2 ? 'square' : 'squares'}.`,
          `${counted.whole} + ${fmt(rat(counted.half, 2))} = **${fmt(area)}** cm².`,
        )
      : shape.length === 3
        ? steps(
            `Count squares to measure the triangle: its base is ${base} cm and its height, straight up from the base to the top corner, is ${height} cm.`,
            'Area of a triangle = [[1/2]] × base × perpendicular height.',
            `${base} × ${height} = ${base * height}, and half of ${base * height} is **${fmt(area)}** cm².`,
          )
        : steps(
            `The shape is a parallelogram. Count squares to measure it: its base is ${base} cm and its height, straight up and not along the slope, is ${height} cm.`,
            'Area of a parallelogram = base × perpendicular height.',
            `${base} × ${height} = **${fmt(area)}** cm².`,
          );
    return draft(
      [text(`The shaded ${what} is drawn on a grid of 1 cm squares.\nWhat is its area?`), grid],
      number({ decimal: true, suffix: 'cm²' }),
      nums(area),
      explain,
    );
  },
};
