// A grammar, punctuation and vocabulary paper (GPS paper 1): 50 one-mark questions.
import { createRng, type Rng } from '../../gen/rng';
import type { ItemQuestion, LevelChoice } from '../../gen/types';
import { GPS_ITEMS } from '../bank';
import type { History } from '../history';
import { shuffleOptions } from '../options';
import { grammarTopic } from '../topics';
import type { GpsItem, GrammarTopicId, Level } from '../types';
import { GENERATORS, isGenerated, type GenFocus } from './generated';

export const GPS_QUESTIONS = 50;

const WORD_CLASSES = ['g-word-class', 'g-find-word', 'g-determiners', 'g-pronouns', 'g-prepositions'];
const SENTENCES = [
  'g-sentence-type',
  'g-clauses',
  'g-main-clause',
  'g-subject',
  'g-object',
  'g-fronted',
  'g-noun-phrase',
  'g-conjunctions',
  'g-relative-pronouns',
  'g-adverbials',
];
const VERBS = ['g-tense', 'g-verb-forms', 'g-voice', 'g-active-passive', 'g-modals', 'g-subjunctive'];
const STANDARD = ['g-standard-english', 'g-formality'];
const PUNCTUATION = [
  'g-capitals',
  'g-end-punctuation',
  'g-commas',
  'g-parenthesis',
  'g-apostrophes',
  'g-contractions',
  'g-speech',
  'g-colons-semicolons',
  'g-hyphens',
  'g-ellipsis',
  'g-bullet-points',
];
const VOCABULARY = ['g-synonyms', 'g-antonyms', 'g-prefixes', 'g-suffixes', 'g-word-families', 'g-homophones'];

/** Ten slots repeated five times: grammar about 55%, punctuation 30%, vocabulary 10%. */
const CYCLE = [WORD_CLASSES, PUNCTUATION, SENTENCES, VERBS, PUNCTUATION, VOCABULARY, WORD_CLASSES, PUNCTUATION, SENTENCES, [...VERBS, ...STANDARD]];

export const GPS_TYPES_IN_PAPER = [...new Set(CYCLE.flat())];

/** "mixed" rises from easy to hard across the paper, like the real test. */
const levelAt = (i: number, total: number, choice: LevelChoice): Level => {
  if (choice !== 'mixed') return choice;
  const f = i / total;
  return f < 1 / 3 ? 1 : f < 2 / 3 ? 2 : 3;
};

const encode = (answer: (number | string | boolean)[]): string => {
  if (answer.every((a) => typeof a === 'boolean')) return answer.map((a) => (a ? '1' : '0')).join(',');
  if (answer.every((a) => typeof a === 'number')) return [...(answer as number[])].sort((x, y) => x - y).join(',');
  return (answer as string[]).join('|');
};

/** A bank item as a question. With `rng`, choice options are shuffled. */
export function fromGpsItem(item: GpsItem, rng?: Rng): ItemQuestion {
  const { input } = item;
  if (input.kind === 'choice' && rng) {
    const shuffled = shuffleOptions(input.options, item.answer as number[], rng);
    return fromGpsItem({ ...item, input: { ...input, options: shuffled.options }, answer: shuffled.answer });
  }
  const spec: ItemQuestion['input'] =
    input.kind === 'choice'
      ? { kind: 'choice', options: input.options, pick: input.pick }
      : input.kind === 'text'
        ? { kind: 'text', before: input.before, after: input.after }
        : input.kind === 'words'
          ? { kind: 'words', tokens: input.tokens, pick: input.pick }
          : input.kind === 'gap'
            ? { kind: 'gap', tokens: input.tokens, mark: input.mark }
            : { kind: 'tf', statements: input.statements };
  return {
    format: 'english',
    typeId: item.type,
    difficulty: item.level,
    marks: 1,
    body: [{ b: 'text', text: item.prompt }],
    input: spec,
    answer: encode(item.answer),
    explain: item.explain,
    sourceId: item.id,
    ...(item.source && { source: sourceLabel(item.source) }),
  };
}

/** "KS2 SATs 2025, question 27" or "Oak National Academy, Year 6". */
function sourceLabel(src: NonNullable<GpsItem['source']>): string {
  if (src.paper === 'KS2 GPS Paper 1') return `KS2 SATs ${src.year ?? ''}${src.question ? `, question ${src.question}` : ''}`.replace(/\s+,/, ',');
  if (src.paper === 'Oak National Academy') return `Oak National Academy${src.year ? `, Year ${src.year}` : ''}`;
  return [src.paper, src.year].filter(Boolean).join(' ');
}

/** What a topic practice narrows questions to: its ready-made items, its tenses, its word classes. */
interface Narrow {
  strict?: boolean;
  topic?: GrammarTopicId;
  focus?: GenFocus;
}

// Draw unseen material before recycling the oldest examples, even after a mistake.
// For a full paper the requested difficulty is fixed. Practice can borrow a nearby
// level when the pupil has already worked through that part of the bank.
function candidates<T extends { id: string; level: Level }>(
  items: readonly T[], level: Level, used: Set<string>, history: History, strict: boolean,
): T[] {
  let oldest = Infinity;
  let distance = Infinity;
  const best: T[] = [];
  for (const item of items) {
    if (used.has(item.id) || (strict && level !== item.level)) continue;
    const last = history.get(item.id)?.last ?? -Infinity;
    const gap = Math.abs(item.level - level);
    if (last > oldest || (last === oldest && gap > distance)) continue;
    if (last < oldest || gap < distance) best.length = 0;
    oldest = last;
    distance = gap;
    best.push(item);
  }
  return best;
}

