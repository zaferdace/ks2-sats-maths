import type { Attempt } from '../store/model';
import { formatDateTime } from '../ui/time';
import { hintRows } from './hintRows';
export function HintReport({
  attempts,
  now,
  days,
  subject,
  onOpen,
}: {
  attempts: Attempt[];
  now: number;
  days: number;
  subject: string;
  onOpen: (id: string, at: number, index: number) => void;
}) {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const rows = hintRows(attempts, days?start.setDate(start.getDate() - days + 1):0, subject);
  return (
    <details className="mc">
      <summary>
        Hints used · {days?days+' days':'All time'} · {rows.length} questions
      </summary>
      <p>
        Highest hint opened per marked question. Mocks, older untracked work and answers awaiting marking are
        excluded.
      </p>
      {[...new Set(rows.map((r) => r.paper))].map((paper) => {
        const group = rows.filter((r) => r.paper === paper);
        return (
          <div key={paper}>
            <h3>{paper}</h3>
            {['No hints', '1 hint', '2 hints', '3 hints'].map((label, n) => {
              const items = group.filter((r) => r.level === n);
              const count = (s: string) => items.filter((r) => r.status === s).length;
              return items.length ? (
                <details key={n}>
                  <summary>
                    {label} · {count('Full marks')}/{items.length} full marks · {count('Partial or wrong')} partial
                    or wrong · {count('Blank')} blank
                  </summary>
                  {items.map((r) => (
                    <button
                      type="button"
                      className="parent-row"
                      key={r.id + '-' + r.i}
                      onClick={() => onOpen(r.id, r.at, r.i)}
                    >
                      <span>
                        {r.skill} · Q{r.i + 1}
                        <small>{formatDateTime(r.at)}</small>
                      </span>
                      {r.status}
                    </button>
                  ))}
                </details>
              ) : null;
            })}
          </div>
        );
      })}
    </details>
  );
}
