import type { ItemQuestion } from '../gen/types';
type Steps = [string, string, string];

// Each entry targets the unknown in the printed question, never the stored answer.
const paper: Record<string, Steps> = {
  'rp-2024-3-22a': [
    'Which colour is known? Trace the rule from white to black.',
    'The 12 white beads form the input. The brackets tell you which operation comes first.',
    'Multiply 12 by 3, then add the four extra black beads once.',
  ],
  'rp-2024-3-22b': [
    'The 25 black beads are the output. Trace the bead rule backwards.',
    'The last step added four extra beads. Undo it before making equal groups.',
    'Subtract 4 from 25, then divide the rest by 3. Try your white count in the original rule.',
  ],
  'rp-2024-2-25': [
    'Read each row as a separate pair of a and b.',
    'In row one, triple 2. How much must you remove to leave 2?',
    'In row two, add 13 back to 2 before dividing by 3. Check each pair in 3 × b − a.',
  ],
  'rp-2024-2-11': [
    'Read the last heading as the size of one group. Each adult has one group.',
    'For A, split 20 children into groups of 4. Count the groups.',
    'For B, draw 3 groups of 8. Check each row by dividing children by adults.',
  ],
  'rp-2025-2-14': [
    'A tick marks a journey, not a mile. Read the distance on each heading.',
    'Count ticks down each route column. The two 4.3 mile journeys count separately.',
    'Multiply each distance by its tick count, then add the four distances for the week.',
  ],
  'rp-2025-3-10': [
    'Underline the animal and measurement in the first claim.',
    'Follow the animal row to the matching heading. Check the units before comparing.',
    'Test each statement separately. For a difference subtract the smaller measurement from the larger in the same units.',
  ],
  'rp-2026-2-04': [
    'The 468 children include Year 4. Which other years have counts?',
    'Combine 119, 118 and 117 to count everyone outside Year 4.',
    'Subtract that sum from 468. Add your result back to check the school total.',
  ],
  'rp-2024-3-23': [
    'Count flat faces, including those you cannot see. Start with opposite pairs on the cube.',
    'The prism has two pentagonal ends. Each edge of one end gives one side face.',
    'The pyramid has one triangular base. Add one triangular face for each base edge.',
  ],
};
export function reasoningTask(q: ItemQuestion, text: string, values: string[]): Steps | undefined {
  if (q.sourceId && paper[q.sourceId]) return paper[q.sourceId];
  const task = text.split('\n').at(-1)!;
  const [a, b, c] = values;
  if (q.typeId === 'r-equation') {
    if (/prime|square number/i.test(text))
      return [
        'Try one choice in place of y. Which number must pass the test?',
        'Add 4 to each choice before testing the result.',
        text.includes('prime')
          ? 'Check factors of each sum. A prime has exactly two positive factors.'
          : 'Compare each sum with the products 1 × 1, 2 × 2, 3 × 3 and so on.',
      ];
    const given = text.match(/^a = (−?\d+) and b = (−?\d+)/);
    if (given) {
      const expr = task.replace(/^What is the value of /, '').replace('?', '');
      const expanded = expr
        .replace(/ab/g, 'a × b')
        .replace(/(\d)([ab])/g, '$1 × $2')
        .replace(/a/g, given[1])
        .replace(/b/g, given[2]);
      return [
        'In “' + expr + '” both letters already have values. Which numbers replace them?',
        'Substitute ' +
          given[0] +
          '. Letters written side by side mean multiply. A number beside a letter multiplies it too.',
        'Write “' +
          expanded +
          '”. Do each multiplication first, then ' +
          (expr.includes('−')
            ? 'subtract in the written order, even if you cross zero.'
            : 'add the remaining terms.'),
      ];
    }
    if (!q.sourceId && q.difficulty === 2) {
      const equation = text.split('\n')[0];
      const term = equation.match(/(\d+)([a-z])/i);
      if (!term) return;
      const fixed = equation.split('=')[0].replace(term[0], '').match(/\d+/)?.[0];
      if (!fixed) return;
      return [
        'In “' + equation + '” isolate the term “' + term[0] + '” first.',
        (equation.includes('−') ? 'Add ' : 'Subtract ') + fixed + ' on both sides to undo the constant.',
        'Divide both sides by ' +
          term[1] +
          '. Replace “' +
          term[2] +
          '” with your value in the original equation to check.',
      ];
    }
    if (!q.sourceId && q.difficulty === 1) {
      const row = text.split('\n')[1];
      if (!row || !row.includes(text[0])) return;
      const count = row.split('=')[0].split(text[0]).length - 1;
      return [
        'In “' + row + '” every copy of the symbol has the same value.',
        row.includes('−')
          ? 'Find how much was removed in total by taking the difference between ' + a + ' and ' + b + '.'
          : 'Subtract the extra ' + a + ' from ' + b + ' to leave just the repeated symbols.',
        'Share the difference across ' + count + ' equal copies. Put the same value in every place to check.',
      ];
    }
  }
  if (q.typeId === 'r-formula' && !q.sourceId) {
    if (q.difficulty === 2) {
      const line = text.split('\n').find((x) => x.includes('='));
      if (!line) return;
      return [
        'Find the input in “' + task + '”. Which letter represents it?',
        'Read “' +
          line +
          '”. Replace the input letter with ' +
          values.at(-1) +
          '. A number next to a letter means multiply.',
        line.includes('−')
          ? 'Work out the product first. Subtract it from the starting amount in the formula.'
          : 'Multiply first, then add the fixed part of the formula. Check the unit requested.',
      ];
    }
    if (!a || !b || !c) return;
    const reverse = q.difficulty === 3;
    return [
      'Separate the fixed ' + a + ' from the ' + b + ' for each unit. Which amount appears only once?',
      reverse
        ? 'The total ' + c + ' includes the fixed part. Subtract ' + a + ' to leave only the repeated part.'
        : 'Make ' + c + ' equal groups of ' + b + '. Leave the fixed amount outside the groups.',
      reverse
        ? 'Divide the remainder by ' + b + '. Multiply back and add ' + a + ' to check against ' + c + '.'
        : 'Multiply ' + b + ' by ' + c + ', then add ' + a + ' just once.',
    ];
  }
  const table = q.body.find((x) => x.b === 'table');
  if (q.typeId === 'r-table' && table && !q.sourceId) {
    const { rows, head } = table;
    const missing = rows.find((r) => r.includes('?'));
    if (missing) {
      const known = missing[1] === '?' ? missing[2] : missing[1];
      return [
        'Find “' + missing[0] + '”. Which column has the gap?',
        'The total ' + missing[3] + ' includes both groups. One already has ' + known + '.',
        'Subtract ' +
          known +
          ' from ' +
          missing[3] +
          ' to find the missing ' +
          head[missing.indexOf('?')] +
          '. Add back to check.',
      ];
    }
    if (/most|fewest/i.test(task))
      return [
        'Compare whole rows, not just “' + head[1] + '”.',
        'Start with “' +
          rows[0][0] +
          '”. Add ' +
          rows[0][1] +
          ' and ' +
          rows[0][2] +
          '. Do this for each row.',
        'Choose the ' +
          (/most/i.test(task) ? 'largest' : 'smallest') +
          ' sum and read its label on the left.',
      ];
    const row = rows.find((r) => task.includes(r[0]));
    if (row)
      return [
        'Trace the “' + row[0] + '” row across the table.',
        '“Altogether” combines ' + head[1] + ' and ' + head[2] + ' in that row.',
        'Add ' + row[1] + ' and ' + row[2] + '. Check both numbers came from “' + row[0] + '”.',
      ];
    const j = head.findIndex((h, i) => i > 0 && task.toLowerCase().includes(h.toLowerCase()));
    if (j > 0)
      return [
        'Locate the “' + head[j] + '” column.',
        'Follow it down all four rows. Keep the other column covered.',
        'Add ' + rows.map((r) => r[j]).join(' + ') + '. Check you used each row once.',
      ];
  }
  if (q.typeId === 'r-coordinates') {
    if (/midpoint/i.test(text))
      return /not shown/i.test(text)
        ? [
            'M is only halfway from A to B. Draw an arrow from A to M.',
            'Count the sideways and vertical steps separately, keeping their directions.',
            'Repeat the same move from M to reach B. Check that M is halfway along both axes.',
          ]
        : [
            'Locate A and B. M is halfway along both axes.',
            'Find the halfway value between the two x readings. Repeat for y.',
            'Average each pair separately by adding and halving. Write the x average first.',
          ];
    if (/parallelogram/i.test(text))
      return [
        'Trace side BC of ABCD. Which opposite side must match it?',
        'Count the horizontal and vertical moves from B to C.',
        'Repeat those moves from A to find D. Check that DC also matches AB.',
      ];
    if (!/rectangle/i.test(text))
      return [
        'Locate the named points for “' + task + '”.',
        'Trace each point vertically to read x, then horizontally to read y.',
        'Write (x, y) in the order requested. Check signs against zero on each axis.',
      ];
  }
  if (q.typeId === 'r-shapes') {
    if (/radius|diameter/i.test(text)) {
      const diameter = /diameter/i.test(task);
      return [
        'Sketch the circle. Mark ' +
          a +
          (diameter ? ' from the centre to the rim.' : ' across the centre from rim to rim.'),
        'The centre splits a diameter into two equal radii. Which length do you need?',
        diameter
          ? 'Double ' + a + ' to span both halves. Keep the unit in centimetres.'
          : 'Halve ' + a + ' to get just one radius. Keep the unit in centimetres.',
      ];
    }
    if (/3-D|vertices|edges|faces|prism|pyramid|cube|cuboid/i.test(text)) {
      const shape =
        q.input.kind === 'choice'
          ? q.input.options[0]
          : (text.match(/does (?:an? )?(.+?) have/i)?.[1] ?? 'each solid');
      const feature = /faces/i.test(text)
        ? 'Count flat surfaces, including the hidden base.'
        : /vertices/i.test(text)
          ? 'Count corners, not the lines between them.'
          : 'Trace each line where two faces meet. Avoid counting shared lines twice.';
      return [
        'Sketch “' + shape + '” for “' + task + '”. Draw hidden lines as dashes.',
        feature + ' A prism has two matching ends. A pyramid has one base and a single apex.',
        /faces.*vertices/i.test(text)
          ? 'Check both the face count and the corner count for every option.'
          : 'For a prism count both ends and their connections. For a pyramid count the base, then the parts meeting at the top. Check the requested property again.',
      ];
    }
    {
      const first = q.input.kind === 'choice' ? q.input.options[0] : 'the named shape';
      const test = /symmetry/i.test(text)
        ? 'Imagine folding the shape. Count only lines where both halves match exactly, including diagonals that work.'
        : /parallel/i.test(text)
          ? 'Extend opposite sides in your sketch. Count pairs that stay the same distance apart.'
          : /triangle/i.test(text)
            ? 'Mark matching lengths. Equilateral means all three, isosceles has a matching pair and scalene has none.'
            : /right angles/i.test(text)
              ? 'Test each corner with a square corner of paper. Mark equal lengths separately.'
              : /equal sides/i.test(text)
                ? 'Mark sides guaranteed to be equal with matching ticks. Opposite equal pairs need not all match.'
                : 'Trace the outline once, marking each straight side. Compare the count to the number asked for.';
      return [
        'Sketch “' + first + '”. Which property does “' + task + '” ask you to check?',
        test,
        /always/i.test(text)
          ? 'Try drawing a different example of each shape. Reject any where the property can disappear.'
          : 'Compare your marks with every condition in “' +
            task +
            '”. Pay attention to the number of choices required.',
      ];
    }
  }
}
