import { Toolbox } from '../learning/MathsCoach';
import { Search, CalendarCheck, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PAPER_NAME } from '../gen/catalog';
import { MissionCard } from '../learning/MissionCard';
import { SUBJECT_OF, type Subject } from '../gen/types';
import { dailyPlan, localDay, skillLabel } from '../stats/daily';
import type { QuestionRecord } from '../stats/stats';
import type { Attempt, StartRequest } from '../store/model';

interface Props {
  profileId: string;
  subject: Subject;
  attempts: Attempt[];
  records: QuestionRecord[];
  onStart: (request: StartRequest) => void;
  onContinue: (id: string) => void;
  onOpen: (id: string, at: number) => void;
}

export function DailyPractice({ profileId, subject, attempts, records, onStart, onContinue, onOpen }: Props) {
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

  const detective = attempts.find(a=>a.detective && a.profileId===profileId && a.abandonedAt===undefined &&
    (a.completedAt===null || localDay(a.completedAt)===localDay(now)));
  const existing = attempts.find((a) => a.smart && SUBJECT_OF[a.paper] === subject && a.abandonedAt === undefined &&
    (a.completedAt === null || localDay(a.completedAt) === localDay(now)));
  const plan = useMemo(() => dailyPlan(records, subject, now), [records, subject, now]);
  const paper = existing?.paper ?? plan.paper;
  const focus = existing?.questions[0]?.typeId ?? plan.types?.[0];
  const action = !existing ? 'Start' : existing.completedAt === null ? 'Continue' : 'Review';
  function open() {
    if (!existing) onStart(plan);
    else if (existing.completedAt === null) onContinue(existing.id);
    else onOpen(existing.id, existing.completedAt);
  }

  return (<>
    {subject === 'english' && <MissionCard key={profileId} attempts={attempts} profileId={profileId} now={now} onStart={onStart} />}
    <button type="button" className="daily-set" onClick={open}>
      <CalendarCheck aria-hidden />
      <span>
        <strong>Daily 10 · {PAPER_NAME[paper]}</strong>
        <span>{existing?.completedAt ? 'Finished today' : focus && skillLabel(focus)} · Mixed level</span>
      </span>
      <strong>{action}</strong>
      <ChevronRight aria-hidden />
    </button>
    {subject === 'maths' && <>
      <button className="daily-set" onClick={()=>{
        if(!detective) onStart({paper:'reasoning',mode:'practice',detective:true});
        else if(detective.completedAt===null) onContinue(detective.id);
        else onOpen(detective.id,detective.completedAt);
      }}><Search aria-hidden/><span><strong>Detective Mode</strong><span>10 cases · Think before you calculate</span></span>
      <strong>{!detective?'Start':detective.completedAt===null?'Continue':'Review'}</strong><ChevronRight aria-hidden/></button>
      <Toolbox/>
    </>}
  </>);
}
