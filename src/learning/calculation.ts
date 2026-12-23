import { plannedHints, missingHints } from './plans';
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
  const planned = plannedHints(q, text);
  if (planned) return planned;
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
      // The worked division labels the operands even when the price comes first or a week is implicit.
      const division =
        q.plan?.kind === 'groups'
          ? ['', String(q.plan.total), String(q.plan.size)]
          : q.explain?.match(/([\d,]+) ÷ (\d+) =/);
      if (!division) break;
      const [, total, size] = division;
      return [
        'You have ' + total + ' in all. What does a full group of ' + size + ' represent? ' + question,
        'Work out ' + total + ' ÷ ' + size + '. Count full groups and keep the remainder separate.',
        level === 3
          ? 'Multiply the full groups by ' +
            size +
            ' and subtract from ' +
            total +
            '. Report only the leftover amount.'
          : level === 2
            ? 'Only full groups count. Would the remainder cover another group of ' + size + '?'
            : 'Does everyone or everything fit? Even one left over needs another group.',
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
      if (q.body.some((x) => x.b === 'angles')) break;
      if (b || /right-angled|equal angles are each/i.test(text)) {
        const other = b || (/right-angled/i.test(text) ? '90°' : a);
        return [
          'Sketch the triangle. Mark ' + a + ' and remember that all three angles total 180°.',
          b
            ? 'Add the two known angles, ' + a + ' and ' + b + '.'
            : other === '90°'
              ? 'The square corner counts as 90°. Add it to ' + a + '.'
              : 'Both equal corners measure ' + a + '. Count that angle twice.',
          'Find what is left using 180° − ' + a + ' − ' + other + '. Check by adding all three angles.',
        ];
      }
      return [
        'Mark ' + a + ' in a triangle. How much of 180° remains?',
        'Subtract ' + a + ' from 180°. Draw a bar for the other two angles together.',
        /twice/.test(text)
          ? 'Split the bar into one part and two parts. Divide by three for the smaller angle.'
          : 'Both angles are equal. Halve the remaining total and check the three angles add to 180°.',
      ];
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
              ? 'Which length times itself gives ' + a.replace(/(cm|mm|m)$/, '$1²') + '?'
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
    case 'r-rounding': {
      const tenth = /one decimal place/i.test(text);
      const whole = /nearest whole/i.test(text);
      const place = tenth ? 'tenths' : whole ? 'ones' : b + 's';
      const raw = a.replaceAll(',', '');
      const fraction = (raw.split('.')[1] ?? '').padEnd(2, '0');
      const digit = tenth ? fraction[1] : whole ? fraction[0] : raw.at(-Math.log10(number(b)));
      return [
        'Mark the ' + place + ' place in ' + a + '. Which digit is immediately to its right?',
        'Compare that digit (' +
          digit +
          ') with 5. At 5 or above, increase the marked digit by one. Carry if necessary.',
        tenth
          ? 'Keep exactly one decimal digit, even if it becomes zero.'
          : whole
            ? 'Drop the fractional part after rounding. Check which neighbouring whole number is closer.'
            : 'Replace every digit to the right of the marked place with zero. Is the result a multiple of ' +
              b +
              '?',
      ];
    }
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
          ? 'Round ' +
            b +
            ' to one significant figure. Then round ' +
            a +
            ' to a nearby multiple of that rounded divisor.'
          : 'Round ' + a + ' and ' + b + ' to easy numbers with a similar size.',
        'Keep the ' +
          op +
          ' operation. Compare the estimate to the options, watching for a tenfold difference.',
      ];
    }
    case 'r-missing-boxes': {
      const equations = text.split('\n').filter((x) => x.includes('='));
      if (equations.length >= 2) return missingHints(equations);
      break;
    }
    case 'r-money':
    case 'r-multistep':
    case 'r-inverse': {
      // Keep separate labels for equal values such as rows and seats per row.
      const working = (q.explain ?? '').split('Check:')[0].replaceAll('*', '');
      const equations = [
        ...working.matchAll(
          /(£?\d+(?:,\d{3})*(?:\.\d+)?p?) ([÷×+−]) (£?\d+(?:,\d{3})*(?:\.\d+)?p?) = (£?\d+(?:,\d{3})*(?:\.\d+)?p?)/g,
        ),
      ];
      if (!equations.length) break;
      const [, left, op, right] = equations[0];
      const last = equations.at(-1)!;
      const final = last[2];
      const lastDivisor =
        final === '÷' && equations.length > 1 && !equations.slice(0, -1).some((row) => row[4] === last[3])
          ? last[3]
          : null;
      // Describe intermediate operations without exposing the computed subtotals.
      const route = equations
        .slice(1, -1)
        .map((eq, i) => {
          const visible = (amount: string) =>
            equations.slice(0, i + 1).some((prev) => prev[4] === amount) ? 'a subtotal' : amount;
          const a = visible(eq[1]),
            b = visible(eq[3]);
          return a === b && a === 'a subtotal'
            ? 'Combine the two subtotals using ' + eq[2] + '.'
            : 'Next use ' + a + ' ' + eq[2] + ' ' + b + '.';
        })
        .join(' ');
      const rowSize = text.match(/rows of (\d+)/i)?.[1];
      const cue =
        q.typeId === 'r-inverse'
          ? 'Work backwards. What was the last change before the final amount?'
          : q.typeId === 'r-money'
            ? 'Match each price to its quantity. Put pounds and pence in the same unit.'
            : 'Sketch the groups. Separate the amount per group from the number of groups.';
      const meanings: Record<string, string> = {
        '+': 'Which quantities do ' + left + ' and ' + right + ' combine? Check they use the same unit.',
        '−': 'What does ' + left + ' include that you must remove? Mark the part worth ' + right + '.',
        '×': 'Draw equal groups for ' + left + ' × ' + right + '. Label the amount in one group.',
        '÷':
          'Does ' + left + ' need sharing into ' + right + ' parts, or counting in groups of ' + right + '?',
      };
      const finish: Record<string, string> = {
        '+': 'Bring the separate parts together. Check that each part appears just once.',
        '−': 'Identify the whole and the part to remove. Add your difference back to check.',
        '×': 'Identify the number of groups and the amount in one. Multiply, then check the unit.',
        '÷': 'Find the total available for sharing. Divide into equal groups and multiply back to check.',
      };
      return [
        cue + ' ' + question,
        meanings[op] + (route ? ' ' + route : ''),
        rowSize && /rows.*choir/i.test(text)
          ? 'Use only the audience rows. Each still holds ' +
            rowSize +
            ' seats. Which of those seats have sold?'
          : /every mile/.test(text)
            ? 'Only the fare left after the starting charge pays for miles. Count how many full mile charges it covers.'
            : (equations.length > 1 ? 'Label each subtotal before the final step. ' : '') +
              (lastDivisor
                ? 'Divide the remaining total by ' + lastDivisor + '. Multiply back to check.'
                : finish[final]) +
              (q.typeId === 'r-money' ? ' Show two pence digits for a price in pounds.' : ''),
      ];
    }
    case 'r-factors': {
      if (/square/i.test(text) && /cube/i.test(text))
        return [
          'Start with ' + data[0] + '. Both conditions must hold for the very same number.',
          'Make a list of squares such as 2 × 2 and 3 × 3. Cross out choices missing from your list.',
          'Now list cubes such as 2 × 2 × 2. Which of your remaining choices also appears here?',
        ];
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
          ? (/\d$/.test(col.rows[0])
              ? 'Multiply the given units digit by '
              : 'Try each possible units digit with the multiplier ') +
            col.rows[1] +
            '. Carry any tens to the tens column before testing the missing digits.'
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
      if (/spends exactly/i.test(text))
        return [
          'Convert the budget to pence. Set aside enough for at least one of each item.',
          'Try one, two and more of the first item in turn. Subtract their cost from the budget.',
          'Count each row where the remaining money pays for a positive whole number of the other item.',
        ];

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
      if (level === 2)
        return [
          'Draw one box for the smaller amount in ' + text.split('\n')[0] + '.',
          'Draw the larger bar using the stated multiplier. Count both bars, including the original box.',
          'Divide the total by the number of boxes. Multiply one share to recover the larger amount.',
        ];
      if (/perimeter/i.test(text))
        return [
          'Trace the four sides. Halve the perimeter for one length and one width.',
          'Subtract the stated extra length from that half.',
          'Halve the remainder for the width. Add the difference back for the length.',
        ];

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
      if (numerals.length === 1 && numerals[0].length === 1)
        return [
          'There is a single Roman symbol, ' + numerals[0] + '. No adding or subtracting is needed.',
          'Write the sequence I, V, X, L, C, D, M. The first, third, fifth and seventh positions are powers of ten.',
          'Start at one. Alternate multiplying by five and by two. Stop when you reach ' + numerals[0] + '.',
        ];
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
      const portion = text.match(/([\d,]+) (g|ml|lemons)\b/i);
      // Bind the quantity to its unit before reading the two serving counts.
      const counts = (portion ? text.replace(portion[0], '') : text).match(/[\d,]*\d/g);
      const amount = ingredient?.[1] || portion?.[0];
      if (!amount || !counts) break;
      if (counts.length !== 2) break;
      const [from, to] = counts;
      const value = amount.split(' ')[0];
      const scale = Number(to) / Number(from);
      if (Number.isInteger(scale) && scale > 1)
        return [
          'Identify the original batch of ' +
            from +
            ' and the new batch of ' +
            to +
            '. How many full batches fit?',
          'Find the scale factor using ' + to + ' ÷ ' + from + '. Keep the ingredient unit.',
          'Multiply ' +
            amount +
            ' by that factor. Check you increased the quantity in the same ratio as the servings.',
        ];
      return [
        'Pair ' +
          (ingredient ? ingredient[0] + ' — ' : '') +
          amount +
          ' with the original batch of ' +
          from +
          '. Will a batch of ' +
          to +
          ' use more or less?',
        'Find one share using ' +
          value +
          ' ÷ ' +
          from +
          '. Keep the ingredient unit. You can leave the share as a fraction.',
        'Now multiply by ' +
          to +
          ' for the new batch. Check the direction of change against your prediction.',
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
      if (level === 3) {
        const ratio = text.match(/1\s*:\s*([\d,]+)/)?.[1];
        const length = text.match(/([\d,.]+) (m|cm)\b/);
        if (!ratio || !length) break;
        const shrink = length[2] === 'm';
        return [
          'The scale 1 : ' + ratio + ' pairs 1 cm on the model or plan with ' + ratio + ' cm in real life.',
          'Start with ' +
            length[0] +
            (shrink
              ? '. Multiply by 100 to express the real length in centimetres.'
              : '. Multiply by ' + ratio + ' to find the real length in centimetres.'),
          shrink
            ? 'Now divide by ' + ratio + ' to shrink the length to model size. Keep centimetres.'
            : 'Now divide by 100 to change centimetres to metres. Check by converting back.',
        ];
      }
      const map = /on the (map|plan)\?/i.test(goal);
      return [
        'On the drawing ' + a + ' represents ' + b + ' in real life. Which side holds ' + c + '?',
        map
          ? 'Count how many lengths of ' + b + ' fit into ' + c + '.'
          : 'Count the centimetres in ' + c + '. A half centimetre represents half of ' + b + '.',
        map
          ? 'Divide the real distance by the distance for one centimetre. Label the map distance in cm.'
          : 'Multiply the drawing length by the real distance per centimetre. Use the unit in ' + b + '.',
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
          'The volume is ' + a + '. Which two side lengths do you know?',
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
        /triang(le|ular)/i.test(text)
          ? 'Find the base and perpendicular height in squares. A matching rectangle holds two such triangles.'
          : 'Count whole shaded squares row by row. Join matching partial squares into whole ones.',
        /triang(le|ular)/i.test(text)
          ? 'Multiply base by perpendicular height and halve the product. Use square centimetres.'
          : 'Find the area of one square from its side length. Multiply by the number of shaded squares.',
      ];
    }
    case 'r-area-formula':
      return [
        'Mark the base and perpendicular height in ' + question + '.',
        'Use the height at right angles, not a sloping side. Make a rectangle with those measurements.',
        /triang(le|ular)/i.test(text)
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
        const rows = table.rows
          .filter((row) => text.includes(row[0]))
          .sort((x, y) => text.indexOf(x[0]) - text.indexOf(y[0]));
        if (!rows.length) break;
        const stop = rows[0][0];
        const service = table.head.slice(1).find((x) => text.includes(x));
        const late = text.match(/(\d+) minutes late/);
        if (late && service && rows.length)
          return [
            'Find the ' + stop + ' row. What time was ' + service + ' due there?',
            'Read the printed time in the ' + service + ' column. A delay moves that time forwards.',
            'Add ' +
              late[1] +
              ' minutes to ' +
              rows[0][table.head.indexOf(service)] +
              '. If you reach 60 minutes, carry one hour.',
          ];
        const time = text.match(/\d{2}:\d{2}/)?.[0];
        if (rows.length > 1 && /latest/i.test(text))
          return [
            'Start at the destination, ' + stop + '. The deadline is ' + time + '.',
            'Find the last arrival no later than ' +
              time +
              '. Check the next service would miss the deadline.',
            'Stay in that column and read the departure at ' + rows[1][0] + '.',
          ];
        if (rows.length > 1 && /catches the next/.test(text))
          return [
            'Find ' + stop + ' in the timetable. Mark the arrival at ' + time + '.',
            'Choose the first departure you can still catch at that stop.',
            'Follow that service down to ' + rows[1][0] + '. Read the arrival clock time.',
          ];
        const wait = /wait|miss/i.test(text);
        return [
          'Locate ' + rows.map((r) => r[0]).join(' and ') + ' in the timetable.',
          wait
            ? service
              ? 'Start at the missed ' + service + ' and look at the next column on the same row.'
              : 'Start at ' + time + ' and find the first departure after it on that row.'
            : 'Read both times in a single service column.',
          'Count the gap in minutes. If the hour changes, count up to the hour first and then add the remaining minutes.',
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
    case 'r-transform': {
      if (/before the translation/i.test(text))
        return [
          'Start at Q, the end of the journey. Work backwards.',
          'Reverse the horizontal arrow. Move left instead of right or right instead of left.',
          'Reverse the vertical arrow too. Check by doing the original moves from your answer.',
        ];
      if (q.input.kind === 'choice')
        return [
          'Start on A. Draw a horizontal path towards the column containing B.',
          'Count horizontal and vertical spaces separately. Keep the direction of each move.',
          'Test both moves from A and check you finish at B.',
        ];
      const axis = text.match(/[xy]-axis/g);
      if (axis) {
        const move = text.match(/translated (.+?)\./)?.[1];
        return [
          move
            ? 'First translate P ' + move + '. Label this new point.'
            : 'Locate ' +
              (/before/i.test(text)
                ? 'Q. A reflection is its own inverse.'
                : 'P. Mark the mirror line through zero.'),
          'Across the ' +
            axis[0] +
            ', keep ' +
            axis[0][0] +
            ' fixed. Change the sign of ' +
            (axis[0][0] === 'x' ? 'y' : 'x') +
            '.',
          axis[1]
            ? 'Now reflect that new point in the ' + axis[1] + '. Change only the other coordinate.'
            : 'Check that the two points are equally far from the ' +
              axis[0] +
              ' on opposite sides, or coincide on the line.',
        ];
      }

      return [
        'Sketch the starting point in “' + text.split('.')[0] + '”. Write x first.',
        /reflect/i.test(text)
          ? 'Draw a perpendicular to the mirror line. Count squares to that line and travel the same distance beyond it.'
          : 'Record each horizontal move as a change to x and each vertical move as a change to y.',
        /reflect/i.test(text)
          ? 'Across the y-axis change the sign of x. Across the x-axis change the sign of y. Use each new point for the next reflection.'
          : 'Right and up add. Left and down subtract. Check the net move in each direction against the grid.',
      ];
    }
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
      if (level === 3)
        return [
          'Write the two pack sizes in separate columns.',
          'Find the first shared positive multiple.',
          'Divide that item count by each pack size to get the number of packs.',
        ];

      return [
        'Sketch two repeating timelines for “' + text.split('.')[0] + '”.',
        'List multiples of each interval in the same units. Ignore the shared start.',
        'Find the first time the lists meet. ' +
          (level === 2
            ? 'Add that interval to the clock time.'
            : 'Give the elapsed interval requested in ' + question + '.'),
      ];
    case 'r-compare-signs': {
      const [lhs, rhs] = text
        .split('\n')
        .at(-1)!
        .split('□')
        .map((x) => x.trim());
      if (!rhs) break;
      return [
        'Cover the sign. On the left you have ' + lhs + '. On the right you have ' + rhs + '.',
        / of /.test(lhs + ' ' + rhs)
          ? 'Use each part with its own whole. Divide by the denominator and multiply by the numerator. For a percentage, divide its whole by 100 and multiply by the percentage number. Compare the two results.'
          : /%|\//.test(text)
            ? 'Write both sides as fractions with a common denominator or as decimals. Compare equal-sized parts.'
            : /−\d/.test(text)
              ? 'Plot each value on a number line. Which is farther to the right?'
              : 'Work out each side separately. Match the units and line up decimal points before comparing.',
        'Open the sign towards the greater amount. If the values match, use =. Read your statement from left to right.',
      ];
    }
    case 'r-statements':
    case 'r-true-false': {
      if (q.input.kind !== 'tf') break;
      const rows = q.input.statements.map((t) => t.replace(/[[\]]/g, '').replace(/\.$/, ''));
      const strategy = (t: string) => {
        if (/is a (common )?factor of/.test(t))
          return 'Divide the number after “of” by the first number. For a common factor test both numbers.';
        if (/lowest common multiple/i.test(t))
          return 'List positive multiples of each number and compare the first match with the claim.';
        if (/prime number has exactly/i.test(t))
          return 'List all the positive factors of 5, 7 and 11. Compare the counts with a composite number such as 12.';
        if (/prime/i.test(t))
          return 'Count distinct positive factors. A prime has exactly two. Include the smallest prime when testing a general rule.';
        if (/multiple/i.test(t))
          return /all|every|any/i.test(t)
            ? 'List examples meeting the first condition. Check each against the second condition. One exception disproves a rule.'
            : 'Divide the first number by each number after “of”. Check for remainders.';
        if (/factor/i.test(t)) return 'List factor pairs. Count a repeated partner in a square only once.';
        if (/³|cube/.test(t)) return 'Use three copies of the base: n × n × n.';
        if (/²|square/.test(t)) return 'Test n × n. Squaring is different from doubling.';
        if (/divided exactly/.test(t)) return 'Divide in the order written and look for a remainder.';
        if (/odd|even/.test(t))
          return 'Use the last digit to test for pairs. Try small examples before accepting a general rule.';
        if (/\/.*÷/.test(t))
          return 'Divide a fraction by a whole number by multiplying its denominator by that number. Keep the numerator.';
        if (/% of/.test(t)) return 'Divide the amount by 100 and multiply by the percentage number.';
        if (/\/.* of/.test(t)) return 'Divide by the denominator, then multiply by the numerator.';
        if (/\/.*\+/.test(t)) return 'Change to a common denominator before adding the numerators.';
        if (/×/.test(t))
          return 'Multiply as whole numbers, then put the decimal point back using place value.';
        if (/−/.test(t)) return 'Line up decimal points and fill empty places with zeros before subtracting.';
        return 'Convert to decimals first. Divide a percentage by 100 and a numerator by its denominator. Check the comparison sign.';
      };
      const tips = rows.map(strategy);
      const second = tips.findIndex((t) => t !== tips[0]);
      const next = second > 0 ? second : 1;
      return [
        'Read “' + rows[0] + '”. What would prove or disprove this row?',
        tips[0],
        'Now test “' +
          rows[next] +
          '”. ' +
          (second > 0 ? tips[next] : 'Repeat that method with the new values.') +
          ' Check each row independently.',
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
          : level === 3 && text.includes('/')
            ? 'Multiply the numerator by the number of equal groups. Keep the denominator.'
            : 'Count the pieces needed altogether. How many make one whole?',
        /improper/i.test(text)
          ? 'Use the total piece count as numerator. Keep the original denominator.'
          : 'Divide the piece count by the number per whole. Write the remainder over that number and simplify.',
      ];
    case 'r-fdp': {
      const percent = a.endsWith('%');
      const fraction = a.includes('/');
      const toFraction = /fraction/i.test(text);
      const toPercent = /percentage/i.test(text) || data.some((x) => x.includes('%'));
      const parts = a.split('/');
      const places = a.split('.')[1]?.length || 0;
      return [
        percent
          ? 'Read ' + a + ' as ' + a.slice(0, -1) + ' out of every hundred. What would one whole look like?'
          : fraction
            ? 'Think of ' + a + ' as ' + parts[0] + ' shared equally between ' + parts[1] + '.'
            : 'Mark the last digit of ' +
              a +
              '. It sits in the ' +
              (places === 1 ? 'tenths' : places === 2 ? 'hundredths' : 'thousandths') +
              ' column.',
        percent
          ? toFraction
            ? 'Put ' + a.slice(0, -1) + ' above 100. Leave out the percent sign.'
            : 'Divide ' + a.slice(0, -1) + ' by 100. Move each digit two places towards the smaller columns.'
          : fraction
            ? 'Divide ' + parts[0] + ' by ' + parts[1] + ' to get a decimal. Check by multiplying back.'
            : toFraction
              ? 'Take the digits after the point as a whole number. Write that number over ' +
                10 ** places +
                '.'
              : 'Multiply ' + a + ' by 100 to count hundredths. Each hundredth is one percent.',
        toFraction
          ? 'Divide top and bottom by the same common factor until no factor greater than one remains. Check the fraction still has the original value.'
          : fraction && toPercent
            ? 'Multiply the decimal by 100 to compare percentages. ' +
              (q.input.kind === 'choice' && q.input.pick === 2
                ? 'Find both forms, one decimal and one percentage.'
                : 'Match the requested form.')
            : percent || fraction
              ? 'Check the zeros between the point and the first non-zero digit. Compare tenths before hundredths.'
              : 'Check the percentage against 50% for half or 100% for one whole.',
      ];
    }
    case 'r-decimal-context': {
      const sum =
        q.plan?.kind === 'decimal'
          ? ['', q.plan.left, q.plan.op, q.plan.right]
          : q.explain?.match(/(\d+\.\d+) ([+−]) (\d+\.\d+) =/);
      if (!sum) break;
      const [, x, op, y] = sum;
      return [
        'For ' +
          question +
          ' compare ' +
          Number(x) +
          ' and ' +
          Number(y) +
          '. ' +
          (op === '−' ? 'Which is larger?' : 'Are you finding a combined amount?'),
        'Line up the decimal points. Write ' +
          x +
          ' and ' +
          y +
          ' with hundredths so each column has the same value.',
        (op === '−' ? 'Measure the gap with ' : 'Combine the amounts with ') +
          x +
          ' ' +
          op +
          ' ' +
          y +
          '. ' +
          (op === '−' ? 'Add the difference back to check.' : 'Check the total is larger than either part.'),
      ];
    }
    case 'r-coordinates':
      return [
        'Sketch the missing corner for ' + question + '.',
        'Trace vertically from the corner above or below the gap. They share the same x.',
        'Read y from the corner level with the gap. Write (x, y) and check both opposite sides match.',
      ];
    case 'r-conversion-graph': {
      const graph = q.body.find((x) => x.b === 'line');
      const given = goal.match(/[\d,]*\d/)?.[0];
      if (!graph || !given) break;
      if (level === 3) {
        const point = graph.labels
          .slice()
          .reverse()
          .find((x) => Number(x) > 0 && number(given) % Number(x) === 0);
        if (!point) break;
        const k = number(given) / Number(point);
        return [
          'The bottom axis ends at ' +
            graph.labels.at(-1) +
            '. Can you split ' +
            given +
            ' into equal lengths that fit?',
          'Start at ' +
            point +
            ' on the bottom axis. Go up to the line and across to read the matching value in ' +
            graph.axis +
            '.',
          'Since ' +
            given +
            ' is ' +
            k +
            ' lots of ' +
            point +
            ', multiply your reading by ' +
            k +
            '. Both quantities scale together.',
        ];
      }
      return [
        'Find ' + given + ' on the ' + (level === 1 ? graph.xAxis : graph.axis) + ' axis.',
        level === 1
          ? 'Trace straight up from ' + given + ' to the conversion line.'
          : 'Trace across from ' + given + ' to the conversion line.',
        level === 1
          ? 'Read across to ' + graph.axis + '. Count the intervals from zero.'
          : 'Read down to ' + graph.xAxis + '. Check the size of each interval.',
      ];
    }
    case 'r-convert': {
      if (/miles/i.test(text)) {
        const toMiles = /how many miles/i.test(goal);
        const distance = text.match(toMiles ? /([\d,]+) km\b/i : /([\d,]+) miles\?/i)?.[1];
        if (!distance) break;
        return [
          'Pair 5 miles with 8 kilometres. Which unit is needed for ' + question + '?',
          toMiles
            ? 'Divide ' + distance + ' by 8 to count the sections.'
            : 'Divide ' + distance + ' by 5 to count the sections.',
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
      if (/digit .* worth/.test(claim))
        return [
          'Find the digit in ' + claim,
          'Count places from the ones column.',
          'Replace every other digit with zero and compare with the stated value.',
        ];
      const power = claim.match(/(\d+)([²³])/);
      const order = claim.match(/(\d+) ([+−]) (\d+ × \d+)/);
      const check = power
        ? 'The raised digit counts factors. Write ' +
          power[1] +
          ' × ' +
          power[1] +
          (power[2] === '³' ? ' × ' + power[1] : '') +
          ' and compare with the claim.'
        : order
          ? 'Work out ' +
            order[3] +
            ' before you ' +
            (order[2] === '+' ? 'add it to ' : 'subtract it from ') +
            order[1] +
            '.'
          : /triangle/.test(claim)
            ? 'Mark the stated angles (a right angle counts as 90°). Can three positive angles including those make exactly 180°?'
            : /area|perimeter/.test(claim)
              ? 'Trace the boundary and then shade the inside. Compare the sum of the edges with length × width. If both dimensions change, change both factors.'
              : /mean/.test(claim)
                ? 'Total the listed values, then share equally between as many numbers as you counted.'
                : /hours/.test(claim)
                  ? 'Separate whole hours. Multiply the fractional part by 60 for minutes.'
                  : /%/.test(claim)
                    ? 'Write each percentage over 100. Multiply by the amount it refers to and simplify.'
                    : /prime/.test(claim)
                      ? 'List distinct factors starting at 1. A prime needs exactly two. Test the smallest prime for claims about all primes.'
                      : /multiple/.test(claim)
                        ? 'Try the first three multiples. One exception disproves an “every” claim.'
                        : /because multiplying/.test(claim)
                          ? 'Compare the multiplier with 1. How would taking half an amount change it?'
                          : /for every/.test(text)
                            ? 'Add both group sizes for the denominator. Which group belongs in the numerator?'
                            : /\//.test(claim)
                              ? 'Use equal-sized parts. For addition with like denominators keep the size of the parts fixed. For decimals divide numerator by denominator.'
                              : /×|÷/.test(claim)
                                ? 'Use a place-value chart. Move every digit one column for each factor of ten.'
                                : /−/.test(claim)
                                  ? 'Mark both negatives left of zero. Which lies further right?'
                                  : 'Line up the decimal points. Add trailing zeros and compare the first column where digits differ.';
      return [
        'Test the claim “' + claim + '”. Which part can you check with a calculation?',
        check,
        'Write your evidence beside the claim. Explain in one sentence why it supports or contradicts what was said.',
      ];
    }
  }
}
