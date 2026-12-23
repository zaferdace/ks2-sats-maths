import { Pencil, Plus, School, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardDescription, CardTitle } from '../components/ui/card';
import { percent, scoreTone } from './levels';
import { REFERENCE_YEAR, STANDARD, standardLabel } from '../gen/exam';
import { cn } from '../lib/utils';
import { newId, SCHOOL_PAPERS, schoolSubjectMarks, type SchoolPaper, type SchoolSubject, type SchoolTest } from '../store/model';

interface Props {
  profileId: string;
  /** This pupil's school tests, newest first. */
  tests: SchoolTest[];
  localTests?: SchoolTest[];
  onSave?: (test: SchoolTest) => void;
  onRemove?: (id: string) => void;
}

const SUBJECTS: { id: SchoolSubject; label: string }[] = [
  { id: 'maths', label: 'Maths' },
  { id: 'reading', label: 'Reading' },
  { id: 'gps', label: 'Grammar, punctuation & spelling' },
];

const PAPERS = Object.keys(SCHOOL_PAPERS) as SchoolPaper[];
const papersOf = (subject: SchoolSubject) => PAPERS.filter((p) => SCHOOL_PAPERS[p].subject === subject);

const DAY = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
function formatDay(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return DAY.format(new Date(y, m - 1, d));
}

function today(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Marks on one paper, coloured by the share that was right. */
function PaperChip({ paper, marks }: { paper: SchoolPaper; marks: number }) {
  const { label, max } = SCHOOL_PAPERS[paper];
  const pct = percent(marks, max);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-bold',
        scoreTone(pct) === 'good' ? 'bg-good-soft text-good-ink' : scoreTone(pct) === 'warn' ? 'bg-warn-soft text-warn-ink' : 'bg-bad-soft text-bad-ink',
      )}
    >
      {label}
      <span className="tabular-nums">
        {marks}/{max} · {pct}%
      </span>
    </span>
  );
}

function TestRow({ test, onEdit }: { test: SchoolTest; onEdit?: () => void }) {
  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-line bg-page/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <strong className="min-w-0 flex-1 text-lg font-extrabold text-ink">
          {formatDay(test.date)}
          {test.label && <span className="font-semibold text-ink-2"> · {test.label}</span>}
        </strong>
        {onEdit && <Button size="sm" variant="ghost" onClick={onEdit} aria-label={`Edit the school test of ${formatDay(test.date)}`}>
          <Pencil aria-hidden />
          Edit
        </Button>}
      </div>
      {SUBJECTS.map(({ id, label }) => {
        const papers = papersOf(id).filter((p) => test.marks[p] !== undefined);
        const scaled = test.scaled[id];
        if (!papers.length && scaled === undefined) return null;
        const total = schoolSubjectMarks(test, id);
        const { expected } = STANDARD[id];
        return (
          <div key={id} className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-extrabold text-ink">{label}</span>
              {total && (
                <span className="text-sm font-bold text-ink-2 tabular-nums">
                  {total.marks} of {total.max}
                </span>
              )}
              {total && (
                <Badge tone={total.marks >= expected ? 'good' : 'warn'}>
                  {standardLabel(total.marks, expected)} the expected standard ({expected})
                </Badge>
              )}
              {scaled !== undefined && <Badge tone={scaled >= 100 ? 'good' : 'warn'}>Scaled score {scaled}</Badge>}
            </div>
            {papers.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {papers.map((p) => (
                  <PaperChip key={p} paper={p} marks={test.marks[p]!} />
                ))}
              </div>
            )}
          </div>
        );
      })}
    </li>
  );
}

const FIELD = 'min-h-12 w-full rounded-xl border border-line bg-card px-3 text-lg font-semibold text-ink';

/** A whole number from a form field, or undefined when empty; null when it is not a number in range. */
function parseField(text: string, min: number, max: number): number | undefined | null {
  const t = text.trim();
  if (!t) return undefined;
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n >= min && n <= max ? n : null;
}

