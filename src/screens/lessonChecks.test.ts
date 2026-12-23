import { it, expect } from 'vitest';
import { GRAMMAR_TOPICS } from '../english/topics';
import { MATHS_TOPICS } from '../gen/reasoning/topics';
import { lessonChecks } from './lessonChecks';
import { resultAward } from '../report/eraser/awards';

it.each([...GRAMMAR_TOPICS, ...MATHS_TOPICS])('has four usable lesson stages for $id', ({ id, learn }) => {
  const [prompt, answer, other, reason] = lessonChecks[id];
  expect(answer).not.toEqual(other);
  expect([prompt, answer, other, reason].every((x) => x.trim().length)).toBe(true);
  expect(learn.some((b) => /^Worked example/i.test(b.heading))).toBe(true);
  expect(learn.some((b) => /^Watch out/i.test(b.heading))).toBe(true);
  expect(learn.some((b) => !/^Watch out|^Worked example/i.test(b.heading))).toBe(true);
});
it('keeps eight distinct animated score scenes', () => {
  const drawings = Array.from({ length: 101 }, (_, i) => resultAward(i)!.drawing);
  expect(new Set(drawings).size).toBe(8);
  expect(drawings.every((d) => d.includes('<svg'))).toBe(true);
});
