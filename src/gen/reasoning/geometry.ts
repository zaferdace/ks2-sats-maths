// Shapes and angles; position and direction.
import { retry } from '../build';
import type { Rng } from '../rng';
import type { Block, ReasoningDraft, ReasoningType } from '../types';
import { article } from '../wording';
import { choices, coordBox, draft, fmt, NAMES, number, nums, steps, text } from './helpers';

export const deg = (n: number) => `${n}°`;
export const NOT_TO_SCALE = 'The diagram is **not drawn to scale**.';

/** The angle rules a worked solution names. */
export const RULE = {
  line: 'Angles on a straight line add up to 180°.',
  point: 'Angles around a point add up to 360°.',
  triangle: 'Angles in a triangle add up to 180°.',
  quad: 'Angles in a quadrilateral add up to 360°.',
  opposite: 'Vertically opposite angles are equal.',
};

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const withA = (name: string) => `${article(name)} ${name}`;
/** "40° + 65° + 30°" */
const added = (angles: number[]) => angles.map(deg).join(' + ');
const total = (angles: number[]) => angles.reduce((s, v) => s + v, 0);
/** "40°, 65° and 30°", each in bold. */
const listed = (angles: number[]) => {
  const all = angles.map((a) => `**${a}°**`);
  return `${all.slice(0, -1).join(', ')} and ${all[all.length - 1]}`;
};
/** The known angles in their order, with `unknowns` angles marked a put in at random places round the figure. */
const mixed = (rng: Rng, known: number[], unknowns = 1): string[] => {
  const labels = known.map(deg);
  for (let i = 0; i < unknowns; i++) labels.splice(rng.int(0, labels.length), 0, 'a');
  return labels;
};

const degBox = () => number({ suffix: '°' });

export const anglesLinePoint: ReasoningType = {
  id: 'r-angles-line',
  label: 'Angles on a line and around a point',
  topic: 'geometry',
  generate(rng, d) {
    return retry(() => {
      if (d === 1) {
        const kind = rng.pick(['line', 'line', 'line', 'point', 'point', 'right'] as const);
        if (kind === 'right') {
          const x = rng.int(12, 78);
          return draft(
            [text(`A **right angle** is split into two smaller angles. One of them is **${x}°**.\nWhat is the size of the other angle?`)],
            degBox(),
            nums(90 - x),
            steps('A right angle is 90°, so the two smaller angles add up to 90°.', `90° − ${x}° = **${90 - x}°**`),
          );
        }
        if (kind === 'point') {
          const x = rng.int(40, 320);
          if (Math.abs(x - 180) < 12) return undefined; // not a straight line
          return draft(
            [text(`Two angles meet at a point. Calculate angle **a**. ${NOT_TO_SCALE}`), { b: 'angles', shape: 'point', labels: mixed(rng, [x]) }],
            degBox(),
            nums(360 - x),
            steps(RULE.point, `a = 360° − ${x}° = **${360 - x}°**`),
          );
        }
        const x = rng.int(25, 155);
        if (x === 90) return undefined;
        return draft(
          [text(`Two angles are on a straight line. Calculate angle **a**. ${NOT_TO_SCALE}`), { b: 'angles', shape: 'line', labels: mixed(rng, [x]) }],
          degBox(),
          nums(180 - x),
          steps(RULE.line, `a = 180° − ${x}° = **${180 - x}°**`),
        );
      }
      if (d === 2) {
        const kind = rng.pick(['line', 'line', 'point', 'point', 'point4'] as const);
        if (kind === 'line') {
          const known = [rng.int(20, 80), rng.int(20, 80)];
          if (total(known) > 150) return undefined;
          return draft(
            [text(`Three angles are on a straight line. Calculate angle **a**. ${NOT_TO_SCALE}`), { b: 'angles', shape: 'line', labels: mixed(rng, known) }],
            degBox(),
            nums(180 - total(known)),
            steps(RULE.line, `${added(known)} = ${total(known)}°`, `a = 180° − ${total(known)}° = **${180 - total(known)}°**`),
          );
        }
        const known = kind === 'point' ? [rng.int(60, 150), rng.int(50, 140)] : [rng.int(40, 120), rng.int(40, 120), rng.int(40, 120)];
        const a = 360 - total(known);
        if (a < 40 || a > 170) return undefined;
        return draft(
          [
            text(`${kind === 'point' ? 'Three' : 'Four'} angles meet at a point. Calculate angle **a**. ${NOT_TO_SCALE}`),
            { b: 'angles', shape: 'point', labels: mixed(rng, known) },
          ],
          degBox(),
          nums(a),
          steps(RULE.point, `${added(known)} = ${total(known)}°`, `a = 360° − ${total(known)}° = **${a}°**`),
        );
      }
      // Equal angles marked a, with one or two known angles.
      const kind = rng.pick(['point2', 'point2', 'line2', 'point3'] as const);
      if (kind === 'line2') {
        const x = rng.int(15, 65) * 2;
        const rest = 180 - x;
        return draft(
          [
            text(`Three angles are on a straight line. The two angles marked **a** are equal. Calculate angle **a**. ${NOT_TO_SCALE}`),
            { b: 'angles', shape: 'line', labels: mixed(rng, [x], 2) },
          ],
          degBox(),
          nums(rest / 2),
          steps(RULE.line, `The two angles marked a share 180° − ${x}° = ${rest}°.`, `a = ${rest}° ÷ 2 = **${rest / 2}°**`),
        );
      }
      if (kind === 'point3') {
        const a = rng.int(50, 100);
        const x = 360 - 3 * a;
        return draft(
          [
            text(`Four angles meet at a point. The three angles marked **a** are equal. Calculate angle **a**. ${NOT_TO_SCALE}`),
            { b: 'angles', shape: 'point', labels: mixed(rng, [x], 3) },
          ],
          degBox(),
          nums(a),
          steps(RULE.point, `The three angles marked a share 360° − ${x}° = ${3 * a}°.`, `a = ${3 * a}° ÷ 3 = **${a}°**`),
        );
      }
      const known = [rng.int(60, 140), rng.int(40, 120)];
      const rest = 360 - total(known);
      if (rest < 60 || rest % 2) return undefined;
      return draft(
        [
          text(`Four angles meet at a point. The two angles marked **a** are equal. Calculate angle **a**. ${NOT_TO_SCALE}`),
          { b: 'angles', shape: 'point', labels: mixed(rng, known, 2) },
        ],
        degBox(),
        nums(rest / 2),
        steps(RULE.point, `The two angles marked a share 360° − ${known[0]}° − ${known[1]}° = ${rest}°.`, `a = ${rest}° ÷ 2 = **${rest / 2}°**`),
      );
    });
  },
};

