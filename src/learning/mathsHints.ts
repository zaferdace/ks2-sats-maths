import type { ItemQuestion } from '../gen/types';

// Each method pairs a representation with a concrete next step. Use only visible
// labels from diagrams, never hidden values such as the height of an unlabelled bar.
const paths: Record<string, string> = {
  'digit-value':
    'Locate the named digit|Count places from the units column|Multiply the digit by the value of its column.',
  rounding:
    'Mark the rounding place|Check the digit immediately to its right|If that neighbour is 5 or more, round up. Replace lower whole-number places with zeros.',
  'round-large':
    'Find the two nearest multiples of the rounding unit|Imagine the halfway point between them|At the halfway point or above, use the higher multiple.',
  'number-line':
    'Read two labelled ticks|Count the gaps, not the marks|Divide the change in value by the number of gaps. Step towards the arrow.',
  negative:
    'Sketch a line with zero in the middle|Mark the starting value and the direction of travel|If you cross zero, split the journey there and count both stretches.',
  roman:
    'Break the numeral into groups|Look for a smaller symbol before a larger one|Use I=1, V=5, X=10, L=50, C=100, D=500 and M=1000. Subtract within a pair like IX.',
  'order-numbers':
    'Line up the decimal points|Fill empty decimal places with trailing zeros|Compare one column at a time, starting on the left.',
  'compare-signs':
    'Put both sides in the same form|Compare their sizes on a number line|The open side faces the larger value. Use = for matching values.',
  money:
    'Label each price and quantity|Use pence throughout to avoid mixing units|Find each subtotal first. For change, take the cost away from the amount paid.',
  multistep:
    'Separate the story into groups|Label each quantity as per group, group count or total|Work out one group total first. Check whether the question asks for a sum or a difference.',
  'missing-digits':
    'Line up the place-value columns|Find a column with just one unknown|Start with the units and carry or exchange before moving left.',
  remainders:
    'Decide what makes a complete group|Find the largest multiple that fits|For full groups ignore leftovers. To fit everyone, allow another group for leftovers.',
  inverse:
    'Draw arrows from start to finish|Start at the final value and reverse the last arrow|Undo addition with subtraction and multiplication with division.',
  'known-facts':
    'Compare the given fact with the new calculation|Identify which number changed and by what factor|Scale the result to match. For division, a larger divisor makes a smaller quotient.',
  factors:
    'Check whether you need factors, primes or multiples|Test divisibility by small numbers first|Factors leave no remainder. A prime has exactly two different factors.',
  lcm: 'Draw two repeating timelines|List the first few positive multiples of each interval|Find the earliest shared entry. Add it to the start time if a clock time is needed.',
  estimate:
    'Aim for a nearby easy calculation|Round the numbers to friendly multiples|Do the simpler calculation and compare the size with each option.',
  shaded:
    'Identify the whole grid|Count equal parts in the whole and then the shaded parts|Put the shaded count over the total. For a percentage, scale to 100.',
  'compare-fractions':
    'Find the benchmark fraction|Give both fractions a common denominator|Compare the new numerators. Check which side of the benchmark you need.',
  'mixed-numbers':
    'Count how many pieces make a whole|Group pieces by the denominator|Divide to find whole groups and leftovers, or multiply the wholes by the denominator and add spare pieces.',
  'order-fdp':
    'Put the values on one scale|Divide each numerator by its denominator and percentages by 100|Line up decimal points and compare from the left.',
  'true-false':
    'Check one row at a time|Convert both sides to the same units or form|Evaluate each side independently before reading the comparison sign.',
  'fraction-context':
    'Identify the amount that represents one whole|The denominator tells you how many equal groups to make|Divide the whole by the denominator, then take as many groups as the numerator says. Check for a remainder question.',
  'decimal-context':
    'Match the units first|Line up decimal points and fill gaps with zeros|For a total combine the amounts. For a difference count up from the smaller one.',
  fdp: 'Identify the form you must give|A fraction is a division. A percentage is out of 100|To turn a decimal into a percentage multiply by 100. Reverse that for the other direction.',
  'percent-context':
    'Label the original whole as 100%|Split the percentage into familiar chunks|Find 10% by dividing by 10 or 1% by dividing by 100. Combine the chunks.',
  recipe:
    'Line up people and ingredients in two rows|Find the amount per person|Divide by the original number of people, then multiply by the new number.',
  'ratio-share':
    'Draw one box per ratio part|If you know the total, count all the boxes|Divide the known amount by the boxes it covers. Multiply by the boxes requested.',
  'best-value':
    'Make the pack sizes comparable|Use the same currency unit throughout|Divide each price by the number in the pack. Compare the unit costs.',
  scale:
    'Label the map and real distances|Write what one map unit represents|Use the same multiplier for each pair. Reverse with division if finding the map distance.',
  formula:
    'Match the letters to the quantities|Substitute the known values using brackets|A number beside a letter means multiplication. Do that before addition.',
  equation:
    'Imagine balanced scales|Undo the outer addition or subtraction on both sides|Divide both sides by the coefficient once the letter term is alone.',
  'two-unknowns':
    'Draw a bar for the smaller quantity|Build the other bar using the relationship given|Remove any extra amount before dividing the total into equal parts.',
  pairs:
    'Try one pair at a time|Put each value into its own letter position|Multiply before adding, then compare with the given total.',
  sequence:
    'Look at neighbouring terms|Subtract the earlier term from the later one|If a term is missing between them, divide the difference by the number of jumps.',
  pattern:
    'Mark the first term as position 1|Count jumps, starting with zero jumps at position 1|Multiply the step by one less than the position. Then adjust the starting value.',
  convert:
    'Underline both units|Decide how many small units fit into one larger unit|Moving to a larger unit makes the number smaller, so divide. Multiply in the reverse direction.',
  'time-units':
    'Separate whole units and leftovers|Check the conversion before dividing|Use 24 hours per day and 60 minutes per hour. Keep a remainder in the smaller unit.',
  time: 'Draw a timeline with a missing point or interval|Split the journey at an exact hour|Count minutes to the hour, whole hours and remaining minutes. Regroup every 60 minutes.',
  scales:
    'Read two adjacent numbered marks|Count intervals between those marks|Divide the label difference by that count. Count on from the lower label.',
  'perimeter-area':
    'Distinguish the distance around from the space inside|Use equal or opposite sides to find missing lengths|Add boundary lengths for perimeter. For rectangular area multiply adjacent lengths.',
  'area-formula':
    'Find the base and perpendicular height|Ignore a sloping side when measuring height|Multiply base by height for a parallelogram. A triangle takes half that rectangle.',
  'area-squares':
    'Identify the area of one tile|Count complete tiles row by row|Pair partial tiles into whole squares before adding them.',
  volume:
    'Imagine equal layers inside the box|Multiply two known dimensions to find a layer area|Multiply by the third length for volume. If volume is given, divide it by the layer area.',
  cubes:
    'Separate the stacks|Count the hidden cubes supporting each top cube|Total one row of stacks at a time, then combine the rows.',
  'angles-line':
    'Trace the arms around the marked point|Identify a straight line or full turn|Subtract the known angles from 180° on a line or 360° around a point.',
  'angles-cross':
    'Trace each straight line through the crossing|Find pairs directly opposite each other|Opposite angles match. Neighbours on a straight line total 180°.',
  'angles-triangle':
    'Identify all three corners|Mark a right angle as 90° and check for equal sides|Subtract known angles from 180°. Divide any shared remainder between equal unknown angles.',
  'angles-polygon':
    'Count the sides of the polygon|Draw diagonals from one corner to form triangles|Each triangle contributes 180°. There are two fewer triangles than sides.',
  'regular-polygon':
    'Check where the marked angle sits|Exterior angles make one full turn|Divide 360° by the side count for one exterior angle. Its interior neighbour completes 180°.',
  'angle-types':
    'Picture a quarter turn and half turn|Compare each opening to 90° and 180°|Acute is below 90°, obtuse between 90° and 180°, reflex above 180° and below 360°.',
  shapes:
    'Sketch the solid or shape|Distinguish corners, edges and flat faces|Count the base first, then any matching top or single apex. Include hidden parts.',
  coordinates:
    'Read across before going up or down|Line up each point with the two axes|Corners on the same vertical line share x. Corners on the same horizontal line share y.',
  transform:
    'Mark the starting point and axes|For a slide, separate horizontal and vertical moves|Right adds to x and up adds to y. For reflection, match distances across the mirror line.',
  'bar-chart':
    'Match the category to its bar|Trace the top back to the scale|Read each needed height separately. Compare by subtraction or combine for a total.',
  'line-graph':
    'Match the requested labels to plotted points|Trace each point across to the numbered axis|For a change, compare the two readings. Count scale intervals carefully.',
  'conversion-graph':
    'Locate the starting unit on its axis|Trace from the given value to the conversion line|Turn through a right angle and read the other axis in the target unit.',
  'pie-chart':
    'Label the entire circle as the whole|Compare the sector to a quarter or half turn|A right angle covers one quarter. For other angles use the angle over 360°.',
  table:
    'Match the row and column headings|Separate total cells from parts|Use the intersection for a single reading. For a missing part, subtract known parts from the total.',
  mean: 'Count the values, including any missing one|Connect mean, total and count|Mean × count gives the total. Remove known values to recover a missing one.',
  'missing-boxes':
    'Read one equation at a time|Find the operation next to a missing value|Undo that operation and substitute back to check both sides match.',
  statements:
    'Read each claim separately|Notice any words like always or never|Try a small example and then look for a counterexample.',
  'complete-table':
    'Find a complete pair first|Compare two known cells in the same row or column|Apply the same scale factor to the matching quantities.',
  explain:
    'Identify the exact claim being made|Test the claim with a sketch or small example|Explain how your example supports or contradicts the claim. Include a calculation or comparison.',
  halfway:
    'Mark the endpoints on a line|Find the distance between the two values|Add half that distance to the smaller endpoint.',
};

