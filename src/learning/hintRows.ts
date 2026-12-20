import { awaitingMark, isBlank, maxMarks } from '../answer/answer';

import { PAPER_NAME } from '../gen/catalog';
import { isItem } from '../gen/types';
import { hintsAllowed, type Attempt } from '../store/model';

import { skillName, skillOf } from './mastery';

export function hintRows(attempts: Attempt[], since: number, subject: string) {
  return attempts
    .flatMap((a) =>
      !hintsAllowed(a) ||
      !Array.isArray(a.hintLevels) ||
      (subject !== 'all' && subject !== (a.paper === 'reasoning' ? 'maths' : 'english'))
        ? []
        : a.questions.flatMap((q, i) => {
            const at = a.markedAt[i],
              level = a.hintLevels?.[i],
              answer = a.answers[i];
            if (
              at == null ||
              at < since ||
              level == null ||
              ![0, 1, 2, 3].includes(level) ||
              a.marks[i] == null ||
              awaitingMark(q, answer) ||
              !isItem(q)
            )
              return [];
            return [
              {
                id: a.id,
                at,
                i,
                paper: a.detective ? 'Detective Mode' : PAPER_NAME[a.paper],
                skill: skillName(skillOf(q)),
                level,
                status: isBlank(answer) ? 'Blank' : a.marks[i] === maxMarks(q) ? 'Full marks' : 'Partial or wrong',
              },
            ];
          }),
    )
    .sort((a, b) => b.at - a.at);
}
