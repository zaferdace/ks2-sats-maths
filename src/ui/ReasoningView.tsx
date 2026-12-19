import { formatBoxValue, type AnswerField, type AnswerInput } from '../answer/answer';
import type { ItemQuestion, NumberBox } from '../gen/types';
import { AnswerBoxes } from './AnswerBoxes';
import { GapAnswer, PassageRef, SelfAnswer, SpeakBlock, TextAnswer, TfAnswer, WordsAnswer, type EnglishAnswerProps } from './EnglishView';
import { Figure } from './Figure';
import { RichInline, RichText } from './RichText';

/** Keypad target: a fraction field, or the index of a number box. */
export type Focus = AnswerField | 'integer' | number;

/** The question's paragraphs and figures. `review` shows it after marking. */
export function ReasoningBody({ q, review }: { q: ItemQuestion; review?: boolean }) {
  return (
    <div className="r-body">
      {q.body.map((block, i) => {
        switch (block.b) {
          case 'text':
            return <RichText key={i} text={block.text} />;
          case 'speak':
            return <SpeakBlock key={i} word={block.word} sentence={block.sentence} compact={review} />;
          case 'passage':
            return <PassageRef key={i} textId={block.textId} paragraph={block.paragraph} />;
          default:
            return (
              <div key={i} className="r-figure">
                <Figure block={block} />
              </div>
            );
        }
      })}
    </div>
  );
}

interface AnswerProps {
  q: ItemQuestion;
  answer: AnswerInput | null;
  focus?: Focus;
  onFocus?: (f: Focus) => void;
  onSelect?: (sel: number[]) => void;
  /** Sets the whole answer (English inputs). */
  onAnswer?: (a: AnswerInput | null) => void;
  mark?: 'right' | 'wrong';
}

function NumberBoxView({
  box,
  value,
  focused,
  onFocus,
  mark,
  placeholder,
  name,
}: {
  box: NumberBox;
  value: string;
  focused: boolean;
  onFocus?: () => void;
  mark?: 'right' | 'wrong';
  placeholder?: string;
  /** What the box holds when its position says it ("Hours", "Minutes", "x"), for screen readers. */
  name?: string;
}) {
  const shown = value ? formatBoxValue(value, { plain: box.plain }) : '';
  const cls = ['abox', 'rbox', focused ? 'focus caret' : '', mark ?? '', shown ? '' : 'empty'].filter(Boolean).join(' ');
  const label = `${box.label ?? name ? `${box.label ?? name}: ` : ''}${shown || 'blank'}`;
  const inner = shown || (placeholder && !focused ? <span className="placeholder">{placeholder}</span> : '');
  return (
    <span className="rbox-wrap">
      {box.label && <span className="rbox-label">{box.label} =</span>}
      {box.prefix && <span className="rbox-affix">{box.prefix}</span>}
      {onFocus ? (
        <button type="button" className={cls} aria-label={label} aria-pressed={focused} onClick={onFocus}>
          {inner}
        </button>
      ) : (
        <span className={cls} aria-label={label}>
          {inner}
        </span>
      )}
      {box.suffix && <span className="rbox-affix">{box.suffix}</span>}
    </span>
  );
}

function NumberAnswer({ q, answer, focus, onFocus, mark }: AnswerProps & { q: ItemQuestion & { input: { kind: 'number' } } }) {
  const { boxes, layout, tokens } = q.input;
  const view = (i: number, placeholder?: string, name?: string) => (
    <NumberBoxView
      key={`b${i}`}
      box={boxes[i]}
      value={answer?.boxes?.[i] ?? ''}
      focused={focus === i}
      onFocus={onFocus ? () => onFocus(i) : undefined}
      mark={mark}
      placeholder={placeholder}
      name={name}
    />
  );
  if (layout === 'time') {
    return (
      <div className="r-answer r-time">
        {view(0, 'hh', 'Hours')}
        <span className="r-sep">:</span>
        {view(1, 'mm', 'Minutes')}
      </div>
    );
  }
  if (layout === 'coord') {
    return (
      <div className="r-answer r-coord">
        <span className="r-sep">(</span>
        {view(0, 'x', 'x')}
        <span className="r-sep">,</span>
        {view(1, 'y', 'y')}
        <span className="r-sep">)</span>
      </div>
    );
  }
  if (layout === 'sequence' && tokens) {
    let next = 0;
    return (
      <div className="r-answer r-sequence">
        {tokens.map((t, i) => (
          <span key={i} className="r-seq-item">
            {t === null ? view(next++) : <span className="r-seq-num">{t}</span>}
            {i < tokens.length - 1 && <span className="r-sep">,</span>}
          </span>
        ))}
      </div>
    );
  }
  return <div className="r-answer r-row">{boxes.map((_, i) => view(i))}</div>;
}

