import { gpsReview } from './gpsReview';
import { englishFocus, readingProbe } from './englishFocus';
import { grammarTask, highlight, probe } from './grammarTasks';
import { spellingStep, voiceTask } from './englishTasks';
import { readingText } from '../english/bank';
import type { ItemQuestion } from '../gen/types';
import { sentences, skillOf } from './mastery';
import { questionTrick } from './tricks';
import { mathsHints } from './mathsHints';

type Trio = [string, string, string];
const tidy = (s: string) =>
  s
    .replace(/\*\*|__([^_]+)__|\[\[|\]\]/g, '$1')
    .replace(/\s+([.,?!])/g, '$1')
    .trim();
const quote = (s: string) => highlight(tidy(s));
const list = (items: string[]) => items.filter(Boolean).map(quote).join(', ');
const chunk = (text: string, n = 7) => text.split(/\s+/).slice(0, n).join(' ');
const tail = (text: string, n = 5) => text.split(/\s+/).slice(-n).join(' ');

const scenes: [RegExp, ...Trio][] = [
  [
    /letter was written in secret code/i,
    'Trace the letter’s story. When did it happen, how was the message written and where was it hidden?',
    'Separate the time, the method and the hiding place. Each detail starts with a short link.',
    'Check the words just before “the war”, “secret code” and “an old book”. Tap the links alone.',
  ],
  [
    /galaxies through enormous telescopes/i,
    'Where do the scientists work? What equipment helps them see distant galaxies?',
    'One link introduces a workplace. The other shows how the scientists use an instrument.',
    'Check the words before “the observatory” and “enormous telescopes”. Leave the descriptions untouched.',
  ],
  [
    /dog that belongs to our neighbours/i,
    'Who owns the dog? Who hears the barking? Find a different link for each person or group.',
    'Read “belongs” and “is barking” separately. Find the word following each action or relationship.',
    'Check the links immediately before “our neighbours” and “the postman”. Select just the links.',
  ],
  [
    /winners will be announced at the end/i,
    'When will the winners be announced? Look for two links inside a single time detail.',
    'One link introduces a point in time. The other tells you which event is ending.',
    'Look just before “the end” and “the assembly”. Tap the two linking words alone.',
  ],
  [
    /puppy ran through/i,
    'Trace the route the puppy ran with your finger. Where does it pass and who is it heading for?',
    '“ran” gives the action. Find two short words that add details about the route.',
    'Look just before “the gate” and “Ben”. Which words show the path and the direction?',
  ],
  [
    /postman who/i,
    'Picture two actions. Who hears the barking, and which way does the postman move?',
    'Set “was barking” and “was walking” aside. Each action has a link to a person or a place.',
    'Look before “the postman” and “the path”. Which words connect them to the actions?',
  ],
  [
    /July.*train.*Europe/i,
    'Sort the family trip into when, how and where.',
    '“travelled” and “visited” are actions. Look for the links that add a month, transport and a route.',
    'Check the words immediately before “July”, “train” and “Europe”.',
  ],
  [
    /Nile.*pyramids/i,
    'Picture the farmers at work. What are they building?',
    '“While” introduces a whole event with its own verb. Look for a link to just a noun group.',
    'Read from “working” to “the pyramids”. Which word joins them?',
  ],
  [
    /Amir.*lunch/i,
    'Think about who was meant to receive the lunch.',
    '“packed” is the action. Find the link that introduces the intended recipient.',
    'What word connects “packed” to “him”?',
  ],
  [
    /borrow.*friend/i,
    'Think about who supplied the item and how it should come back.',
    '“borrow” and “return” are actions. Look for a source and a condition.',
    'Look immediately before “a friend” and “perfect condition”.',
  ],
  [
    /playtime.*classroom/i,
    'When does the rule start, and where must you stay?',
    '“until it is lunchtime” contains a subject and a verb. Look instead for links to noun groups.',
    'Check the words before “playtime” and “the classroom”.',
  ],
];
function prepWords(tokens: string[], indices: number[], tags?: string[]): Trio {
  const story = tokens.join(' ');
  const match = scenes.find(([re]) => re.test(story));
  if (match) return [match[1], match[2], match[3]];
  const groups = indices.map((i) => {
    // Annotated sentence bank: follow modifiers up to the head, even in a long noun phrase.
    if (tags) {
      const head = tags.findIndex(
        (tag, j) =>
          j > i &&
          (tag === 'noun' || tag === 'pron') &&
          !(/['’]s$/i.test(tokens[j]) && tags[j + 1] === 'noun'),
      );
      if (head > i && !indices.some((other) => other > i && other <= head))
        return tokens.slice(i + 1, head + 1).join(' ');
    }
    const end = tokens.findIndex(
      (t, j) =>
        j > i &&
        (indices.includes(j) ||
          /^[.,!?;:]$|^(and|but|we|I|he|she|is|was|runs|arrived|leads|they|you|who|which)$/i.test(t)),
    );
    return (
      tokens.slice(i + 1, Math.min(end < 0 ? tokens.length : end, i + 4)).join(' ') || tokens[i + 1] || ''
    );
  });
  const roles = indices.map((j, k) => {
    const w = tokens[j].toLowerCase(),
      x = groups[k];
    if (w === 'of' && /^heard$/i.test(tokens[j - 1] ?? ''))
      return /Amira had never heard/i.test(story)
        ? 'what she had never heard about'
        : 'what the person heard about';
    if (w === 'of') return 'what belongs together';
    if (w === 'on' && /^(foot|television)/i.test(x)) return 'how';
    if (
      w === 'at' &&
      tokens
        .slice(Math.max(0, j - 2), j)
        .some((t) => /^(look|laugh|shout|wave|smile|point|bark|stare)/i.test(t))
    )
      return 'who or what the action is directed towards';
    if (/^(at|by)$/.test(w) && /^the end of$/i.test(tokens.slice(j + 1, j + 4).join(' '))) return 'when';
    if (w === 'by' && /skate park/.test(x)) return 'where';
    if (w === 'in' && /minutes|hours/.test(x)) return 'how long';
    if (w === 'in' && /condition|circle|light|ships|rocket/.test(x)) return 'how or in what conditions';
    if (w === 'on' && /holiday|sports day/.test(x)) return 'when';
    if (w === 'about') return 'what the topic is';
    if (w === 'after' && /look(?:s|ing|ed)?$/i.test(tokens[j - 1] || '')) return 'who or what receives care';
    if (
      /\b(?:hours?|minutes?|years?|weeks?|centuries|century|months?|days?|seconds?)\b/i.test(x) &&
      w === 'for'
    )
      return 'how long';
    if (
      /^(during|since|until)$/.test(w) ||
      /\b(?:dawn|sunset|sunrise|morning|evening|afternoon|night|noon|midnight|weekends?|future|moment|time|birthday|decade|winter|summer|spring|autumn|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days|breakfast|lunchtime|lunch|dinner|tea|bedtime|Christmas|January|February|March|April|May|June|July|August|September|October|November|December)\b/i.test(
        x,
      )
    )
      return 'when';
    if (
      w === 'by' &&
      /river|stream|lake|sea|window|road|gate|door|tree|fire|fence|wall|path|pond|side/i.test(x)
    )
      return 'where';
    if (w === 'after' || w === 'before') return 'when or in what order';
    return (
      (
        {
          from: 'who or where something comes from',
          with: 'who or what was involved',
          without: 'what was missing',
          despite: 'what made it surprising',
          for: 'who or what it concerns',
          by: 'how or by whom',
          to: 'the destination or recipient',
          towards: 'which direction',
          into: 'where it ended up',
          through: 'which route',
          across: tokens.some((t) => /^lives?$/i.test(t)) ? 'where' : 'which route',
          along: 'which route',
        } as Record<string, string>
      )[w] ?? 'where'
    );
  });
  const topic = indices[0] > 0 ? tokens.slice(0, indices[0]).slice(-6).join(' ') : groups[0];
  const scene = tokens.slice(0, indices[0]).join(' ');
  if (indices.length === 1 && scene) {
    const group = quote(groups[0]);
    const role = roles[0];
    const action = quote(scene);
    return [
      'Picture this: ' + action + '. What extra detail tells you ' + role + '?',
      role === 'when'
        ? 'Swap ' + group + ' for “lunch”. Which link sets the event in time?'
        : role === 'which route'
          ? 'Sketch ' +
            group +
            ' and draw an arrow for the movement. Does it cross from side to side, follow an edge or enter and leave an opening?'
          : role === 'where'
            ? 'Replace ' + group + ' with “the house”. Which word still places the subject in relation to it?'
            : 'Cover ' + group + '. Which linking word now needs more detail to complete its meaning?',
      'Find ' +
        group +
        '. Which word connects that group to the action and tells you ' +
        role +
        '? Tap only the linking word.',
    ];
  }
  return [
    'Picture the scene around ' +
      quote(topic) +
      '. Find details that tell you ' +
      [...new Set(roles)].join(' and ') +
      '.',
    'Try leaving out ' +
      list(groups) +
      '. Which short linking ' +
      (indices.length === 1 ? 'word now feels' : 'words now feel') +
      ' unfinished?',
    'Look immediately before ' +
      list(groups) +
      '. Choose the ' +
      (indices.length === 1 ? 'link' : 'links') +
      ', leaving the noun groups untouched.',
  ];
}

const prepTasks: Record<string, Trio> = {
  '002': [
    'Imagine a ball and a chair. Which option could describe their positions?',
    'Try each word in “The ball is ___ the chair.”',
    'A word like “happy” describes a feeling. Look for a link to the chair instead.',
  ],
  '003': [
    'How often do they go swimming?',
    '“Saturdays” means repeated days of the week.',
    'Replace “Saturdays” with “Mondays”. Say the sentence aloud with each choice.',
  ],
  '004': [
    'Find the exact moment the film starts.',
    "“six o'clock” is a point on a clock, not a whole day.",
    'Try saying “The film starts ___ midnight.” Use the same link here.',
  ],
  '005': [
    'How much of the calendar does “May” cover?',
    'The birthday sentence gives a month with no day number.',
    'Try “My birthday is ___ December.” The same word fits both months.',
  ],
  '006': [
    'When do the leaves change colour?',
    '“autumn” is a season lasting several months.',
    'Try the same link in “Flowers appear ___ spring.”',
  ],
  '012': [
    'Picture the plane and draw a line for the clouds.',
    '“above” puts the plane on the higher side of that line.',
    'Move the plane to the other side. Which word describes its new height?',
  ],
  '013': [
    'Imagine a concert. You need two words that tell you when something happens.',
    'Try each choice before “the concert”. Does it tell you when or where?',
    'Look for a link meaning later than the event and one meaning while it is happening.',
  ],
  '014': [
    'Imagine walking from one end of the tunnel to the other.',
    'The dark tunnel is a route, not a starting time.',
    'Try “The train went ___ the tunnel and came out the other end.”',
  ],
  '015': [
    'Mark the library opening days on a calendar.',
    '“from Monday” gives the start. What does “Friday” tell you?',
    'Use the same pair of links as “from start ___ finish”.',
  ],
  '016': [
    'Find the time of the meeting at the gates.',
    '“noon” is exactly twelve o’clock.',
    'Try “We will meet ___ twelve o’clock.” Which link fits a precise time?',
  ],
  '017': [
    'Picture a location you could point to.',
    'Test the choices with “the floor”. Which describes a position?',
    'Imagine the space below the floorboards. Find a word for that position.',
  ],
  '024': [
    'Imagine three chairs in a row. Where is the teacher?',
    '“Ella and Theo” are two distinct people.',
    'Picture Ella on one side and Theo on the other. Which link puts the teacher in the middle?',
  ],
  '025': [
    'Check how precise the date of the school play is.',
    '“the first of July” identifies one particular day.',
    'Replace the date with “Friday”. Use the same link for both.',
  ],
};

function words(q: ItemQuestion, tokens: string[], skill: string): Trio {
  const ids = q.answer.split(',').map(Number);
  if (skill === 'g-prepositions')
    return prepWords(
      tokens,
      ids,
      sentences.get(q.sourceId ?? '')?.tokens.map(([, tag]) => tag),
    );
  const safe = (i: number) => (!ids.includes(i) && tokens[i] && /[a-z]/i.test(tokens[i]) ? tokens[i] : '');
  const context = tidy(tokens.join(' '));
  // Do not point at the two words either side of the answer.
  const near = quote(context);
  const tagged = sentences.get(q.sourceId ?? '')?.tokens;
  if (tagged && q.typeId === 'g-noun-phrase') {
    const group = tagged.filter((_, i) => ids.includes(i));
    const head = group.find(([, tag]) => tag === 'noun')?.[0];
    const after = group.some(([, tag]) => tag === 'prep');
    if (head)
      return [
        'Picture the scene in ' + near + ' Which person, place or thing gets extra description?',
        'Try replacing the complete group around ' +
          quote(head) +
          ' with a pronoun. ' +
          (after
            ? 'A phrase after the noun can tell you which one.'
            : 'Look for descriptions before the noun.'),
        'Collect the noun, any determiner and all its descriptions. Leave the action outside. Does the sentence still work if one pronoun replaces your selection?',
      ];
  }
  if (tagged && (q.typeId === 'g-clauses' || q.typeId === 'g-main-clause')) {
    const actions = tagged.filter(([, t]) => t === 'verb').map(([t]) => t);
    const relative = /relative clause/i.test(
      q.body.flatMap((b) => (b.b === 'text' ? [b.text] : [])).join(' '),
    );
    const main = q.typeId === 'g-main-clause';
    return [
      'Read ' +
        near +
        ' Listen for separate ideas' +
        (actions.length > 1 ? ' around ' + list(actions) : '') +
        '.',
      relative
        ? 'Which idea describes a noun? Try removing that extra information while keeping the main event.'
        : 'Find the link that makes one idea depend on the other. Try reading each part on its own.',
      main
        ? 'Keep the idea that works independently, including its details. Exclude the dependent link and the words belonging to it.'
        : relative
          ? 'Include the relative word and its entire description. Leave out the noun it describes and any words that resume the main clause.'
          : 'Include the linking word, subject, verb and details that belong to that idea. The main clause can come before or after it.',
    ];
  }
  const nouns = (skill === 'g-determiners' || skill === 'adjectives' ? ids : [])
    .map((i) => tagged?.findIndex(([, t], j) => j > i && t === 'noun') ?? -1)
    .map(safe)
    .filter(Boolean);
  const tasks: Record<string, string> = {
    'g-determiners': 'Which words introduce the nouns and tell you whose, which or how many?',
    'g-pronouns': 'Which words stand in for people or things already understood?',
    'g-conjunctions': 'Which words join the ideas on either side?',
    'g-modals': 'Find a helper that changes how certain or necessary the action is.',
    'g-adverbials': 'Find the detail telling you how, where or when the action happens.',
    verbs: 'Try changing the time. Which action or state words change form?',
    nouns: 'Which words name a person, place, object or idea?',
    adjectives: 'What tells you what the nouns are like?',
  };
  const [title, rule] = questionTrick(q, true);
  if (skill === 'g-apostrophes' || skill === 'g-capitals') {
    const ask = q.body.flatMap((b) => (b.b === 'text' ? [b.text] : [])).join(' ');
    return [
      'Read ' + quote(context) + '. ' + ask.replace(/\*\*/g, ''),
      probe(skill, ask, rule),
      skill === 'g-capitals'
        ? 'Look near ' + near + '. Is this the actual name, an ordinary label or the start of a sentence?'
        : 'Find the words near ' +
          near +
          '. Try expanding a contraction or naming the owner. If neither works, test for a plain plural.',
    ];
  }
  const first = tasks[skill] || title + '. ' + rule.split('. ')[0];
  // Name actions or objects by grammatical role, never by proximity to the answer.
  const focus = (tag: string) =>
    [...new Set((tagged ?? []).flatMap(([, kind], i) => (kind === tag && safe(i) ? [safe(i)] : [])))].slice(
      0,
      3,
    );
  const actions = focus('verb');
  const objects = focus('noun');
  const job: Record<string, string> = {
    'g-conjunctions':
      (actions.length > 1
        ? 'Mark the actions ' + list(actions) + '. '
        : 'Look for a pair of descriptions, names or actions. ') +
      'Does the next idea have a subject and a verb of its own? If it joins two names instead, mark those.',
    'g-pronouns':
      (actions.length ? 'Who or what is involved in ' + list(actions) + '? ' : '') +
      'Try putting a name or a noun group back into the sentence. The replacement must still fit as subject or object.',
    'g-modals':
      (actions.length ? 'Keep ' + list(actions) + ' unchanged. ' : '') +
      'Say the sentence as a possibility, then as a duty. Which helper changes while the main action stays the same?',
    'g-adverbials':
      'Say the shortest version that keeps the action. What detail did you leave out and what question does it answer?',
    verbs:
      (objects.length ? 'Keep the names ' + list(objects) + ' fixed. ' : '') +
      'Try “yesterday” and “tomorrow” with this sentence. Remember that being and having count too.',
    nouns:
      (actions.length ? 'Who or what is involved in ' + list(actions) + '? ' : '') +
      'Imagine labelling a picture of this scene. Include names, then look for things you can think about but cannot draw.',
    adjectives:
      'Try describing the same things differently. Which words can you exchange without naming a different object?',
  };
  return [
    first + (/[.!?]$/.test(first) ? ' ' : '. ') + 'Read ' + near + (/[.?!]$/.test(context) ? '' : '.'),
    nouns.length
      ? 'Find ' +
        list(nouns) +
        (skill === 'adjectives'
          ? '. What qualities do you picture? Try changing one while keeping the noun.'
          : '. Skip descriptions and look for what introduces each noun group.')
      : job[skill] || rule,
    probe(skill, q.body.flatMap((b) => (b.b === 'text' ? [b.text] : [])).join(' '), rule) +
      ' Test your choice in the complete sentence.',
  ];
}
const readingTips: Record<string, string> = {
  'rd-2a': 'Try a replacement in the original sentence. Keep the meaning and tone the same.',
  'rd-2b': 'Scan for the name or detail, then read one sentence on each side.',
  'rd-2c': 'Give each paragraph a short heading. Keep the idea that connects them.',
  'rd-2d': 'Connect what the character says or does to a reason. What does the writer leave unsaid?',
  'rd-2e': 'Use an earlier event to explain why your prediction would follow.',
  'rd-2f': 'Compare the job of the opening with what the next section adds.',
  'rd-2g': 'Picture the scene without the writer’s chosen words. What effect disappears?',
  'rd-2h': 'Use the same question for both things. Pair one detail from each.',
};
export function hintsFor(q: ItemQuestion): Trio {
  const raw = q.body.flatMap((b) => (b.b === 'text' ? [b.text] : [])).join('\n');
  // Keep the sentence and the task, discard only standalone answer-format directions.
  const text =
    tidy(raw)
      .replace(/(?:^|\s+)tick (?:one|two|three)(?: boxes?)?(?: in each row[^.\n]*)?[.!]?\s*$/i, '')
      .trim() || tidy(raw);
  if (q.format === 'reasoning') return mathsHints(q, text);
  const focused = gpsReview(q, text) ?? englishFocus(q, text);
  if (focused) return focused;
  const speak = q.body.find((b) => b.b === 'speak');
  if (speak) {
    const w = speak.word;
    const optionalHyphen = ['co-operate', 'co-ordinate', 'co-exist'].includes(w);
    const at = speak.sentence.toLowerCase().indexOf(w.toLowerCase());
    const context =
      at < 0 ? '' : quote(speak.sentence.slice(0, at) + '___' + speak.sentence.slice(at + w.length)) + ' ';

    return [
      context +
        'Listen again. The word has ' +
        w.replaceAll('-', '').length +
        ' letters. ' +
        (optionalHyphen ? 'A hyphen is optional.' : 'Tap out the sounds before writing.'),
      spellingStep(w, q.explain ?? '', q.typeId),
      (optionalHyphen ? 'One way to write it: ' : 'Fill in the missing letters: ') +
        w
          .split('')
          .map((c, i) => (c === '-' || i % 3 === 0 ? c : '_'))
          .join(' '),
    ];
  }
  const passage = q.body.find((b) => b.b === 'passage');
  const input = q.input;
  const lines = text.split('\n').filter(Boolean);
  const formalPair = raw.match(/formal\*\* option in the pair \*\*([^*]+)\*\*/i)?.[1];
  if (formalPair)
    return [
      'Focus on “' + formalPair + '”. Imagine writing to the head teacher about the school fair.',
      /money/.test(formalPair)
        ? 'Which noun specifically describes funds raised by an event?'
        : /think about/.test(formalPair)
          ? 'Compare a conversational phrase with a precise verb for weighing up a suggestion.'
          : 'Say each verb in a conversation with a friend, then in an official letter. Which sounds more businesslike?',
      'Keep the other pairs unchanged. Read the letter with each choice and check that the meaning stays the same while the tone becomes more formal.',
    ];
  const target = raw.match(/__([^_]+)__/)?.[1];
  const focus = target || raw.match(/\*\*([^*]+)\*\*/)?.[1];
  if (passage) {
    if (q.sourceId === 'rt-fiction-07#q8')
      return [
        'Read “Not again!” in paragraphs 2, 4 and 8. What happens just before each repetition?',
        'Compare the speaker’s reaction each time. How does the repeated wording connect the three incidents?',
        'Imagine replacing the phrase with different words each time. Which choice explains what the reader would lose?',
      ];
    const story = readingText(passage.textId);
    const part = passage.paragraph;
    const listed = text.match(/(?:paragraphs|verses|stanzas) (?:\d+, )+\d+ and \d+/i)?.[0];
    const location = text.match(/\b(paragraphs?|verses?|stanzas?)\s+(\d+)(?:\s*(?:to|and|[-–])\s*(\d+))?/i);
    const poetry = story?.genre === 'poetry';
    const where =
      listed ||
      location?.[0] ||
      (part ? (poetry ? 'verse ' : 'paragraph ') + part : story?.title || 'the passage');
    const question =
      lines.find((l) => l.includes('?'))?.replace(/ Write the number in words\.$/, '') ||
      lines.find((l) => !/^(look at|read |tick |explain,|give evidence)/i.test(l)) ||
      text;
    const clue =
      input.kind === 'order'
        ? input.items[0]
        : input.kind === 'tf'
          ? input.statements[0]
          : target || question.match(/[“‘]([^”’]+)[”’]/)?.[1] || question.replace(/[.?]$/, '');
    const tip = readingTips[q.typeId] || 'Check the text for a sentence supporting your idea.';
    const strategy = poetry ? tip.replace(/paragraph/g, 'verse') : tip;
    const verses: Record<string, Trio> = {
      'rt-poetry-01#q13': [
        'Read verse 2 and verse 4. How does Ruby feel in each scene?',
        'Compare letting out the string with running after the kite. Mark a movement in each verse.',
        'Try a mood word for each moment. Which option matches both feelings in that order?',
      ],
      'rt-poetry-02#q11': [
        'Pair verse 3 with verse 6. What could connect a washing line to a lamp post?',
        'Follow the wind’s actions. Which object could it carry away and where might it land?',
        'Explain where the shirt probably started. Support that journey with one detail from each verse.',
      ],
      'rt-poetry-02#q12': [
        'Place verse 1 beside verse 6. Read the repeated lines aloud.',
        'Circle the time words. What has happened between the two descriptions of the harbour?',
        'Imagine removing the repeated lines. Which option explains why the poet brings that earlier picture back?',
      ],
      'rt-poetry-02#q13': [
        'Read verse 1 and verse 4. Focus on the sea itself.',
        'Picture the surface in the opening comparison. Then underline the actions the poet gives the sea.',
        'Act out those movements. Which description fits the change from morning to the storm?',
      ],
      'rt-poetry-03#q10': [
        'Compare verse 4 and verse 5 from the tree’s point of view.',
        'Track what the children do near the tree in autumn and in winter. What draws their attention?',
        'Check both halves of each option against the children’s actions. Keep the seasons in order.',
      ],
    };
    if (q.sourceId && verses[q.sourceId]) return verses[q.sourceId];
    if (q.sourceId === 'rt-poetry-04#q10')
      return [
        'Read verse 1 and verse 6 of Saturdays at Nan’s side by side. What happens in both places?',
        'Make two columns, one for Nan’s house and one for the speaker’s own kitchen. Compare time, movements and smells.',
        'For each option point to one line in verse 1 and one in verse 6. Keep only the two details supported by both.',
      ];
    if (q.sourceId === 'rt-poetry-05#q12')
      return [
        'Why say “sorry”? Read verses 4 to 7. What does the speaker believe at first?',
        'Compare the accusation in verse 4 with the discovery in verse 7. What changes the speaker’s mind?',
        'Use two details from verses 4 to 7. Explain who was blamed at first and why the discovery makes that unfair.',
      ];
    // A location cue should help the pupil find evidence, never quote a model answer.
    const start = listed ? undefined : location ? Number(location[2]) : part;
    const stop = location?.[3] ? Number(location[3]) : start;
    const region =
      story?.paragraphs
        .filter((_, i) =>
          listed
            ? listed.match(/\d+/g)?.includes(String(i + 1))
            : !start || (i + 1 >= start && i + 1 <= stop!),
        )
        .join(' ') ?? '';
    const tokens = (s: string): string[] => s.match(/[A-Za-z]+/g) ?? [];
    const seen = new Set(tokens(region.toLowerCase()));
    // Use the passage and only information already printed in the question.
    const example = input.kind === 'tf' ? input.statements[0] : input.kind === 'order' ? input.items[0] : '';
    const quoted = text.match(/['‘“]([^’”'\n]{5,})[’”']/)?.[1];
    const candidates = tokens([quoted, example, question].filter(Boolean).join(' ')).filter(
      (w) =>
        w.length >= 3 &&
        seen.has(w.toLowerCase()) &&
        !/^(?:well|still|between|again|then|there|here|also|back|only|quite|just|the|and|for|are|was|were|will|why|how|who|his|her|had|has|did|can|all|one|two|each|whole|whether|statements?|they|these|those|them|their|suggests?|best|summary|happen|what|which|would|could|does|that|text|from|this|give|find|copy|about|think|paragraphs?|verses?|explain|words?|phrase|lines?|author|writer|evidence|look|read|your|answer|poem|story|have|with|show|tell|sentence|question|below|true|false|tick|only|three|four|first|second|when|where|there|into|more|than|out|after|before|some|other|most|you|not|but|because|like|then|been|said)$/i.test(
          w,
        ),
    );
    const anchor =
      candidates.find((w) => w.toLowerCase() === focus?.toLowerCase()) ??
      candidates.sort((a, b) => b.length - a.length)[0];
    const find =
      (anchor ? 'Find “' + anchor + '” in ' + where + '. ' : 'Return to ' + where + '. ') +
      readingProbe(q, question, where);
    const last =
      input.kind === 'order'
        ? 'Locate ' + quote(input.items[0]) + ' in ' + where + '. Mark earlier and later events around it.'
        : input.kind === 'tf'
          ? 'Test ' +
            quote(input.statements[0]) +
            ' against ' +
            where +
            '. Check every detail, then repeat for the next row.'
          : input.kind === 'choice'
            ? 'Compare all the choices with ' +
              where +
              '. ' +
              (q.typeId === 'rd-2a'
                ? 'Read the line with each replacement. Cross out any that change the meaning.'
                : 'Point to evidence for each part of your choice. Reject it if even one detail is unsupported.') +
              (input.pick > 1 ? ' Check you have selected ' + input.pick + ' answers.' : '')
            : /find and copy|copy (?:one|a|two)/i.test(text)
              ? 'Use the exact wording from ' +
                where +
                '. Check the number of words requested for ' +
                quote(clue) +
                '.'
              : 'Link your point about ' +
                quote(clue) +
                ' to a detail in ' +
                where +
                '. ' +
                (q.marks > 1
                  ? 'Check whether you need another point or explanation.'
                  : 'Check that it answers the question directly.');
    if (q.typeId === 'rd-2c' && /summary|summarise/i.test(text)) {
      const scope = story?.title && where !== story.title ? where + ' of ' + story.title : where;
      const sections =
        story?.paragraphs.filter((_, i) => !start || (i + 1 >= start && i + 1 <= (stop ?? start))) ?? [];
      const openings = sections.map((p) => chunk(p, 5)).filter(Boolean);
      if (openings.length > 1)
        return [
          'Retell ' + scope + ' in one sentence. ' + strategy,
          'Compare the sections beginning ' +
            quote(openings[0]) +
            ' and ' +
            quote(openings.at(-1)!) +
            '. Which idea covers both?',
          'Reject a choice if it only covers one detail. ' + last,
        ];
    }
    if (/find and copy/i.test(text))
      return [
        'Look in ' + where + '. ' + question,
        find,
        'Copy only the requested words exactly as printed. Check your selection in its original sentence.',
      ];
    return ['Focus on ' + quote(clue) + '. ' + strategy, find, last];
  }
  const skill = skillOf(q);
  if (input.kind === 'words' && skill === 'g-active-passive') {
    const context = quote(input.tokens.join(' '));
    if (/did the action/i.test(text))
      return [
        'Picture ' + context + ' What changed?',
        'The first noun receives the action. Look after “by” for the group that caused it.',
        'Imagine that group doing the action. Tap only the naming word, leaving out any description.',
      ];
    if (/passive verb/i.test(text))
      return [
        'In ' + context + ' what happened to the subject?',
        'Find the past participle. Which helping verbs immediately before it show time and voice?',
        'Keep the whole verb group of ' + input.pick + ' words. Stop before the detail of place or time.',
      ];
  }
  if (input.kind === 'words') return words(q, input.tokens, skill);
  const tag = q.sourceId ?? '';
  if (skill === 'g-prepositions' && q.typeId !== 'g-word-class') {
    if (tag === 'gi-prepositions-033' && text.includes('classroom'))
      return [
        'Picture where the children start and end their run.',
        'Trace the move from “the dark classroom” to “the bright sunshine”. You need a direction.',
        'Try each link before “the bright sunshine”. Which shows crossing from one space to another?',
      ];
    const special = tag.startsWith('gi-prepositions-') && prepTasks[tag.slice(-3)];
    if (special) return special;
    if (tag === 'gi-past-2026-029')
      return [
        'Sketch the bridge and the stream. What is the relationship between them?',
        'Read the part before “was broken”. Which word links the bridge to a noun group?',
        'Check which word introduces “the stream”. A word giving direction without a following noun group does a different job here.',
      ];
    if (tag === 'gi-prepositions-007')
      return [
        'Think of a cat and two boxes. Which words might link the cat to the boxes?',
        'Try each word before “the boxes”. Does it tell you about position or movement?',
        'Use the frame “The kitten moved ___ the boxes”. Decide which words link the kitten to a place and which describe an action or a feeling.',
      ];
    if (input.kind === 'tf') {
      const [one, two] = input.statements;
      return [
        'Read ' + quote(one) + '. Is there a link to a person, place or time?',
        'Compare it with ' + quote(two) + '. Look for a noun group that belongs to a linking word.',
        'In ' +
          quote(one) +
          ', test whether the link introduces a noun group or simply describes an action. Repeat the test for each row.',
      ];
    }
    if (
      input.kind === 'choice' &&
      focus &&
      input.options.every((s) => s.toLowerCase().includes(focus.toLowerCase()))
    ) {
      const ends = input.options.map(
        (s) =>
          s
            .slice(s.toLowerCase().indexOf(focus.toLowerCase()) + focus.length)
            .replace(/^[\s,]+|[.!]$/g, '') || '(end of sentence)',
      );
      return [
        'Read ' + quote(input.options[0]) + '. Pause just after ' + quote(focus) + '. What follows it?',
        'Compare ' + list(ends) + '. Which groups have their own subject and verb?',
        'Keep ' +
          quote(focus) +
          ' with a noun group. In ' +
          quote(ends[0]) +
          ', can you find a verb with its own subject? If so, that group is a clause. Check every choice.',
      ];
    }
  }
  const [title, rule] = questionTrick(q, true);
  const subject = text.match(/['“]([^'”]*_{3,}[^'”]*)['”]/)?.[1] || lines.at(-1) || text;
  if (tag === 'gi-determiners-044' && text.includes('queue'))
    return [
      'Imagine the queue. Is “queue” singular or plural?',
      'Read “queue” aloud. What sound comes first? Which article needs a vowel sound?',
      'Try each word before “queue”. Keep two that fit one queue and its starting sound.',
    ];
  if (skill === 'g-subjunctive' && input.kind === 'choice')
    return [
      'Read ' +
        quote(lines.length > 1 ? subject : input.options[0]) +
        '. Is it an imagined situation, a formal request or a statement of fact?',
      'Try the verb in ' +
        quote(input.options[0]) +
        ' in context. Is the sentence describing a fact or something someone wants?',
      'Compare ' +
        list(input.options.slice(0, 2)) +
        '. For a formal request test the base form. For an imaginary condition try the form that goes with “they”. Check every option.',
    ];
  if (skill === 'g-subjunctive' && input.kind === 'text') {
    const imaginary = /\bif\b|wish/i.test(subject);
    return [
      'Read ' + quote(subject) + '. Is this an imaginary situation or a request?',
      imaginary
        ? 'Try replacing the subject in ' +
          quote(subject) +
          ' with “they”. Listen for the past form of be that fits.'
        : 'In ' + quote(subject) + ', find what someone wants to happen. Which action follows the request?',
      imaginary
        ? 'Keep the verb form you tried with “they” when you put the original subject back into ' +
          quote(subject) +
          '.'
        : 'Use the base form after a formal demand. Check the gap in ' +
          quote(subject) +
          ' without adding an -s ending.',
    ];
  }
  if (
    (tag === 'gi-verb-forms-161' || tag === 'gi-verb-forms-207') &&
    input.kind === 'text' &&
    q.answer === 'will'
  ) {
    const action = tag.endsWith('161') ? 'visit' : 'take';
    return [
      'Which action is planned in ' + quote(subject.replace(/\bwill\b/i, '___')) + '?',
      'Find “' + action + '”. It is the main action. Which helper puts it in the future?',
      'Change the plan into a possibility using “might ' + action + '”. Which single word did you replace?',
    ];
  }
  if (skill === 'g-active-passive' || skill === 'g-voice') {
    const steps = voiceTask(text, input.kind === 'choice' ? input.options : []);
    if (steps) return steps;
  }
  if (skill === 'g-determiners' && /___/.test(subject)) {
    const noun = subject.match(/_{3,}\s*([a-z-]+)/i)?.[1] ?? '';
    if (/^(milk|time|food|sweets|books|keys|pupils)$/i.test(noun)) {
      const count = /^(sweets|books|keys|pupils)$/i.test(noun);
      return [
        'Picture “' +
          subject +
          '”. Can you count individual ' +
          noun +
          ' here, or are you measuring an amount?',
        count
          ? '“' + noun + '” is plural. Try the same gap with “chairs”. Which words work with more than one?'
          : '“' +
            noun +
            '” is an amount here. Try replacing it with “water”. Eliminate choices that need separate countable objects.',
        (
          {
            milk: 'The sentence is negative. Which choice asks whether even a small amount is left?',
            time: 'The speaker is in a hurry. Find a word for a small amount after “very”.',
            books: 'Imagine pointing at the books. Test the pointing words against a plural noun.',
            keys: 'Keep words that identify specific keys or show ownership. Remove articles for just one object.',
            sweets:
              'Try asking about water and then about individual sweets. Choose the question word for a count.',
            pupils: 'Find a word that can give a rough count. Remove words that tell you how someone acts.',
            food: 'Test a word that shows ownership and an article for something specific. Both must work with an amount.',
          } as Record<string, string>
        )[noun.toLowerCase()],
      ];
    }
    if (
      (input.kind === 'choice' && input.options.some((x) => /^an$/i.test(x))) ||
      (input.kind === 'text' && /\ba or an\b/i.test(text))
    ) {
      const next = noun;
      if (next)
        return [
          'Read “' + subject + '” aloud. Which word comes immediately after the gap?',
          'Say “' +
            next +
            '”. Listen for its first sound. ' +
            (/^(hour|honest)$/i.test(next)
              ? 'Do you hear the h?'
              : next === 'university'
                ? 'Compare the opening sound with “you”.'
                : next === 'one-way'
                  ? 'Compare the opening sound with “won”.'
                  : 'Say it slowly without looking at the letters.'),
          'Use “an” before a vowel sound and “a” before a consonant sound. Both need a singular countable noun. Check any other choices against the meaning too.',
        ];
    }
  }
  if (skill === 'g-determiners' && /what kind of determiner/i.test(text))
    return [
      'Look at “' + (text.split('?').at(-1)?.trim() || 'a, an, the') + '”. Which words introduce a noun?',
      'Compare “my book” and “a book”. Which introduction points to an owner?',
      'Group “a”, “an” and “the” together. They tell us whether we mean a particular thing. Which name fits that group?',
    ];
  if (input.kind === 'gap') {
    const t = input.tokens;
    const around = t.join(' ');
    const boundary: Record<string, string> = {
      '“': 'Separate the narrator from the speaker. Find the first word spoken aloud.',
      '”': 'Locate the end of the spoken words, including their punctuation but excluding who spoke.',
      ';': 'Check for a complete idea on each side. Could a full stop work in that position?',
      ':': 'Where does the full opening statement end and its list or explanation begin?',
      '–': 'Look for the point where an extra detail or change of direction begins or ends.',
      '(': 'Try covering the extra information. Mark where that removable group starts.',
      ')': 'Read from the opening bracket. Where does the original sentence resume?',
      '-': 'Which adjacent words work as a single unit? Read the phrase once joined and once apart.',
      '?': 'Where does the direct question finish? Leave any following statement outside it.',
      '!': 'Find the end of the strong feeling or sudden command. Keep the next idea separate.',
      '.': 'Find a complete thought. Can the remaining words begin a new sentence?',
    };
    return [
      'Read ' + quote(t.join(' ')) + ' aloud. Notice where one group of words ends.',
      boundary[input.mark] || rule,
      'Try more than one position in ' +
        quote(around) +
        '. ' +
        (input.mark === ','
          ? 'Check what the comma separates. Try lifting out the opening or extra detail, or count the items in a list.'
          : 'Read both sides again. Does the mark separate the right groups without cutting either one short?'),
    ];
  }
  if (input.kind === 'tf')
    return [
      'Start with ' + quote(input.statements[0]) + '. ' + title + '.',
      rule + ' Apply it separately to ' + quote(input.statements.at(-1)!) + '.',
      'Compare ' +
        list(input.statements.slice(0, 2)) +
        '. Find evidence for each separately. Both could have the same result.',
    ];
  if ((q.typeId === 'g-word-class' || /word class/i.test(text)) && target) {
    const marked = raw.split('\n').find((l) => l.includes('__' + target + '__')) ?? raw;
    const index = marked.indexOf('__' + target + '__');
    const left = tidy(marked.slice(0, index)),
      right = tidy(marked.slice(index + target.length + 4));
    const subject = tidy(marked);
    return [
      'Read ' + quote(target) + ' in ' + quote(subject) + ' What job does it do here?',
      'Cover ' +
        quote(target) +
        '. Read ' +
        quote((tail(left, 3) + ' ___ ' + chunk(right, 3)).trim()) +
        '. What kind of word would fit?',
      'Try swapping ' +
        quote(target) +
        ' for a similar word. ' +
        ((
          {
            nouns:
              /^[A-Z]/.test(target) &&
              (!/s$/.test(target) ||
                /^(Christmas|Mars|Wales|(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days)$/.test(target))
                ? 'Could another name fit here? Try a different person, place or date.'
                : 'Could you put “the” in front of the replacement?',
            verbs: 'Can it change tense?',
            adjectives: 'Does it describe a noun?',
            'g-prepositions': 'Does it link a noun group to the rest of the sentence?',
            'g-determiners': 'Does it introduce a noun, even if a description comes between?',
            'g-pronouns': /^whose$/i.test(target)
              ? 'Does it link a description to an earlier noun and show ownership?'
              : /^(who|which|that)$/i.test(target)
                ? 'Does it refer back to a noun and introduce extra information about it?'
                : 'Can it stand for a whole person or group without another noun?',
            'g-conjunctions': 'Does it connect two ideas?',
            'g-modals': 'Does it change how certain the action is?',
          } as Record<string, string>
        )[skill] ?? 'What detail does it add to the action?'),
    ];
  }
  const options = input.kind === 'choice' ? input.options : [];
  const sentence = lines.length > 1 ? subject : options[0] || subject;
  const centre = target || chunk(sentence);
  if ((skill === 'g-voice' || skill === 'g-active-passive') && options.length > 1 && lines.length === 1) {
    const example = quote(options[0]);
    const other = quote(options[1]);
    return [
      'Read ' +
        example +
        ' Who or what is the sentence about? Decide whether that subject performs the action or receives it.',
      'Now try ' +
        other +
        ' Look for a form of “be” paired with a past participle. An -ing word alone is not a passive verb.',
      'Compare ' +
        example +
        ' with ' +
        other +
        ' Can you add “by a robot” to say who did the action, or is a doer already named after “by”? Test each choice for a subject receiving the action.',
    ];
  }
  const entry = sentences.get(tag);
  const outside = (i: number) =>
    ![entry?.subordinateClause, entry?.relativeClause].some((span) => span && i >= span[0] && i < span[1]);
  const main = entry?.tokens.filter(([, t], i) => outside(i) && t !== 'punct');
  const verbs = main?.filter(([, t]) => t === 'verb' || t === 'aux').map(([w]) => w);
  const verb = verbs?.length ? list(verbs) : '';
  const pair = options.length ? list([options[0], options.at(-1)!]) : quote(subject);
  if (skill === 'g-determiners' && options.length && sentence.includes(' '))
    return [
      'Find the noun in ' + quote(sentence) + '. Is there a word telling you which one, whose or how many?',
      'In ' +
        quote(sentence) +
        ', set aside describing words for a moment. Look back from the noun to the start of its group.',
      'Test ' +
        pair +
        '. A determiner introduces a noun group. If it replaces the whole group instead, it is doing a pronoun’s job.',
    ];
  if (skill === 'g-tense' && verb && main)
    return [
      'Keep the main idea ' +
        quote(main.map(([w]) => w).join(' ')) +
        '. Leave out any dependent clause. When does this action happen?',
      'Look at ' + verb + '. Which verb carries the time? A helper may be doing that job.',
      'Check ' +
        verb +
        ' for a form of “be” with -ing or a form of “have” with a past participle. If neither fits, try a simple tense.',
    ];
  if (tag === 'gi-past-2022-014c')
    return [
      'Read “it is” quickly. Which vowel sound disappears?',
      'Keep the first word intact and mark the missing letter of the second word.',
      'Put an apostrophe where the letter was lost. Check you can expand it back to “it is”.',
    ];
  if (skill === 'g-contractions' && input.kind === 'text')
    return [
      'Say ' + quote(centre) + ' slowly. Which two words are involved?',
      'Write the long and short forms of ' +
        quote(centre) +
        ' side by side on paper. Which letters disappear?',
      'Use an apostrophe where letters have been left out. Check the meaning by reading ' +
        quote(subject) +
        ' with your new form.',
    ];
  return grammarTask(q, skill, text.replace(/\btick (one|two|three)\b/gi, 'Choose $1'), rule);
}
