import { useId } from 'react';
import {
  AlarmClock,
  BookOpen,
  Braces,
  ChartColumn,
  Divide,
  Hash,
  Layers,
  MessageCircle,
  Pencil,
  PieChart,
  Quote,
  Ruler,
  Shapes,
  SpellCheck,
  Timer,
  TriangleRight,
  WholeWord,
  Zap,
} from 'lucide-react';

const icons = {
  tenses: AlarmClock,
  verbs: Zap,
  sentences: MessageCircle,
  punctuation: Quote,
  vocabulary: WholeWord,
  style: BookOpen,
  number: Hash,
  'fractions-ratio': PieChart,
  'measure-shape': Ruler,
  'data-algebra': ChartColumn,
  algebra: Braces,
  angles: TriangleRight,
  'units-time': Timer,
  'shapes-position': Shapes,
  arithmetic: Divide,
  spelling: SpellCheck,
  drills: Pencil,
};
const colours = [
  ['#60dfff', '#0054ff'],
  ['#ffb251', '#ff4200'],
  ['#bb89ff', '#6615e5'],
  ['#50f1cf', '#008378'],
  ['#ff7ebe', '#d90061'],
];
export function TopicArt({ id, group, index }: { id: string; group: string; index: number }) {
  const key = useId().replace(/:/g, '');
  const fill = (n: string) => 'url(#' + key + n + ')';
  const Icon = icons[id as keyof typeof icons] ?? icons[group as keyof typeof icons] ?? Layers;
  const [light, dark] = colours[index % colours.length];
  const arrow = 'M21 47Q21 18 55 18H83V8Q83 2 90 5L115 23Q120 27 115 31L90 49Q83 53 83 46V36H52Q30 36 21 51Z';
  return (
    <svg aria-hidden="true" className="topic-art" viewBox="0 0 140 108">
      <defs>
        {Object.entries({
          blue: ['#4bcaff', '#0051fb'],
          purple: ['#c879ff', '#6510ef'],
          red: ['#ff7755', '#df0024'],
          tile: [light, dark],
          gold: ['#fff46c', '#ffad00'],
          pearl: ['#fff', '#c5d3fc'],
        }).map(([name, [a, b]]) => (
          <linearGradient key={name} id={key + name} x2="0.3" y2="1">
            <stop stopColor={a} />
            <stop offset="1" stopColor={b} />
          </linearGradient>
        ))}
        <radialGradient id={key + 'ball'} cx=".32" cy=".21" r=".82">
          <stop stopColor="white" />
          <stop offset=".4" stopColor="#ffe333" />
          <stop offset="1" stopColor="#f29300" />
        </radialGradient>
      </defs>
      {id === 'prepositions' ? (
        <>
          <path
            d="M49 17Q89 9 97 43"
            fill="none"
            stroke="#1734aa"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="1 9"
          />
          <path fill="#1734aa" d="M86 38L99 49L105 32Z" />
          <circle className="topic-ball" cx="28" cy="24" r="21" fill={fill('ball')} />
          <path fill={fill('blue')} d="M46 55L82 45L118 55V92L82 104L46 92Z" />
          <path fill="#1560fc" d="M46 55L82 66V104L46 92Z" />
          <path fill="#69d5ff" d="M46 55L82 45L118 55L82 66Z" />
        </>
      ) : id === 'determiners' ? (
        <>
          {['a', 'the', 'this'].map((word, i) => (
            <g key={word} transform={'translate(' + [0, 36, 90][i] + ' ' + (i === 1 ? 18 : 25) + ')'}>
              <rect y="4" width={[33, 51, 50][i]} height="45" rx="9" fill={i === 1 ? '#d79100' : '#8096d0'} />
              <rect width={[33, 51, 50][i]} height="45" rx="9" fill={fill(i === 1 ? 'gold' : 'pearl')} />
              <text
                x={[16, 25, 25][i]}
                y="29"
                fontSize="19"
                fontWeight="1000"
                textAnchor="middle"
                fill="#101e46"
              >
                {word}
              </text>
            </g>
          ))}
          <path
            d="M67 53L72 92L81 82L91 100L99 95L88 78L103 76Z"
            stroke="#111c47"
            strokeWidth="4"
            strokeLinejoin="round"
            fill="white"
          />
        </>
      ) : id === 'pronouns' ? (
        <>
          <path d={arrow} fill={fill('blue')} />
          <path d={arrow} transform="rotate(180 70 54)" fill={fill('purple')} />
        </>
      ) : id === 'nouns-adjectives' ? (
        <>
          <path d="M69 35Q65 16 52 8" stroke="#76451b" strokeWidth="7" fill="none" />
          <path d="M70 29Q73 0 108 5Q101 28 70 29" fill="#45ac0c" />
          <path d="M70 33C12 4 19 93 53 101Q70 96 84 101C120 98 129 4 70 33" fill={fill('red')} />
          <path
            d="M37 57Q38 43 49 41"
            stroke="white"
            strokeWidth="6"
            opacity=".7"
            strokeLinecap="round"
            fill="none"
          />
        </>
      ) : id === 'adverbs' ? (
        <>
          {['#24c782', '#95ce1a', '#ffce00', '#ff8a00', '#ff3737'].map((c, i) => (
            <path
              key={c}
              d="M17 72A53 53 0 0 1 123 72"
              fill="none"
              pathLength="100"
              strokeDasharray="18 82"
              strokeDashoffset={-20 * i}
              stroke={c}
              strokeWidth="18"
            />
          ))}
          <path d="M61 69L116 31L77 84Z" fill="#101e46" />
          <circle cx="70" cy="76" r="13" fill="#12204b" />
          <circle cx="70" cy="76" r="6" fill="#7887a5" />
        </>
      ) : id === 'conjunctions' ? (
        <>
          <rect
            x="5"
            y="23"
            width="76"
            height="46"
            rx="23"
            stroke={fill('blue')}
            strokeWidth="13"
            fill="none"
          />
          <rect
            x="59"
            y="41"
            width="76"
            height="46"
            rx="23"
            stroke={fill('purple')}
            strokeWidth="13"
            fill="none"
          />
        </>
      ) : (
        <g transform="rotate(-7 70 54)">
          <rect x="29" y="15" width="82" height="82" rx="23" fill={dark} />
          <rect x="29" y="10" width="82" height="82" rx="23" fill={fill('tile')} />
          <Icon x="44" y="25" size={52} color="white" strokeWidth={2.4} />
        </g>
      )}
    </svg>
  );
}
