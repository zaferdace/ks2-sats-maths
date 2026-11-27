import { createRng } from '../rng';
import type { ItemQuestion } from '../types';
import { fromReasoningItem, REASONING_ITEMS } from './bank';
import { REASONING_BLUEPRINT } from './blueprint';
import { getReasoningType } from './registry';

/** A question's content (text, figures and options), used to spot repeats inside one paper. */
export const reasoningKey = (q: ItemQuestion): string =>
  [...q.body.map((b) => (b.b === 'text' ? b.text : JSON.stringify(b))), JSON.stringify(q.input)].join('|');

/** About one slot in four takes a real past-paper question, while the pupil has unseen ones. */
const REAL_SHARE = 0.25;

export interface ReasoningPaperOptions {
  /** Bank questions the pupil has already had: they are not given again in a paper. */
  seen?: ReadonlySet<string>;
}

/**
 * Builds a reasoning paper (Paper 2 or 3). The same code (and the same seen questions) always gives
 * the same paper. A slot prefers a question type not used earlier in the paper, so one paper covers
 * more topics. Some slots take a real past-paper question of one of the slot's types and marks.
 */
export function generateReasoningPaper(code: string, options: ReasoningPaperOptions = {}): ItemQuestion[] {
  const usedTypes = new Set<string>();
  const seen = new Set<string>();
  const usedItems = new Set<string>(options.seen);
  return REASONING_BLUEPRINT.map((slot, i) => {
    const pick = createRng(`R${code}#${i + 1}#real`);
    if (pick.chance(REAL_SHARE)) {
      const types = new Set(slot.options.map((o) => o.type));
      const pool = REASONING_ITEMS.filter((it) => it.marks === slot.marks && types.has(it.typeId) && !usedItems.has(it.id) && !usedTypes.has(it.typeId));
      if (pool.length) {
        const q = fromReasoningItem(pick.pick(pool));
        usedItems.add(q.sourceId!);
        usedTypes.add(q.typeId);
        seen.add(reasoningKey(q));
        return q;
      }
    }
    let fallback: ItemQuestion | null = null;
    for (let reroll = 0; reroll < 60; reroll++) {
      const rng = createRng(`R${code}#${i + 1}#${reroll}`);
      const option = rng.pick(slot.options);
      const difficulty = rng.pick(option.d);
      const draft = getReasoningType(option.type).generate(rng, difficulty);
      const q: ItemQuestion = { format: 'reasoning', typeId: option.type, difficulty, marks: slot.marks, ...draft };
      const key = reasoningKey(q);
      if (seen.has(key)) continue;
      if (usedTypes.has(q.typeId)) {
        fallback ??= q;
        continue;
      }
      usedTypes.add(q.typeId);
      seen.add(key);
      return q;
    }
    if (!fallback) throw new Error(`Could not build slot ${i + 1} of reasoning paper ${code}`);
    seen.add(reasoningKey(fallback));
    return fallback;
  });
}
