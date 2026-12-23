import type { ItemQuestion } from '../gen/types';
export type Steps = [string, string, string];
const number = (x: string) => Number(x.replace(/[,£]/g, '').replace('−', '-'));
export function calculation(
  q: ItemQuestion,
  text: string,
  v: string[],
  data: string[],
  goal: string,
): Steps | undefined {
  const [a, b, c, d, e] = v,
    level = q.difficulty;
  const table = q.body.find((x) => x.b === 'table');
  const ordered = q.input.kind === 'order' ? q.input.items.map((x) => x.replace(/[*_[\]]/g, '')) : data;
  const question = '“' + goal + '”';
  switch (q.typeId) {
    case 'r-known-facts': {
      if (!e) return;
      if (text.includes('÷')) {
        const factor = Math.round(number(c) / number(d));
        return [
          'Use the multiplication with product ' + c + '. Which factor is the divisor ' + e + '?',
          'Undo that multiplication. Cover the other factor and imagine sharing ' +
            c +
            ' into ' +
            e +
            ' equal groups.',
          factor === 1
            ? 'Read the other factor. Multiply it by ' + e + ' to check you get ' + c + '.'
            : 'The dividend changed from ' +
              c +
              ' to ' +
              d +
              '. Divide the other factor by ' +
              factor +
              ' too.',
        ];
      }
      const [old, next, unit] = a === d ? [b, e, a] : [a, d, b];
      const diff = number(next) - number(old);
      if (Math.abs(diff) === 1)
        return [
          'Compare ' + old + ' groups of ' + unit + ' with ' + next + ' groups. What stayed the same?',
          'Each group contains ' +
            unit +
            '. The new calculation needs one ' +
            (diff > 0 ? 'more' : 'fewer') +
            ' group.',
          (diff > 0 ? 'Add ' + unit + ' to ' : 'Subtract ' + unit + ' from ') +
            c +
            '. Check the result is ' +
            (diff > 0 ? 'larger' : 'smaller') +
            ' than before.',
        ];
      const scale = Math.round(Math.max(number(old), number(next)) / Math.min(number(old), number(next)));
      return [
        'Keep ' + unit + ' fixed. Compare ' + old + ' with ' + next + '.',
        'The changed factor is ' +
          scale +
          ' times ' +
          (diff > 0 ? 'as large.' : 'smaller. Apply that change to the product.'),
        (diff > 0 ? 'Multiply ' : 'Divide ') +
          c +
          ' by ' +
          scale +
          '. Check the place value of the first digit.',
      ];
    }
    case 'r-mean': {
      const entries = table ? table.rows.map((row) => row.at(-1)!) : v;
      if (level === 2 && !table) {
        const known = entries.slice(1),
          count = known.length + 1;
        return [
          'The mean ' + a + ' includes the missing value too. Count all ' + count + ' entries.',
          'Recover the full total with ' +
            count +
            ' × ' +
            a +
            '. Add the known entries separately: ' +
            known.join(' + ') +
            '.',
          'Subtract the known sum from the full total. Include the missing value when you check the average.',
        ];
      }
      return [
        table
          ? 'Use every entry under “' + table.head.at(-1) + '”. Keep repeated values.'
          : 'Imagine sharing the total equally among ' +
            entries.length +
            ' entries. Count repeats separately.',
        'Add every entry once: ' + entries.join(' + ') + '.',
        'Divide the sum by ' +
          entries.length +
          '. Check the mean lies between the lowest and highest readings.',
      ];
    }
    case 'r-order-numbers':
    case 'r-order-fdp': {
      const neg = ordered.filter((x) => /[−-]/.test(x));
      const direction = /largest|greatest|descending/i.test(text) ? 'largest' : 'smallest';
      const first =
        'Start with the ' +
        direction +
        '. Compare “' +
        ordered[0] +
        '” and “' +
        ordered[1] +
        '” on a number line.';
      if (neg.length)
        return [
          first,
          'Mark zero. Place ' +
            neg.join(' and ') +
            ' to its left. A larger distance left means a smaller number.',
          'For two negatives, the one farther from zero is smaller. Read ' +
            (direction === 'smallest' ? 'left to right' : 'right to left') +
            ' and include any positive numbers too.',
        ];
      return [
        first,
        q.typeId === 'r-order-fdp'
          ? 'Turn each fraction into a division and each percentage into hundredths before comparing ' +
            ordered.join(', ') +
            '.'
          : 'Align the units in ' + ordered.join(', ') + '. Add trailing zeros only after the decimal point.',
        'Compare the first place where the digits differ. Move the ' +
          direction +
          ' card first and repeat with those left.',
      ];
    }
    case 'r-time-units': {
      const nums = text.match(/\d+(?: \d+\/\d+|\/\d+)?/g) ?? [];
      const [n, m, k] = nums;
      if (/every day/i.test(text) && /weeks?/i.test(text))
        return [
          'The ' + n + ' minutes are for one day. How many days are in ' + m + ' weeks?',
          'Use 7 days per week. Multiply ' + m + ' × 7 × ' + n + ' to find total minutes.',
          'Divide the minutes by 60. Write the quotient as hours and the remainder as minutes.',
        ];
      const [big, small, size] = /year|month/i.test(text)
        ? ['year', 'months', 12]
        : /week/i.test(text)
          ? ['week', 'days', 7]
          : /day/i.test(text)
            ? ['day', 'hours', 24]
            : /second/i.test(text)
              ? ['minute', 'seconds', 60]
              : ['hour', 'minutes', 60];
      const fact = 'One ' + big + ' holds ' + size + ' ' + small + '.';
      if (level === 1)
        return [
          'Start with ' + n + '. Are you splitting a large unit into smaller units?',
          fact + ' For a fraction, split one ' + big + ' into equal parts first.',
          'Multiply ' +
            n +
            ' by ' +
            size +
            ' to count ' +
            small +
            '. Keep any whole and fractional parts together.',
        ];
      if (level === 2)
        return [
          'How many complete ' + big + 's fit into ' + n + ' ' + small + '?',
          fact + ' Count whole groups of ' + size + '.',
          'Divide ' +
            n +
            ' by ' +
            size +
            '. The remainder is the spare ' +
            small +
            ' and must be below ' +
            size +
            '.',
        ];
      return [
        'Compare both times in ' + small + '. ' + fact,
        'Convert the mixed amount using ' + n + ' × ' + size + ' + ' + m + '.',
        'Compare your result with ' + k + ' ' + small + '. Subtract the smaller amount from the larger.',
      ];
    }
    case 'r-remainders': {
      const group = b || (/weeks/i.test(text) ? '7' : '');
      if (!group) return;
      return [
        'What does one group of ' + group + ' represent in ' + question + '?',
        'Find the biggest multiple of ' + group + ' that fits into ' + a + '. How many groups did you make?',
        level === 3
          ? 'Subtract that multiple from ' + a + '. Report only the leftover amount, less than ' + group + '.'
          : level === 2
            ? 'Use only complete groups. Check that one more group of ' + group + ' would exceed ' + a + '.'
            : 'If anything remains after dividing ' +
              a +
              ' by ' +
              group +
              ', include one more group to fit it all.',
      ];
    }
    case 'r-angles-polygon': {
      if (/turns through/i.test(text))
        return [
          'One lap makes a full turn. How far does each corner turn you?',
          'Mark one ' + a + ' turn for each corner until the turns make 360°.',
          'Divide 360° by ' + a + '. There is one side for every corner.',
        ];
      if (/parallelogram|rhombus/i.test(text))
        return [
          'Mark ' + a + ' and the opposite angle. They are equal.',
          'The adjacent pair makes 180°. Subtract ' + a + ' from 180°.',
          'Compare the two sizes and take the ' + (/smallest/i.test(text) ? 'smaller' : 'larger') + ' one.',
        ];
      if (/Every angle/i.test(text))
        return [
          'Each corner contributes ' + a + ' to ' + b + '.',
          'Sketch equal parts in the total angle sum. Each part is one corner.',
          'Divide ' + b + ' by ' + a + ' to count the sides.',
        ];
      if (/two right angles/i.test(text))
        return [
          'A quadrilateral has 360° inside. Two corners are square.',
          'Combine two lots of 90° with ' + a + '.',
          'Subtract the three known angles from 360° for the fourth corner.',
        ];
      if (/angles inside .*add up to \d/i.test(text))
        return [
          'The ' + a + ' is the whole angle sum. Which corners are missing?',
          'Add only the known corners: ' + v.slice(1).join(' + ') + '.',
          'Subtract their sum from ' +
            a +
            '. ' +
            (/two angles are equal/i.test(text)
              ? 'Halve the remainder for one equal angle.'
              : 'The remainder belongs to the last corner.'),
        ];
      if (/triangles/.test(text))
        return [
          'The ' + a + ' sides enclose ' + b + ' triangles.',
          'Each triangle contributes 180° to the inside angles.',
          'Multiply ' + b + ' by 180°. Check your triangle count is two fewer than the side count.',
        ];
      const shape = text.match(/regular (\w+)|square|equilateral triangle/i)?.[0];
      if (shape)
        return [
          'Sketch the ' + shape + ' and count its sides.',
          'Share a full turn of 360° equally between the corners. That gives one outside turn.',
          'Subtract one outside turn from 180° to get one inside angle.',
        ];
      break;
    }
    case 'r-angles-triangle':
      if (!q.body.some((x) => x.b === 'angles'))
        return [
          'All three angles together make 180°. Mark the given ' + a + '.',
          /each|both/.test(text.split('.')[0])
            ? 'The same ' + a + ' appears twice. Add both copies.'
            : 'Subtract ' + a + ' from 180°. How is the remaining angle shared?',
          /twice/.test(text)
            ? 'Draw one part and two parts. Divide the remainder by three for the smaller angle.'
            : /third angle/.test(text)
              ? 'Subtract two lots of ' + a + ' from 180° for the third angle.'
              : 'Share the remainder equally between the two unknown angles.',
        ];
      break;
    case 'r-perimeter-area': {
      const l = q.body.find((x) => x.b === 'lshape'),
        area = /area/i.test(l ? text : goal);
      if (l)
        return [
          'Trace the L shape. You need the ' + (area ? 'surface inside' : 'distance round the edge') + '.',
          'Use opposite lengths to label missing sides. Subtract each shorter length from the full length in the same direction. Look at ' +
            l.labels.filter(Boolean).join(', ') +
            '.',
          area
            ? 'Split the L into two rectangles without overlap. Multiply each length by its width and add the two areas.'
            : 'Add all six edges, including both edges of the notch. Check against twice the full width plus twice the full height.',
        ];
      const square = /square/i.test(text);
      if (level === 2) {
        const givenArea = /area of/i.test(text);
        return [
          'You know the ' +
            (givenArea ? 'area' : 'perimeter') +
            ' is ' +
            a +
            '. Find the missing side first.',
          square
            ? givenArea
              ? 'Which length times itself gives ' + a + ' square units?'
              : 'Divide ' + a + ' by 4 for one equal side.'
            : givenArea
              ? 'Divide ' + a + ' by the known side ' + b + '.'
              : 'Halve ' + a + ' for a length and a width together. Take away ' + b + '.',
          area
            ? 'Multiply the two side lengths for area. Keep the units squared.'
            : /perimeter/i.test(goal)
              ? 'Add all four sides to find the perimeter.'
              : 'Check the missing length by adding all four sides to recover ' + a + '.',
        ];
      }
      return [
        'Trace the boundary labelled ' + data.join(', ') + '. Which lengths repeat?',
        square
          ? 'Each of the four sides has the same length.'
          : 'Opposite sides match. Mark each pair before adding.',
        area
          ? 'Multiply the two perpendicular lengths. Count square units.'
          : square
            ? 'Multiply the labelled length by four.'
            : 'Double the sum of one length and one width.',
      ];
    }
    case 'r-rounding':
    case 'r-round-large': {
      if (/could be|could have|round to |rounded to .* is/i.test(text))
        return [
          'Find the target and rounding unit in ' + question + '.',
          'Mark half a rounding unit below and above the target. The lower boundary rounds up to it.',
          'Include the lower boundary but exclude the upper one. The largest whole number is one below the upper boundary.',
        ];
      return [
        'Locate the place named in ' + question + ' on ' + a + '.',
        'Check the next digit to the right. If it is 5 or more, increase the kept digit by one.',
        /one decimal place/i.test(text)
          ? 'Write exactly one digit after the decimal point, even when it is zero.'
          : 'Keep the place value of the rounded digit. Replace discarded whole-number digits with zeros.',
      ];
    }
    case 'r-best-value':
      if (table) {
        const units = table.rows.map((row) => row[0]);
        return [
          'Compare equal quantities of ' + units.join(', ') + '. A cheaper pack can contain less.',
          (/kg/.test(units.join())
            ? 'Convert kilograms to grams first. '
            : /litre/.test(units.join())
              ? 'Convert litres to millilitres first. '
              : '') +
            'Use pence for every price. Start with ' +
            table.rows[0].join(' at ') +
            '.',
          'Divide each price by its quantity in the same units. Compare the costs per unit, checking for a tie.',
        ];
      }
      break;
    case 'r-regular-polygon': {
      const poly = q.body.find((x) => x.b === 'polygon');
      if (!poly) break;
      const exterior = poly.mark === 'exterior';
      return [
        'Mark the ' +
          poly.sides +
          ' equal corners. Is the requested angle inside the shape or on an extended line?',
        /triangles/.test(text)
          ? 'Multiply ' +
            a +
            ' triangles by 180° for the sum. Divide by ' +
            poly.sides +
            ' to get one inside angle.'
          : /add up/.test(text)
            ? 'Divide the total ' + a + ' by ' + poly.sides + ' equal angles.'
            : 'Identify the inside angle ' + a + ' beside the extended side.',
        exterior
          ? 'A straight line totals 180°. Subtract the inside angle from 180° for the outside turn.'
          : 'Check that multiplying one inside angle by ' + poly.sides + ' gives the full inside sum.',
      ];
    }
    case 'r-estimate': {
      const op = text.match(/[+×÷−]/)?.[0] ?? '';
      return [
        'You need a nearby value for ' + a + ' ' + op + ' ' + b + ', not an exact result.',
        op === '÷'
          ? 'Pick a nearby multiple of ' + b + ' that divides easily.'
          : 'Round ' + a + ' and ' + b + ' to easy numbers with a similar size.',
        'Keep the ' +
          op +
          ' operation. Compare the estimate to the options, watching for a tenfold difference.',
      ];
    }
    case 'r-missing-boxes': {
      const equations = text.split('\n').filter((x) => x.includes('='));
      const first = equations[0] || text;
      return [
        'Start with “' + first + '”. Which part must be found before the letter?',
        /\(/.test(first)
          ? 'Treat the bracket as one box. Undo the operation outside it first.'
          : /÷\s*[A-C]/.test(first)
            ? 'The divisor is missing. Divide the starting amount by the result.'
            : /^[A-C]\s*÷/.test(first)
              ? 'The number being shared is missing. Multiply the answer by the divisor.'
              : /×/.test(first)
                ? 'For a missing factor divide the product by the known factor.'
                : 'Undo the operation beside the box. Reverse addition with subtraction and subtraction with addition.',
        'For “' +
          (equations.at(-1) || first) +
          '” undo any outside addition or subtraction before finding a missing factor. Put the values back to check both sides.',
      ];
    }
    case 'r-money':
    case 'r-multistep':
    case 'r-inverse': {
      // The generators supply a worked calculation for each distinct story. Turn its
      // operands into a plan with lettered intermediate steps, never copy the results.
      const working = (q.explain ?? '').split('Check:')[0].replaceAll('*', '');
      const equations = [
        ...working.matchAll(
          /(£?[\d,]+(?:\.\d+)?p?) ([÷×+−]) (£?[\d,]+(?:\.\d+)?p?) = (£?[\d,]+(?:\.\d+)?p?)/g,
        ),
      ];
      if (!equations.length) break;
      const refs = new Map<string, string>();
      const steps = equations.map(([, left, op, right, result], index) => {
        const letter = String.fromCharCode(65 + index);
        const expression = (refs.get(left) ?? left) + ' ' + op + ' ' + (refs.get(right) ?? right);
        refs.set(result, letter);
        return letter + ' = ' + expression;
      });
      const cue =
        q.typeId === 'r-inverse'
          ? 'Work backwards. What was the last change before the final amount?'
          : q.typeId === 'r-money'
            ? 'Match each price to its quantity. Put pounds and pence in the same unit.'
            : 'Sketch the groups. Separate the amount per group from the number of groups.';
      const meanings: Record<string, string> = {
        '+': 'combine the two amounts',
        '−': 'take the second amount away from the first',
        '×': 'count equal lots',
        '÷': 'split into equal groups',
      };
      return [
        cue + ' ' + question,
        'First ' + meanings[equations[0][2]] + '. Write “' + steps[0] + '”. Label A with its unit.',
        steps.length === 1
          ? 'Check A by reversing the ' +
            equations[0][2] +
            ' operation. ' +
            (q.typeId === 'r-money'
              ? 'Write pence as two digits after the decimal point for a price in pounds.'
              : 'What does A measure in ' + question + '?')
          : 'Use each letter for the amount you found. Continue with ' +
            steps.slice(1).join(', then ') +
            '. What does the final amount measure?',
      ];
    }
    case 'r-factors': {
      const test = /prime/i.test(text)
        ? 'Try dividing by small primes. A single extra factor rules a number out. Remember 1 is not prime.'
        : /cube/i.test(text)
          ? 'List products of three identical whole numbers, starting with 1 × 1 × 1.'
          : /square/i.test(text)
            ? 'Build a list of whole numbers times themselves.'
            : /multiple/i.test(text)
              ? 'Divide a candidate by ' + a + '. Only exact divisions count.'
              : 'Divide ' + v.join(' and ') + ' by each candidate. Each division must be exact.';
      return [
        'Test “' + data[0] + '” against ' + question + '.',
        test,
        'Use the same test on “' + data[1] + '”. Keep a tally of the choices that pass before selecting.',
      ];
    }
    case 'r-missing-digits': {
      const col = q.body.find((x) => x.b === 'column');
      if (!col) break;
      return [
        'Align the units in ' +
          col.rows.join(' ' + col.op + ' ') +
          '. Match the final digit of ' +
          col.total +
          '.',
        col.op === '×'
          ? 'Try each possible units digit with the multiplier ' +
            col.rows[1] +
            '. Carry any tens into the next product.'
          : col.op === '−'
            ? 'If the upper digit is too small, exchange a ten and reduce the next column by one.'
            : 'Check whether the units sum reaches ten. Carry that extra ten into the middle column.',
        'Replace each letter and ' +
          (col.op === '−'
            ? 'add the difference back to the lower number.'
            : 'repeat the calculation. Every column must match ' + col.total + '.'),
      ];
    }
    case 'r-sequence': {
      if (q.input.kind !== 'number' || !q.input.tokens) break;
      const ticks = q.input.tokens.flatMap((x, i) => (x === null ? [] : [{ x, i }]));
      if (ticks.length < 2) break;
      const [l, r] = ticks;
      return [
        'Mark ' +
          l.x +
          ' and ' +
          r.x +
          '. Count the jumps between these positions, including jumps into blanks.',
        'Work out (' + r.x + ' − ' + l.x + ') ÷ ' + (r.i - l.i) + ' for one signed step.',
        'Move right by adding the step or left by subtracting it. Check the next printed number in “' +
          q.input.tokens.map((x) => x ?? '□').join(', ') +
          '”.',
      ];
    }
    case 'r-pattern':
      return level === 3
        ? [
            'Start with ' + a + ' and ' + b + '. Which step repeats?',
            'Check the gap again from ' + b + ' to ' + c + '.',
            'For each option, subtract the first term. Does the difference represent a whole number of forward jumps?',
          ]
        : [
            'Identify the starting value in “' + text.split('.')[0] + '”.',
            'The first position has zero jumps. Subtract one from the requested position in ' +
              question +
              '.',
            'Multiply the jump count by the change per step. ' +
              (/down|less|decrease/i.test(text)
                ? 'Take that amount from the start.'
                : 'Add that amount to the start.'),
          ];
    case 'r-pairs': {
      const rule = text.split('\n').find((l) => l.includes('=')) || text;
      return [
        'In “' + rule + '” mark the coefficient beside each letter.',
        'Try the smallest allowed a. Subtract its contribution from the right-hand side before dividing by the coefficient of b.',
        level === 3
          ? 'Increase a one step at a time. Count only whole positive b values and stop when b can no longer be positive.'
          : 'Substitute both values of each proposed pair into ' + rule + '. Multiply before adding.',
      ];
    }
    case 'r-two-unknowns': {
      const times = /times|×/.test(text);
      return [
        'Represent the smaller quantity by one box. Label the two amounts using “' +
          text.split('\n')[0] +
          '”.',
        times
          ? 'Draw the larger amount as copies of that box. Include the original box in the total.'
          : 'Take the stated difference away from the total. The two remaining amounts now match.',
        times
          ? 'Divide the combined total by the count of boxes. Multiply one share to find the larger amount.'
          : 'Halve what remains for the smaller amount. Restore the difference for the larger amount.',
      ];
    }
    case 'r-roman': {
      const numerals = text.match(/\b[MDCLXVI]+\b/g) ?? [];
      return [
        'Split ' + (numerals.join(' and ') || a) + ' into thousands, hundreds, tens and units.',
        'Use M = 1,000, D = 500, C = 100, L = 50, X = 10, V = 5 and I = 1. A smaller symbol before a larger one means subtract.',
        level === 3
          ? 'Convert both dates separately. Take the earlier year away from the later year.'
          : 'Group subtracting pairs first. Add the groups and remaining symbols for ' +
            (numerals[0] || a) +
            '.',
      ];
    }
    case 'r-recipe': {
      const ingredient = table?.rows.find((r) => goal.toLowerCase().includes(r[0].toLowerCase()));
      return [
        'Compare the batch for ' + a + ' with ' + question + '.',
        table
          ? 'Find ' +
            (ingredient?.join(' — ') || 'the requested ingredient in the table') +
            '. Divide its amount by ' +
            a +
            ' for one item.'
          : 'Share ' + b + ' between ' + a + ' to find the amount for one.',
        'Scale that single portion to ' + (table ? b : c) + '. Use the same ingredient unit throughout.',
      ];
    }
    case 'r-scale': {
      if (level === 1)
        return [
          'Compare the original and enlarged lengths in ' + question + '.',
          'The scale factor multiplies a length, not an area. Mark the original and new measurements among ' +
            v.join(', ') +
            '.',
          /what is the scale factor/i.test(text)
            ? 'Divide the enlarged length by the original length. The factor has no unit.'
            : /original/i.test(goal)
              ? 'Divide the new length by the enlargement factor.'
              : 'Multiply the requested original side by the enlargement factor.',
        ];
      return [
        'Write the scale pair ' + a + ' to ' + b + ' in two columns.',
        'Place ' + c + ' under the matching heading. Which direction takes you to ' + question + '?',
        level === 3
          ? 'Scale up in the same units first. For centimetres to metres divide by 100, and for metres to centimetres multiply by 100.'
          : 'From map to real multiply by the distance for one map unit. From real to map divide by that distance.',
      ];
    }
    case 'r-ratio-share': {
      const ratio = text.match(/(\d+)\s*:\s*(\d+)/);
      if (ratio && level > 1)
        return [
          'Draw ' + ratio[1] + ' boxes beside ' + ratio[2] + ' boxes. Label the groups in the order named.',
          'Find the total in “' +
            text.split('\n')[0] +
            '”. Divide it by (' +
            ratio[1] +
            ' + ' +
            ratio[2] +
            ') to get one share.',
          level === 3
            ? 'Subtract the smaller box count from the larger. Multiply that difference by one share.'
            : 'Count only the boxes for ' + question + '. Multiply that count by one share.',
        ];
      return [
        'Draw the repeating group described by “' + text.split('.')[0] + '”.',
        'Match ' +
          c +
          ' to the correct part of the group. Divide by the matching count to find the number of groups.',
        'Scale the other part by that many groups. ' +
          (/altogether/i.test(goal)
            ? 'Add both parts for the combined amount.'
            : 'Report only the missing part.'),
      ];
    }
    case 'r-volume': {
      const dims = data.filter((x) => /cm|mm| m/.test(x));
      if (level === 2)
        return [
          'The ' + a + ' measures all three dimensions together.',
          'Multiply the known lengths ' + b + ' and ' + c + ' to get the area of one layer.',
          'Divide the volume by that layer area to find the missing length.',
        ];
      if (d && !/added|fill the tank/i.test(goal))
        return [
          'Trace the tank base, ' + a + ' by ' + b + '.',
          'The water reaches ' + d + '. Do not use the whole tank height ' + c + '.',
          'Multiply the base area by the depth of the water. Express the volume in cubic centimetres.',
        ];
      if (d)
        return [
          'A layer of water covers ' + a + ' by ' + b + '.',
          'The water already reaches ' + d + '. Subtract that depth from ' + c + ' for the empty height.',
          'Multiply the base area by the empty height to find how much to add.',
        ];
      return [
        'Build a base layer from the measured edges ' + dims.join(', ') + '.',
        'Multiply length by width, then multiply by height for the whole cuboid.',
        level === 1
          ? 'Check you used three perpendicular lengths and give the answer in cubic units.'
          : 'For “' +
            text.split('\n')[0] +
            '” split the full volume into equal parts and keep only the stated fraction.',
      ];
    }
    case 'r-cubes':
      return [
        'Sketch a top view for ' + question + '. Count hidden cubes beneath higher ones.',
        level === 1
          ? 'Count cubes along two edges of the base. Multiply to count a single layer.'
          : 'Count cubes in each vertical stack. Add the stack totals row by row.',
        level === 3
          ? 'The finished cuboid holds ' + a + ' × ' + b + ' × ' + c + ' cubes. Subtract those already there.'
          : level === 1
            ? 'Multiply one layer by the number of layers. Each centimetre cube counts once.'
            : 'Check the row totals cover every stack once. Each cube contributes one cubic centimetre.',
      ];
    case 'r-area-squares': {
      const grid = q.body.find((x) => x.b === 'grid');
      if (!grid) break;
      return [
        'Use the ' + grid.cols + ' by ' + grid.rows + ' grid. Count spaces between lines, not grid lines.',
        /triangle/i.test(text)
          ? 'Find the base and perpendicular height in squares. A matching rectangle holds two such triangles.'
          : 'Count whole shaded squares row by row. Join matching partial squares into whole ones.',
        /triangle/i.test(text)
          ? 'Multiply base by perpendicular height and halve the product. Use square centimetres.'
          : 'Find the area of one square from its side length. Multiply by the number of shaded squares.',
      ];
    }
    case 'r-area-formula':
      return [
        'Mark the base and perpendicular height in ' + question + '.',
        'Use the height at right angles, not a sloping side. Make a rectangle with those measurements.',
        /triangle/i.test(text)
          ? 'Halve the base × height product because the triangle fills half the rectangle.'
          : 'Slide the end triangle across to make a rectangle. Multiply base by perpendicular height.',
      ];
    case 'r-angles-cross':
      return [
        'Trace each straight line through the crossing. Mark the given ' +
          data.filter((x) => /\d/.test(x)).join(' and ') +
          '.',
        'Opposite angles match. Decide which labelled angle is opposite the given one.',
        'A half turn totals 180°. Subtract the known angles on one side of a line to get the remaining angle there.',
      ];
    case 'r-pie-chart':
      return [
        'Match ' + question + ' to the sector label. The full circle represents ' + a + '.',
        'A square corner is 90°. Read the chosen angle, subtracting the other angles from 360° if needed.',
        'Write the sector angle over 360°. Multiply that fraction by ' + a + ' to count children.',
      ];
    case 'r-time': {
      if (table) {
        const rows = table.rows.filter((row) => text.includes(row[0]));
        return [
          'Locate ' +
            (rows.map((row) => row[0]).join(' and ') || 'the requested stops') +
            ' in the timetable.',
          /wait|miss/i.test(text)
            ? 'Stay on the same stop row. Compare the arrival time with the first service you can catch.'
            : 'Stay in one service column when tracing a journey between stops.',
          'For ' +
            question +
            ' count minutes to the next hour, then any whole hours and remaining minutes. Use 60 minutes per hour.',
        ];
      }
      return [
        'Mark ' + a + ' on a timeline. Which end is known in ' + question + '?',
        /leave|latest|what time did|what time was/i.test(goal)
          ? 'If the finish is given, work backwards by the duration. Cross each hour in steps of 60 minutes.'
          : level === 2
            ? 'Count forward from the earlier clock reading to the later one, stopping at whole hours.'
            : 'Move along the timeline by the stated duration. Move forward from a start and back from a finish.',
        'Check whether ' +
          question +
          ' needs elapsed minutes or a clock time. Never count an hour as 100 minutes.',
      ];
    }
    case 'r-transform':
      return [
        'Sketch the starting point in “' + text.split('.')[0] + '”. Write x first.',
        /reflect/i.test(text)
          ? 'Draw a perpendicular to the mirror line. Count squares to that line and travel the same distance beyond it.'
          : 'Record each horizontal move as a change to x and each vertical move as a change to y.',
        /reflect/i.test(text)
          ? 'Across the y-axis change the sign of x. Across the x-axis change the sign of y. Use each new point for the next reflection.'
          : 'Right and up add. Left and down subtract. Check the net move in each direction against the grid.',
      ];
    case 'r-digit-value':
      return [
        'Locate the digit ' + a + ' in ' + b + '.',
        'Count from the units place. Each step left multiplies the place value by ten and each step right divides by ten.',
        'Multiply ' + a + ' by the value of that column. Include zeros needed to keep it in place.',
      ];
    case 'r-negative':
      return [
        'Mark the start at ' + a + ' on a number line.',
        'Move ' +
          b +
          ' steps ' +
          (/colder|fall|drop|down|below/i.test(text) ? 'left for a decrease.' : 'right for an increase.'),
        'Split a move across zero into two sections. Check the final sign against ' + question + '.',
      ];
    case 'r-lcm':
      return [
        'Sketch two repeating timelines for “' + text.split('.')[0] + '”.',
        'List multiples of each interval in the same units. Ignore the shared start.',
        'Find the first time the lists meet. ' +
          (/what time/i.test(goal)
            ? 'Add that interval to the clock time.'
            : 'Give the elapsed interval requested in ' + question + '.'),
      ];
    case 'r-compare-signs':
    case 'r-statements':
    case 'r-true-false': {
      const row = data[0] || text;
      return [
        'Read “' + row + '”. Separate the quantities being compared.',
        /multiple|factor/i.test(text + row)
          ? 'Test divisibility on the first number itself. For a claim about every multiple, one exception is enough.'
          : /fraction|%|\//i.test(row + text)
            ? 'Use a common denominator or convert both sides to decimals. A percentage means that many hundredths.'
            : 'Work out each side separately. Use the same units before comparing.',
        q.typeId === 'r-compare-signs'
          ? 'The open side faces the greater value. Choose = only when both amounts match.'
          : 'Check each claim separately. ' +
            (data[1]
              ? 'For “' + data[1] + '” test every part before deciding.'
              : 'Try a counterexample before accepting a claim about every case.'),
      ];
    }
    case 'r-compare-fractions':
      return [
        a
          ? 'Mark the benchmark ' + a + '. How does “' + ordered[0] + '” compare?'
          : 'Compare ' + ordered.join(', ') + ' in equal-sized pieces.',
        'Give the fractions a common denominator. Multiply the top and bottom of each by the same factor.',
        level === 3
          ? 'Arrange by the new numerators, least first. Move the original fractions in that order.'
          : /equivalent/i.test(text)
            ? 'Look for an equal numerator after converting.'
            : 'Compare the new tops with the benchmark. Remember equality is neither less nor greater.',
      ];
    case 'r-mixed-numbers':
      return [
        'What size pieces are used in “' + text.split('\n')[0] + '”?',
        /improper/i.test(text)
          ? 'Count one denominator’s worth of pieces for every whole, then add the spare pieces.'
          : 'Count the pieces needed altogether. For repeated lengths multiply the top by the number of lengths first.',
        /improper/i.test(text)
          ? 'Use the total piece count as numerator. Keep the original denominator.'
          : 'Divide the piece count by the number per whole. Write the remainder over that number and simplify.',
      ];
    case 'r-fdp':
      return [
        'Find the starting value ' + a + ' and name the form requested in ' + question + '.',
        a?.includes('%')
          ? 'Put ' + a + ' over 100 without the percent sign.'
          : a?.includes('/')
            ? 'Divide the top by the bottom to find its decimal value.'
            : 'Count digits after the point in ' +
              a +
              '. One means tenths, two means hundredths and three means thousandths.',
        /as a percentage/i.test(text)
          ? 'Multiply the decimal by 100 for the percentage.'
          : /fraction/i.test(text)
            ? 'Write the decimal using its place-value denominator and cancel common factors.'
            : 'Compare using the same place values, including zeros just after the point.',
      ];
    case 'r-decimal-context':
      return [
        'Label the amounts ' + a + ' and ' + b + '. Are both in the same unit?',
        'Line up their decimal points and fill any empty decimal places with zeros.',
        /difference|heavier|longer|more .* than|left|shorter|less|remain|further|taller/i.test(goal)
          ? 'Find the gap by subtraction. Check the difference by adding back.'
          : 'Combine the amounts for ' + question + '. Keep the decimal point under the others.',
      ];
    case 'r-coordinates':
      return [
        'Sketch the missing corner for ' + question + '.',
        'Trace vertically from the corner above or below the gap. They share the same x.',
        'Read y from the corner level with the gap. Write (x, y) and check both opposite sides match.',
      ];
    case 'r-conversion-graph':
      return [
        'Identify the starting unit in ' + question + '.',
        'Locate ' + a + ' on its own axis. Follow a grid line to the conversion line.',
        'Turn through a right angle at the line and read the other axis. Count the spaces between its numbered marks.',
      ];
    case 'r-convert': {
      if (/miles/i.test(text)) {
        const toMiles = /miles/i.test(goal);
        return [
          'Pair 5 miles with 8 kilometres. Which unit is needed for ' + question + '?',
          toMiles
            ? 'Divide ' + a + ' by 8 to count the sections.'
            : 'Divide ' + c + ' by 5 to count the sections.',
          toMiles
            ? 'Multiply the section count by 5 for miles.'
            : 'Multiply the section count by 8 for kilometres.',
        ];
      }
      if (/inch/i.test(text))
        return [
          'Count ' + a + ' equal one-inch lengths.',
          'Each inch is about 2.5 cm. Split 2.5 into two and a half.',
          'Double ' + a + ' and add half of ' + a + ' to estimate the centimetres.',
        ];
      const factor = /kilomet|kilogram|litre|\bkg\b|\bkm\b|\bml\b/i.test(text)
        ? 1000
        : /millimet|\bmm\b/i.test(text) && /centimet|\bcm\b/i.test(text)
          ? 10
          : /millimet|\bmm\b/i.test(text)
            ? 1000
            : 100;
      return [
        'Mark the starting measurement ' + a + ' and the target unit in ' + question + '.',
        'For this unit pair, one larger unit contains ' +
          factor +
          ' smaller ones. Multiply going smaller and divide going larger.',
        level === 3
          ? /left|taller/i.test(goal)
            ? 'Convert to the smaller unit and subtract the smaller measurement from the larger.'
            : /parcel/i.test(text)
              ? 'Change the kilograms to grams and add the two parcel masses.'
              : /lap|tin/i.test(text)
                ? 'Multiply the count by one measurement. Divide the total by 1,000 to express it in the larger unit.'
                : 'Convert to the smaller unit. Divide the available total by the size of one group.'
          : 'Move the digits ' +
            Math.log10(factor) +
            ' place(s). Check the number gets smaller when the unit gets bigger.',
      ];
    }
    case 'r-explain': {
      const claim = text.match(/“(.+?)”/)?.[1] || text.split('\n')[0];
      return [
        'Identify exactly what “' + claim + '” claims.',
        /round/i.test(text)
          ? 'Mark the two neighbouring multiples and the halfway point.'
          : /prime|multiple|factor/i.test(text)
            ? a
              ? 'Try dividing ' +
                a +
                ' by a small factor. Check for a remainder rather than judging by the final digit.'
              : 'Test the smallest primes. Is one of them even?'
            : /\//.test(text)
              ? 'Put both amounts over the same denominator or work out each division.'
              : /×|÷/.test(text)
                ? 'Track the place value of the first non-zero digit through the calculation.'
                : 'Draw a labelled example and test each part of the claim.',
        'Write the calculation as evidence. Explain how its result supports or contradicts the exact claim about ' +
          (a || claim) +
          '.',
      ];
    }
  }
}
