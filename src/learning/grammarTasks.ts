import type { ItemQuestion } from '../gen/types';
type Steps = [string, string, string];

// Use single curly quotes as the inner speech marks. Double quotes delimit UI highlights.
export const highlight = (s: string) =>
  '“' +
  s
    .replace(/[“”]/g, (m) => (m === '“' ? '‘' : '’'))
    .replace(/\*\*|__([^_]+)__/g, '$1')
    .trim() +
  '”';

const probes: Record<string, string> = {
  'g-pronouns': 'Replace a name with the candidate. Does it stand alone or introduce another noun?',
  'g-ellipsis':
    'Restore the omitted words or say the unfinished thought. Is it a pause, an omission or the end of a full sentence?',
  'g-bullet-points':
    'Join each bullet to the lead-in. Check whether they all form sentences or are all parts of one list.',
  'g-object': 'Ask whom or what directly after the action. Keep the entire group naming the receiver.',
  'g-standard-english':
    'Replace the subject with a matching pronoun. Check the verb against that pronoun and the time of the action.',
  'g-formality':
    'Imagine sending the words to a head teacher and then to a friend. Compare contractions, slang and polite requests.',
  'g-verb-forms': 'Move the event from yesterday to right now. Which part of the verb changes?',
  'g-modals':
    'Put the helper before “go”. Does it convey possibility, a duty, permission or certainty without changing “go”?',
  'g-conjunctions':
    'Read the two ideas separately. Decide whether the second gives a reason, an alternative, a time or a contrast.',
  'g-relative-pronouns':
    'Find the noun just before the extra description. Is it a person, a thing or an owner? Check the link matches that job.',
  'g-determiners': 'Put each candidate before “book” or “books”. Can it show whose, how many or which ones?',
  'g-adverbials': 'Move the detail to the front. Ask how, where, when or how often the action happens.',
  'g-end-punctuation':
    'Say the line as the speaker. Is it asking directly, giving an instruction, making a statement or exclaiming?',
  'g-apostrophes':
    'Write the owner on its own first. A plural ending in s takes the mark after that s. Other owners normally take ’s.',
  'g-antonyms':
    'Picture the opposite of the original situation. Keep the same word class when you swap the meaning.',
  'g-capitals':
    'Mark the first word, “I” and actual names. Decide which labels name a specific person or place rather than a whole category.',
  'g-speech':
    'Separate the words said aloud from the words telling you who spoke. The speaker’s own punctuation belongs before the closing mark.',
  'g-prefixes':
    'Split off the beginning. Check both the spelling at the join and the change in meaning of the remaining root.',
  'g-synonyms':
    'Substitute the new word in the same situation. Keep the original meaning, strength and tone.',
  'g-parenthesis':
    'Cover the interruption and join the two outside parts. Then look for matching marks around what you covered.',
  'g-suffixes':
    'Identify the root first. Test what the new ending creates by putting it after “the”, “to” or “very”.',
  'g-colons-semicolons':
    'Check whether the words after the break explain a complete opening or form another closely related complete sentence.',
  'g-hyphens': 'Read the two words as one description. Does linking them change which words belong together?',
  'g-word-families':
    'Remove the added beginnings and endings. Compare the root meanings and watch for a change of spelling.',
  'g-contractions':
    'Expand the shortened form. Put the apostrophe exactly where letters disappear, keeping the remaining letters in order.',
  'g-homophones':
    'Say the alternatives aloud. Replace each with its meaning to see which spelling fits the sentence.',
  'g-subject':
    'Find the main action. Replace the whole group doing it with “they” or “it” and check that the verb still has a subject.',
  'g-fronted':
    'Read up to the first comma. Can you move that opening to the end while keeping the same action?',
  'g-sentence-type':
    'Look at word order. An instruction can start with a verb and an unspoken “you”. A question usually puts a helper before its subject.',
  'g-commas':
    'Read each side of the break. Does it separate list items, close an opening detail or mark extra information?',
  'g-clauses':
    'Start at the linking word and include its subject and verb. Stop where the independent idea begins.',
  'g-main-clause':
    'Cover the dependent clause with its linking word. Test whether what remains stands alone.',
  'g-noun-phrase':
    'Find the naming word and collect its determiner and descriptions. Stop before the main verb.',
  'g-subjunctive': 'Imagine a formal request. Try the plain verb after the subject, without adding an s.',
  'g-prepositions': 'Check whether a noun group follows the link, or whether a whole clause follows it.',
  'g-tense': 'Find the subject and the verb attached to it. Look for a helper before deciding the time.',
  'g-voice': 'Identify who acts. Does the subject perform the action or receive it?',
  'g-active-passive': 'Keep the time and meaning fixed while moving the focus between the doer and receiver.',
  'g-find-word': 'Read the words beside the target. Replace it with another word doing the same job.',
  nouns: 'Test common nouns after “the” or “a”. People and places can also have names that stand alone.',
  verbs: 'Move the action from today to yesterday. Which word needs to change?',
  adjectives: 'Find the noun. Which word describes it and can be replaced by “unusual”?',
};
const meanings: Record<string, string> = {
  too: 'also or more than needed',
  one: 'a single thing',
  won: 'succeeded in a contest',
  were: 'a past form of be',
  night: 'the time after sunset',
  knight: 'an honoured warrior',
  brake: 'slow a vehicle',
  break: 'damage or a pause',
  except: 'apart from',
  accept: 'agree to take',
  dessert: 'a sweet course',
  desert: 'a dry region or to abandon',
  stationary: 'not moving',
  stationery: 'writing materials',
  there: 'a place or existence',
  their: 'belonging to them',
  "they're": 'they are',
  your: 'belonging to you',
  "you're": 'you are',
  its: 'belonging to it',
  "it's": 'it is or it has',
  affect: 'to influence',
  effect: 'a result',
  principle: 'a rule or belief',
  principal: 'main or a head teacher',
  where: 'a place',
  wear: 'put on clothing',
  weather: 'conditions outside',
  whether: 'a choice',
  of: 'a connection',
  have: 'a helper before a past participle',
  to: 'direction or a verb link',
  two: 'a number',
  hear: 'use your ears',
  here: 'in this place',
  allowed: 'permitted',
  aloud: 'out loud',
  practice: 'a training session',
  practise: 'to train',
  advice: 'guidance',
  advise: 'to give guidance',
  whose: 'belonging to whom',
  "who's": 'who is or who has',
};
export function probe(skill: string, text: string, rule: string) {
  if (skill === 'g-verb-forms' || skill === 'g-tense') {
    if (/perfect (continuous|progressive)/i.test(text))
      return 'Look for a form of have followed by been and an -ing verb. Check the first helper for time.';
    if (/perfect/i.test(text))
      return 'Look for have or has for the present, had for the past, plus a past participle. A simple past verb alone will not do.';
    if (/progressive|continuous/i.test(text))
      return 'Find a form of be before an -ing verb. Use the helper to tell whether the action is ongoing now or was ongoing then.';
    if (/simple past/i.test(text))
      return 'Try the action with “yesterday”. Look for a finished event, including irregular past forms, without a progressive or perfect helper.';
    if (/simple present/i.test(text))
      return 'Try “every day” with the action. Check the subject agrees with the verb and look out for continuous or future forms.';
    if (/future/i.test(text))
      return 'Place the event after now. Look for a helper before the action and check whether it describes something ongoing.';
  }
  if (skill === 'g-apostrophes') {
    if (/not need|unnecessary|incorrect|plural/i.test(text))
      return 'Ask if anything belongs to the noun or if letters are missing. A simple plural needs no apostrophe.';
    if (/contract|missing letters|omission/i.test(text)) return probes['g-contractions'];
  }
  if (skill === 'g-formality' && /informal/i.test(text))
    return 'Imagine speaking to a close friend. Test for shortened words and everyday expressions that sound out of place in a formal letter.';
  if (skill === 'g-ellipsis' && /name|called/i.test(text))
    return 'Count the dots. Think of a voice trailing away or part of a quotation being left out.';
  return probes[skill] || rule;
}

