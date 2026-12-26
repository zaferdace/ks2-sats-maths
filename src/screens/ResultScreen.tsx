import {PathSummary} from '../learning/PathPanel';
import {Reflection} from '../learning/PathFeedback';
import {skillId} from '../learning/evidence';
import {skillName} from '../learning/mastery';
import { MathsCoach } from '../learning/MathsCoach';
import { DetectiveReview } from '../learning/DetectiveView';
import { TrickCard } from '../learning/TrickCards';
import { questionTrick } from '../learning/tricks';
import { BAR, percent, scoreLevel } from '../report/levels';
import {
  ArrowRight,
  ChartColumn,
  ClipboardCheck,
  Flag,
  House,
  PenLine,
  RotateCcw,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { allowsMethod, awaitingMark, formatCorrect, formatInput, formNote, isBlank, maxMarks } from '../answer/answer';
import { Button } from '../components/ui/button';

import { Progress } from '../components/ui/progress';
import { readingText } from '../english/bank';
import { LEVEL_NAME, PAPER_NAME, typeInfo } from '../gen/catalog';
import { isItem, TOPICS } from '../gen/types';
import { METHOD_TIPS } from '../gen/tips';
import { openSession, scoreOf, sessionAt, type Attempt, type StartRequest } from '../store/model';
import { AnswerBoxes } from '../ui/AnswerBoxes';
import { sessionTitle, textsOf } from '../ui/labels';
import { MathText } from '../ui/MathText';
import { Passage } from '../ui/Passage';
import { ReasoningAnswer, ReasoningBody } from '../ui/ReasoningView';
import { cn } from '../lib/utils';
import { resultAward } from '../report/eraser/awards';
import { EraserScene } from '../report/eraser/EraserScene';

import { RichText } from '../ui/RichText';
import { Coach } from '../learning/Coach';
import { coachTip } from '../learning/tips';
import { formatDateTime, formatDuration, formatSeconds } from '../ui/time';
import { gpsPractice, mathsPractice } from './practiceRequests';

interface Props {
  history?:Attempt[];
  attempt: Attempt;
  at: number;
  justFinished: boolean;
  fromParent?: boolean;
  reviewIndex?: number;
  initialView?: 'all' | 'mistakes';
  onHome: () => void;
  onReport: () => void;
  onContinue?: () => void;
  /** Gives a written explanation its marks (or changes them). */
  onSelfMark?: (index: number, marks: number) => void;
  /** A grown-up accepts, or stops accepting, a typed reading answer marked wrong. */
  onMethodMark?: (index: number, award: boolean) => void;
  onReflect?:(i:number,value:string)=>void;
  onTogether?:()=>void;
  onAccept?: (index: number, accepted: boolean) => void;
  /** Starts a topic practice (the question types that went wrong). */
  onPractise?: (request: StartRequest) => void;
}

/** At most this many question types in a "practise what went wrong" set. */
const PRACTISE_TYPES = 6;

export function ResultScreen({ history, attempt, at, justFinished, fromParent, reviewIndex, initialView, onHome, onReport, onContinue, onSelfMark, onMethodMark, onAccept, onPractise, onTogether,onReflect }: Props) {
  const first = attempt.markedAt.indexOf(at);
  const [view,setView]=useState<'all'|'mistakes'|'revisit'>(initialView ?? (reviewIndex!==undefined?'all':'revisit'));
  if (first === -1) {
    return (
      <div className="page">
        <p>This session could not be found.</p>
        <button type="button" className="btn" onClick={onHome}>
          Home
        </button>
      </div>
    );
  }
  if (attempt.detective) return <DetectiveReview reviewIndex={reviewIndex} a={attempt} home={onHome} back={onReport}/>;
  const session = sessionAt(attempt, first);
  const { score, total, pending, pendingMarks } = scoreOf(attempt, session.from, session.to);
  const pct = percent(score, total);
  const indexes = Array.from({ length: session.to - session.from }, (_, k) => session.from + k);
  const timeMs = indexes.reduce((s, i) => s + attempt.timeMs[i], 0);
  const soFar = scoreOf(attempt);
  // Paper 1's two-mark questions (long multiplication and division) get their own note below.
  const hasTwoMarkers = attempt.paper === 'reasoning' && indexes.some((i) => allowsMethod(attempt.questions[i]));
  const hasMethod = indexes.some((i) => {
    const q = attempt.questions[i];
    return !isItem(q) && q.showMethod;
  });
  // A paper put aside for a newer one is only reviewed here, not carried on.
  const next = attempt.abandonedAt === undefined ? openSession(attempt) : null;
  const selfMarked = indexes.some((i) => {
    const q = attempt.questions[i];
    return isItem(q) && q.input.kind === 'self';
  });
  const paperName = PAPER_NAME[attempt.paper];
  const limit = attempt.timeLimitMs;
  // Question types that went wrong, to practise straight away (maths and grammar questions come in types).
  const missed=indexes.filter(i=>attempt.marks[i]!==maxMarks(attempt.questions[i]) && !awaitingMark(attempt.questions[i],attempt.answers[i]));
  const helped=(i:number)=>(attempt.hintLevels?.[i]??0)>0;
  const unknown=(i:number)=>!attempt.mock && !limit && attempt.paper!=='arithmetic' && attempt.hintLevels?.[i]==null;
  const rightIds=indexes.filter(i=>attempt.marks[i]===maxMarks(attempt.questions[i])&&!awaitingMark(attempt.questions[i],attempt.answers[i]));
  const blanks=missed.filter(i=>isBlank(attempt.answers[i])).length;
  const revisit=indexes.filter(i=>helped(i)||attempt.late?.[i]||attempt.marks[i]!==maxMarks(attempt.questions[i]) || awaitingMark(attempt.questions[i],attempt.answers[i]));
  const onlyMissed=view==='mistakes' && missed.length>0;
  const showAll=view==='all' || revisit.length===0;
  const hints=indexes.filter(helped).length;
  const wrongTypes = [
    ...new Set(
      indexes
        .filter((i) => attempt.marks[i] !== maxMarks(attempt.questions[i]) && !awaitingMark(attempt.questions[i], attempt.answers[i]))
        .map((i) => attempt.questions[i].typeId),
    ),
  ].slice(0, PRACTISE_TYPES);
  const practiceRequest: StartRequest | null =
    wrongTypes.length === 0
      ? null
      : attempt.paper === 'arithmetic' || attempt.paper === 'reasoning'
        ? { ...mathsPractice(attempt.paper, wrongTypes, 'What went wrong'), level: 'mixed' }
        : attempt.paper === 'gps'
          ? { ...gpsPractice(wrongTypes, 'What went wrong'), level: attempt.level ?? 'mixed' }
          : null;
  const texts = textsOf(attempt);

  const topics = TOPICS.map((t) => {
    const qs = indexes.filter(
      (i) => typeInfo(attempt.questions[i].typeId)?.topic === t.id && !awaitingMark(attempt.questions[i], attempt.answers[i]),
    );
    return {
      label: t.label,
      total: qs.length,
      correct: qs.filter((i) => attempt.marks[i] === maxMarks(attempt.questions[i])).length,
    };
  }).filter((t) => t.total > 0);

  const award = pending === 0 && total > 0 ? resultAward(pct) : undefined;
  const note = (tone: 'info' | 'good' | 'warn', icon: LucideIcon, children: ReactNode) => {
    const Icon = icon;
    return (
      <div
        className={cn(
          'flex items-start gap-3 rounded-2xl border p-4 text-[15px] leading-snug font-semibold',
          tone === 'good' ? 'border-good/30 bg-good-soft text-good-ink' : tone === 'warn' ? 'border-warn/40 bg-warn-soft text-warn-ink' : 'border-brand/20 bg-brand-soft text-ink',
        )}
      >
        <Icon className="mt-0.5 size-5 shrink-0" aria-hidden />
        <div>{children}</div>
      </div>
    );
  };

  return (
    <div className="page gap-5 blue-results">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="m-0 min-w-0 flex-1 text-3xl font-black text-ink">
          {paperName} · {sessionTitle(attempt, session.day)}
        </h1>
        <Button onClick={fromParent?onReport:onHome}>
          <House aria-hidden />
          {onContinue&&!fromParent ? 'Home' : 'Back to report'}
        </Button>
      </header>

      <div className="blue-summary result-hero">
        <div className="blue-ring" style={{background:'conic-gradient(white '+(pending?0:pct)+'%, #ffffff55 0)'}}>
          <div className="hero">{total ? `${score} / ${total}` : 'To mark'}</div>
        </div>
        <div className="result-info">
          {(attempt.cutoff||limit&&timeMs>limit)&&<b>Practice score including extra time</b>}
          <h2>{award?.title ?? 'Score so far'}</h2>
          {award && <p>{award.tip}</p>}
          <div className="blue-metrics">
            {total>0&&!pending&&<b>{pct}% {total===indexes.length?'correct':'of marks'}</b>}
            <b><Timer size={18}/>{formatDuration(timeMs)}</b>
            {attempt.hintLevels && <b>{hints} {hints===1?'question':'questions'} with hints</b>}
          </div>
          {attempt.mode === 'daily' && <b>{attempt.completedAt ? 'Paper total' : 'Paper so far'} · {soFar.score} / {soFar.total}</b>}
          <p className="small muted">Paper {attempt.paperCode} · {formatDateTime(at)} · {formatSeconds(timeMs / indexes.length)} per question
          {attempt.level !== undefined && ` · ${LEVEL_NAME[attempt.level]}`}</p>
        </div>
        {award && <EraserScene award={award} play={justFinished} />}
      </div>

      <div className="v-break">
        <b>✅ {rightIds.filter(i=>!helped(i)&&!unknown(i)).length} correct without hints</b>
        <b>💡 {rightIds.filter(helped).length} correct with hints</b>
        <b>🔴 {missed.length-blanks} missed {blanks>0 && ' · '+blanks+' blank'}</b>
        {indexes.some(unknown)&&<b>Hint data missing · {indexes.filter(unknown).length}</b>}
        {!!pending&&<b>{pending} to mark</b>}
      </div>
      <div className="flex flex-wrap gap-3 items-center">
        {onTogether && <button className="v-pill" aria-pressed={!!attempt.together} onClick={onTogether}>{attempt.together?'✓ ':''}We worked together · whole paper</button>}
        {!onTogether&&attempt.together&&<b>Worked together</b>}
        {attempt.paused && <b>Paused / resumed</b>}
        {attempt.together&&<b>Shared help · excluded from SATs estimates</b>}
        {attempt.cutoff && <b>At time limit · {attempt.cutoff.pending?'Marking incomplete':attempt.cutoff.score+' / '+attempt.cutoff.total} · {attempt.late?.filter(Boolean).length??0} edited later</b>}
      </div>
      {attempt.path?.mode==='adaptive'&&history&&<PathSummary a={attempt} attempts={history} start={onPractise}/>}
      {attempt.path?.mode==='checkup'&&<section className="v-card">
       <h2>Your skill check</h2><p>A snapshot of these questions. Try more examples before deciding a skill is secure.</p>
       {indexes.map(i=><div className="v-row" key={i}><span>{skillName(skillId(attempt.questions[i]))}</span>
       {rightIds.includes(i)?'✓ Correct':onPractise?<button onClick={()=>onPractise({mode:'practice',paper:attempt.paper,path:{mode:'adaptive',skill:skillId(attempt.questions[i])}})}>Practise →</button>:'Revisit'}</div>)}
      </section>}
      {limit !== undefined &&
        note(
          timeMs <= limit && !attempt.cutoff ? 'good' : 'warn',
          Timer,
          <>
            Mock test:{' '}
            {timeMs <= limit && !attempt.cutoff
              ? `finished with ${formatDuration(limit - timeMs)} to spare out of ${formatDuration(limit)}.`
              : `${formatDuration(timeMs - limit)} over the ${formatDuration(limit)} allowed. In the real test, answers written after the time is up do not count.`}
          </>,
        )}
      {hasTwoMarkers &&
        note(
          'info',
          PenLine,
          'Show your working on paper. For two-mark calculations, a grown-up can review the method on the original device. This is a practice estimate.',
        )}
      {hasMethod &&
        note(
          'info',
          PenLine,
          'Long multiplication and long division are worth 2 marks in the real test. Write out the formal method in the answer space: if the answer is wrong, a correct method with one slip still earns 1 mark.',
        )}
      {!onSelfMark && pending > 0 && <p>Mark written answers on the device used for this paper.</p>}
      {onSelfMark && pending > 0 &&
        note(
          'warn',
          ClipboardCheck,
          <>
            {pending === 1 ? 'One written answer' : `${pending} written answers`} (up to {pendingMarks} {pendingMarks === 1 ? 'mark' : 'marks'})
            still {pending === 1 ? 'needs' : 'need'} marking. Read each one with a grown-up, compare it with the model answer below and
            choose the marks. Until then {pending === 1 ? 'it is' : 'they are'} left out of the score.
          </>,
        )}
      {onSelfMark && selfMarked && pending === 0 && note('info', ClipboardCheck, 'Written answers were marked against a model answer. A grown-up can change a mark below.')}

      <div className="flex flex-wrap gap-3">
        {next && onContinue && (
          <Button variant="primary" size="lg" onClick={onContinue}>
            Start Day {next.day}
            <ArrowRight aria-hidden />
          </Button>
        )}
        {!!missed.length && onPractise && <Button variant="primary" size="lg" onClick={()=>onPractise({paper:attempt.paper,mode:'practice',level:attempt.level,retry:missed.map(i=>attempt.questions[i])})}>Retry missed questions ({missed.length})</Button>}
        {practiceRequest && onPractise && (
          <Button size="lg" onClick={() => onPractise(practiceRequest)}>
            <RotateCcw aria-hidden />
            Practise similar questions
          </Button>
        )}
        <Button size="lg" onClick={onReport}>
          <ChartColumn aria-hidden />
          {fromParent ? 'Parent report' : 'See the report'}
        </Button>
      </div>

      <details className="topic-breakdown"><summary>By topic</summary>
        <ul className="m-0 grid list-none gap-3 p-0">
          {topics.map((t) => {
            const share = t.total ? t.correct / t.total : 0;
            return (
              <li key={t.label} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5">
                <span className="font-bold text-ink">{t.label}</span>
                <span className="text-sm font-bold text-ink-2 tabular-nums">
                  {t.correct} / {t.total}
                </span>
                <Progress
                  className="col-span-2 h-2.5"
                  value={share * 100}
                  indicatorClassName={BAR[scoreLevel(percent(t.correct, t.total))]}
                  aria-label={`${t.label}: ${t.correct} of ${t.total}`}
                />
              </li>
            );
          })}
        </ul>
      </details>

      <section className="blue-review">
        {fromParent && initialView && <button className="p15-link" onClick={onReport}>← Back to results</button>}
        <div className="review-tabs">
        <h2>Review your answers</h2>
        {fromParent&&missed.length>0&&<button aria-pressed={onlyMissed} onClick={()=>setView('mistakes')}>Mistakes ({missed.length})</button>}
        {revisit.length>0&&<button aria-pressed={!showAll&&!onlyMissed} onClick={()=>setView('revisit')}>To revisit ({revisit.length})</button>}
        <button aria-pressed={showAll} onClick={()=>setView('all')}>All ({indexes.length})</button>
        </div>
        {texts.map((id) => (
          <details key={id} className="review-text">
            <summary>Read “{readingText(id)?.title ?? 'the text'}” again</summary>
            <Passage textId={id} />
          </details>
        ))}
        <ol className="review">
          {indexes.map((i) => {
            const q = attempt.questions[i];
            const max = maxMarks(q);
            const got = attempt.marks[i] ?? 0;
            const right = got === max;
            const given = attempt.answers[i];
            const tip = !right && attempt.paper === 'gps' && isItem(q) ? coachTip(q, given) : '';
            const selfQ = isItem(q) && q.input.kind === 'self';
            const waiting = awaitingMark(q, given);
            const note = right ? null : formNote(q, given);
            const acceptable = isItem(q) && q.input.kind === 'text' && attempt.paper === 'reading' && !isBlank(given);
            return (
              <li key={i} hidden={onlyMissed?!missed.includes(i):!showAll&&!revisit.includes(i)} id={`review-${i}`} className={`review-item ${waiting ? 'is-waiting' : right ? 'is-right' : 'is-wrong'}`}>
                <span className="q-number small-num">
                  {i + 1}
                  {attempt.flagged[i] && (
                    <span className="flag-mark" role="img" aria-label="flagged">
                      <Flag aria-hidden fill="currentColor" />
                    </span>
                  )}
                </span>
                <details className="answer-drop" open={reviewIndex===i||waiting}>
                <summary>{typeInfo(q.typeId)?.label??paperName}
                <small>{waiting?'To mark':right?'Correct':isBlank(given)?'No answer':got+' / '+max}</small>
                {helped(i)&&<small>💡 Hint {attempt.hintLevels?.[i]}</small>}
                {attempt.late?.[i]&&<small>After time</small>}
                {isItem(q)&&q.input.kind==='words'&&<span className="answer-preview">{q.input.tokens.join(' ').replace(/ ([.,!?])/g,'$1')}</span>}
                </summary>
                <div className="review-main">
                  {isItem(q) ? (
                    <div className="review-reasoning">
                      <ReasoningBody q={q} review />
                      <ReasoningAnswer q={q} answer={given} mark={right ? 'right' : 'wrong'} />
                    </div>
                  ) : (
                    <div className="review-math">
                      <MathText parts={q.parts} box={<AnswerBoxes kind={q.kind} value={given} mark={right ? 'right' : 'wrong'} />} />
                    </div>
                  )}
                  <div className="review-meta">
                    {attempt.hintLevels?.[i] != null && <span>{['No hints', '1 hint used', '2 hints used', '3 hints used'][attempt.hintLevels[i]]}</span>}
                    <span className={`status ${waiting ? 'wait' : right ? 'good' : got > 0 ? 'part' : 'bad'}`}>
                      <span className="dot" aria-hidden="true">
                        {waiting ? '?' : right ? '✓' : got > 0 ? '½' : '✕'}
                      </span>
                      {selfQ
                        ? waiting
                          ? 'To mark'
                          : isBlank(given)
                            ? 'No answer'
                            : `${got} of ${max} ${max === 1 ? 'mark' : 'marks'}`
                        : right
                          ? given?.accepted
                            ? 'Accepted on device'
                            : 'Correct'
                          : isBlank(given)
                            ? 'No answer'
                            : 'Not quite'}
                      {!selfQ && max > 1 && ` · ${got}/${max} marks`}
                    </span>
                    {onSelfMark && selfQ && !isBlank(given) && (
                      <span className="self-mark" role="group" aria-label={`Marks for question ${i + 1}`}>
                        {Array.from({ length: max + 1 }, (_, m) => (
                          <button
                            key={m}
                            type="button"
                            className={`btn ${given?.self === m ? 'btn-primary' : ''}`}
                            aria-pressed={given?.self === m}
                            onClick={() => onSelfMark(i, m)}
                          >
                            {m} {m === 1 ? 'mark' : 'marks'}
                          </button>
                        ))}
                      </span>
                    )}
                    {!right && !selfQ && (
                      <span>
                        Answer: <strong>{formatCorrect(q)}</strong>
                        {!isBlank(given) && <span className="muted"> (you wrote {formatInput(given, q)})</span>}
                      </span>
                    )}
                    {!waiting&&!right&&(onReflect?<Reflection value={attempt.reflections?.[i]} save={v=>onReflect(i,v)}/>:attempt.reflections?.[i]&&<span>Reflection · {attempt.reflections[i]}</span>)}
                    {note && <span className="form-note">{note}</span>}
                    {!right && !isItem(q) && METHOD_TIPS[q.typeId] && (
                      <span className="method-tip">
                        <strong>How to do it:</strong> {METHOD_TIPS[q.typeId]}
                      </span>
                    )}
                    {given?.methodMark && <span>1 method mark · reviewed on device</span>}
                    {onMethodMark && !right && allowsMethod(q) && !isBlank(given) && (got === 0 || given?.methodMark) && (
                      <details>
                        <summary>Grown-up review · written method</summary>
                        <p>Check the original working on paper. Only award a mark for a complete, correct method with a calculation slip. Use the mark scheme if available. A guess or an incomplete method earns no credit.</p>
                        <button type="button" className="btn btn-ghost small" onClick={() => onMethodMark(i, !given?.methodMark)}>
                          {given?.methodMark ? 'Undo method mark' : 'I checked the working · award 1 mark'}
                        </button>
                      </details>
                    )}
                    {onAccept && acceptable && (!right || given?.accepted) && (
                      <button type="button" className="btn btn-ghost small" onClick={() => onAccept(i, !given?.accepted)}>
                        {given?.accepted ? 'Undo: mark it wrong again' : 'The meaning is right (a spelling slip), accept it'}
                      </button>
                    )}
                    {!right && attempt.paper === 'gps' && isItem(q) && <TrickCard trick={questionTrick(q)} />}
                    {!right && !waiting && attempt.paper==='reasoning' && isItem(q) && <MathsCoach types={[q.typeId]} q={q}/>}
                    {tip && <span className="coach-tip">{tip}</span>}
                    {!right && isItem(q) && q.explain && (
                      <div className={q.format === 'reasoning' ? 'explain explain-steps' : 'explain'}>
                        {q.format === 'reasoning' && <strong className="explain-title">How to work it out</strong>}
                        <RichText text={q.explain} />
                      </div>
                    )}
                    {!right && attempt.paper === 'gps' && isItem(q) && onPractise && !fromParent && (
                      <Coach attempt={attempt} index={i} q={q} />
                    )}
                    <span className="muted small">
                      {typeInfo(q.typeId)?.label}
                      {isItem(q) && q.source && ` · ${q.source}`} · {formatSeconds(attempt.timeMs[i])}
                    </span>
                  </div>
                </div>
                </details>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
