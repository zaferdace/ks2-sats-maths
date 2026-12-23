import { skills as grammarSkills } from '../learning/mastery';
import { useReportState } from './useReportState';
import { useId, useMemo, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { PAPER_NAME } from '../gen/catalog';
import { practiceFor } from '../screens/practiceRequests';
import { insights, sinceDay, type Insights } from '../stats/insights';
import { inPaper } from '../stats/stats';
import type { Attempt, StartRequest } from '../store/model';
import { formatDateTime, formatDate } from '../ui/time';
import { percent } from './levels';

type Open = (id: string, at: number, index?: number) => void;
type Props = { data: Insights; open: Open };
function Delta({ trend }: Pick<Insights, 'trend'>) {
  if (trend.length < 2) return null;
  const delta = trend[0].pct - trend[1].pct;
  return (
    <span className="v-delta" data-down={delta < 0}>
      {delta < 0 ? '↓' : delta ? '↑' : '='} {Math.abs(delta)} pts
    </span>
  );
}

function Chart({ trend, open }: { trend: Insights['trend']; open: Open }) {
  const id = useId();
  const list = trend.slice(0, 5).reverse();
  if (!list.length) return <p>Finish a mock to start your chart.</p>;
  const points = list.map((s, i) => [list.length === 1 ? 150 : 23 + (254 * i) / (list.length - 1), 121 - s.pct]);
  return (
    <>
      <svg className="v-chart" viewBox="0 0 300 129" role="group" aria-label="Mock scores, oldest first">
        <defs>
          <linearGradient id={id} x2="0" y2="100%">
            <stop stopColor="#98c7ff" />
            <stop offset="100%" stopColor="#eff7ff" />
          </linearGradient>
        </defs>
        <path d="M5 36H295" stroke="#5174ea" strokeDasharray="4 4" />
        {list.length > 1 && (
          <>
            <polygon fill={'url(#' + id + ')'} points={'23,124 ' + points.join(' ') + ' 277,124'} />
            <polyline fill="none" stroke="#104cef" strokeWidth="3" points={points.join(' ')} />
          </>
        )}
        {list.map((s, i) => (
          <g
            key={s.attemptId}
            transform={'translate(' + points[i] + ')'}
            role="button"
            tabIndex={0}
            aria-label={formatDate(s.at) + ' · ' + s.pct + '%'}
            onClick={() => open(s.attemptId, s.at)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                open(s.attemptId, s.at);
              }
            }}
          >
            <circle r="19" fill="transparent" />
            <circle r="5" fill="white" stroke="#104cef" strokeWidth="3" />
            <text
              y="-10"
              fontWeight="900"
              stroke="white"
              strokeWidth="3"
              paintOrder="stroke"
              textAnchor="middle"
              fill="#091844"
              fontSize="14"
            >
              {s.pct}%
            </text>
          </g>
        ))}
      </svg>
      <small>
        {formatDate(list[0].at)} → {formatDate(trend[0].at)} · 85% guide · Best {Math.max(...trend.map((s) => s.pct))}%
      </small>
    </>
  );
}

export function Recent({ data, open, full = false }: Props & { full?: boolean }) {
  const scope = (full ? 'activity' : 'recent') + (data.sessions[0]?.attemptId ?? 'empty');
  const [all, set] = useReportState(scope, 'expanded', full);
  const [filter, choose] = useReportState(scope, 'filter', 'All');
  const rows = data.sessions.filter(
    (s) =>
      filter === 'All' ||
      (filter === 'Mistakes' ? !s.pending && s.score < s.total : filter === 'Mocks' ? s.mock : s.mode === 'practice'),
  );
  return (
    <section className="v-card">
      <div className="v-line">
        <h2>{full ? 'Activity' : 'Recent tests'}</h2>
        {!full && (
          <button
            onClick={() => {
              choose('All');
              set(!all);
            }}
          >
            {all ? 'Show less' : 'View all →'}
          </button>
        )}
      </div>
      {all && (
        <div className="v-choices">
          {['All', 'Mocks', 'Practice', 'Mistakes'].map((x) => (
            <button key={x} aria-pressed={x === filter} onClick={() => choose(x)}>
              {x}
            </button>
          ))}
        </div>
      )}
      {!rows.length && <p>No matching results yet.</p>}
      {rows.slice(0, all ? undefined : 3).map((s) => (
        <button className="v-row" key={s.attemptId + s.at} onClick={() => open(s.attemptId, s.at)}>
          <img alt="" src={import.meta.env.BASE_URL + 'art/' + (s.mode === 'practice' ? 'books' : 'paper') + '.webp'} />
          <span>
            {s.name}
            <small>
              {s.detail} · {formatDateTime(s.at)}
            </small>
          </span>
          <b>{s.pending ? 'To mark' : s.score + '/' + s.total}</b>
          <ChevronRight size={18} />
        </button>
      ))}
    </section>
  );
}

