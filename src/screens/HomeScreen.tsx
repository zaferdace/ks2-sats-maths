import {
  GraduationCap,
  ArrowRight,
  BookOpen,
  BookOpenText,
  Calculator,
  CalendarDays,
  ChartColumn,
  Check,
  ChevronRight,
  FileText,
  Flame,
  ArrowLeft,
  Library,
  Lightbulb,
  ListChecks,
  PenLine,
  Shapes,
  SpellCheck,
  Target,
  Timer,
  Trophy,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { Stat } from '../components/ui/stat';
import { cn } from '../lib/utils';
import { isBlank } from '../answer/answer';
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
  activeAttempt,
  activePractice,
  findAttempt,
  openSession,
  perDay,
  replacedBy,
  scoreOf,
  type Attempt,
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

interface Option {
  title: string;
  about: string;
  icon: LucideIcon;
  request: Omit<StartRequest, 'level'>;
}

interface PaperCard {
  paper: PaperKind;
  title: string;
  about: string;
  icon: LucideIcon;
  options: Option[];
}

const MATHS: PaperCard[] = [
  {
    paper: 'arithmetic',
    icon: Calculator,
    title: 'Paper 1: Arithmetic',
    about: '40 questions, 44 marks: long multiplication and division are worth 2',
    options: [
      { title: 'New daily paper', icon: CalendarDays, about: '8 questions a day for 5 days', request: { paper: 'arithmetic', mode: 'daily' } },
      { title: 'New full paper', icon: FileText, about: 'The whole paper in one go', request: { paper: 'arithmetic', mode: 'full' } },
      {
        title: 'Mock test',
        icon: Timer,
        about: 'Like the real paper: 36 questions, 40 marks, 30 minutes',
        request: { paper: 'arithmetic', mode: 'full', mock: true },
      },
    ],
  },
  {
    paper: 'reasoning',
    icon: Lightbulb,
    title: 'Papers 2 & 3: Reasoning',
    about: '25 questions, 35 marks, about 40 minutes',
    options: [
      { title: 'New daily paper', icon: CalendarDays, about: '5 questions a day for 5 days', request: { paper: 'reasoning', mode: 'daily' } },
      { title: 'New full paper', icon: FileText, about: 'The whole paper in one go', request: { paper: 'reasoning', mode: 'full' } },
      { title: 'Mock test', icon: Timer, about: 'Timed like the real paper: 40 minutes', request: { paper: 'reasoning', mode: 'full', mock: true } },
    ],
  },
];

const ENGLISH: PaperCard[] = [
  {
    paper: 'gps',
    icon: PenLine,
    title: 'Grammar, punctuation & vocabulary',
    about: 'Paper 1: 50 questions, 45 minutes',
    options: [
      { title: 'New daily paper', icon: CalendarDays, about: '10 questions a day for 5 days', request: { paper: 'gps', mode: 'daily' } },
      { title: 'New full paper', icon: FileText, about: 'All 50 questions in one go', request: { paper: 'gps', mode: 'full' } },
      { title: 'Mock test', icon: Timer, about: '50 questions in 45 minutes, easy to hard', request: { paper: 'gps', mode: 'full', mock: true } },
    ],
  },
  {
    paper: 'spelling',
    icon: SpellCheck,
    title: 'Spelling',
    about: 'Paper 2: the iPad reads each word and a sentence. Turn the sound on.',
    options: [
      { title: 'Quick test', icon: Zap, about: '10 words', request: { paper: 'spelling', mode: 'full', size: 10 } },
      { title: 'Full spelling test', icon: ListChecks, about: '20 words, like the real test', request: { paper: 'spelling', mode: 'full', size: 20 } },
    ],
  },
  {
    paper: 'reading',
    icon: BookOpen,
    title: 'Reading',
    about: 'Read a text, then answer questions about it. The text stays on screen.',
    options: [
      { title: 'One text', icon: BookOpenText, about: 'A story, poem or information text', request: { paper: 'reading', mode: 'full', size: 1 } },
      { title: 'Full reading paper', icon: Library, about: '3 texts, about 60 minutes', request: { paper: 'reading', mode: 'full', size: 3 } },
      { title: 'Mock test', icon: Timer, about: '3 texts in 60 minutes, easy to hard', request: { paper: 'reading', mode: 'full', size: 3, mock: true } },
    ],
  },
];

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

/** An unfinished paper, mock or practice: where it has got to, and a button to carry on. */
function Progress({ attempt, onContinue }: { attempt: Attempt; onContinue: () => void }) {
  const session = openSession(attempt);
  if (!session) return null;
  const size = perDay(attempt);
  const questions = session.to - session.from;
  const answered = Array.from({ length: questions }, (_, k) => session.from + k).filter((i) => !isBlank(attempt.answers[i])).length;
  const label = session.day
    ? answered
      ? `Continue Day ${session.day} (${answered}/${questions} answered)`
      : `Start Day ${session.day}`
    : `Continue (${answered}/${questions} answered)`;
  const title = sessionTitle(attempt, null);
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-brand-soft p-4">
      <div className="text-sm font-bold text-brand">
        In progress · {title === 'Full paper' ? `paper ${attempt.paperCode}` : title}
        {attempt.level !== undefined && ` · ${LEVEL_NAME[attempt.level]}`}
      </div>
      {attempt.mode === 'daily' && (
        <ol className="m-0 grid list-none grid-cols-5 gap-2 p-0">
          {Array.from({ length: DAYS }, (_, k) => {
            const from = k * size;
            const done = attempt.marks[from] !== null;
            const current = session.day === k + 1;
            const s = scoreOf(attempt, from, Math.min(from + size, attempt.questions.length));
            return (
              <li
                key={k}
                className={cn(
                  'flex flex-col items-center gap-0.5 rounded-xl border-2 px-1 py-2 text-center',
                  done ? 'border-transparent bg-good-soft text-good-ink' : current ? 'border-brand bg-card text-brand' : 'border-transparent bg-card/60 text-muted',
                )}
              >
                <span className="text-xs font-bold tracking-wide uppercase">Day {k + 1}</span>
                <span className="flex items-center gap-1 text-base font-extrabold">
                  {done ? (
                    <>
                      <Check className="size-4" aria-hidden />
                      {s.score}/{s.total}
                    </>
                  ) : current ? (
                    'Next'
                  ) : (
                    '·'
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      <Button variant="primary" size="lg" onClick={onContinue}>
        {label}
        <ArrowRight aria-hidden />
      </Button>
    </div>
  );
}

/** A small figure with an icon: the streak, this week's questions… */
/** Score as a coloured pill: green 85%+, amber 70-84%, red below. */
function ScorePill({ score, total }: { score: number; total: number }) {
  const pct = total ? Math.round((score / total) * 100) : 0;
  return <Badge tone={pct >= 85 ? 'good' : pct >= 70 ? 'warn' : 'bad'}>{pct}%</Badge>;
}

export function HomeScreen(props: Props) {
  const { data, profile, onStart, onContinue, onOpenResult } = props;
  const [confirm, setConfirm] = useState<StartRequest | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [subject, setSubject] = useState<Subject>(() => loadPref<Subject>(SUBJECT_KEY, 'maths', ['maths', 'english']));
  const [selectedPaper, setSelectedPaper] = useState<PaperKind | null>(null);
  const [level, setLevel] = useState<LevelChoice>(englishLevel);
  const attempts = useMemo(() => data.attempts.filter((a) => a.profileId === profile.id), [data.attempts, profile.id]);
  const sessions = collectSessions(attempts);
  const [now] = useState(() => Date.now());
  const lastWeek = tally(collectRecords(attempts).filter((r) => r.at > now - WEEK_MS));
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

  const busy = (request: StartRequest) => replacedBy(data, profile.id, request.paper, request.mode, request.mock);
  const start = (request: StartRequest) => (busy(request) ? setConfirm(request) : onStart(request));
  const practise = (request: Omit<StartRequest, 'level'>) => {
    setChoosing(false);
    start(subject === 'english' ? { ...request, level } : request);
  };

  // Weakest question types of this subject (at least 3 answers, under 85%) that can be practised.
  const subjectRecords = collectRecords(attempts).filter((r) => SUBJECT_OF[r.paper] === subject);
  const subjectTypes = ALL_TYPES.filter((t) => SUBJECT_OF[t.paper] === subject);
  const suggestions = weakest(byType(subjectRecords, subjectTypes))
    .filter((row) => row.tally.correct / row.tally.total < 0.85)
    .flatMap((row) => {
      const request = practiceFor(row.typeId, row.label);
      return request ? [{ row, request }] : [];
    })
    .slice(0, 4);
  const practice = activePractice(data, profile.id, subject);

  const chooseSubject = (s: Subject) => {
    setSubject(s);
    setSelectedPaper(null);
    savePref(SUBJECT_KEY, s);
  };
  const chooseLevel = (l: LevelChoice) => {
    setLevel(l);
    savePref(LEVEL_KEY, String(l));
  };

  const cards = subject === 'maths' ? MATHS : ENGLISH;

  const { panel, onPanel } = props;
  const today = panel === 'today';
  const unfinished = attempts
    .filter((a) => SUBJECT_OF[a.paper] === subject && a.completedAt === null && a.abandonedAt === undefined && openSession(a))
    .sort((a, b) => b.createdAt - a.createdAt)[0];
  const session = unfinished ? openSession(unfinished) : null;
  const daily: StartRequest = subject === 'maths'
    ? { paper: 'reasoning', mode: 'daily' }
    : { paper: 'reading', mode: 'full', size: 1, level };
  const art = subject === 'maths' ? 'pencil-boat' : 'book-lighthouse';
  const paperChoice = cards.find((p) => p.paper === selectedPaper) ?? cards[0];
  const PaperIcon = paperChoice.icon;
  const active = activeAttempt(data, profile.id, paperChoice.paper);
  const mock = activeAttempt(data, profile.id, paperChoice.paper, true);
  const content = bank[paperChoice.paper];
  const empty = content !== undefined && content.have === 0;
  const heroTitle = unfinished?.topic ?? PAPER_NAME[unfinished?.paper ?? daily.paper];
  const heroDetail = unfinished && session
    ? [session.day ? `Day ${session.day} of ${DAYS}` : sessionTitle(unfinished, null), `${session.to - session.from} questions`].join(' · ')
    : subject === 'maths' ? 'Day 1 of 5 · 5 questions' : `One text · ${LEVEL_NAME[level]}`;

  const finished = attempts.filter((a) => a.completedAt !== null && a.mode !== 'practice').length;
  const weekPct = lastWeek.total ? `${Math.round((lastWeek.correct / lastWeek.total) * 100)}%` : '—';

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
            <Button variant="primary" size="lg" onClick={() => unfinished ? onContinue(unfinished.id) : start(daily)}>
              {unfinished ? 'Continue practice' : 'Start practice'} <ArrowRight aria-hidden />
            </Button>
          </div>
          <img src={`${import.meta.env.BASE_URL}art/${art}.webp`} alt="" />
        </section>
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

      {panel === 'papers' && <div className="studio-papers">
        <div className="paper-choices" role="group" aria-label="Paper type">
          {cards.map((p) => <button type="button" key={p.paper} aria-pressed={paperChoice.paper === p.paper} onClick={() => setSelectedPaper(p.paper)}>
            <p.icon aria-hidden /> {PAPER_NAME[p.paper]}
          </button>)}
        </div>
        <Card key={paperChoice.paper}>
          <div className="flex items-start gap-3">
            <span className={cn('grid size-12 shrink-0 place-items-center rounded-2xl', subject === 'english' ? 'bg-english-soft text-english' : 'bg-maths-soft text-maths')}>
              <PaperIcon className="size-6" aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <CardTitle>{paperChoice.title}</CardTitle>
              <CardDescription className="mt-1">{paperChoice.about}</CardDescription>
            </div>
          </div>
          {active && <Progress attempt={active} onContinue={() => onContinue(active.id)} />}
          {mock && <Progress attempt={mock} onContinue={() => onContinue(mock.id)} />}
          {empty ? (
            <p className="banner small">Questions for this paper are on their way.</p>
          ) : (
            <div className="grid gap-2">
              {paperChoice.options.map((o) => {
                const OptionIcon = o.icon;
                const isMock = o.request.mock === true;
                return (
                  <button
                    key={o.title}
                    type="button"
                    onClick={() => start({ ...o.request, ...(subject === 'english' && { level }) })}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition-transform active:scale-[0.99]',
                      isMock ? 'border-warn/40 bg-warn-soft/60' : 'border-line bg-page/70',
                    )}
                  >
                    <span className={cn('grid size-10 shrink-0 place-items-center rounded-xl bg-card shadow-sm', isMock ? 'text-warn-ink' : subject === 'english' ? 'text-english' : 'text-brand')}>
                      <OptionIcon className="size-5" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-lg leading-tight font-extrabold text-ink">{o.title}</strong>
                      <span className="block text-sm text-muted">{o.about}</span>
                    </span>
                    <ChevronRight className="size-5 shrink-0 text-muted" aria-hidden />
                  </button>
                );
              })}
            </div>
          )}
          {content && !empty && <p className="m-0 text-sm text-muted">{content.note}</p>}
        </Card>
      </div>}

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
                const pct = Math.round((row.tally.correct / row.tally.total) * 100);
                return (
                  <button
                    key={row.typeId}
                    type="button"
                    className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-4 font-bold text-ink shadow-[0_2px_0_var(--color-line)] active:translate-y-0.5"
                    onClick={() => practise(request)}
                  >
                    {row.label}
                    <Badge tone={pct >= 70 ? 'warn' : 'bad'}>{pct}%</Badge>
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
                        {s.score} / {s.total}
                      </td>
                      <td className="num">
                        <ScorePill score={s.score} total={s.total} />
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

      {confirm && (
        <div className="backdrop" role="dialog" aria-modal="true" aria-labelledby="new-title">
          <div className="modal">
            <h2 id="new-title">
              {confirm.mode === 'practice' ? 'Start a new practice?' : `Start a new ${PAPER_NAME[confirm.paper].toLowerCase()} paper?`}
            </h2>
            <p>
              {confirm.mode === 'practice'
                ? 'The practice in progress will be put aside.'
                : `The ${PAPER_NAME[confirm.paper].toLowerCase()} paper in progress will be put aside. Its marked days stay in the report.`}
            </p>
            <div className="row">
              <button type="button" className="btn grow" onClick={() => setConfirm(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary grow"
                onClick={() => {
                  onStart(confirm);
                  setConfirm(null);
                }}
              >
                {confirm.mode === 'practice' ? 'Start practice' : 'Start new paper'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
