// Facts about the real KS2 tests that the app measures practice against.
import type { PaperKind } from './types';

/** The 2027 tests run from Monday 10 May to Thursday 13 May (GOV.UK, information for parents). */
export const SATS_START = new Date(2027, 4, 10);

/** Whole days from `now` to the first test day (0 on the day, negative after it). */
export function daysToSats(now: number): number {
  const today = new Date(now);
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  return Math.round((SATS_START.getTime() - start.getTime()) / 86_400_000);
}

/**
 * Time allowed in a mock test, in minutes: the real test's time. A mock arithmetic paper has the real
 * paper's 36 questions and 40 marks. Spelling is read aloud at the test's pace, so it has no limit.
 */
export const MOCK_MINUTES: Partial<Record<PaperKind, number>> = {
  arithmetic: 30,
  reasoning: 40,
  gps: 45,
  reading: 60,
};

/** Real test timings used as a pace guide in practice: [marks, minutes]. */
export const PACE: Partial<Record<PaperKind, [number, number]>> = {
  arithmetic: [40, 30],
  reasoning: [35, 40],
  gps: [50, 45],
  spelling: [20, 15],
  reading: [50, 60],
};

// Crown copyright, Open Government Licence v3.0. Index by raw marks, including zero.
// https://www.gov.uk/government/publications/key-stage-2-tests-2026-scaled-scores/2026-key-stage-2-scaled-score-conversion-tables
export const REFERENCE_YEAR = 2026;
const scales = {
  maths: [
    null, null, null, 80, 80, 80, 80, 81, 82, 83, 83, 84,
    85, 85, 86, 86, 87, 87, 88, 88, 89, 89, 90, 90,
    90, 91, 91, 92, 92, 92, 93, 93, 93, 94, 94, 94,
    94, 95, 95, 95, 96, 96, 96, 96, 97, 97, 97, 97,
    98, 98, 98, 98, 99, 99, 99, 99, 100, 100, 100, 100,
    101, 101, 101, 101, 101, 102, 102, 102, 102, 103, 103, 103,
    103, 104, 104, 104, 104, 105, 105, 105, 106, 106, 106, 106,
    107, 107, 107, 108, 108, 108, 108, 109, 109, 109, 110, 110,
    111, 111, 112, 112, 113, 113, 114, 114, 115, 116, 117, 118,
    119, 120, 120,
  ],
  reading: [
    null, null, null, 81, 82, 84, 85, 86, 87, 88, 89, 90,
    91, 92, 93, 93, 94, 95, 95, 96, 97, 98, 98, 99,
    99, 100, 101, 101, 102, 103, 103, 104, 105, 106, 106, 107,
    108, 109, 109, 110, 111, 112, 113, 114, 116, 117, 118, 120,
    120, 120, 120,
  ],
  gps: [
    null, null, null, 80, 81, 82, 83, 84, 85, 86, 87, 87,
    88, 89, 90, 90, 91, 91, 92, 92, 93, 94, 94, 95,
    95, 95, 96, 96, 97, 97, 98, 98, 99, 99, 100, 100,
    100, 101, 101, 102, 102, 103, 103, 104, 104, 105, 105, 106,
    106, 107, 107, 108, 108, 109, 109, 110, 111, 111, 112, 113,
    114, 115, 116, 117, 118, 119, 120, 120, 120, 120, 120,
  ],
};

function standard(scale: (number | null)[]) {
  return { max: scale.length - 1, expected: scale.indexOf(100), higher: scale.indexOf(110) };
}

export const STANDARD = {
  maths: standard(scales.maths),
  reading: standard(scales.reading),
  gps: standard(scales.gps),
};

export function scaledScore(subject: keyof typeof scales, raw: number) {
  return scales[subject][raw] ?? null;
}

export function standardLabel(raw: number, expected: number) {
  return raw === expected ? 'At' : raw > expected ? 'Above' : 'Below';
}
