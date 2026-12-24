import { PAPER_NAME } from '../gen/catalog';
import { SUBJECT_OF, type PaperKind, type Subject } from '../gen/types';
import { localDay } from '../stats/daily';
import type { Attempt, PathTask } from '../store/model';
import { catalogue, evidence } from './evidence';
import { skillName } from './mastery';
import { pathNames } from './path';

export const papers: Record<Subject, PaperKind[]> = {
  maths: ['arithmetic', 'reasoning'],
  english: ['gps', 'reading', 'spelling'],
};
export interface Task extends PathTask {
  paper: PaperKind;
}
export const describe = (t: Task) => PAPER_NAME[t.paper] + ' · ' + (t.skill ? skillName(t.skill) : pathNames[t.mode]);
export function choices(subject: Subject): Task[] {
  return papers[subject].flatMap((paper) => [
    ...(['adaptive', 'checkup', 'challenge'] as const).map((mode) => ({ paper, mode })),
    ...catalogue(paper).map((skill) => ({ paper, mode: 'adaptive' as const, skill })),
  ]);
}
export function matches(a: Attempt, t: Task) {
  return a.path?.mode === t.mode && a.path.skill === t.skill && a.paper === t.paper;
}
export function recommendations(attempts: Attempt[], subject: Subject, day: number) {
  // Include marked daily sections and today's papers. Keep both targets stable once work starts.
  const cutoff = attempts.reduce(
    (time, a) =>
      SUBJECT_OF[a.paper] === subject && a.path && a.completedAt != null && localDay(a.completedAt) === day
        ? Math.min(time, a.completedAt)
        : time,
    Infinity,
  );
  const data = evidence(attempts, subject, day, cutoff);
  const available = data.levels.filter((l) => catalogue(l.paper).includes(l.id));
  const plan: { task: Task; why: string }[] = [];
  for (const l of available) {
    if (plan.length === 2) break;
    if (l.band !== 'weak' && !(l.band === 'revision' && l.due) && !l.recallDue) continue;
    const mixed = l.checkMixed || l.recallDue;
    // A good focused score needs confirmation in context, not another identical drill.
    if (mixed && plan.some((r) => r.task.paper === l.paper && !r.task.skill)) continue;
    plan.push({
      task: { paper: l.paper, mode: 'adaptive', ...(mixed ? {} : { skill: l.id }) },
      why: (mixed ? 'Mixed check · ' + l.label : l.band === 'weak' ? 'Weak skill' : 'Review due') + ' · ' + l.why,
    });
  }
  // Use mixed practice to confirm learning. Sparse evidence gets a check, never a remedial set.
  const remaining = papers[subject]
    .filter((p) => !plan.some((r) => r.task.paper === p))
    .map((paper) => {
      const levels = available.filter((l) => l.paper === paper);
      const revision = levels.find((l) => l.band === 'revision');
      const known = levels.some((l) => l.band !== 'insufficient');
      const count = levels.reduce((n, l) => n + l.recent.length, 0);
      return { paper, revision, known, count };
    })
    .sort((a, b) => Number(!!b.revision) - Number(!!a.revision) || a.count - b.count);
  for (const { paper, known, revision } of remaining) {
    if (plan.length === 2) break;
    plan.push({
      task: { paper, mode: known ? 'adaptive' : 'checkup' },
      why: revision ? 'Needs revision · Mixed practice' : known ? 'Keep skills fresh' : 'Not enough data · Check first',
    });
  }
  return plan;
}

export function suggest(attempts: Attempt[], subject: Subject, day: number): Task[] {
  return recommendations(attempts, subject, day).map((r) => r.task);
}
// Versioned local calendar code, deliberately contains no pupil identifier or credentials.
export function codeFor(subject: Subject, day: number, tasks: Task[]) {
  const list = choices(subject);
  return [
    '1' + subject[0],
    day.toString(36),
    ...tasks.map((t) => list.findIndex((x) => x.paper === t.paper && t.mode === x.mode && x.skill === t.skill).toString(36)),
  ]
    .join('-')
    .toUpperCase();
}
export function decode(subject: Subject, day: number, code: string) {
  const list = choices(subject);
  const value = code.trim().toUpperCase();
  const pair = value
    .split('-')
    .slice(2)
    .map((s) => list[parseInt(s, 36)]);
  return pair.length === 2 && pair.every(Boolean) && pair[0] !== pair[1] && codeFor(subject, day, pair) === value
    ? pair
    : null;
}