function TestForm({ profileId, initial, onSave, onRemove, onClose }: { profileId: string; initial: SchoolTest | null; onSave: (t: SchoolTest) => void; onRemove: (id: string) => void; onClose: () => void }) {
  const [date, setDate] = useState(initial?.date ?? today());
  const [label, setLabel] = useState(initial?.label ?? '');
  const [marks, setMarks] = useState<Record<string, string>>(() => Object.fromEntries(PAPERS.map((p) => [p, initial?.marks[p]?.toString() ?? ''])));
  const [scaled, setScaled] = useState<Record<string, string>>(() => Object.fromEntries(SUBJECTS.map((s) => [s.id, initial?.scaled[s.id]?.toString() ?? ''])));
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return setError('Choose the day the test was sat.');
    const outMarks: SchoolTest['marks'] = {};
    for (const p of PAPERS) {
      const v = parseField(marks[p], 0, SCHOOL_PAPERS[p].max);
      if (v === null) return setError(`${SCHOOL_PAPERS[p].label} is marked out of ${SCHOOL_PAPERS[p].max}.`);
      if (v !== undefined) outMarks[p] = v;
    }
    const outScaled: SchoolTest['scaled'] = {};
    for (const s of SUBJECTS) {
      const v = parseField(scaled[s.id], 80, 120);
      if (v === null) return setError('A scaled score is between 80 and 120.');
      if (v !== undefined) outScaled[s.id] = v;
    }
    if (!Object.keys(outMarks).length && !Object.keys(outScaled).length) return setError('Type at least one mark or scaled score.');
    onSave({ id: initial?.id ?? newId(), profileId, date, ...(label.trim() && { label: label.trim().slice(0, 40) }), marks: outMarks, scaled: outScaled });
    onClose();
  };

  return (
    <div className="backdrop" role="dialog" aria-modal="true" aria-labelledby="school-test-title">
      <form className="modal flex max-h-[92dvh] flex-col gap-4 overflow-y-auto" onSubmit={submit}>
        <h2 id="school-test-title">{initial ? 'Edit the school test' : 'Add a school test'}</h2>
        <p className="m-0 text-sm text-muted">Type what you know and leave the rest empty. School marks are shared with family reports and linked devices when shared history is enabled. Otherwise they stay on this device.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm font-bold text-ink-2">
            Date
            <input type="date" className={FIELD} value={date} max={today()} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold text-ink-2">
            Name (optional)
            <input className={FIELD} value={label} maxLength={40} placeholder="Autumn mock" onChange={(e) => setLabel(e.target.value)} />
          </label>
        </div>
        {SUBJECTS.map((s) => (
          <fieldset key={s.id} className="m-0 flex flex-col gap-2 rounded-2xl border border-line p-3">
            <legend className="px-1 text-base font-extrabold text-ink">{s.label}</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {papersOf(s.id).map((p) => (
                <label key={p} className="flex flex-col gap-1 text-sm font-bold text-ink-2">
                  {SCHOOL_PAPERS[p].label} (out of {SCHOOL_PAPERS[p].max})
                  <input
                    className={FIELD}
                    inputMode="numeric"
                    value={marks[p]}
                    onChange={(e) => setMarks({ ...marks, [p]: e.target.value })}
                  />
                </label>
              ))}
              <label className="flex flex-col gap-1 text-sm font-bold text-ink-2">
                {s.label}: scaled score (80 to 120)
                <input
                  className={FIELD}
                  inputMode="numeric"
                  value={scaled[s.id]}
                  onChange={(e) => setScaled({ ...scaled, [s.id]: e.target.value })}
                />
              </label>
            </div>
          </fieldset>
        ))}
        {error && (
          <p className="banner m-0" role="alert">
            {error}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          {initial && (
            <Button
              variant="ghost"
              className="text-bad-ink"
              onClick={() => {
                onRemove(initial.id);
                onClose();
              }}
            >
              <Trash2 aria-hidden />
              Remove
            </Button>
          )}
          <span className="flex-1" />
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" type="submit">
            Save
          </Button>
        </div>
      </form>
    </div>
  );
}

/** Results of tests sat at school, typed in by a grown-up, beside the app's own estimate. */
export function SchoolTests({ profileId, tests, localTests, onSave, onRemove }: Props) {
  const [editing, setEditing] = useState<SchoolTest | 'new' | null>(null);
  return (
    <Card>
      <div className="flex items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-warn-soft text-warn-ink">
          <School className="size-6" aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <CardTitle>School tests</CardTitle>
          <CardDescription className="mt-1 text-sm">
            {tests.length ? `Marks from tests sat at school, against the ${REFERENCE_YEAR} expected standard.` : 'Keep the marks from a mock test at school here, to see them beside the practice.'}
          </CardDescription>
        </div>
        {onSave && <Button onClick={() => setEditing('new')}>
          <Plus aria-hidden />
          Add a school test
        </Button>}
      </div>
      {tests.length > 0 && (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {tests.map((t) => (
            <TestRow key={t.id} test={t} onEdit={onSave && (!localTests || localTests.some(row => row.id === t.id)) ? () => setEditing(t) : undefined} />
          ))}
        </ul>
      )}
      {editing && onSave && onRemove && (
        <TestForm
          key={editing === 'new' ? 'new' : editing.id}
          profileId={profileId}
          initial={editing === 'new' ? null : editing}
          onSave={onSave}
          onRemove={onRemove}
          onClose={() => setEditing(null)}
        />
      )}
    </Card>
  );
}
