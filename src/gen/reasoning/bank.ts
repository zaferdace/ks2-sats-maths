// Ready-made reasoning questions: real questions from past KS2 mathematics tests (Crown copyright,
// Open Government Licence v3.0). They sit beside the generated ones: a paper takes a few the pupil
// has not seen, and a practice on a question type mixes them in.
import type { Attempt } from '../../store/model';
import { isItem, type Block, type Difficulty, type InputSpec, type ItemQuestion } from '../types';

export interface ReasoningItem {
  /** "rp-2025-2-07": year, paper (2 or 3), question number (with a part letter: 07a). */
  id: string;
  /** The reasoning template whose skill this question tests (its row in the report). */
  typeId: string;
  difficulty: Difficulty;
  marks: 1 | 2;
  body: Block[];
  input: InputSpec;
  answer: string;
  /** Worked solution: two to four short lines, the last reaching the answer. */
  explain: string;
  source: { year: number; paper: 2 | 3; question: string };
}

const files = import.meta.glob<{ default: ReasoningItem[] }>('./content/items-*.json', { eager: true });

export const REASONING_ITEMS: readonly ReasoningItem[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .flatMap(([, mod]) => mod.default);

export const sourceLabel = (item: ReasoningItem): string =>
  `KS2 SATs ${item.source.year}, Paper ${item.source.paper}, question ${item.source.question}`;

/** A bank item as a question in a paper. */
export const fromReasoningItem = (item: ReasoningItem): ItemQuestion => ({
  format: 'reasoning',
  typeId: item.typeId,
  difficulty: item.difficulty,
  marks: item.marks,
  body: item.body,
  input: item.input,
  answer: item.answer,
  explain: item.explain,
  sourceId: item.id,
  source: sourceLabel(item),
});

/** Bank questions this pupil has already been given, in any paper or practice. */
export function seenReasoningItems(attempts: Attempt[]): Set<string> {
  const seen = new Set<string>();
  for (const a of attempts) for (const q of a.questions) if (isItem(q) && q.format === 'reasoning' && q.sourceId) seen.add(q.sourceId);
  return seen;
}