function readyMade(type: string, level: Level, rng: Rng, used: Set<string>, history: History, narrow?: Narrow): ItemQuestion | null {
  const items = GPS_ITEMS.filter(it => it.type === type && (!narrow?.topic || it.topic === narrow.topic));
  const pool = candidates(items, level, used, history, !!narrow?.strict);
  return pool.length ? fromGpsItem(rng.pick(pool), rng) : null;
}

function generated(type: string, level: Level, rng: Rng, used: Set<string>, history: History, narrow?: Narrow): ItemQuestion | null {
  if (!isGenerated(type)) return null;
  const focus: GenFocus = {
    ...narrow?.focus,
    candidates: items => candidates(items, level, used, history, !!narrow?.strict),
  };
  // Some generators first choose a word class or sentence pattern.
  let fallback: ItemQuestion | null = null;
  for (let t = 0; t < 12; t++) {
    const q = GENERATORS[type](rng, level, focus);
    if (!q?.sourceId) continue;
    const seen = history.get(q.sourceId);
    if (!seen && q.difficulty === level) return q;
    const prev = fallback && history.get(fallback.sourceId!);
    if (!fallback || (prev && (!seen || seen.last < prev.last))) fallback = q;
    if (!['g-find-word', 'g-clauses', 'g-sentence-type', 'g-end-punctuation'].includes(type)) break;
  }
  return fallback;
}

export function gpsQuestion(type: string, level: Level, rng: Rng, used: Set<string>, history: History, narrow?: Narrow): ItemQuestion | null {
  if (!isGenerated(type)) return readyMade(type, level, rng, used, history, narrow);
  if (type !== 'g-end-punctuation') return generated(type, level, rng, used, history, narrow);
  const [first, second] = rng.chance(0.5) ? [generated, readyMade] : [readyMade, generated];
  const q = first(type, level, rng, used, history, narrow);
  if (q && !history.has(q.sourceId!)) return q;
  return older(q, second(type, level, rng, used, history, narrow), history);
}

function older(a: ItemQuestion | null, b: ItemQuestion | null, history: History) {
  if (!a || !b) return a ?? b;
  return (history.get(a.sourceId!)?.last ?? -Infinity) <= (history.get(b.sourceId!)?.last ?? -Infinity) ? a : b;
}

/**
 * Builds a GPS paper. Types rotate so one paper covers as much as possible. Each slot takes a
 * question at its level if any type has one, so the paper stays full and every question's
 * recorded difficulty is the real one.
 */
export function buildGpsPaper(code: string, choice: LevelChoice, history: History, count = GPS_QUESTIONS): ItemQuestion[] {
  const rng = createRng(`G${code}`);
  const used = new Set<string>();
  const typeUse = new Map<string, number>();
  const out: ItemQuestion[] = [];
  for (let i = 0; i < count; i++) {
    const level = levelAt(i, count, choice);
    const pools = [CYCLE[i % CYCLE.length], GPS_TYPES_IN_PAPER];
    let q: ItemQuestion | null = null;
    let recycled: ItemQuestion | null = null;
    for (const pool of pools) {
      const types = rng.shuffle(pool).sort((a, b) => (typeUse.get(a) ?? 0) - (typeUse.get(b) ?? 0));
      for (const type of types) {
        const candidate = gpsQuestion(type, level, rng, used, history, { strict: true });
        if (candidate && history.has(candidate.sourceId!)) {
          recycled = older(recycled, candidate, history);
          continue;
        }
        if (candidate?.difficulty === level) {
          q = candidate;
          break;
        }

      }
      if (q) break;
    }
    q ??= recycled;
    if (!q) break; // no content at all
    out.push(q);
    if (q.sourceId) used.add(q.sourceId);
    typeUse.set(q.typeId, (typeUse.get(q.typeId) ?? 0) + 1);
  }
  return out;
}

/**
 * A short practice set of some GPS question types ("mixed" goes from easy to hard). With a grammar
 * topic, only that topic's questions: its ready-made items, and generated questions in its tenses
 * or about its word class.
 */
export function buildGpsPractice(code: string, types: string[], choice: LevelChoice, history: History, count = 10, topic?: GrammarTopicId, prioritise = false): ItemQuestion[] {
  const rng = createRng(`GP${code}`);
  const used = new Set<string>();
  const out: ItemQuestion[] = [];
  const t = topic ? grammarTopic(topic) : undefined;
  const narrow: Narrow | undefined = t && { topic: t.id, focus: { tenses: t.tenses, targets: t.targets } };
  // A type with nothing left is dropped, so the set fills up from the others.
  const pool = new Set(types);
  for (let i = 0; i < count * 4 && out.length < count && pool.size; i++) {
    const type = prioritise && i < types.length ? types[i] : rng.pick([...pool]);
    const level = levelAt(out.length, count, choice);
    let q = gpsQuestion(type, level, rng, used, history, narrow);
    // A topic may have exhausted one format but still have new examples in another.
    if (!prioritise && q && history.has(q.sourceId!)) {
      for (const alternative of pool) {
        if (alternative === type) continue;
        q = older(q, gpsQuestion(alternative, level, rng, used, history, narrow), history);
        if (q && !history.has(q.sourceId!)) break;
      }
    }
    if (!q || (q.sourceId && used.has(q.sourceId))) {
      if (!q) pool.delete(type);
      continue;
    }
    out.push(q);
    if (q.sourceId) used.add(q.sourceId);
  }
  return out;
}
