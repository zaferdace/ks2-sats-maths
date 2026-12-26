import { SUBJECT_OF } from '../gen/types';
import { sinceDay, type Insights } from '../stats/insights';
import { localDay } from '../stats/daily';
import { evidence } from '../learning/evidence';
import type { Attempt } from '../store/model';

export type Row = Insights['sessions'][number];

export function weeks(rows: Row[], now: number, count: number) {
  const monday = (new Date(now).getDay() + 6) % 7;
  return Array.from({ length: count }, (_, i) => {
    const start = sinceDay(now, 1 + monday + 7 * (count - i - 1));
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const group = rows.filter((r) => r.at >= start && r.at < +end);
    function rate(subject: 'maths' | 'english') {
      let total = 0,
        score = 0;
      for (const row of group)
        if (!row.pending && SUBJECT_OF[row.paper] === subject) {
          total += row.total;
          score += row.score;
        }
      return total ? Math.round((100 * score) / total) : null;
    }
    return { start, count: group.length, maths: rate('maths'), english: rate('english') };
  });
}

export function focusSkills(attempts: Attempt[], now: number) {
  return (['maths', 'english'] as const)
    .flatMap((subject) =>
      evidence(attempts, subject, localDay(now))
        .levels.filter((l) => l.band === 'weak' || (l.band === 'revision' && l.due))
        .map((l) => ({ ...l, example: l.recent.filter((r) => !r.correct).at(-1) ?? l.recent.at(-1) })),
    )
    .filter((l) => l.example)
    .sort((a, b) => Number(b.band === 'weak') - Number(a.band === 'weak') || a.rate - b.rate)
    .slice(0, 3);
}

export function kind(row: Row) {
  return row.mock ? 'Mock' : row.mode === 'full' ? 'Full paper' : row.mode === 'daily' ? 'Daily' : 'Practice';
}

export function filterRows(rows: Row[], subject: string, type: string, days: number, now: number) {
  const start = sinceDay(now, days);
  return rows.filter(
    (r) =>
      r.at >= start &&
      (!subject || SUBJECT_OF[r.paper] === subject || r.paper === subject) &&
      (!type || (type === 'Mistakes' ? !r.pending && r.score < r.total : kind(r) === type)),
  );
}

export function difference(rows: Row[], row: Row) {
  if (row.pending || row.mode !== 'full' || (row.mock && !row.eligible)) return null;
  const last = rows.find(
    (r) =>
      r.at < row.at &&
      !r.pending &&
      r.paper === row.paper &&
      r.total === row.total &&
      kind(r) === kind(row) &&
      r.eligible === row.eligible &&
      r.detail === row.detail,
  );
  return last ? row.score - last.score : null;
}
