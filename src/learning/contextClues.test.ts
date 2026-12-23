import { it, expect } from 'vitest';
import { GPS_ITEMS } from '../english/bank';
import { fromGpsItem } from '../english/gps/paper';
import { GENERATORS } from '../english/gps/generated';
import { createRng } from '../gen/rng';
import { hintsFor } from './hints';

function steps(id: string, seed: string) {
  return hintsFor(fromGpsItem(GPS_ITEMS.find((item) => item.id === id)!, createRng(seed)));
}

it.each([
  ['relative-pronouns-001', 'finish line', 'subject'],
  ['relative-pronouns-002', 'Dad', 'object'],
  ['relative-pronouns-009', 'bag', 'ownership'],
  ['relative-pronouns-010', 'swim', 'person'],
  ['relative-pronouns-011', 'town', 'vehicle'],
  ['relative-pronouns-015', 'paintings', 'belonging'],
  ['relative-pronouns-022', 'skeleton', 'commas'],
  ['past-2025-018', 'potatoes', 'verb'],
  ['past-2019-008', 'music', 'case'],
  ['past-2019-036', 'Polish', 'capital'],
])('teaches the role of the gap in %s even after shuffling', (id, context, role) => {
  const clues = steps('gi-' + id, 'a');
  expect(new Set(clues).size).toBe(3);
  expect(clues).toEqual(steps('gi-' + id, 'b'));
  expect(clues.join(' ')).toContain(context);
  expect(clues.join(' ')).toContain(role);
  expect(clues.join(' ')).not.toMatch(/\b(who|whose|which)\b|Look immediately before/i);
});

it('separates the listener, time phrase and dependent clause from distractors', () => {
  expect(steps('gi-commas-031', 'a')[0]).toContain('person being drawn');
  expect(steps('gi-commas-031', 'a')[1]).toContain('Noah, can we draw?');
  expect(steps('gi-extension-059', 'a').join(' ')).not.toContain('dawn the birds');
  expect(steps('gi-conjunctions-013', 'a').join(' ')).not.toMatch(/\bwhen\b/i);
});

it.each([
  [120, 2, 'time detail'],
  [309, 3, 'how was the message written'],
  [223, 3, 'equipment'],
  [680, 2, 'owns the dog'],
  [305, 3, "great-grandmother's adventures"],
] as const)('uses the preposition in context QT4-%i', (n, d, expected) => {
  const q = GENERATORS['g-find-word'](createRng('QT4-' + n), d)!;
  expect(hintsFor(q).join(' ')).toContain(expected);
  if (n === 305) {
    for (const index of [0, 2]) expect(hintsFor(q)[index]).toContain('what she had never heard about');
  }
});

it.each([
  [835, 1],
  [1641, 2],
  [375, 2],
  [140, 2],
  [425, 3],
] as const)('recognises names ending in s QT4-%i', (n, d) => {
  expect(hintsFor(GENERATORS['g-word-class'](createRng('QT4-' + n), d)!)[2]).toContain('another name');
});