// Compare actual alternatives, even after the paper builder shuffles them.
function contrast(options: string[]) {
  const first = options[0];
  const second = options.slice(1).sort((x, y) => common(first, y) - common(first, x))[0];
  if (!second) return highlight(first);
  if (/[“”]/.test(first + second)) return highlight(first) + ' and ' + highlight(second);
  if (first.length + second.length < 130) return highlight(first) + ' and ' + highlight(second);
  const x = first.split(/\s+/),
    y = second.split(/\s+/);
  let i = 0;
  while (i < x.length && x[i] === y[i]) i++;
  return [x, y].map((words) => highlight(words.slice(Math.max(0, i - 2), i + 4).join(' '))).join(' and ');
}
function common(a: string, b: string) {
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return i;
}

export function grammarTask(q: ItemQuestion, skill: string, text: string, rule: string): Steps {
  const options = q.input.kind === 'choice' ? q.input.options : [];
  const lines = text.split('\n');
  const first = lines[0].replace(/\btick (one|two|three)\b/gi, 'Choose $1');
  const embedded = first.match(/(?:[?:] |sentence )['‘](.+)['’]\.?$/)?.[1];
  const example = lines.length > 1 ? lines.at(-1)! : embedded || options[0] || first;
  const prompt = highlight(example);
  const test = probe(skill, text, rule);
  const pair = options.length
    ? options.every((x) => x.length < 22) && options.length > 2
      ? options.map(highlight).join(', ')
      : contrast(options)
    : prompt;
  if (
    skill === 'g-standard-english' &&
    /\b(nothing|never|nobody|nowhere|no one)\b/i.test(text + ' ' + options.join(' ')) &&
    /n['’]t|not\b/i.test(text + ' ' + options.join(' '))
  )
    return [
      'Read ' + prompt + ' aloud. Which words already make the idea negative?',
      'Expand shortened verbs. Count negative words such as “not”, “nothing” and “never” in each clause.',
      'Compare ' +
        pair +
        '. In Standard English use one negative for that idea. What would change if you used an any-word instead?',
    ];
  if (skill === 'g-speech' && options.some((x) => /[“”]/.test(x)))
    return [
      'Read the words aloud in ' + prompt + '. Where does the speaker stop talking?',
      'Cover the reporting clause. Check that the punctuation belonging to the spoken words is inside the speech marks.',
      'Compare ' +
        pair +
        '. Point to the closing speech mark in each. Is it after the final spoken punctuation and before the reporting words? Check every option.',
    ];
  const target = q.body.flatMap((b) =>
    b.b === 'text' ? [...b.text.matchAll(/__([^_]+)__/g)].map((m) => m[1]) : [],
  )[0];
  const gap = example.match(/(?:\S+\s+){0,3}_{3,}(?:\s+\S+){0,3}/)?.[0];
  const anchor = target || gap || example;
  const senses =
    skill === 'g-homophones'
      ? options
          .map((x) => x.toLowerCase().replaceAll('’', "'"))
          .filter((x) => meanings[x])
          .map((x) => highlight(x) + ' means ' + meanings[x])
          .join('. ')
      : '';
  const marked = q.body.flatMap((b) =>
    b.b === 'text' ? [...b.text.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1]) : [],
  );
  const root = marked.at(-1);
  if (skill === 'g-prefixes' && root && /^add a prefix to .*opposite/i.test(first)) {
    const model: Record<string, string> = {
      tidy: 'happy → unhappy',
      honest: 'agree → disagree',
      legal: 'logical → illogical',
      responsible: 'regular → irregular',
    };
    if (model[root])
      return [
        'Keep the root “' + root + '” intact. Which beginning reverses the meaning?',
        'Try a related example: ' + model[root] + '. Separate the added letters from the second word.',
        'Move that beginning to “' +
          root +
          '”. Read both versions in the same sentence. Did the meaning reverse?',
      ];
  }
  if (skill === 'g-suffixes' && root && /^add the suffix/i.test(first)) {
    const suffix = marked[0];
    return [
      'Mark the last letter of “' + root + '” before attaching “' + suffix + '”.',
      root.endsWith('y')
        ? 'Compare happy → happiness. A consonant followed by y can change to i here.'
        : root.endsWith('e')
          ? 'A vowel starts this ending. Compare how the final e disappears in create → creation.'
          : 'Read the base on its own. Here the whole base can stay before the new ending.',
      'Join the pieces without the hyphen. Check the join and count the letters of the ending “' +
        suffix +
        '” once more.',
    ];
  }
  if (skill === 'g-verb-forms') {
    if (/which word .*future/i.test(first))
      return [
        /modal/i.test(first)
          ? 'Test each option in “Tomorrow I ___ phone Gran”. Which one works as a helper?'
          : 'Imagine making a prediction. Say “I ___ practise tomorrow” with each option.',
        'The verb after a modal stays in its base form. Remove choices that need a different verb ending.',
        'Change the subject from I to she. Does the same helper still point ahead without adding an s?',
      ];
    if (/description matches/.test(first) && lines.length > 1)
      return [
        'Mime the action in ' + prompt + '. Are you watching it unfold or reporting a fact?',
        'Check for a form of be before an -ing verb. Together they show an action in progress.',
        'Use the helper or the main verb ending to place the event in time. Keep only a description that matches both clues.',
      ];
    if (target?.includes(' / ') && /shakespeare/i.test(text))
      return [
        'Read both versions of “' +
          target +
          '”. Is this biography describing the writer’s life or what happens to the plays today?',
        /today/i.test(text)
          ? 'Who performs the plays? The plays receive the action. Test a passive verb group.'
          : 'Put the event on a timeline of the writer’s life. Has it already happened?',
        'Read ' + prompt + ' again. Check the chosen verb fits both the time and the subject.',
      ];
    const timeClues: [RegExp, string, string][] = [
      [
        /while theo/i,
        'One action was already in progress when the fox appeared. Which action lasted longer?',
        'Match the helper to Theo and to the past event “saw”. Look for an action ending in -ing.',
      ],
      [
        /by the time/i,
        'Put the events on a timeline. Which was already over when the later event happened?',
        'For the earlier finished event test a past form of have followed by a past participle.',
      ],
      [
        /so far|since |still true now/i,
        'Draw a timeline from the start up to now. Does the sentence connect those two times?',
        'Test a present form of have with a past participle. Match the helper to the subject.',
      ],
      [
        /\b(have|has|had) _{3}/i,
        'Keep the helper before the gap. Say “eat, ate, eaten” and test each form after that helper.',
        'Use the same part of your verb as in “have eaten”. Irregular verbs can change between simple past and participle.',
      ],
      [
        /listen!|right now/i,
        'Picture the action happening as you speak. Is it a routine or in progress?',
        'For an action in progress now, match a present form of be to the subject and add the -ing form.',
      ],
      [
        /tomorrow|next (summer|year)|future/i,
        'Put the action after today on a timeline. Which helper can move an action forward in time?',
        'Try making a prediction about tomorrow. Keep the main verb in its base form after the modal.',
      ],
    ];
    if (
      target &&
      /underlined|tense|verb form/i.test(first) &&
      !/\//.test(target) &&
      options.some((x) => /progressive|perfect|simple past/i.test(x))
    )
      return [
        'Isolate “' + target + '” in ' + prompt + '. Keep the helper with the main verb.',
        /^(had|have|has) /i.test(target)
          ? 'Check which form of have comes first. Does a past participle follow it?'
          : 'Check for a form of be with an -ing verb. If there is no helper, examine the main verb ending.',
        'Match the pattern before choosing the time. Have with a participle signals perfect, be with -ing signals progressive. Which word places the action in time?',
      ];
    const clue = timeClues.find(([pattern]) => pattern.test(text));
    if (clue && (gap || /future|still true now/i.test(first)))
      return [
        'Read ' + (gap ? prompt : pair) + '. Underline the words that fix the time of the action.',
        clue[1],
        clue[2],
      ];

    if (/based on 'to (have|be)'/i.test(first)) {
      const have = first.includes('to have');
      return [
        have
          ? 'Compare “I have walked” and “I had walked”. What is shared?'
          : 'Compare “I am walking” with “I was walking”. What is shared?',
        have
          ? 'The helper changes time. The other verb is a past participle.'
          : 'The helper changes time. Notice the -ing form that follows it.',
        'Which tense family uses that pair in both present and past forms? Test the pattern with another action.',
      ];
    }
    if (q.sourceId === 'gi-verb-forms-170')
      return [
        'Imagine reporting a job that is already complete.',
        'Put “finished” after a helper in “We ___ finished”. Move it into the past by changing only the helper.',
        'Identify the family to which both helpers belong. Keep the past participle unchanged.',
      ];
    if (/auxiliary|helping verb/i.test(first))
      return [
        'Read ' + prompt + '. Which word describes the action itself?',
        'Look just before that action. A helper can show when it happens or whether it is still going on.',
        'Move the event to another time in ' +
          prompt +
          '. Keep the main action in the same form. Which helper can change?',
      ];
    const base = first.match(/\bto ([a-z]+)\b(?= in |\.|$)/i)?.[1];
    const instruction = /progressive|continuous/i.test(first)
      ? 'Put the helper in the requested time. Follow it with the action ending in -ing.'
      : /perfect/i.test(first)
        ? 'Use the past participle after the helper. Try the same pattern with “go” and “gone”.'
        : /simple past/i.test(first)
          ? 'Try “yesterday” before the sentence. Some verbs change their vowel instead of adding -ed.'
          : /simple present/i.test(first)
            ? 'Try “every day”. A single he, she or it usually needs a verb ending in s.'
            : 'Underline the time clues. Read the subject together with its verb and check that they agree.';
    const intro = gap
      ? 'Read “' + gap + '”. ' + (base ? 'Say the action “' + base + '” aloud. ' : '') + 'Who is doing it?'
      : target
        ? 'Find “' + target + '” in ' + prompt + '. Which helpers belong to it?'
        : 'Read ' + prompt + ' and isolate the verb group. Is the action complete or still happening?';
    const check = options.length
      ? 'Try ' + pair + '. ' + instruction
      : instruction + ' Read the new form back in ' + prompt + '.';
    return [intro, test, check];
  }
  if (skill === 'g-relative-pronouns' && gap)
    return [
      'Find the gap in “' + gap + '”. Read back from the gap to find the person or thing being described.',
      test,
      'Read the extra information on its own. Does the gap stand for an owner, a person or an object? ' +
        (options.length ? 'Compare ' + pair + '.' : 'Put the link back without repeating the noun.'),
    ];
  if (skill === 'g-end-punctuation' && lines.length > 1)
    return [
      'Say ' + prompt + ' without adding a mark yet.',
      'Is the speaker expecting an answer? A line beginning with what or how may express a feeling instead.',
      'Find the subject and verb in ' +
        prompt +
        '. Compare their order with a direct question such as “Is it ready?” and an exclamation such as “What a day it is!”',
    ];
  if (skill === 'g-subject' && lines.length > 1)
    return [
      'Read ' + prompt + ' Find the verb first. Who or what is doing or experiencing it?',
      test,
      'Compare ' +
        pair +
        '. Keep any descriptions that belong to the subject. Leave out when and where the event took place.',
    ];
  if (skill === 'g-sentence-type' && lines.length > 1)
    return [
      'Say ' +
        prompt +
        ' aloud. Is the speaker asking for information, giving an order, reacting or telling you something?',
      test,
      'Compare ' + pair + '. ' + rule,
    ];
  const goal = gap
    ? 'Read around “' + gap + '”. What information is missing?'
    : target
      ? 'Locate ' + highlight(target) + ' in ' + highlight(text) + '. What does it contribute?'
      : lines.length > 1
        ? 'Read ' + prompt + '. ' + first
        : options.length
          ? first + ' Begin with ' + prompt + '.'
          : 'Read ' + highlight(first) + '. Identify the part you must change.';
  const last = options.length
    ? 'Compare ' + pair + '. ' + rule
    : 'Use ' + highlight(anchor) + ' to check your change. ' + rule;
  return [goal, senses || test, last];
}
