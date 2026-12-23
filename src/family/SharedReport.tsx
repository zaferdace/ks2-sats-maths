import { useEffect, useMemo, useState } from 'react';
import { SchoolTests } from '../report/SchoolTests';
import { ParentScreen } from '../screens/ParentScreen';
import { ResultScreen } from '../screens/ResultScreen';
import { Overview, Recent } from '../report/Dashboard';
import { insights } from '../stats/insights';
import { formatDateTime } from '../ui/time';
import { watchReport, type Child } from './cloud';
import type { Report } from './report';

export type Section = 'Overview' | 'Analytics' | 'Activity' | 'Family';
export function SharedReport({ child, section, change }: { child: Child; section: Section; change: (s: Section) => void }) {
  const [report, setReport] = useState<Report | null>();
  const [now, setNow] = useState(Date.now);
  const [updated, setUpdated] = useState(0);
  const [error, setError] = useState(false);
  const [review, setReview] = useState<{ id: string; at: number; index?: number; scroll: number }>();
  useEffect(
    () =>
      watchReport(
        child,
        (data, at) => {
          setNow(Date.now());
          setReport(data);
          setUpdated(at);
          setError(false);
        },
        () => setError(true),
      ),
    [child],
  );
  const data = useMemo(() => insights(report?.attempts ?? []), [report]);
  useEffect(() => {
    if (review?.index != null) document.getElementById('review-' + review.index)?.scrollIntoView();
    else if (review) window.scrollTo(0, 0);
  }, [review]);
  const [previous, setPrevious] = useState(section);
  if (previous !== section) {
    setPrevious(section);
    setReview(undefined);
  }
  if (error) return <p role="alert">Could not load the report. Please reopen this page.</p>;
  if (report === undefined) return <p role="status">Loading results…</p>;
  if (!report) return <p role="status">{child.connected ? 'Waiting for the first upload…' : 'No papers were synced.'}</p>;
  const { profile, attempts } = report;
  const paper = attempts.find((a) => a.id === review?.id);
  const back = () => {
    setReview(undefined);
    requestAnimationFrame(() => window.scrollTo(0, review?.scroll ?? 0));
  };
  const open = (id: string, at: number, index?: number) => setReview({ id, at, index, scroll: window.scrollY });
  return (
    <>
      {paper && review && (
        <ResultScreen
          attempt={paper}
          at={review.at}
          justFinished={false}
          fromParent
          reviewIndex={review.index}
          onHome={back}
          onReport={back}
        />
      )}
      <div hidden={!!paper} className="v-content">
        {section !== 'Family' && (
          <details className="v-sync">
            <summary>
              {profile.name} · {updated ? 'Last change ' + formatDateTime(updated) : 'No uploads yet'}
            </summary>
            <p>Read only · Edit marks on the device used for the test.</p>
            {report.devices?.map((d, i) => (
              <p key={i}>
                {d.name} · {d.at ? formatDateTime(d.at) : 'Waiting for data'}
              </p>
            ))}
          </details>
        )}
        {!!report.skipped && (
          <p role="alert">{report.skipped} saved papers could not be displayed. The report is incomplete.</p>
        )}
        {section === 'Overview' && <Overview attempts={attempts} open={open} more={() => change('Analytics')} now={now} />}
        {section === 'Analytics' && <ParentScreen remote profile={profile} attempts={attempts} onOpen={open} />}
        {section === 'Activity' && (
          <>
            <Recent data={data} open={open} full />
            {attempts
              .filter((a) => a.detective && a.completedAt)
              .map((a) => (
                <button className="v-pill" key={a.id} onClick={() => open(a.id, a.completedAt!)}>
                  Detective Mode · {formatDateTime(a.completedAt!)}
                </button>
              ))}
            {!!report.schoolTests.length && <SchoolTests profileId={profile.id} tests={report.schoolTests} />}
          </>
        )}
      </div>
    </>
  );
}
