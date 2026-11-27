// Grammar topics the pupil can learn and practise one at a time (the English "Topics" screen).
// The explanations live in content/grammar-topics.json; this module says what each topic
// practises: which question types, and which tenses or word classes within those types.
import punctuationJson from './content/grammar-topics-punctuation.json';
import vocabularyJson from './content/grammar-topics-vocabulary.json';
import wordsJson from './content/grammar-topics-words.json';
import topicsJson from './content/grammar-topics.json';
import { GRAMMAR_TOPIC_IDS, type GpsItemType, type GrammarTopicId, type Tense } from './types';

export type TopicGroup = 'tenses' | 'verbs' | 'word-classes' | 'sentences' | 'punctuation' | 'vocabulary' | 'style';

export const TOPIC_GROUPS: Record<TopicGroup, string> = {
  tenses: 'Tenses',
  verbs: 'Verbs: voice, modals and the subjunctive',
  'word-classes': 'Word classes',
  sentences: 'Sentences and clauses',
  punctuation: 'Punctuation',
  vocabulary: 'Vocabulary',
  style: 'Formal and Standard English',
};

/** One block of a topic's explanation, shown in order on the topic screen. */
export interface LearnBlock {
  heading: string;
  /** Markup: **bold**, __underline__, \n for a new line. Plain, short sentences for a 10-year-old. */
  text: string;
  /** Example sentences, shown one per line; the key words in **bold**. */
  examples?: string[];
}

export interface GrammarTopic {
  id: GrammarTopicId;
  title: string;
  group: TopicGroup;
  /** One line under the title: what the topic is, in the pupil's words. */
  blurb: string;
  /** Question types a practice draws from (ready-made items need `topic` set to this id). */
  typeIds: string[];
  /** For g-tense questions: only sentences in these tenses. */
  tenses?: Tense[];
  /** For g-find-word and g-word-class questions: only these word classes. */
  targets?: ('noun' | 'adj' | 'adv' | 'pron' | 'det' | 'prep' | 'conj' | 'modal')[];
  /** Ready-made items of these types all belong to this topic, without being tagged one by one. */
  ownTypes?: GpsItemType[];
  /** How the real test asks about it: one or two sentences. */
  inTheTest: string;
  learn: LearnBlock[];
  /** Where the explanation's facts come from (shown small at the bottom). */
  sources?: string[];
}

const ORDER = new Map<string, number>(GRAMMAR_TOPIC_IDS.map((id, i) => [id, i]));

/** Every topic, in GRAMMAR_TOPIC_IDS order, whichever content file it is written in. */
export const GRAMMAR_TOPICS: readonly GrammarTopic[] = ([...topicsJson, ...wordsJson, ...punctuationJson, ...vocabularyJson] as GrammarTopic[]).sort(
  (a, b) => (ORDER.get(a.id) ?? 99) - (ORDER.get(b.id) ?? 99),
);

const TYPE_OWNER = new Map<string, GrammarTopicId>(GRAMMAR_TOPICS.flatMap((t) => (t.ownTypes ?? []).map((type) => [type, t.id] as const)));
/** The topic that takes every ready-made item of this type, if one does. */
export const topicOfType = (type: string): GrammarTopicId | undefined => TYPE_OWNER.get(type);

const BY_ID = new Map(GRAMMAR_TOPICS.map((t) => [t.id, t]));
export const grammarTopic = (id: string): GrammarTopic | undefined => BY_ID.get(id as GrammarTopicId);

/** Every topic is listed once, in GRAMMAR_TOPIC_IDS order (checked by the tests). */
export const isTopicId = (id: string): id is GrammarTopicId => (GRAMMAR_TOPIC_IDS as readonly string[]).includes(id);
