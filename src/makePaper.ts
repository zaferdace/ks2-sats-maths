import { createPath } from './learning/path';
import { buildDetective } from './learning/detective';
import { buildGpsPaper, buildGpsPractice } from './english/gps/paper';
import { englishHistory } from './english/history';
import { buildReading, dailyReading } from './english/reading';
import { buildSpellingTest } from './english/spelling';
import { maxMarks } from './answer/answer';
import { MOCK_MINUTES } from './gen/exam';
import { generatePaper } from './gen/paper';
import { buildMathsPractice } from './gen/practice';
import { seenReasoningItems } from './gen/reasoning/bank';
import { generateReasoningPaper } from './gen/reasoning/paper';
import { SUBJECT_OF, type AnyQuestion } from './gen/types';
import { newPaperCode } from './gen/rng';
import { focusedQuestions, missionQuestions, MISSION_SIZE } from './learning/mission';
import { localDay } from './stats/daily';
import { hintsAllowed, createAttempt, type Attempt, type StartRequest } from './store/model';

export function makePaper(...args: Parameters<typeof buildAttempt>): Attempt | null {
  const a = buildAttempt(...args);
  if (!a) return null;
  if (args[2].mock) return { ...a, mock: true };
  return hintsAllowed(a) ? { ...a, hintLevels: a.questions.map(() => 0) } : a;
}

function buildAttempt(
  profileId: string,
  attempts: Attempt[],
  request: StartRequest,
  now: number,
  code = newPaperCode(),
): Attempt | null {
  const { paper, mode, size, types, groups, topic, mock, grammarTopic } = request;
  if(request.path && mode==='practice'&&!mock)return createPath(profileId,attempts.filter(a=>a.profileId===profileId),paper,request.path,now,code);
  if (request.retry?.length) return { ...createAttempt(profileId,'practice',code,request.retry,now,undefined,paper,request.level), topic:'Retry mistakes' };
  if (request.detective) return {
    ...createAttempt(profileId, 'practice', code, buildDetective(code), now, undefined, 'reasoning'),
    detective: true, topic: 'Detective Mode',
  };
  if (request.focusSkill) {
    const items = focusedQuestions(attempts.filter(a => a.profileId === profileId), request.focusSkill, code);
    if (items.length !== 5) return null;
    return { ...createAttempt(profileId, 'practice', code, items, now, undefined, 'gps', 'mixed'), topic };
  }
  if (request.mission) {
    const items = missionQuestions(attempts, profileId, localDay(now), code);
    if (items.length !== MISSION_SIZE) return null;
    return { ...createAttempt(profileId, 'practice', code, items, now, undefined, 'gps', 'mixed'),
      mission: true, topic: 'Smart Mixed Practice' };
  }
  // A mock is the real test: mixed levels (easy to hard) and its full length.
  const level = mock ? 'mixed' : (request.level ?? 'mixed');
  // English papers avoid what this pupil has already seen and bring back mistakes.
  const history = () => englishHistory(attempts);
  let questions: AnyQuestion[];
  switch (paper) {
    case 'arithmetic':
      questions = types ? buildMathsPractice(code, 'arithmetic', types, undefined, undefined, request.smart) : generatePaper(code, { mock });
      break;
    case 'reasoning':
      {
        const seen = seenReasoningItems(attempts);
        questions = types ? buildMathsPractice(code, 'reasoning', types, undefined, seen, request.smart) : generateReasoningPaper(code, { seen });
      }
      break;
    case 'gps':
      questions = types ? buildGpsPractice(code, types, level, history(), 10, grammarTopic, request.smart) : buildGpsPaper(code, level, history());
      break;
    case 'spelling':
      questions = buildSpellingTest(code, level, history(), size, groups, request.smart);
      break;
    case 'reading':
      questions = request.smart && types
        ? dailyReading(code, history(), types)
        : buildReading(code, level, history(), mock || size === 3 ? 3 : 1);
      break;
  }
  if (!questions.length || (request.smart && questions.length !== 10)) return null;
  const english = SUBJECT_OF[paper] === 'english';
  const created = createAttempt(profileId, mode, code, questions, now, undefined, paper, english ? level : undefined);
  // Paper 1's time goes with its marks (30 minutes for the real 40), so any mock length is fair.
  const marks = questions.reduce((sum, q) => sum + maxMarks(q), 0);
  const minutes = !mock ? undefined : paper === 'arithmetic' ? Math.round((30 * marks) / 40) : MOCK_MINUTES[paper];
  return {
    ...(request.smart && { smart: true }),
    ...created,
    ...(topic && { topic }),
    ...(minutes && { timeLimitMs: minutes * 60_000 }),
  };
}
