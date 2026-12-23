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
import type { ReactNode } from 'react';
import { allowsMethod, awaitingMark, formatCorrect, formatInput, formNote, isBlank, maxMarks } from '../answer/answer';
import { Button } from '../components/ui/button';
import { Card, CardTitle } from '../components/ui/card';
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
import { ScoreRing } from '../report/ScoreRing';
import { RichText } from '../ui/RichText';
import { Coach } from '../learning/Coach';
import { coachTip } from '../learning/tips';
import { formatDateTime, formatDuration, formatSeconds } from '../ui/time';
import { gpsPractice, mathsPractice } from './practiceRequests';

interface Props {
  attempt: Attempt;
  at: number;
  justFinished: boolean;
  fromParent?: boolean;
  reviewIndex?: number;
  onHome: () => void;
  onReport: () => void;
  onContinue?: () => void;
  /** Gives a written explanation its marks (or changes them). */
  onSelfMark?: (index: number, marks: number) => void;
  /** A grown-up accepts, or stops accepting, a typed reading answer marked wrong. */
  onMethodMark?: (index: number, award: boolean) => void;
  onAccept?: (index: number, accepted: boolean) => void;
  /** Starts a topic practice (the question types that went wrong). */
  onPractise?: (request: StartRequest) => void;
}

/** At most this many question types in a "practise what went wrong" set. */
const PRACTISE_TYPES = 6;

export function ResultScreen({ attempt, at, justFinished, fromParent, reviewIndex, onHome, onReport, onContinue, onSelfMark, onMethodMark, onAccept, onPractise }: Props) {
  const first = attempt.markedAt.indexOf(at);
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
  const revisit = indexes.find((i) => attempt.marks[i] !== maxMarks(attempt.questions[i]) && !awaitingMark(attempt.questions[i], attempt.answers[i]));
  const reviewQuestion = revisit === undefined ? null : attempt.questions[revisit];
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
    <div className="page gap-5">
      <header className="flex flex-wrap items-center gap-3">
        <h1 className="m-0 min-w-0 flex-1 text-3xl font-black text-ink">
          {paperName} · {sessionTitle(attempt, session.day)}
        </h1>
        <Button onClick={onHome}>
          <House aria-hidden />
          {onContinue ? 'Home' : 'Back to report'}
        </Button>
      </header>

      <div className="result-spread">
      <Card className="result-hero overflow-hidden p-0">
        {award && <EraserScene award={award} play={justFinished} />}
        <div className="flex w-full flex-wrap items-center gap-4 p-5">
          {total > 0 && pending === 0 && <ScoreRing pct={pct} size={96} />}
          <div className="flex min-w-[min(12rem,100%)] flex-1 flex-col gap-1">
            <div className="hero text-4xl font-black text-ink">
              {total ? `${score} / ${total}` : 'To mark'}
            </div>
            <CardTitle>{award?.title ?? 'Score so far'}</CardTitle>
            {award && <p className="m-0 text-base text-ink">{award.tip}</p>}
            <p className="m-0 text-sm text-muted">
              {total !== indexes.length ? 'Marks, not questions · ' : ''}Paper {attempt.paperCode} · {formatDateTime(at)}
              {attempt.level !== undefined && ` · ${LEVEL_NAME[attempt.level]}`}
            </p>
          </div>
        </div>
      </Card>

      {revisit !== undefined && <Card className="result-revisit">
        <CardTitle>One to revisit</CardTitle>
        <p>Question {revisit + 1} · {typeInfo(attempt.questions[revisit].typeId)?.label ?? paperName}</p>
        {reviewQuestion && !isItem(reviewQuestion) && <div className="result-example">
          <MathText parts={reviewQuestion.parts} box={<span>□</span>} />
          <span>Your answer: <strong>{isBlank(attempt.answers[revisit]) ? 'Blank' : formatInput(attempt.answers[revisit], reviewQuestion)}</strong></span>
          <span>Correct answer: <strong>{formatCorrect(reviewQuestion)}</strong></span>
        </div>}
        <a className="btn" href={`#review-${revisit}`}>Review this question <ArrowRight aria-hidden /></a>
      </Card>}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="tile">
          <div className="label">Time</div>
          <div className="value">{formatDuration(timeMs)}</div>
        </div>
        <div className="tile">
          <div className="label">Average per question</div>
          <div className="value">{formatSeconds(timeMs / indexes.length)}</div>
        </div>
        {attempt.mode === 'daily' && (
          <div className="tile">
            <div className="label">{attempt.completedAt ? 'Paper total' : 'Paper so far'}</div>
            <div className="value">
              {soFar.score} / {soFar.total}
            </div>
          </div>
        )}
      </div>

      {limit !== undefined &&
        note(
          timeMs <= limit ? 'good' : 'warn',
          Timer,
          <>
            Mock test:{' '}
            {timeMs <= limit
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
        {practiceRequest && onPractise && (
          <Button size="lg" onClick={() => onPractise(practiceRequest)}>
            <RotateCcw aria-hidden />
            Practise what went wrong
          </Button>
        )}
        <Button size="lg" onClick={onReport}>
          <ChartColumn aria-hidden />
          {fromParent ? 'Parent report' : 'See the report'}
        </Button>
      </div>

      <Card>
        <CardTitle>By topic</CardTitle>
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
      </Card>

      <section className="card">
        <h2>Questions</h2>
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
              <li key={i} id={`review-${i}`} className={`review-item ${waiting ? 'is-waiting' : right ? 'is-right' : 'is-wrong'}`}>
                <span className="q-number small-num">
                  {i + 1}
                  {attempt.flagged[i] && (
                    <span className="flag-mark" role="img" aria-label="flagged">
                      <Flag aria-hidden fill="currentColor" />
                    </span>
                  )}
                </span>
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
                            ? 'Accepted by a grown-up'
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
                    {note && <span className="form-note">{note}</span>}
                    {!right && !isItem(q) && METHOD_TIPS[q.typeId] && (
                      <span className="method-tip">
                        <strong>How to do it:</strong> {METHOD_TIPS[q.typeId]}
                      </span>
                    )}
                    {given?.methodMark && <span>1 method mark · reviewed by a grown-up</span>}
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
                        {given?.accepted ? 'Undo: mark it wrong again' : 'Grown-up: the meaning is right (a spelling slip), accept it'}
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
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
