type Trio = [string, string, string];

export function voiceTask(text: string, options: string[]): Trio | undefined {
  const [ask, line, extra] = text.split('\n');
  const original = ask.match(/['“‘](.+)[’”']$/)?.[1] || line;
  if (/passive.*second sentence/i.test(ask))
    return [
      'Compare “' + line + '” with “' + extra + '”.',
      'Which noun has moved to the front? Look for the person responsible in each version.',
      'Ask what the second version leaves unknown. Which option describes the change in focus?',
    ];
  if (/^Why might/i.test(ask))
    return [
      original
        ? 'Imagine the scene in “' + original + '” without knowing who did it.'
        : 'Compare “A gust broke the branch” with “The branch was broken”. Which detail disappears?',
      'Compare the first noun in each version. What does a reader notice first?',
      'Would the sentence still work if the writer did not know the doer? Choose the reason that explains that effect.',
    ];
  if (/true for the passive/i.test(ask))
    return [
      'Try each claim on “The goal was scored by Jay”.',
      'Remove “by Jay”. The goal still receives the action.',
      'Which features stayed in both examples? Check each claim against both.',
    ];
  if (/who did the action\?/i.test(text) && line)
    return [
      'Picture “' + line + '” happening.',
      'Find the action. What was affected by it?',
      'Read the group starting with “by”. Who could perform the action in an active sentence?',
    ];
  if (/does not tell us who/i.test(ask))
    return [
      'Look for the action in “' + options[0] + '”.',
      'Check for a form of be and a past participle. Which sentences name a doer?',
      'Try asking “by whom?” after each action. Find the passive sentence that leaves this unanswered.',
    ];
  if (/___/.test(text))
    return [
      'Find the receiver in “' + (extra || line || ask) + '”. Is it singular or plural?',
      'Choose a form of be that agrees with the receiver. Keep the original time.',
      'Follow the helper with the past participle. Read the sentence with the doer after “by”.',
    ];
  const change = ask.match(
    /\b(active|passive)(?: voice)? version|\b(?:into|in|to) (?:the )?(active|passive)\b/i,
  );
  const active = /emphasises.*doer/i.test(ask) || (change?.[1] || change?.[2])?.toLowerCase() === 'active';
  if (original && change) {
    const by = original.match(/\bby (.+?)[.!?]?$/i)?.[1];
    return [
      'Picture “' + original + '” Who performs the action and what receives it?',
      active && by
        ? 'The group “' + by + '” after “by” names the doer. Keep the same action and tense.'
        : 'Mark the doer and the receiver in “' +
          original +
          '” Keep their roles and the time of the action unchanged.',
      active
        ? 'Start with the doer. Check that it performs the original action. Reject a change from simple to continuous or a change of time.'
        : 'Put the receiver first. Match a form of be to it and follow with the past participle. Keep the doer after “by” if named.',
    ];
  }
  if (options.length > 1 && active)
    return [
      'Find the subject in “' + options[0] + '” What action happens?',
      'Now read “' + options[1] + '” Does the subject carry out that action?',
      'Choose the sentence whose subject performs the action. A doer named only after “by” is not that subject.',
    ];
}