export function mathsHints(q: ItemQuestion, text: string): [string, string, string] {
  const [plan, focus, step] = (
    paths[q.typeId.slice(2)] ??
    'Identify the unknown|Label the quantities|Sketch a bar for each amount and compare their sizes.'
  ).split('|');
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
      .match(
        /£?[−-]?\d[\d,]*(?:[.:/]\d+)?(?:%|°C?| (?:km|cm|mm|kg|g|m|litres|hours|minutes)\b)?|\b[MDCLXVI]{2,}\b/g,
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
        focus + '. Check ' + quote(values.join(' and ') || story.text) + '.',
        move[1] + ' Test ' + quote(i.options[0]) + ' first, then try the other two.',
      ];
  }
  const goalText = quote(goal);
  if (!q.sourceId && q.typeId === 'r-percent-context' && first && second) {
    const percent = values.find((x) => x.endsWith('%'));
    if (percent) {
      const total = quote(first);
      const up = /go up|increased/i.test(text);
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
  if (first && second && q.typeId === 'r-halfway' && values.length === 2)
    return [
      'Draw a line from ' + quote(first) + ' to ' + quote(second) + '. Mark the middle without calculating.',
      'What is the distance between ' +
        quote(first) +
        ' and ' +
        quote(second) +
        '? Divide that distance into two equal jumps.',
      'You can also use the mean. Work out (' + first + ' + ' + second + ') ÷ 2. Check both jumps are equal.',
    ];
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
      'Count the equal spaces from ' + quote(l.text) + ' to ' + quote(r.text) + '. Do not count both end marks.',
      'There are ' +
        Math.abs(r.at - l.at) +
        ' spaces between these labels. Divide the label difference by that count. Count from ' +
        quote(l.text) +
        ' towards the ' +
        (scale.b === 'scale' ? 'level.' : 'arrow.'),
    ];
  }
  const angles = q.body.find((b) => b.b === 'angles');
  if (angles) {
    const known = angles.labels.filter((t) => /\d/.test(t));
    const target = angles.labels.filter((t) => /[a-z]/i.test(t));
    const total = angles.shape === 'line' || angles.shape === 'triangle' ? 180 : 360;
    if (known.length && angles.shape !== 'cross')
      return [
        'Trace the ' +
          { line: 'straight line', point: 'full turn around the point', triangle: 'triangle', quad: 'four sides' }[
            angles.shape
          ] +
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
      'Find ' +
        (names.length ? names.map(quote).join(' and ') : 'the labels you need') +
        '. Trace from each ' +
        (graph.b === 'bar' ? 'bar top' : 'point') +
        ' to ' +
        quote(graph.axis) +
        '.',
      'Each scale interval is ' +
        graph.step +
        '. ' +
        (/more|difference|increase|decrease|fewer/i.test(goal)
          ? 'Find the gap between the two readings by subtraction.'
          : /total|altogether/i.test(goal)
            ? 'Add the requested readings.'
            : 'Write each reading down with its label before you compare them.'),
    ];
  }
  const a = values[0] || clean[0] || goal;
  const b = values[1] || clean[1] || clean[0] || a;
  const refs = [...new Set([...values, ...clean])].slice(0, 4);
  // Only expose an unevaluated operation on numbers already printed in the task.
  const op = q.explain?.match(/(?:^|[\s:])([0-9][\d,.]* [×÷+−] [0-9][\d,.]*) =/m)?.[1];
  const setup =
    op && op.split(/ [×÷+−] /).every((n) => values.includes(n)) && !['tf', 'choice', 'self'].includes(i.kind);
  const last = setup
    ? 'Try ' + quote(op) + ' on paper. '
    : refs.length
      ? 'Use ' + refs.map(quote).join(', ') + '. '
      : 'For ' + quote(goal) + ' — ';
  const check = /\b(left|remain\w*)\b/i.test(goal) ? ' Check what stays after the change.' : '';
  return [
    plan +
      '. ' +
      (refs.length && !goal.includes(a) ? 'Start from ' + quote(a) + '. ' : '') +
      'Your target is ' +
      quote(goal),
    focus + '. Focus on ' + quote(a) + (b !== a ? ' and ' + quote(b) : '') + '.',
    last + step + check,
  ];
}
