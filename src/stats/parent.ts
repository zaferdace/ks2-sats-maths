import { TOPICS } from '../gen/types';
import { percent } from '../report/levels';
import { isMock, scoreOf, type Attempt } from '../store/model';
import { localDay, slowCorrect } from './daily';
import type { QuestionRecord } from './stats';

export function mockResults(attempts: Attempt[]) {
  return attempts.flatMap((attempt) => {
    if (!isMock(attempt) || !attempt.timeLimitMs || attempt.completedAt === null) return [];
    const elapsed = attempt.timeMs.reduce((total, ms) => total + ms, 0);
    return [{
      id: attempt.id,
      paper: attempt.paper,
      at: attempt.completedAt,
      elapsed,
      limit: attempt.timeLimitMs,
      ...scoreOf(attempt),
    }];
  }).sort((a, b) => b.at - a.at);
}

export type MockResult = ReturnType<typeof mockResults>[number];

export function mathsMarks(mocks: MockResult[]) {
  const marked = mocks.filter((mock) => !mock.pending);
  const arithmetic = marked.find((mock) => mock.paper === 'arithmetic' && mock.total === 40);
  const [latest, previous] = marked.filter((mock) => mock.paper === 'reasoning' && mock.total === 35);
  const total = arithmetic && latest && previous ? arithmetic.score + latest.score + previous.score : null;
  return { arithmetic, reasoning2: previous, reasoning3: latest, total };
}

function markRate(records: QuestionRecord[]) {
  const score = records.reduce((sum, record) => sum + record.marks, 0);
  const total = records.reduce((sum, record) => sum + record.max, 0);
  return { score, total, rate: total ? percent(score, total) : null };
}

export function periodReport(records: QuestionRecord[], days: number, now: number) {
  const today = localDay(now);
  const current: QuestionRecord[] = [];
  const previous: QuestionRecord[] = [];
  const lost = new Map<string, number>();
  for (const r of records) {
    const age = today - localDay(r.at);
    if (age < 0 || age >= days * 2) continue;
    if (age >= days) {
      previous.push(r);
      continue;
    }
    current.push(r);
    if (r.marks < r.max) {
      const label = TOPICS.find((topic) => topic.id === r.topic)?.label ?? r.typeId;
      lost.set(label, (lost.get(label) ?? 0) + r.max - r.marks);
    }
  }
  return {
    current: markRate(current),
    previous: markRate(previous),
    lost: [...lost].sort((a, b) => b[1] - a[1]).slice(0, 5),
    slow: current.filter(slowCorrect).sort((a, b) => b.timeMs - a.timeMs).slice(0, 5),
  };
}
