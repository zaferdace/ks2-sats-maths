import { formatCorrect, formatInput, isBlank, plain, type AnswerInput } from '../answer/answer';
import { LABEL, targetOf, type Target } from '../english/gps/generated';
import type { ItemQuestion } from '../gen/types';
import { withArticle } from '../gen/wording';
import { sentences, skillOf, targets } from './mastery';

const clues: Record<Target, string> = {
  det: 'Look for the word that tells you which one, whose or how many before a noun.',
  adj: 'An adjective describes a noun. Try asking “What kind?”',
  noun: 'A noun names a person, place, thing or idea.',
  pron: 'A pronoun can stand in for a whole noun phrase, as in “Mia” becoming “she”.',
  prep: 'Look for a link to a noun or pronoun, as in “through the trees” or “after lunch”.',
  conj: 'A conjunction joins words, phrases or clauses. Try reading the parts on either side.',
  adv: 'An adverb can tell you how, when or where something happens, or change the strength of another word.',
  verb: 'A verb expresses an action or state. Try changing the time of the sentence.',
  modal: 'A modal verb such as might or must goes with another verb to show possibility or necessity.',
};

export function coachTip(q: ItemQuestion, answer: AnswerInput | null): string {
  const { input } = q;
  if (isBlank(answer)) return 'Read the instruction again. Which words tell you what to find?';
  if (input.kind === 'tf') {
    const wrong = q.answer.split(',').findIndex((v, i) => answer?.tf?.[i] !== (v === '1'));
    if (wrong >= 0) return 'Check row ' + (wrong + 1) + ' again. “' + plain(input.statements[wrong]) + '” should be ' + (q.answer.split(',')[wrong] === '1' ? 'true.' : 'false.');
  }
  const selected = answer?.sel ?? [];
  const correct = q.answer.split(',').map(Number);
  if ((input.kind === 'words' || input.kind === 'choice') && selected.length < correct.length && selected.every(i => correct.includes(i))) {
    const missing = correct.filter(i => !selected.includes(i)).map(i => input.kind === 'words' ? input.tokens[i] : plain(input.options[i]));
    return 'You found part of it. Include “' + missing.join(' ') + '” too. Check how many ' + (input.kind === 'words' ? 'words' : 'answers') + ' the question asks for.';
  }
  const id = skillOf(q);
  const target = targets.get(id);
  if (input.kind === 'words' && target) {
    const wrong = selected.find(i => !correct.includes(i));
    if (target === 'prep' && wrong !== undefined) {
      const word = input.tokens[wrong];
      const link = correct.find(i => wrong > i && wrong <= i + 3);
      if (/^(is|was|were|ran|visited|walked|walking|barking|packed|working|travelled|borrow|return)$/i.test(word))
        return '“' + word + '” is part of the verb here. Look for the link starting “' + input.tokens.slice(correct[0],correct[0]+2).join(' ') + '”.';
      if (link !== undefined && !correct.some(i => i > link && i < wrong) && !/^(and|until|who|but)$/i.test(word))
        return '“' + word + '” comes after the link. Read “' + input.tokens.slice(link,wrong+1).join(' ') + '”. The preposition here is “' + input.tokens[link] + '”.';
    }
    const tagged = wrong !== undefined && sentences.get(q.sourceId ?? '')?.tokens[wrong];
    const tag = tagged && targetOf(tagged[1]);
    if (tagged && tag) return '“' + tagged[0] + '” works as ' + withArticle(LABEL[tag]) + ' here. ' + clues[target];
    if (wrong !== undefined && /^(my|his|our|your|their|its)$/i.test(input.tokens[wrong]) && target !== 'det' && input.tokens[wrong + 1]) {
      return 'Check whether “' + input.tokens[wrong] + '” tells you whose thing it is. That is a determiner’s job. ' + clues[target];
    }
  }
  if (id === 'g-active-passive' || id === 'g-voice') {
    const chosen = formatInput(answer, q);
    const tense = /\b(is|are)\b/i.test(chosen) && /\b(was|were)\b/i.test(formatCorrect(q));
    return tense ? 'Is and are put the action in the present. Use was or were to keep it in the past.' :
      'Who does the action? Who receives it? In the passive, the receiver comes first. Keep the original tense.';
  }
  if (id === 'g-object') return 'Ask “What or whom?” after the verb. Take the whole noun phrase, including any determiners and adjectives.';
  if (id === 'g-tense' || id === 'g-verb-forms') return 'Check the helping verb too. “Is running” and “was running” both end in -ing, but only one is in the past.';
  if (target) return clues[target];
  if (input.kind === 'gap') return 'Read the words on each side of the mark. Check where each phrase starts and ends.';
  if (input.kind === 'text') return 'Put your word back into the sentence. Check the ending and the spelling against the answer.';
  return '';
}
