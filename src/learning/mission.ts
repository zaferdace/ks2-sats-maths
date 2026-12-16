import { GPS_ITEMS } from '../english/bank';
import { fromGpsItem, gpsQuestion } from '../english/gps/paper';
import { englishHistory, type History } from '../english/history';
import { createRng, type Rng } from '../gen/rng';
import type { ItemQuestion } from '../gen/types';
import type { Attempt } from '../store/model';
import { mastery, skills, targets, type Mastery } from './mastery';

export const MISSION_SIZE = 15;

// One slot per due skill first, then extra examples for the hardest ones.
// Two places stay open for previously successful or unexplored skills.
export function plan(rows: Mastery[], rng: Rng) {
  const due = rows.filter(r => r.ready);
  // Leave room for overdue skills even when the same difficult ones keep coming back.
  if (due.length > 13) due.sort((a, b) => a.due! - b.due!);
  const weak = rows.filter(r => r.missedToday || (r.due === null && r.loss > 0 && r.status !== 'Secure'));
  const focus = [...due, ...weak].map(r => r.id);
  const revise = focus.slice(0, 13);
  for (let round = 0; round < 2; round++) {
    for (const id of focus.slice(0, 5)) {
      if (revise.length < 13) revise.push(id);
    }
  }
  const known = rows.filter(r => r.due === null && !focus.includes(r.id)).map(r => r.id);
  const fresh = skills.filter(id => !rows.some(r => r.id === id));
  const rest = [...rng.shuffle(known).slice(0, 2), ...rng.shuffle(fresh), ...rng.shuffle(known),
    ...rows.filter(r => r.due !== null && !r.ready).sort((a, b) => a.lastDay - b.lastDay).map(r => r.id)];
  for (const id of rest) {
    if (revise.length === MISSION_SIZE) break;
    if (!revise.includes(id)) revise.push(id);
  }
  // Interleave without giving the child a visible topic sequence.
  const pool = rng.shuffle(revise);
  const order: string[] = [];
  while (pool.length) {
    const next = pool.find(id => id !== order.at(-1));
    if (next) order.push(pool.splice(pool.indexOf(next), 1)[0]);
    else {
      const id = pool.pop()!;
      const gap = order.findIndex((v, i) => v !== id && order[i - 1] !== id);
      order.splice(gap, 0, id);
    }
  }
  return order;
}

function draw(id: string, rng: Rng, used: Set<string>, history: History, like?: ItemQuestion) {
  const target = targets.get(id);
  const types = target ? ['g-find-word', 'g-word-class', ...(id.startsWith('g-') ? [id] : [])] : [id];
  let fallback: ItemQuestion | undefined;
  for (let n = 0; n < 6; n++) {
    const type = like && n < 2 ? like.typeId : rng.pick(types);
    const level = like?.difficulty ?? rng.pick([1, 2, 3] as const);
    const q = gpsQuestion(type, level, rng, used, history, target ? { focus: { targets: [target] } } : undefined);
    if (!q?.sourceId || used.has(q.sourceId)) continue;
    if (!history.has(q.sourceId)) return q;
    if (!fallback || history.get(q.sourceId)!.last < history.get(fallback.sourceId!)!.last) fallback = q;
  }
  return fallback;
}

export function focusedQuestions(attempts: Attempt[], id: string, code: string) {
  const rng = createRng('focus-' + code);
  const used = new Set<string>();
  const history = englishHistory(attempts);
  const questions: ItemQuestion[] = [];
  for (let i = 0; i < 12 && questions.length < 5; i++) {
    const q = draw(id, rng, used, history);
    if (q) {
      questions.push(q);
      used.add(q.sourceId!);
    }
  }
  return questions;
}

export function missionQuestions(attempts: Attempt[], profileId: string, today: number, code: string) {
  const rng = createRng('mission-' + code);
  const history = englishHistory(attempts.filter(a => a.profileId === profileId));
  const used = new Set<string>();
  const questions: ItemQuestion[] = [];
  const order = plan(mastery(attempts, profileId, today), rng);
  for (const id of [...order, ...rng.shuffle(skills)]) {
    if (questions.length === MISSION_SIZE) break;
    const q = draw(id, rng, used, history);
    if (q) {
      questions.push(q);
      used.add(q.sourceId!);
    }
  }
  return questions;
}

export function followUps(id: string, original: ItemQuestion, attempt: Attempt, index: number) {
  const used = new Set(attempt.questions.flatMap(q => 'sourceId' in q && q.sourceId ? [q.sourceId] : []));
  const rng = createRng(attempt.paperCode + '-coach-' + index);
  const questions: ItemQuestion[] = [];
  // Keep the contrast that caused the slip, even within a broad word-class skill.
  const prompt = original.body.flatMap(b => b.b === 'text' ? [b.text] : []).join(' ');
  const contrast = id === 'g-pronouns' && /possessive/i.test(prompt) ? /possessive/i :
    id === 'g-prepositions' && /\b(until|after|before|since)\b/i.test(prompt + ' ' +
      (original.input.kind === 'words' ? original.input.tokens.join(' ') : '')) ? /in which sentence is .* a preposition/i : null;
  if (contrast) {
    const options = GPS_ITEMS.filter(i => i.type === id && !used.has(i.id) && contrast.test(i.prompt));
    for (const item of rng.shuffle(options).slice(0, 2)) {
      used.add(item.id);
      questions.push(fromGpsItem(item, rng));
    }
  }
  for (let n = questions.length; n < 2; n++) {
    const q = draw(id, rng, used, new Map(), original);
    if (q) {
      used.add(q.sourceId!);
      questions.push(q);
    }
  }
  return questions;
}