export const anglesTriangle: ReasoningType = {
  id: 'r-angles-triangle',
  label: 'Angles in triangles',
  topic: 'geometry',
  generate(rng, d) {
    return retry(() => {
      if (d === 1) {
        const known = [rng.int(30, 100), rng.int(25, 100)];
        const a = 180 - total(known);
        if (a < 20) return undefined;
        const working = [RULE.triangle, `${added(known)} = ${total(known)}°`];
        if (rng.chance(0.25)) {
          return draft(
            [text(`Two of the angles in a triangle are ${listed(known)}.\nWhat is the size of the third angle?`)],
            degBox(),
            nums(a),
            steps(...working, `180° − ${total(known)}° = **${a}°**`),
          );
        }
        return draft(
          [text(`Calculate angle **a** in this triangle. ${NOT_TO_SCALE}`), { b: 'angles', shape: 'triangle', labels: mixed(rng, known) }],
          degBox(),
          nums(a),
          steps(...working, `a = 180° − ${total(known)}° = **${a}°**`),
        );
      }
      if (d === 2) {
        const kind = rng.pick(['right', 'right', 'rightWords', 'base', 'base', 'top', 'top'] as const);
        if (kind === 'right' || kind === 'rightWords') {
          const x = rng.int(15, 75);
          const working = ['The right angle is 90°, so the other two angles add up to 180° − 90° = 90°.', `90° − ${x}° = **${90 - x}°**`];
          if (kind === 'rightWords') {
            return draft(
              [text(`One angle in a **right-angled** triangle is **${x}°**.\nWhat is the size of the third angle?`)],
              degBox(),
              nums(90 - x),
              steps(RULE.triangle, ...working),
            );
          }
          return draft(
            [
              text(`This is a right-angled triangle. Calculate angle **a**. ${NOT_TO_SCALE}`),
              { b: 'angles', shape: 'triangle', labels: ['90°', ...mixed(rng, [x])] },
            ],
            degBox(),
            nums(90 - x),
            steps(RULE.triangle, working[0], `a = ${working[1]}`),
          );
        }
        if (kind === 'base') {
          const top = rng.int(10, 70) * 2; // even, so the base angles are whole
          const rest = 180 - top;
          return draft(
            [
              text(`This triangle is **isosceles**. The two base angles are equal. Calculate angle **a**. ${NOT_TO_SCALE}`),
              { b: 'angles', shape: 'triangle', labels: ['a', 'a', deg(top)] },
            ],
            degBox(),
            nums(rest / 2),
            steps(RULE.triangle, `The two equal angles share 180° − ${top}° = ${rest}°.`, `a = ${rest}° ÷ 2 = **${rest / 2}°**`),
          );
        }
        // One of the two equal angles is given; the other is left blank on the diagram.
        const base = rng.int(20, 85);
        return draft(
          [
            text(`This triangle is **isosceles**. The two angles on its bottom side are equal, and one of them is **${base}°**.\nCalculate angle **a**. ${NOT_TO_SCALE}`),
            { b: 'angles', shape: 'triangle', labels: rng.chance(0.5) ? [deg(base), '', 'a'] : ['', deg(base), 'a'] },
          ],
          degBox(),
          nums(180 - 2 * base),
          steps(`The two equal angles are both ${base}°: ${base}° + ${base}° = ${2 * base}°.`, RULE.triangle, `a = 180° − ${2 * base}° = **${180 - 2 * base}°**`),
        );
      }
      const kind = rng.pick(['odd', 'equal', 'outside', 'outside', 'twice'] as const);
      if (kind === 'odd') {
        // No diagram: the other two angles are the equal ones.
        const apex = rng.int(10, 80) * 2;
        const rest = 180 - apex;
        return draft(
          [text(`In an **isosceles** triangle, one angle is **${apex}°**. The other two angles are equal.\nWhat is the size of each of the other two angles?`)],
          degBox(),
          nums(rest / 2),
          steps(RULE.triangle, `The two equal angles share 180° − ${apex}° = ${rest}°.`, `${rest}° ÷ 2 = **${rest / 2}°** each`),
        );
      }
      if (kind === 'equal') {
        const base = rng.int(20, 88);
        return draft(
          [text(`In an **isosceles** triangle, the two equal angles are each **${base}°**.\nWhat is the size of the third angle?`)],
          degBox(),
          nums(180 - 2 * base),
          steps(`The two equal angles add up to ${base}° + ${base}° = ${2 * base}°.`, RULE.triangle, `180° − ${2 * base}° = **${180 - 2 * base}°**`),
        );
      }
      if (kind === 'twice') {
        const small = rng.int(20, 50);
        const given = 180 - 3 * small;
        return draft(
          [text(`One angle in a triangle is **${given}°**. Of the other two angles, one is **twice** the size of the other.\nWhat is the size of the **smaller** of these two angles?`)],
          degBox(),
          nums(small),
          steps(
            `${RULE.triangle} The other two angles share 180° − ${given}° = ${3 * small}°.`,
            'One is twice the other, so together they make 3 equal parts.',
            `${3 * small}° ÷ 3 = **${small}°** (and the larger one is ${2 * small}°).`,
          ),
        );
      }
      // An angle of the triangle is found first from the straight line it sits on.
      const outside = rng.int(95, 160);
      const b = 180 - outside;
      const x = rng.int(25, 110);
      const a = 180 - b - x;
      if (a < 20 || x === b) return undefined;
      return draft(
        [
          text(`Angle **b** and an angle of **${outside}°** are on a straight line. Angle **b** is also one of the angles in the triangle.\nCalculate angle **a**. The diagrams are **not drawn to scale**.`),
          { b: 'angles', shape: 'line', labels: rng.chance(0.5) ? [deg(outside), 'b'] : ['b', deg(outside)] },
          { b: 'angles', shape: 'triangle', labels: rng.pick([[deg(x), 'b', 'a'], ['b', deg(x), 'a'], ['b', 'a', deg(x)], ['a', 'b', deg(x)]]) },
        ],
        degBox(),
        nums(a),
        steps(`${RULE.line} b = 180° − ${outside}° = ${b}°.`, `${RULE.triangle} ${x}° + ${b}° = ${x + b}°.`, `a = 180° − ${x + b}° = **${a}°**`),
      );
    });
  },
};

/** Polygons by number of sides, with a way to remember the name. */
const POLYGONS: { name: string; n: number; hint: string }[] = [
  { name: 'quadrilateral', n: 4, hint: '"Quad" means four: a quad bike has 4 wheels.' },
  { name: 'pentagon', n: 5, hint: '"Pent" means five: a pentathlon has 5 events.' },
  { name: 'hexagon', n: 6, hint: 'Hexagon and six both have an x in them.' },
  { name: 'heptagon', n: 7, hint: '"Hept" means seven: a heptathlon has 7 events.' },
  { name: 'octagon', n: 8, hint: '"Oct" means eight: an octopus has 8 arms.' },
  { name: 'nonagon', n: 9, hint: '"Non" sounds like nine.' },
  { name: 'decagon', n: 10, hint: '"Dec" means ten: a decade is 10 years.' },
];

const REGULAR: [string, number][] = [
  ['equilateral triangle', 3],
  ['square', 4],
  ['regular pentagon', 5],
  ['regular hexagon', 6],
  ['regular octagon', 8],
  ['regular decagon', 10],
];

