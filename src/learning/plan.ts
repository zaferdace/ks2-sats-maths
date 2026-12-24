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
export function suggest(attempts: Attempt[], subject: Subject, day: number): Task[] {
  const past = attempts.filter(
    (a) => SUBJECT_OF[a.paper] === subject && a.completedAt != null && localDay(a.completedAt) < day,
  );
  const data = evidence(past, subject, day);
  const focus = data.levels.find((l) => catalogue(l.paper).includes(l.id) && (l.due || (l.score ?? 0) < 80));
  const order = [...papers[subject]].sort(
    (a, b) => data.rows.filter((r) => r.a.paper === a).length - data.rows.filter((r) => r.a.paper === b).length,
  );
  const paper = focus?.paper ?? order[0];
  const other = order.find((p) => p !== paper)!;
  return [
    focus ? { paper, mode: 'adaptive', skill: focus.id } : { paper, mode: 'checkup' },
    { paper: other, mode: data.rows.filter((r) => r.a.paper === other).length < 6 ? 'checkup' : 'adaptive' },
  ];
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
