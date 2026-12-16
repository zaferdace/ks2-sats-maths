import { Bookmark, Bot, Lightbulb, RotateCcw, Search, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '../components/ui/button';
import type { ItemQuestion } from '../gen/types';
import type { StartRequest } from '../store/model';
import { skills, skillName, type Mastery } from './mastery';
import { priority, questionTrick, trickFor, type Trick } from './tricks';
import './tricks.css';

export function TrickCard({ trick }: { trick: Trick }) {
  const [title, clue, ...lines] = trick;
  const [run, replay] = useState(0);
  const Icon = title.includes('robot') ? Bot : Lightbulb;
  return <div className="trick-card">
    <div className="trick-head"><Icon aria-hidden /><strong>{title}</strong>
      <button type="button" aria-label="Replay trick" onClick={() => replay(run + 1)}><RotateCcw size={18} aria-hidden /></button>
    </div>
    <div>{clue}</div>
    <div className="trick-examples" key={run}>
      {lines.map((line, i) => <div key={line} style={{ animationDelay: i * 0.45 + 's' }}>
        {line.split(/\[([^\]]+)\]/).map((part, j) => j % 2
          ? <mark key={j} style={{ animationDelay: (i * 0.45 + j * 0.15) + 's' }}>{part}</mark> : part)}
        {i === 0 && <Search size={21} aria-hidden />}
      </div>)}
    </div>
  </div>;
}

export function Hint({ q }: { q: ItemQuestion }) {
  const [open, toggle] = useState(false);
  return <div className="trick-hint">
    <button type="button" aria-expanded={open} onClick={() => toggle(!open)}>
      <Lightbulb size={18} aria-hidden />{open ? 'Hide hint' : 'Give me a hint'}
    </button>
    {open && <TrickCard trick={questionTrick(q, true)} />}
  </div>;
}

export function MyTricks({ rows, onStart }: { rows: Mastery[]; onStart: (request: StartRequest) => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const recommended = priority(rows);
  const ids = [...new Set([...recommended, 'g-determiners', 'g-prepositions', 'g-pronouns', 'g-tense', 'g-voice', 'g-subjunctive', ...skills])];
  const [selected, select] = useState('');
  const current = selected || ids[0];
  return <>
    <button className="lesson-toggle" type="button" onClick={() => dialog.current?.showModal()}>
      <Bookmark aria-hidden /> My Tricks <span>{recommended.length ? 'Review your tricky topics' : 'Explore grammar tips'}</span>
    </button>
    <dialog ref={dialog} className="trick-book" aria-label="My Tricks">
      <div className="trick-head"><Bookmark aria-hidden /><h2>My Tricks</h2>
        <button aria-label="Close My Tricks" onClick={() => dialog.current?.close()}><X aria-hidden /></button>
      </div>
      <p>{recommended.length ? 'Based on your recent mistakes' : 'Try these first'}</p>
      <div className="trick-picks">{(recommended.length ? recommended : ids).slice(0, 4).map(id =>
        <button key={id} onClick={() => select(id)} aria-pressed={current === id}>{skillName(id)}</button>)}</div>
      <label>All grammar skills
        <select value={current} onChange={e => select(e.target.value)}>
          {ids.map(id => <option key={id} value={id}>{skillName(id)}</option>)}
        </select>
      </label>
      <TrickCard key={current} trick={trickFor(current)} />
      <Button variant="primary" onClick={() => {
        dialog.current?.close();
        onStart({ paper: 'gps', mode: 'practice', focusSkill: current, topic: skillName(current) });
      }}>Practise · 5 questions</Button>
    </dialog>
  </>;
}
