import type { ItemQuestion } from '../gen/types';
import type { Steps } from './calculation';

const sentenceClues = new Map<string, Steps>([
  [
    'gi-relative-pronouns-001',
    [
      'Picture the finish line. Is the race itself the winner, or is it the girl?',
      'Say “The girl won the race”. The link must do the job of “the girl” before “won”.',
      'Choose a link for a person doing an action. A time or place link would leave “won” without a subject.',
    ],
  ],
  [
    'gi-relative-pronouns-002',
    [
      'Separate the description of the taste from the part about baking. What did Dad make?',
      'Try “Dad made the cake”. Dad already does the action, so the link stands for the object he made.',
      'Choose the link for a thing. Check by reading past the baking detail to “was delicious”.',
    ],
  ],
  [
    'gi-relative-pronouns-009',
    [
      'Two things happen here. The boy goes to the office. What gets lost?',
      'Try “The boy’s bag was lost”. Notice the ownership shown by the apostrophe.',
      'Replace “the boy’s” with a single linking word showing ownership. Keep “bag” straight after it.',
    ],
  ],
  [
    'gi-relative-pronouns-010',
    [
      'Find the retirement news first. What does the swimming detail tell you about the teacher?',
      'Say “The teacher taught me to swim”. The gap takes the place of the person doing the teaching.',
      'Use a link for a person as the subject of “taught”. Read it back without adding “he” or “she”.',
    ],
  ],
  [
    'gi-relative-pronouns-011',
    [
      'Imagine two buses, one going to town and one going to school. How can you identify the late bus?',
      'Try “The bus goes to town”. The gap replaces the vehicle, not its destination.',
      'Use a link for a thing as the subject of “goes”. Check the main message still reads “The bus is late again”.',
    ],
  ],
  [
    'gi-relative-pronouns-015',
    [
      'The artist lives in the village. Did we see the artist or the artwork?',
      'Rebuild the detail as “We saw the artist’s paintings”. Notice the connection between the artist and the work.',
      'Choose the link doing the job of “the artist’s” directly before “paintings”. It must show belonging.',
    ],
  ],
  [
    'gi-relative-pronouns-022',
    [
      'Lift out the words between the commas. What still has a dinosaur skeleton?',
      'The opening date is extra information. The missing word stands for the building as the subject of “opened”.',
      'Use a link for a thing in a clause set off by commas. Avoid “that” in this kind of extra detail.',
    ],
  ],
  [
    'gi-past-2025-018',
    [
      'Keep the plan to plant potatoes as the main message. What fact from the box needs to fit inside it?',
      'Start from “My uncle lives on a farm”. Replace the repeated person with a link instead of starting a new sentence.',
      'Check for a person link and a verb about his home. Lift out the whole clause and check the planting plan still makes sense.',
    ],
  ],
  [
    'gi-past-2019-008',
    [
      'Read the sentence aloud. Two spellings sound alike here, so listening alone may not help.',
      'The missing link stands for the music. Discard the spelling for a character in a magic story.',
      'Check the position after “music”. You are still inside the same sentence, so check the first letter’s case.',
    ],
  ],
  [
    'gi-past-2019-036',
    [
      'Read straight from “His sister” to “is learning to speak Polish”. The commas let you add a detail about her.',
      'Look for a link referring to a person. Avoid “that” for a removable detail between commas.',
      'Check capitals too. The link continues a sentence, but a person’s name still needs a capital letter.',
    ],
  ],
  [
    'gi-commas-031',
    [
      'Imagine Noah is listening. Is he being asked a question, or is he the subject of a drawing?',
      'Move his name to the start and say “Noah, can we draw?” Listen for the break separating the listener from the question.',
      'Move his name back to the end. Keep the question together and use a comma to set the listener’s name apart.',
    ],
  ],
  [
    'gi-extension-059',
    [
      'Imagine the birds flying. Find a detail about the time and another about their route.',
      '“Dawn” tells you when. “The lake” is the stretch of water on their path. Find the link introducing each detail.',
      'Try changing “dawn” to “noon” and “the lake” to “the fields”. Tap only the two words introducing those groups.',
    ],
  ],
]);

