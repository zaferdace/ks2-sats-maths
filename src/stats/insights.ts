import { isBlank } from '../answer/answer';
import { PAPER_NAME } from '../gen/catalog';
import { isItem } from '../gen/types';
import { skillName, skillOf } from '../learning/mastery';
import { percent } from '../report/levels';
import { hintsAllowed, isMock, type Attempt } from '../store/model';
import { mockIssue } from './parent';
import { collectRecords, collectSessions, type QuestionRecord } from './stats';

export function sinceDay(now: number, days: number) {
  const date = new Date(now);
  date.setHours(0, 0, 0, 0);
  return days ? date.setDate(date.getDate() - days + 1) : 0;
}

export function support(a: Attempt, i: number, issue = mockIssue(a)) {
  if (a.together) return 'Together';
  if (a.followUp?.includes(i)||a.topic === 'Retry mistakes') return 'Retry';
  if (isMock(a) && issue) return 'Other';
  if (!hintsAllowed(a)) return 'Solo';
  const level = a.hintLevels?.[i];
  return level == null ? 'Unknown' : level ? 'Hint' : 'Solo';
}

function category(a: Attempt, issue: string | undefined) {
  if (a.together) return 'Worked together';
  if (isMock(a)) return issue ? 'Other mocks' : a.timeLimitMs ? 'Timed mocks' : 'Spelling mocks';
  if (a.path) return {adaptive:'Adaptive practice',checkup:'Skill check',challenge:'Challenge round'}[a.path.mode];
  return a.mode === 'practice' ? 'Topic practice' : a.mode === 'daily' ? 'Daily papers' : 'Untimed papers';
}

export function insights(attempts: Attempt[], since = 0) {
  const papers = new Map(attempts.map((a) => [a.id, a]));
  const issues = new Map(attempts.map((a) => [a.id, mockIssue(a)]));
  const records = collectRecords(attempts).filter((r) => r.at >= since);
  const topics = new Map<
    string,
    { id: string; label: string; solo: QuestionRecord[]; hint: QuestionRecord[]; example: QuestionRecord }
  >();
  const counts = new Map<string, { score: number; total: number; count: number }>();
  let unknown = 0,
    manual = 0,
    blank = 0;
  for (const r of records) {
    const a = papers.get(r.attemptId)!;
    const group = category(a, issues.get(a.id));
    const row = counts.get(group) ?? { score: 0, total: 0, count: 0 };
    row.score += r.marks;
    row.total += r.max;
    row.count++;
    counts.set(group, row);
    const ans = a.answers[r.index];
    if (ans?.accepted || ans?.methodMark) manual++;
    if (isBlank(ans)) {
      blank++;
      continue;
    }
    const kind = support(a, r.index, issues.get(a.id));
    if (kind === 'Unknown') unknown++;
    if (kind !== 'Solo' && kind !== 'Hint') continue;
    const q = a.questions[r.index];
    const id = a.paper === 'gps' && isItem(q) ? skillOf(q) : r.typeId;
    const topic = topics.get(id) ?? { id, label: skillName(id), solo: [], hint: [], example: r };
    topic[kind === 'Solo' ? 'solo' : 'hint'].push(r);
    if (!r.correct || kind === 'Hint') topic.example = r;
    topics.set(id, topic);
  }
  const skills = [...topics.values()]
    .map((t) => ({ ...t, rate: accuracy(t.solo), help: accuracy(t.hint) }))
    .sort((a, b) => (a.rate ?? 101) - (b.rate ?? 101) || b.solo.length - a.solo.length);
  const sessions = collectSessions(attempts)
    .filter((s) => s.at >= since)
    .reverse()
    .map((s) => {
      const a = papers.get(s.attemptId)!;
      const hints = a.hintLevels?.slice(s.from, s.to);
      const used = hints?.filter(Boolean).length ?? 0;
      const detail = used
        ? used + ' with hints'
        : hintsAllowed(a) && (!hints || hints.some((x) => x == null))
          ? 'Hint data unavailable'
          : 'No hints';
      const mode = isMock(a)
        ? [a.timeLimitMs ? 'Timed mock' : 'Spelling mock', mockIssue(a)].filter(Boolean).join(' · ')
        : s.day
          ? 'Day ' + s.day
          : a.mode === 'practice'
            ? 'Topic practice'
            : 'Untimed paper';
      return {
        ...s,
        mock: isMock(a),
        name: a.topic || PAPER_NAME[a.paper],
        detail: [mode, a.together ? 'Worked together' : '', detail].filter(Boolean).join(' · '),
        pct: percent(s.score, s.total),
        eligible: !mockIssue(a),
      };
    });
  const mocks = sessions.filter((s) => s.eligible);
  // Compare like with like, never arithmetic against reasoning or reading against spelling.
  const trend = mocks.filter((s) => s.paper === mocks[0]?.paper);
  const focus =
    skills.find((t) => t.solo.length >= 3 && t.rate! < 85) ?? skills.find((t) => t.hint.length >= 2 && t.solo.length < 3);
  return { skills, focus, counts, sessions, trend, manual, unknown, blank, records };
}
export function accuracy(rows: QuestionRecord[]) {
  return rows.length ? percent(rows.filter((r) => r.correct).length, rows.length) : null;
}
export type Insights = ReturnType<typeof insights>;
