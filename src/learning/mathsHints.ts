import { calculation } from './calculation';
import { paperHints } from './paperHints';
import { variantHints } from './mathsVariants';
import type { ItemQuestion } from '../gen/types';

export function mathsHints(q: ItemQuestion, text: string): [string, string, string] {
  if (q.sourceId && paperHints[q.sourceId]) return paperHints[q.sourceId];
  const data: string[] = [];
  const i = q.input;
  if (i.kind === 'choice') data.push(...i.options);
  if (i.kind === 'tf') data.push(...i.statements);
  if (i.kind === 'order') data.push(...i.items);
  if (i.kind === 'number') data.push(...(i.tokens ?? []).filter((t) => t != null));
  for (const b of q.body) {
    switch (b.b) {
      case 'bar':
      case 'line':
        data.push(b.title, b.axis, 'scale step ' + b.step);
        break;
      case 'table':
        data.push(b.head.join(' / '), b.rows[0].join(' / '));
        break;
      case 'scale':
      case 'numberline':
        data.push(...b.labels.map((l) => l.text));
        break;
      case 'angles':
      case 'rect':
      case 'lshape':
      case 'cuboid':
        data.push(...b.labels);
        break;
      case 'pie':
        data.push(...b.slices.map((s) => s.label));
        break;
      case 'column':
        data.push(b.rows.join(' ' + b.op + ' '), b.total);
        break;
      case 'coords':
        data.push(...b.points.map((p) => p.label));
        break;
      case 'polygon':
        data.push(b.sides + ' sides', b.label);
        break;
      case 'grid':
        data.push(b.cols + ' columns', b.rows + ' rows');
        break;
      case 'cubes':
        data.push(b.heights.length + ' rows of stacks');
        break;
    }
  }
  const clean = data.filter(Boolean).map((s) => s.replace(/[*_[\]]/g, '').slice(0, 65));
  const values =
    text
      .replace(/\b\d+ (?:am|pm)\b/gi, '')
      .match(
        /£?[−-]?\d[\d,]*(?:[.:/]\d+)?(?:%|°C?| (?:km|cm|mm|kg|g|m|litres|hours|minutes)\b[²³]?)?|\b[MDCLXVI]{2,}\b/g,
      )
      ?.map((s) => s.replace(/,$/, '')) ?? [];
  const goal =
    text
      .split(/(?<=[.?!])\s+/)
      .filter((t) => !/^tick|^the diagram/i.test(t))
      .at(-1) ?? text;
  const quote = (x: string) => '“' + x.replace(/[“”]/g, '').trim() + '”';
  const [first, second] = values;
  const story = q.body[0],
    task = q.body[1];
  if (story?.b === 'text' && task?.b === 'text' && i.kind === 'choice') {
    const detective: Record<string, [string, string]> = {
      'What are you trying to find?': [
        'Find the question at the end. What is still unknown?',
        'Remove the numbers and say what a complete answer would describe.',
      ],
      'Which clues do you need?': [
        'Give each number a label. Which describe the same quantity?',
        'Leave one number out at a time. Could you still solve the problem?',
      ],
      'Which plan works?': [
        'Sketch the starting situation and what changes.',
        'Check whether the plan reaches the final target or stops at an intermediate value.',
      ],
      'How should the answer be written?': [
        'Find the unit in the last question.',
        'Imagine writing a number in the gap. Which unit would complete the sentence?',
      ],
      'What must be true about the answer?': [
        'Predict the size of the answer without calculating.',
        'Check whether the direction of change and the units make sense.',
      ],
    };
    const move = detective[task.text];
    if (move)
      return [
        move[0] + ' Read ' + quote(story.text.split('?')[0]) + ' again.',
        move[1],

        'Test ' + quote(i.options[0]) + ' first, then try the other two.',
      ];
  }
  const goalText = quote(goal);
  const variant = variantHints(q, text, values, goalText);
  if (variant) return variant;
  if (!q.sourceId && q.typeId === 'r-percent-context' && first && second) {
    const percent = values.find((x) => x.endsWith('%'));
    if (percent) {
      const total = quote(first);
      const up = q.percentChange ? q.percentChange === 'increase' : /go up|increase[ds]?/i.test(text);
      const action =
        q.difficulty === 1
          ? 'That part is what you need.'
          : up
            ? 'Add the change back to ' + total + '.'
            : 'Subtract this part from ' + total + ' to find what remains.';
      const p = parseInt(percent);
      const unit = p % 25 === 0 ? 25 : p % 10 === 0 ? 10 : p % 5 === 0 ? 5 : 1;
      return [
        'Draw a bar for ' + total + '. Label the whole bar 100%. What does ' + goalText + ' ask for?',
        'Shade ' +
          quote(percent) +
          ' of the bar. ' +
          (q.difficulty === 1
            ? 'You need the shaded part.'
            : up
              ? 'The new amount will be larger than the original.'
              : 'Do you need the shaded part or the part left over?'),
        'Find ' +
          unit +
          '% with ' +
          total +
          ' ÷ ' +
          100 / unit +
          '. ' +
          (p === unit ? '' : 'Take ' + p / unit + ' lots of that to get ' + percent + '. ') +
          action,
      ];
    }
    const [part, total] = [first, second].sort(
      (u, v) => Number(u.replace(/[£,]/g, '')) - Number(v.replace(/[£,]/g, '')),
    );
    const rest = q.explain?.includes(' − ');
    return [
      'You need a percentage. Which of ' + quote(first) + ' and ' + quote(second) + ' is the whole?',
      'Let ' +
        quote(total) +
        ' stand for 100%. ' +
        (rest
          ? 'Find what remains after removing ' + quote(part) + '.'
          : 'The part to compare is ' + quote(part) + '.'),
      'Write ' +
        (rest ? '(' + total + ' − ' + part + ')' : part) +
        ' over ' +
        total +
        '. Multiply that fraction by 100 to change it to a percentage.',
    ];
  }
  const fraction = values.find((v) => v.includes('/'));
  if (!q.sourceId && fraction && q.typeId === 'r-fraction-context') {
    const [num, den] = fraction.split('/');
    const whole = values.find((v) => v !== fraction);
    if (whole && q.explain?.includes('÷ ' + den + ' ='))
      return [
        'Sketch a bar for ' + quote(whole) + '. Mark what you need to find: ' + goalText,
        'The bottom of ' +
          quote(fraction) +
          ' tells you to split ' +
          quote(whole) +
          ' into ' +
          den +
          ' equal groups.',
        'Try ' +
          whole +
          ' ÷ ' +
          den +
          ' for one group. Take ' +
          num +
          ' such ' +
          (num === '1' ? 'group' : 'groups') +
          '. ' +
          (q.explain.includes(' − ')
            ? 'Check whether you still need to subtract that part.'
            : 'Check the units in the question.'),
      ];
  }
  const scale = q.body.find((b) => b.b === 'scale' || b.b === 'numberline');
  if (scale && scale.labels.length >= 2) {
    const [l, r] = scale.labels;
    return [
      'Find ' +
        quote(l.text) +
        ' and ' +
        quote(r.text) +
        ' on the ' +
        (scale.b === 'scale' ? scale.kind : 'number line') +
        '.',
      'Count the equal spaces from ' +
        quote(l.text) +
        ' to ' +
        quote(r.text) +
        '. Do not count both end marks.',
      'There are ' +
        Math.abs(r.at - l.at) +
        (Math.abs(r.at - l.at) === 1 ? ' space' : ' spaces') +
        ' between these labels. Divide the label difference by that count. Count from ' +
        quote(l.text) +
        ' towards the ' +
        (scale.b === 'scale' ? 'level.' : 'arrow.') +
        (q.typeId === 'r-scales' && q.difficulty === 3
          ? /risen/.test(text)
            ? ' Add the rise of ' + first + ' degrees to your reading.'
            : /freezer/.test(text)
              ? ' Count up from ' + first + ' to the outside reading to find the gap.'
              : /adds another/.test(text)
                ? ' Add the extra ' + first + ' ml to your reading.'
                : /water is left/.test(text)
                  ? ' Subtract the ' + first + ' ml poured out from your reading.'
                  : /fallen/.test(text)
                    ? ' Then subtract the fall of ' + first + ' degrees, crossing zero if needed.'
                    : /glasses/.test(text)
                      ? ' Divide that reading equally between ' + first + ' glasses.'
                      : /warmer/.test(text)
                        ? ' Subtract the outside reading from ' + first + ' to find the temperature gap.'
                        : ' Subtract this reading from the target of ' + first + '.'
          : ''),
    ];
  }
  const angles = q.body.find((b) => b.b === 'angles');
  if (angles?.shape === 'line' && q.typeId === 'r-angles-triangle') {
    const secondDiagram = q.body.find((b) => b.b === 'angles' && b.shape === 'triangle');
    if (secondDiagram?.b === 'angles')
      return [
        'Locate b in both diagrams. Start with the straight line.',
        'Subtract ' + angles.labels.find((x) => /\d/.test(x)) + ' from 180° to get b.',
        'In the triangle subtract b and ' +
          secondDiagram.labels.find((x) => /\d/.test(x)) +
          ' from a fresh 180° for a.',
      ];
  }
  if (angles) {
    const known = angles.labels.filter((t) => /\d/.test(t));
    const target = angles.labels.filter((t) => /[a-z]/i.test(t));
    const total = angles.shape === 'line' || angles.shape === 'triangle' ? 180 : 360;
    if (angles.shape === 'cross' && known.length) {
      const at = angles.labels.findIndex((t) => /\d/.test(t));
      if (angles.labels.length === 4) {
        const opposite = angles.labels[(at + 2) % 4];
        return [
          'Locate ' + known[0] + '. Trace both lines right through the crossing.',
          opposite
            ? 'Compare ' +
              opposite +
              ' with the given angle. Do they share an edge or meet only at the centre?'
            : 'Angle a shares an edge with the given angle. Trace the straight line they make together.',
          opposite && target.length === 1
            ? 'Vertically opposite angles match. Check you used the angle directly across the centre.'
            : 'Neighbours on a straight line total 180°. Subtract ' +
              known[0] +
              ' for the adjacent angle.' +
              (opposite ? ' Use equal opposite angles for the other label.' : ''),
        ];
      }
      return [
        'Trace three straight lines. Mark ' + known.join(' and ') + '.',
        'Copy each given angle into its opposite space. Find a half turn containing a.',
        'Use 180° − ' +
          known.join(' − ') +
          '. Check the three neighbouring angles together make a straight line.',
      ];
    }
    if (angles.shape === 'triangle' && angles.labels.includes('') && /isosceles/i.test(text))
      return [
        'Mark the two corners on the bottom edge. One is labelled ' + known[0] + '.',
        'Both base angles are equal. Copy the known angle into the blank corner.',
        'Subtract two copies of ' + known[0] + ' from 180° to find the top angle.',
      ];
    if (known.length && angles.shape !== 'cross')
      return [
        'Trace the ' +
          {
            line: 'straight line',
            point: 'full turn around the point',
            triangle: 'triangle',
            quad: 'four sides',
          }[angles.shape] +
          '. Which angle ' +
          (target.length ? 'has the label ' + quote(target[0]) : 'is missing') +
          '?',
        'The angles here total ' +
          total +
          '°. Mark the given ' +
          (known.length === 1 ? 'angle' : 'angles') +
          ': ' +
          known.map(quote).join(', ') +
          '.',
        'Start with ' +
          total +
          '° − ' +
          known.join(' − ') +
          '. Check how many angles share the remainder and whether any are equal.',
      ];
  }
  if (q.typeId === 'r-angle-types') {
    const clock = text.match(/(\d+) o.clock/i);
    const compass = text.match(/facing ([a-z-]+).*turns (anticlockwise|clockwise) until facing ([a-z-]+)/i);
    const bounds =
      'Compare with 90° and 180°. Below 90° is acute, exactly 90° is right, between the two is obtuse and above 180° is reflex.';
    if (clock)
      return [
        'Mark 12 and ' + clock[1] + ' on a clock. Trace the shorter path.',
        'A whole turn is 360°. Divide by 12 and multiply by the number of gaps on that path.',
        bounds,
      ];
    if (compass)
      return [
        'Sketch all eight compass directions. Begin at ' + compass[1] + '.',
        'Count gaps ' +
          compass[2] +
          ' to ' +
          compass[3] +
          ', even if that is the longer way. Each gap is 45°.',
        bounds,
      ];
    const kind = text.match(/acute|obtuse|reflex|right angle/i)?.[0];
    const set = q.body.find((b) => b.b === 'angleset');
    const ref = kind || text.split(/[.\n]/)[0];
    const example = set ? 'the first drawing' : clean[0] || ref;
    return [
      'Picture ' + quote(ref) + '. Compare the turn with the corner of a sheet of paper.',
      'Start with ' +
        quote(example) +
        '. Is the turn smaller than 90°, exactly 90°, between 90° and 180°, or beyond a straight line?',
      'Use these boundaries for ' +
        quote(ref) +
        '. A quarter turn is 90° and a half turn is 180°. Acute is below a quarter, obtuse between a quarter and a half, reflex beyond a half.',
    ];
  }
  const graph = q.body.find((b) => b.b === 'bar' || b.b === 'line');
  if (graph && q.typeId !== 'r-conversion-graph') {
    const names = graph.labels.filter((t) => t && goal.toLowerCase().includes(t.toLowerCase()));
    return [
      'Read ' + quote(graph.title) + '. Which readings will answer ' + goalText + '?',
      (/\bnot\b|other than/i.test(goal) ? 'Leave out ' : 'Find ') +
        (names.length ? names.map(quote).join(' and ') : 'the labels you need') +
        '. Trace from each ' +
        (graph.b === 'bar' ? 'bar top' : 'point') +
        ' to ' +
        quote(graph.axis) +
        '.',
      'Each scale interval is ' +
        graph.step +
        '. ' +
        (graph.b === 'bar' && q.difficulty === 3
          ? 'Halfway between lines adds ' + graph.step / 2 + ' to the lower line. '
          : '') +
        (/\bnot\b|other than/i.test(goal)
          ? 'Add only the remaining bars.'
          : q.typeId === 'r-line-graph'
            ? q.difficulty === 1
              ? 'Read the height of that point using the units on the axis.'
              : q.difficulty === 2
                ? 'Subtract the smaller reading from the larger one.'
                : 'Find the highest and lowest points. Subtract the smaller reading from the larger.'
            : i.kind === 'choice' && i.pick === 2
              ? 'Subtract the value of one bar from the target. Find a different bar worth the remainder.'
              : /more|difference|increase|decrease|fewer/i.test(goal)
                ? 'Find the gap between the two readings by subtraction.'
                : /total|altogether/i.test(goal)
                  ? 'Add the requested readings.'
                  : 'Write each reading down with its label before you compare them.'),
    ];
  }
  const a = values[0] || clean[0] || goal;
  const b = values[1] || clean[1] || clean[0] || a;
  const specific = calculation(q, text, values, clean, goal);
  if (specific) return specific;
  // Archived questions from generators no longer present in this version.
  return [
    'Mark the unknown in ' + goalText + '.',
    'Draw and label ' + quote(a) + ' and ' + quote(b) + ' using the units printed in the problem.',
    'Check the units and try your value in ' + goalText + '.',
  ];
}
