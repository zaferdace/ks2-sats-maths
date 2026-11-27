// Every reasoning question carries a worked solution with its own numbers, and no template asks
// the same thing in the same words every time.
import { describe, expect, it } from 'vitest';
import { createRng } from '../rng';
import type { Difficulty, ItemQuestion } from '../types';
import { solutionProblems } from './checks';
import { reasoningKey } from './paper';
import { REASONING_TYPES } from './registry';

const SEEDS = 400;
const LEVELS: Difficulty[] = [1, 2, 3];

const make = (type: (typeof REASONING_TYPES)[number], d: Difficulty, s: number): ItemQuestion => ({
  format: 'reasoning',
  typeId: type.id,
  difficulty: d,
  marks: 1,
  ...type.generate(createRng(`sol/${type.id}/${d}/${s}`), d),
});

/** The wording with numbers, fractions and names taken out: one "way of asking". */
const skeleton = (q: ItemQuestion) =>
  q.body
    .flatMap((b) => (b.b === 'text' ? [b.text] : []))
    .join(' ')
    .replace(/\[\[[^\]]+\]\]/g, 'F')
    .replace(/[\d,.]+/g, '#')
    .replace(/\b[A-Z][a-z]+\b/g, 'N');

/** Word problems: the story must change, not only the numbers, as it does in the real test. */
const STORIES = [
  'r-money', 'r-multistep', 'r-remainders', 'r-inverse', 'r-fraction-context', 'r-decimal-context', 'r-percent-context',
  'r-recipe', 'r-ratio-share', 'r-scale', 'r-two-unknowns', 'r-time', 'r-convert', 'r-mean', 'r-lcm', 'r-best-value',
];
const MIN_STORIES = 5;
/** Fewer different questions than this at one level and a pupil soon meets repeats. */
const MIN_DISTINCT = 30;

describe.each(REASONING_TYPES.map((t) => [t.id, t] as const))('%s', (_id, type) => {
  it.each(LEVELS)('difficulty %i: every question has a worked solution that reaches its answer', (d) => {
    const failures: string[] = [];
    for (let s = 0; s < SEEDS && failures.length < 3; s++) {
      const q = make(type, d, s);
      failures.push(...solutionProblems(q).map((p) => `${p}: ${reasoningKey(q).slice(0, 120)} || ${q.explain ?? ''}`));
    }
    expect(failures).toEqual([]);
  });

  it.each(LEVELS)('difficulty %i: enough different questions', (d) => {
    const keys = new Set<string>();
    const stories = new Set<string>();
    for (let s = 0; s < SEEDS; s++) {
      const q = make(type, d, s);
      keys.add(reasoningKey(q));
      stories.add(skeleton(q));
    }
    expect(keys.size, 'different questions').toBeGreaterThanOrEqual(MIN_DISTINCT);
    if (STORIES.includes(type.id)) expect(stories.size, 'different stories').toBeGreaterThanOrEqual(MIN_STORIES);
  });
});
