import { expect, it } from 'vitest';
import { generatePaper } from '../gen/paper';
import { addProfile, createAttempt, emptyStore, setAnswer, submitSession } from '../store/model';
import { newCode, normaliseCode, readReport, reportItems, validCode } from './report';

it('only exports submitted sessions from the linked profile, without touching local work', () => {
  const data = addProfile(addProfile(emptyStore(), 'Sam', 1, 'p'), 'Other', 2, 'other');
  const paper = createAttempt('p', 'daily', 'TESTAB', generatePaper('TESTAB'), 10, 'daily');
  const first = submitSession(paper, 20);
  const draft = setAnswer(first, 8, { whole: '55', num: '', den: '' });
  data.attempts = [draft, { ...first, profileId: 'other', id: 'other' }, { ...paper, id: 'unsubmitted' }];
  const items = reportItems(data, 'p');
  expect([...items.keys()]).toEqual(['profile', 'a-daily']);
  expect(readReport(items, 'p')?.attempts[0].answers[8]).toBeNull();
  expect(data.attempts[0].answers[8]?.whole).toBe('55');
  expect(readReport(items, 'p')?.profile.name).toBe('Sam');
  expect(() => readReport(items, 'other')).toThrow();
  items.set('a-daily', '{"profileId":"p","id":"daily"}');
  expect(() => readReport(items, 'p')).toThrow();
});

it('accepts grouped pairing codes but rejects invalid characters and incomplete codes', () => {
  expect(validCode(newCode())).toBe(true);
  expect(validCode(normaliseCode('abcd efgh-jklm npqr'))).toBe(true);
  expect(validCode('0000000000000000')).toBe(false);
  expect(validCode('ABC')).toBe(false);
});
