import { useEffect, useMemo, useState } from 'react';
import { SchoolTests } from '../report/SchoolTests';
import { ParentScreen } from '../screens/ParentScreen';
import { ResultScreen } from '../screens/ResultScreen';
import { Home, Results, Progress } from './ParentViews';
import { CloudCheck, Tablet } from 'lucide-react';
import { Overview } from '../report/Dashboard';
import { insights } from '../stats/insights';
import { formatDateTime } from '../ui/time';
import { watchReport, type Child } from './cloud';
import type { Report } from './report';

export type Section = 'Home' | 'Results' | 'Progress' | 'Family';
export function SharedReport({
  child,
  section,
  change,
  picker,
  family,
  visit,
}: {
  visit: number;
  family: React.ReactNode;
  picker: React.ReactNode;
  child: Child;
  section: Section;
  change: (s: Section) => void;
}) {
  const [report, setReport] = useState<Report | null>();
  const [now, setNow] = useState(Date.now);
  const [updated, setUpdated] = useState(0);
  const [error, setError] = useState(false);
  const [review, setReview] = useState<{
    id: string;
    at: number;
    index?: number;
    view?: 'all' | 'mistakes';
    scroll: number;
  }>();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const refresh = () => {
      setOnline(navigator.onLine);
      setNow((prev) => (new Date(prev).toDateString() === new Date().toDateString() ? prev : Date.now()));
    };
    window.addEventListener('online', refresh);
    window.addEventListener('offline', refresh);
    const timer = window.setInterval(refresh, 60000);
    return () => {
      clearInterval(timer);
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', refresh);
    };
  }, []);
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
  const rows = useMemo(() => insights(report?.attempts ?? []).sessions, [report]);
  useEffect(() => {
    if (review?.index != null) document.getElementById('review-' + review.index)?.scrollIntoView();
    else if (review?.view) document.querySelector('.family-phone .blue-review')?.scrollIntoView();
    else if (review) window.scrollTo(0, 0);
  }, [review]);
  const [previous, setPrevious] = useState(visit);
  if (previous !== visit) {
    setPrevious(visit);
    setReview(undefined);
  }
  const familyPanel = section === 'Family' ? family : null;
  if (error)
    return (
      <>
        {picker}
        <p role="alert">Could not load the report. Please reopen this page.</p>
        {familyPanel}
      </>
    );
  if (report === undefined)
    return (
      <>
        <p role="status">Loading results…</p>
        {familyPanel}
      </>
    );
  if (!report)
    return (
      <>
        {picker}
        <p role="status">{child.connected ? 'Waiting for the first upload…' : 'No papers were synced.'}</p>
        {familyPanel}
      </>
    );
  const { profile, attempts } = report;
  const paper = attempts.find((a) => a.id === review?.id);
  const back = () => {
    setReview(undefined);
    requestAnimationFrame(() => window.scrollTo(0, review?.scroll ?? 0));
  };
  const open = (id: string, at: number, index?: number, view?: 'mistakes' | 'all') =>
    setReview({ id, at, index, view, scroll: window.scrollY });
  return (
    <>
      {paper && review && (
        <ResultScreen
          attempt={paper}
          at={review.at}
          justFinished={false}
          fromParent
          reviewIndex={review.index}
          initialView={review.view}
          onHome={back}
          onReport={back}
        />
      )}
      <div hidden={!!paper} className="v-content">
        <div className="p15-top">
          {picker}
          <details>
            <summary>
              <CloudCheck size={21} />
              {!online ? 'Offline' : updated ? 'Synced' : 'Waiting'}
            </summary>
            <div>
              {profile.name} · {updated ? 'Last change ' + formatDateTime(updated) : 'No uploads yet'}
              <p>Read only · Edit marks on the device used for the test.</p>
              {report.devices?.map((d, i) => (
                <p key={i}>
                  {d.name} · {d.at ? formatDateTime(d.at) : 'Waiting for data'}
                </p>
              ))}
            </div>
          </details>
        </div>
        <h1 className="p15-title">{section}</h1>
        {familyPanel}
        {section === 'Family' && !!report.devices?.length && (
          <div className="p15 p15-devices">
            <h2>{profile.name}’s devices</h2>
            <div className="p15-card">
              {report.devices.map((d, i) => (
                <div className="p15-row" key={i}>
                  <Tablet />
                  <span>
                    {d.name}
                    <small>{d.at ? 'Last change ' + formatDateTime(d.at) : 'Waiting for data'}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
        {!!report.skipped && (
          <p role="alert">{report.skipped} saved papers could not be displayed. The report is incomplete.</p>
        )}
        {section === 'Home' && (
          <Home attempts={attempts} rows={rows} open={open} now={now} more={() => change('Results')} />
        )}
        {section === 'Progress' && (
          <>
            <Progress attempts={attempts} rows={rows} open={open} now={now} />
            <details className="p15-analysis">
              <summary>Weekly breakdown &amp; mock trends</summary>
              <div className="v-content">
                <Overview
                  attempts={attempts}
                  open={open}
                  more={() => {
                    const el = document.querySelector<HTMLDetailsElement>('#parent-analytics');
                    if (el) {
                      el.open = true;
                      el.scrollIntoView();
                    }
                  }}
                  now={now}
                />
              </div>
            </details>
            <details className="p15-analysis" id="parent-analytics">
              <summary>Detailed analytics &amp; hints</summary>
              <ParentScreen remote profile={profile} attempts={attempts} onOpen={open} />
            </details>
          </>
        )}
        {section === 'Results' && (
          <>
            <Results rows={rows} open={open} now={now} />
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
