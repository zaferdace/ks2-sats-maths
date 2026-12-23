import { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { lessonChecks } from './lessonChecks';

export function QuickCheck({ id }: { id: string }) {
  const [picked, pick] = useState('');
  const [prompt, answer, other, why] = lessonChecks[id];
  const options = id.charCodeAt(id.length - 1) % 2 ? [answer, other] : [other, answer];
  return (
    <div className="lesson-lab quick-lab">
      <h2>{prompt}</h2>
      <div className="part-picker">
        {options.map((v) => (
          <button key={v} aria-pressed={picked === v} onClick={() => pick(v)}>
            {v}
          </button>
        ))}
      </div>
      <p role="status">
        {picked ? (
          <>
            <b>{picked === answer ? 'Exactly!' : 'Have another go.'}</b> {why}
          </>
        ) : (
          'Try an answer. This does not count towards your score.'
        )}
      </p>
    </div>
  );
}

export function LessonDemo({ id }: { id: string }) {
  const [choice, setChoice] = useState(0);
  const [angle, setAngle] = useState(60);
  const position = ['above', 'beside', 'behind'][choice];
  const splits = [2, 4, 6][choice];
  const ball = id === 'prepositions',
    fraction = id === 'fractions';
  return (
    <>
      <div className="lesson-lab">
        <div>
          <h2>
            {ball ? 'Where is the ball?' : fraction ? 'How much is shaded?' : 'What kind of angle is it?'}
          </h2>
          <p>
            {ball
              ? 'A preposition can tell us where one thing is in relation to another.'
              : fraction
                ? 'Keep the same amount shaded. Change how many equal parts make up the whole.'
                : 'Measure the turn from the horizontal ray. Compare it with a right angle (90°).'}
          </p>
          <strong aria-live="polite">
            {ball ? (
              <>
                The ball is <mark>{position}</mark> the box.
              </>
            ) : fraction ? (
              <>
                One half ={' '}
                <mark>
                  {splits / 2}/{splits}
                </mark>
              </>
            ) : (
              <>
                {angle}° is{' '}
                <mark>
                  {angle < 90
                    ? 'acute'
                    : angle === 90
                      ? 'a right angle'
                      : angle < 180
                        ? 'obtuse'
                        : 'a straight angle'}
                </mark>
                .
              </>
            )}
          </strong>
        </div>
        <div className="lab-controls">
          {ball ? (
            <div aria-hidden="true" className={'ball-demo ' + position}>
              <i />
              <b />
            </div>
          ) : fraction ? (
            <div className="split-demo" aria-hidden="true">
              {Array.from({ length: splits }, (_, i) => (
                <i key={i} className={i < splits / 2 ? 'paint' : ''} />
              ))}
            </div>
          ) : (
            <svg viewBox="0 0 300 155" aria-hidden="true">
              <path
                fill="#ffdf62"
                d={`M150 140h60 A60 60 0 0 0 ${150 + 60 * Math.cos((angle * Math.PI) / 180)} ${140 - 60 * Math.sin((angle * Math.PI) / 180)} Z`}
              />
              <path stroke="#104cef" strokeWidth="6" strokeLinecap="round" d="M150 140H280" />
              <path
                stroke="#104cef"
                strokeWidth="6"
                strokeLinecap="round"
                d="M150 140H280"
                transform={`rotate(${-angle} 150 140)`}
              />
            </svg>
          )}
          {ball || fraction ? (
            <div className="part-picker">
              {(ball ? ['Above', 'Beside', 'Behind'] : ['Halves', 'Quarters', 'Sixths']).map((v, i) => (
                <button key={v} aria-pressed={choice === i} onClick={() => setChoice(i)}>
                  {v}
                </button>
              ))}
            </div>
          ) : (
            <input
              aria-label="Angle in degrees"
              type="range"
              min="5"
              max="180"
              step="5"
              value={angle}
              onChange={(e) => setAngle(+e.target.value)}
            />
          )}
        </div>
      </div>
      <p className="try-tip">
        <Lightbulb fill="#ffde49" />
        <b>Try it</b>{' '}
        {ball
          ? 'Tap a different word to move the ball.'
          : fraction
            ? 'Try sixths. How many parts make a half?'
            : 'Slide to 90°, then move a little further.'}
      </p>
    </>
  );
}