const memory: Record<string, string> = {
  criticism: 'Listen for the ending -ism. Keep the c from the root, even though it sounds like s.',
  answer: 'A silent w comes straight after the s. Think of the start of “swan”.',
  bicycle: 'The prefix bi- means two. The second part has a y, as in “cycle”.',
  centre: 'In British English put the r before the final e, as in “metre”.',
  complete: 'The long e sound is split by t. Think of the e–t–e pattern.',
  consider: 'Split after con-. The unstressed ending uses -er.',
  continue: 'Keep the opening con- and the final -ue, as in “value”.',
  decide: 'The middle c sounds like s. The last syllable uses i–d–e.',
  describe: 'Keep the s before the c. End with the split vowel i–b–e.',
  extreme: 'Begin with ex-. Listen for the long e written e–m–e.',
  interest: 'Keep all three vowel sounds on paper, even if you say only two syllables. Start with inter-.',
  material: 'Split off the ending -ial. Keep the e in the second syllable.',
  minute: 'For the time unit, the second vowel is u. Keep the silent final e.',
  notice: 'The final s sound is written -ce, as in “office”.',
  perhaps: 'Split at the h. Keep the r in the first part and the p before the last s.',
  potatoes: 'For this plural keep the o, then add -es.',
  promise: 'Listen to the last syllable. Its short vowel is i and it ends in -se.',
  strange: 'Keep the three opening consonants together. End with -nge, as in “change”.',
  woman: 'One person. The last syllable has the same spelling as “man”.',
  women: 'More than one. The last syllable has the same spelling as “men”.',
  actual: 'Say three parts. Keep the t before the u and finish with -al.',
  average: 'The middle syllable has an e even when you say it quickly. End with -age.',
  bruise: 'The long oo sound uses ui, as in “fruit”. Finish with -se.',
  cemetery: 'The first three vowel letters are all e. End with -ery.',
  controversy: 'Split off the opening contro-. Keep the r before the last s and finish with y.',
  criticise: 'Start from “critic”. Use the British ending -ise here.',
  develop: 'Use an e in each of the first two syllables. Stop at p.',
  identity: 'Break off the ending -ity. Keep the t before that ending too.',
  language: 'Keep the u after g even when you say it quickly. End with -age.',
  persuade: 'Start with per-. The w sound after s is written with u.',
  sacrifice: 'Use single consonants throughout. The final s sound is written -ce.',
  sincere: 'The two s sounds have different spellings. Use s first and c before e.',
  decency: 'Change the ending of “decent” from -ent to -ency.',
  vacancy: 'Change the ending of “vacant” from -ant to -ancy.',
  hesitancy: 'Change the ending of “hesitant” from -ant to -ancy.',
  refer: 'Start with re-. The stressed ending -fer needs one final r in the base word.',
  prefer: 'The prefix is pre-. Use a single r at the end of the base word.',
  transfer: 'Keep the s at the end of trans-. The second part ends in -fer.',
  redo: 'The prefix re- means again. Attach it to the action without a space.',
};
export function spellingStep(word: string, note: string, type: string) {
  const w = word.toLowerCase();
  const pairs = [...w.matchAll(/([bcdfghjklmnpqrstvwxyz])\1/g)].map(
    (m) => 'double ' + m[1] + ' in slots ' + (m.index + 1) + ' and ' + (m.index + 2),
  );
  const cues: Record<string, string> = {
    eighth:
      'Listen for the final th sound. The t that starts that sound is already in the number. Write it only once.',
    although:
      'This joining word introduces a contrast. Its final four letters have the same sound as the end of dough.',
    thorough:
      'Think of a very careful check. Start with th, keep the r in the middle and use the four-letter ending found in dough.',
    ought:
      'The opening sound rhymes with caught. Use the four-letter group found in bought before the final consonant.',
    amateur: 'The first and third letters are the same vowel. The borrowed French ending is -eur.',
    knowledge: 'Keep the silent k at the start, even though you hear n. The final sound uses -dge.',
    regular: 'Listen for the middle syllable written gu. The ending is -lar, as in similar.',
    recognise: 'Use a single c followed by a vowel, then gn. The British ending here is -ise.',
    library:
      'There are two separate r sounds in careful speech. Keep one after b and one before the final y.',
    february: 'Keep the r just after b, even when it is hard to hear. The month ends in -ary.',
    separate: 'Use an a between p and r. Picture a rat hiding in the middle.',
    forty: 'Think of four tens. The base number loses its u before the ending -ty.',
    truly: 'Start with true. Drop its final e before adding the adverb ending.',
    environment: 'Keep the n immediately before -ment. Listen for the iron sound in the middle.',
    receive: 'The long ee sound follows c here. Write e before i.',
    harass: 'Use one r in the middle and double s at the end.',
    guarantee: 'Keep the gua- opening of guard. The final long vowel needs two identical letters.',
    're-sign': 'Is someone signing again or leaving a job? Use a hyphen for doing the action again.',
    're-cover':
      'Is someone putting on a new covering or getting better? A hyphen signals doing the action again.',
  };
  if (cues[w]) return cues[w];
  if (w === 'occurred')
    return 'Keep the double c in the root. The stress falls on the last syllable, so write double r before adding -ed.';
  if (w.includes('-')) {
    const [prefix, root] = w.split('-');
    return (
      'Does the prefix mean ' +
      (prefix === 'co' ? 'together or shared' : 'again') +
      '? ' +
      (prefix.at(-1) === root[0]
        ? 'Notice the two identical vowels at the join. '
        : 'Keep the root starting with “' + root[0] + '” intact. ') +
      (['co-exist', 'co-operate', 'co-ordinate'].includes(w)
        ? 'Both joined and hyphenated forms work here.'
        : 'Place a hyphen at the join.')
    );
  }
  const ending = w.match(/(?:cious|tious|cial|tial|ible|able|ance|ence|ibly|ably|tion|sion|ous)$/)?.[0];
  const detail = note
    .replace(/UK spelling: /g, '')
    .split(/[:;]/)
    .find(
      (part) =>
        /stress|before|forget|single|one [a-z]\b|becomes|ends in|after c|UK spelling|silent|doubles|no [a-z]\b|related to|except y|vowels in a row/i.test(
          part,
        ) &&
        !part
          .toLowerCase()
          .replace(/[^a-z]/g, '')
          .includes(w) &&
        !/[+]| plus /.test(part),
    )
    ?.trim();
  if (pairs.length && type !== 's-homophones')
    return (
      'Count from the first letter. Look for ' +
      pairs.join(' and then ') +
      '. ' +
      (memory[w] ||
        [detail, ending ? 'Check the ending -' + ending : ''].filter(Boolean).join('. ') ||
        'Cover the pairs and write them again from memory.')
    );
  if (memory[w]) return memory[w];
  if (detail && type !== 's-homophones' && w !== 'breathe')
    return (
      'Check this spelling clue: ' +
      detail +
      '. ' +
      (ending ? 'Look for -' + ending + ' at the end.' : 'Say that part slowly and check your attempt.')
    );
  if (w === 'fair')
    return 'Do you mean equal treatment or the cost of a journey? For equal treatment, use the vowel pattern in “chair”.';
  if (w === 'plane')
    return 'Think of a flying machine or a flat surface. For these meanings use the split vowel in “made”.';
  if (w === 'compliment')
    return 'Is someone giving praise or completing a set? For praise, remember the i in “I like it”.';
  // Only print a curated note if it cannot reconstruct the target by joining its chunks.
  if (type === 's-homophones' && note) {
    const meaning = note
      .replace(new RegExp('\\b' + w + '\\b', 'gi'), '___')
      .replace(/british english/gi, 'British English')
      .replace(/\bi have\b/gi, 'I have');
    if (meaning.includes('___'))
      return (
        'Check the meaning in the sentence. Remember that ' +
        meaning +
        '. Which spelling carries that meaning?'
      );
  }
  const safe = note.split(/[;:]/)[0].trim();
  if (
    safe &&
    !safe
      .toLowerCase()
      .replace(/[^a-z]/g, '')
      .includes(w.replace(/[^a-z]/g, '')) &&
    /sound|silent|ending|ends in|rhymes|makes|spelt|not |never |drops|starts|^-|^double/i.test(safe)
  )
    return (
      'Say the tricky part slowly. Remember this pattern — ' + safe + '. Check that part again after writing.'
    );
  const silent = note.match(/\bsilent ([a-z])\b/i);
  if (w === 'breathe')
    return 'Compare the noun breath with the action you do. A silent e at the very end changes the vowel sound.';
  if (silent)
    return (
      'One letter is silent. Picture a “' +
      silent[1] +
      '” in position ' +
      (w.indexOf(silent[1]) + 1) +
      '. Mark it even though you cannot hear it.'
    );
  if (w.includes('ough'))
    return (
      'Listen for the tricky sound after the first ' +
      w.indexOf('ough') +
      ' letters. The same four letters occur in both “' +
      (w === 'though' ? 'dough' : 'though') +
      '” and “' +
      (w === 'rough' ? 'tough' : 'rough') +
      '”, but their sounds differ.'
    );
  if (w.includes('ie') || w.includes('ei')) {
    const pair = w.match(/ie|ei/)![0];
    return (
      'Listen again near letter ' +
      (w.indexOf(pair) + 1) +
      '. The vowel pair here has the same letter order as in “' +
      (pair === 'ie' ? (w === 'field' ? 'chief' : 'field') : w === 'eight' ? 'weigh' : 'eight') +
      '”.'
    );
  }
  const suffix = w.match(
    /(cious|tious|cial|tial|tion|sion|able|ible|ence|ance|ous|ent|ant|ture|sure|ment|ness|ful|less|ly|ing|ed)$/,
  )?.[1];
  if (suffix && w.length > suffix.length + 1)
    return (
      'Find the letter “' +
      w[w.length - suffix.length - 1] +
      '” just before the ending. The last ' +
      suffix.length +
      ' letters form the pattern “-' +
      suffix +
      '”. Say the part before it slowly, then join the two.'
    );
  const doubles = [...w.matchAll(/([a-z])\1/g)];
  if (doubles.length)
    return (
      'Listen for a sound written twice. Mark pairs starting at ' +
      doubles.map((m) => 'position ' + (m.index + 1)).join(' and ') +
      '. Check each pair before moving on.'
    );
  const prefix = w.match(/^(dis|un|mis|pre|inter|sub|re|in|im)/)?.[0];
  if (prefix && w.length > prefix.length + 3)
    return (
      'Group the opening “' +
      prefix +
      '” together. Cover those letters and sound out the remaining part separately.'
    );
  const group = w.match(/ph|ch|sh|th|qu|ck|wh|ea|oa|ai|ou|au|oo|ee|ow|aw|ur|ir|or|ar/);
  if (group)
    return (
      'At position ' +
      (group.index! + 1) +
      ', group “' +
      group[0] +
      '” together. Say that part aloud, cover it and write the pair from memory.'
    );
  const i = Math.floor(w.length / 2);
  return (
    'Say the word slowly, then cover your attempt. Picture the middle pair “' +
    w.slice(i - 1, i + 1) +
    '” in slots ' +
    i +
    ' and ' +
    (i + 1) +
    '. Write it again and check that join.'
  );
}
