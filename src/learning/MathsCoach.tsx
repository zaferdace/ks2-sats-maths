import { useState } from 'react';
import { MATHS_TOPICS } from '../gen/reasoning/topics';
import type { ItemQuestion } from '../gen/types';
import './mathsCoach.css';

const words = [
  ['Left / remaining', 'What was there at the start? Cross out what went. Circle what stays.'],
  ['Altogether / total', 'Draw a bar for the whole. Is the whole missing, or is one part missing?'],
  ['Difference / how many more', 'Line up two bars. Look at the extra bit on the longer one.'],
  ['Each / per', 'Label one group. Do you need one group, all groups, or the number of groups?'],
  ['At least / at most', 'At least 5 includes 5 and more. At most 5 includes 5 and fewer.'],
  ['Next time together', 'For repeating events starting together, list multiples. Find the first positive match.'],
  ['In kilometres', 'Circle the requested unit. If you have metres, make groups of 1,000.'],
];
const techniques: Record<string, [string, string]> = {
  'place-value': ['Find the place', 'Line up digits by place. For rounding, check the neighbour on the right.'],
  'word-problems': [
    'Draw the story',
    'Label the start, change and end. Put a ? where the missing amount belongs.',
  ],
  'factors-multiples': [
    'Groups or repeats?',
    'Factors divide exactly. Multiples are the numbers you land on when you skip-count.',
  ],
  fractions: ['Equal pieces', 'Draw equal-sized wholes. Compare using the same-sized pieces.'],
  fdp: [
    'Keep track of the whole',
    'Label 100% first. Are you finding the changed part, the new total or the original whole?',
  ],
  ratio: [
    'One part first',
    'A ratio describes groups. If you know the total, divide by the sum of the parts to find one part.',
  ],
  'units-time': [
    'Label every number',
    'Check the units before combining quantities. A clock uses groups of 60 minutes.',
  ],
  'area-volume': [
    'Edges, tiles or cubes?',
    'Trace the boundary for perimeter, cover a face for area or fill layers for volume.',
  ],
  angles: [
    'Choose the turn',
    'A straight line is 180°. Around a point is 360°. Mark the angles you already know.',
  ],
  'shapes-position': [
    'Track a corner',
    'Mark a distinctive corner. On a grid read across before going up or down.',
  ],
  statistics: [
    'Read the scale',
    'Read the labels and count gaps between ticks. For a mean, share the total equally.',
  ],
  algebra: [
    'Undo the steps',
    'Replace the unknown with a box. Undo operations in reverse order, then substitute to check.',
  ],
};
const demos = {
  percent: ['Keep the rest', 'Spend 25% of £40. One quarter goes and three stay. £10 spent leaves £30.'],
  unit: [
    'Unit ladder',
    '1 km = 1,000 m. The same distance takes fewer big units. Reverse the arrow to convert back.',
  ],
  angle: ['Pizza turns', 'One slice is 90°. Two make a straight line. Four make a full turn.'],
  fraction: ['Match the pieces', 'Split each half in two. The shaded length stays the same, so 1/2 = 2/4.'],
  time: ['Jump via the hour', 'From 09:45 to 10:20, jump 15 minutes then 20 more. That makes 35 minutes.'],
  volume: ['Build in layers', 'Three cubes across, two deep. Stack two layers of six for 12 cubes.'],
  ratio: ['Copy the group', 'For every two blue beads add three gold ones. Double both groups to keep the ratio.'],
  round: ['Look next door', 'Round 3,650 to the nearest thousand. The 6 beside the 3 sends it up to 4,000.'],
};
type Demo = keyof typeof demos;
function demoFor(id: string): Demo | undefined {
  if (/^r-(percent|fdp|order-fdp)/.test(id)) return 'percent';
  if (/^r-(convert|scales|conversion-graph)/.test(id)) return 'unit';
  if (id.startsWith('r-angle') || id === 'r-regular-polygon') return 'angle';
  if (/^r-(shaded|compare-fractions|fraction|mixed-numbers)/.test(id)) return 'fraction';
  if (id.startsWith('r-time')) return 'time';
  if (['r-volume', 'r-cubes'].includes(id)) return 'volume';
  if (/^r-(ratio|recipe|scale$|best-value)/.test(id)) return 'ratio';
  if (id.startsWith('r-round')) return 'round';
}
export function Visual({ kind, money }: { kind: Demo; money?: number }) {
  const [title, description] = demos[kind];
  return (
    <figure className="mc-demo">
      <figcaption>Example · {title}</figcaption>
      <svg viewBox="0 0 300 100" aria-hidden="true" fill="#1666ae">
        {kind === 'percent' && (
          <>
            {[0, 1, 2, 3].map((i) => (
              <rect
                key={i}
                x={14 + i * 69}
                y="15"
                width="65"
                height="37"
                rx="6"
                fill={i === 3 ? '#ed9e24' : '#16867e'}
                className={i === 3 ? 'mc-spend' : ''}
              />
            ))}
            <text x="113" y="79">
              75% left
            </text>
            <text x="253" y="94">
              25% spent
            </text>
          </>
        )}
        {kind === 'fraction' &&
          [2, 4].map((n, row) => (
            <g key={n}>
              {Array.from({ length: n }, (_, i) => (
                <rect
                  key={i}
                  x={16 + (i * 212) / n}
                  y={14 + row * 41}
                  width={212 / n - 2}
                  height="33"
                  rx="4"
                  fill={i < n / 2 ? '#16867e' : '#caddeb'}
                  className={row ? 'mc-pop' : ''}
                />
              ))}
              <text x="263" y={36 + row * 41}>
                {row ? '2/4' : '1/2'}
              </text>
            </g>
          ))}
        {kind === 'angle' && (
          <>
            <circle cx="86" cy="50" r="41" fill="#ffd780" />
            <path d="M86 9 A41 41 0 0 1 127 50 L86 50Z" fill="#eb8140" className="mc-turn" />
            <path d="M86 9v82M45 50h82" stroke="white" strokeWidth="3" />
            <text x="209" y="45">
              4 × 90°
            </text>
            <text x="209" y="68">
              = 360°
            </text>
          </>
        )}
        {kind === 'time' && (
          <>
            <path
              d="M40 65 Q84 -8 134 65 Q199 -8 260 65"
              fill="none"
              stroke="#158477"
              strokeWidth="3"
              className="mc-path"
            />
            {['09:45', '10:00', '10:20'].map((s, i) => (
              <text key={s} x={[40, 134, 260][i]} y="83">
                {s}
              </text>
            ))}
            <text x="87" y="20">
              +15
            </text>
            <text x="198" y="20">
              +20
            </text>
          </>
        )}
        {kind === 'ratio' &&
          [0, 1].map((row) => (
            <g key={row} className={row ? 'mc-pop' : ''}>
              {[0, 1, 2, 3, 4].map((i) => (
                <circle key={i} cx={63 + i * 43} cy={29 + row * 42} r="16" fill={i < 2 ? '#1666ae' : '#ed9e24'} />
              ))}
            </g>
          ))}
        {kind === 'volume' &&
          [0, 1].map((layer) => (
            <g key={layer} className={layer ? 'mc-stack' : ''}>
              {Array.from({ length: 6 }, (_, i) => (
                <g
                  key={i}
                  transform={
                    'translate(' +
                    (138 + ((i % 3) - Math.floor(i / 3)) * 23) +
                    ' ' +
                    (37 + ((i % 3) + Math.floor(i / 3)) * 11 - layer * 20) +
                    ')'
                  }
                  stroke="white"
                >
                  <path d="M0 -11L23 0 0 11 -23 0Z" fill="#82cce4" />
                  <path d="M-23 0L0 11V31L-23 20Z" />
                  <path d="M23 0L0 11V31L23 20Z" fill="#16867e" />
                </g>
              ))}
            </g>
          ))}
        {kind === 'unit' && (
          <>
            <text x="56" y="28">
              3,000 m
            </text>
            <path className="mc-path" d="M99 23H162V74H210" stroke="#158477" strokeWidth="4" fill="none" />
            <text x="215" y="49">
              ÷ 1,000
            </text>
            <text x="245" y="81">
              3 km
            </text>
          </>
        )}
        {kind === 'round' && (
          <>
            <text x="89" y="58" style={{ letterSpacing: 8 }}>
              3650
            </text>
            <text x="214" y="58">
              → 4,000
            </text>
            <g className="mc-pop" fill="none" stroke="#d68410" strokeWidth="4">
              <circle cx="76" cy="52" r="16" />
              <path d="M87 40l19 -19" />
            </g>
          </>
        )}
      </svg>
      {kind === 'percent' && money
        ? 'Start with £' + money + '. The gold quarter goes. Which parts stay?'
        : description}
    </figure>
  );
}
function MoneyChallenge() {
  const [pick, setPick] = useState('');
  const choices = ['Money spent', 'Money still in the purse', 'Number of books'];
  return (
    <>
      <p>Chloe has £40. She spends 25% on books. How much does she have left?</p>
      <b>Before you calculate, what do you need to find?</b>
      {choices.map((option) => (
        <button
          key={option}
          className="mc-pick"
          aria-pressed={pick === option}
          data-state={pick !== option ? '' : option === choices[1] ? 'right' : 'wrong'}
          onClick={() => setPick(option)}
        >
          {option}
        </button>
      ))}
      {pick &&
        (pick === choices[1] ? (
          <Visual kind="percent" />
        ) : (
          <p role="status">Look at “left”. What is still there after shopping?</p>
        ))}
    </>
  );
}
export function Toolbox() {
  const [kind, set] = useState<Demo>('percent');
  return (
    <details className="mc">
      <summary>Magic words &amp; maths tricks</summary>
      <p>Read the whole question. A clue can mean different things in different stories.</p>
      {words.map(([word, tip]) => (
        <details key={word}>
          <summary>{word}</summary>
          {tip}
        </details>
      ))}
      <select aria-label="Maths trick" value={kind} onChange={(e) => set(e.target.value as Demo)}>
        {Object.entries(demos).map(([key, [label]]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      {kind === 'percent' ? <MoneyChallenge /> : <Visual kind={kind} />}
    </details>
  );
}
export function MathsCoach({ types, q }: { types: string[]; q?: ItemQuestion }) {
  const topic = MATHS_TOPICS.find((t) => t.typeIds.includes(types[0]));
  const [title, plan] = techniques[topic?.id ?? ''] ?? techniques['word-problems'];
  const examples = [...new Set(types.map(demoFor))];
  const story =
    q?.body
      .map((b) => (b.b === 'text' ? b.text : ''))
      .join(' ')
      .replaceAll('*', '') ?? '';
  const clue = story.split(/\.\s+|\n/).findLast((s) => s.includes('?'));
  return (
    <details className="mc">
      <summary>Think before you calculate · {title}</summary>
      <ol>
        <li>
          <b>Find the question.</b> {clue?.trim() || 'What must your answer tell someone?'}
        </li>
        <li>
          <b>Find the clues.</b> Match each number to its label. Which ones matter?
        </li>
        <li>
          <b>Make a plan.</b> {plan}
        </li>
        <li>
          <b>Check it.</b> Predict a sensible size. Read the unit and try your answer in the story.
        </li>
      </ol>
      {words.map(
        ([word, tip]) =>
          word
            .split(' / ')
            .some((w) =>
              (' ' + story.toLowerCase().replace(/[^a-z]+/g, ' ') + ' ').includes(' ' + w.toLowerCase() + ' '),
            ) && (
            <p key={word}>
              <b>{word}</b> · {tip}
            </p>
          ),
      )}
      {examples.map((k) => k && <Visual key={k} kind={k} />)}
    </details>
  );
}
