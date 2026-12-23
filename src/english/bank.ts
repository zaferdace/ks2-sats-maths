// Loads every English content file that is bundled with the app.
import { topicOfType } from './topics';
import type { GpsItem, GrammarSentence, ReadingText, SpellingWord } from './types';

const files = import.meta.glob<{ default: unknown }>('./content/**/*.json', { eager: true });

const collect = <T>(pattern: RegExp): T[] =>
  Object.entries(files)
    .filter(([file]) => pattern.test(file))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, mod]) => mod.default as T);

export const SENTENCES: readonly GrammarSentence[] = collect<GrammarSentence[]>(/grammar-sentences.*\.json$/).flat();
/** The app writes "co-ordinating" as the National Curriculum does, but a child may type it without the hyphen. */
const withPlainSpelling = (it: GpsItem): GpsItem => {
  if (it.input.kind !== 'text') return it;
  const answer = it.answer as string[];
  const plain = answer.filter((a) => a.includes('co-ordinat')).map((a) => a.replaceAll('co-ordinat', 'coordinat'));
  return plain.length ? { ...it, answer: [...answer, ...plain] } : it;
};
/** Every ready-made item. One without a topic of its own takes the topic that owns its type (commas, prefixes...). */
export const GPS_ITEMS: readonly GpsItem[] = collect<GpsItem[]>(/gps-items.*\.json$/)
  .flat()
  .map((it) => {
    const topic = it.topic ?? topicOfType(it.type);
    return withPlainSpelling(topic && !it.topic ? { ...it, topic } : it);
  });
export const SPELLING_WORDS: readonly SpellingWord[] = collect<SpellingWord[]>(/spelling.*\.json$/).flat();
export const READING_TEXTS: readonly ReadingText[] = collect<ReadingText>(/reading\/.*\.json$/);

const TEXT_BY_ID = new Map(READING_TEXTS.map((t) => [t.id, t]));
export const readingText = (id: string): ReadingText | undefined => TEXT_BY_ID.get(id);
