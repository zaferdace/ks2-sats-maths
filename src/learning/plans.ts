import type { ItemQuestion } from '../gen/types';
import type { Steps } from './calculation';

// The generator supplies roles rather than a guessed ordering of numbers in prose.
export function plannedHints(q: ItemQuestion, text: string): Steps | undefined {
  const p = q.plan;
  if (!p) return;
  const labels = q.input.kind === 'number' ? q.input.boxes.map((b) => b.label) : [];
  switch (p.kind) {
    case 'story':
      return [p.picture, p.method, p.check];
    case 'chain':
      return [
        'Start at the output, ' + p.output + '. Which operation happened last?',
        'The last change was ' + p.lastAction + '. To undo it, ' + p.reverse[0] + '.',
        (p.reverse.length > 1 ? 'From that new value, ' + p.reverse.slice(1).join(', then ') + '. ' : '') +
          'Run your starting number through the original steps. Do you finish at ' +
          p.output +
          '?',
      ];
    case 'duration':
      return [
        'Mark ' + p.given + ' on a time line. Is this the ' + (p.back ? 'finish' : 'start') + '?',
        'Count ' + (p.back ? 'back' : 'on') + ' by ' + p.span + '. Jump whole hours first, then minutes.',
        'Each hour has 60 minutes. Check by moving ' +
          p.span +
          (p.back ? ' forwards' : ' backwards') +
          ' from your answer to get ' +
          p.given +
          '.',
      ];
    case 'elapsed':
      return [
        'Put ' + p.start + ' and ' + p.end + ' on a time line. Find the gap, in minutes.',
        'Count from ' + p.start + ' to the next full hour or stop at ' + p.end + ' if it comes first.',
        'Continue to ' + p.end + ' if needed. Add the jumps, counting 60 minutes per full hour.',
      ];

    case 'area': {
      const { shape, base, height, unit } = p;
      return [
        'Sketch the ' +
          shape +
          '. Label the base ' +
          base +
          ' ' +
          unit +
          ' and mark the right angle where the height meets the base.',
        'A rectangle with the same base and height covers ' +
          base +
          ' × ' +
          height +
          ' square units. How much of that area do you need?',
        shape === 'triangle'
          ? 'Two copies of this triangle form a parallelogram. Halve the product and label the area ' +
            unit +
            '².'
          : 'Slide the end piece across to make a rectangle. Keep the full product and label it ' +
            unit +
            '².',
      ];
    }
    case 'parts':
      return [
        'Draw one box for ' +
          p.small +
          '. Draw ' +
          p.factor +
          ' boxes of that same size for ' +
          p.large +
          '.',
        'The total ' + p.total + ' covers both bars. Count ' + p.factor + ' + 1 equal parts.',
        'Divide ' +
          p.total +
          ' by ' +
          (p.factor + 1) +
          ' for ' +
          p.small +
          '. Multiply that share by ' +
          p.factor +
          ' for ' +
          p.large +
          '. Check the box labels before entering both.',
      ];
    case 'difference':
      return [
        p.perimeter
          ? 'Trace all four sides. Half the perimeter of ' + p.total + ' gives one length plus one width.'
          : 'Sketch two bars with a combined total of ' +
            p.total +
            '. Mark the extra ' +
            p.gap +
            ' on the longer bar.',
        'Subtract ' +
          p.gap +
          ' from ' +
          (p.perimeter ? 'half the perimeter' : 'the total') +
          ' so the remaining bars have equal lengths.',
        'Halve what remains for ' +
          labels[1] +
          '. Add the extra ' +
          p.gap +
          ' back for ' +
          labels[0] +
          '. Check both the sum and the difference.',
      ];
    case 'packs':
      return [
        'Make two lists of item counts. One pack of ' +
          labels[0] +
          ' gives ' +
          p.first +
          ', one of ' +
          labels[1] +
          ' gives ' +
          p.second +
          '.',
        'Count in ' + p.first + 's and ' + p.second + 's. Circle the first positive total in both lists.',
        'That total counts items. Divide it by ' +
          p.first +
          ' for packs of ' +
          labels[0] +
          ' and by ' +
          p.second +
          ' for packs of ' +
          labels[1] +
          '.',
      ];
    case 'clock':
    case 'interval':
      return [
        'Start two lists of multiples for ' +
          p.first +
          ' and ' +
          p.second +
          '. ' +
          text.split(/[.\n]/)[0] +
          '.',
        'Skip zero. Count on in ' +
          Math.max(p.first, p.second) +
          's until you find a number divisible by ' +
          Math.min(p.first, p.second) +
          '.',
        p.kind === 'clock'
          ? 'Add that many minutes to ' +
            p.start +
            '. Every 60 minutes moves the hour on by one. Give the clock time.'
          : 'The first shared positive multiple is the amount requested. Check that dividing it by either number leaves no remainder.',
      ];
    case 'prices':
      return [
        'Change ' +
          p.budget +
          ' to pence. Make columns for ' +
          p.items.join(' and ') +
          '. You need at least one of each.',
        'Try one of the ' +
          p.items[0] +
          ', then two and so on. Subtract ' +
          p.first +
          'p for each from the original budget.',
        'Count a row only if the remainder buys a positive whole number of ' +
          p.items[1] +
          ' at ' +
          p.second +
          'p each. Stop below ' +
          p.second +
          'p.',
      ];
    case 'undo':
      return [
        'Q at (' + p.x + ', ' + p.y + ') is the finish. Trace the arrows backwards to recover the start.',
        'Undo the horizontal move. Change x by moving ' +
          Math.abs(p.dx) +
          (p.dx > 0 ? ' left.' : ' right.') +
          ' Keep y fixed.',
        'Undo the vertical move. Change y by moving ' +
          Math.abs(p.dy) +
          (p.dy > 0 ? ' down.' : ' up.') +
          ' Check the original moves lead back to Q.',
      ];
    case 'claim': {
      const claim = text.match(/“(.+?)”/)?.[1] ?? text;
      const n = claim.match(/\d+/)?.[0];
      const order = claim.match(/\d+ [−+] (\d+ × \d+)/)?.[1];
      const cues: Record<string, [string, string]> = {
        digitWorth: [
          'Start at the ones column on the right. Find the named digit and count its place from there.',
          'Replace all the other digits with zeros. Compare the resulting value with the claim.',
        ],
        decimalSize: [
          'Line up the decimal points. Fill any empty places with zeros.',
          'Find the first column that differs, starting on the left. Explain why it decides the comparison.',
        ],
        roundingSlip: [
          'Mark the rounding place and the digit just to its right.',
          'At 5 or above round up. Otherwise round down. Show the two neighbouring multiples as evidence.',
        ],
        unitSizes: [
          'Write both amounts in the smaller unit. ' +
            (/centimetres/.test(claim)
              ? 'A metre contains 100 centimetres.'
              : 'Here each larger unit contains 1,000 smaller units.'),
          'Compare the converted numbers and explain why comparing the original digits alone can mislead.',
        ],
        oddAndEven: [
          'Draw the numbers as pairs of dots with any odd dot left over.',
          'Carry out the stated operation. Can you pair every dot afterwards? Explain the pattern.',
        ],
        multipleByEnding: [
          'A final digit alone may mislead. Find nearby products in the stated times table.',
          'Show whether the number lies on a multiple or between consecutive multiples.',
        ],
        negativeSize: [
          'Place both values on a number line with zero at the right.',
          'The value further left is smaller. Use the distance from zero to explain the order.',
        ],
        fractionSize: [
          'Draw bars of equal length and split each into the number of parts shown by its denominator.',
          'Compare the shaded lengths. Explain what a larger denominator does to the size of one part.',
        ],
        fractionAdding: [
          'Read the denominator as the name of each piece. Are the two sizes the same?',
          'Count the pieces together. Explain whether joining them changed the size of each piece.',
        ],
        timesTen: [
          'Mark the ones place and draw an arrow for each factor of ten.',
          'Move every digit one place left per arrow. Check what happens to the digits after the decimal point.',
        ],
        triangleAngles: [
          'Mark each stated angle. A right angle uses 90° of the 180° total.',
          'Check whether three positive angles can fit and total exactly 180°. Show the sum.',
        ],
        areaOrPerimeter: [
          'Trace the edge, then shade the inside. Which is measured in square units?',
          'Add all four sides for the boundary or multiply length by width for the surface. Check the units in the claim.',
        ],
        hoursAndMinutes: [
          'Split the time into whole hours and the fraction of an hour.',
          'Multiply only that fraction by 60. Compare the minutes with the claim.',
        ],
        fractionAsDecimal: [
          'Read the fraction bar as division. Which number is being shared?',
          'Divide the numerator by the denominator. Check by multiplying back.',
        ],
        squaresAndCubes: [
          'The raised digit counts equal factors. How many copies of ' + n + ' do you need?',
          'Calculate ' +
            Array(claim.includes('³') ? 3 : 2)
              .fill(n)
              .join(' × ') +
            ' and explain the difference between a power and a multiplier.',
        ],
        multiplesAllOdd: [
          'Write the first two positive multiples of the number in the claim.',
          'Check both last digits. One counterexample is enough to disprove an “all” claim.',
        ],
        meanSlip: [
          'Add every observation, including repeats. Count how many observations there are.',
          'Share the total equally. Multiply your mean by the count to check it recreates the total.',
        ],
        percentSlip: [
          'Write each percentage as a fraction over 100.',
          'Simplify and try the claim with a real amount. For two percentages compare both products.',
        ],
        primeSlip: [
          'List distinct positive factors. A prime needs exactly two.',
          'Check small divisors and include the smallest prime when testing a claim about all primes.',
        ],
        orderOfOperations: [
          'Which part is a product? Multiplication comes before addition and subtraction.',
          'Work out ' +
            order +
            ' first. Replace that product with its value, then finish the other operation.',
        ],
        doubledSides: [
          'Draw the original rectangle and double both dimensions. Mark the old length and width on the new shape.',
          'Count how many original rectangles fit inside. Compare that count with the claimed area factor.',
        ],
        fractionOrder: [
          'Find a common multiple of the two denominators.',
          'Scale the numerators by the same factors as their respective denominators. Compare the new numerators.',
        ],
        multiplyingMakesBigger: [
          'Compare the multiplier with one whole. Would taking half of a positive amount make it larger?',
          'Write the decimal as a fraction and find that part of the starting number. Compare with the original.',
        ],
        ratioAsFraction: [
          'Draw a box for every part of each group in the story.',
          'Count both groups for the denominator. Use only the requested group for the numerator.',
        ],
      };
      const pair = cues[p.skill];
      if (pair) return ['Test “' + claim + '” with evidence.', ...pair];
    }
  }
}

