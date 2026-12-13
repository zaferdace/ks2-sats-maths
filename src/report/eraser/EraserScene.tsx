import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { Award } from './awards';
import './scene.css';

export function EraserScene({ award, play }: { award: Award; play: boolean }) {
  const [replay, setReplay] = useState(0);
  return (
    <div className="relative w-full" style={{ backgroundColor: award.background }}>
      {/* The drawing comes only from bundled SVG files in the award catalogue. */}
      <div
        key={award.title + replay}
        className={play || replay ? 'eraser-scene is-playing' : 'eraser-scene'}
        aria-hidden="true"
        dangerouslySetInnerHTML={{ __html: award.drawing }}
      />
      <button
        type="button"
        aria-label="Replay animation"
        className="absolute right-2 bottom-2 grid size-11 place-items-center rounded-full bg-card/80 text-ink motion-reduce:hidden"
        onClick={() => setReplay(replay + 1)}
      >
        <RotateCcw size={18} aria-hidden />
      </button>
    </div>
  );
}