export const anglesPolygon: ReasoningType = {
  id: 'r-angles-polygon',
  label: 'Angles in quadrilaterals and polygons',
  topic: 'geometry',
  generate(rng, d) {
    return retry(() => {
      if (d === 1) {
        const known = [rng.int(60, 130), rng.int(60, 130), rng.int(50, 130)];
        const x = 360 - total(known);
        if (x < 40 || x > 160) return undefined;
        return draft(
          [text(`Calculate angle **a** in this quadrilateral. ${NOT_TO_SCALE}`), { b: 'angles', shape: 'quad', labels: mixed(rng, known) }],
          degBox(),
          nums(x),
          steps(RULE.quad, `${added(known)} = ${total(known)}°`, `a = 360° − ${total(known)}° = **${x}°**`),
        );
      }
      if (d === 2) {
        const kind = rng.pick(['regular', 'sum', 'last', 'last', 'last', 'rightAngles'] as const);
        if (kind === 'regular') {
          const [name, n] = rng.pick(REGULAR);
          const sum = (n - 2) * 180;
          const equal = `${cap(withA(name))} has ${n} equal angles.`;
          return draft(
            [text(`What is the size of **each** angle inside ${article(name)} **${name}**?`)],
            degBox(),
            nums(sum / n),
            n === 3
              ? steps(RULE.triangle, equal, '180° ÷ 3 = **60°**')
              : n === 4
                ? steps(RULE.quad, equal, '360° ÷ 4 = **90°**')
                : steps(
                    `${cap(withA(name))} can be cut into ${n - 2} triangles, so its angles add up to ${n - 2} × 180° = ${fmt(sum)}°.`,
                    equal,
                    `${fmt(sum)}° ÷ ${n} = **${sum / n}°**`,
                  ),
          );
        }
        if (kind === 'sum') {
          // The angle sum, from the triangles the shape can be cut into.
          const { name, n } = rng.pick([...POLYGONS.filter((p) => p.n > 4), { name: 'dodecagon', n: 12 }]);
          const sum = (n - 2) * 180;
          return draft(
            [text(`${cap(withA(`**${name}**`))} has **${n}** sides. Straight lines from one corner cut it into **${n - 2}** triangles.\nWhat do the angles inside the ${name} add up to?`)],
            degBox(),
            nums(sum),
            steps(RULE.triangle, `The ${n - 2} triangles fill the ${name} exactly, so its angles add up to ${n - 2} × 180° = **${fmt(sum)}°**.`),
          );
        }
        if (kind === 'rightAngles') {
          const x = rng.int(35, 145);
          if (x === 90) return undefined;
          return draft(
            [text(`A quadrilateral has **two right angles**. Another of its angles is **${x}°**.\nWhat is the size of the fourth angle?`)],
            degBox(),
            nums(180 - x),
            steps(RULE.quad, 'The two right angles are 90° + 90° = 180°, so the other two angles add up to 360° − 180° = 180°.', `180° − ${x}° = **${180 - x}°**`),
          );
        }
        // The last angle of a pentagon or hexagon, in words (the app draws regular polygons only).
        const hexagon = rng.chance(0.3);
        const [name, sum, count, last] = hexagon ? (['hexagon', 720, 'Five', 'sixth'] as const) : (['pentagon', 540, 'Four', 'fifth'] as const);
        const known = Array.from({ length: hexagon ? 5 : 4 }, () => rng.int(hexagon ? 18 : 14, 30) * 5);
        const x = sum - total(known);
        if (x < 60 || x > 160) return undefined;
        return draft(
          [text(`The angles inside a ${name} add up to **${sum}°**.\n${count} of the angles are ${listed(known)}. What is the size of the ${last} angle?`)],
          degBox(),
          nums(x),
          steps(`Add the ${count.toLowerCase()} angles: ${added(known)} = ${total(known)}°.`, `All the angles add up to ${sum}°, so the ${last} angle is ${sum}° − ${total(known)}° = **${x}°**.`),
        );
      }
      const kind = rng.pick(['parallelogram', 'parallelogram', 'equalQuad', 'equalPentagon', 'sides', 'turns'] as const);
      if (kind === 'parallelogram') {
        const shape = rng.pick(['parallelogram', 'parallelogram', 'rhombus']);
        const given = rng.chance(0.6) ? rng.int(25, 85) : rng.int(95, 155);
        const other = 180 - given;
        const ask = given < 90 ? 'largest' : 'smallest';
        return draft(
          [text(`One angle in a **${shape}** is **${given}°**.\nWhat is the size of the **${ask}** angle in the ${shape}?`)],
          degBox(),
          nums(other),
          steps(
            `In a ${shape}, angles next to each other add up to 180°, and opposite angles are equal.`,
            `180° − ${given}° = ${other}°, so the four angles are ${given}°, ${other}°, ${given}° and ${other}°.`,
            `The ${ask} angle is **${other}°**.`,
          ),
        );
      }
      if (kind === 'equalQuad') {
        const known = [rng.int(50, 130), rng.int(50, 130)];
        const rest = 360 - total(known);
        if (rest % 2 || rest < 80 || rest > 280) return undefined;
        return draft(
          [
            text(`The two angles marked **a** in this quadrilateral are equal. Calculate angle **a**. ${NOT_TO_SCALE}`),
            { b: 'angles', shape: 'quad', labels: mixed(rng, known, 2) },
          ],
          degBox(),
          nums(rest / 2),
          steps(RULE.quad, `The two angles marked a share 360° − ${known[0]}° − ${known[1]}° = ${rest}°.`, `a = ${rest}° ÷ 2 = **${rest / 2}°**`),
        );
      }
      if (kind === 'equalPentagon') {
        const known = [rng.int(14, 30) * 5, rng.int(14, 30) * 5, rng.int(14, 30) * 5];
        const rest = 540 - total(known);
        if (rest % 2 || rest < 140 || rest > 320) return undefined;
        return draft(
          [text(`The angles inside a pentagon add up to **540°**.\nThree of the angles are ${listed(known)}. The other two angles are equal.\nWhat is the size of each of the other two angles?`)],
          degBox(),
          nums(rest / 2),
          steps(`Add the three angles: ${added(known)} = ${total(known)}°.`, `The two equal angles share 540° − ${total(known)}° = ${rest}°.`, `${rest}° ÷ 2 = **${rest / 2}°** each`),
        );
      }
      if (kind === 'sides') {
        const n = rng.pick([5, 6, 8, 9, 10, 12, 15, 18, 20]);
        const sum = (n - 2) * 180;
        return draft(
          [text(`Every angle inside a regular polygon is **${sum / n}°**. Altogether, its angles add up to **${fmt(sum)}°**.\nHow many sides does the polygon have?`)],
          number(),
          nums(n),
          steps(
            'In a regular polygon every angle is the same size.',
            `${fmt(sum)}° ÷ ${sum / n}° = ${n}, so the polygon has ${n} angles.`,
            `A polygon has as many sides as angles: **${n}** sides.`,
          ),
        );
      }
      // Turning at each corner: the turns of a trip round any polygon make one full turn.
      const n = rng.pick([3, 4, 5, 6, 8, 9, 10, 12, 15, 18, 20, 24]);
      const who = rng.pick(['A robot', 'A toy car', 'A drone', ...rng.shuffle(NAMES).slice(0, 3)]);
      const thing = who.startsWith('A ');
      const again = thing ? `the ${who.slice(2)}` : who;
      const trip = thing ? 'travels along every side of a regular polygon' : 'walks along every side of a regular polygon painted on the playground';
      return draft(
        [text(`${who} ${trip} and gets back to the start. At each corner ${again} turns through **${360 / n}°**. Altogether ${again} turns through **360°**.\nHow many sides does the polygon have?`)],
        number(),
        nums(n),
        steps(
          'There is one turn at each corner, and the turns add up to 360°.',
          `360° ÷ ${360 / n}° = ${n} turns, so the polygon has ${n} corners.`,
          `A polygon has as many sides as corners: **${n}** sides.`,
        ),
      );
    });
  },
};

// ---- Properties of shapes ----

interface Solid {
  name: string;
  kind: 'prism' | 'pyramid';
  /** Sides of the end face (prism) or of the base (pyramid). */
  k: number;
  end: string;
}

