import { expect, it } from 'vitest';
import { GPS_ITEMS } from '../english/bank';
import { buildGpsPractice, fromGpsItem } from '../english/gps/paper';
import { GRAMMAR_TOPICS } from '../english/topics';
import { createAttempt } from '../store/model';
import { localDay } from '../stats/daily';
import { mastery, skills } from './mastery';
import { followUps } from './mission';
import { priority, questionTrick, topicTrick, trickFor } from './tricks';

it('has a specific illustrated trick for every skill and lesson', () => {
  const cards = [...skills.map(trickFor), ...GRAMMAR_TOPICS.map(t => topicTrick(t.id, t.typeIds))];
  for (const [title, clue, ...examples] of cards) {
    expect(title).not.toBe('Swap the word');
    expect(clue.length).toBeGreaterThan(20);
    expect(examples.join('')).toMatch(/\[.+\]/);
  }
});

it('does not give away the word class in a hint', () => {
  const questions = buildGpsPractice('HINTS', ['g-word-class'], 'mixed', new Map());
  for (const q of questions) expect(questionTrick(q, true)[0]).toBe('Swap the word');
});

it('uses historical mistakes for this pupil only and keeps the original mark', () => {
  const q = fromGpsItem(GPS_ITEMS.find(i => i.id === 'gi-pronouns-025')!);
  const attempt = createAttempt('a', 'practice', 'OLD001', [q], 1, 'saved', 'gps');
  attempt.marks[0] = 0;
  attempt.markedAt[0] = 2;
  const before = JSON.stringify(attempt);
  expect(priority(mastery([attempt], 'a', localDay(2)))).toEqual(['g-pronouns']);
  expect(priority(mastery([attempt], 'b', localDay(2)))).toEqual([]);
  const extra = followUps('g-pronouns', q, attempt, 0);
  expect(new Set([q, ...extra].map(it => it.sourceId)).size).toBe(3);
  for (const item of extra) expect(questionTrick(item)[0]).toBe('The missing noun');
  expect(JSON.stringify(attempt)).toBe(before);
});
