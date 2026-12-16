import { MyTricks } from './TrickCards';
import { ArrowRight, BookOpen, CheckCircle2, Compass } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '../components/ui/button';
import { createRng } from '../gen/rng';
import { localDay } from '../stats/daily';
import type { Attempt, StartRequest } from '../store/model';
import { RichInline } from '../ui/RichText';
import { lessonFor, lessons, type Contrast } from './lessons';
import { currentMission, mastery, recommendedSkill, skillName } from './mastery';
import { MISSION_SIZE } from './mission';

function MiniLesson({ lesson, today }: { lesson: Contrast; today: number }) {
  const [step, setStep] = useState(-1);
  const [choice, setChoice] = useState<number>();
  const items = lesson.examples;
  const order = createRng(lesson.title + today).shuffle(items.map((_, i) => i));
  const index = order[step];
  const done = step === items.length;
  return <div className="mini-lesson">
    <strong>{lesson.prompt}</strong>
    {step < 0 ? <>
      <div className="contrast-grid">
        {items.map(([name, sentence, hint]) => <div key={name}>
          <small>{name}</small><p><RichInline text={sentence} /></p>{hint}
        </div>)}
      </div>
      <Button onClick={() => setStep(0)}>Quiz me <ArrowRight aria-hidden /></Button>
    </> : done ? <p role="status">Warm-up complete. Ready for the mix?</p> : <>
      <p>What is highlighted? · {step + 1} of {items.length}</p>
      <p className="contrast-example"><RichInline text={items[index][1]} /></p>
      <div className="mission-actions">{items.map(([label], i) =>
        <Button key={label} aria-pressed={choice === i} disabled={choice !== undefined}
          variant={choice === i ? 'primary' : 'secondary'} onClick={() => setChoice(i)}>{label}</Button>)}</div>
      {choice !== undefined && <div role="status">
        <p><strong>{choice === index ? 'Exactly!' : items[index][0]}</strong> {items[index][2]}</p>
        <Button onClick={() => { setChoice(undefined); setStep(step + 1); }}>{step + 1 === items.length ? 'Finish warm-up' : 'Next example'}</Button>
      </div>}
    </>}
    {step >= 0 && <Button variant="ghost" onClick={() => { setStep(-1); setChoice(undefined); }}>See examples</Button>}
  </div>;
}

export function MissionCard({ attempts, profileId, now, onStart }: {
  attempts: Attempt[]; profileId: string; now: number; onStart: (request: StartRequest) => void;
}) {
  const today = localDay(now);
  const rows = useMemo(() => mastery(attempts, profileId, today), [attempts, profileId, today]);
  const mission = currentMission(attempts, today);
  const due = rows.filter(r => r.ready).length;
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<Contrast>();
  const suggested = recommendedSkill(rows) ?? rows[0];
  const lesson = selected ?? lessonFor(suggested?.id ?? '');
  const focus = suggested && lesson.skills.includes(suggested.id) ? suggested.id :
    rows.find(r => lesson.skills.includes(r.id))?.id ?? lesson.skills[0];
  const done = !!mission?.completedAt;
  const checked = mission?.answers.filter(a => a?.checked).length ?? 0;
  return <section className="mission-card" aria-label="Daily mission">
    <div className="mission-actions">
      {done ? <CheckCircle2 aria-hidden /> : <Compass aria-hidden />}
      <div className="grow">
        <small>Daily mission · Grammar</small>
        <h2>Smart Mixed Practice</h2>
        <p>{done ? 'Finished today. Come back tomorrow for a fresh mix.' :
          mission ? checked + ' of ' + MISSION_SIZE + ' checked · Saved on this device' :
          '15 questions · ' + (due ? 'Includes spaced review' : 'A fresh mix with help as you go')}</p>
      </div>
      <Button variant="primary" onClick={() => onStart({ paper: 'gps', mode: 'practice', mission: true })}>
        {done ? 'Review mission' : mission ? 'Continue mission' : 'Start mission'} <ArrowRight aria-hidden />
      </Button>
    </div>
    <MyTricks rows={rows} onStart={onStart} />
    <button className="lesson-toggle" type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
      <BookOpen aria-hidden /> Learn the difference <span>{open ? 'Hide' : lesson.title}</span>
    </button>
    {open && <>
      <select aria-label="Compare grammar topics" value={lessons.indexOf(lesson)}
        onChange={e => setSelected(lessons[Number(e.target.value)])}>
        {lessons.map((l, i) => <option key={l.title} value={i}>{l.title}</option>)}
      </select>
      <MiniLesson lesson={lesson} key={lesson.title} today={today} />
      <Button className="whitespace-normal" onClick={() => onStart({
        paper: 'gps', mode: 'practice', focusSkill: focus, topic: skillName(focus),
      })}>Practise {skillName(focus).toLowerCase()} · 5 questions <ArrowRight aria-hidden /></Button>
    </>}
  </section>;
}
