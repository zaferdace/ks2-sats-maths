import { useLayoutEffect } from 'react';
import { formatCorrect, formatInput, isCorrect, formNote } from '../answer/answer';
import { isItem } from '../gen/types';
import { METHOD_TIPS } from '../gen/tips';
import { promptText } from '../gen/format';
import type { Attempt } from '../store/model';
import { ReasoningBody, ReasoningAnswer } from '../ui/ReasoningView';
import { RichText } from '../ui/RichText';
import { causes, facet, skillId } from './evidence';
import { skillName } from './mastery';
import { coachTip } from './tips';
import { hintsFor } from './hints';

export function Reflection({ value, save }: { value?: string; save: (v: string) => void }) {
  return (
    <label className="path-reflect">
      What got in the way?
      <select value={value ?? ''} onChange={(e) => save(e.target.value)}>
        <option value="">Not sure / skip</option>
        {causes.map((c) => (
          <option key={c}>{c}</option>
        ))}
      </select>
    </label>
  );
}

export function PathFeedback({
  a,
  i,
  next,
  exit,
  reflect,
}: {
  a: Attempt;
  i: number;
  next: () => void;
  exit: () => void;
  reflect: (s: string) => void;
}) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [i]);
  const q = a.questions[i],
    ans = a.answers[i],
    right = isCorrect(q, ans),
    last = i === a.questions.length - 1;
  const again = a.followUp?.includes(i + 1);
  const steps = isItem(q) ? hintsFor(q) : [];
  return (
    <div className="page path-feedback">
      <div className="v-line">
        <b>
          Adaptive practice · {i + 1} / {a.questions.length}
        </b>
        <button className="btn" onClick={exit}>
          Save and exit
        </button>
      </div>
      <section className="v-card">
        <h2>{right ? '✓ Correct' : 'Let’s work it out'}</h2>
        <p>
          {skillName(skillId(q))} · {facet(q)}
        </p>
        {isItem(q) ? (
          <div className="review-reasoning">
            <ReasoningBody q={q} review />
            <ReasoningAnswer q={q} answer={ans} mark={right ? 'right' : 'wrong'} />
          </div>
        ) : (
          <strong>{promptText(q.parts)}</strong>
        )}
        {!right && <p>Your answer · {formatInput(ans, q) || 'Skipped'}</p>}
        <div className="path-solution">
          <b>Answer · {formatCorrect(q)}</b>
          {formNote(q, ans) && <p>{formNote(q, ans)}</p>}
          {isItem(q) ? (
            <>
              {!right && a.paper === 'gps' && <p>{coachTip(q, ans)}</p>}
              {q.explain ? (
                <RichText text={q.explain} />
              ) : (
                <ol>
                  {steps.map((s, k) => (
                    <li key={k}>{s}</li>
                  ))}
                </ol>
              )}
            </>
          ) : (
            <p>{METHOD_TIPS[q.typeId]}</p>
          )}
        </div>
        {!right && <Reflection value={a.reflections?.[i]} save={reflect} />}
      </section>
      <div className="v-line path-next">
        <span>
          {again
            ? 'A fresh example of this skill. Your first answer stays recorded.'
            : last
              ? 'All done!'
              : 'Ready for the next question?'}
        </span>
        <button className="btn btn-primary" onClick={next}>
          {last ? 'See results' : again ? 'Try a similar question' : 'Next question'} →
        </button>
      </div>
    </div>
  );
}
