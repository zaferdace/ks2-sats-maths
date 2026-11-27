import { describe, expect, it } from 'vitest';
import { REASONING_TYPES } from './registry';
import { MATHS_TOPICS } from './topics';

const TYPES = new Set(REASONING_TYPES.map((t) => t.id));

describe('reasoning topics', () => {
  it('cover every reasoning question type exactly once', () => {
    const listed = MATHS_TOPICS.flatMap((t) => t.typeIds);
    expect(listed.filter((id) => !TYPES.has(id))).toEqual([]);
    expect(new Set(listed).size).toBe(listed.length);
    expect([...TYPES].filter((id) => !listed.includes(id))).toEqual([]);
  });

  it.each(MATHS_TOPICS.map((t) => [t.id, t] as const))('%s is complete', (_id, t) => {
    expect(t.title.trim()).not.toBe('');
    expect(t.blurb.trim()).not.toBe('');
    expect(t.inTheTest.trim()).not.toBe('');
    expect(t.inTheTest).not.toBe('TODO');
    expect(t.learn.length).toBeGreaterThanOrEqual(3);
    for (const block of t.learn) {
      expect(block.heading.trim()).not.toBe('');
      expect(block.text.trim()).not.toBe('');
      expect(block.text.length).toBeLessThanOrEqual(520);
    }
  });
});
