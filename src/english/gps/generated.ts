// GPS questions built from annotated sentences. A template only uses a sentence whose annotation
// makes the answer unambiguous (e.g. "Tap the adverb" needs a sentence with one adverb and no
// words a teacher might argue about).
import { choices } from '../../gen/reasoning/helpers';
import type { Rng } from '../../gen/rng';
import type { ItemQuestion } from '../../gen/types';
import { withArticle } from '../../gen/wording';
import { SENTENCES } from '../bank';
import { TENSES, type GrammarSentence, type Level, type Span, type Tag, type Tense } from '../types';
import { joinTokens } from '../tokens';

export type GeneratedGpsType =
  | 'g-word-class'
  | 'g-find-word'
  | 'g-sentence-type'
  | 'g-clauses'
  | 'g-main-clause'
  | 'g-subject'
  | 'g-fronted'
  | 'g-noun-phrase'
  | 'g-tense'
  | 'g-voice'
  | 'g-end-punctuation';

export type Target = 'noun' | 'verb' | 'modal' | 'adj' | 'adv' | 'prep' | 'det' | 'pron' | 'conj';

/** Narrows what a template asks: a topic practice wants only its tenses, or only its word class. */
export interface GenFocus {
  candidates?: (sentences: GrammarSentence[]) => GrammarSentence[];
  tenses?: readonly Tense[];
  targets?: readonly Target[];
}

export const LABEL: Record<Target, string> = {
  noun: 'noun',
  verb: 'verb',
  modal: 'modal verb',
  adj: 'adjective',
  adv: 'adverb',
  prep: 'preposition',
  det: 'determiner',
  pron: 'pronoun',
  conj: 'conjunction',
};

export const targetOf = (tag: Tag): Target | null => {
  if (tag === 'conj-co' || tag === 'conj-sub') return 'conj';
  return tag in LABEL ? (tag as Target) : null;
};

const words = (s: GrammarSentence) => s.tokens.map((t) => t[0]);
const text = (s: GrammarSentence) => joinTokens(words(s));
const spanText = (s: GrammarSentence, [a, b]: Span) => joinTokens(words(s).slice(a, b));
const isContraction = (w: string) => /'/.test(w);

/** "my", "her" and friends: KS2 calls them determiners, but many adults say possessive pronouns. */
const POSSESSIVES = ['my', 'your', 'his', 'her', 'its', 'our', 'their'];
const isPossessive = (w: string) => POSSESSIVES.includes(w.toLowerCase());
const hasPossessive = (s: GrammarSentence) => s.tokens.some(([w]) => isPossessive(w));
/** Two nouns side by side ("football boots", "Mr Patel") make "tap the nouns" arguable. */
const hasNounPair = (s: GrammarSentence) => s.tokens.some(([, t], i) => t === 'noun' && s.tokens[i + 1]?.[1] === 'noun');

/**
 * "Sold out", "woke up", "pushed on": the little word belongs to the verb. It is tagged as an adverb
 * but looks like a preposition, so no question asks for its class.
 */
const PARTICLES = ['on', 'out', 'up'];
const isParticle = ([w, t]: [string, Tag]) => t === 'adv' && PARTICLES.includes(w.toLowerCase());

/** Fewer sentences than this at a level and the pool is topped up from the nearest level. */
const POOL_MIN = 12;

/**
 * Sentences at the level. When the level has only a few, they are topped up from the nearest
 * level (level 1 from level 2 before level 3), and each question records the level of the
 * sentence it actually uses.
 */
function pool(level: Level, focus: GenFocus | undefined, ok: (s: GrammarSentence) => boolean): GrammarSentence[] {
  const all = SENTENCES.filter(ok);
  if (focus?.candidates) return focus.candidates(all);
  let out: GrammarSentence[] = [];
  for (const distance of [0, 1, 2]) {
    out = [...out, ...all.filter((s) => Math.abs(s.level - level) === distance)];
    if (out.length >= POOL_MIN) break;
  }
  return out;
}

/** A sentence with one word underlined. */
function underlined(s: GrammarSentence, index: number): string {
  return joinTokens(words(s).map((w, i) => (i === index ? `__${w}__` : w)));
}

