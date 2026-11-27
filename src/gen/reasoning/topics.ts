// Reasoning topics the pupil can learn and practise one at a time (the maths "Topics" card).
// The explanations live in content/topics.json; each topic names the question types it practises.
import type { LearnBlock } from '../../english/topics';
import topicsJson from './content/topics.json';

export type MathsTopicGroup = 'number' | 'fractions-ratio' | 'measure-shape' | 'data-algebra';

export const MATHS_TOPIC_GROUPS: Record<MathsTopicGroup, string> = {
  number: 'Number and calculation',
  'fractions-ratio': 'Fractions, percentages and ratio',
  'measure-shape': 'Measurement and shape',
  'data-algebra': 'Statistics and algebra',
};

export interface MathsTopic {
  id: string;
  title: string;
  group: MathsTopicGroup;
  /** One line under the title: what the topic is, in the pupil's words. */
  blurb: string;
  /** Reasoning question types a practice draws from. */
  typeIds: string[];
  /** How the real test asks about it: one or two sentences. */
  inTheTest: string;
  learn: LearnBlock[];
  sources?: string[];
}

export const MATHS_TOPICS: readonly MathsTopic[] = topicsJson as MathsTopic[];

const BY_ID = new Map(MATHS_TOPICS.map((t) => [t.id, t]));
export const mathsTopic = (id: string): MathsTopic | undefined => BY_ID.get(id);
