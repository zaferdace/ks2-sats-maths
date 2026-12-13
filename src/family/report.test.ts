import { expect, it } from 'vitest';
import { generatePaper } from '../gen/paper';
import { addProfile, createAttempt, emptyStore, setAnswer, submitSession } from '../store/model';
import { combineReports, progressView, newCode, normaliseCode, readReport, reportItems, validCode } from './report';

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

it('combines profiles by explicit link, keeps independent papers with the same score and never imports drafts', () => {
  const tablet = addProfile(emptyStore(), 'Mert', 1, 'p');
  const mac = addProfile(emptyStore(), 'Gamze', 2, 'q');
  const paper = createAttempt('p', 'daily', 'TESTAB', generatePaper('TESTAB'), 10, 'daily');
  const first = submitSession(paper, 20);
  tablet.attempts = [first];
  mac.attempts = [{ ...first, profileId: 'q' }, { ...first, id: 'second', profileId: 'q' }];
  mac.schoolTests = [
    { id: 'school', profileId: 'q', date: '2026-03-01', marks: { arithmetic: 35 }, scaled: {} },
    { id: 'sibling', profileId: 'r', date: '2026-03-02', marks: {}, scaled: {} },
  ];
  expect(readReport(reportItems(mac, 'q'), 'q')?.schoolTests).toEqual([]);
  const remote = readReport(reportItems(mac, 'q', true), 'q')!;
  const original = readReport(reportItems(tablet, 'p', true), 'p')!;
  const all = combineReports(original.profile, [original, remote]);
  expect(all.profile.name).toBe('Mert');
  expect(all.attempts).toHaveLength(2);
  expect(all.attempts.every(a => a.profileId === 'p')).toBe(true);
  expect(all.schoolTests).toEqual([{ ...mac.schoolTests[0], profileId: 'p' }]);
  const view = progressView(tablet, tablet.profiles[0], { ...remote, profile: original.profile });
  expect(view.attempts.find(a => a.id === 'second')?.abandonedAt).toBeTruthy();
  expect(view.attempts.find(a => a.id === 'daily')?.abandonedAt).toBeUndefined();
  expect(tablet.attempts).toEqual([first]);
  expect(mac.profiles[0].name).toBe('Gamze');
  expect(mac.attempts[0].profileId).toBe('q');
  expect([...reportItems(tablet, 'p', true).keys()]).toEqual(['profile', 'a-daily']);
});
