import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calculator,
  ChevronDown,
  ChevronRight,
  Clock,
  Lightbulb,
  Pencil,
  TriangleRight,
  Target,
  Type,
} from 'lucide-react';
import { formatDate, formatSeconds } from '../ui/time';
import { localDay } from '../stats/daily';
import { skillName } from '../learning/mastery';
import type { Attempt } from '../store/model';
import { Readiness } from '../report/Readiness';
import { SkillReport } from '../learning/PathPanel';
import { difference, filterRows, focusSkills, kind, weeks, type Row } from './summary';

type Open = (id: string, at: number, index?: number, view?: 'mistakes' | 'all') => void;
type Props = { attempts: Attempt[]; rows: Row[]; open: Open; now: number };
const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
function day(at: number, now: number) {
  const age = localDay(now) - localDay(at);
  return age === 0 ? 'Today' : age === 1 ? 'Yesterday' : date.format(at);
}
const icons = { arithmetic: Calculator, reasoning: TriangleRight, gps: Type, reading: BookOpen, spelling: Pencil };
const keyOf = (r: Row) => r.attemptId + ':' + r.at;

function ResultRow({
  r,
  subtitle,
  click,
  expanded,
}: {
  r: Row;
  subtitle: string;
  click: () => void;
  expanded?: boolean;
}) {
  const Icon = icons[r.paper],
    Arrow = expanded ? ChevronDown : ChevronRight;
  return (
    <button className="p15-row" onClick={click} aria-expanded={expanded}>
      <span className={'p15-icon ' + r.paper}>
        <Icon />
      </span>
      <span>
        {r.name}
        <small>{subtitle}</small>
      </span>
      <b className={r.pending ? '' : r.pct >= 85 ? 'green' : r.pct >= 70 ? 'amber' : 'red'}>
        {r.pending ? 'To mark' : r.score + '/' + r.total}
      </b>
      <Arrow size={18} />
    </button>
  );
}

function Focus({ attempts, now, open, home }: { home?: boolean } & Omit<Props, 'rows'>) {
  const skills = useMemo(() => focusSkills(attempts, now), [attempts, now]);
  return (
    <div>
      <h2>{home ? 'Focus this week' : 'What to practise'}</h2>
      <div className="p15-card">
        {!skills.length && <p>No priority skills yet. Try a mixed paper to check more skills.</p>}
        {skills.map((l) => {
          const e = l.example!;
          return (
            <button key={l.id} className="p15-row" onClick={() => open(e.a.id, e.at, e.i)}>
              {home && <i />}
              <span>
                {skillName(l.id)}
                {!home && (
                  <small>
                    {l.recent.filter((r) => r.correct).length}/{l.recent.length} independent
                  </small>
                )}
              </span>
              {!home && <meter min="0" max="100" value={l.rate} aria-label="Independent accuracy" />}
              <ChevronRight size={18} />
            </button>
          );
        })}
      </div>
    </div>
  );
}

const pct = (n: number | null) => (n === null ? '—' : n + '%');
export function Home({ rows, attempts, now, open, more }: Props & { more: () => void }) {
  const w = weeks(rows, now, 1)[0];
  return (
    <div className="p15">
      <section className="p15-hero">
        <h2>This week</h2>
        <div>
          <span>
            <b>{w.count}</b>Tests
          </span>
          <span>
            <b>{pct(w.maths)}</b>Maths
          </span>
          <span>
            <b>{pct(w.english)}</b>English
          </span>
        </div>
      </section>
      <section>
        <h2>
          Latest results <button onClick={more}>View all ›</button>
        </h2>
        <div className="p15-card">
          {!rows.length && <p>No submitted tests yet.</p>}
          {rows.slice(0, 4).map((r) => (
            <ResultRow
              key={keyOf(r)}
              r={r}
              subtitle={day(r.at, now) + ', ' + time.format(r.at)}
              click={() => open(r.attemptId, r.at)}
            />
          ))}
        </div>
      </section>
      <Focus home {...{ attempts, now, open }} />
    </div>
  );
}