const SOLIDS: Solid[] = [
  { name: 'cube', kind: 'prism', k: 4, end: 'square' },
  { name: 'cuboid', kind: 'prism', k: 4, end: 'rectangle' },
  { name: 'triangular prism', kind: 'prism', k: 3, end: 'triangle' },
  { name: 'pentagonal prism', kind: 'prism', k: 5, end: 'pentagon' },
  { name: 'hexagonal prism', kind: 'prism', k: 6, end: 'hexagon' },
  { name: 'triangular-based pyramid', kind: 'pyramid', k: 3, end: 'triangle' },
  { name: 'square-based pyramid', kind: 'pyramid', k: 4, end: 'square' },
  { name: 'pentagonal-based pyramid', kind: 'pyramid', k: 5, end: 'pentagon' },
  { name: 'hexagonal-based pyramid', kind: 'pyramid', k: 6, end: 'hexagon' },
];

type Feature = 'faces' | 'edges' | 'vertices';
const FEATURES: Feature[] = ['faces', 'edges', 'vertices'];

const FEATURE_MEANS: Record<Feature, string> = {
  faces: 'A face is a flat surface of a 3-D shape.',
  edges: 'An edge is a line where two faces meet.',
  vertices: 'A vertex is a corner of a 3-D shape. The plural is vertices.',
};

const countOf = (s: Solid, what: Feature): number =>
  s.kind === 'prism' ? { faces: s.k + 2, edges: 3 * s.k, vertices: 2 * s.k }[what] : { faces: s.k + 1, edges: 2 * s.k, vertices: s.k + 1 }[what];

/** How to count a solid's faces, edges or vertices: "A cube has a top, a bottom and 4 faces round the sides: 2 + 4 = 6 faces." */
function counted(s: Solid, what: Feature, subject: string, bold = false): string {
  const k = s.k;
  const n = bold ? `**${countOf(s, what)}**` : String(countOf(s, what));
  if (s.kind === 'pyramid') {
    return {
      faces: `${subject} has 1 ${s.end} base and ${k} triangle faces that meet at a point: 1 + ${k} = ${n} faces.`,
      edges: `${subject} has ${k} edges round the base and ${k} edges going up to the point: ${k} + ${k} = ${n} edges.`,
      vertices: `${subject} has ${k} corners round the base and 1 at the point: ${k} + 1 = ${n} vertices.`,
    }[what];
  }
  if (k === 4) {
    return {
      faces: `${subject} has a top, a bottom and 4 faces round the sides: 2 + 4 = ${n} faces.`,
      edges: `${subject} has 4 edges round the top, 4 round the bottom and 4 joining them: 4 + 4 + 4 = ${n} edges.`,
      vertices: `${subject} has 4 corners on the top and 4 on the bottom: 4 + 4 = ${n} vertices.`,
    }[what];
  }
  return {
    faces: `${subject} has 2 ${s.end} ends and ${k} rectangle faces joining them: 2 + ${k} = ${n} faces.`,
    edges: `${subject} has ${k} edges round each ${s.end} end and ${k} edges joining the ends: ${k} + ${k} + ${k} = ${n} edges.`,
    vertices: `${subject} has ${k} corners on each ${s.end} end: ${k} + ${k} = ${n} vertices.`,
  }[what];
}

const QUADS: { name: string; parallelPairs: number; equalSides: boolean; rightAngles: boolean }[] = [
  { name: 'square', parallelPairs: 2, equalSides: true, rightAngles: true },
  { name: 'rectangle', parallelPairs: 2, equalSides: false, rightAngles: true },
  { name: 'rhombus', parallelPairs: 2, equalSides: true, rightAngles: false },
  { name: 'parallelogram', parallelPairs: 2, equalSides: false, rightAngles: false },
  { name: 'trapezium', parallelPairs: 1, equalSides: false, rightAngles: false },
  { name: 'kite', parallelPairs: 0, equalSides: false, rightAngles: false },
];

/** A description that fits exactly one of the six quadrilaterals. */
const ONE_QUAD: { ask: string; name: string; why: string; trap: string }[] = [
  {
    ask: 'Which shape has **exactly one** pair of parallel sides?',
    name: 'trapezium',
    why: 'A **trapezium** has exactly one pair of parallel sides.',
    trap: 'A square, a rectangle, a rhombus and a parallelogram have two pairs of parallel sides. A kite has none.',
  },
  {
    ask: 'Which shape has **no** parallel sides?',
    name: 'kite',
    why: 'A **kite** has two pairs of equal sides that are next to each other, and no parallel sides.',
    trap: 'A trapezium has one pair of parallel sides. A square, a rectangle, a rhombus and a parallelogram have two pairs.',
  },
  {
    ask: 'Which shape has **four equal sides** and **four right angles**?',
    name: 'square',
    why: 'A **square** has four equal sides and four right angles.',
    trap: 'A rhombus has four equal sides but no right angles. A rectangle has four right angles but its sides are not all equal.',
  },
  {
    ask: 'Which shape has **four right angles**, but sides that are **not** all the same length?',
    name: 'rectangle',
    why: 'A **rectangle** has four right angles, with two longer sides and two shorter sides.',
    trap: 'A square has four right angles too, but all its sides are the same length.',
  },
  {
    ask: 'Which shape has **four equal sides**, but **no** right angles?',
    name: 'rhombus',
    why: 'A **rhombus** has four equal sides and no right angles: it looks like a square pushed over.',
    trap: 'A square has four equal sides too, but all its angles are right angles.',
  },
];

const TRIANGLES: { ask: string; name: string; why: string }[] = [
  { ask: 'three equal sides', name: 'equilateral triangle', why: 'An **equilateral** triangle has three equal sides (and three equal angles).' },
  { ask: 'exactly two equal sides', name: 'isosceles triangle', why: 'An **isosceles** triangle has exactly two equal sides (and two equal angles).' },
  { ask: 'no equal sides', name: 'scalene triangle', why: 'A **scalene** triangle has no equal sides (and no equal angles).' },
];

/** Lines of symmetry: how many, and how to see it. The last line of `why` gives the number. */
const SYMMETRY: { name: string; lines: number; why: string[] }[] = [
  { name: 'square', lines: 4, why: ['A square folds exactly in half along the 2 lines through the middles of opposite sides, and along its 2 diagonals.', '2 + 2 = **4** lines of symmetry.'] },
  { name: 'rectangle', lines: 2, why: ['A rectangle folds exactly in half along the 2 lines through the middles of opposite sides.', 'Folding along a diagonal does not work (the corners do not meet), so it has **2** lines of symmetry.'] },
  { name: 'rhombus', lines: 2, why: ['A rhombus folds exactly in half along each of its 2 diagonals.', 'Folding through the middles of its sides does not work, so it has **2** lines of symmetry.'] },
  { name: 'kite', lines: 1, why: ['A kite folds exactly in half only along the diagonal that runs between its two pairs of equal sides.', 'It has **1** line of symmetry.'] },
  { name: 'parallelogram', lines: 0, why: ['However you fold a parallelogram, the two halves never match exactly.', 'It has **0** lines of symmetry. (It looks the same after half a turn, but a turn is not a fold.)'] },
  { name: 'equilateral triangle', lines: 3, why: ['An equilateral triangle folds exactly in half along a line from each corner to the middle of the opposite side.', 'It has 3 corners, so it has **3** lines of symmetry.'] },
  { name: 'isosceles triangle', lines: 1, why: ['An isosceles triangle folds exactly in half only along the line between its two equal sides.', 'It has **1** line of symmetry.'] },
  ...[5, 6, 8].map((n) => {
    const name = `regular ${POLYGONS.find((p) => p.n === n)!.name}`;
    return { name, lines: n, why: ['A regular shape has as many lines of symmetry as it has sides.', `${cap(withA(name))} has ${n} sides, so it has **${n}** lines of symmetry.`] };
  }),
];

