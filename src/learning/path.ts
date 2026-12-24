import { emptyAnswer, isBlank, isCorrect } from '../answer/answer';
import { READING_TEXTS, SPELLING_WORDS } from '../english/bank';
import { englishHistory, freshFirst, type History } from '../english/history';
import { gpsQuestion } from '../english/gps/paper';
import { readingQuestions } from '../english/reading';
import { spellingQuestion } from '../english/spelling';
import { calculationKey } from '../gen/paper';
import { buildMathsPractice } from '../gen/practice';
import { reasoningKey } from '../gen/reasoning/paper';
import { createRng } from '../gen/rng';
import { isItem, SUBJECT_OF, type AnyQuestion, type PaperKind, type Difficulty } from '../gen/types';
import { localDay } from '../stats/daily';
import { createAttempt, setAnswer, type Attempt, type PathTask } from '../store/model';
import { catalogue, evidence, facet, ranking, skillId } from './evidence';
import { targets } from './mastery';

export const pathNames = { adaptive: 'Adaptive practice', checkup: 'Skill check', challenge: 'Challenge round' };
export function identity(q: AnyQuestion) {
  return isItem(q)
    ? q.format === 'reasoning'
      ? reasoningKey(q)
      : (q.sourceId ?? JSON.stringify(q.body))
    : calculationKey(q.parts);
}
function draw(
  paper: PaperKind,
  id: string,
  level: Difficulty,
  seed: string,
  used: Set<string>,
  history: History,
  match?: string,
) {
  const rng = createRng(seed);
  const distance = (q: AnyQuestion) => Math.abs(q.difficulty - level) + (match && facet(q) !== match ? 1 : 0);
  if (paper === 'arithmetic' || paper === 'reasoning') {
    return buildMathsPractice(seed, paper, [id], 12, new Set(history.keys()))
      .filter((q) => (!isItem(q) || q.input.kind !== 'self') && !used.has(identity(q)))
      .sort((a, b) => distance(a) - distance(b))[0];
  }
  if (paper === 'gps') {
    const target = targets.get(id);
    const types = target ? ['g-find-word', 'g-word-class', ...(id.startsWith('g-') ? [id] : [])] : [id];
    let best: AnyQuestion | undefined;
    for (const type of rng.shuffle(types)) {
      const q = gpsQuestion(type, level, rng, used, history, target ? { focus: { targets: [target] } } : undefined);
      if (!q || used.has(identity(q)) || skillId(q) !== id) continue;
      if (!best || distance(q) < distance(best)) best = q;
    }
    return best;
  }
  const pool =
    paper === 'reading'
      ? READING_TEXTS.flatMap((t) => readingQuestions(t, rng)).filter((q) => q.input.kind !== 'self')
      : SPELLING_WORDS.map(spellingQuestion);
  return freshFirst(
    pool.filter((q) => q.typeId === id && !used.has(identity(q))),
    identity,
    history,
    rng.shuffle,
  ).sort((a, b) => distance(a) - distance(b))[0];
}

export function createPath(
  profile: string,
  attempts: Attempt[],
  paper: PaperKind,
  path: PathTask,
  now: number,
  code: string,
) {
  if (path.skill && !catalogue(paper).includes(path.skill)) return null;
  const data = evidence(attempts, SUBJECT_OF[paper], localDay(now));
  const history = englishHistory(attempts);
  const ranks = ranking(data, paper, path.mode === 'checkup');
  const ids = path.skill ? [path.skill] : ranks;
  // Reading practice includes only items that can be marked immediately.
  if (!ids.length) return null;
  const count = path.mode === 'checkup' ? 6 : 10;
  const used = new Set<string>(),
    questions: AnyQuestion[] = [];
  // Keep a complete snapshot for offline resume. Adapt only the next unanswered slot.
  for (let i = 0; i < count; i++) {
    const prior = data.levels.find((l) => l.id === ids[i % ids.length]);
    const level = path.mode === 'challenge' ? 3 : path.mode === 'checkup' || (prior?.rate ?? 0) >= 80 ? 2 : 1;
    let q: AnyQuestion | undefined;
    for (const id of [...ids.slice(i % ids.length), ...ids.slice(0, i % ids.length), ...ranks]) {
      q = draw(paper, id, level, code + '-' + i, used, history);
      if (q) break;
    }
    if (!q) return null;
    questions.push(q);
    used.add(identity(q));
  }
  return {
    ...createAttempt(profile, 'practice', code, questions, now, undefined, paper),
    path,
    topic: pathNames[path.mode],
  };
}

export function checkStep(a: Attempt, i: number, history: History = new Map()): Attempt {
  if (!a.path || a.path.mode !== 'adaptive' || a.current !== i || a.answers[i]?.checked || a.completedAt != null) return a;
  const answer = a.answers[i],
    q = a.questions[i];
  const locked = setAnswer(a, i, { ...(answer ?? emptyAnswer()), checked: true });
  if (i === a.questions.length - 1) return locked;
  const helped = !!a.hintLevels?.[i];
  const right = isCorrect(q, answer);
  const step = right && !helped ? 1 : helped && right ? 0 : -1;
  const level = Math.max(1, Math.min(3, q.difficulty + step)) as Difficulty;
  const repeat = !right || helped || isBlank(answer);
  const id = repeat ? skillId(q) : skillId(a.questions[i + 1]);
  const used = new Set(a.questions.map(identity));
  const next = draw(a.paper, id, level, a.paperCode + '-next-' + i, used, history, repeat ? facet(q) : undefined);
  const questions = [...a.questions];
  if (next) questions[i + 1] = next;
  else {
    const spare = questions.findIndex((item, k) => k > i && skillId(item) === id);
    if (spare > i + 1) [questions[i + 1], questions[spare]] = [questions[spare], questions[i + 1]];
  }
  return {
    ...locked,
    questions,
    ...(repeat && skillId(questions[i + 1]) === id ? { followUp: [...(a.followUp ?? []), i + 1] } : {}),
  };
}
