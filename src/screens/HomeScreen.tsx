import {
  GraduationCap,
  BookOpen,
  ArrowRight,
  Calculator,
  CalendarDays,
  ChartColumn,
  ChevronRight,
  FileText,
  Flame,
  ArrowLeft,
  ListChecks,
  Shapes,
  Target,
  Trophy,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { Stat } from '../components/ui/stat';
import { cn } from '../lib/utils';
import { PaperPicker, Progress } from './PaperPicker';
import { levelOf, percent, scoreTone } from '../report/levels';
import { DailyPractice } from './DailyPractice';
import { GPS_ITEMS, READING_TEXTS, SPELLING_WORDS } from '../english/bank';
import { ENGLISH_TYPES } from '../english/catalog';
import { englishHistory } from '../english/history';
import { GRAMMAR_TOPICS, TOPIC_GROUPS, type TopicGroup } from '../english/topics';
import { MATHS_TOPIC_GROUPS, MATHS_TOPICS, type MathsTopicGroup } from '../gen/reasoning/topics';
import { SPELLING_GROUPS, type GrammarTopicId } from '../english/types';
import { DAYS } from '../gen/blueprint';
import { daysToSats } from '../gen/exam';
import { ALL_TYPES, LEVEL_NAME, PAPER_NAME } from '../gen/catalog';
import { SUBJECT_OF, TOPICS, type LevelChoice, type PaperKind, type Subject } from '../gen/types';
import {
  activePractice,
  findAttempt,
  openSession,
  type Profile,
  type StartRequest,
  type StoreData,
} from '../store/model';
import { byType, collectRecords, collectSessions, streakDays, tally, weakest } from '../stats/stats';
import { Readiness } from '../report/Readiness';
import { sessionTitle } from '../ui/labels';
import {
  englishLevel,
  gpsPractice,
  LEVEL_KEY,
  loadPref,
  mathsPractice,
  practiceFor,
  savePref,
  spellingPractice,
  SUBJECT_KEY,
} from './practiceRequests';
import { formatDateTime } from '../ui/time';

export type HomePanel = 'today' | 'papers' | 'topics';

interface Props {
  panel: HomePanel;
  onPanel: (panel: HomePanel) => void;
  data: StoreData;
  profile: Profile;
  onStart: (request: StartRequest) => void;
  onContinue: (attemptId: string) => void;
  onOpenResult: (attemptId: string, at: number) => void;
  onReport: () => void;
  /** Opens a grammar topic's explanation and practice (English). */
  onTopic: (id: GrammarTopicId) => void;
  /** Opens a reasoning topic's explanation and practice (maths). */
  onMathsTopic: (id: string) => void;
}

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const LEVELS: LevelChoice[] = [1, 2, 3, 'mixed'];

interface PracticeTopic {
  label: string;
  request: Omit<StartRequest, 'level'>;
}

type PracticeGroup = { heading: string; topics: PracticeTopic[] };

/** Maths question types of one paper, one group per topic, each with an "(all)" choice. */
const mathsGroups = (paper: 'arithmetic' | 'reasoning', name: string): PracticeGroup[] =>
  TOPICS.filter((t) => ALL_TYPES.some((e) => e.paper === paper && e.topic === t.id)).map((t) => {
    const types = ALL_TYPES.filter((e) => e.paper === paper && e.topic === t.id);
    return {
      heading: `${name} · ${t.label}`,
      topics: [
        ...(types.length > 1 ? [{ label: `${t.label} (all)`, request: mathsPractice(paper, types.map((e) => e.id), t.label) }] : []),
        ...types.map((e) => ({ label: e.label, request: mathsPractice(paper, [e.id], e.label) })),
      ],
    };
  });

/** Everything that can be practised on its own, grouped for the chooser. */
const PRACTICE: Record<Subject, PracticeGroup[]> = {
  maths: [...mathsGroups('arithmetic', 'Arithmetic'), ...mathsGroups('reasoning', 'Reasoning')],
  english: [
    ...TOPICS.filter((t) => ENGLISH_TYPES.some((e) => e.paper === 'gps' && e.topic === t.id)).map((t) => {
      const types = ENGLISH_TYPES.filter((e) => e.paper === 'gps' && e.topic === t.id);
      return {
        heading: t.label,
        topics: [
          { label: `${t.label} (all)`, request: gpsPractice(types.map((e) => e.id), t.label) },
          ...types.map((e) => ({ label: e.label, request: gpsPractice([e.id], e.label) })),
        ],
      };
    }),
    {
      heading: 'Spelling rules and word lists',
      topics: Object.entries(SPELLING_GROUPS).map(([group, label]) => ({ label, request: spellingPractice(group, label) })),
    },
  ],
};

/** Score as a coloured pill: green 85%+, amber 70-84%, red below. */
function ScorePill({ score, total }: { score: number; total: number }) {
  const pct = percent(score, total);
  return <Badge tone={scoreTone(pct)}>{pct}%</Badge>;
}

export function HomeScreen(props: Props) {
  const { data, profile, onStart, onContinue, onOpenResult } = props;
  const [choosing, setChoosing] = useState(false);
  const [subject, setSubject] = useState<Subject>(() => loadPref<Subject>(SUBJECT_KEY, 'maths', ['maths', 'english']));
  const [level, setLevel] = useState<LevelChoice>(englishLevel);
  const attempts = useMemo(() => data.attempts.filter((a) => a.profileId === profile.id), [data.attempts, profile.id]);
  const sessions = useMemo(() => collectSessions(attempts), [attempts]);
  const records = useMemo(() => collectRecords(attempts), [attempts]);
  const [now] = useState(() => Date.now());
  const lastWeek = tally(records.filter((r) => r.at > now - WEEK_MS));
  const streak = streakDays(sessions, now);
  const toGo = daysToSats(now);
  const history = useMemo(() => englishHistory(attempts), [attempts]);

  const seen = (ids: string[]) => ids.filter((id) => history.has(id)).length;
  const textsRead = new Set([...history.keys()].filter((id) => id.includes('#')).map((id) => id.split('#')[0])).size;
  const bank: Partial<Record<PaperKind, { have: number; note: string }>> = {
    gps: {
      have: GPS_ITEMS.length,
      note: `${seen(GPS_ITEMS.map((i) => i.id))} of ${GPS_ITEMS.length} ready-made questions seen, plus new sentence questions every time`,
    },
    spelling: {
      have: SPELLING_WORDS.length,
      note: `${seen(SPELLING_WORDS.map((w) => w.word))} of ${SPELLING_WORDS.length} words practised`,
    },
    reading: { have: READING_TEXTS.length, note: `${textsRead} of ${READING_TEXTS.length} texts read` },
  };

  const practise = (request: Omit<StartRequest, 'level'>) => {
    setChoosing(false);
    onStart(subject === 'english' ? { ...request, level } : request);
  };

  // Weakest question types of this subject (at least 3 answers, under 85%) that can be practised.
  const subjectRecords = useMemo(() => records.filter((r) => SUBJECT_OF[r.paper] === subject), [records, subject]);
  const subjectTypes = ALL_TYPES.filter((t) => SUBJECT_OF[t.paper] === subject);
  const suggestions = weakest(byType(subjectRecords, subjectTypes))
    .filter((row) => levelOf(row.tally) !== 'good')
    .flatMap((row) => {
      const request = practiceFor(row.typeId, row.label);
      return request ? [{ row, request }] : [];
    })
    .slice(0, 4);
  const practice = activePractice(data, profile.id, subject);

  const chooseSubject = (s: Subject) => {
    setSubject(s);
    savePref(SUBJECT_KEY, s);
  };
  const chooseLevel = (l: LevelChoice) => {
    setLevel(l);
    savePref(LEVEL_KEY, String(l));
  };



  const { panel, onPanel } = props;
  const today = panel === 'today';
  const unfinished = attempts
    .filter((a) => !a.smart && !a.mission && !a.detective && SUBJECT_OF[a.paper] === subject && a.completedAt === null && a.abandonedAt === undefined && openSession(a))
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  const session = unfinished ? openSession(unfinished) : null;
  const daily: StartRequest = subject === 'maths'
    ? { paper: 'reasoning', mode: 'daily' }
    : { paper: 'reading', mode: 'full', size: 1, level };
  const art = subject === 'maths' ? 'pencil-boat' : 'book-lighthouse';
  const heroTitle = unfinished?.topic ?? PAPER_NAME[unfinished?.paper ?? daily.paper];
  const heroDetail = unfinished && session
    ? [session.day ? `Day ${session.day} of ${DAYS}` : sessionTitle(unfinished, null), `${session.to - session.from} questions`].join(' · ')
    : subject === 'maths' ? 'Day 1 of 5 · 5 questions' : `One text · ${LEVEL_NAME[level]}`;

  const finished = attempts.filter((a) => a.completedAt !== null && a.mode !== 'practice').length;
  const weekPct = lastWeek.total ? `${percent(lastWeek.correct, lastWeek.total)}%` : '—';

  return (
    <div className="page studio-home gap-5">
      {!today && <Button className="self-start" variant="ghost" onClick={() => onPanel('today')}><ArrowLeft aria-hidden /> Today</Button>}
      <header className="studio-heading">
        <div className="min-w-0 flex-1">
          <h1 className="m-0 text-3xl font-black text-ink">{today ? `Hi, ${profile.name}` : panel === 'papers' ? 'Choose a paper' : 'Choose a topic'}</h1>
          {today && <p className="m-0 mt-1 flex items-center gap-1.5 font-semibold text-muted">
            <CalendarDays className="size-4.5 shrink-0" aria-hidden />
            {toGo > 0
              ? `${toGo} ${toGo === 1 ? 'day' : 'days'} to the SATs (Monday 10 May 2027)`
              : toGo > -4
                ? 'It is SATs week. You have practised for this: good luck!'
                : 'The SATs are done. Well done for all the practice!'}
          </p>}
        </div>
      <div
        className="grid grid-cols-2 gap-1.5 rounded-full border border-line bg-card p-1.5 shadow-[var(--shadow-card)] sm:max-w-md"
        role="radiogroup"
        aria-label="Subject"
      >
        {(['maths', 'english'] as const).map((s) => {
          const on = subject === s;
          const Icon = s === 'maths' ? Calculator : BookOpen;
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => chooseSubject(s)}
              className={cn(
                'flex min-h-12 items-center justify-center gap-2 rounded-full border-0 text-lg font-extrabold transition-colors',
                on
                  ? s === 'maths'
                    ? 'bg-maths text-white shadow-[0_3px_0_var(--color-brand-dark)]'
                    : 'bg-english text-white shadow-[0_3px_0_#5b21b6]'
                  : 'bg-transparent text-ink-2',
              )}
            >
              <Icon className="size-5" aria-hidden />
              {s === 'maths' ? 'Maths' : 'English'}
            </button>
          );
        })}
      </div>

      </header>
      {today && <>
        <section className={`today-hero ${subject}`}>
          <div className="today-copy">
            <p>Today’s practice</p>
            <h2>{heroTitle}</h2>
            <p>{heroDetail}</p>
            <Button variant="primary" size="lg" onClick={() => unfinished ? onContinue(unfinished.id) : onStart(daily)}>
              {unfinished ? 'Continue practice' : 'Start practice'} <ArrowRight aria-hidden />
            </Button>
          </div>
          <img src={`${import.meta.env.BASE_URL}art/${art}.webp`} alt="" />
        </section>
        <DailyPractice profileId={profile.id} subject={subject} attempts={attempts} records={subjectRecords} onStart={onStart} onContinue={onContinue} onOpen={onOpenResult} />
        <div className="studio-explore">
          <h2>Explore</h2>
          <div>
            <button type="button" onClick={() => onPanel('topics')}><Shapes aria-hidden /><span>Practise a topic</span><ChevronRight aria-hidden /></button>
            <button type="button" onClick={() => onPanel('papers')}><FileText aria-hidden /><span>Try a paper</span><ChevronRight aria-hidden /></button>
          </div>
        </div>
      </>}
      {subject === 'english' && (
        <Card className="gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <CardTitle className="flex-1">Level</CardTitle>
            <div className="segmented" role="radiogroup" aria-label="Level">
              {LEVELS.map((l) => (
                <button key={l} type="button" role="radio" aria-checked={level === l} className={level === l ? 'on' : ''} onClick={() => chooseLevel(l)}>
                  {LEVEL_NAME[l]}
                </button>
              ))}
            </div>
          </div>
          <CardDescription className="text-sm">
            {level === 'mixed'
              ? 'Mixed starts easy and gets harder, like the real SATs papers.'
              : level === 1
                ? 'Easy: Year 3 and 4 words and grammar. A good warm-up.'
                : level === 2
                  ? 'Medium: Year 5 and 6 work at the expected standard.'
                  : 'Hard: the trickiest questions, at the higher standard.'}
          </CardDescription>
        </Card>
      )}

      {panel === 'papers' && (
        <PaperPicker
          key={subject}
          data={data}
          profileId={profile.id}
          subject={subject}
          level={level}
          bank={bank}
          start={onStart}
          onContinue={onContinue}
        />
      )}

      {panel === 'topics' && subject === 'maths' && (
        <Card className="topic-directory">
          <div className="flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-maths-soft text-maths">
              <GraduationCap className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <CardTitle>Reasoning topics</CardTitle>
              <CardDescription className="mt-1">Learn how to do one kind of problem, then practise it: ten questions, with real SATs questions mixed in.</CardDescription>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {(Object.keys(MATHS_TOPIC_GROUPS) as MathsTopicGroup[]).map((group) => (
              <section key={group} className="flex flex-col gap-2">
                <h3 className="m-0 text-sm font-bold text-muted">{MATHS_TOPIC_GROUPS[group]}</h3>
                <div className="flex flex-wrap gap-2">
                  {MATHS_TOPICS.filter((t) => t.group === group).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => props.onMathsTopic(t.id)}
                      className="min-h-11 rounded-full border border-brand/30 bg-card px-4 text-left text-[15px] font-bold text-ink shadow-[0_2px_0_var(--color-line)] active:translate-y-0.5 active:shadow-none"
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </Card>
      )}

      {panel === 'topics' && subject === 'english' && (
        <Card className="topic-directory">
          <div className="flex items-start gap-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-english-soft text-english">
              <GraduationCap className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <CardTitle>Grammar topics</CardTitle>
              <CardDescription className="mt-1">
                Grammar, punctuation and vocabulary, one thing at a time: learn it, then practise it with ten questions, real SATs questions among them.
              </CardDescription>
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {(Object.keys(TOPIC_GROUPS) as TopicGroup[]).map((group) => (
              <section key={group} className="flex flex-col gap-2">
                <h3 className="m-0 text-sm font-bold text-muted">{TOPIC_GROUPS[group]}</h3>
                <div className="flex flex-wrap gap-2">
                  {GRAMMAR_TOPICS.filter((t) => t.group === group).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => props.onTopic(t.id)}
                      className="min-h-11 rounded-full border border-english/30 bg-card px-4 text-[15px] font-bold text-ink shadow-[0_2px_0_var(--color-line)] active:translate-y-0.5 active:shadow-none"
                    >
                      {t.title}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </Card>
      )}

      {panel === 'topics' && <Card>
        <div className="flex items-start gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-good-soft text-good">
            <Shapes className="size-6" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <CardTitle>Practise a topic</CardTitle>
            <CardDescription className="mt-1">
              {subject === 'english' ? 'Ten questions on one thing, at the level chosen above.' : 'Ten questions on one thing, from easy to hard.'}
            </CardDescription>
          </div>
        </div>
        {practice && <Progress attempt={practice} onContinue={() => onContinue(practice.id)} />}
        {suggestions.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="text-sm font-bold text-muted">Suggested from your results</div>
            <div className="flex flex-wrap gap-2">
              {suggestions.map(({ row, request }) => {
                const pct = percent(row.tally.correct, row.tally.total);
                return (
                  <button
                    key={row.typeId}
                    type="button"
                    className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-4 font-bold text-ink shadow-[0_2px_0_var(--color-line)] active:translate-y-0.5"
                    onClick={() => practise(request)}
                  >
                    {row.label}
                    <Badge tone={scoreTone(pct)}>{pct}%</Badge>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-2xl border border-line bg-page/70 p-3 text-left active:scale-[0.99]"
          onClick={() => setChoosing(true)}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-card text-good shadow-sm">
            <Target className="size-5" aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block text-lg leading-tight font-extrabold text-ink">Choose a topic</strong>
            <span className="block text-sm text-muted">
              {subject === 'english' ? 'Grammar, punctuation, vocabulary or a spelling rule' : 'Any arithmetic or reasoning question type'}
            </span>
          </span>
          <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
        </button>
      </Card>}

      {today && <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={Flame} tone="bg-orange-50 text-orange-500" label="Practice streak" value={`${streak} ${streak === 1 ? 'day' : 'days'}`} />
        <Stat icon={ListChecks} tone="bg-brand-soft text-brand" label="Questions this week" value={lastWeek.total} />
        <Stat icon={Target} tone="bg-good-soft text-good" label="Correct this week" value={weekPct} />
        <Stat icon={Trophy} tone="bg-warn-soft text-warn" label="Papers finished" value={finished} />
      </div>

      {finished > 0 && <Readiness attempts={attempts} compact />}

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <CardTitle className="flex-1">Recent results</CardTitle>
          <Button onClick={props.onReport}>
            <ChartColumn aria-hidden />
            Report and heat maps
          </Button>
        </div>
        {sessions.length === 0 ? (
          <CardDescription>No results yet. Finish a day or a paper to see scores here.</CardDescription>
        ) : (
          <table className="recent">
            <tbody>
              {sessions
                .slice(-8)
                .reverse()
                .map((s) => {
                  const attempt = findAttempt(data, s.attemptId);
                  return (
                    <tr key={`${s.attemptId}-${s.at}`} className="clickable" onClick={() => onOpenResult(s.attemptId, s.at)}>
                      <td className="text-muted">{formatDateTime(s.at)}</td>
                      <td className="font-bold">
                        <button type="button" className="result-link" onClick={(e) => { e.stopPropagation(); onOpenResult(s.attemptId, s.at); }}>{PAPER_NAME[s.paper]} · {attempt ? sessionTitle(attempt, s.day) : s.day ? `Day ${s.day}` : 'Full paper'}</button>
                      </td>
                      <td className="num">
                        {s.total ? `${s.score} / ${s.total}` : '–'}
                      </td>
                      <td className="num">
                        {s.pending ? <Badge tone="warn">To mark</Badge> : <ScorePill score={s.score} total={s.total} />}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        )}
      </Card>

      </>}
      {choosing && (
        <div className="backdrop" role="dialog" aria-modal="true" aria-labelledby="choose-title" onClick={() => setChoosing(false)}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="row">
              <h2 id="choose-title" className="grow">
                Practise a topic{subject === 'english' ? ` · ${LEVEL_NAME[level]}` : ''}
              </h2>
              <button type="button" className="btn" onClick={() => setChoosing(false)}>
                Close
              </button>
            </div>
            <div className="topic-lists">
              {PRACTICE[subject].map((group) => (
                <section key={group.heading}>
                  <h3>{group.heading}</h3>
                  <div className="chips">
                    {group.topics.map((t) => (
                      <button key={t.label} type="button" className="chip-btn" onClick={() => practise(t.request)}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