/** Tick two of the quadrilaterals. */
const TWO_QUADS: { ask: string; ok: (q: (typeof QUADS)[number]) => boolean; trap: string }[] = [
  {
    ask: 'always have **four equal sides**',
    ok: (q) => q.equalSides,
    trap: 'A rectangle and a parallelogram have two longer and two shorter sides. A kite has two pairs of equal sides. A trapezium needs no equal sides.',
  },
  {
    ask: 'always have **four right angles**',
    ok: (q) => q.rightAngles,
    trap: 'A rhombus, a parallelogram, a trapezium and a kite do not need any right angles.',
  },
  {
    ask: 'have **two pairs** of parallel sides',
    ok: (q) => q.parallelPairs === 2,
    trap: 'A trapezium has only one pair of parallel sides and a kite has none.',
  },
];

function shapesTickOne(rng: Rng): ReasoningDraft {
  const kind = rng.pick(['quad', 'quad', 'quad', 'sides', 'triangle'] as const);
  if (kind === 'quad') {
    const fact = rng.pick(ONE_QUAD);
    const others = rng.shuffle(QUADS.filter((q) => q.name !== fact.name)).slice(0, 3);
    const { input, answer } = choices(rng, [fact.name], others.map((q) => q.name));
    return draft([text(`${fact.ask} Tick one.`)], input, answer, steps(fact.why, fact.trap));
  }
  if (kind === 'sides') {
    const [target, ...others] = rng.shuffle(POLYGONS).slice(0, 4);
    const { input, answer } = choices(rng, [target.name], others.map((p) => p.name));
    return draft(
      [text(`Which shape has **${target.n}** sides? Tick one.`)],
      input,
      answer,
      steps(`${cap(withA(`**${target.name}**`))} has ${target.n} sides.`, target.hint, `The others: ${others.map((p) => `${withA(p.name)} has ${p.n} sides`).join(', ')}.`),
    );
  }
  const target = rng.pick(TRIANGLES);
  const { input, answer } = choices(rng, [target.name], TRIANGLES.filter((t) => t !== target).map((t) => t.name));
  return draft(
    [text(`Which triangle has **${target.ask}**? Tick one.`)],
    input,
    answer,
    steps(target.why, TRIANGLES.filter((t) => t !== target).map((t) => t.why.replace(/\*\*/g, '')).join(' ')),
  );
}

function shapesTickTwo(rng: Rng): ReasoningDraft {
  const kind = rng.pick(['quads', 'quads', 'quads', 'symmetry', 'solids', 'solids'] as const);
  if (kind === 'quads') {
    const fact = rng.pick(TWO_QUADS);
    const right = rng.shuffle(QUADS.filter(fact.ok)).slice(0, 2).map((q) => q.name);
    const wrong = rng.shuffle(QUADS.filter((q) => !fact.ok(q))).slice(0, 3).map((q) => q.name);
    const { input, answer } = choices(rng, right, wrong);
    return draft(
      [text(`Tick the **two** shapes that ${fact.ask}.`)],
      input,
      answer,
      steps(`${cap(withA(`**${right[0]}**`))} and ${withA(`**${right[1]}**`)} ${fact.ask.replace(/\*\*/g, '')}.`, fact.trap),
    );
  }
  if (kind === 'symmetry') {
    const wrong = rng.shuffle(SYMMETRY.filter((s) => s.lines !== 2 && !s.name.startsWith('regular'))).slice(0, 3);
    const { input, answer } = choices(rng, ['rectangle', 'rhombus'], wrong.map((s) => s.name));
    return draft(
      [text('Tick the **two** shapes that have exactly **two** lines of symmetry.')],
      input,
      answer,
      steps(
        'A **rectangle** folds exactly in half along the 2 lines through the middles of opposite sides.',
        'A **rhombus** folds exactly in half along its 2 diagonals.',
        `The others: ${wrong.map((s) => `${withA(s.name)} has ${s.lines}`).join(', ')}.`,
      ),
    );
  }
  // Two solids with the same number of faces, edges or vertices.
  const what = rng.pick(FEATURES);
  const value = countOf(rng.pick(SOLIDS), what);
  const same = SOLIDS.filter((s) => countOf(s, what) === value);
  if (same.length < 2) return shapesTickTwo(rng);
  const right = rng.shuffle(same).slice(0, 2);
  const wrong = rng.shuffle(SOLIDS.filter((s) => countOf(s, what) !== value)).slice(0, 3);
  const { input, answer } = choices(rng, right.map((s) => s.name), wrong.map((s) => s.name));
  return draft(
    [text(`Tick the **two** 3-D shapes that have exactly **${value} ${what}**.`)],
    input,
    answer,
    steps(
      FEATURE_MEANS[what],
      ...right.map((s) => counted(s, what, cap(withA(`**${s.name}**`)))),
      `The others: ${wrong.map((s) => `${withA(s.name)} has ${countOf(s, what)}`).join(', ')}.`,
    ),
  );
}

export const shapeProperties: ReasoningType = {
  id: 'r-shapes',
  label: 'Properties of shapes',
  topic: 'geometry',
  generate(rng, d) {
    if (d === 1) return shapesTickOne(rng);
    if (d === 3) return shapesTickTwo(rng);
    const kind = rng.pick(['circle', 'circle', 'count', 'count', 'symmetry', 'which'] as const);
    if (kind === 'circle') {
      const r = rng.int(3, 60);
      const askDiameter = rng.chance(0.5);
      return draft(
        [text(askDiameter ? `The **radius** of a circle is **${r} cm**.\nWhat is its **diameter**?` : `The **diameter** of a circle is **${2 * r} cm**.\nWhat is its **radius**?`)],
        number({ suffix: 'cm' }),
        nums(askDiameter ? 2 * r : r),
        askDiameter
          ? steps('The radius goes from the centre to the edge. The diameter goes all the way across through the centre, so it is twice the radius.', `2 × ${r} cm = **${2 * r} cm**`)
          : steps('The diameter goes all the way across through the centre. The radius goes from the centre to the edge, so it is half the diameter.', `${2 * r} cm ÷ 2 = **${r} cm**`),
      );
    }
    if (kind === 'count') {
      const solid = rng.pick(SOLIDS);
      const what = rng.pick(FEATURES);
      return draft(
        [text(`How many **${what}** does ${article(solid.name)} **${solid.name}** have?`)],
        number(),
        nums(countOf(solid, what)),
        steps(FEATURE_MEANS[what], counted(solid, what, cap(withA(solid.name)), true)),
      );
    }
    if (kind === 'symmetry') {
      const shape = rng.pick(SYMMETRY);
      return draft([text(`How many lines of symmetry does ${article(shape.name)} **${shape.name}** have?`)], number(), nums(shape.lines), steps(...shape.why));
    }
    // Name the solid from its faces and vertices.
    const [target, ...rest] = rng.shuffle(SOLIDS);
    const same = (s: Solid) => countOf(s, 'faces') === countOf(target, 'faces') && countOf(s, 'vertices') === countOf(target, 'vertices');
    const wrong = rest.filter((s) => !same(s)).slice(0, 3);
    const { input, answer } = choices(rng, [target.name], wrong.map((s) => s.name));
    return draft(
      [text(`Which 3-D shape has **${countOf(target, 'faces')} faces** and **${countOf(target, 'vertices')} vertices**? Tick one.`)],
      input,
      answer,
      steps(counted(target, 'faces', cap(withA(`**${target.name}**`))), counted(target, 'vertices', 'It'), 'Check both numbers: some shapes share one of them.'),
    );
  },
};

// ---- Position and direction ----

interface Point {
  x: number;
  y: number;
}

