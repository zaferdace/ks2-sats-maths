import { expect, it } from 'vitest';
import { GPS_ITEMS, READING_TEXTS, SPELLING_WORDS } from '../english/bank';
import { fromGpsItem } from '../english/gps/paper';
import { GENERATORS } from '../english/gps/generated';
import { readingQuestions } from '../english/reading';
import { spellingQuestion } from '../english/spelling';
import { createRng } from '../gen/rng';
import { getReasoningType } from '../gen/reasoning/registry';
import { REASONING_ITEMS, fromReasoningItem } from '../gen/reasoning/bank';
import type { ItemQuestion, Difficulty } from '../gen/types';
import { hintsFor } from './hints';

const generated = (type: string, difficulty: Difficulty, n: number): ItemQuestion => ({
  format: 'reasoning',
  typeId: 'r-' + type,
  marks: 2,
  difficulty,
  ...getReasoningType('r-' + type).generate(createRng('V9' + n), difficulty),
});
const gps = (id: string) => hintsFor(fromGpsItem(GPS_ITEMS.find((x) => x.id === 'gi-' + id)!));
const past = (id: string) => hintsFor(fromReasoningItem(REASONING_ITEMS.find((x) => x.id === 'rp-' + id)!));
it('matches every change to its independent marking explanation, including legacy saved questions', () => {
  for (let n = 0; n < 500; n++) {
    const q = generated('percent-context', 2, n);
    const up = q.explain!.includes('Add this on');
    expect(q.percentChange).toBe(up ? 'increase' : 'decrease');
    const original = JSON.stringify(q);
    expect(hintsFor(q)[2]).toContain(up ? 'Add the change' : 'Subtract this part');
    expect(hintsFor({ ...q, percentChange: undefined })).toEqual(hintsFor(q));
    expect(JSON.stringify(q)).toBe(original);
  }
  expect(hintsFor(generated('percent-context', 2, 8))[2]).toContain('Add the change back to “40 cm”');
});
it('distinguishes substitution, reverse rules and forward rules', () => {
  for (let n = 0; n < 200; n++) {
    expect(hintsFor(generated('equation', 3, n))[1]).toContain('Substitute');
    expect(hintsFor(generated('formula', 3, n))[2]).toMatch(/Divide the remainder/);
    expect(hintsFor(generated('formula', 1, n))[2]).toMatch(/Multiply.*add/);
  }
  expect(hintsFor(generated('equation', 3, 0))[2]).toContain('2 × 2 − 5 × 2');
  expect(past('2024-3-22b')[2]).toMatch(/Subtract 4 from 25.*divide.*3/);
  expect(past('2024-3-22a')[2]).toMatch(/Multiply 12 by 3/);
});
it('uses the requested club, row or column, and inverse operations only for missing parts', () => {
  expect(hintsFor(generated('table', 1, 0)).join(' ')).toMatch(/Drama.*Add 16 and 12/);
  for (let n = 0; n < 200; n++) {
    const q = generated('table', 1, n);
    const table = q.body.find((b) => b.b === 'table')!;
    const task = q.body.at(-1)!;
    if (task.b !== 'text') throw Error('missing question');
    const row = table.rows.find((r) => task.text.includes('**' + r[0] + '**'));
    const steps = hintsFor(q);
    expect(steps[2]).toMatch(/^Add /);
    if (row) expect(steps[2]).toContain(row[1] + ' and ' + row[2]);
    else expect(steps[0]).toContain('column');
    expect(hintsFor(generated('table', 2, n))[2]).toMatch(/Subtract/);
    expect(hintsFor(generated('table', 3, n))[2]).toMatch(/largest|smallest/);
  }
  expect(hintsFor(generated('complete-table', 3, 10))[1]).toMatch(/1,400 g by 4/);
});
it('distinguishes 2D properties, circle lengths and coordinate tasks', () => {
  for (let n = 0; n < 200; n++) {
    expect(hintsFor(generated('shapes', 1, n)).join(' ')).not.toMatch(/apex|hidden base/);
    const q = generated('shapes', 2, n);
    const block = q.body[0];
    if (block.b === 'text' && block.text.includes('circle'))
      expect(hintsFor(q)[2]).toContain(block.text.startsWith('The **radius') ? 'Double' : 'Halve');
  }
  expect(hintsFor(generated('coordinates', 3, 0))[2]).toMatch(/Repeat.*M.*B/);
});
it('preserves direction and purpose for active and passive tasks regardless of layout', () => {
  for (const id of ['034', '040', '048', '029'])
    expect(gps('active-passive-' + id)[2]).toContain('Start with the doer');
  for (const id of ['022', '009', '033', '044'])
    expect(gps('active-passive-' + id)[2]).toContain('receiver first');
  expect(gps('active-passive-046')[2]).toMatch(/writer/);
  expect(gps('active-passive-002')[2]).toMatch(/performs/);
});
it('uses the marked word occurrence and teaches sound without naming the requested class', () => {
  for (let n = 0; n < 600; n++) {
    const q = GENERATORS['g-word-class'](createRng('V9' + n), 2)!;
    const block = q.body[0];
    if (block.b !== 'text') throw Error('missing text');
    const sentence = block.text
      .split('\n')
      .find((l) => l.includes('__'))!
      .replaceAll('**', '')
      .replace(/__[^_]+__/, '___');
    const clue = hintsFor(q)[1].match(/Read “([^”]+)”/)?.[1];
    expect(clue).toBeTruthy();
    expect(sentence).toContain(clue!);
  }
  for (const id of ['001', '004', '008', '013', '020', '025', '058'])
    expect(gps('determiners-' + id)[1]).toContain('first sound');
  expect(gps('determiners-020')[1]).toContain('you');
  expect(gps('determiners-008')[1]).toContain('hear the h');
  expect(gps('past-2018-021').join(' ')).not.toMatch(/determiner/i);
  expect(gps('past-2019-049c').join(' ')).not.toMatch(/route/);
});
it('references real passage words rather than question instructions', () => {
  for (const story of READING_TEXTS)
    for (const q of readingQuestions(story)) {
      const steps = hintsFor(q);
      if (story.genre === 'poetry') expect(steps.join(' ')).not.toMatch(/paragraph/i);
      const cue = steps[1].match(/^Find “([^”]+)” in /)?.[1];
      if (cue) {
        expect(cue).not.toMatch(/^(each|whole|statement|suggest|they|these|best|summary)$/i);
        expect(story.paragraphs.join(' ')).toMatch(new RegExp('\\b' + cue + '\\b', 'i'));
      }
    }
});
it('teaches spelling patterns in place of vowel counts', () => {
  for (const entry of SPELLING_WORDS) {
    const step = hintsFor(spellingQuestion(entry))[1];
    expect(step).not.toMatch(/count the vowel|position 0|middle pair/i);
    if (entry.word === 'orchestra') expect(step).toMatch(/ch makes a k sound/i);
  }
});
