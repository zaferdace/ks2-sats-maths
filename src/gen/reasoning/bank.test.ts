// The real past-paper questions: each is well formed, answerable in the app and explained.
import { describe, expect, it } from 'vitest';
import { fromReasoningItem, REASONING_ITEMS } from './bank';
import { problems, solutionProblems } from './checks';
import { REASONING_BLUEPRINT } from './blueprint';
import { generateReasoningPaper } from './paper';
import { REASONING_TYPES } from './registry';

describe('past-paper reasoning questions', () => {
  it('have unique ids that match their source', () => {
    const ids = REASONING_ITEMS.map((it) => it.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const it of REASONING_ITEMS) {
      expect(it.id).toMatch(/^rp-20\d\d-[23]-\d\d[a-c]?$/);
      expect(it.id).toBe(`rp-${it.source.year}-${it.source.paper}-${it.source.question.padStart(/[a-c]$/.test(it.source.question) ? 3 : 2, '0')}`);
    }
  });

  it('belong to a question type that a slot with their marks can hold, so papers can use them', () => {
    const types = new Set(REASONING_TYPES.map((t) => t.id));
    for (const it of REASONING_ITEMS) {
      expect(types.has(it.typeId), `${it.id}: ${it.typeId}`).toBe(true);
      expect([1, 2]).toContain(it.marks);
      expect([1, 2, 3]).toContain(it.difficulty);
    }
    const reachable = REASONING_ITEMS.filter((it) => REASONING_BLUEPRINT.some((s) => s.marks === it.marks && s.options.some((o) => o.type === it.typeId)));
    // An item no slot can hold still appears in topic practice, so this is a share, not a rule.
    if (REASONING_ITEMS.length) expect(reachable.length / REASONING_ITEMS.length).toBeGreaterThan(0.6);
  });

  it('are answerable, marked right for the right answer, and explained', () => {
    const failures = REASONING_ITEMS.flatMap((it) => {
      const q = fromReasoningItem(it);
      return [...problems(q), ...solutionProblems(q)].map((p) => `${it.id}: ${p}`);
    });
    expect(failures.slice(0, 10)).toEqual([]);
  });

  it('a paper never repeats a question the pupil has seen, and stays 25 questions and 35 marks', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const paper = generateReasoningPaper(`BANK${i}`, { seen });
      expect(paper).toHaveLength(25);
      expect(paper.reduce((s, q) => s + q.marks, 0)).toBe(35);
      for (const q of paper) {
        if (!q.source) continue;
        expect(seen.has(q.sourceId!), `${q.sourceId} given twice`).toBe(false);
        seen.add(q.sourceId!);
      }
    }
  });
});