/** The question's difficulty is the level of the sentence it is built from, whatever was asked for. */
const base = (typeId: GeneratedGpsType, s: GrammarSentence): Pick<ItemQuestion, 'format' | 'typeId' | 'difficulty' | 'marks' | 'sourceId'> => ({
  format: 'english',
  typeId,
  difficulty: s.level,
  marks: 1,
  sourceId: s.id,
});

/** Easy questions stick to the word classes met first. */
const EASY_CLASSES: Target[] = ['noun', 'verb', 'adj', 'adv', 'pron'];

/** A word "What is the word class of the underlined word?" may ask about at this level. */
const askableWord =
  (level: Level) =>
  ([w, tag]: [string, Tag]): boolean => {
    const target = targetOf(tag);
    return target !== null && !isPossessive(w) && !isParticle([w, tag]) && (level > 1 || EASY_CLASSES.includes(target));
  };

function wordClass(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  const atLevel = askableWord(level);
  // A topic practice underlines only words of its own classes.
  const askable = (t: [string, Tag]) => atLevel(t) && (!focus?.targets?.length || focus.targets.includes(targetOf(t[1])!));
  const candidates = pool(level, focus, (s) => s.tokens.some(askable));
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  const indexes = s.tokens.map((t, i) => (askable(t) ? i : -1)).filter((i) => i >= 0);
  const i = rng.pick(indexes);
  const target = targetOf(s.tokens[i][1])!;
  // A modal verb is also a verb: never offer both.
  const others = (Object.keys(LABEL) as Target[]).filter(
    (t) => t !== target && !(s.tokens[i][0].toLowerCase() === 'whose' && t === 'det') && !(target === 'modal' && t === 'verb') && !(target === 'verb' && t === 'modal'),
  );
  const { input, answer } = choices(rng, [LABEL[target]], rng.shuffle(others).slice(0, 3).map((t) => LABEL[t]));
  return {
    ...base('g-word-class', s),
    body: [{ b: 'text', text: `What is the word class of the underlined word?\n**${underlined(s, i)}**` }],
    input,
    answer,
    explain: `"${s.tokens[i][0]}" is ${withArticle(LABEL[target])} in this sentence.`,
  };
}

const NUMBER_WORDS = ['', 'the', 'the two', 'the three'];

const FIND_TARGETS: Target[] = ['noun', 'verb', 'adj', 'adv', 'prep', 'det', 'pron', 'conj'];

const hitsOf = (s: GrammarSentence, target: Target) =>
  s.tokens.map((t, i) => (targetOf(t[1]) === target ? i : -1)).filter((i) => i >= 0);

/** Whether "Tap every <word class> in this sentence" has one right answer in this sentence. */
const findWordOk =
  (target: Target) =>
  (s: GrammarSentence): boolean => {
    // Words tagged "other" (noun modifiers like "school" in "school gates", "not", "please",
    // question words, infinitive "to") could each be argued into some class, so "tap every …"
    // questions avoid sentences that have any.
    const risky =
      s.tokens.some(([, t]) => t === 'other') ||
      (target === 'verb' && s.tokens.some(([w, t]) => t === 'aux' || t === 'modal' || isContraction(w))) ||
      ((target === 'det' || target === 'pron') && hasPossessive(s)) ||
      ((target === 'adv' || target === 'prep') && s.tokens.some(isParticle)) ||
      (target === 'noun' && hasNounPair(s));
    const n = hitsOf(s, target).length;
    return n >= 1 && n <= 3 && !risky;
  };

function findWord(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  const target = rng.pick<Target>(focus?.targets?.length ? [...focus.targets] : FIND_TARGETS);
  const candidates = pool(level, focus, findWordOk(target));
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  const answerIdx = hitsOf(s, target);
  const n = answerIdx.length;
  const noun = n === 1 ? LABEL[target] : `${LABEL[target]}s`;
  return {
    ...base('g-find-word', s),
    body: [{ b: 'text', text: `Tap ${NUMBER_WORDS[n]} ${noun} in this sentence.` }],
    input: { kind: 'words', tokens: words(s), pick: n },
    answer: answerIdx.join(','),
    explain: `The ${noun}: ${answerIdx.map((i) => `"${s.tokens[i][0]}"`).join(', ')}.`,
  };
}

const TYPES = ['statement', 'question', 'command', 'exclamation'] as const;