function Focus({ data: { focus }, open, start }: Props & { start?: (r: StartRequest) => void }) {
  if (!focus)
    return (
      <section className="v-card v-focus">
        <i>🎯</i>
        <div>
          <h2>Next step</h2>Try a mixed paper to check more skills.
        </div>
      </section>
    );
  const { example: r, label } = focus;
  const req =
    r.paper === 'gps' && grammarSkills.includes(focus.id)
      ? { paper: 'gps' as const, mode: 'practice' as const, focusSkill: focus.id, topic: label }
      : practiceFor(r.typeId, label);
  return (
    <section className="v-card v-focus">
      <i aria-hidden>🎯</i>
      <div>
        <b>{start ? 'Practise next' : 'Focus this week'}</b>
        <h2>{label}</h2>
        <p>{focus.solo.length >= 3 ? focus.rate + '% without hints. ' : ''}Try again without hints.</p>
        {start && req ? (
          <button className="v-primary" onClick={() => start({ ...req, level: 'mixed' })}>
            Start practice →
          </button>
        ) : (
          <button onClick={() => open(r.attemptId, r.at, r.index)}>Review question →</button>
        )}
      </div>
    </section>
  );
}

export function ProgressPanel({ data, open, start }: { data: Insights; open: Open; start: (r: StartRequest) => void }) {
  const { trend, skills, sessions } = data;
  const last = trend[0] ?? sessions[0];
  if (!last) return null;
  const strengths = skills.filter((s) => s.solo.length >= 3 && s.rate! >= 85).slice(-3);
  return (
    <>
      {trend.length > 0 && sessions.some((s) => s.mock && s.at > last.at && !s.eligible) && (
        <small>A newer mock is listed separately in Recent tests. This chart only includes eligible results.</small>
      )}
      <section className="v-hero">
        <div>
          <b>{trend.length ? 'Latest eligible mock · ' + PAPER_NAME[last.paper] : last.name + ' · ' + last.detail}</b>
          <strong>
            {last.pending ? 'To mark' : last.pct + '%'} <Delta trend={trend} />
          </strong>
          <button onClick={() => open(last.attemptId, last.at)}>View paper →</button>
        </div>
        <i aria-hidden>{!last.pending && last.pct >= 85 ? '🏆' : '📚'}</i>
      </section>
      <div className="v-pair">
        <section className="v-card">
          <h2>
            {trend.length
              ? 'My last ' + Math.min(5, trend.length) + (trend.length === 1 ? ' mock' : ' mocks')
              : 'My mock scores'}
          </h2>
          <Chart trend={trend} open={open} />
        </section>
        <Focus data={data} open={open} start={start} />
      </div>
      <Recent data={data} open={open} />
      {!!strengths.length && <b>⭐ Strengths without hints · {strengths.map((t) => t.label).join(' · ')}</b>}
    </>
  );
}

export function Analytics({ data, open }: Props) {
  const { trend, skills } = data;
  const [all, set] = useState(false);
  const last = trend[0];
  return (
    <>
      {last && (
        <section className="v-card">
          <div className="v-line">
            <div>
              <h2>{PAPER_NAME[last.paper]} mocks</h2>
              <strong className="v-number">{last.pct}%</strong> <Delta trend={trend} />
              <small>{trend.length} eligible · latest first in Activity</small>
            </div>
            <img width="78" src={import.meta.env.BASE_URL + 'art/books.webp'} alt="" />
          </div>
          <Chart trend={trend} open={open} />
        </section>
      )}
      <section className="v-card">
        <h2>Topic breakdown</h2>
        <small>🔵 Without hints　🟡 With hints</small>
        {skills.slice(0, all ? undefined : 5).map(({ label, example: r, rate, help, solo, hint }) => (
          <button className="v-skill" key={label + r.typeId + r.index} onClick={() => open(r.attemptId, r.at, r.index)}>
            <span>{label}</span>
            {[rate, help].map((v, i) => (
              <span key={i}>
                <span className="v-track">
                  <i style={{ width: (v ?? 0) + '%' }} />
                </span>
                {v === null ? '—' : v + '%'} <small>({i ? hint.length : solo.length})</small>
              </span>
            ))}
          </button>
        ))}
        {skills.length > 5 && (
          <button onClick={() => set(!all)}>{all ? 'Show less' : 'All ' + skills.length + ' skills →'}</button>
        )}
        <small>
          Full-credit answers (question count). Fewer than 3 is early evidence. Excludes blanks, retries, shared work and
          ineligible mocks. Tap a skill to review.
        </small>
        <small>
          {data.blank} blank · {data.unknown} missing hint history · {data.manual} accepted or method marks on device
        </small>
      </section>
      <Focus data={data} open={open} />
    </>
  );
}

