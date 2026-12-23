import { REFERENCE_YEAR, scaledScore, standardLabel, STANDARD } from '../gen/exam';
import { GraduationCap } from 'lucide-react';
import { Badge } from '../components/ui/badge';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { cn } from '../lib/utils';
import type { Attempt } from '../store/model';
import { readiness, RECENT_PAPERS } from '../stats/readiness';

/** Estimated real-test marks from recent full papers, against the reference standard. */
export function Readiness({ attempts, compact,subject='all' }: { subject?:string; attempts: Attempt[]; compact?: boolean }) {
  const rows = readiness(attempts).filter(r=>subject==='all'||(r.id==='maths'?'maths':'english')===subject);
  return (
    <Card className="readiness">
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
          <GraduationCap className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <CardTitle>SATs estimate</CardTitle>
          <CardDescription className="mt-1 text-sm">
            {compact
              ? `From eligible mocks only. The line shows the ${REFERENCE_YEAR} standard.`
              : `Latest arithmetic and two reasoning mocks, up to ${RECENT_PAPERS} per English paper. Excludes supported, paused and overtime work. Spelling is dictated. The line is the mark that reached the expected standard in ${REFERENCE_YEAR}. Only fully marked papers count. Scaled scores are estimates.`}
          </CardDescription>
        </div>
      </div>
      <ul className="m-0 grid list-none gap-4 p-0">
        {rows.map((r) => {
          const gap = r.raw === null ? null : STANDARD[r.id].higher - r.raw;
          const scaled = r.raw === null ? null : scaledScore(r.id, r.raw);
          const pct = r.raw === null ? 0 : Math.min(r.raw / r.max, 1) * 100;
          const line = (r.expected / r.max) * 100;
          const met = r.raw !== null && r.raw >= r.expected;
          return (
            <li key={r.id} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <strong className="text-base font-extrabold text-ink">{r.label}</strong><small>{r.evidence} eligible · {r.raw===null?'Incomplete':r.evidence<3?'Limited evidence':'Estimate'}</small>
                {r.raw === null ? (
                  <span className="text-sm text-muted">Complete {r.missing.join(' and ')}</span>
                ) : (
                  <span className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-2">
                    about {r.raw} of {r.max}
                    {scaled !== null && <strong>≈ {scaled} scaled</strong>}
                    <Badge tone={met ? 'good' : 'warn'}>{standardLabel(r.raw, r.expected)} the expected standard ({r.expected})</Badge>
                  </span>
                )}
              </div>
              <div className="relative h-3.5 rounded-full bg-line" aria-hidden="true">
                {r.raw !== null && (
                  <div className={cn('h-full rounded-full transition-[width] duration-700', met ? 'bg-good' : 'bg-warn')} style={{ width: `${pct}%` }} />
                )}
                <div className="absolute -top-1 -bottom-1 w-0.5 rounded bg-ink" style={{ left: `${line}%` }} />
              </div>
              {!compact && gap !== null && (
                <span className="text-sm font-semibold text-ink-2">
                  {gap > 0 ? `${gap} more ${gap === 1 ? 'mark' : 'marks'} to reach 110 scaled` : 'At or above 110 scaled'}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