function sentenceType(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  const kind = rng.pick(TYPES);
  const candidates = pool(level, focus, (s) => s.type === kind);
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  const options = [...TYPES];
  return {
    ...base('g-sentence-type', s),
    body: [{ b: 'text', text: `What type of sentence is this?\n**${text(s)}**` }],
    input: { kind: 'choice', options: [...options], pick: 1 },
    answer: String(options.indexOf(s.type)),
    explain: `It is ${withArticle(s.type)}.`,
  };
}

/** A sentence without its final punctuation mark. */
const unpunctuated = (s: GrammarSentence) => joinTokens(words(s).slice(0, -1));

function endPunctuation(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  // Only questions and exclamations: an exciting statement could fairly end with "!" too.
  const kind = rng.pick(['question', 'exclamation'] as const);
  const mark = kind === 'question' ? 'question mark' : 'exclamation mark';
  const candidates = pool(level, focus, (s) => s.type === kind);
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  if (rng.chance(0.5)) {
    // Which of four sentences needs the mark? The others are plain statements.
    const statements = SENTENCES.filter((x) => x.type === 'statement' && x.level <= Math.max(level, 2) && x.id !== s.id);
    if (statements.length < 3) return null;
    const { input, answer } = choices(rng, [unpunctuated(s)], rng.shuffle(statements).slice(0, 3).map(unpunctuated));
    return {
      ...base('g-end-punctuation', s),
      body: [{ b: 'text', text: `Which sentence should end with ${kind === 'question' ? 'a' : 'an'} **${mark}**?` }],
      input,
      answer,
      explain: `"${unpunctuated(s)}" is ${kind === 'question' ? 'a question' : 'an exclamation'}, so it ends with ${kind === 'question' ? 'a' : 'an'} ${mark}.`,
    };
  }
  const { input, answer } = choices(rng, [mark], ['full stop', 'question mark', 'exclamation mark'].filter((m) => m !== mark));
  return {
    ...base('g-end-punctuation', s),
    body: [{ b: 'text', text: `Which punctuation mark should end this sentence?\n**${unpunctuated(s)}**` }],
    input,
    answer,
    explain: `This sentence is ${kind === 'question' ? 'a question' : 'an exclamation'}, so it ends with ${kind === 'question' ? 'a' : 'an'} ${mark}.`,
  };
}

// TENSES has no "future": English has no future tense ("will" is a modal verb), so sentences
// about the future are never keyed with a tense.
const hasTense = (s: GrammarSentence): boolean => (TENSES as readonly string[]).includes(s.tense ?? '');

function tense(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  const wanted = focus?.tenses?.length ? focus.tenses : null;
  const candidates = pool(level, focus, (s) => hasTense(s) && (!wanted || wanted.includes(s.tense!)));
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  const { input, answer } = choices(rng, [s.tense!], rng.shuffle(TENSES.filter((t) => t !== s.tense)).slice(0, 3));
  const where = s.subordinateClause || s.relativeClause ? 'in the main clause of this sentence' : 'in this sentence';
  return {
    ...base('g-tense', s),
    body: [{ b: 'text', text: `Which tense is used ${where}?\n**${text(s)}**` }],
    input,
    answer,
    explain: `The main verb is in the ${s.tense}.`,
  };
}

/** Words tagged "other" that never belong to a noun phrase. */
const NOT_MODIFIERS = new Set(['not', 'please', 'to', "don't", 'what', 'how', 'where', 'why']);

/** Noun phrases elsewhere in the sentence: a noun with the determiners, adjectives and noun
 *  modifiers ("the school day") in front of it. */
function otherNounPhrases(s: GrammarSentence, avoid: Span): string[] {
  const out: string[] = [];
  const inPhrase = ([w, t]: [string, Tag]) => t === 'det' || t === 'adj' || (t === 'other' && !NOT_MODIFIERS.has(w.toLowerCase()));
  s.tokens.forEach(([, tag], i) => {
    if (tag !== 'noun' || (i >= avoid[0] && i < avoid[1])) return;
    if (s.tokens[i + 1]?.[1] === 'noun') return; // "football" in "football boots" is part of the next phrase
    let a = i;
    while (a > 0 && inPhrase(s.tokens[a - 1]) && !(a - 1 >= avoid[0] && a - 1 < avoid[1])) a--;
    out.push(spanText(s, [a, i + 1]));
  });
  return out;
}

