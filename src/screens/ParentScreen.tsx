import {SkillReport} from '../learning/PathPanel';
import { ArrowLeft, ChevronRight, Pencil, Timer } from 'lucide-react';
import { Analytics } from '../report/Dashboard';
import { insights, sinceDay } from '../stats/insights';
import { useReportState } from '../report/useReportState';
import { useMemo, useState, type FormEvent } from 'react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { Segmented } from '../components/ui/segmented';
import { PAPER_NAME } from '../gen/catalog';
import { REFERENCE_YEAR, scaledScore, STANDARD } from '../gen/exam';
import { scoreLevel } from '../report/levels';
import { Readiness } from '../report/Readiness';
import { HintReport } from '../learning/HintReport';
import { ReasoningReport } from '../learning/ReasoningReport';
import { MasteryReport } from '../learning/MasteryReport';
import { skillLabel } from '../stats/daily';
import { mathsMarks, mockResults, periodReport, type MockResult } from '../stats/parent';
import { collectRecords, inPaper } from '../stats/stats';
import { DEFAULT_TARGETS, SCHOOL_PAPERS, type Attempt, type Profile, type Targets } from '../store/model';
import { formatDate, formatDuration, formatSeconds } from '../ui/time';

interface Props {
  profile: Profile;
  attempts: Attempt[];
  children?: React.ReactNode;
  remote?:boolean;
  onSave?: (targets: Targets) => void;
  onBack?: () => void;
  onOpen: (id: string, at: number, index?: number) => void;
}

const papers = [
  { key: 'arithmetic', name: 'Arithmetic' },
  { key: 'reasoning2', name: 'Reasoning · previous' },
  { key: 'reasoning3', name: 'Reasoning · latest' },
] as const;

