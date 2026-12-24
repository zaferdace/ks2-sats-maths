import { SENTENCES } from '../english/bank';
import { LABEL, targetOf, type Target } from '../english/gps/generated';
import { GPS_TYPES_IN_PAPER } from '../english/gps/paper';
import { isItem, type ItemQuestion } from '../gen/types';
import { localDay, skillLabel } from '../stats/daily';
import { mockIssue } from '../stats/parent';
import { isMock } from '../store/model';
import type { Attempt } from '../store/model';

export const sentences = new Map(SENTENCES.map(s => [s.id, s]));
export const wordSkills: Record<Target, string> = {
  det: 'g-determiners', pron: 'g-pronouns', adj: 'adjectives', noun: 'nouns', verb: 'verbs',
  adv: 'g-adverbials', prep: 'g-prepositions', conj: 'g-conjunctions', modal: 'g-modals',
};
export const targets = new Map(Object.entries(wordSkills).map(([k, v]) => [v, k as Target]));
const generic = ['g-word-class', 'g-find-word'];
export const skills = [...new Set([...GPS_TYPES_IN_PAPER.filter(t => !generic.includes(t)), ...targets.keys()])];

export function skillOf(q: ItemQuestion) {
  if (!generic.includes(q.typeId)) return q.typeId;
  const token = sentences.get(q.sourceId ?? '')?.tokens[Number(q.answer.split(',')[0])];
  const input = q.input;
  const target = input.kind === 'choice'
    ? (Object.keys(LABEL) as Target[]).find(t => LABEL[t] === input.options[Number(q.answer)])
    : token && targetOf(token[1]);
  return target ? wordSkills[target] : q.typeId;
}

export function skillName(id: string) {
  return ({ nouns: 'Nouns', verbs: 'Verbs', adjectives: 'Adjectives' } as Record<string, string>)[id] ?? skillLabel(id);
}

type Evidence = { day: number; at: number; independent: boolean; right: boolean; mixed: boolean; source: string };
const steps = [1, 3, 7, 14, 30];
function score(events: Evidence[]) {
  const hits = events.filter(e => e.right).length;
  return { hits, total: events.length, rate: events.length ? hits / events.length : null };
}

// One calendar day can advance a review only once. A miss anywhere on it restarts the cycle.
// Late reviews still leave a gap before the next check, even after a long school holiday.
function summarise(id: string, events: Evidence[], today: number) {
  const days = new Map<number, Evidence[]>();
  for (const event of events.sort((a, b) => a.at - b.at)) {
    const group = days.get(event.day) ?? [];
    group.push(event);
    days.set(event.day, group);
  }
  let due: number | null = null;
  let step = 0;
  let goodDays = 0;
  let lastMiss = -Infinity;
  for (const [day, group] of days) {
    if (group.some(e => !e.right)) {
      step = 0;
      due = day + steps[0];
      lastMiss = day;
    } else {
      goodDays++;
      if (due !== null && day >= due && group.some(e => e.mixed)) {
        step++;
        due = step === steps.length ? null : day + steps[step] - steps[step - 1];
      }
    }
  }
  const focused = score(events.filter(e => !e.mixed).slice(-20));
  const mixed = score(events.filter(e => e.mixed).slice(-20));
  const week = score(events.filter(e => e.day > today - 7));
  const retention = score(events.filter(e => e.mixed && e.day >= Math.max(events[0].day, lastMiss) + 7).slice(-10));
  const distinct = new Set(events.map(e => e.source)).size;
  const unaided = events.filter(e=>e.independent);
  const soloFocused = score(unaided.filter(e=>!e.mixed).slice(-20));
  const soloMixed = score(unaided.filter(e=>e.mixed).slice(-20));
  const soloRetention = score(unaided.filter(e=>e.mixed && e.day>=Math.max(unaided[0].day,lastMiss)+7).slice(-10));
  const secure = soloFocused.total>=5 && (soloFocused.rate??0)>=.9 && soloMixed.total>=5 && (soloMixed.rate??0)>=.85 &&
    soloRetention.total>=2 && (soloRetention.rate??0)>=.8 && new Set(unaided.map(e=>e.source)).size>=8 &&
    new Set(unaided.filter(e=>e.right).map(e=>e.day)).size>=3 && focused.total >= 5 && (focused.rate ?? 0) >= .9 &&
    mixed.total >= 5 && (mixed.rate ?? 0) >= .85 && goodDays >= 3 && distinct >= 8 &&
    retention.total >= 2 && (retention.rate ?? 0) >= .8;
  const status = secure ? 'Secure' : (mixed.rate ?? 0) >= .7 && mixed.total >= 3 ? 'Improving' : 'Learning';
  const ready = due !== null && due <= today;
  const loss = (1 - (mixed.rate ?? focused.rate ?? 1)) * 2 + (1 - (focused.rate ?? 1));
  return { id, focused, mixed, week, retention, distinct, goodDays, status, due, ready, step,
    lastMiss, missedToday: lastMiss === today, loss, lastDay: events.at(-1)!.day };
}
export type Mastery = ReturnType<typeof summarise>;

export function recommendedSkill(rows: Mastery[]) {
  return rows.find(r => r.week.hits < r.week.total) ?? rows.find(r => r.ready);
}

export function mastery(attempts: Attempt[], profileId: string, today: number): Mastery[] {
  const bySkill = new Map<string, Evidence[]>();
  for (const a of attempts) {
    if (a.paper !== 'gps' || a.profileId !== profileId) continue;
    const eligible=!isMock(a)||!mockIssue(a);
    const mixed = (a.path!=null&&!a.path.skill)||a.mode !== 'practice' || !!a.mission || !!a.smart || a.topic === 'What went wrong';
    a.questions.forEach((q, i) => {
      const at = a.markedAt[i];
      if (at == null || a.marks[i] == null || !isItem(q)) return;
      const day = localDay(at);
      const id = skillOf(q);
      if (day > today || !skills.includes(id)) return;
      const events = bySkill.get(id) ?? [];
      events.push({ day, at, independent: eligible && !a.followUp?.includes(i) && !a.together && (a.path?.mode==='checkup'||a.path?.mode==='challenge'||a.mock || !!a.timeLimitMs || a.hintLevels?.[i]===0) && a.topic!=="Retry mistakes", right: a.marks[i] === q.marks, mixed, source: q.sourceId ?? JSON.stringify(q.body) });
      bySkill.set(id, events);
    });
  }
  return [...bySkill].map(([id, events]) => summarise(id, events, today)).sort((a, b) =>
    Number(b.ready) - Number(a.ready) || b.loss - a.loss || b.lastMiss - a.lastMiss || a.id.localeCompare(b.id));
}

export function currentMission(attempts: Attempt[], today = localDay(Date.now())) {
  const active = attempts.filter(a => a.mission && a.abandonedAt == null);
  return active.find(a => a.completedAt == null) ?? active.find(a => a.completedAt && localDay(a.completedAt) === today);
}