const grid = (min: number, max: number, points: ({ label: string } & Point)[], join: boolean): Block => ({
  b: 'coords',
  min,
  max,
  points,
  join,
});

const at = (p: Point) => `(${fmt(p.x)}, ${fmt(p.y)})`;
const boldAt = (p: Point) => `(**${fmt(p.x)}**, **${fmt(p.y)}**)`;
const bounds = (d: number): [number, number] => (d === 1 ? [0, 10] : [-6, 6]);
const inside = (p: Point, min: number, max: number) => p.x >= min && p.x <= max && p.y >= min && p.y <= max;

/** "3 squares right", "1 unit down" */
const moved = (n: number, positive: string, negative: string, unit = 'square') => `${Math.abs(n)} ${unit}${Math.abs(n) === 1 ? '' : 's'} ${n > 0 ? positive : negative}`;
/** "3 squares right and 2 squares up"; a move of 0 is left out. */
const translation = (dx: number, dy: number, unit = 'square') =>
  [dx ? moved(dx, 'right', 'left', unit) : '', dy ? moved(dy, 'up', 'down', unit) : ''].filter(Boolean).join(' and ');
/** "2 + 3 = 5", "−1 − 4 = −5" */
const shifted = (from: number, by: number) => `${fmt(from)} ${by > 0 ? '+' : '−'} ${Math.abs(by)} = ${fmt(from + by)}`;
/** Halfway between two values by counting: "From −4 to 2 is 6 squares. Half of 6 is 3, and −4 + 3 = −1." */
const halfway = (p: number, q: number) => {
  const [lo, hi] = [Math.min(p, q), Math.max(p, q)];
  const half = (hi - lo) / 2;
  return `from ${fmt(lo)} to ${fmt(hi)} is ${hi - lo} squares. Half of ${hi - lo} is ${half}, and ${fmt(lo)} + ${half} = ${fmt(lo + half)}.`;
};

/** The fourth corner of a rectangle or square whose sides follow the grid lines. */
function fourthCorner(rng: Rng, d: number, square: boolean): ReasoningDraft | undefined {
  const [min, max] = bounds(d);
  const x1 = rng.int(min, max - 2);
  const y1 = rng.int(min, max - 2);
  const w = rng.int(2, max - x1);
  const h = square ? w : rng.int(2, max - y1);
  if (y1 + h > max || (!square && w === h)) return undefined;
  if (d > 1 && (x1 >= 0 || y1 >= 0 || x1 + w <= 0)) return undefined; // spread over the quadrants
  const corners = [
    { label: 'A', x: x1, y: y1 },
    { label: 'B', x: x1 + w, y: y1 },
    { label: 'C', x: x1 + w, y: y1 + h },
    { label: 'D', x: x1, y: y1 + h },
  ];
  const missing = rng.int(0, 3);
  const shown = corners.filter((_, i) => i !== missing);
  const ask = corners[missing];
  const upright = shown.find((c) => c.x === ask.x)!;
  const level = shown.find((c) => c.y === ask.y)!;
  const shape = square ? 'square' : 'rectangle';
  return draft(
    [text(`Three corners of a ${shape} are marked. What are the coordinates of the fourth corner, **${ask.label}**?`), grid(min, max, shown, false)],
    coordBox(),
    nums(ask.x, ask.y),
    steps(
      `The sides of this ${shape} go straight across and straight up, so ${ask.label} lines up with two of the marked corners.`,
      `${ask.label} is straight ${ask.y > upright.y ? 'above' : 'below'} ${upright.label}, so it has the same x-coordinate as ${upright.label}: ${fmt(ask.x)}.`,
      `${ask.label} is level with ${level.label}, so it has the same y-coordinate as ${level.label}: ${fmt(ask.y)}.`,
      `${ask.label} is at ${boldAt(ask)}.`,
    ),
  );
}

/** Reading the coordinates of one of three marked points. */
function readPoint(rng: Rng): ReasoningDraft | undefined {
  const points = ['A', 'B', 'C'].map((label) => ({ label, x: rng.int(0, 10), y: rng.int(0, 10) }));
  const [a, b, c] = points;
  const apart = (p: Point, q: Point) => Math.abs(p.x - q.x) >= 2 || Math.abs(p.y - q.y) >= 2;
  if (!apart(a, b) || !apart(a, c) || !apart(b, c)) return undefined;
  const ask = rng.pick(points);
  if (ask.x === ask.y) return undefined; // the order of the two numbers matters
  return draft(
    [text(`Write the coordinates of point **${ask.label}**.`), grid(0, 10, points, false)],
    coordBox(),
    nums(ask.x, ask.y),
    steps(
      'The x-coordinate (how far across) comes first, then the y-coordinate (how far up).',
      `${ask.label} is in line with ${ask.x} on the x-axis and with ${ask.y} on the y-axis.`,
      `${ask.label} is at ${boldAt(ask)}, not (${ask.y}, ${ask.x}).`,
    ),
  );
}

/** The midpoint of a line: along a grid line at difficulty 1, sloping across the quadrants at 2. */
function midpoint(rng: Rng, d: number): ReasoningDraft | undefined {
  const [min, max] = bounds(d);
  const a = { x: rng.int(min, max), y: rng.int(min, max) };
  const dx = rng.int(-5, 5) * 2;
  const dy = rng.int(-5, 5) * 2;
  const b = { x: a.x + dx, y: a.y + dy };
  if (!inside(b, min, max)) return undefined;
  if (d === 1 ? (dx === 0) === (dy === 0) : !dx || !dy || (Math.min(a.x, b.x) >= 0 && Math.min(a.y, b.y) >= 0)) return undefined;
  const m = { x: a.x + dx / 2, y: a.y + dy / 2 };
  const working =
    d > 1
      ? [`x-coordinate: ${halfway(a.x, b.x)}`, `y-coordinate: ${halfway(a.y, b.y)}`]
      : dy === 0
        ? [`A and B are both level with ${a.y} on the y-axis, so M is too.`, `x-coordinate: ${halfway(a.x, b.x)}`]
        : [`A and B are both in line with ${a.x} on the x-axis, so M is too.`, `y-coordinate: ${halfway(a.y, b.y)}`];
  return draft(
    [
      text('**M** is the midpoint of the straight line from **A** to **B**: the point exactly halfway along it.\nWhat are the coordinates of **M**?'),
      grid(min, max, [{ label: 'A', ...a }, { label: 'B', ...b }], true),
    ],
    coordBox(),
    nums(m.x, m.y),
    steps(...(d > 1 ? ['The midpoint is halfway between the two points, both across and up.'] : []), ...working, `M is at ${boldAt(m)}.`),
  );
}

/** The other end of a line from one end and its midpoint. */
function otherEnd(rng: Rng): ReasoningDraft | undefined {
  const [min, max] = bounds(3);
  const a = { x: rng.int(min, max), y: rng.int(min, max) };
  const dx = rng.int(-3, 3);
  const dy = rng.int(-3, 3);
  const m = { x: a.x + dx, y: a.y + dy };
  const b = { x: m.x + dx, y: m.y + dy };
  if (!dx || !dy || !inside(b, min, max)) return undefined;
  return draft(
    [
      text('**M** is the midpoint of the straight line from **A** to **B**: the point exactly halfway along it. Point **B** is not shown.\nWhat are the coordinates of **B**?'),
      grid(min, max, [{ label: 'A', ...a }, { label: 'M', ...m }], true),
    ],
    coordBox(),
    nums(b.x, b.y),
    steps(
      'M is halfway, so the move from M to B is the same as the move from A to M.',
      `From A ${at(a)} to M ${at(m)} is ${translation(dx, dy)}.`,
      `Make the same move from M. x-coordinate: ${shifted(m.x, dx)}. y-coordinate: ${shifted(m.y, dy)}.`,
      `B is at ${boldAt(b)}.`,
    ),
  );
}

