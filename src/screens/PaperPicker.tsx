import { useState } from 'react';
import {
  ArrowRight, BookOpen, BookOpenText, Calculator, CalendarDays, Check, ChevronRight, FileText,
  Library, Lightbulb, ListChecks, PenLine, SpellCheck, Timer, Zap, type LucideIcon,
} from 'lucide-react';
import { isBlank } from '../answer/answer';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { DAYS } from '../gen/blueprint';
import { LEVEL_NAME, PAPER_NAME } from '../gen/catalog';
import type { LevelChoice, PaperKind, Subject } from '../gen/types';
import { cn } from '../lib/utils';
import { activeAttempt, openSession, perDay, scoreOf, type Attempt, type StartRequest, type StoreData } from '../store/model';
import { sessionTitle } from '../ui/labels';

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
      { title: 'Spelling mock', icon: ListChecks, about: '20 mixed words · dictated, no hints', request: { paper: 'spelling', mode: 'full', size: 20, mock: true } },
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

/** An unfinished paper, mock or practice: where it has got to, and a button to carry on. */
export function Progress({ attempt, onContinue }: { attempt: Attempt; onContinue: () => void }) {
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

interface PickerProps {
  data: StoreData;
  profileId: string;
  subject: Subject;
  level: LevelChoice;
  bank: Partial<Record<PaperKind, { have: number; note: string }>>;
  start: (request: StartRequest) => void;
  onContinue: (id: string) => void;
}

export function PaperPicker({ data, profileId, subject, level, bank, start, onContinue }: PickerProps) {
  const [selectedPaper, setSelectedPaper] = useState<PaperKind | null>(null);
  const cards = subject === 'maths' ? MATHS : ENGLISH;
  const paperChoice = cards.find((p) => p.paper === selectedPaper) ?? cards[0];
  const PaperIcon = paperChoice.icon;
  const active = activeAttempt(data, profileId, paperChoice.paper);
  const mock = activeAttempt(data, profileId, paperChoice.paper, true);
  const content = bank[paperChoice.paper];
  const empty = content !== undefined && content.have === 0;
  return (
    <div className="studio-papers">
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
    </div>
  );
}
