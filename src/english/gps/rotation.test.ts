import { describe, expect, it } from "vitest";
import { createAttempt } from "../../store/model";
import { GPS_ITEMS } from "../bank";
import { englishHistory, type History } from "../history";
import { buildGpsPaper, buildGpsPractice, fromGpsItem } from "./paper";

describe("English question rotation", () => {
  it.each(["g-pronouns", "g-prepositions", "g-determiners", "g-tense", "g-subjunctive", "g-active-passive"])(
    "gives five fresh sets of %s even when every answer was wrong", type => {
      const history: History = new Map();
      for (let n = 1; n <= 5; n++) {
        const questions = buildGpsPractice("REPEAT", [type], "mixed", history);
        expect(questions).toHaveLength(10);
        for (const q of questions) {
          expect(history.has(q.sourceId!)).toBe(false);
          history.set(q.sourceId!, { times: 1, last: n, lastCorrect: false });
        }
      }
    },
  );

  it("keeps saved answers and avoids the old possessive pronoun question", () => {
    const question = fromGpsItem(GPS_ITEMS.find(i => i.id === "gi-pronouns-025")!);
    const saved = createAttempt("child", "practice", "OLDSET", [question], 1, "old", "gps");
    saved.answers[0] = { whole: "", num: "", den: "", sel: [0, 1] };
    saved.marks[0] = 0;
    saved.markedAt[0] = 2;
    const before = JSON.stringify(saved);
    const history = englishHistory([saved]);
    expect(history.get(question.sourceId!)?.lastCorrect).toBe(false);
    for (let i = 0; i < 12; i++) {
      const next = buildGpsPractice(String(i), ["g-pronouns"], 3, history);
      expect(next.map(q => q.sourceId)).not.toContain(question.sourceId);
    }
    expect(JSON.stringify(saved)).toBe(before);
  });

  it("rotates generated and ready-made questions across full papers", () => {
    const first = buildGpsPaper("PAPER1", "mixed", new Map());
    const seen: History = new Map(first.map(q => [q.sourceId!, {times: 1, last: 1, lastCorrect: false}]));
    const next = buildGpsPaper("PAPER1", "mixed", seen);
    expect(next).toHaveLength(50);
    expect(next.filter(q => seen.has(q.sourceId!))).toEqual([]);
  });

  it("recycles the oldest first once all examples have been used", () => {
    const bank = GPS_ITEMS.filter(i => i.type === "g-pronouns");
    const seen: History = new Map(bank.map((q, i) => [q.id, {times: 1, last: i, lastCorrect: false}]));
    const next = buildGpsPractice("OLDEST", ["g-pronouns"], "mixed", seen);
    expect(next.map(q => q.sourceId)).toEqual(bank.slice(0, 10).map(i => i.id));
  });
});