/** Noun phrases other than the subject, offered as wrong answers. */
const subjectDistractors = (s: GrammarSentence): string[] =>
  [...new Set(otherNounPhrases(s, s.subject!))].filter((w) => w !== spanText(s, s.subject!));

const subjectOk = (s: GrammarSentence): boolean =>
  Boolean(s.subject) && s.type !== 'command' && subjectDistractors(s).length >= 2;

function subject(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  const candidates = pool(level, focus, subjectOk);
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  const right = spanText(s, s.subject!);
  const wrong = subjectDistractors(s).slice(0, 3);
  const { input, answer } = choices(rng, [right], wrong);
  // Every clause has a subject, so with two clauses the question names the main one.
  const twoClauses = Boolean(s.subordinateClause || s.relativeClause);
  const what = twoClauses ? 'the main clause in this sentence' : 'this sentence';
  return {
    ...base('g-subject', s),
    body: [{ b: 'text', text: `What is the subject of ${what}?\n**${text(s)}**` }],
    input,
    answer,
    explain: twoClauses
      ? `The subject of the main clause is "${right}": it is who or what the main clause is about.`
      : `The subject is "${right}": it is who or what the sentence is about.`,
  };
}

/** Word tokens of a span (punctuation inside it can't be tapped). */
const spanWords = (s: GrammarSentence, [a, b]: Span) =>
  Array.from({ length: b - a }, (_, k) => a + k).filter((i) => s.tokens[i][1] !== 'punct');

/** Tap every word of a span. */
function tapSpan(s: GrammarSentence, span: Span): Pick<ItemQuestion, 'input' | 'answer'> {
  const answer = spanWords(s, span);
  return { input: { kind: 'words', tokens: words(s), pick: answer.length }, answer: answer.join(',') };
}

// A relative clause is a kind of subordinate clause too, so "the subordinate clause" needs a
// sentence without one.
const hasSubordinate = (s: GrammarSentence): boolean => Boolean(s.subordinateClause) && !s.relativeClause;
const hasRelative = (s: GrammarSentence): boolean => Boolean(s.relativeClause);

function clauses(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  const variant = rng.pick(['subordinate', 'relative', 'which-relative'] as const);
  if (variant === 'which-relative') {
    const withRel = pool(level, focus, hasRelative);
    const without = SENTENCES.filter((s) => !s.relativeClause && !s.tokens.some(([w]) => ['who', 'which', 'that', 'whose'].includes(w.toLowerCase())));
    if (!withRel.length || without.length < 3) return null;
    const s = rng.pick(withRel);
    const { input, answer } = choices(rng, [text(s)], rng.shuffle(without).slice(0, 3).map(text));
    return {
      ...base('g-clauses', s),
      body: [{ b: 'text', text: 'Which sentence contains a **relative clause**?' }],
      input,
      answer,
      explain: `"${spanText(s, s.relativeClause!)}" is a relative clause.`,
    };
  }
  const candidates = pool(level, focus, variant === 'subordinate' ? hasSubordinate : hasRelative);
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  const span = (variant === 'subordinate' ? s.subordinateClause : s.relativeClause)!;
  return {
    ...base('g-clauses', s),
    body: [{ b: 'text', text: `Tap every word in the **${variant} clause**.` }],
    ...tapSpan(s, span),
    explain: `The ${variant} clause is "${spanText(s, span)}".`,
  };
}

/**
 * The main clause, tokens [start, end), when a sentence is one main clause and one subordinate
 * clause, the subordinate clause first (followed by its comma) or last. Otherwise null: a relative
 * clause, a second main clause after "and" or "but", a clause inside a clause (each part must
 * have exactly one verb, so "to" + verb counts as a second clause) or a comma inside the main
 * clause (a fronted adverbial, a name being spoken to) would let a pupil argue about which words
 * belong to it.
 */
