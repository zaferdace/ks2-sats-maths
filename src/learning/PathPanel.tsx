import { useMemo, useState } from 'react';
import { PAPER_NAME } from '../gen/catalog';
import { SUBJECT_OF, type Subject } from '../gen/types';
import { localDay } from '../stats/daily';
import type { Attempt, StartRequest } from '../store/model';
import { bands, catalogue, evidence, type Band } from './evidence';
import { skillName } from './mastery';
import { choices, codeFor, decode, describe, matches, papers, recommendations, type Task } from './plan';
import './path.css';

type Start = (r: StartRequest) => void;
type Base = { subject: Subject; attempts: Attempt[]; now: number };
const request = (t: Task): StartRequest => ({ paper: t.paper, mode: 'practice', path: { mode: t.mode, skill: t.skill } });
function useRecommendations(attempts: Attempt[], subject: Subject, day: number) {
  return useMemo(() => recommendations(attempts, subject, day), [attempts, subject, day]);
}

export function PathPanel({
  attempts,
  subject,
  now,
  id,
  start,
  resume,
}: Base & { id: string; start: Start; resume: (id: string) => void }) {
  const day = localDay(now),
    key = 'v12-plan-' + id + '-' + subject;
  const [code, setCode] = useState('');
  const [saved, save] = useState(() => {
    try {
      return localStorage.getItem(key) ?? '';
    } catch {
      return '';
    }
  });
  const [warn, setWarn] = useState(false);
  function apply(value: string) {
    save(value);
    setCode('');
    try {
      localStorage.setItem(key, value);
      setWarn(false);
    } catch {
      setWarn(true);
    }
  }
  const custom = decode(subject, day, saved),
    preview = decode(subject, day, code);
  const auto = useRecommendations(attempts, subject, day);
  const tasks = custom ?? auto.map((r) => r.task);
  const [paper, setPaper] = useState(papers[subject][0]);
  const [skill, setSkill] = useState('');
  const pending = attempts.filter(
    (a) => a.path && SUBJECT_OF[a.paper] === subject && a.completedAt == null && a.abandonedAt == null,
  );
  const done = (t: Task) => attempts.some((a) => matches(a, t) && a.completedAt != null && localDay(a.completedAt) === day);
  return (
    <section className="path-box">
      <div className="path-head">
        <h2>{custom ? 'Family plan' : 'My daily plan'}</h2>
        <strong>{tasks.filter(done).length} / 2 done</strong>
      </div>
      <div className="path-grid">
        {tasks.map((t, index) => {
          const open = pending.find((a) => matches(a, t));
          return (
            <button key={describe(t)} disabled={done(t)} onClick={() => (open ? resume(open.id) : start(request(t)))}>
              <small>
                {done(t)
                  ? '✓ Done'
                  : open
                    ? 'Resume'
                    : t.mode === 'checkup'
                      ? '6 questions · No hints'
                      : t.mode === 'challenge'
                        ? '10 questions · No hints'
                        : '10 questions · With feedback'}
              </small>
              {describe(t)} {!done(t) && '→'}
              {!custom && <small>{auto[index].why}</small>}
            </button>
          );
        })}
      </div>
      {pending
        .filter((a) => !tasks.some((t) => matches(a, t) && !done(t)))
        .map((a) => (
          <button key={a.id} onClick={() => resume(a.id)}>
            Resume {describe({ paper: a.paper, ...a.path! })} · {a.current + 1}/{a.questions.length}
          </button>
        ))}
      <details>
        <summary>Choose my own practice</summary>
        <div className="path-grid">
          <label>
            Paper
            <select
              value={paper}
              onChange={(e) => {
                setPaper(e.target.value as typeof paper);
                setSkill('');
              }}
            >
              {papers[subject].map((p) => (
                <option key={p} value={p}>
                  {PAPER_NAME[p]}
                </option>
              ))}
            </select>
          </label>
          <label>
            Adaptive focus
            <select value={skill} onChange={(e) => setSkill(e.target.value)}>
              <option value="">Mixed skills</option>
              {catalogue(paper).map((s) => (
                <option key={s} value={s}>
                  {skillName(s)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="path-grid">
          <button onClick={() => start(request({ paper, mode: 'adaptive', skill: skill || undefined }))}>
            Adaptive practice →<small>10 · Check each answer and learn as you go</small>
          </button>
          <button onClick={() => start(request({ paper, mode: 'checkup' }))}>
            Skill check →<small>6 · Less practised skills, no hints</small>
          </button>
          <button onClick={() => start(request({ paper, mode: 'challenge' }))}>
            Challenge round →<small>10 · Aim high, no hints</small>
          </button>
        </div>
        <small>
          Untimed. Difficulty and follow-ups depend on available questions. Short topics may finish with mixed questions.
        </small>
      </details>
      <details>
        <summary>Enter family plan code</summary>
        <label>
          Today’s {subject} code
          <input maxLength={24} value={code} placeholder="From Family Hub" onChange={(e) => setCode(e.target.value)} />
        </label>
        {preview ? (
          <>
            <p>{preview.map(describe).join(' + ')}</p>
            <button onClick={() => apply(code)}>Apply on this device</button>
          </>
        ) : (
          code && <p>Check the code, subject and date.</p>
        )}
        {custom && <button onClick={() => apply('')}>Restore suggested plan</button>}
      </details>
      {warn && <p role="alert">Plan storage unavailable. This change is temporary.</p>}
    </section>
  );
}

function Planner({ attempts, subject, now }: Base) {
  const day = localDay(now);
  const list = choices(subject);
  const auto = useRecommendations(attempts, subject, day);
  const [edited, update] = useState<Task[] | null>(null);
  const tasks = edited ?? auto.map((r) => r.task);
  return (
    <details>
      <summary>Set today’s {subject} plan</summary>
      {tasks.map((t, i) => (
        <label key={i}>
          Task {i + 1}
          <select
            value={describe(t)}
            onChange={(e) => update(tasks.map((x, k) => (k === i ? list[e.target.selectedIndex] : x)))}
          >
            {list.map((x) => (
              <option key={describe(x)} disabled={describe(x) === describe(tasks[1 - i])}>
                {describe(x)}
              </option>
            ))}
          </select>
          {describe(t) === describe(auto[i].task) && <small>{auto[i].why}</small>}
        </label>
      ))}
      {edited && <button onClick={() => update(null)}>Restore suggestions</button>}
      <p>Open {subject} on the pupil’s device and enter this code under “Enter family plan code”. Valid today only.</p>
      <strong className="path-code">{codeFor(subject, day, tasks)}</strong>
    </details>
  );
}

export function SkillReport({
  attempts,
  subject,
  now,
  open,
  start,
}: {
  attempts: Attempt[];
  subject: Subject | 'all';
  now: number;
  open: (id: string, at: number, i?: number) => void;
  start?: Start;
}) {
  const [pick, setPick] = useState<Subject>('maths');
  const s = subject === 'all' ? pick : subject;
  const day = localDay(now);
  const [filter, setFilter] = useState<Band | null>(null);
  const { levels, trouble: allTrouble, badges } = useMemo(() => evidence(attempts, s, day), [attempts, s, day]);
  const status = new Map(levels.map((l) => [l.id, l.band]));
  const trouble = filter
    ? allTrouble
        .map((g) => ({ ...g, items: g.items.filter((r) => status.get(r.id) === filter) }))
        .filter((g) => g.items.length)
    : allTrouble;
  const visible = levels.filter((l) => !filter || l.band === filter);
  return (
    <section className="path-box">
      <div className="path-head">
        <h2>Skill mastery</h2>
        {subject === 'all' && (
          <select
            aria-label="Mastery subject"
            value={s}
            onChange={(e) => {
              setPick(e.target.value as Subject);
              setFilter(null);
            }}
          >
            <option value="maths">Maths</option>
            <option value="english">English</option>
          </select>
        )}
      </div>
      <small>
        Based on the last 20 independent answers per skill. Repeated questions count once. Select a group to filter skills
        and trouble spots.
      </small>
      <div className="skill-bands" role="group" aria-label="Filter skills">
        {(Object.keys(bands) as Band[]).map((b) => (
          <button key={b} data-band={b} aria-pressed={filter === b} onClick={() => setFilter(filter === b ? null : b)}>
            <strong>{levels.filter((l) => l.band === b).length}</strong>
            {b === 'fullyMastered' && <span aria-hidden="true">🏆 </span>}
            {bands[b]}
          </button>
        ))}
      </div>
      {filter && (
        <button className="clear-band" onClick={() => setFilter(null)}>
          Show all skills
        </button>
      )}
      <details>
        <summary>How skills are grouped</summary>
        <p>
          <b>Weak skills</b> · At least two mistakes and below 80% across three or more different independent questions,
          overall or in mixed work. Last attempted within 30 days.
        </p>
        <p>
          <b>Needs revision</b> · Check consistency, mixed work or recall. Review after 7 days, or 30 days once recall is
          shown.
        </p>
        <p>
          <b>Not enough data</b> · Fewer than three different independent answers. Helped work and unknown hint history do
          not establish a weakness.
        </p>
        <p>
          <b>Mastered</b> · At least 80/100, with 80% or better on five or more independent questions and on three or more
          mixed questions.
        </p>
        <p>
          <b>🏆 Fully Mastered</b> · All five milestones, including a correct answer in an eligible mock and success on a
          different mixed question at least a week after the first independent answer. Both levels return to review after 30
          days without an independent answer.
        </p>
        <small>
          Learning estimate only. Up to 40 for accuracy, scaled down below five attempts. Each milestone adds 12. You can
          earn Mastered before the one-week check.
        </small>
      </details>
      {!start && <Planner key={s + day} attempts={attempts} subject={s} now={now} />}
      <details>
        <summary>Trouble spots · last 30 days ({trouble.reduce((n, g) => n + g.items.length, 0)})</summary>
        {!trouble.length && <p>No missed marks recorded.</p>}
        {trouble.map((g) => (
          <details key={g.label}>
            <summary>
              {g.label} · {g.items.length}
            </summary>
            {g.items.map((r) => (
              <button key={r.a.id + ':' + r.i} onClick={() => open(r.a.id, r.at, r.i)}>
                {skillName(r.id)} · {bands[status.get(r.id)!]} · Q{r.i + 1} · {new Date(r.at).toLocaleDateString('en-GB')} →
              </button>
            ))}
          </details>
        ))}
      </details>
      <details>
        <summary>Skills and milestones · {visible.length}</summary>
        {!levels.length && <p>Complete a skill check to get started.</p>}
        {!!levels.length && !visible.length && <p>No skills in this group.</p>}
        {visible.map((l) => (
          <details key={l.id}>
            <summary>
              {l.label}{' '}
              <span className="band-chip" data-band={l.band}>
                {l.band === 'fullyMastered' && <span aria-hidden="true">🏆 </span>}
                {bands[l.band]}
              </span>{' '}
              {l.band !== 'insufficient' && l.score + '/100'}
            </summary>
            {l.band !== 'insufficient' && <progress aria-label={l.label} max={100} value={l.score ?? 0} />}
            <small>{l.why}</small>
            <p>
              {l.recent.length
                ? l.rate + '% correct · ' + l.recent.length + ' independent answers'
                : 'No independent answers yet'}
            </p>
            {l.facets
              .filter((f) => f.total)
              .map((f) => (
                <small key={f.name}>
                  {f.name} · {f.hits}/{f.total}
                </small>
              ))}
            {[
              'Three different questions correct',
              '80% across at least five answers',
              '80% in mixed sets (3+ answers)',
              'Mixed success after a week',
              'Correct in an eligible mock',
            ].map((m, i) => (
              <div key={m}>
                {l.criteria[i] ? '✓' : '○'} {m}
              </div>
            ))}
            {start && catalogue(l.paper).includes(l.id) && (
              <button onClick={() => start(request({ paper: l.paper, mode: 'adaptive', skill: l.id }))}>
                Practise this skill →
              </button>
            )}
          </details>
        ))}
      </details>
      <details>
        <summary>My badges · {badges.filter((b) => b.earned).length} / 6</summary>
        <div className="path-grid">
          {badges.map((b) => (
            <div key={b.label} className={b.earned ? 'won' : 'locked'}>
              <b>
                {b.icon} {b.label} {b.earned && '✓'}
              </b>
              <small>{b.goal}</small>
            </div>
          ))}
        </div>
      </details>
    </section>
  );
}

export function PathSummary({ attempts, a, start }: { attempts: Attempt[]; a: Attempt; start?: Start }) {
  const subject = SUBJECT_OF[a.paper],
    day = localDay(a.completedAt ?? a.createdAt);
  const data = evidence(
    attempts.filter((x) => x.completedAt != null && x.completedAt <= (a.completedAt ?? a.createdAt)),
    subject,
    day,
  );
  const earned = data.badges.filter((b) => b.earned);
  const rows = data.rows.filter((r) => r.a.id === a.id);
  const retry = rows.filter((r) => !r.correct && catalogue(a.paper).includes(r.id)).at(-1);
  const solo = rows.filter((r) => r.independent);
  return (
    <section className="path-box">
      <h2>Your practice breakdown</h2>
      <p>
        {solo.filter((r) => r.correct).length} correct independently · {a.followUp?.length ?? 0} follow-ups ·{' '}
        {rows.filter((r) => r.a.hintLevels?.[r.i]).length} with hints
      </p>
      <small>Your score includes every question. Skill mastery counts only independent answers.</small>
      {earned.length > 0 && <p>Badges so far · {earned.map((b) => b.icon + ' ' + b.label).join(' · ')}</p>}
      {retry && start && (
        <button onClick={() => start(request({ paper: a.paper, mode: 'adaptive', skill: retry.id }))}>
          Next focus · {skillName(retry.id)} →
        </button>
      )}
    </section>
  );
}
