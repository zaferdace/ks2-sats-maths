import { it, expect } from 'vitest';
import { REASONING_ITEMS, fromReasoningItem } from '../gen/reasoning/bank';
import { allowsMethod, emptyAnswer, markFor } from './answer';

const past = (id: string) => fromReasoningItem(REASONING_ITEMS.find((x) => x.id === 'rp-' + id)!);
it('awards one for a single missed or extra tick only on the five two-mark papers', () => {
  for (const id of ['2024-2-16', '2025-2-13', '2025-2-18', '2025-3-10', '2026-3-17']) {
    const q = past(id);
    const key = q.answer.split(',').map((t) => t === '1');
    for (let mask = 0; mask < 2 ** key.length; mask++) {
      const tf = key.map((_, i) => Boolean(mask & (1 << i)));
      const correctTicks = tf.filter((t, i) => t && key[i]).length;
      const errors = tf.filter((t, i) => t && !key[i]).length;
      const need = key.filter(Boolean).length;
      const answer = { ...emptyAnswer(), tf };
      expect(markFor(q, answer)).toBe(Math.max(0, 2 - (need - correctTicks) - errors));
      expect(markFor({ ...q, sourceId: undefined }, answer)).toBe(correctTicks === need && !errors ? 2 : 0);
    }
  }
});
it('uses the paper rules for distinct numbers and correct boxes, without replacing method marking', () => {
  for (const id of [
    '2024-2-24',
    '2024-2-25',
    '2024-3-11',
    '2024-3-19',
    '2026-2-12',
    '2026-2-15',
    '2026-3-16',
  ]) {
    const q = past(id);
    expect(allowsMethod(q)).toBe(false);
    const boxes = q.answer.split(';').map((x) => x.split('/')[0]);
    for (let n = 0; n <= boxes.length; n++)
      expect(markFor(q, { ...emptyAnswer(), boxes: boxes.slice(0, boxes.length - n) })).toBe(
        Math.max(0, 2 - n),
      );
  }
  const q = past('2024-2-24');
  expect(markFor(q, { ...emptyAnswer(), boxes: ['64', '64', '100', '40'] })).toBe(1);
  expect(markFor(q, { ...emptyAnswer(), boxes: ['64', '64', '40', '40'] })).toBe(0);
  expect(allowsMethod(past('2024-2-20'))).toBe(true);
  expect(markFor(past('2024-2-20'), { ...emptyAnswer(), boxes: ['5', '15'] })).toBe(0);
});