function Week({ data, history, now, open }: Props & { history: Insights; now: number }) {
  const current = sinceDay(now, 7),
    previous = sinceDay(now, 14);
  const pending = history.sessions.filter((s) => s.pending);
  const comparisons = [...new Set(data.sessions.filter((s) => s.eligible).map((s) => s.paper))].flatMap((paper) => {
    const mocks = history.sessions.filter((s) => s.paper === paper && s.eligible && s.at >= previous);
    const mean = (rows: typeof mocks) => Math.round(rows.reduce((sum, row) => sum + row.pct, 0) / rows.length);
    const recent = mocks.filter((s) => s.at >= current),
      before = mocks.filter((s) => s.at < current);
    if (!before.length || !recent.length) return [];
    const delta = mean(recent) - mean(before);
    return [
      PAPER_NAME[paper] +
        ' mocks · ' +
        (delta > 0 ? '+' : '') +
        delta +
        ' pts vs the previous week (' +
        before.length +
        ' → ' +
        recent.length +
        ' papers).',
    ];
  });
  const timed = new Set(data.sessions.filter((s) => s.eligible && s.paper === 'reasoning').map((s) => s.attemptId));
  const reasoning = data.records.filter((r) => timed.has(r.attemptId));
  const early = reasoning.filter((r) => r.index < r.slots / 2);
  const late = reasoning.filter((r) => r.index >= r.slots / 2);
  const rate = (rows: typeof early) => percent(rows.filter((r) => r.correct).length, rows.length);
  const best = data.skills.findLast((t) => t.solo.length >= 3 && t.rate! >= 85);
  const weak = data.focus;
  return (
    <section className="v-card v-week">
      <h2>Weekly insights</h2>
      {pending.length > 0 && (
        <button onClick={() => open(pending[0].attemptId, pending[0].at)}>
          {pending.length} awaiting marking · Review →
        </button>
      )}
      {comparisons.map((text) => (
        <p key={text}>{text}</p>
      ))}
      {best && (
        <p>
          ⭐ {best.label} · {best.rate}% without hints across {best.solo.length} answers.
        </p>
      )}
      {weak && weak.hint.length >= 3 && weak.solo.length >= 3 && (
        <p>
          {weak.label} · {weak.rate}% without hints and {weak.help}% with hints. Check this skill in a mixed set.
        </p>
      )}
      {late.length >= 5 && rate(early) - rate(late) >= 15 && (
        <p>
          Reasoning · {rate(early)}% fully correct in the first half and {rate(late)}% in the second. Review the later
          problems together.
        </p>
      )}
      {!!data.blank && <p>{data.blank} blank answers. Check skipped questions before finishing.</p>}
      {!comparisons.length && !best && !data.blank && (
        <p>Complete the same type of mock in consecutive weeks to compare results.</p>
      )}
      {weak &&
        [...weak.solo.filter((r) => !r.correct), ...weak.hint].slice(0, 2).map((r, i) => (
          <button key={r.attemptId + r.index} onClick={() => open(r.attemptId, r.at, r.index)}>
            Review {weak.label} · example {i + 1} →{' '}
          </button>
        ))}
    </section>
  );
}

export function Overview({ attempts, open, more, now }: { attempts: Attempt[]; open: Open; more: () => void; now: number }) {
  const data = useMemo(() => insights(attempts, sinceDay(now, 7)), [attempts, now]);
  const history = useMemo(() => insights(attempts), [attempts]);
  return (
    <>
      <section className="v-hero">
        <div>
          <b>Latest eligible timed mocks</b>
          <div className="v-scores">
            {(['maths', 'english'] as const).map((key) => {
              const eligible = history.sessions.filter((s) => s.eligible && s.paper !== 'spelling' && inPaper(key)(s));
              const last = eligible[0];
              return (
                <div key={key}>
                  {key === 'maths' ? 'Maths' : 'English'}
                  <strong>{last ? last.pct + '%' : '—'}</strong>
                  {last && (
                    <>
                      <Delta trend={eligible.filter((s) => s.paper === last.paper)} />
                      <small>
                        {PAPER_NAME[last.paper]} · {formatDate(last.at)}
                      </small>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        <i aria-hidden>⏱️</i>
      </section>
      <section className="v-card">
        <h2>Last 7 days</h2>
        {[
          'Timed mocks',
          'Untimed papers',
          'Topic practice',
          'Daily papers',
          'Spelling mocks',
          'Worked together',
          'Other mocks',
        ].map((key, i) => {
          const row = data.counts.get(key);
          return (
            (row || i < 3) && (
              <div className="v-row" key={key}>
                <span>
                  {['⏱️', '📝', '📚', '📅', '🔤', '🤝', '📋'][i]} {key}{' '}
                  {row && (
                    <small>
                      {row.count} questions · {row.score}/{row.total} marks
                    </small>
                  )}
                </span>
                <b>{row ? percent(row.score, row.total) + '%' : '—'}</b>
              </div>
            )
          );
        })}
        <button onClick={more}>View detailed analytics →</button>
      </section>
      <Focus data={data} open={open} />
      <Week data={data} history={history} now={now} open={open} />
      <Recent data={history} open={open} />
    </>
  );
}