export function Results({ rows, now, open }: Omit<Props, 'attempts'>) {
  const [subject, setSubject] = useState(''),
    [type, setType] = useState(''),
    [days, setDays] = useState(0),
    [expanded, setExpanded] = useState('');
  const filtered = filterRows(rows, subject, type, days, now);
  return (
    <div className="p15">
      <div className="p15-filters" onChange={() => setExpanded('')}>
        <select aria-label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)}>
          <option value="">Subject</option>
          <option value="maths">Maths</option>
          <option value="english">English</option>
          <option value="arithmetic">Arithmetic</option>
          <option value="reasoning">Reasoning</option>
          <option value="gps">Grammar</option>
          <option value="reading">Reading</option>
          <option value="spelling">Spelling</option>
        </select>
        <select aria-label="Test type" value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">Test type</option>
          {['Mock', 'Full paper', 'Practice', 'Daily', 'Mistakes'].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select aria-label="Date range" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value="0">All time</option>
          <option value="1">Today</option>
          <option value="7">Last 7 days</option>
          <option value="30">Last 30 days</option>
        </select>
      </div>
      {!filtered.length && (
        <p>
          No matching results.{' '}
          <button
            onClick={() => {
              setDays(0);
              setType('');
              setSubject('');
            }}
          >
            Clear filters
          </button>
        </p>
      )}
      {filtered.map((r, i) => {
        const key = keyOf(r),
          show = key === expanded;
        const delta = show ? difference(rows, r) : null;
        const first = i === 0 || localDay(r.at) !== localDay(filtered[i - 1].at);
        const last = i === filtered.length - 1 || localDay(r.at) !== localDay(filtered[i + 1].at);
        return (
          <div className="p15-item" key={key}>
            {first && <h2>{day(r.at, now)}</h2>}
            <div className={'p15-card' + (first ? ' first' : '') + (last ? ' last' : '')}>
              <ResultRow
                r={r}
                expanded={show}
                click={() => setExpanded(show ? '' : key)}
                subtitle={(r.day ? 'Day ' + r.day : kind(r)) + ' · ' + time.format(r.at)}
              />
              {show && (
                <div className="p15-extra">
                  <div>
                    <span>
                      <Clock size={16} />
                      {formatSeconds(r.timeMs)}
                    </span>
                    <span>
                      <Lightbulb size={16} />
                      {r.detail.split(' · ').at(-1)}
                    </span>
                    {delta !== null && (
                      <span className={delta < 0 ? 'red' : 'green'}>
                        {delta > 0 ? '+' : ''}
                        {delta} {Math.abs(delta) === 1 ? 'mark' : 'marks'}
                      </span>
                    )}
                  </div>
                  <small>
                    {r.detail.split(' · ').slice(0, -1).join(' · ')}
                    {delta !== null ? ' · vs previous comparable paper' : ''}
                  </small>
                  {!r.pending && r.score < r.total && (
                    <button className="p15-primary" onClick={() => open(r.attemptId, r.at, undefined, 'mistakes')}>
                      Review mistakes →
                    </button>
                  )}
                  <button onClick={() => open(r.attemptId, r.at, undefined, 'all')}>View all answers</button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function Progress({ rows, now, attempts, open }: Props) {
  const [count, setCount] = useState(4);
  const series = weeks(rows, now, count);
  const x = (i: number) => 38 + (250 * i) / (count - 1);
  const y = (value: number) => 117 - value;
  return (
    <div className="p15">
      <section className="p15-card p15-chart">
        <h2>
          Weekly scores
          <select aria-label="Weeks" value={count} onChange={(e) => setCount(Number(e.target.value))}>
            {[4, 8, 12].map((n) => (
              <option key={n} value={n}>
                {n} weeks
              </option>
            ))}
          </select>
        </h2>
        <svg
          viewBox="0 0 320 144"
          role="img"
          aria-label={series
            .map((w) => formatDate(w.start) + ' Maths ' + pct(w.maths) + ' English ' + pct(w.english))
            .join(', ')}
        >
          {[0, 25, 50, 75, 100].map((v) => (
            <g key={v}>
              <text x="0" y={y(v) + 4}>
                {v}%
              </text>
              <path stroke="#dce4f4" d={'M32 ' + y(v) + 'H306'} />
            </g>
          ))}
          {series.map((w, i) => (
            <g key={w.start}>
              {(i % (count / 4) === 0 || i === count - 1) && (
                <text textAnchor="middle" x={x(i)} y="138">
                  {i === count - 1 ? 'Now' : formatDate(w.start)}
                </text>
              )}
              {(['maths', 'english'] as const).map((s) => {
                const v = w[s],
                  prev = series[i - 1]?.[s];
                return v === null ? null : (
                  <g key={s} stroke={s === 'maths' ? '#1459f9' : '#009988'} strokeWidth="2.5">
                    {prev != null && <line x1={x(i - 1)} y1={y(prev)} x2={x(i)} y2={y(v)} />}
                    <circle cx={x(i)} cy={y(v)} r="4" fill="white">
                      <title>
                        {formatDate(w.start)} · {s} {v}%
                      </title>
                    </circle>
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
        <div>
          <span>
            <i />
            Maths {pct(series[count - 1].maths)}
          </span>
          <span>
            <i />
            English {pct(series[count - 1].english)}
          </span>
        </div>
        <small>This week · fully marked tests and practice, weighted by marks.</small>
      </section>
      <Focus {...{ attempts, now, open }} />
      <div className="p15-card">
        <details>
          <summary>
            <Award />
            Skill mastery
          </summary>
          <SkillReport attempts={attempts} subject="all" now={now} open={open} />
        </details>
        <details>
          <summary>
            <Target />
            SATs readiness
          </summary>
          <Readiness attempts={attempts} />
        </details>
      </div>
    </div>
  );
}
