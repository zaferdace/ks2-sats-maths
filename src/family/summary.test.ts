import { expect, it } from 'vitest';
import { weeks, difference, filterRows, type Row } from './summary';

const now = new Date(2026, 2, 30, 12).getTime();
const monday = new Date(2026, 2, 30).getTime();
const row: Row = {
  attemptId: 'a',
  paper: 'reasoning',
  paperCode: 'CODE01',
  mode: 'full',
  day: null,
  at: now,
  from: 0,
  to: 25,
  score: 28,
  pending: 0,
  total: 35,
  timeMs: 10000,
  mock: true,
  name: 'Reasoning',
  detail: 'Timed mock · No hints',
  pct: 80,
  eligible: true,
};
it('uses local Monday boundaries, weights marks, keeps gaps and excludes unmarked work from percentages', () => {
  const rows: Row[] = [
    row,
    { ...row, at: monday, score: 2, total: 5 },
    { ...row, at: monday - 1, score: 0 },
    { ...row, paper: 'gps', pending: 1 },
    { ...row, pending: 2 },
  ];
  expect(weeks(rows, now, 3)).toMatchObject([
    { count: 0, maths: null, english: null },
    { count: 1, maths: 0, english: null },
    { count: 4, maths: 75, english: null, start: monday },
  ]);
});
it('combines subject, paper, mode and local date filters without changing the source history', () => {
  const practice: Row = { ...row, mode: 'practice', mock: false, eligible: false, paper: 'gps' };
  const daily: Row = { ...row, mode: 'daily', mock: false, eligible: false, day: 2 };
  const old: Row = { ...row, at: new Date(2025, 11, 31).getTime(), mock: false, eligible: false };
  const rows = [row, practice, daily, old];
  const snapshot = structuredClone(rows);
  expect(filterRows(rows, '', '', 0, now)).toEqual(snapshot);
  expect(filterRows(rows, 'reasoning', 'Full paper', 0, now)).toEqual([old]);
  expect(filterRows(rows, 'maths', 'Full paper', 30, now)).toEqual([]);
  expect(filterRows(rows, 'maths', 'Daily', 1, now)).toEqual([daily]);
  expect(filterRows(rows, 'english', 'Practice', 7, now)).toEqual([practice]);
  expect(filterRows(rows, '', 'Mock', 0, now)).toEqual([row]);
  expect(filterRows([{ ...row, score: 35 }, row, { ...row, pending: 1 }], '', 'Mistakes', 0, now)).toEqual([row]);
  expect(rows).toEqual(snapshot);
});
it('only compares a full paper with a previous comparable result', () => {
  const prev = { ...row, at: now - 1, score: 25 };
  const others: Row[] = [
    row,
    { ...prev, score: 12, paper: 'reading' },
    { ...prev, pending: 1 },
    { ...prev, total: 40 },
    { ...prev, eligible: false },
    { ...prev, mock: false },
    { ...prev, detail: 'Worked together' },
  ];
  expect(difference(others, row)).toBeNull();
  expect(difference([...others, prev], row)).toBe(3);
  expect(difference([prev], { ...row, pending: 1 })).toBeNull();
});
