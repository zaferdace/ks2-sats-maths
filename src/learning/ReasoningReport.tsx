import type { Attempt } from '../store/model';
import { formatDateTime } from '../ui/time';
import { labels, evidence, signals } from './reasoningSignals';

export function ReasoningReport({
  attempts,
  days,
  now,
  onOpen,
}: {
  attempts: Attempt[];
  days: number;
  now: number;
  onOpen: (id: string, at: number, index?: number) => void;
}) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const since = days?start.setDate(start.getDate() - days + 1):0;
  const rows = signals(attempts, since);
  const sets = attempts.filter((a) => a.detective && a.completedAt && a.completedAt >= since);
  return (
    <details className="mc">
      <summary>Maths · Reasoning review · {days?days+' days':'All time'}</summary>
      <p>
        These counts highlight work to discuss together. A long answer can still be correct.
      </p>
      {sets.map((a) => (
        <button key={a.id} className="btn" onClick={() => onOpen(a.id, a.completedAt!)}>
          Detective Mode · {formatDateTime(a.completedAt!)} · {a.marks.filter(Boolean).length}/{a.questions.length}
        </button>
      ))}
      {!sets.length && <p>Try Detective Mode to see how your child reads and plans.</p>}
      {rows.map((row, k) => (
        <details key={k}>
          <summary>
            {labels[k]} · {row.length}
          </summary>
          <p>{evidence[k]}</p>
          {row.map(({ a, i, at }) => (
            <button key={a.id + '-' + i} className="parent-row" onClick={() => onOpen(a.id, at, i)}>
              {a.detective
                ? 'Detective · Case ' + (1 + Math.floor(i / 5)) + ' · Step ' + (1 + (i % 5))
                : a.paper + ' · Q' + (i + 1)}{' '}
              · {formatDateTime(at)}
            </button>
          ))}
        </details>
      ))}
    </details>
  );
}
