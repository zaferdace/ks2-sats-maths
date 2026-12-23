import { reasoningTask } from './reasoningTasks';
import type { ItemQuestion } from '../gen/types';
type Steps = [string, string, string];

// Past-paper questions can ask for a different unknown from the generated template.
// Reference only information the pupil can see before submission.
const papers: Record<string, Steps> = {
  'rp-2024-2-06': [
    'List whole numbers strictly between “236” and “245”.',
    'Keep only numbers with “3” in the tens column. Which end of your list can you cross out?',
    'Check the units digit of each remaining number. Olivia wants an even number.',
  ],
  'rp-2024-2-09': [
    'Look for two divisions with matching results.',
    'Compare dividing by 10 with dividing by 100. How many places does each digit move?',
    'Try grouping calculations whose starting number and divisor both increase tenfold. Write their shared value as a decimal.',
  ],
  'rp-2024-2-14': [
    'Sketch four equal groups for the whole class.',
    'Sam gets three groups. “7” pupils vote for Alex. Which group do they fill?',
    'If a quarter of the class has “7” pupils, how many pupils are in all four groups together?',
  ],
  'rp-2024-2-15': [
    'Read “3.207 × 100” and the other side as equal amounts.',
    'Find the left side by moving every digit two places up the place-value chart.',
    'The missing number is multiplied by 10. Divide your left-hand result by 10 to undo that step.',
  ],
  'rp-2024-3-15': [
    'Draw a bar for “680” pupils. Only part of that bar represents dog owners.',
    'Find 35% by combining three lots of 10% and half of 10%.',
    'The “159” boys are inside the dog-owning group. Subtract them from that group to count the girls.',
  ],
  'rp-2025-2-02a': [
    'Trace the arrow labelled “Add 100 ↓”. Which filled cell is directly below the gap?',
    'Start at “5,350”. To reach the missing cell move one row up.',
    'Going up undoes adding 100. Subtract 100 from 5,350 and check by moving down again.',
  ],
  'rp-2025-2-02b': [
    'Find the missing cell on the row with “7,550”.',
    'Follow the arrow labelled “Add 1,000 →”. The gap is one step to the right.',
    'Start with 7,550 and add one thousand. Which place changes?',
  ],
  'rp-2025-3-01': [
    'Look for “8” in one specific column of each number.',
    'In “84,623”, start with the units on the right. Count four digits, ignoring the comma.',
    'Test the digit immediately to the left of the last comma in each number. Only the thousands digit counts.',
  ],
  'rp-2025-2-23': [
    'Mark A, B and C in order. The whole distance is AC.',
    'Draw four equal sections from A to C. The first three together measure “24 km”.',
    'Divide 24 by 3 to find one section. Count the sections from B to C only.',
  ],
  'rp-2026-2-21': [
    'Draw five equal parts for the paint mixture. Which are blue and which are yellow?',
    '“3.5 litres” fills two blue parts. Find one part by dividing by 2.',
    'Count the yellow parts left after the two blue ones. Multiply the size of one part by that count.',
  ],
};
export function variantHints(
  q: ItemQuestion,
  text: string,
  values: string[],
  goal: string,
): Steps | undefined {
  if (q.sourceId && papers[q.sourceId]) return papers[q.sourceId];
  const specific = reasoningTask(q, text, values);
  if (specific) return specific;
  const [a, b] = values;
  const grid = q.body.find((x) => x.b === 'grid');
  if (q.typeId === 'r-shaded' && grid) {
    const un = /not shaded|unshaded/i.test(text),
      pct = /percent/i.test(text);
    const part = un ? 'not shaded' : 'shaded';
    return [
      'Point to one square that is “' + part + '”. Which squares should count?',
      'Count all the squares using ' +
        grid.rows +
        ' rows × ' +
        grid.cols +
        ' columns. ' +
        (un ? 'Now count only the empty squares.' : 'Now count only the coloured squares.'),
      (un ? 'Subtract the shaded count from the total. Put the unshaded count' : 'Put the shaded count') +
        ' over the total number of squares. ' +
        (pct ? 'Scale the fraction to a bottom number of 100.' : 'Simplify if both numbers share a factor.'),
    ];
  }
  if (q.typeId === 'r-halfway') {
    // Ignore clock times in temperature stories. The unknown may be either end.
    const temps = values.filter((x) => x.includes('°'));
    const [one, two] = temps.length === 2 ? temps : values;
    if (!one || !two) return;
    const middleFirst = /another number|between the missing number/i.test(text);
    if (
      middleFirst ||
      /halfway between their two numbers is|midnight temperature and the midday/i.test(text)
    ) {
      const [mid, end] = middleFirst ? [one, two] : [two, one];
      return [
        'Put “' + mid + '” in the middle of a line. “' + end + '” is one end. You need the other end.',
        'Trace the jump from “' + end + '” to “' + mid + '”. Repeat it in the same direction.',
        'Double the midpoint, then subtract the known end: 2 × (' +
          mid +
          ') − (' +
          end +
          '). Check that both jumps match.',
      ];
    }
    return [
      'Mark the two ends, “' + one + '” and “' + two + '”. Where is the middle?',
      'Find the gap between “' + one + '” and “' + two + '”. Halve it to make two equal jumps.',
      'Add half the gap to the smaller end. Or work out (' + one + ' + ' + two + ') ÷ 2.',
    ];
  }
  if (q.typeId === 'r-negative') {
    const change = text.match(/(\d+) (less|more) than ([−-]?\d+)/i);
    if (change) {
      const [, size, word, start] = change,
        less = word.toLowerCase() === 'less';
      return [
        'Which number comes after “than”? Start at “' + start + '”.',
        '“' +
          size +
          ' ' +
          word +
          '” means move ' +
          size +
          ' steps ' +
          (less ? 'left' : 'right') +
          ' on the number line.',
        'Write ' +
          start +
          (less ? ' − ' : ' + ') +
          size +
          '. If you cross zero, count the remaining steps on the other side.',
      ];
    }
    const table = q.body.find((x) => x.b === 'table');
    if (table) {
      const named = table.rows.filter(([city]) => text.includes(city));
      const drop = text.match(/(?:falls|fallen) by (\d+)/i)?.[1];
      if (drop && named.length) {
        const [city, start] = named[0];
        return [
          'Look up “' + city + '” in the table. Which temperature do you start at?',
          'Mark “' + start + '” on a number line. A fall of ' + drop + ' degrees moves you left.',
          'Work out ' + start + ' − ' + drop + '°. If you pass zero, keep counting into negative numbers.',
        ];
      }
      const pair =
        named.length === 2
          ? named.map(([city, t]) => city + ' (' + t + ')').join(' and ')
          : 'the highest and lowest temperatures';
      return [
        'Look down the temperature column. Find ' + pair + '.',
        'Mark ' + pair + ' on a number line. Put negative readings to the left of zero.',
        'Count the steps from the colder reading to the warmer one. Split at zero if the signs differ. Check ' +
          goal,
      ];
    }
    if (a && b && /difference|colder|warmer|how many degrees/i.test(text))
      return [
        'Mark “' + a + '” and “' + b + '” on a number line.',
        'You need the gap between the readings. Which is further to the left?',
        'Count up from the smaller reading to the larger. If zero lies between ' +
          a +
          ' and ' +
          b +
          ', add the two distances to zero.',
      ];
  }
  if (q.typeId === 'r-angles-line' && /right angle is split/i.test(text))
    return [
      'Picture a square corner. The “' + a + '” angle fills only part of it.',
      'The two pieces of a right angle total 90°. Which piece do you know?',
      'Subtract the known piece: 90° − ' + a + '. Check the pieces make one square corner.',
    ];
  if (q.typeId === 'r-digit-value') {
    if (/which digit|what digit|tick the numbers/i.test(text)) {
      const place =
        text.match(
          /(?:the |in )((?:hundred |ten )?thousands?|hundreds?|tens?|millions?|ones?) (?:digit|place)/i,
        )?.[1] ?? 'named';
      return [
        'You need a single digit in the “' + place + '” column. Start with “' + a + '”.',
        'Start at the units on the right. Count left to the ' + place + ' column, ignoring commas.',
        'Cover the other digits. Read only the symbol in the ' +
          place +
          ' column. Keep its value separate from its position.',
      ];
    }
    if (/write this number in digits/i.test(text))
      return [
        'Read “' + text.split('\n').at(-1) + '” in chunks.',
        'Mark the millions, thousands and units groups in the number words.',
        'Write three digits in every group after the first. Fill missing places with zeros and read your number back.',
      ];
    if (/more than|less than/i.test(text)) {
      const add = text.includes('more than');
      return [
        'Start at “' + a + '”. Which place is changing?',
        'Write the change in “' + text + '” in digits. Line up matching columns.',
        (add ? 'Add the change to ' : 'Subtract the change from ') +
          a +
          '. Check if you must carry or exchange.',
      ];
    }
    if (q.input.kind === 'tf')
      return [
        'Write “' + a + '” with one digit per column.',
        'Read the first claim: “' + q.input.statements[0] + '”. Locate its column.',
        'In “' +
          a +
          '”, count places from the units. Test each claim separately, checking whether it asks for a digit or its value.',
      ];
  }
  if (q.typeId === 'r-fraction-context' && !q.sourceId && q.difficulty === 3) {
    const fractions = values.filter((v) => v.includes('/')),
      amount = values.find((v) => !v.includes('/'));
    if (!amount || !fractions.length) return;
    if (fractions.length > 1)
      return [
        'Draw one bar for “' + amount + '”. Both ' + fractions.join(' and ') + ' refer to this same whole.',
        'Find “' +
          fractions[0] +
          '” of ' +
          amount +
          ' first. Start again from ' +
          amount +
          ' for “' +
          fractions[1] +
          '”.',
        'Add the two parts you found. Subtract their sum from ' + amount + ' to find what remains.',
      ];
    const [n, d] = fractions[0].split('/');
    return [
      'The “' + amount + '” is what remains. Draw ' + d + ' equal sections for the unknown whole.',
      'Mark ' +
        n +
        ' of the ' +
        d +
        ' sections for “' +
        fractions[0] +
        '”. The other sections together represent ' +
        amount +
        '.',
      'Divide ' +
        amount +
        ' by (' +
        d +
        ' − ' +
        n +
        ') for one section. Multiply by ' +
        d +
        ' to rebuild the whole.',
    ];
  }
  if (q.typeId === 'r-decimal-context' && a && b) {
    if (!q.sourceId && q.difficulty === 3) {
      const price = text.match(/£[\d,.]*\d|\d+p\b/)?.[0];
      const count = text.replace(price ?? '', '').match(/\d+/)?.[0];
      if (!price || !count) return;
      const share = /cost of one|does one|each friend/i.test(goal);
      return [
        'Is “' +
          price +
          '” the cost of ' +
          (share ? 'the whole group' : 'one item or unit') +
          '? Read ' +
          goal,
        (price.endsWith('p') ? 'Keep “' + price + '” in pence. ' : 'Convert “' + price + '” into pence. ') +
          (share
            ? 'Share it equally between ' + count + ' parts.'
            : 'You need ' + count + ' equal lots of this price.'),
        (share ? 'Divide the total in pence by ' : 'Multiply the price in pence by ') +
          count +
          '. Check whether the box asks for pence or pounds.',
      ];
    }
    if (/÷/.test(text))
      return [
        'Identify the missing number in each division, starting with “' + a + '”.',
        'Check whether you need the number being shared or the number of groups.',
        'Use multiplication to check each row: answer × divisor must give the starting amount.',
      ];
  }
  const polygon = q.body.find((x) => x.b === 'polygon');
  if (q.typeId === 'r-regular-polygon' && !polygon) {
    const angle = values.find((v) => v.endsWith('°'));
    if (/how much bigger/i.test(text))
      return [
        'Compare one angle from each shape in ' + goal,
        'Use the given totals ' +
          values.filter((v) => v.endsWith('°')).join(' and ') +
          '. Divide each by its own number of corners.',
        'Subtract the smaller single angle from the larger single angle. Check both are below 180°.',
      ];
    if (angle && text.includes('playground'))
      return [
        'Imagine walking round the shape. How much do you turn at each corner?',
        'The turn and the inside angle “' + angle + '” form a straight line.',
        'Find 180° − ' + angle + ' first. Divide a full turn of 360° by that result to count the sides.',
      ];
    if (/centre/.test(text))
      return [
        'Picture the full turn at the centre. Read ' + goal,
        'Each side has one equal angle at the centre. Together they make 360°.',
        angle
          ? 'Count how many lots of ' + angle + ' fit in 360°.'
          : 'Divide 360° by the ' + a + ' equal parts.',
      ];
    const sides =
      text.match(/(\d+) sides/)?.[1] || (/square/.test(text) ? '4' : /triangle/.test(text) ? '3' : undefined);
    if (angle && sides)
      return [
        'Sketch a regular polygon with ' + sides + ' sides.',
        'Is “' + angle + '” one angle or the total of all ' + sides + ' angles?',
        /add up to/i.test(goal)
          ? 'Multiply ' + angle + ' by ' + sides + ' for the total.'
          : 'Divide ' + angle + ' by ' + sides + ' to get one angle.',
      ];
  }
  if (q.typeId === 'r-regular-polygon' && polygon) {
    const n = polygon.sides;
    if (polygon.mark === 'spoke' || polygon.mark === 'diagonal') {
      const apex =
        polygon.mark === 'diagonal'
          ? text.includes('add up to')
            ? '(' + a + ' ÷ ' + n + ')'
            : a
          : '(360° ÷ ' + n + ')';
      return [
        'Trace the triangle containing “' + polygon.label + '” inside the ' + n + '-sided shape.',
        polygon.mark === 'diagonal'
          ? 'Two sides of the polygon have equal length. Find the angle between them using ' + apex + '.'
          : 'Two lines from the centre have equal length. Each angle at the centre is 360° ÷ ' + n + '.',
        'Remove the top angle from 180°. Split the rest equally: (180° − ' + apex + ') ÷ 2.',
      ];
    }
    if (polygon.mark === 'centre')
      return [
        'Trace one full turn at the centre of the ' + n + '-sided shape.',
        'There are ' + n + ' equal angles around the centre.',
        'Share 360° equally between those ' + n + ' angles.',
      ];
    if (polygon.mark === 'exterior' && polygon.label.includes('°'))
      return [
        'Find the outside angle “' + polygon.label + '” on the extended side.',
        'It shares a straight line with the inside angle. The pair totals 180°.',
        'Work out 180° − ' + polygon.label + ' for the inside angle.',
      ];
    if (/add up to/i.test(goal))
      return [
        'Count the ' + n + ' corners. You need their total.',
        'Every inside angle is “' + a + '” because the shape is regular.',
        'Add ' + a + ' once for each of the ' + n + ' corners using multiplication.',
      ];
  }
  const table = q.body.find((x) => x.b === 'table');
  if (q.typeId === 'r-complete-table' && table) {
    const intro = text.split(/Complete the table/i)[0].trim();
    const rule = intro.split('\n').at(-1)!;
    const row = table.rows.find((r) => r.some((c) => /\b[A-C]\b/.test(c))) ?? table.rows[0];
    const sample = '“' + row.join(' | ') + '”';
    if (/^m and n/.test(rule))
      return [
        'Find the known letter in ' + sample + '.',
        'Put that value into “' + rule + '”. Which letter remains unknown?',
        'If m is missing, start with the product and subtract the right side. If n is missing, add m to the right side before dividing.',
      ];
    if (/machine|rule|→|=/.test(intro))
      return [
        'Read the rule “' + rule + '”. Find the missing side of ' + sample + '.',
        'If the input is given, follow “' +
          rule +
          '” in order. If the output is given, undo the steps in reverse order.',
        'Substitute your number back into ' +
          sample +
          '. Both sides of the rule must match. Repeat for each gap.',
      ];
    if (/total mass/i.test(intro))
      return [
        'The books are identical. Match “' + a + '” books with “' + b + '”.',
        'Find the mass of one book by dividing ' + b + ' by ' + a + '. The mass per book stays the same.',
        'For a book count, multiply by the mass of one book. For a given mass, divide by the mass of one book.',
      ];
    if (/exactly|total|altogether/i.test(intro))
      return [
        'Every row must give the same total. Read “' + intro.split('\n')[0] + '”.',
        'For ' + sample + ', multiply the known count by the value of one of that kind.',
        'Subtract that amount from the total. Divide what remains by the value of one of the other kind.',
      ];
    if (table.head.length === 3)
      return [
        'Read the headings “' + table.head.join(', ') + '”. Find the total and the two factors.',
        'In ' + sample + ', which number tells you how many groups there are?',
        'Check each row: group count × amount per group = total. Divide when a factor is missing.',
      ];
    return [
      'Match the columns “' + table.head.join('” and “') + '”.',
      'Use the known pair in “' + intro + '” to find the amount for one unit.',
      'Use the unit amount to fill ' + sample + '. Check that the relationship stays the same.',
    ];
  }
}
