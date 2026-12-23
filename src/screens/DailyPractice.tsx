import { Toolbox } from '../learning/MathsCoach';
import { Search, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PAPER_NAME } from '../gen/catalog';
import { MissionCard } from '../learning/MissionCard';
import { SUBJECT_OF, type Subject } from '../gen/types';
import { dailyPlan, localDay, skillLabel } from '../stats/daily';
import type { QuestionRecord } from '../stats/stats';
import type { Attempt, StartRequest } from '../store/model';

interface Props {
  onPanel: (panel: 'topics' | 'papers') => void;
  stats: import('react').ReactNode;
  profileId: string;
  subject: Subject;
  attempts: Attempt[];
  records: QuestionRecord[];
  onStart: (request: StartRequest) => void;
  onContinue: (id: string) => void;
  onOpen: (id: string, at: number) => void;
}

export function DailyPractice({
  profileId,
  subject,
  attempts,
  records,
  onStart,
  onContinue,
  onOpen,
  onPanel,
  stats,
}: Props) {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    const timer = window.setTimeout(refresh, midnight.getTime() - now);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [now]);

  const detective = attempts.find(
    (a) =>
      a.detective &&
      a.profileId === profileId &&
      a.abandonedAt === undefined &&
      (a.completedAt === null || localDay(a.completedAt) === localDay(now)),
  );
  const existing = attempts.find(
    (a) =>
      a.smart &&
      SUBJECT_OF[a.paper] === subject &&
      a.abandonedAt === undefined &&
      (a.completedAt === null || localDay(a.completedAt) === localDay(now)),
  );
  const plan = useMemo(() => dailyPlan(records, subject, now), [records, subject, now]);
  const paper = existing?.paper ?? plan.paper;
  const focus = existing?.questions[0]?.typeId ?? plan.types?.[0];
  const action = !existing ? 'Start' : existing.completedAt === null ? 'Continue' : 'Review';
  function open() {
    if (!existing) onStart(plan);
    else if (existing.completedAt === null) onContinue(existing.id);
    else onOpen(existing.id, existing.completedAt);
  }

  return (
    <>
      <div className="blue-picks">
        <button aria-label="Practise a topic" onClick={() => onPanel('topics')}>
          <img src={import.meta.env.BASE_URL + 'art/books.webp'} alt="" />
          <strong>Learn a topic</strong>Lessons and examples
        </button>
        <button onClick={open} title={focus && skillLabel(focus)}>
          <img src={import.meta.env.BASE_URL + 'art/bolt.webp'} alt="" />
          <strong>Daily 10</strong>
          {action} · {PAPER_NAME[paper]}
        </button>
        <button aria-label="Try a paper" onClick={() => onPanel('papers')}>
          <img src={import.meta.env.BASE_URL + 'art/paper.webp'} alt="" />
          <strong>Try a paper</strong>Daily, full or timed
        </button>
      </div>
      {stats}
      {subject === 'english' && (
        <MissionCard key={profileId} attempts={attempts} profileId={profileId} now={now} onStart={onStart} />
      )}
      {subject === 'maths' && (
        <>
          <button
            className="daily-set"
            onClick={() => {
              if (!detective) onStart({ paper: 'reasoning', mode: 'practice', detective: true });
              else if (detective.completedAt === null) onContinue(detective.id);
              else onOpen(detective.id, detective.completedAt);
            }}
          >
            <Search aria-hidden />
            <span>
              <strong>Detective Mode</strong>
              <span>10 cases · Think before you calculate</span>
            </span>
            <strong>{!detective ? 'Start' : detective.completedAt === null ? 'Continue' : 'Review'}</strong>
            <ChevronRight aria-hidden />
          </button>
          <Toolbox />
        </>
      )}
    </>
  );
}