/** Parallelogram ABCD, corners in order, so D is opposite B: D = A + C − B. ("Three corners of a
 * parallelogram" alone would also allow B + C − A and A + B − C.) */
function parallelogramCorner(rng: Rng): ReasoningDraft | undefined {
  const [min, max] = bounds(3);
  const x1 = rng.int(min, max - 2);
  const y1 = rng.int(min, max - 2);
  const w = rng.int(2, max - x1);
  const h = rng.int(2, max - y1);
  const shift = rng.int(1, 3);
  if (x1 >= 0 || y1 >= 0 || x1 + w <= 0 || x1 + w + shift > max) return undefined;
  const A = { x: x1, y: y1 };
  const B = { x: x1 + w, y: y1 };
  const C = { x: x1 + w + shift, y: y1 + h };
  const D = { x: x1 + shift, y: y1 + h };
  return draft(
    [
      text('**ABCD** is a parallelogram. The corners **A**, **B** and **C** are marked.\nWhat are the coordinates of the fourth corner, **D**?'),
      grid(min, max, [{ label: 'A', ...A }, { label: 'B', ...B }, { label: 'C', ...C }], true),
    ],
    coordBox(),
    nums(D.x, D.y),
    steps(
      'Opposite sides of a parallelogram are equal and parallel, so the move from A to D is the same as the move from B to C.',
      `From B ${at(B)} to C ${at(C)} is ${translation(shift, h)}.`,
      `Make the same move from A. x-coordinate: ${shifted(A.x, shift)}. y-coordinate: ${shifted(A.y, h)}.`,
      `D is at ${boldAt(D)}.`,
    ),
  );
}

export const coordinates: ReasoningType = {
  id: 'r-coordinates',
  label: 'Coordinates',
  topic: 'position',
  generate(rng, d) {
    return retry(() => {
      if (d === 1) {
        const kind = rng.pick(['rectangle', 'rectangle', 'square', 'read', 'midpoint'] as const);
        return kind === 'read' ? readPoint(rng) : kind === 'midpoint' ? midpoint(rng, d) : fourthCorner(rng, d, kind === 'square');
      }
      if (d === 2) {
        const kind = rng.pick(['rectangle', 'rectangle', 'square', 'midpoint', 'midpoint'] as const);
        return kind === 'midpoint' ? midpoint(rng, d) : fourthCorner(rng, d, kind === 'square');
      }
      const kind = rng.pick(['parallelogram', 'parallelogram', 'rectangle', 'end', 'end'] as const);
      return kind === 'parallelogram' ? parallelogramCorner(rng) : kind === 'end' ? otherEnd(rng) : fourthCorner(rng, d, false);
    });
  },
};

const MOVES_RULE = 'Moving right or left changes the x-coordinate (the first number). Moving up or down changes the y-coordinate (the second number).';

/** A point after a translation in one or two directions. */
function translatePoint(rng: Rng, d: number, oneWay: boolean): ReasoningDraft | undefined {
  const [min, max] = bounds(d);
  const p = { x: rng.int(min, max), y: rng.int(min, max) };
  let dx = rng.int(-5, 5);
  let dy = rng.int(-5, 5);
  if (!dx || !dy) return undefined;
  if (oneWay) [dx, dy] = rng.chance(0.5) ? [dx, 0] : [0, dy];
  const q = { x: p.x + dx, y: p.y + dy };
  if (!inside(q, min, max)) return undefined;
  if (d === 2 && Math.sign(q.x) === Math.sign(p.x) && Math.sign(q.y) === Math.sign(p.y)) return undefined; // cross an axis
  const across = dx ? `${cap(moved(dx, 'right', 'left'))}: ${shifted(p.x, dx)}.` : `The x-coordinate stays ${fmt(p.x)}.`;
  const up = dy ? `${cap(moved(dy, 'up', 'down'))}: ${shifted(p.y, dy)}.` : `The y-coordinate stays ${fmt(p.y)}.`;
  return draft(
    [text(`Point **P** is at **${at(p)}**. It is translated **${translation(dx, dy)}**.\nWhat are the new coordinates of P?`), grid(min, max, [{ label: 'P', ...p }], false)],
    coordBox(),
    nums(q.x, q.y),
    steps(MOVES_RULE, across, up, `P is now at ${boldAt(q)}.`),
  );
}

/** Which translation takes A to B: the trap is the opposite direction, or the two numbers swapped. */
function whichTranslation(rng: Rng): ReasoningDraft | undefined {
  const a = { x: rng.int(0, 10), y: rng.int(0, 10) };
  const dx = rng.int(-6, 6);
  const dy = rng.int(-6, 6);
  const b = { x: a.x + dx, y: a.y + dy };
  if (!dx || !dy || Math.abs(dx) === Math.abs(dy) || !inside(b, 0, 10)) return undefined;
  const { input, answer } = choices(rng, [translation(dx, dy)], [translation(-dx, -dy), translation(Math.sign(dx) * Math.abs(dy), Math.sign(dy) * Math.abs(dx)), translation(dx, -dy)]);
  return draft(
    [text('Point **A** is translated to point **B**.\nWhich translation is it? Tick one.'), grid(0, 10, [{ label: 'A', ...a }, { label: 'B', ...b }], false)],
    input,
    answer,
    steps(
      `Start at A and count squares to B. Across: from ${a.x} to ${b.x} is ${moved(dx, 'right', 'left')}.`,
      `Up or down: from ${a.y} to ${b.y} is ${moved(dy, 'up', 'down')}.`,
      `The translation is **${translation(dx, dy)}**.`,
      'Going from B to A instead gives the opposite directions.',
    ),
  );
}

/** Three translations one after another, as in the 2025 test. */
function threeTranslations(rng: Rng): ReasoningDraft | undefined {
  const [min, max] = bounds(2);
  const p = { x: rng.int(min, max), y: rng.int(min, max) };
  const twiceAcross = rng.chance(0.5);
  const sizes = [rng.int(1, 6), rng.int(1, 6), rng.int(1, 5)];
  const first = rng.pick([1, -1]);
  // Two moves along one axis in opposite directions, with a move along the other axis between them.
  const moves: Point[] = twiceAcross
    ? [{ x: first * sizes[0], y: 0 }, { x: 0, y: rng.pick([1, -1]) * sizes[1] }, { x: -first * sizes[2], y: 0 }]
    : [{ x: 0, y: first * sizes[0] }, { x: rng.pick([1, -1]) * sizes[1], y: 0 }, { x: 0, y: -first * sizes[2] }];
  if (sizes[0] === sizes[2]) return undefined;
  let q = p;
  for (const m of moves) {
    q = { x: q.x + m.x, y: q.y + m.y };
    if (!inside(q, min, max)) return undefined;
  }
  if (Math.sign(q.x) === Math.sign(p.x) && Math.sign(q.y) === Math.sign(p.y)) return undefined;
  const said = moves.map((m) => `**${translation(m.x, m.y, 'unit')}**`);
  const sum = (start: number, by: number[]) => `${fmt(start)} ${by.map((v) => `${v > 0 ? '+' : '−'} ${Math.abs(v)}`).join(' ')} = ${fmt(start + total(by))}`;
  const xs = moves.filter((m) => m.x).map((m) => m.x);
  const ys = moves.filter((m) => m.y).map((m) => m.y);
  return draft(
    [
      text(`Point **P** is at **${at(p)}**. It is translated ${said[0]}, then ${said[1]}, then ${said[2]}.\nWhat are the coordinates of P after the three translations?`),
      grid(min, max, [{ label: 'P', ...p }], false),
    ],
    coordBox(),
    nums(q.x, q.y),
    steps(
      'Right adds to the x-coordinate and left takes away. Up adds to the y-coordinate and down takes away.',
      `x-coordinate: ${sum(p.x, xs)}.`,
      `y-coordinate: ${sum(p.y, ys)}.`,
      `P ends at ${boldAt(q)}.`,
    ),
  );
}

