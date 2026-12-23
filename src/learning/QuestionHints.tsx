import { useState, useRef, useEffect, type ReactNode } from 'react';
import { Lightbulb } from 'lucide-react';
import type { ItemQuestion } from '../gen/types';
import { HintContext } from '../ui/hintContext';
import { hintsFor } from './hints';
import './tricks.css';

export function QuestionHints({
  q,
  children,
  disabled,
  onHint,
}: {
  q: ItemQuestion;
  children: ReactNode;
  disabled?: boolean;
  onHint?: (level: number) => void;
}) {
  const [level, setLevel] = useState(0);
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (level) card.current?.scrollIntoView({ block: 'nearest' });
  }, [level]);
  if (disabled) return children;
  const show = (n: number) => {
    setLevel(n);
    if (n > level) onHint?.(n);
  };
  const line = level ? hintsFor(q)[level - 1] : '';
  const parts = line.split(/“([^”]+)”/);
  // Keep quoted examples in the hint card from marking individual answer options.
  const clues = ['choice', 'words', 'tf', 'gap', 'order'].includes(q.input.kind)
    ? []
    : parts.filter((_, i) => i % 2);
  return (
    <>
      <HintContext.Provider value={clues}>{children}</HintContext.Provider>
      <div className="trick-hint" ref={card}>
        <button type="button" aria-expanded={!!level} onClick={() => show(level ? 0 : 1)}>
          <Lightbulb size={18} aria-hidden />
          {level ? 'Hide hint' : 'Give me a hint'}
        </button>
        {level > 0 && (
          <div className="trick-card">
            <div aria-live="polite">
              <strong>
                Hint {level} of 3 · {['Think', 'Look closer', 'Almost there'][level - 1]}
              </strong>
              <p key={level}>
                {parts.map((s, i) =>
                  i % 2 ? (
                    <mark key={i} className="clue">
                      {s}
                    </mark>
                  ) : (
                    s
                  ),
                )}
              </p>
            </div>
            <div className="hint-actions">
              {level > 1 && (
                <button type="button" onClick={() => show(level - 1)}>
                  Previous hint
                </button>
              )}
              <button type="button" onClick={() => show(level === 3 ? 0 : level + 1)}>
                {level === 3 ? 'Got it' : 'Another hint'}
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
