// More angles: where straight lines cross, types of angle, and angles in regular polygons.
import { rat } from '../../math/rational';
import { retry } from '../build';
import type { Block, InputSpec, ReasoningType } from '../types';
import { article } from '../wording';
import { deg, NOT_TO_SCALE, RULE } from './geometry';
import { choices, draft, fmt, NAMES, number, nums, steps, text } from './helpers';

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

export const anglesCross: ReasoningType = {
  id: 'r-angles-cross',
  label: 'Vertically opposite angles',
  topic: 'geometry',
  generate(rng, d) {
    return retry(() => {
      if (d < 3) {
        // Two lines: the angles go x, 180 − x, x, 180 − x round the point.
        const x = rng.int(35, 145);
        if (Math.abs(x - 90) < 12) return undefined; // clearly not a right angle
        const at = rng.int(0, 3);
        const labels = ['', '', '', ''];
        labels[at] = deg(x);
        const opposite = (name: string) => `Angle ${name} is opposite the ${x}° angle. ${RULE.opposite} ${name} = **${x}°**.`;
        const beside = (name: string) => `Angle ${name} is next to the ${x}° angle on a straight line. ${RULE.line} ${name} = 180° − ${x}° = **${180 - x}°**.`;
        if (d === 1) {
          const step = rng.int(1, 3); // 2: vertically opposite; 1 or 3: on a straight line with x
          labels[(at + step) % 4] = 'a';
          return draft(
            [text(`Two straight lines cross. Calculate angle **a**. ${NOT_TO_SCALE}`), { b: 'angles', shape: 'cross', labels }],
            number({ suffix: '°' }),
            nums(step === 2 ? x : 180 - x),
            step === 2
              ? steps(`Angle a is opposite the ${x}° angle, where the two lines cross.`, RULE.opposite, `a = **${x}°**`)
              : steps(`Angle a and the ${x}° angle are next to each other on a straight line.`, RULE.line, `a = 180° − ${x}° = **${180 - x}°**`),
          );
        }
        const next = (at + rng.pick([1, 3])) % 4;
        const across = (at + 2) % 4;
        const aNext = rng.chance(0.5);
        labels[aNext ? next : across] = 'a';
        labels[aNext ? across : next] = 'b';
        return draft(
          [text(`Two straight lines cross. Calculate angles **a** and **b**. ${NOT_TO_SCALE}`), { b: 'angles', shape: 'cross', labels }],
          { kind: 'number', boxes: [{ label: 'a', suffix: '°' }, { label: 'b', suffix: '°' }] },
          nums(aNext ? 180 - x : x, aNext ? x : 180 - x),
          aNext ? steps(beside('a'), opposite('b')) : steps(opposite('a'), beside('b')),
        );
      }
      // Three lines through one point: p, q, r, p, q, r round the point, with p + q + r = 180.
      const p = rng.int(30, 100);
      const q = rng.int(30, 100);
      const r = 180 - p - q;
      if (r < 30 || p === q) return undefined;
      const [pAt, qAt, aAt] = [rng.pick([0, 3]), rng.pick([1, 4]), rng.pick([2, 5])];
      const labels = ['', '', '', '', '', ''];
      labels[pAt] = deg(p);
      labels[qAt] = deg(q);
      labels[aAt] = 'a';
      const shift = rng.int(0, 5);
      // Every other angle marked: the angle between p and a is the one opposite q.
      const spaced = pAt % 2 === qAt % 2 && qAt % 2 === aAt % 2;
      return draft(
        [
          text(`Three straight lines cross at a point. Calculate angle **a**. ${NOT_TO_SCALE}`),
          { b: 'angles', shape: 'cross', labels: labels.map((_, i) => labels[(i + shift) % 6]) },
        ],
        number({ suffix: '°' }),
        nums(r),
        spaced
          ? steps(
              `${RULE.opposite} The angle between ${p}° and a is opposite the ${q}° angle, so it is ${q}° too.`,
              `Now ${p}°, ${q}° and a are side by side on a straight line. ${RULE.line}`,
              `a = 180° − ${p}° − ${q}° = **${r}°**`,
            )
          : steps(`The angles ${p}°, ${q}° and a are side by side on one of the straight lines.`, RULE.line, `a = 180° − ${p}° − ${q}° = **${r}°**`),
      );
    });
  },
};

