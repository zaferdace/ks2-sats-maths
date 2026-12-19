import { awaitingMark, isBlank, maxMarks, type AnswerInput } from '../answer/answer';
import { isItem, type ItemQuestion } from '../gen/types';
import type { Attempt } from '../store/model';

export function senseCheck(q: ItemQuestion, a: AnswerInput | null) {
  if (q.input.kind !== 'number' || !a?.boxes) return;
  const [value, minutes] = a.boxes;
  if (q.input.layout === 'time' && Number(minutes) >= 60)
    return 'A clock moves to the next hour after 59 minutes. Check the minutes.';
  if (!value || q.input.boxes.length !== 1) return;
  const v = Number(value);
  const story = q.body
    .map((b) => (b.b === 'text' ? b.text : ''))
    .join(' ')
    .replaceAll('*', '');
  if (q.typeId.startsWith('r-angles-') && v > 360 && q.typeId !== 'r-angles-polygon')
    return 'That is more than a full turn. Check which angle is marked.';
  if (q.typeId === 'r-convert' && /lap/i.test(story) && /kilometre|km/i.test(story) && v >= 1000)
    return v >= 40000
      ? 'That is about a trip around Earth or more. Check the distance unit.'
      : 'Thousands of kilometres on a track? Check the distance unit.';
  const amount = story.match(/£([0-9]+(?:[.][0-9]+)?)/);
  const pct = story.match(/([0-9]+)%/);
  if (
    amount &&
    pct &&
    /left|remain/i.test(story) &&
    /spen|spent/i.test(story) &&
    Number(pct[1]) !== 50 &&
    Math.abs(v - (Number(amount[1]) * Number(pct[1])) / 100) < 0.001
  )
    return 'Read the last line again. Is this the amount spent or the amount left?';
}

export const labels = [
  'Question understanding',
  'Calculation',
  'Unit conversion',
  'Missing step',
  'Concept gap',
  'Time management',
  'Other reasoning',
];
export const evidence = [
  'Goal or clue missed in Detective Mode',
  'Arithmetic answers to revisit',
  'Wrong unit choice or conversion to revisit',
  'First step missed or part given instead of remainder',
  'Estimate or maths concept to revisit',
  'Questions taking over 3 minutes',
  'Ask your child to explain their approach. The answer alone does not show which step went wrong.',
];
export function signals(attempts: Attempt[], since: number) {
  const rows = labels.map(() => [] as { a: Attempt; i: number; at: number }[]);
  for (const a of attempts) {
    if (a.paper !== 'reasoning' && a.paper !== 'arithmetic') continue;
    a.questions.forEach((q, i) => {
      const at = a.markedAt[i],
        answer = a.answers[i];
      if (at == null || at < since || awaitingMark(q, answer)) return;
      const add = (k: number) => rows[k].push({ a, i, at });
      if (!a.detective && a.timeMs[i] > 180000) add(5);
      if (a.marks[i] === null || a.marks[i] === maxMarks(q) || isBlank(answer)) return;
      if (a.detective) add([0, 0, 3, 2, 4][i % 5]);
      else if (a.paper === 'arithmetic') add(1);
      else if (['r-convert', 'r-time-units', 'r-conversion-graph'].includes(q.typeId)) add(2);
      else if (isItem(q) && senseCheck(q, answer)?.includes('spent')) add(3);
      else add(6);
    });
  }
  return rows;
}
