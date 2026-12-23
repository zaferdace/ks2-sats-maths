import { createRng } from '../gen/rng';
import type { ItemQuestion } from '../gen/types';

export const steps = ['Find the question', 'Find the clues', 'Make a plan', 'Choose the unit', 'Check it'];
const prompts = [
  'What are you trying to find?',
  'Which clues do you need?',
  'Which plan works?',
  'How should the answer be written?',
  'What must be true about the answer?',
];
type Pick = [string, string, string, string]; // target, two distractors and feedback
type Case = [string, string, Pick, Pick, Pick, Pick, Pick];

// Save the actual choices with each paper so future edits never change a child's review.
export function buildDetective(code: string): ItemQuestion[] {
  const rng = createRng(code);
  const who = rng.pick(['Chloe', 'Sam', 'Alex', 'Asha', 'Ben', 'Ava']);
  const cash = rng.int(4, 20) * 4;
  const laps = rng.int(6, 12);
  const n = rng.int(5, 9);
  const total = rng.int(4, 12) * 5;
  const cases: Case[] = [
    [
      'r-percent-context',
      who + ' has £' + cash + ' and spends 25% on 2 books. How much money is left?',
      ['Money left', 'Money spent', 'Price per book', 'Left means the part still in the purse.'],
      [
        'Starting money and 25%',
        '25% and 2 books',
        'Only the book count',
        'The percentage covers both books together.',
      ],
      [
        'Take a quarter away from the start',
        'Stop at one quarter',
        'Halve the starting money',
        'Cross out one of four equal parts. Keep the other three.',
      ],
      ['Pounds', 'Books', 'Percent', 'The question asks for money.'],
      [
        'More than half but less than the start',
        'Less than a quarter',
        'More than the start',
        'Spending a quarter leaves most of the money.',
      ],
    ],
    [
      'r-convert',
      who + ' runs ' + laps + ' laps of a 400 m track in 30 minutes. How far is that in kilometres?',
      ['Total distance', 'Time per lap', 'Speed', 'How far asks for a distance.'],
      ['Laps and metres per lap', 'Time and laps', 'Time and track length', 'Each lap adds another 400 metres.'],
      [
        'Multiply, then convert metres to km',
        'Divide laps by 400',
        'Multiply time by laps',
        'Find all the metres first. A kilometre holds 1,000 of them.',
      ],
      ['km', 'm', 'km/h', 'Read the last word again.'],
      [
        'Between 2 and 5 km',
        'Less than 400 m',
        'Over 100 km',
        'Five laps make 2 km and even twelve laps fall short of 5 km.',
      ],
    ],
    [
      'r-remainders',
      'A van seats ' +
        n +
        ' passengers. There are ' +
        (n * 4 + 2) +
        ' passengers and 6 bags in the boot. What is the least number of trips needed?',
      ['Trips for everyone', 'Spare seats', 'Passengers left behind', 'Everyone must travel.'],
      ['Passengers and seats', 'Seats and bags', 'Passengers and bags', 'Bags in the boot take no seats.'],
      [
        'Divide and round up if needed',
        'Drop any remainder',
        'Add seats to passengers',
        'Even one extra passenger needs another trip.',
      ],
      ['Whole trips', 'Passengers', 'Seats', 'Part of a trip cannot carry the last people.'],
      ['More than four trips', 'One trip', 'Exactly four trips', 'Four full loads still leave two people.'],
    ],
    [
      'r-time',
      'A film starts at 14:45 in screen ' + n + ' and lasts 50 minutes. When will it end?',
      ['Finish time', 'Film length', 'Start time', 'When asks for a clock reading.'],
      ['14:45 and 50 minutes', 'Screen and duration', 'Screen and start', 'The screen number is just a label.'],
      [
        'Jump to 15:00, then add the rest',
        'Take 50 minutes away',
        'Add 50 as hundredths',
        'A clock rolls over at 60 minutes.',
      ],
      ['Hours and minutes on a clock', 'Minutes only', 'Days', 'Write a time of day.'],
      [
        'Between 15:00 and 16:00',
        'Before 14:45',
        'After 17:00',
        'The film crosses the hour but lasts less than an hour.',
      ],
    ],
    [
      'r-ratio-share',
      'Red and blue beads are in the ratio 2 : 3. There are ' + total + ' beads altogether. How many are blue?',
      ['Blue beads', 'All beads', 'Red beads', 'Blue is the second colour named.'],
      [
        'Both ratio parts and the total',
        'Just 3 and the total',
        'Just 2 and 3',
        'The total covers all five parts.',
      ],
      [
        'Divide by 5, then take 3 parts',
        'Divide by 3 only',
        'Multiply the total by 3',
        'Find one part before building the blue group.',
      ],
      ['Beads', 'Percent', 'Grams', 'How many asks for a count.'],
      [
        'More than half but fewer than all',
        'Fewer than half',
        'More than all',
        'Blue takes three parts out of five.',
      ],
    ],
    [
      'r-angles-line',
      'Two angles on a straight line add up to 180°. One is ' + (n * 10 - 5) + '°. How large is the other?',
      ['Missing angle', 'Known angle', 'Sum of both', 'Other points to the unknown angle.'],
      ['Known angle and 180°', 'Only the known angle', 'Known angle and 360°', 'A straight line is half a turn.'],
      [
        'Subtract the known angle from 180°',
        'Halve the known angle',
        'Subtract from a full turn',
        'Remove the known part of the half-turn.',
      ],
      ['Degrees', 'Centimetres', 'Square centimetres', 'An angle measures turn.'],
      ['Between 90° and 180°', 'Less than 90°', 'Over 180°', 'The smaller angle uses less than half the line.'],
    ],
    [
      'r-volume',
      'A box is ' + n + ' cm long, 3 cm wide and 2 cm tall. What is its volume?',
      ['Space inside', 'Area of the base', 'Length around the base', 'Imagine filling the box with cubes.'],
      [
        'All three lengths',
        'Only length and width',
        'Only height',
        'Each layer has a base and you need the layer count.',
      ],
      [
        'Multiply the base area by the height',
        'Add all three lengths',
        'Stop after finding base area',
        'Stack two identical layers.',
      ],
      ['cm³', 'cm²', 'cm', 'The units are little cubes.'],
      ['Between 20 and 60 cm³', 'Below 10 cm³', 'Above 100 cm³', 'Each centimetre of length adds six cubes.'],
    ],
    [
      'r-fraction-context',
      who + ' reads one third of ' + ((n * 12 === 84) ? 'an ' : 'a ') + n * 12 + '-page book on Monday. How many pages are still unread?',
      ['Unread pages', 'Pages read', 'Total pages', 'Still unread means what remains.'],
      [
        'Total pages and one third',
        'Only one third',
        'Day and total',
        'You need the whole and the fraction already read.',
      ],
      [
        'Split into thirds and keep two',
        'Keep one third',
        'Subtract 3 pages',
        'One part is read and two are left.',
      ],
      ['Pages', 'Days', 'Books', 'Count the pages still to read.'],
      [
        'More than half the book',
        'Less than half the book',
        'More than a whole book',
        'Two of three equal pieces exceed half.',
      ],
    ],
    [
      'r-lcm',
      'Two lights flash together at noon. One flashes every 4 seconds, the other every ' +
        (n * 2 + 1) +
        ' seconds. How long until they next flash together?',
      [
        'Waiting time for a match',
        'Slower interval',
        'Number of flashes',
        'Next together means the first shared time after zero.',
      ],
      [
        'Both intervals and a shared start',
        'Only 4 seconds',
        'Only the longer interval',
        'Both patterns start at the same instant.',
      ],
      [
        'List multiples until the first shared positive time',
        'Add the intervals',
        'Find their difference',
        'Look for the first match in two lists.',
      ],
      ['Seconds', 'Flashes', 'Lights', 'The intervals are measured in seconds.'],
      [
        'Longer than the slower interval',
        'Exactly 4 seconds',
        'Less than 4 seconds',
        'The slower interval is odd so its first flash cannot land on a multiple of four.',
      ],
    ],
    [
      'r-rounding',
      'A stadium holds ' + (n * 1000 + 650) + ' fans. Round the capacity to the nearest thousand.',
      ['Approximate capacity', 'Exact capacity', 'Empty seats', 'Nearest asks for an estimate.'],
      [
        'Thousands and hundreds digits',
        'Tens and ones digits',
        'Just the ones digit',
        'The next digit to the right decides.',
      ],
      [
        'Check the hundreds digit to round thousands',
        'Round to tens',
        'Always round down',
        'Five or more sends the thousands up one.',
      ],
      ['Fans', 'Stadiums', 'Percent', 'Keep the original unit.'],
      [
        'Above the exact count by less than 500',
        'Below the exact count',
        'Over 1,000 above the count',
        '650 is closer to the next thousand than the previous one.',
      ],
    ],
  ];
  return rng.shuffle(cases).flatMap(([typeId, story, ...picks]) =>
    picks.map(([right, b, c, explain], i): ItemQuestion => {
      const options = rng.shuffle([right, b, c]);
      return {
        format: 'reasoning',
        typeId,
        difficulty: 1,
        marks: 1,
        explain,
        body: [
          { b: 'text', text: story },
          { b: 'text', text: prompts[i] },
        ],
        input: { kind: 'choice', options, pick: 1 },
        answer: String(options.indexOf(right)),
      };
    }),
  );
}