export function mainClauseSpan(s: GrammarSentence): Span | null {
  const sub = s.subordinateClause;
  if (!sub || s.relativeClause || s.frontedAdverbial) return null;
  const [a, b] = sub;
  const end = s.tokens.length - 1; // the full stop, question mark or exclamation mark
  let span: Span;
  if (a === 0 && s.tokens[b]?.[0] === ',') span = [b + 1, end];
  else if (b === end && a > 0) span = [0, a];
  else return null;
  const main = s.tokens.slice(...span);
  const part = s.tokens.slice(a, b);
  const count = (tokens: [string, Tag][], tag: Tag) => tokens.filter(([, t]) => t === tag).length;
  const ok =
    main.length > 0 &&
    count(main, 'verb') === 1 &&
    count(part, 'verb') === 1 &&
    count(main, 'conj-sub') === 0 &&
    count(part, 'conj-sub') === 1 &&
    count(main, 'punct') === 0 &&
    count(part, 'punct') === 0;
  return ok ? span : null;
}

const mainClauseAskable = (s: GrammarSentence): boolean => mainClauseSpan(s) !== null;

function mainClause(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  const candidates = pool(level, focus, mainClauseAskable);
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  const span = mainClauseSpan(s)!;
  return {
    ...base('g-main-clause', s),
    body: [{ b: 'text', text: 'Tap every word of the **main clause**.' }],
    ...tapSpan(s, span),
    explain: `The main clause is "${spanText(s, span)}": it makes sense on its own. "${spanText(s, s.subordinateClause!)}" is the subordinate clause.`,
  };
}

function fronted(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  if (rng.chance(0.5)) {
    const candidates = pool(level, focus, (s) => Boolean(s.frontedAdverbial));
    // Distractors start with their subject, so none of them opens with an adverbial.
    const plainStart = SENTENCES.filter(
      (s) => !s.frontedAdverbial && s.subordinateClause?.[0] !== 0 && ['det', 'noun', 'pron'].includes(s.tokens[0][1]),
    );
    if (!candidates.length || plainStart.length < 3) return null;
    const s = rng.pick(candidates);
    const { input, answer } = choices(rng, [text(s)], rng.shuffle(plainStart).slice(0, 3).map(text));
    return {
      ...base('g-fronted', s),
      body: [{ b: 'text', text: 'Which sentence begins with a **fronted adverbial**?' }],
      input,
      answer,
      explain: `"${spanText(s, s.frontedAdverbial!)}" is a fronted adverbial, followed by a comma.`,
    };
  }
  const candidates = pool(level, focus, (s) => Boolean(s.frontedAdverbial));
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  const span = s.frontedAdverbial!;
  return {
    ...base('g-fronted', s),
    body: [{ b: 'text', text: 'Tap every word in the **fronted adverbial**.' }],
    ...tapSpan(s, span),
    explain: `The fronted adverbial is "${spanText(s, span)}".`,
  };
}

/**
 * Whether token j can sit in front of a noun inside an expanded noun phrase: an adjective, a noun
 * modifier ("football" in "the football pitch", tagged noun or other), an adverb in front of an
 * adjective ("very old") or "and"/a comma between two adjectives ("red and yellow").
 */
function premodifier(s: GrammarSentence, j: number): boolean {
  const [w, t] = s.tokens[j];
  const between = s.tokens[j - 1]?.[1] === 'adj' && s.tokens[j + 1]?.[1] === 'adj';
  return (
    t === 'adj' ||
    t === 'noun' ||
    (t === 'other' && !NOT_MODIFIERS.has(w.toLowerCase())) ||
    (t === 'adv' && s.tokens[j + 1]?.[1] === 'adj') ||
    ((t === 'conj-co' || w === ',') && between)
  );
}

/**
 * Expanded noun phrases outside `avoid`: a noun with at least one adjective or noun modifier in
 * front of it, and its determiner if it has one ("the football pitch", "heavy rain"). The
 * National Curriculum counts noun modifiers as expansions ("the strict maths teacher").
 */
function premodifiedNounPhrases(s: GrammarSentence, avoid: Span): Span[] {
  const inside = (i: number) => i >= avoid[0] && i < avoid[1];
  const out: Span[] = [];
  s.tokens.forEach(([, tag], i) => {
    if (tag !== 'noun' || inside(i) || s.tokens[i + 1]?.[1] === 'noun') return;
    let a = i;
    while (a > 0 && !inside(a - 1) && premodifier(s, a - 1)) a--;
    if (a === i) return; // a bare noun is not expanded
    if (a > 0 && !inside(a - 1) && s.tokens[a - 1][1] === 'det') a--;
    out.push([a, i + 1]);
  });
  return out;
}

