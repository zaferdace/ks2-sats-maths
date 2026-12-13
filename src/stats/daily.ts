import { ALL_TYPES, typeInfo } from '../gen/catalog';
import { PACE } from '../gen/exam';
import { createRng } from '../gen/rng';
import { SUBJECT_OF, type Subject } from '../gen/types';
import { levelOf } from '../report/levels';
import type { StartRequest } from '../store/model';
import { byType, type QuestionRecord } from './stats';

export function slowCorrect(record: QuestionRecord) {
  const pace = PACE[record.paper];
  return record.correct && pace && record.timeMs > 1.5 * record.max * pace[1] * 60_000 / pace[0];
}

export function localDay(time: number) {
  const day = new Date(time);
  return Date.UTC(day.getFullYear(), day.getMonth(), day.getDate()) / 86_400_000;
}

/** Rotate fresh skills, then bring back missed and slow skills after three calendar days.
 * A set stays within one paper so passages, dictation and input controls work as usual. */
export function dailyPlan(records: QuestionRecord[], subject: Subject, now: number): StartRequest {
  const day = localDay(now);
  const rng = createRng(String(day));
  const types = ALL_TYPES.filter((type) => SUBJECT_OF[type.paper] === subject);
  const last = new Map<string, QuestionRecord>();
  const recent = records.filter((r) => SUBJECT_OF[r.paper] === subject && r.at <= now && day - localDay(r.at) < 30);
  for (const record of recent) {
    const previous = last.get(record.typeId);
    // Multiple questions share one submission time. Keep a miss ahead of a correct answer.
    if (!previous || previous.at < record.at ||
        (previous.at === record.at && previous.correct && (!record.correct || slowCorrect(record)))) {
      last.set(record.typeId, record);
    }
  }
  const ranked = rng.shuffle(byType(recent, types)).map((row) => {
    const record = last.get(row.typeId);
    if (!record) return { row, weight: 1 };
    const age = day - localDay(record.at);
    const secure = row.tally.total >= 3 && levelOf(row.tally) === 'good';
    const due = age >= 3 && (!record.correct || slowCorrect(record));
    let weight = secure ? 0 : 2;
    if (age < 3) weight = 0;
    if (due) weight = (record.correct ? 4 : 6) + age / 30;
    return { row, weight };
  }).sort((a, b) => b.weight - a.weight);
  const paper = ranked[0].row.paper;
  const selected = ranked.filter((item) => item.row.paper === paper).slice(0, 4);
  const ids = selected.map(({ row }) => row.typeId);
  return {
    paper, smart: true, mode: 'practice', level: 'mixed', size: 10, types: ids,
    topic: 'Daily 10',
    ...(paper === 'spelling' && { groups: ids.map((id) => id.slice(2)) }),
  };
}

export function skillLabel(id: string) {
  return typeInfo(id)?.label ?? id;
}