function ChoiceAnswer({ q, answer, onSelect, mark }: AnswerProps & { q: ItemQuestion & { input: { kind: 'choice' } } }) {
  const { options, pick } = q.input;
  const sel = answer?.sel ?? [];
  // Sentence-length options (English) read better one per line.
  const long = options.some((o) => o.length > 32);
  const toggle = (i: number) => {
    if (!onSelect) return;
    if (pick === 1) onSelect(sel[0] === i ? [] : [i]);
    else if (sel.includes(i)) onSelect(sel.filter((x) => x !== i));
    else if (sel.length < pick) onSelect([...sel, i]);
    else onSelect([...sel.slice(1), i]); // replace the oldest choice
  };
  return (
    <div className={`r-answer r-choices ${long ? 'long' : ''} ${mark ?? ''}`}>
      {options.map((o, i) => {
        const on = sel.includes(i);
        return (
          <button
            key={i}
            type="button"
            className={`r-choice ${on ? 'on' : ''}`}
            aria-pressed={on}
            disabled={!onSelect}
            onClick={() => toggle(i)}
          >
            <span className="tick" aria-hidden="true">
              {on ? '✓' : ''}
            </span>
            <RichInline text={o} />
          </button>
        );
      })}
    </div>
  );
}

function OrderAnswer({ q, answer, onSelect, mark }: AnswerProps & { q: ItemQuestion & { input: { kind: 'order' } } }) {
  const { items } = q.input;
  const sel = answer?.sel ?? [];
  // Events from a story are sentences: list them top to bottom.
  const long = items.some((t) => t.length > 24);
  return (
    <div className={`r-answer r-order ${long ? 'long' : ''} ${mark ?? ''}`}>
      <div className="r-order-row" aria-label="Your order">
        {items.map((_, slot) => (
          <span key={slot} className={`r-slot ${sel[slot] !== undefined ? 'filled' : ''}`}>
            {long && <span className="slot-num">{slot + 1}</span>}
            {sel[slot] !== undefined ? <RichInline text={items[sel[slot]]} /> : long ? '' : slot + 1}
          </span>
        ))}
      </div>
      {onSelect && (
        <>
          <div className="r-order-items">
            {items.map((item, i) => {
              const used = sel.includes(i);
              return (
                <button
                  key={i}
                  type="button"
                  className={`r-choice ${used ? 'used' : ''}`}
                  onClick={() => onSelect(used ? sel.filter((x) => x !== i) : [...sel, i])}
                >
                  <RichInline text={item} />
                </button>
              );
            })}
          </div>
          <div className="row">
            <span className="muted small grow">Tap them in order, {q.input.first} first. Tap again to take one back.</span>
            <button type="button" className="btn" disabled={!sel.length} onClick={() => onSelect([])}>
              Clear
            </button>
          </div>
        </>
      )}
    </div>
  );
}

/** Where the pupil answers a reasoning question (or, read-only, what they answered). */
export function ReasoningAnswer(props: AnswerProps) {
  const { q } = props;
  switch (q.input.kind) {
    case 'number':
      return <NumberAnswer {...props} q={q as ItemQuestion & { input: { kind: 'number' } }} />;
    case 'fraction':
      return (
        <div className="r-answer r-fraction">
          <AnswerBoxes
            kind="frac" requireFraction={!!q.input.form}
            value={props.answer}
            focus={typeof props.focus === 'string' ? props.focus : undefined}
            onFocus={props.onFocus}
            mark={props.mark}
          />
        </div>
      );
    case 'choice':
      return <ChoiceAnswer {...props} q={q as ItemQuestion & { input: { kind: 'choice' } }} />;
    case 'order':
      return <OrderAnswer {...props} q={q as ItemQuestion & { input: { kind: 'order' } }} />;
    case 'text':
      return <TextAnswer {...(props as EnglishAnswerProps<'text'>)} />;
    case 'words':
      return <WordsAnswer {...(props as EnglishAnswerProps<'words'>)} />;
    case 'gap':
      return <GapAnswer {...(props as EnglishAnswerProps<'gap'>)} />;
    case 'tf':
      return <TfAnswer {...(props as EnglishAnswerProps<'tf'>)} />;
    case 'self':
      return <SelfAnswer {...(props as EnglishAnswerProps<'self'>)} />;
  }
}
