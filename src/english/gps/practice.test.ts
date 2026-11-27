import { describe, expect, it } from 'vitest';
import { SENTENCES } from '../bank';
import { GPS_ITEMS } from '../bank';
import { GRAMMAR_TOPICS, grammarTopic } from '../topics';
import { buildGpsPractice } from './paper';

const empty = new Map();
const sentence = (id: string | undefined) => SENTENCES.find((s) => s.id === id);

describe('a grammar topic practice', () => {
  it('asks tense questions only in the topic\'s tenses', () => {
    for (const id of ['present-perfect', 'past-progressive', 'simple-past'] as const) {
      const topic = grammarTopic(id)!;
      for (let n = 0; n < 20; n++) {
        const qs = buildGpsPractice(`T${id}${n}`, ['g-tense'], 'mixed', empty, 10, id);
        expect(qs.length).toBeGreaterThan(0);
        for (const q of qs) {
          expect(q.typeId).toBe('g-tense');
          expect(topic.tenses).toContain(sentence(q.sourceId)?.tense);
        }
      }
    }
  });

  it('asks find-the-word questions only about the topic\'s word class', () => {
    for (const [id, label] of [
      ['determiners', 'determiner'],
      ['prepositions', 'preposition'],
      ['conjunctions', 'conjunction'],
    ] as const) {
      const qs = buildGpsPractice(`W${id}`, ['g-find-word'], 'mixed', empty, 10, id);
      expect(qs.length).toBeGreaterThan(0);
      for (const q of qs) {
        const text = q.body[0].b === 'text' ? q.body[0].text : '';
        expect(text).toMatch(new RegExp(`${label}s? in this sentence`));
      }
    }
  });

  it('drops a type with nothing for the topic and fills the set from the others', () => {
    // Nothing is tagged for a made-up combination, so only the generated tense questions remain.
    const qs = buildGpsPractice('D1', ['g-verb-forms', 'g-tense'], 'mixed', empty, 10, 'past-perfect');
    expect(qs.length).toBe(10);
    expect(qs.every((q) => q.typeId === 'g-tense' || sentence(q.sourceId) === undefined)).toBe(true);
  });

  it('never repeats a sentence or item within one set', () => {
    const qs = buildGpsPractice('R1', ['g-tense', 'g-find-word'], 'mixed', empty, 10, 'simple-present');
    const ids = qs.map((q) => q.sourceId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it.each(GRAMMAR_TOPICS.map((t) => [t.id, t] as const))('%s: ten questions, each of the topic\'s own types and items', (id, topic) => {
    const items = new Map(GPS_ITEMS.map((it) => [it.id, it]));
    const seenTypes = new Set<string>();
    for (let n = 0; n < 12; n++) {
      for (const level of ['mixed', 1, 3] as const) {
        const qs = buildGpsPractice(`A${id}${n}`, topic.typeIds, level, empty, 10, id);
        expect(qs.length, `${id} ${level}`).toBe(10);
        for (const q of qs) {
          expect(topic.typeIds).toContain(q.typeId);
          seenTypes.add(q.typeId);
          const item = items.get(q.sourceId ?? '');
          if (item) expect(item.topic, item.id).toBe(id);
        }
      }
    }
    // Every type the topic lists really turns up.
    expect([...seenTypes].sort()).toEqual([...topic.typeIds].sort());
  });

  it('underlines only the topic\'s word classes in word-class questions', () => {
    for (let n = 0; n < 30; n++) {
      for (const q of buildGpsPractice(`C${n}`, ['g-word-class'], 'mixed', empty, 10, 'nouns-adjectives')) {
        expect(['noun', 'adjective']).toContain(q.input.kind === 'choice' ? q.input.options[Number(q.answer)] : '');
      }
    }
  });
});