/**
 * The screen says how many words to tap, so a sentence can only be used when no other expanded
 * noun phrase has as many words as the keyed one: in "The heavy rain had flooded the football
 * pitch." a pupil who taps "the football pitch" is right too.
 */
export function nounPhraseAskable(s: GrammarSentence): boolean {
  const span = s.expandedNounPhrase;
  if (!span) return false;
  const size = spanWords(s, span).length;
  return premodifiedNounPhrases(s, span).every((p) => spanWords(s, p).length !== size);
}

function nounPhrase(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  // The keyed phrase is the only expanded noun phrase with that many words, and the screen says
  // how many words to tap, so where the phrase ends is not left to guesswork.
  const candidates = pool(level, focus, nounPhraseAskable);
  if (!candidates.length) return null;
  const s = rng.pick(candidates);
  const span = s.expandedNounPhrase!;
  const start = span[0] === 0 ? 'This sentence starts with an' : 'This sentence contains an';
  return {
    ...base('g-noun-phrase', s),
    body: [{ b: 'text', text: `${start} **expanded noun phrase**. Tap every word in it.` }],
    ...tapSpan(s, span),
    explain: `The expanded noun phrase is "${spanText(s, span)}".`,
  };
}

function voice(rng: Rng, level: Level, focus?: GenFocus): ItemQuestion | null {
  const passive = pool(level, focus, (s) => s.voice === 'passive');
  const active = SENTENCES.filter((s) => s.voice === 'active' && s.type === 'statement');
  if (!passive.length || active.length < 3) return null;
  const s = rng.pick(passive);
  const { input, answer } = choices(rng, [text(s)], rng.shuffle(active).slice(0, 3).map(text));
  return {
    ...base('g-voice', s),
    body: [{ b: 'text', text: 'Which sentence is written in the **passive** voice?' }],
    input,
    answer,
    explain: `In "${text(s)}" the subject has the action done to it, so it is passive.`,
  };
}

export const GENERATORS: Record<GeneratedGpsType, (rng: Rng, level: Level, focus?: GenFocus) => ItemQuestion | null> = {
  'g-word-class': wordClass,
  'g-find-word': findWord,
  'g-sentence-type': sentenceType,
  'g-clauses': clauses,
  'g-main-clause': mainClause,
  'g-subject': subject,
  'g-fronted': fronted,
  'g-noun-phrase': nounPhrase,
  'g-tense': tense,
  'g-voice': voice,
  'g-end-punctuation': endPunctuation,
};

export const isGenerated = (type: string): type is GeneratedGpsType => type in GENERATORS;

/**
 * The sentences of exactly this level that each template, and each way a template can ask
 * ("g-find-word adj", "g-clauses relative"), is able to use. A level with fewer than POOL_MIN
 * borrows from the next level, so the tests check every level has enough of its own.
 */
export function sentencesFor(level: Level): Record<string, GrammarSentence[]> {
  const at = SENTENCES.filter((s) => s.level === level);
  const askable = askableWord(level);
  return {
    'g-word-class': at.filter((s) => s.tokens.some(askable)),
    ...Object.fromEntries(FIND_TARGETS.map((t) => [`g-find-word ${t}`, at.filter(findWordOk(t))])),
    ...Object.fromEntries(TYPES.map((k) => [`g-sentence-type ${k}`, at.filter((s) => s.type === k)])),
    'g-end-punctuation question': at.filter((s) => s.type === 'question'),
    'g-end-punctuation exclamation': at.filter((s) => s.type === 'exclamation'),
    'g-clauses subordinate': at.filter(hasSubordinate),
    'g-clauses relative': at.filter(hasRelative),
    'g-main-clause': at.filter(mainClauseAskable),
    'g-subject': at.filter(subjectOk),
    'g-fronted': at.filter((s) => Boolean(s.frontedAdverbial)),
    'g-noun-phrase': at.filter(nounPhraseAskable),
    'g-tense': at.filter(hasTense),
    'g-voice': at.filter((s) => s.voice === 'passive'),
  };
}
