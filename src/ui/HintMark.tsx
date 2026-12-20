import { useContext } from 'react';
import { HintContext } from './hintContext';
export function HintText({ text }: { text: string }) {
  const terms = useContext(HintContext);
  if (!terms.length) return text;
  const pattern = terms.map((t) => t.replace(/[.*+?^$()|[\]\\]/g, '\\$&')).join('|');
  return (
    <>
      {text.split(new RegExp('(?<![\\w])(' + pattern + ')(?![\\w])', 'gi')).map((part, i) =>
        i % 2 ? (
          <mark className="clue" key={i}>
            {part}
          </mark>
        ) : (
          part
        ),
      )}
    </>
  );
}