function MathsTargets({ targets, mocks, onSave }: { targets: Targets; mocks: MockResult[]; onSave: Props['onSave'] }) {
  const [editing, setEditing] = useState(false);
  const marks = mathsMarks(mocks);
  const goal = targets.arithmetic + targets.reasoning2 + targets.reasoning3;
  const gap = marks.total === null ? null : STANDARD.maths.higher - marks.total;
  const scaled = marks.total === null ? null : scaledScore('maths', marks.total);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const values = { ...targets };
    for (const { key } of papers) values[key] = Number(data.get(key));
    onSave?.(values);
    setEditing(false);
  }

  return (
    <Card className="parent-targets">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>Maths targets</CardTitle>
        {onSave && !editing && <Button onClick={() => setEditing(true)}><Pencil aria-hidden />Edit targets</Button>}
      </div>
      <form onSubmit={save}>
        <div className="target-grid">
          {papers.map(({ key, name }) => {
            const mock = marks[key];
            const max = SCHOOL_PAPERS[key].max;
            return (
              <div key={key}>
                <strong>{name}</strong>
                <p><b>{mock?.score ?? '–'}</b> / {max} {mock && <small>· {formatDate(mock.at)}</small>}</p>
                <div className="target-track" aria-hidden>
                  <div style={{ width: `${100 * (mock?.score ?? 0) / max}%` }} />
                  <i style={{ left: `${100 * targets[key] / max}%` }} />
                </div>
                {editing ? (
                  <label>Target <input name={key} aria-label={name + ' target'} type="number" inputMode="numeric"
                    min={0} max={max} step={1} required defaultValue={targets[key]} /> / {max}</label>
                ) : <span>Target {targets[key]} / {max}</span>}
              </div>
            );
          })}
        </div>
        {editing && (
          <div className="mt-4 flex flex-wrap justify-end gap-3">
            <Button type="button" onClick={() => setEditing(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save targets</Button>
          </div>
        )}
      </form>
      <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
        <strong className="text-xl">Total {marks.total ?? '–'} / 110</strong>
        <span>Target {goal} / 110</span>
        {scaled !== null && <strong>≈ {scaled} scaled</strong>}
      </div>
      <CardDescription>
        {gap === null
          ? 'Finish one timed arithmetic mock and two timed reasoning mocks to see a combined score.'
          : `Using the latest arithmetic and two most recent reasoning mocks. ${gap > 0 ? gap + ' more ' + (gap === 1 ? 'mark' : 'marks') + ' to reach' : 'Reached'} the ${REFERENCE_YEAR} higher standard of 110 scaled (${STANDARD.maths.higher}/110).`}
      </CardDescription>
    </Card>
  );
}

const ranges = [{value:1,label:'Today'}, { value: 7, label: '7 days' }, { value: 30, label: '30 days' },{value:0,label:'All time'}];
const subjects = [{ value: 'all', label: 'All' }, { value: 'maths', label: 'Maths' }, { value: 'english', label: 'English' }] as const;

export function ParentScreen({ profile, attempts, onSave, onBack, onOpen, children,remote }: Props) {
  const [days, setDays] = useReportState(profile.id,'days',30);
  const [subject, setSubject] = useReportState<'maths' | 'english' | 'all'>(profile.id,'parentSubject','all');
  const [now] = useState(Date.now);
  const filtered = useMemo(()=>attempts.filter(inPaper(subject)),[attempts,subject]);
  const dashboard=useMemo(()=>insights(filtered,sinceDay(now,days)),[filtered,days,now]);
  const mocks = useMemo(() => mockResults(filtered), [filtered]);
  const records = useMemo(() => collectRecords(attempts), [attempts]);
  const report = useMemo(() => periodReport(records.filter(inPaper(subject)), days||100000, now), [records, days, now, subject]);
  const { current, previous, lost, slow } = report;
  const change = current.rate !== null && previous.rate !== null ? current.rate - previous.rate : null;
  const onTime = mocks.filter((m) => m.elapsed <= m.limit).length;
  return (
    <div className="page parent-page">
      {!remote&&<header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="m-0 text-3xl font-black">Parent report · {profile.name}</h1>
        {onBack && <Button onClick={onBack}><ArrowLeft aria-hidden />My progress</Button>}
      </header>}
      <div className="flex flex-wrap gap-2">
        <Segmented label="Report subject" options={subjects} value={subject} onChange={setSubject} />
        <Segmented label="Compare periods" options={ranges} value={days} onChange={setDays} />
      </div>
      <Analytics data={dashboard} open={onOpen}/>
      <SkillReport key={profile.id} attempts={filtered} subject={subject} now={now} open={onOpen}/>
      {children}
      {subject !== 'maths' && <MasteryReport key={'mastery-'+profile.id} profileId={profile.id} attempts={attempts} now={now} />}
      <HintReport attempts={attempts} now={now} days={days} subject={subject} onOpen={onOpen}/>
      {subject !== 'english' && <ReasoningReport attempts={attempts} now={now} days={days} onOpen={onOpen}/>}
      {subject!=='english'&&<MathsTargets targets={profile.targets ?? DEFAULT_TARGETS} mocks={mocks} onSave={onSave} />}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>Progress</CardTitle>

        </div>
        <div className="period-grid">
          {(days?[current, previous]:[current]).map((period, index) => (
            <div key={index} data-level={index === 0 && period.rate !== null ? scoreLevel(period.rate) : undefined}>
              <span>{days?(index?'Previous ':'Last ')+days+' days':'All time'}</span>
              <b>{period.rate === null ? '–' : period.rate + '%'}</b>
              <span>{period.total ? `${period.score} of ${period.total} marks` : 'No marks yet'}</span>
            </div>
          ))}
          {!!days&&<div><span>Change</span><b>{change === null ? '–' : (change > 0 ? '+' : '') + change}</b><span>Percentage points</span></div>}
        </div>
        <CardDescription>Based on marked questions across practice and tests, including partial marks.</CardDescription>
        <div className="insight-grid">
          <section>
            <h3>Most marks lost</h3>
            {lost.length === 0 && <p>No lost marks in this period.</p>}
            {lost.map(([topic, marks]) => (
              <div key={topic} className="lost-row">
                <span>{topic}</span><strong>{marks}</strong>
                <i style={{ width: `${100 * marks / lost[0][1]}%` }} />
              </div>
            ))}
          </section>
          <section>
            <h3>Correct but slow</h3>
            <p>Over 1.5 times the paper’s average time per mark.</p>
            {!slow.length && <p>No slow correct answers in this period.</p>}
            {slow.map((r) => (
              <button type="button" className="parent-row" key={r.attemptId + '-' + r.index} onClick={() => onOpen(r.attemptId, r.at, r.index)}>
                <span>{skillLabel(r.typeId)}<small>Q{r.index + 1} · {formatDate(r.at)}</small></span>
                <strong>{formatSeconds(r.timeMs)}</strong><ChevronRight aria-hidden />
              </button>
            ))}
          </section>
        </div>
      </Card>
      <Card>
        <CardTitle>Timed mocks · all time</CardTitle>
        <CardDescription>{mocks.length ? `${onTime} of ${mocks.length} submitted within the time limit. Tap a paper to review it.` : 'Choose Mock test under Try a paper to track timing.'}</CardDescription>
        {mocks.map((m) => (
          <button className="parent-row" key={m.id} type="button" onClick={() => onOpen(m.id, m.at)}>
            <span>{PAPER_NAME[m.paper]} · {formatDate(m.at)} {m.issue}<small>{formatDuration(m.elapsed)} of {formatDuration(m.limit)}</small></span>
            <strong>{m.pending ? 'To mark' : m.score + ' / ' + m.total}</strong>
            <span className={m.elapsed <= m.limit ? 'text-good-ink' : 'text-bad-ink'}>
              <Timer size={16} aria-hidden /> {formatDuration(Math.abs(m.elapsed - m.limit))} {m.elapsed <= m.limit ? 'left' : 'over'}
            </span>
            <ChevronRight aria-hidden />
          </button>
        ))}
      </Card>
      <Readiness attempts={filtered} subject={subject} />
    </div>
  );
}