type AngleType = 'acute' | 'right angle' | 'obtuse' | 'reflex';
type Sorted = Exclude<AngleType, 'right angle'>;

const typeOfAngle = (a: number): AngleType | null =>
  a > 0 && a < 90 ? 'acute' : a === 90 ? 'right angle' : a > 90 && a < 180 ? 'obtuse' : a > 180 && a < 360 ? 'reflex' : null;

const TYPES: AngleType[] = ['acute', 'right angle', 'obtuse', 'reflex'];

const MEANS: Record<Sorted, string> = {
  acute: 'An acute angle is smaller than a right angle: less than 90°.',
  obtuse: 'An obtuse angle is bigger than a right angle but smaller than a straight line: between 90° and 180°.',
  reflex: 'A reflex angle is bigger than a straight line: between 180° and 360°.',
};

/** "is obtuse", "is a right angle", "is a straight line" */
const isA = (a: number) => (a === 180 ? 'is a straight line' : a === 90 ? 'is a right angle' : `is ${typeOfAngle(a)}`);

/** The last line of a solution that works an angle out and then names its type. */
const verdict = (a: number) =>
  a === 90
    ? `${a}° is exactly a **right angle**.`
    : a < 90
      ? `${a}° is less than 90°, so the angle is **acute**.`
      : a < 180
        ? `${a}° is between 90° and 180°, so the angle is **obtuse**.`
        : `${a}° is more than 180°, so the angle is **reflex**.`;

/** Sizes that are clearly of one type when drawn: nothing close to a right angle or a straight line. */
const CLEAR: Record<Sorted, number[]> = {
  acute: [25, 30, 35, 40, 45, 50, 55, 60, 65, 70],
  obtuse: [110, 115, 120, 125, 130, 135, 140, 145, 150, 155, 160],
  reflex: [200, 210, 220, 230, 240, 250, 260, 270, 280, 290, 300, 310, 320, 330],
};

/** A question answered by ticking one of the four types, in this order. */
const typeChoice = (answer: AngleType): { input: InputSpec; answer: string } => ({
  input: { kind: 'choice', options: [...TYPES], pick: 1 },
  answer: String(TYPES.indexOf(answer)),
});

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

/** The solution to "which of these are acute?": the meaning, the right ones, and what each of the others is. */
function sorted(target: Sorted, items: { name: string; size: number }[]): string {
  const right = items.filter((i) => typeOfAngle(i.size) === target).map((i) => `**${i.name}**`);
  const others = items.filter((i) => typeOfAngle(i.size) !== target);
  return steps(
    MEANS[target],
    right.length === 1 ? `${right[0]} is the only ${target} angle here.` : `${right.join(' and ')} are the ${target} angles.`,
    `The others: ${others.map((i) => `${i.name} ${isA(i.size)}`).join(', ')}.`,
  );
}