// Invert the actual expression one operation at a time. Only the side containing
// the unknown is inverted. A fully numeric expression is an intact operand.
export function undoRow(row: string) {
  const [left, right] = row.split(' = ');
  const has = (s: string) => /[ABC]/.test(s);
  let side = has(left) ? left : right;
  let target = has(left) ? right : left;
  if (!side || !target) return row;
  const letter = side.match(/[ABC]/)?.[0];
  const paren = (x: string) => (x.includes(' ') ? '(' + x + ')' : x);
  for (let i = 0; i < 3 && side !== letter; i++) {
    if (side.startsWith('(') && side.endsWith(')')) side = side.slice(1, -1);
    const m = side.match(/^(.+) ([+−]) (.+)$/);
    const split = m && !m[1].includes('(') ? m : side.match(/^(.+) ([×÷]) (.+)$/);
    if (!split) break;
    const [, x, op, y] = split;
    const lhs = has(x);
    const other = lhs ? y : x;
    const inverse = op === '+' ? '−' : op === '×' ? '÷' : op === '−' ? '+' : '×';
    target =
      !lhs && (op === '−' || op === '÷')
        ? paren(other) + ' ' + op + ' ' + paren(target)
        : paren(target) + ' ' + inverse + ' ' + paren(other);
    side = lhs ? x : y;
  }
  return side === letter ? letter + ' = ' + target : row;
}
export function missingHints(rows: string[]): Steps {
  const first = rows[0];
  const full = first.split(' = ').find((s) => !/[ABC]/.test(s));
  const unknown = first.split(' = ').find((s) => /[ABC]/.test(s)) || first;
  return [
    'Start with “' +
      first +
      '”. ' +
      (full?.includes(' ')
        ? 'Work out ' + full + ' first.'
        : 'Both sides must have the same value. Cover the part containing the letter.'),
    (unknown.includes('(')
      ? 'Treat the bracket as a single box. Undo the outside operation first.'
      : /− [ABC]/.test(unknown)
        ? 'To find the part taken away, subtract what remains from the starting amount.'
        : /÷ [ABC]/.test(unknown)
          ? 'To find a missing divisor, divide the starting number by the result.'
          : 'Undo operations in reverse order. Keep each known expression together.') +
      ' Try ' +
      undoRow(first) +
      '.',
    'For the remaining rows try ' +
      rows.slice(1).map(undoRow).join(', then ') +
      '. Put each value back and check both sides.',
  ];
}
