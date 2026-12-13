import book from './book.svg?raw';
import paper from './paper.svg?raw';
import detective from './detective.svg?raw';
import balance from './balance.svg?raw';
import underline from './underline.svg?raw';
import shades from './shades.svg?raw';
import medal from './medal.svg?raw';
import trophy from './trophy.svg?raw';

export interface Award {
  max: number;
  title: string;
  tip: string;
  background: string;
  drawing: string;
}

const awards: Award[] = [
  {
    max: 29,
    title: 'Back to the example',
    tip: 'Read one worked example, then try its first step.',
    background: '#e9e7df',
    drawing: book,
  },
  {
    max: 49,
    title: 'Oops. Upside down!',
    tip: 'Try one missed question again with a grown-up.',
    background: '#e4eddf',
    drawing: paper,
  },
  {
    max: 64,
    title: 'Detective mode',
    tip: 'Find the first step where your answer went wrong.',
    background: '#e0eae7',
    drawing: detective,
  },
  {
    max: 74,
    title: 'Steady that pencil…',
    tip: 'Cover the answer and redo one correction.',
    background: '#deeef1',
    drawing: balance,
  },
  {
    max: 84,
    title: 'One more look',
    tip: 'Underline the key words in a question you missed.',
    background: '#e5e9f3',
    drawing: underline,
  },
  {
    max: 89,
    title: 'You did that!',
    tip: 'Strong score. Can you explain a tricky answer?',
    background: '#e9e5f5',
    drawing: shades,
  },
  {
    max: 94,
    title: 'Medal moment!',
    tip: 'Excellent work. Pick a method worth remembering.',
    background: '#f6e7cc',
    drawing: medal,
  },
  {
    max: 100,
    title: 'I can carry it!',
    tip: 'Brilliant work. Slightly enormous trophy.',
    background: '#f8eac8',
    drawing: trophy,
  },
];

/** Uses the same whole percentage as the score ring. */
export function resultAward(percent: number) {
  return awards.find(({ max }) => percent <= max);
}