export const angleTypes: ReasoningType = {
  id: 'r-angle-types',
  label: 'Acute, obtuse and reflex angles',
  topic: 'geometry',
  generate(rng, d) {
    return retry(() => {
      const target = rng.pick(['acute', 'obtuse', 'reflex'] as const);
      const count = rng.int(1, 2);
      const ask = count === 1 ? `Which angle is **${target}**? Tick one.` : `Tick the **two** ${target} angles.`;
      if (d === 1) {
        // Drawn angles lettered A to E.
        const n = rng.int(4, 5);
        const others = (['acute', 'obtuse', 'reflex'] as const).filter((t) => t !== target);
        const pool = [...others.flatMap((t) => CLEAR[t]), 90];
        const angles = rng.shuffle([...rng.shuffle(CLEAR[target]).slice(0, count), ...rng.shuffle(pool).slice(0, n - count)]);
        if (new Set(angles).size !== n) return undefined;
        const letters = angles.map((_, i) => String.fromCharCode(65 + i));
        const answer = angles.flatMap((a, i) => (typeOfAngle(a) === target ? [i] : [])).join(',');
        return draft(
          [text(`Here are ${n} angles.\n${ask}`), { b: 'angleset', angles }],
          { kind: 'choice', options: letters, pick: count },
          answer,
          sorted(target, angles.map((size, i) => ({ name: letters[i], size }))),
        );
      }
      if (d === 2) {
        // Sizes near the edges of each type: 95°, 175°, 185°, 90°, 180°.
        const near: Record<string, number[]> = {
          acute: [15, 45, 75, 85, 89],
          obtuse: [95, 100, 135, 170, 175],
          reflex: [185, 190, 225, 270, 350],
        };
        const right = rng.shuffle(near[target]).slice(0, count);
        const wrong = rng.shuffle([...Object.entries(near).filter(([t]) => t !== target).flatMap(([, v]) => v), 90, 180]).slice(0, 5 - count);
        const { input, answer } = choices(rng, right.map(deg), wrong.map(deg));
        const options = input.kind === 'choice' ? input.options : [];
        return draft(
          [text(count === 1 ? `Which of these angles is **${target}**? Tick one.` : `Tick the **two** angles that are **${target}**.`)],
          input,
          answer,
          sorted(target, options.map((name) => ({ name, size: Number(name.slice(0, -1)) }))),
        );
      }
      if (rng.chance(0.4)) {
        // The smaller angle between the hands of a clock at an o'clock time.
        const hour = rng.pick([1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
        const gap = Math.min(hour, 12 - hour);
        const angle = 30 * gap;
        const { input, answer } = typeChoice(typeOfAngle(angle)!);
        return draft(
          [text(`A clock shows **${hour} o'clock**.\nWhat type of angle is the **smaller** angle between the hands? Tick one.`)],
          input,
          answer,
          steps(
            'The 12 numbers on a clock share a full turn equally: 360° ÷ 12 = 30° from one number to the next.',
            `At ${hour} o'clock the hands are ${gap} number${gap === 1 ? '' : 's'} apart the shorter way round: ${gap} × 30° = ${angle}°.`,
            verdict(angle),
          ),
        );
      }
      // A turn between two compass points (never a half turn).
      const from = rng.int(0, 7);
      const turns = rng.pick([1, 2, 3, 5, 6, 7]);
      const way = rng.pick(['clockwise', 'clockwise', 'anticlockwise'] as const);
      const to = (from + (way === 'clockwise' ? turns : 8 - turns)) % 8;
      const { input, answer } = typeChoice(typeOfAngle(turns * 45)!);
      const name = rng.pick(NAMES);
      return draft(
        [text(`${name} is facing **${COMPASS[from]}**. ${name} turns **${way}** until facing **${COMPASS[to]}**.\nWhat type of angle has ${name} turned through? Tick one.`)],
        input,
        answer,
        steps(
          'The 8 compass points share a full turn equally: 360° ÷ 8 = 45° from one point to the next.',
          `From ${COMPASS[from]} ${way} to ${COMPASS[to]} is ${turns} step${turns === 1 ? '' : 's'}: ${turns} × 45° = ${turns * 45}°.`,
          verdict(turns * 45),
        ),
      );
    });
  },
};

const POLYGONS: [string, number][] = [
  ['pentagon', 5],
  ['hexagon', 6],
  ['octagon', 8],
  ['nonagon', 9],
  ['decagon', 10],
];

/** Regular shapes whose angles are compared, with the name as printed. */
const COMPARED: [string, number][] = [['equilateral triangle', 3], ['square', 4], ...POLYGONS.map(([name, n]): [string, number] => [`regular ${name}`, n])];

/**
 * Regular shapes that fit round a point with no gaps: the shape whose angle is asked for, how many
 * of it meet at the point, and the other shapes there with their angles.
 */
const MEETINGS: { name: string; count: number; others: { name: string; count: number; angle: number; told?: boolean }[] }[] = [
  { name: 'octagon', count: 2, others: [{ name: 'square', count: 1, angle: 90 }] },
  { name: 'dodecagon', count: 2, others: [{ name: 'equilateral triangle', count: 1, angle: 60 }] },
  { name: 'hexagon', count: 2, others: [{ name: 'equilateral triangle', count: 2, angle: 60 }] },
  { name: 'hexagon', count: 1, others: [{ name: 'equilateral triangle', count: 4, angle: 60 }] },
  { name: 'hexagon', count: 1, others: [{ name: 'square', count: 2, angle: 90 }, { name: 'equilateral triangle', count: 1, angle: 60 }] },
  { name: 'decagon', count: 1, others: [{ name: 'regular pentagon', count: 2, angle: 108, told: true }] },
  { name: 'dodecagon', count: 1, others: [{ name: 'square', count: 1, angle: 90 }, { name: 'regular hexagon', count: 1, angle: 120, told: true }] },
];

const COUNT_WORDS = ['', 'one', 'two', 'three', 'four'];
/** "**two** squares", "**One** regular hexagon" */
const counted = (count: number, name: string, first = false) => `**${first ? cap(COUNT_WORDS[count]) : COUNT_WORDS[count]}** ${name}${count === 1 ? '' : 's'}`;
const andList = (items: string[]) => (items.length === 1 ? items[0] : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

export const regularPolygons: ReasoningType = {
  id: 'r-regular-polygon',
  label: 'Angles in regular polygons',
  topic: 'geometry',
  generate(rng, d) {
    const [name, n] = rng.pick(POLYGONS);
    const sum = (n - 2) * 180;
    const inside = sum / n;
    const centre = 360 / n;
    const shape = `This shape is a regular **${name}**.`;
    const given = `The angles inside a regular ${name} add up to **${fmt(sum)}°**.`;
    const spokes = 'Straight lines join each corner to the centre.';
    const extended = 'One side has been extended to make a straight line.';
    const figure = (mark: Extract<Block, { b: 'polygon' }>['mark'], label = 'a'): Block => ({ b: 'polygon', sides: n, mark, label });
    const box = number({ suffix: '°' });
    const halves = number({ suffix: '°', decimal: true });
    const equal = `A regular ${name} has ${n} equal angles`;
    const isosceles = 'Each triangle has two equal sides (from the centre to a corner), so it is isosceles: its other two angles are equal.';
    const cutOff = `The line cuts off a triangle. Two of its sides are sides of the ${name}, so they are equal: the triangle is isosceles.`;

    if (d === 1) {
      // One step: multiply, divide, or take away from 180°.
      const kind = rng.pick(['total', 'each', 'outside', 'inside', 'words', 'words', 'words'] as const);
      if (kind === 'total') {
        return draft(
          [text(`${shape} Each angle inside it is **${inside}°**.\nWhat do all the angles inside the ${name} add up to?`), figure('interior', `${inside}°`)],
          box,
          nums(sum),
          steps(`${equal}.`, `${n} × ${inside}° = **${fmt(sum)}°**`),
        );
      }
      if (kind === 'each') {
        return draft([text(`${shape} ${given}\nCalculate angle **a**.`), figure('interior')], box, nums(inside), steps(`${equal}.`, `a = ${fmt(sum)}° ÷ ${n} = **${inside}°**`));
      }
      if (kind === 'outside') {
        return draft(
          [text(`${shape} Each angle inside it is **${inside}°**. ${extended}\nCalculate angle **a**.`), figure('exterior')],
          box,
          nums(180 - inside),
          steps(`Angle a and an angle inside the ${name} are next to each other on a straight line.`, RULE.line, `a = 180° − ${inside}° = **${180 - inside}°**`),
        );
      }
      if (kind === 'inside') {
        return draft(
          [text(`${shape} ${extended}\nWhat is the size of **each** angle inside the ${name}?`), figure('exterior', `${180 - inside}°`)],
          box,
          nums(inside),
          steps(`The ${180 - inside}° angle and an angle inside the ${name} are next to each other on a straight line.`, RULE.line, `180° − ${180 - inside}° = **${inside}°**`),
        );
      }
      // No diagram: shapes with more sides than the app draws, and the two everyday regular shapes.
      const askEach = rng.chance(0.4);
      const m = rng.pick(askEach ? [3, 4, 12, 15, 18, 20] : [3, 4, 12, 15, 18, 20, 24, 30, 36]);
      const [mSum, mInside] = [(m - 2) * 180, ((m - 2) * 180) / m];
      const intro = m === 3 ? 'An **equilateral triangle** is a regular shape.' : m === 4 ? 'A **square** is a regular shape.' : `A regular polygon has **${m}** sides.`;
      const rule = `A regular shape has equal angles, and as many angles as sides: ${m} here.`;
      return askEach
        ? draft([text(`${intro} The angles inside it add up to **${fmt(mSum)}°**.\nWhat is the size of **each** angle?`)], box, nums(mInside), steps(rule, `${fmt(mSum)}° ÷ ${m} = **${mInside}°**`))
        : draft([text(`${intro} Each angle inside it is **${mInside}°**.\nWhat do all the angles inside it add up to?`)], box, nums(mSum), steps(rule, `${m} × ${mInside}° = **${fmt(mSum)}°**`));
    }

    if (d === 2) {
      const kind = rng.pick(['centre', 'centreWords', 'sides', 'sides', 'outside', 'spoke', 'diagonal'] as const);
      if (kind === 'centre') {
        // Equal angles all the way round the centre.
        return draft(
          [text(`${shape} ${spokes}\nCalculate angle **a**.`), figure('centre')],
          box,
          nums(centre),
          steps(RULE.point, `The lines make ${n} equal angles at the centre.`, `a = 360° ÷ ${n} = **${centre}°**`),
        );
      }
      if (kind === 'centreWords') {
        const m = rng.pick([12, 15, 18, 20, 24, 30, 36]);
        return draft(
          [text(`A regular polygon has **${m}** sides. Straight lines join each corner to the centre, making **${m}** equal angles at the centre.\nWhat is the size of each angle at the centre?`)],
          box,
          nums(360 / m),
          steps(RULE.point, `The ${m} equal angles share the 360°.`, `360° ÷ ${m} = **${360 / m}°**`),
        );
      }
      if (kind === 'sides') {
        const m = rng.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]);
        return draft(
          [text(`Straight lines join each corner of a regular polygon to its centre. Each angle at the centre is **${360 / m}°**.\nHow many sides does the polygon have?`)],
          number(),
          nums(m),
          steps(RULE.point, `360° ÷ ${360 / m}° = ${m}, so there are ${m} equal angles at the centre.`, `There is one of these angles for each side, so the polygon has **${m}** sides.`),
        );
      }
      if (kind === 'outside') {
        return draft(
          [text(`${shape} ${extended} ${given}\nCalculate angle **a**.`), figure('exterior')],
          box,
          nums(180 - inside),
          steps(`${equal}: ${fmt(sum)}° ÷ ${n} = ${inside}° each.`, RULE.line, `a = 180° − ${inside}° = **${180 - inside}°**`),
        );
      }
      // An isosceles triangle with the angle between its equal sides given.
      const top = kind === 'spoke' ? centre : inside;
      return draft(
        kind === 'spoke'
          ? [text(`${shape} ${spokes} Each angle at the centre is **${centre}°**.\nCalculate angle **a**.`), figure('spoke')]
          : [text(`${shape} Each angle inside it is **${inside}°**. A straight line joins two of its corners.\nCalculate angle **a**.`), figure('diagonal')],
        halves,
        nums(rat(180 - top, 2)),
        steps(kind === 'spoke' ? isosceles : cutOff, `${RULE.triangle} The two equal angles share 180° − ${top}° = ${180 - top}°.`, `a = ${180 - top}° ÷ 2 = **${fmt(rat(180 - top, 2))}°**`),
      );
    }

    // Several steps.
    const kind = rng.pick(['spoke', 'diagonal', 'outside', 'inside', 'compare', 'compare', 'compare', 'meet', 'meet', 'walk', 'walk'] as const);
    const triangles = `Straight lines from one corner would cut it into **${n - 2}** triangles.`;
    const fromTriangles = `${RULE.triangle} The ${n - 2} triangles make ${n - 2} × 180° = ${fmt(sum)}° inside the ${name}.`;
    if (kind === 'spoke') {
      // An isosceles triangle from the centre: 360 ÷ n at the top, the rest shared by the two equal angles.
      return draft(
        [text(`${shape} ${spokes}\nCalculate angle **a**.`), figure('spoke')],
        halves,
        nums(rat(180 - centre, 2)),
        steps(`${RULE.point} The ${n} angles at the centre are equal: 360° ÷ ${n} = ${centre}°.`, isosceles, `${RULE.triangle} a = (180° − ${centre}°) ÷ 2 = **${fmt(rat(180 - centre, 2))}°**.`),
      );
    }
    if (kind === 'diagonal') {
      return draft(
        [text(`${shape} A straight line joins two of its corners. ${given}\nCalculate angle **a**.`), figure('diagonal')],
        halves,
        nums(rat(180 - inside, 2)),
        steps(`${equal}: ${fmt(sum)}° ÷ ${n} = ${inside}° each.`, cutOff, `${RULE.triangle} a = (180° − ${inside}°) ÷ 2 = **${fmt(rat(180 - inside, 2))}°**.`),
      );
    }
    if (kind === 'outside') {
      return draft(
        [text(`${shape} ${triangles} ${extended}\nCalculate angle **a**.`), figure('exterior')],
        box,
        nums(180 - inside),
        steps(fromTriangles, `${equal}: ${fmt(sum)}° ÷ ${n} = ${inside}° each.`, `${RULE.line} a = 180° − ${inside}° = **${180 - inside}°**.`),
      );
    }
    if (kind === 'inside') {
      return draft([text(`${shape} ${triangles}\nCalculate angle **a**.`), figure('interior')], box, nums(inside), steps(fromTriangles, `${equal}.`, `a = ${fmt(sum)}° ÷ ${n} = **${inside}°**`));
    }
    if (kind === 'compare') {
      const [small, big] = rng.shuffle(COMPARED).slice(0, 2).sort((p, q) => p[1] - q[1]);
      const told = ([shapeName, sides]: [string, number]) => `The angles inside ${article(shapeName)} **${shapeName}** add up to **${fmt((sides - 2) * 180)}°**.`;
      const each = ([shapeName, sides]: [string, number]) => `${cap(shapeName)}: ${fmt((sides - 2) * 180)}° ÷ ${sides} = ${((sides - 2) * 180) / sides}°.`;
      const angle = ([, sides]: [string, number]) => ((sides - 2) * 180) / sides;
      return draft(
        [text(`${rng.chance(0.5) ? `${told(small)} ${told(big)}` : `${told(big)} ${told(small)}`}\nHow much bigger is each angle of the ${big[0]} than each angle of the ${small[0]}?`)],
        box,
        nums(angle(big) - angle(small)),
        steps('The angles in each of these shapes are all equal, so divide the total by the number of angles.', each(big), each(small), `${angle(big)}° − ${angle(small)}° = **${angle(big) - angle(small)}°**`),
      );
    }
    if (kind === 'walk') {
      // The number of sides from one angle: the turn at each corner, then how many turns make 360°.
      const m = rng.pick([5, 6, 8, 9, 10, 12, 15, 18, 20, 24, 30, 36]);
      const turn = 360 / m;
      const who = rng.pick(NAMES);
      return draft(
        [text(`${who} walks all the way round a regular polygon painted on the playground. Each angle inside the polygon is **${180 - turn}°**. At each corner ${who} turns through the angle that makes a straight line with it. Altogether ${who} turns through **360°**.\nHow many sides does the polygon have?`)],
        number(),
        nums(m),
        steps(
          `${RULE.line} At each corner ${who} turns through 180° − ${180 - turn}° = ${turn}°.`,
          `The turns add up to 360°, and 360° ÷ ${turn}° = ${m}, so ${who} makes ${m} turns.`,
          `There is one turn at each corner, so the polygon has **${m}** sides.`,
        ),
      );
    }
    // Shapes meeting at a point: the angles there make a full turn.
    const meeting = rng.pick(MEETINGS);
    const known = rng.shuffle(meeting.others.flatMap((o) => Array<number>(o.count).fill(o.angle)));
    const labels = known.map(deg);
    for (let i = 0; i < meeting.count; i++) labels.splice(rng.int(0, labels.length), 0, 'a');
    const knownSum = known.reduce((s, v) => s + v, 0);
    const a = (360 - knownSum) / meeting.count;
    const shapes = [counted(meeting.count, `regular ${meeting.name}`, true), ...meeting.others.map((o) => counted(o.count, o.name))];
    const told = [
      ...(meeting.name === 'dodecagon' ? [' A dodecagon has 12 sides.'] : []),
      ...meeting.others.filter((o) => o.told).map((o) => ` Each angle inside a ${o.name} is **${o.angle}°**.`),
    ];
    const working = [
      ...(known.length > 1 ? [`The other angles add up to ${known.map(deg).join(' + ')} = ${knownSum}°.`] : []),
      ...(meeting.count === 1
        ? [`a = 360° − ${knownSum}° = **${a}°**`]
        : [`The ${COUNT_WORDS[meeting.count]} angles marked a share 360° − ${knownSum}° = ${360 - knownSum}°.`, `a = ${360 - knownSum}° ÷ ${meeting.count} = **${a}°**`]),
    ];
    return draft(
      [
        text(`${andList(shapes)} fit together around a point with no gaps.${told.join('')} The diagram shows the angles at the point.\nCalculate angle **a**, the angle inside ${meeting.count === 1 ? 'the' : 'each'} regular ${meeting.name}. ${NOT_TO_SCALE}`),
        { b: 'angles', shape: 'point', labels },
      ],
      box,
      nums(a),
      steps(RULE.point, ...working),
    );
  },
};
