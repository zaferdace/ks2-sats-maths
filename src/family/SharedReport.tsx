import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Button } from '../components/ui/button';
import { SchoolTests } from '../report/SchoolTests';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { PAPER_NAME } from '../gen/catalog';
import { ParentScreen } from '../screens/ParentScreen';
import { ResultScreen } from '../screens/ResultScreen';
import { scoreOf, sessionAt } from '../store/model';
import { formatDateTime } from '../ui/time';
import { watchReport, type Child } from './cloud';
import type { Report } from './report';

export function SharedReport({ child }: { child: Child }) {
  const [report, setReport] = useState<Report | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [updated, setUpdated] = useState(0);
  const [error, setError] = useState(false);
  const [review, setReview] = useState<{ id: string; at: number; index?: number }>();
  useEffect(() => watchReport(child, (data, at) => {
    setReport(data);
    setUpdated(at);
    setError(false);
  }, () => setError(true)), [child]);
  useEffect(() => {
    if (review?.index != null) document.getElementById('review-' + review.index)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [review]);
  if (error) return <p role="alert">Could not load the report. Please reopen this page.</p>;
  if (!report) return <p role="status">{child.connected ? 'Waiting for the device to sync…' : 'No papers were synced.'}</p>;
  const { profile, attempts } = report;
  const paper = attempts.find(a => a.id === review?.id);
  const back = () => setReview(undefined);
  if (paper && review) return <ResultScreen attempt={paper} at={review.at} justFinished={false}
    fromParent reviewIndex={review.index} onHome={back} onReport={back} />;
  const sessions = attempts.flatMap(a => [...new Set(a.markedAt)].flatMap(at => {
    if (at === null) return [];
    const { from, to } = sessionAt(a, a.markedAt.indexOf(at));
    return [{ id: a.id, at, name: a.detective ? 'Detective Mode' : a.mission ? 'Smart Mixed Practice' : PAPER_NAME[a.paper], ...scoreOf(a, from, to) }];
  })).sort((a, b) => b.at - a.at);
  return <ParentScreen profile={profile} attempts={attempts}
    onOpen={(id, at, index) => setReview({ id, at, index })}>
    <Card>
      <CardTitle>Recent work</CardTitle>
      <CardDescription>Read only · Last update {formatDateTime(updated)}. Edit marks on the device used for the test.</CardDescription>
      {!sessions.length && <p>Marked papers will appear here.</p>}
      {sessions.slice(0, showAll ? undefined : 10).map(s =>
        <button key={s.id + s.at} className="parent-row" onClick={() => setReview(s)}>
          <span>{s.name}<small>{formatDateTime(s.at)}</small></span>
          <strong>{s.pending ? 'To mark' : s.score + ' / ' + s.total}</strong><ChevronRight aria-hidden />
        </button>)}
      {sessions.length > 10 && <Button onClick={() => setShowAll(!showAll)}>{showAll ? 'Show recent work' : 'Show all ' + sessions.length + ' results'}</Button>}
    </Card>
    {!!report.schoolTests.length && <SchoolTests profileId={profile.id} tests={report.schoolTests} />}
  </ParentScreen>;
}