export function englishFocus(q: ItemQuestion, text: string): Steps | undefined {
  const specific = sentenceClues.get(q.sourceId ?? '');
  if (specific) return [...specific];
  const i = q.input;
  if (i.kind === 'words' && /\b(?:subordinating|co-ordinating) conjunction/i.test(text)) {
    const sub = /subordinating/.test(text);
    const focus: Record<string, string> = {
      'gi-conjunctions-013':
        'Compare the bell ringing and the children lining up. Which detail gives the time?',
      'gi-conjunctions-022': 'Separate the muddy path from the walk. Which link pairs two directions?',
      'gi-past-2024-036':
        'Compare the difficult journey and the good time the travellers made. Separate out the reason and the timing.',
      'gi-past-2026-034':
        'Which part tells you how long the club will be closed? Distinguish that link from the one joining the repairs.',
      'gi-past-2026-048':
        'Compare the footwear choices first. Then compare leaving late with almost missing the bus.',
      'gi-past-2023-044':
        'Inside the opening contrast, find two equally important ideas about the team and other people’s expectations.',
      'gi-past-2022-034':
        'Decide which part explains why the games are possible. The two games themselves have equal status.',
      'gi-past-2022-038':
        'Trace the change of plan from starting a drawing to changing your mind. Set the reason aside.',
      'gi-past-2019-050':
        'Compare the two ways to send ideas. Separate those options from the condition for entering.',
    };
    const clue = focus[q.sourceId ?? ''];
    if (clue)
      return [
        clue,
        'Cover the linking word. Does it join equal words or ideas, or introduce a clause that depends on a main clause?',
        sub
          ? 'Read each linked clause with its opening word. Select the link that makes a clause unable to stand alone.'
          : 'Choose ' +
            (i.pick === 2 ? 'both links' : 'the link') +
            ' joining equal partners. Leave out any word introducing a dependent clause.',
      ];
  }
  if (i.kind === 'words' && /in the simple (past|present)/i.test(text)) {
    const past = /simple past/.test(text);
    return [
      'Read “' + i.tokens.join(' ').replace(/ ([.,!?])/g, '$1') + '” Look for actions or states.',
      'Say each part once for yesterday and once for today. Which words have to change? A verb can show its own time.',
      'Keep ' +
        (i.pick === 2 ? 'both verbs' : 'the verb') +
        ' in the ' +
        (past
          ? 'past. Check irregular forms as well as -ed endings.'
          : 'present. Remember a verb can describe a state or a habit.'),
    ];
  }

  if (q.sourceId === 'gi-colons-023')
    return [
      'Trace the trip through Cardiff, Glasgow and Belfast. Make a pair for each city and its country.',
      'The commas already have a job inside each pair. Which stronger mark separates the pairs?',
      'Read the list as three groups. Put a boundary between groups, keeping each city together with its country.',
    ];
  if (q.sourceId === 'gi-past-2024-040')
    return [
      'Compare “his little brother” with “the park”. Which noun does each underlined word go with?',
      'Take out “little”. Does that change the job of “his”? Try “a” or “that” in both groups.',
      'One shows possession and one picks out a particular place. Give the broader word class that introduces both nouns.',
    ];
  if (q.sourceId === 'gi-past-2024-028')
    return [
      'Find the main event involving Amy. Which two groups of words add information to it?',
      'Read from “Although” to “low”, then from “when” to “late”. Can either group stand on its own here?',
      'One link introduces a contrast and one introduces a time. Name the word class that connects both clauses to the main idea.',
    ];
  if (q.sourceId === 'gi-determiners-034')
    return [
      'Read “I opened ___ door”. You need three possible ways to introduce one door.',
      'Try identifying a particular door, then showing who it belongs to. The owner need not be the speaker.',
      'Check each article against the first sound of “door”. Can it come before a consonant sound?',
    ];
  if (q.typeId === 'g-modals') {
    if (i.kind === 'words') {
      const sentence = i.tokens.join(' ').replace(/ ([.,?!])/g, '$1');
      const actions = Array.from(
        sentence.matchAll(
          /\b(?:can|could|may|might|must|shall|should|will|would) (?:not |still |also |never |always )*([a-z]+)\b/gi,
        ),
        (m) => '“' + m[1] + '”',
      );
      if (actions.length === i.pick)
        return [
          'Read “' + sentence + '” Which actions or states are being discussed?',
          'Start at ' +
            actions.join(' and ') +
            '. Look back for a helper that changes possibility, ability or duty.',
          'Try replacing each helper with another modal. The main verb stays in its base form.' +
            (/\b(not|still)\b/.test(sentence)
              ? ' Skip “not” and “still” when looking for helpers.'
              : ' Select only the helper words.'),
        ];
    }
    const gap = text.match(/___ (\w+)/);
    if (gap && /rhetorical/.test(text) && text.includes('ignore this situation'))
      return [
        'Read “___ we ignore this situation any longer?” aloud as a challenge.',
        'Turn it into a statement starting “We ___ ignore”. Which helpers can go before the base form?',
        'Move each helper in front of “we” again. Keep the ones that make a question without changing “ignore”.',
      ];
    if (gap && !/rhetorical/.test(text) && /rule|certain|possible|possibility|requirement/.test(text)) {
      const meaning =
        /certain|certainty/.test(text) && !/possible/.test(text)
          ? 'a definite prediction'
          : /possible|possibility/.test(text)
            ? 'an outcome that is possible but not guaranteed'
            : 'a rule or requirement';
      return [
        'Read “' + text.split('\n').at(-1) + '” What does the speaker want to convey?',
        'Keep “' + gap[1] + '” unchanged. Find a helper that signals ' + meaning + '.',
        'Read it aloud. Would the meaning change if the speaker sounded less sure or the action became optional? Check against the instruction.',
      ];
    }
  }
  if (i.kind === 'text' && (i.before || i.after)) {
    const line = [i.before, '___', i.after].filter(Boolean).join(' ');
    const prompts: Record<string, [string, string]> = {
      'past-2024-033': [
        'The waiter wants the bill to be right. What would it mean to ask for too much?',
        'Think of cooking food for too long. Use that same beginning before charge. Enter the prefix alone.',
      ],
      'past-2025-038a': [
        'Imagine taking the violin to school yesterday. Does bring take a regular -ed ending?',
        'Try the simple past of buy. The past of bring rhymes with it and keeps the initial br.',
      ],
      'past-2025-038b': [
        'The words “last week” place this single event in the past. Cover the first syllable of forget.',
        'Think about how get changes in the simple past. Restore the first syllable and read the sentence aloud.',
      ],
      'past-2025-048': [
        'Which action was already happening when the phone rang? It needs two words.',
        'Use the past form of be that matches we. Follow it with talk in its -ing form.',
      ],
      'past-2025-050': [
        'The decision happened before the teacher told the class. Mark both events on a timeline.',
        'Use the past form of have and the past participle of decide. Check how many e letters you need at the join.',
      ],
      'past-2026-023': [
        'The extra information between the commas describes the gymnast. Is the gymnast a person or a thing?',
        'The gap is the subject of “has represented”. Choose a link for a person performing the action.',
      ],
      'past-2026-031': [
        'What gave the swimmer a reason to train? The word after Her must name that reason.',
        'Return to motivated. Keep its root and try a noun ending such as -ion. Read the result with “was”.',
      ],
      'contractions-018': [
        'Expand the gap to are not. Which vowel could you miss out of the second word?',
        'Join the words. Mark the missing vowel with an apostrophe and keep the last consonant.',
      ],
      'contractions-019': [
        'Say let us quickly as an invitation. Which vowel disappears?',
        'Use one capital letter at the start. Place an apostrophe where that vowel was, then keep the final s.',
      ],
      'antonyms-007': [
        'A vegetarian eats no meat. Where would that go on a scale from zero to every time?',
        'Use one frequency word at the opposite end from always. It must fit before eats.',
      ],
      'antonyms-017': [
        'Draw an arrow showing a train arriving. Reverse it. Which verb now fits “from the station”?',
        'Yesterday requires a past form. Choose a verb for moving away and read it together with from.',
      ],
      'families-004': [
        'Very introduces a description here. How does waving make the neighbours seem?',
        'Try the ending in lovely on the base friend. Check that the result describes people.',
      ],
      'families-012': [
        'The gap names what Ravi has, so it needs a noun related to know.',
        'Think of what you gain by learning. Try a noun ending that sounds like the end of bridge.',
      ],
      'families-027': [
        'The nurse gives Owen something for his cough. Could an adjective name that thing?',
        'Keep the beginning of medical and change its ending to make a noun for a treatment.',
      ],
      'homophones-006': [
        'The missing word sounds like peace. Is Chloe giving out calmness or portions?',
        'Picture a single slice. Choose the spelling with the same vowel pair as field.',
      ],
      'homophones-015': [
        'Say bored aloud. Is the sentence about a feeling or a surface for writing?',
        'Think of a classroom display. Its spelling contains the vowel pair in road.',
      ],
      'homophones-027': [
        'Try replacing the gap with training. Does Kai go to a session or perform a verb here?',
        'In British English use c for the noun and s for the verb. Compare advice and advise.',
      ],
    };
    const cues = prompts[q.sourceId?.replace(/^gi-/, '') ?? ''];
    if (cues) return ['Read “' + line + '” aloud. What job must the missing part do?', ...cues];
  }
  const scene = text.split('\n').at(-1)!;
  if (/question tag/i.test(text)) {
    if (i.kind === 'choice')
      return [
        'Read the pizza sentences aloud. Which one starts by telling you something?',
        'Listen for a pause and a little question asking for agreement. A direct question starts differently.',
        'Cover the short ending. The part left should still work as a statement. Check that the ending echoes its subject.',
      ];
    if (i.kind === 'words')
      return [
        'Say the homework sentence as if checking it with a friend.',
        'Expand “You’ve” into two words. Which helper would you repeat with the opposite sign?',
        'Find the short question with a helper and a pronoun. Tap both words, leaving the punctuation alone.',
      ];
    const negative = /n['’]t/.test(scene);
    return [
      'Cover the gap in “' + scene + '”. Find the subject and the helper, expanding any contraction.',
      negative
        ? 'The statement already contains a negative. Reuse the helper in its positive form.'
        : 'The statement is positive. Use its helper with a negative ending.',
      'Replace the subject with a matching pronoun. Read the short question aloud with the helper first.',
    ];
  }
  if (i.kind === 'words' && /about the future/i.test(text)) {
    const sentence = i.tokens.join(' ').replace(/ ([.!?,])/g, '$1');
    const actions = i.tokens.flatMap((t, j) =>
      /^(will|shall)$/i.test(t) && i.tokens[j + 1] ? [i.tokens[j + 1]] : [],
    );
    if (actions.length)
      return [
        'Read “' + sentence + '” Which part is a plan or prediction?',
        i.pick === 2 && actions.length === 1
          ? 'Find the action and the helper that puts it after now. Leave out the words that name a day.'
          : 'Find the action ' +
            actions.map((a) => '“' + a + '”').join(' and ') +
            '. Try saying it as a habit instead.',
        i.pick === 2 && actions.length === 1
          ? 'Tap the whole two-word verb group. Check that the subject and the time phrase are outside it.'
          : 'Tap only the helper before each future action. Leave the action itself unselected.',
      ];
  }
  if (/future (progressive|continuous)/i.test(text)) {
    if (/which pair|which words tell/i.test(text))
      return [
        /kangaroos/.test(text)
          ? 'Separate the zoo visit from the phrase telling you when it happens.'
          : 'Try the pairs in “Tomorrow I ___ playing”.',
        'Look for a future helper and the unchanged form of the verb that links it to an -ing action.',
        'Check both jobs. A time phrase or the -ing action alone cannot show both the tense and the progressive form.',
      ];
    const timelines: Record<string, string> = {
      '057':
        'Picture Sam halfway through a football match tomorrow. Which sentence shows the game in progress?',
      '062': 'Picture Grandma midway through making the scarf. Which version puts that moment ahead of us?',
      '066':
        'Imagine arriving at the house. Which version shows the baby already in the middle of an action then?',
      '068':
        'When the message is read, is the journey still happening or already over? Compare the two timelines.',
      '073':
        'Make two checks for each scene in the garden or with the dog. Is it still to come, and will it be in progress? Keep two.',
      '077':
        'Picture Jamal halfway round the course. A plan to race and a race in progress use different verb groups.',
      '079':
        'Imagine looking in on the scientists partway through their research. Is the work ongoing or already finished?',
      '084':
        'You need the exception. Check each activity separately, even though the time words all point forward.',
      '085':
        'Check what the fans and players do. Keep two scenes that would still be unfolding at a future moment.',
      '154':
        'Ignore the places mentioned. Can you move each scene to tomorrow without changing the verb group?',
      '166':
        'Compare the school events. Do not rely on “today” alone. Which verb group puts an ongoing event ahead of now?',
      '175':
        'Make a timeline for the journey to collect someone. Which verb group shows an action underway at a later time?',
    };
    const example =
      i.kind === 'words'
        ? i.tokens.join(' ').replace(/ ([.?!])/g, '$1')
        : i.kind === 'tf'
          ? i.statements[0]
          : scene;
    return [
      i.kind === 'choice' && !text.includes('\n')
        ? (timelines[q.sourceId?.slice(-3) ?? ''] ??
          'Imagine pausing a film tomorrow. Test each choice. Is its action still happening at that future moment?')
        : 'Imagine pausing a film at a future moment. Could you see the action still happening then in “' +
          example +
          '”?',
      'Build three parts. Use a future helper, then be, then the action ending in -ing. Compare “will paint” with “will be painting”.',
      i.kind === 'text'
        ? 'Put the three parts back in the gap. ' +
          (/to travel\b/i.test(text)
            ? 'In British English double the final l before -ing.'
            : 'Check that the action continues at the time described.')
        : i.kind === 'words'
          ? 'Select the entire verb group. Leave out who does it, where it happens and when.'
          : /why has|what does/i.test(text)
            ? 'Decide whether the writer shows a routine, a completed event or a scene still unfolding at that moment.'
            : /\bnot\b/i.test(text)
              ? 'Cross out every sentence that follows the three-part pattern. You need the exception.'
              : 'Check each choice for all three parts. A future time phrase alone cannot prove the verb form.',
    ];
  }
  if (/being['’]? verb|which word in this sentence is the verb/i.test(text)) {
    return [
      'Look for a state as well as an action in “' +
        (text.split(/['‘]/)[1]?.length > 8 ? text.split(/['‘]/)[1] : text) +
        '”.',
      'Try moving the sentence to yesterday. A form of be or have can change even when nobody moves.',
      'Test each candidate with a new subject. A verb can link a person to a description or show possession.',
    ];
  }
}
const comparisons: Record<string, string> = {
  'rt-fiction-02#q12':
    'Compare what the children say or do around Theo before the mystery is solved and afterwards.',
  'rt-fiction-05#q9':
    'Place Ruby’s opening lines side by side. Which details does she choose to tell her mum in each letter?',
  'rt-fiction-06#q11':
    'Compare Owen’s first challenge with his final actions. What would he have done differently at the start?',
  'rt-fiction-08#q8':
    'Make two columns for Finn and the dog. Look for a reaction that belongs in both columns.',
  'rt-fiction-10#q9':
    'Pair each feature of the Moon base with the matching experience on Earth. Choose two separate topics.',
  'rt-non-fiction-01#q7':
    'Compare where the puffin lives and what it does in each season. Keep the same headings for both.',
  'rt-non-fiction-03#q11':
    'Contrast the reason for forgetting the old capsule in paragraph 3 with the plan in paragraph 8.',
  'rt-non-fiction-04#q8':
    'Track how easily gas escapes each kind of magma. How does this change the eruption?',
  'rt-poetry-06#q10':
    'Sort the voices by animal. Compare the same two things for both, such as times and places.',
};
export function readingProbe(q: ItemQuestion, question: string, where: string) {
  const clue = comparisons[q.sourceId ?? ''];
  if (clue) return clue;
  const task = question.replace(/\s*Tick (one|two)\.?$/i, '');
  const sense = task.match(/(?:means?|shows?|suggests?|tells you) (?:that )?(.+?)[.?]?$/i)?.[1];
  if (/find and copy/i.test(task) && sense)
    return (
      'Try replacing a word or phrase in ' +
      where +
      ' with “' +
      sense +
      '”. Does it preserve the writer’s meaning and fit the grammar?'
    );
  if (q.input.kind === 'order')
    return 'Make a timeline. Put the first and last events in place, then use time words to position the others.';
  if (q.input.kind === 'tf')
    return 'Check the actor, action and time in each row separately. A single changed detail can make the whole claim false.';
  if (q.typeId === 'rd-2a')
    return 'Try each possible meaning in the original line. Check the sentence still describes the same action, feeling or object.';
  if (q.typeId === 'rd-2g')
    return 'Replace the writer’s expression with plain words. What image, sound or feeling disappears?';
  if (q.typeId === 'rd-2e')
    return 'Find a similar earlier situation. What decision did the character make and what has changed since then?';
  if (q.typeId === 'rd-2d')
    return /feel|impression|character/i.test(task)
      ? 'Mark a reaction or a line of speech. What feeling or trait could explain that behaviour?'
      : 'Separate what the writer says directly from what you can work out. Join your idea to the evidence with “because”.';
  if (q.typeId === 'rd-2f')
    return 'Read the passage without this part. Would the reader lose a signpost, a change of focus or a link between ideas?';
  if (q.typeId === 'rd-2c')
    return 'Give each section a short heading. Look for a point shared by those headings.';
  if (/why/i.test(task))
    return 'Find the event and trace its cause. Check for an explanation just before or after it.';
  if (/when|how long|how many/i.test(task))
    return 'Match each time or quantity to the event it measures. Check the unit before choosing.';
  return 'Underline who did what in the relevant line. Check that any pronoun points to the person or thing in the question.';
}
