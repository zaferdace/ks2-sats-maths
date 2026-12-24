import { awaitingMark, formNote, isBlank, maxMarks } from '../answer/answer';
import { READING_TEXTS } from '../english/bank';
import { readingTypeId } from '../english/catalog';
import { ALL_TYPES, typeInfo } from '../gen/catalog';
import { isItem, SUBJECT_OF, type AnyQuestion, type PaperKind, type Subject } from '../gen/types';
import { localDay } from '../stats/daily';
import { support } from '../stats/insights';
import { mockIssue } from '../stats/parent';
import type { Attempt } from '../store/model';
import { skillName, skillOf, skills } from './mastery';
import { senseCheck } from './reasoningSignals';

export const skillId = (q: AnyQuestion) =>
  isItem(q) && q.format === 'english' && q.typeId.startsWith('g-') ? skillOf(q) : q.typeId;
export const skillPaper = (id: string) => typeInfo(id)?.paper ?? (skills.includes(id) ? 'gps' : undefined);
const automaticReading = new Set(
  READING_TEXTS.flatMap((t) => t.questions.filter((q) => q.kind !== 'self').map((q) => readingTypeId(q.domain))),
);
export const catalogue = (paper: PaperKind) =>
  paper === 'gps'
    ? skills
    : ALL_TYPES.filter(
        (t) => t.paper === paper && t.id !== 'r-explain' && (paper !== 'reading' || automaticReading.has(t.id)),
      ).map((t) => t.id);
export const causes = [
  'I misread it',
  'I mixed up two ideas',
  'Calculation slip',
  'I ran out of time',
  'I need the rule',
] as const;
export function facet(q: AnyQuestion) {
  if (!isItem(q)) {
    if (q.parts.some((p) => p.t === 'box')) return 'Missing number';
    if (q.parts.some((p) => p.t === 'frac' && p.w)) return 'Mixed numbers';
    const fractions = q.parts.filter((p) => p.t === 'frac');
    if (fractions.length > 1) return fractions[0].d === fractions[1].d ? 'Same denominators' : 'Different denominators';
    if (q.parts.some((p) => p.t === 'num' && p.v.includes('.'))) return 'Decimal calculation';
    if (q.parts.some((p) => p.t === 'pow')) return 'Powers';
    return (
      ['', 'Foundation', 'Standard', 'Stretch'][q.difficulty] +
      ' · ' +
      (q.kind === 'frac' ? 'Fraction answer' : 'Number answer')
    );
  }
  if (q.percentChange) return 'Percentage ' + q.percentChange;
  const plan = q.plan;
  if (plan?.kind === 'duration') return plan.back ? 'Count back in time' : 'Count forward in time';
  if (plan?.kind === 'elapsed') return 'Elapsed time';
  if (plan?.kind === 'area') return 'Area of a ' + plan.shape;
  if (plan?.kind === 'decimal') return plan.op === '+' ? 'Decimal addition' : 'Decimal subtraction';
  if (plan?.kind === 'prices') return 'Compare costs';
  if (plan?.kind === 'groups') return 'Equal groups';
  if (plan?.kind === 'chain') return 'Inverse steps';
  if (skillId(q) === 'g-prepositions') {
    const n = Number(q.sourceId?.match(/^gi-prepositions-(\d+)$/)?.[1]);
    if ([3, 4, 5, 6, 9, 13, 15, 16, 25].includes(n)) return 'Time';
    if ([11, 12, 17, 24].includes(n)) return 'Place';
    if ([14, 18].includes(n)) return 'Movement';
    if ([19, 23].includes(n)) return 'Preposition or conjunction';
    if (n === 20) return 'Preposition or adverb';
  }
  return (
    (
      {
        choice: 'Choose',
        words: 'Find in context',
        text: 'Write',
        tf: 'True or false',
        gap: 'Fill the gap',
        number: 'Calculate',
        fraction: 'Fraction answer',
        order: 'Order',
        self: 'Explain',
      } as Record<string, string>
    )[q.input.kind] ?? 'Apply'
  );
}
function reason(a: Attempt, i: number) {
  const q = a.questions[i],
    ans = a.answers[i],
    reported = a.reflections?.[i];
  if (reported && causes.some((x) => x === reported)) return reported + ' · pupil';
  if (a.late?.[i]) return 'Edited after time';
  if (isBlank(ans)) return 'Unanswered';
  if (formNote(q, ans)) return 'Answer format';
  if (isItem(q) && q.format === 'reasoning' && senseCheck(q, ans)) return 'Check units or scale';
  if (ans?.methodMark) return 'Method mark awarded';
  if (a.marks[i]) return 'Partial credit';
  return 'Review together';
}

export const bands = {
  weak: 'Weak skills',
  revision: 'Needs revision',
  insufficient: 'Not enough data',
  mastered: 'Mastered',
  fullyMastered: 'Fully Mastered',
} as const;
export type Band = keyof typeof bands;

