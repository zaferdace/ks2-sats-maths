import { QuestionHints } from './QuestionHints';
import { hintsAllowed } from '../store/model';
import { TrickCard } from './TrickCards';
import { questionTrick } from './tricks';
import { ArrowLeft, ArrowRight, Lightbulb } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { emptyAnswer, formatCorrect, isBlank, isCorrect, typeLetter, type AnswerInput } from '../answer/answer';
import { Button } from '../components/ui/button';
import type { ItemQuestion } from '../gen/types';
import type { Attempt } from '../store/model';
import { LetterKeyboard } from '../ui/LetterKeyboard';
import { ReasoningAnswer, ReasoningBody } from '../ui/ReasoningView';
import { RichText } from '../ui/RichText';
import { coachTip } from './tips';
import { skillOf } from './mastery';
import { followUps } from './mission';

interface QuestionProps {
  onHint?: (step: number) => void;
  disabled?: boolean;
  q: ItemQuestion;
  answer: AnswerInput | null;
  save: (value: AnswerInput | null) => void;
  check: () => void;
}

function Question({ onHint, disabled, q, answer, save, check }: QuestionProps) {
  const checked = answer?.checked;
  const right = checked && isCorrect(q, answer);
  const feedback = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (checked) feedback.current?.scrollIntoView({ block: 'nearest' });
  }, [checked]);
  return <>
    <QuestionHints disabled={disabled || !!checked} q={q} onHint={onHint}>
      <div className="r-question">
        <ReasoningBody q={q} />
        <ReasoningAnswer q={q} answer={answer} onAnswer={checked ? undefined : save}
          onSelect={checked ? undefined : sel => save(sel.length ? { ...emptyAnswer(), sel } : null)}
          mark={checked ? right ? 'right' : 'wrong' : undefined} />
      </div>
    </QuestionHints>
    {!checked && q.input.kind === 'text' && <LetterKeyboard onKey={k => save({ ...emptyAnswer(), text: typeLetter(answer?.text ?? '', k) })} />}
    {!checked ? <div className="mission-actions">
      <Button variant="primary" disabled={isBlank(answer)} onClick={check}>Check answer</Button>
      {isBlank(answer) && <Button variant="ghost" onClick={check}>Pass for 0 marks</Button>}
    </div> : <div ref={feedback} role="status" className={'coach-note' + (right ? ' success' : '')}>
      <strong>{right ? 'You got it!' : 'Let’s work it out'}</strong>
      {!right && <><TrickCard trick={questionTrick(q)} /><p>{coachTip(q, answer)}</p><p>Answer · <b>{formatCorrect(q)}</b></p></>}
      {q.explain && <RichText text={q.explain} />}
    </div>}
  </>;
}

interface CoachProps {
  q: ItemQuestion;
  attempt: Attempt;
  index: number;
}

export function Coach({ q, attempt, index }: CoachProps) {
  const [step, setStep] = useState(-1);
  const [value, setValue] = useState<AnswerInput | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const items = useMemo(() => step < 0 ? [] : followUps(skillOf(q), q, attempt, index),
    [step, attempt, index, q]);
  useEffect(() => {
    if (step >= 0) panel.current?.scrollIntoView({ block: 'nearest' });
  }, [step]);
  if (step < 0) return <Button variant="secondary" onClick={() => setStep(0)}><Lightbulb aria-hidden />Try a similar question</Button>;
  if (!items[step]) return <p role="status">Practice complete. Your original mark stays the same.</p>;
  return <div className="coach-panel" ref={panel}>
    <strong>Extra practice · {step + 1} of {items.length} · Unscored</strong>
    <Question key={step} q={items[step]} answer={value} save={setValue}
      check={() => setValue({ ...(value ?? emptyAnswer()), checked: true })} />
    {value?.checked && <Button onClick={() => { setStep(step + 1); setValue(null); }}>
      {step + 1 === items.length ? 'Done' : 'One more like this'}</Button>}
  </div>;
}

export function MissionQuestion({ onHint, attempt, index, q, save, check, next, exit }: CoachProps & {
  onHint: (step: number) => void; save: QuestionProps['save']; check: () => void; next: () => void; exit: () => void;
}) {
  const answer = attempt.answers[index];
  const last = index + 1 === attempt.questions.length;
  useEffect(() => { window.scrollTo(0, 0); }, [index]);
  return <div className="page mission-page">
    <header className="mission-actions">
      <Button variant="ghost" onClick={exit}><ArrowLeft aria-hidden />Save and exit</Button>
      <strong>Smart Mixed Practice</strong>
      <span>{index + 1} of {attempt.questions.length}</span>
    </header>
    <div className="mission-track" aria-hidden>{attempt.questions.map((item, i) => <i key={i}
      data-state={attempt.answers[i]?.checked ? isCorrect(item, attempt.answers[i]) ? 'right' : 'review' : index === i ? 'current' : ''} />)}</div>
    <section className="card question-card mission-question">
      <Question disabled={!hintsAllowed(attempt)} onHint={onHint} q={q} answer={answer} save={save} check={check} />
      {answer?.checked && <div className="mission-actions">
        {!isCorrect(q, answer) && <Coach attempt={attempt} index={index} q={q} />}
        <Button variant="primary" onClick={next}>{last ? 'See my result' : 'Next question'}<ArrowRight aria-hidden /></Button>
      </div>}
    </section>
  </div>;
}
