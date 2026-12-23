import { useMemo, useState } from 'react';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { localDay } from '../stats/daily';
import type { Attempt } from '../store/model';
import { lessonFor } from './lessons';
import { mastery, recommendedSkill, skillName, type Mastery } from './mastery';

function reviewLabel(row: Mastery, today: number) {
  if (row.ready) return 'Due now';
  if (row.due === null) return row.step ? 'Cycle complete' : 'No review due';
  const left = row.due - today;
  return left === 1 ? 'Tomorrow' : 'In ' + left + ' days';
}

function rate({ rate, hits, total }: Mastery['mixed']) {
  return rate === null ? '—' : Math.round(rate * 100) + '% (' + hits + '/' + total + ')';
}

export function MasteryReport({ profileId, attempts, now }: { profileId: string; attempts: Attempt[]; now: number }) {
  const [all, setAll] = useState(false);
  const today = localDay(now);
  const rows = useMemo(() => mastery(attempts, profileId, today), [attempts, profileId, today]);
  const week = rows.reduce((acc, row) => ({ hits: acc.hits + row.week.hits, total: acc.total + row.week.total }), { hits: 0, total: 0 });
  const due = rows.filter(r => r.ready);
  const focus = recommendedSkill(rows);
  const missions = attempts.filter(a => a.profileId === profileId && a.mission && a.completedAt && localDay(a.completedAt) > today - 7).length;
  return <Card className="mastery">
    <CardTitle>Topic mastery · Grammar</CardTitle>
    {!rows.length ? <CardDescription>Finish a grammar paper or try English → Start mission to see how skills hold up in mixed practice.</CardDescription> : <>
      <div className="mastery-summary">
        <strong>Last 7 days · {week.total ? week.hits + '/' + week.total + ' correct' : 'No grammar answers'} · {missions} {missions === 1 ? 'mission' : 'missions'}</strong>
        <p>{due.length} {due.length === 1 ? 'skill' : 'skills'} due for review · {rows.filter(r => r.status === 'Secure').length} secure</p>
        {focus && <p>Try “{lessonFor(focus.id).title}” in English → Learn the difference, then check {skillName(focus.id).toLowerCase()} in a mixed set.</p>}
      </div>
      <div>{(all ? rows : rows.slice(0, 4)).map(r => <section key={r.id} className="mastery-row">
        <div><strong>{skillName(r.id)}</strong><small>{reviewLabel(r, today)} · {r.goodDays} {r.goodDays === 1 ? 'day' : 'days'} without a miss</small></div>
        <div><small>Focused</small>{rate(r.focused)}</div>
        <div><small>Mixed</small>{rate(r.mixed)}</div>
        <div><small>After 7 days</small>{rate(r.retention)}</div>
        <b data-level={r.status}>{r.status}</b>
      </section>)}</div>
      {rows.length > 4 && <Button onClick={() => setAll(!all)}>{all ? 'Show fewer skills' : 'Show all ' + rows.length + ' skills'}</Button>}
      <details>
        <summary>How mastery and reviews work</summary>
        <p>Focused shows topic practice. Mixed includes papers, Daily 10, missions and mistake sets. Each column uses up to 20 recent marked answers per skill. Extra coaching questions are unscored.</p>
        <p>Secure requires evidence without hints or shared work. It needs 90% focused and 85% mixed with at least five answers in each, eight different questions and three days without a miss on this skill. After 7 days tracks up to ten mixed answers at least a week after the first attempt or latest mistake. At least two answers and 80% are needed.</p>
        <p>After a mistake, mixed reviews are due on days 1, 3, 7, 14 and 30. A new mistake restarts the cycle. Late reviews shift later dates. A dash means there is no evidence yet.</p>
      </details>
    </>}
  </Card>;
}