// Keep the score independent of the label. Review the skill after a month of inactivity.
function classify(count: number, age: number, risk: number, score: number | null, criteria: boolean[]): Band {
  if (count < 3) return 'insufficient';
  if (age >= 30) return 'revision';
  if (risk > 0) return 'weak';
  if (score == null || score < 80 || !criteria.slice(0, 3).every(Boolean)) return 'revision';
  return criteria.every(Boolean) ? 'fullyMastered' : 'mastered';
}

function weakness(sample: { correct: boolean }[]) {
  const misses = sample.filter((r) => !r.correct).length;
  // Discount small samples when choosing between two confirmed weaknesses.
  return sample.length >= 3 && misses >= 2 && misses / sample.length > 0.2 ? misses / (sample.length + 4) : 0;
}

export function evidence(attempts: Attempt[], subject: Subject, today: number, before = Infinity) {
  const rows = attempts
    .filter((a) => SUBJECT_OF[a.paper] === subject && !a.detective)
    .flatMap((a) => {
      const issue = mockIssue(a);
      return a.questions.flatMap((q, i) => {
        const at = a.markedAt[i],
          answer = a.answers[i];
        if (at == null || at >= before || a.marks[i] == null || awaitingMark(q, answer)) return [];
        const id = skillId(q),
          correct = a.marks[i] === maxMarks(q),
          day = localDay(at);
        const independent =
          (!isItem(q) || q.input.kind !== 'self') &&
          support(a, i, issue) === 'Solo' &&
          !a.hintLevels?.[i] &&
          !isBlank(answer) &&
          !answer?.accepted;
        const mixed = a.mode !== 'practice' || !!a.smart || !!a.mission || (!!a.path && !a.path.skill);
        const source = isItem(q) ? (q.sourceId ?? JSON.stringify(q.body)) : JSON.stringify(q.parts);
        return [
          { id, i, at, day, a, q, correct, source, independent, mixed, mock: !issue, reason: correct ? '' : reason(a, i) },
        ];
      });
    })
    .sort((a, b) => a.at - b.at || a.i - b.i);
  const groups = new Map<string, typeof rows>();
  for (const r of rows) {
    const list = groups.get(r.id) ?? [];
    list.push(r);
    groups.set(r.id, list);
  }
  const levels = [...groups]
    .map(([id, all]) => {
      const independent = all.filter((r) => r.independent);
      // A repeated item contributes only its most recent independent response.
      const window = independent.slice(-20);
      const latest = new Map(window.map((r) => [r.source, r]));
      const recent = window.filter((r) => latest.get(r.source) === r);
      const hits = recent.filter((r) => r.correct);
      const rate = recent.length ? Math.round((100 * hits.length) / recent.length) : 0;
      const mixed = recent.filter((r) => r.mixed);
      const first = independent[0]?.day;
      const delayed = hits.some(
        (r) => r.day >= first + 7 && r.mixed && independent.some((old) => old.day <= r.day - 7 && old.source !== r.source),
      );
      const criteria = [
        new Set(hits.map((r) => r.source)).size >= 3,
        recent.length >= 5 && rate >= 80,
        mixed.length >= 3 && mixed.filter((r) => r.correct).length / mixed.length >= 0.8,
        delayed,
        hits.some((r) => r.mock),
      ];
      // A single perfect answer never establishes mastery. Every milestone requires solo evidence.
      const score = recent.length
        ? Math.round(rate * 0.4 * Math.min(recent.length / 5, 1)) + criteria.filter(Boolean).length * 12
        : null;
      const last = recent.at(-1);
      const age = last ? today - last.day : Infinity;
      const due = age >= (delayed ? 30 : 7);
      const overallRisk = weakness(recent),
        mixedRisk = mixed.length && today - mixed[mixed.length - 1].day < 30 ? weakness(mixed) : 0;
      const risk = Math.max(overallRisk, mixedRisk);
      const band = classify(recent.length, age, risk, score, criteria);
      const recallDue = band === 'mastered' && !delayed && today - first >= 7;
      const sample = mixedRisk > overallRisk ? mixed : recent;
      const basis =
        sample.filter((r) => r.correct).length +
        '/' +
        sample.length +
        (sample === mixed ? ' in mixed sets' : ' independently');
      function nextStep() {
        if (band === 'insufficient') return recent.length + ' of 3 different questions answered independently';
        if (band === 'weak') return basis;
        if (band === 'fullyMastered') return 'All five milestones achieved';
        if (band === 'mastered') {
          if (!delayed)
            return recallDue
              ? 'Try a different question in a mixed set now'
              : 'Try a different question in a mixed set a week after your first answer';
          return 'Answer correctly in an eligible mock to earn the trophy';
        }
        if (due) return age + ' days since last independent answer';
        if (!criteria[1]) return basis + ' · Build consistency';
        if (!criteria[2]) return 'Check in a mixed set';
        return 'Check again after a week';
      }
      const facets = [...new Set(all.map((r) => facet(r.q)))].map((name) => {
        const part = recent.filter((r) => facet(r.q) === name);
        return { name, total: part.length, hits: part.filter((r) => r.correct).length };
      });
      return {
        id,
        label: skillName(id),
        paper: all[0].a.paper,
        score,
        band,
        why: nextStep(),
        recallDue,
        risk,
        checkMixed: mixedRisk > 0 && rate >= 80,
        rate,
        criteria,
        due,
        facets,
        all,
        recent,
        last,
        first,
      };
    })
    .sort(
      (a, b) =>
        Object.keys(bands).indexOf(a.band) - Object.keys(bands).indexOf(b.band) ||
        b.risk - a.risk ||
        Number(b.due) - Number(a.due) ||
        (a.score ?? 0) - (b.score ?? 0) ||
        a.id.localeCompare(b.id),
    );
  const mistakes = rows.filter((r) => !r.correct && today - r.day < 30).reverse();
  const trouble = [...new Set(mistakes.map((r) => r.reason))]
    .map((label) => ({ label, items: mistakes.filter((r) => r.reason === label) }))
    .sort((a, b) => b.items.length - a.items.length);
  let run = 0,
    best = 0;
  for (const r of rows) {
    run = r.independent && r.correct ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const days = new Set(rows.filter((r) => r.independent).map((r) => r.day));
  const full = attempts.filter((a) => SUBJECT_OF[a.paper] === subject && a.completedAt && !a.together);
  const badges = [
    {
      icon: '⚡',
      label: subject === 'maths' ? 'Arithmetic ace' : 'Grammar detective',
      goal: subject === 'maths' ? '35/40 in a timed arithmetic mock' : '45/50 in a timed grammar mock',
      earned: full.some(
        (a) =>
          a.paper === (subject === 'maths' ? 'arithmetic' : 'gps') &&
          !mockIssue(a) &&
          a.marks.reduce<number>((n, m) => n + (m ?? 0), 0) >= (subject === 'maths' ? 35 : 45),
      ),
    },
    { icon: '🎯', label: 'Precision', goal: '20 independent correct answers in a row', earned: best >= 20 },
    {
      icon: '💡',
      label: 'Flying solo',
      goal: 'Perfect set of 10+ without help',
      earned: full.some(
        (a) =>
          a.questions.length >= 10 &&
          a.questions.every((q, i) => support(a, i) === 'Solo' && !a.answers[i]?.accepted && a.marks[i] === maxMarks(q)),
      ),
    },
    {
      icon: '🔥',
      label: 'Consistency',
      goal: 'Practise independently on 7 consecutive days',
      earned: [...days].some((d) => Array.from({ length: 7 }, (_, i) => days.has(d - i)).every(Boolean)),
    },
    {
      icon: '🏆',
      label: 'Comeback',
      goal: 'From 2 misses in the first 3 to 5 correct in a row on one skill',
      earned: levels.some((t) => {
        const solo = t.all.filter((r) => r.independent);
        return (
          solo.length >= 8 &&
          solo.slice(0, 3).filter((r) => !r.correct).length >= 2 &&
          solo.slice(7).some((_, i) => solo.slice(i + 3, i + 8).every((r) => r.correct))
        );
      }),
    },
    {
      icon: '🚀',
      label: 'Challenge star',
      goal: 'Finish a challenge with at least 8 of 10 correct',
      earned: full.some(
        (a) => a.path?.mode === 'challenge' && a.questions.filter((q, i) => a.marks[i] === maxMarks(q)).length >= 8,
      ),
    },
  ];
  return { levels, rows, trouble, badges };
}
export type Evidence = ReturnType<typeof evidence>;
export function ranking(data: Evidence, paper: PaperKind, diagnostic = false) {
  const ids = catalogue(paper);
  function weight(t: Evidence['levels'][number], index: number) {
    if (diagnostic) return t.recent.length + Math.min(t.all.length, 999) / 1000;
    if (t.band === 'weak' || (t.band === 'revision' && t.due)) return index / data.levels.length;
    if (t.recallDue) return 1;
    if (t.band === 'revision') return 1 + (index + 1) / (data.levels.length + 1);
    if (t.band === 'insufficient') return 2;
    return t.band === 'mastered' ? 3 : 4;
  }
  const weights = new Map(data.levels.map((t, i) => [t.id, weight(t, i)]));
  const fallback = diagnostic ? 0 : 2;
  return ids.slice().sort((a, b) => (weights.get(a) ?? fallback) - (weights.get(b) ?? fallback));
}