/** Working backwards from where a translated point ends. */
function undoTranslation(rng: Rng): ReasoningDraft | undefined {
  const [min, max] = bounds(2);
  const p = { x: rng.int(min, max), y: rng.int(min, max) };
  const dx = rng.int(-5, 5);
  const dy = rng.int(-5, 5);
  const q = { x: p.x + dx, y: p.y + dy };
  if (!dx || !dy || !inside(q, min, max)) return undefined;
  if (Math.sign(q.x) === Math.sign(p.x) && Math.sign(q.y) === Math.sign(p.y)) return undefined;
  return draft(
    [
      text(`A point is translated **${translation(dx, dy)}**. It ends at point **Q**, at **${at(q)}**.\nWhat were the coordinates of the point **before** the translation?`),
      grid(min, max, [{ label: 'Q', ...q }], false),
    ],
    coordBox(),
    nums(p.x, p.y),
    steps(
      'Work backwards from Q: do the opposite of each move.',
      `The opposite of ${moved(dx, 'right', 'left')} is ${moved(-dx, 'right', 'left')}: ${shifted(q.x, -dx)}.`,
      `The opposite of ${moved(dy, 'up', 'down')} is ${moved(-dy, 'up', 'down')}: ${shifted(q.y, -dy)}.`,
      `The point started at ${boldAt(p)}.`,
    ),
    { kind: 'undo', x: q.x, y: q.y, dx, dy },
  );
}

type Axis = 'x-axis' | 'y-axis';
const reflect = (p: Point, axis: Axis): Point => (axis === 'x-axis' ? { x: p.x, y: -p.y } : { x: -p.x, y: p.y });
const MIRROR = 'A reflection puts the point straight across the mirror line, the same distance away on the other side.';
/** "P is 3 squares above the x-axis, so its reflection is 3 squares below it: the y-coordinate changes from 3 to −3." */
const flipped = (name: string, p: Point, axis: Axis) => {
  const [v, sides, coordinate] = axis === 'x-axis' ? [p.y, ['above', 'below'], 'y'] : [p.x, ['to the right of', 'to the left of'], 'x'];
  const [from, to] = v > 0 ? sides : [sides[1], sides[0]];
  const squares = `${Math.abs(v)} square${Math.abs(v) === 1 ? '' : 's'}`;
  return `${name} is ${squares} ${from} the ${axis}, so its reflection is ${squares} ${to} it: the ${coordinate}-coordinate changes from ${fmt(v)} to ${fmt(-v)}.`;
};
const kept = (p: Point, axis: Axis) => (axis === 'x-axis' ? `The x-coordinate stays ${fmt(p.x)}` : `The y-coordinate stays ${fmt(p.y)}`);

export const transformations: ReasoningType = {
  id: 'r-transform',
  label: 'Translation and reflection',
  topic: 'position',
  generate(rng, d) {
    return retry(() => {
      if (d === 1) {
        const kind = rng.pick(['two', 'two', 'two', 'one', 'which'] as const);
        return kind === 'which' ? whichTranslation(rng) : translatePoint(rng, d, kind === 'one');
      }
      if (d === 2) {
        const kind = rng.pick(['two', 'two', 'three', 'three', 'undo'] as const);
        return kind === 'three' ? threeTranslations(rng) : kind === 'undo' ? undoTranslation(rng) : translatePoint(rng, d, false);
      }
      const p = { x: rng.int(-6, 6), y: rng.int(-6, 6) };
      if (!p.x || !p.y) return undefined;
      const axis: Axis = rng.chance(0.5) ? 'x-axis' : 'y-axis';
      const other: Axis = axis === 'x-axis' ? 'y-axis' : 'x-axis';
      const kind = rng.pick(['axis', 'axis', 'undo', 'both', 'translated'] as const);
      if (kind === 'axis') {
        const q = reflect(p, axis);
        return draft(
          [text(`Point **P** is at **${at(p)}**. It is reflected in the **${axis}**.\nWhat are the coordinates of the reflected point?`), grid(-6, 6, [{ label: 'P', ...p }], false)],
          coordBox(),
          nums(q.x, q.y),
          steps(MIRROR, flipped('P', p, axis), `${kept(p, axis)}, so the reflected point is at ${boldAt(q)}.`),
        );
      }
      if (kind === 'undo') {
        const q = reflect(p, axis);
        return draft(
          [
            text(`A point is reflected in the **${axis}**. Its reflection is point **Q**, at **${at(q)}**.\nWhat were the coordinates of the point **before** it was reflected?`),
            grid(-6, 6, [{ label: 'Q', ...q }], false),
          ],
          coordBox(),
          nums(p.x, p.y),
          steps('Reflecting Q back in the same mirror line gives the point it came from.', flipped('Q', q, axis), `${kept(q, axis)}, so the point started at ${boldAt(p)}.`),
        );
      }
      if (kind === 'both') {
        const mid = reflect(p, axis);
        const q = reflect(mid, other);
        const sign = (a: Axis) => `Reflecting in the ${a} changes the sign of the ${a === 'x-axis' ? 'y' : 'x'}-coordinate`;
        return draft(
          [
            text(`Point **P** is at **${at(p)}**. It is reflected in the **${axis}**. Then the new point is reflected in the **${other}**.\nWhat are the coordinates of the final point?`),
            grid(-6, 6, [{ label: 'P', ...p }], false),
          ],
          coordBox(),
          nums(q.x, q.y),
          steps(MIRROR, `${sign(axis)}: ${at(p)} goes to ${at(mid)}.`, `${sign(other)}: ${at(mid)} goes to ${boldAt(q)}.`),
        );
      }
      // A translation along one axis, then a reflection.
      const along = rng.chance(0.5);
      const by = rng.pick([1, -1]) * rng.int(1, 5);
      const mid = along ? { x: p.x + by, y: p.y } : { x: p.x, y: p.y + by };
      if (!inside(mid, -6, 6) || !mid.x || !mid.y) return undefined;
      const q = reflect(mid, axis);
      const move = along ? translation(by, 0) : translation(0, by);
      return draft(
        [
          text(`Point **P** is at **${at(p)}**. It is translated **${move}**. Then it is reflected in the **${axis}**.\nWhat are the coordinates of the final point?`),
          grid(-6, 6, [{ label: 'P', ...p }], false),
        ],
        coordBox(),
        nums(q.x, q.y),
        steps(
          `Translate first. ${cap(move)}: ${along ? shifted(p.x, by) : shifted(p.y, by)}, so the point moves to ${at(mid)}.`,
          `Then reflect in the ${axis}: the ${axis === 'x-axis' ? 'y' : 'x'}-coordinate changes sign, from ${fmt(axis === 'x-axis' ? mid.y : mid.x)} to ${fmt(axis === 'x-axis' ? q.y : q.x)}.`,
          `The final point is at ${boldAt(q)}.`,
        ),
      );
    });
  },
};
