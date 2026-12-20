import { QuestionHints } from './QuestionHints';
import { emptyAnswer, type AnswerInput } from '../answer/answer';
import { isItem, type ItemQuestion } from '../gen/types';
import { scoreOf, type Attempt } from '../store/model';
import { steps } from './detective';
import { Visual } from './MathsCoach';

const text = (q: ItemQuestion, i: number) => {
  const block = q.body[i];
  return block?.b === 'text' ? block.text : '';
};
export function Detective({
  q,
  index,
  answer,
  save,
  next,
  exit,
  last,
  onHint,
}: {
  q: ItemQuestion;
  index: number;
  answer: AnswerInput | null;
  save: (a: AnswerInput) => void;
  next: () => void;
  exit: () => void;
  last: boolean;
  onHint?: (level: number) => void;
}) {
  if (q.input.kind !== 'choice') return null;
  const picked = answer?.sel?.[0];
  const right = Number(q.answer);
  const step = index % steps.length;
  return (
    <div className="page mc-case">
      <header>
        <button className="btn" onClick={exit}>
          Save and exit
        </button>
        <strong>Detective Mode · Case {1 + Math.floor(index / 5)} / 10</strong>
      </header>
      <progress value={index + Number(picked !== undefined)} max={50} />
      <section className="mc">
        <strong>
          Step {step + 1} of 5 · {steps[step]}
        </strong>
        <QuestionHints disabled={!onHint || picked !== undefined} q={q} onHint={onHint}>
          <h2>{text(q, 0)}</h2>
          <p>{text(q, 1)}</p>
          {q.input.options.map((option, i) => (
            <button
              key={i}
              className="mc-pick"
              disabled={picked !== undefined}
              data-state={picked === undefined ? '' : right === i ? 'right' : picked === i ? 'wrong' : ''}
              onClick={() => save({ ...emptyAnswer(), sel: [i], checked: true })}
            >
              {picked !== undefined && right === i ? '✓ ' : picked === i ? 'Your pick · ' : ''}
              {option}
            </button>
          ))}
        </QuestionHints>
        {picked !== undefined && (
          <>
            <p role="status">
              <b>{picked === right ? 'Good spot!' : 'Look again.'}</b> {q.explain}
            </p>
            <button className="btn btn-primary" onClick={next}>
              {last ? 'See results' : step === 4 ? 'Next case' : 'Next clue'}
            </button>
            {q.typeId === 'r-percent-context' && step === 0 && (
              <Visual kind="percent" money={Number(text(q, 0).match(/£([0-9]+)/)?.[1])} />
            )}
          </>
        )}
      </section>
    </div>
  );
}
export function DetectiveReview({
  a,
  back,
  home,
  reviewIndex,
}: {
  a: Attempt;
  reviewIndex?: number;
  back: () => void;
  home: () => void;
}) {
  return (
    <div className="page mc-case">
      <header>
        <button className="btn" onClick={home}>
          Home
        </button>
        <button className="btn" onClick={back}>
          Back to report
        </button>
      </header>
      <section className="mc">
        <h1>
          Detective Mode · {scoreOf(a).score} / {a.questions.length}
        </h1>
        <p>Planning skills only · separate from your maths score.</p>
        {steps.map((label, i) => (
          <div className="mc-line" key={label}>
            {label}
            <b>
              {a.marks.filter((m, j) => j % 5 === i && m === 1).length} / {a.questions.length / 5}
            </b>
          </div>
        ))}
      </section>
      {a.questions.map(
        (q, i) =>
          i % 5 === 0 &&
          isItem(q) && (
            <details
              key={i}
              className="mc"
              open={reviewIndex !== undefined && Math.floor(reviewIndex / 5) === i / 5}
            >
              <summary>
                Case {1 + i / 5} · {text(q, 0)} · {a.marks.slice(i, i + 5).filter(Boolean).length}/5
              </summary>
              {a.questions.slice(i, i + 5).map(
                (s, j) =>
                  isItem(s) &&
                  s.input.kind === 'choice' && (
                    <p key={j} id={'review-' + (i + j)}>
                      <b>
                        {steps[j]} · {a.marks[i + j] ? '✓' : 'Review'}
                        {a.hintLevels?.[i + j] != null &&
                          ' · ' + ['No hints', '1 hint', '2 hints', '3 hints'][a.hintLevels[i + j]!]}
                      </b>
                      <br />
                      {!a.marks[i + j] && (
                        <>
                          Your pick: {s.input.options[a.answers[i + j]?.sel?.[0] ?? -1] ?? 'Skipped'}
                          <br />
                        </>
                      )}
                      {s.input.options[Number(s.answer)]} · {s.explain}
                    </p>
                  ),
              )}
            </details>
          ),
      )}
    </div>
  );
}
