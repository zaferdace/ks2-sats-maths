import type { ItemQuestion } from '../gen/types';
import { skillOf, type Mastery } from './mastery';

// Brackets mark the evidence to inspect in an independent example, never the pupil's answer.
export type Trick = readonly [title: string, clue: string, ...examples: string[]];
const time: Trick = ['Spot the pattern', 'Read the whole verb group. Check the helper if there is one. Otherwise change the main verb to move between today and yesterday. Check the ending too.',
  'Present progressive · I [am painting].', 'Past progressive · I [was painting].',
  'Present perfect · I [have painted].', 'Past perfect · I [had painted].'];
const robot: Trick = ['The robot test', 'Who receives the action? Try adding “by a robot” or replacing the doer with it. Check for a form of be and a past participle. Keep the same tense.',
  'Active · A robot [packed] the boxes.', 'Passive · The boxes [were packed] by a robot.'];
const link: Trick = ['Find the verb', 'Look after the linking word. A noun phrase can follow a preposition. A subject with its own verb signals a clause.',
  'Preposition · We waited until [dusk].', 'Conjunction · We waited until [the sky] [darkened].'];
const owner: Trick = ['The missing noun', 'Is the owner word followed by a noun in its group? A possessive pronoun stands for the whole group on its own.',
  'Determiner · This is [his] red [hat].', 'Pronoun · This hat is [his].'];
const table: Record<string, Trick> = {
  'g-determiners': ['Look right', 'Look for the noun, even if adjectives come first. Which word tells you which one, how many or whose?', '[Those] bright [stars] shine.', '[My] little [sister] waved.'],
  'g-pronouns': owner,
  'g-prepositions': link, 'g-conjunctions': link,
  'g-tense': time, 'g-verb-forms': time,
  'g-active-passive': robot, 'g-voice': robot,
  'g-subjunctive': ['Imagine or insist', 'Imaginary situation? Try were, even with I. A formal request with that? Try the base verb without an extra s.', 'If I [were] tiny, I could ride a bee.', 'I insist that he [wear] a helmet.'],
  nouns: ['Give it a name', 'Look for a person, place, thing or idea. Even a feeling can have a name.', '[Courage] helped the [climber].'],
  adjectives: ['Which kind?', 'Find the noun. Which word describes it? Try putting that word after “it is”.', 'A [rusty] key → It is [rusty].'],
  verbs: ['Move through time', 'Say it as if it happened yesterday. Which words change?', 'They [sing] → They [sang].'],
  'g-modals': ['Turn the dial', 'Look before the base verb. Is this possible, certain or required?', 'We [might] go. → We [must] go.'],
  'g-adverbials': ['Ask for details', 'Ask how, where, when or how often. The answer might be a whole phrase.', 'We met [after school] [by the pond].'],
  'g-fronted': ['Move it back', 'Try moving the opening detail to the end. Look for the comma where the opening ends.', '[At sunrise,] we sailed. → We sailed [at sunrise].'],
  'g-subject': ['Who or what?', 'Find the verb. Who or what is the sentence talking about? Include the whole group.', '[The youngest cub] was rescued.'],
  'g-object': ['Follow the verb', 'Ask what or whom after the action. Include all the words that belong with the noun.', 'Ava found [a tiny silver bell].'],
  'g-noun-phrase': ['Shrink the group', 'Find the main noun. Gather the words that belong to it. Could a pronoun replace the whole group?', '[The dog with curly fur] barked. → [It] barked.'],
  'g-clauses': ['Count the actions', 'Look for verb groups. Which words belong with each one?', '[While it rained], [we drew maps].'],
  'g-main-clause': ['Stand alone', 'Cover the extra information. What still works as a sentence?', 'When the fog lifted, [we saw land].'],
  'g-relative-pronouns': ['Point back', 'Find the noun being described. Which word introduces more information about it?', 'The [girl] [who] won smiled.'],
  'g-sentence-type': ['Listen for the job', 'Is it asking, telling or giving an order? A SATs exclamation starts with what or how and includes a verb.', 'Command · [Catch] it!', 'Exclamation · [How] fast it [moves]!'],
  'g-standard-english': ['Match the pair', 'Read the subject and verb together. Do they agree? Check irregular past forms too.', 'She [was] here. → They [were] here.'],
  'g-formality': ['Change the audience', 'Imagine writing to the head teacher. Which wording sounds precise and polite?', 'Can you help? → [Could you assist] me?'],
  'g-capitals': ['Spot the names', 'Check sentence starts, I and specific names of people, places, days and months.', '[I] met [Flo] on [Friday].'],
  'g-end-punctuation': ['Read it aloud', 'Is someone asking directly? A sentence about a question can still be a statement.', 'Where is it[?] → He asked where it was[.]'],
  'g-commas': ['Find the boundary', 'Look for list items, an opening phrase or extra detail. Mark where each part ends.', 'By noon[,] we had apples[,] pears and plums.'],
  'g-parenthesis': ['Lift it out', 'Cover the extra information. The rest should still make sense. Check both edges.', 'Pip [(our parrot)] can sing.'],
  'g-apostrophes': ['Find the owner', 'Write the owner first. For a plural already ending in s, add just the apostrophe. Otherwise add ’s.', 'One dog · [dog’s] bowl', 'Two dogs · [dogs’] bowls'],
  'g-contractions': ['Stretch it out', 'Say both words in full. Place the apostrophe where letters disappeared.', 'We are → [We’re]'],
  'g-speech': ['Hear the voice', 'Put only the spoken words inside the speech marks. Check the punctuation just before they close.', '[“Stop!”] cried Tia.'],
  'g-colons-semicolons': ['Explain or connect?', 'A colon can introduce a list or explanation after a complete clause. A semicolon can join two related complete clauses.', 'I need two things[:] string and tape.', 'I ran[;] Max walked.'],
  'g-hyphens': ['Glue the description', 'Do two words work together before a noun? Check whether joining them prevents confusion.', 'A [man-eating] shark'],
  'g-bullet-points': ['Read each line', 'Read the opening with each bullet. Match the grammar and punctuation across the list.', 'Bring these items → [a pen] / [a ruler]'],
  'g-ellipsis': ['Count three dots', 'Look for missing words, suspense or a voice trailing off.', 'Behind the door was[…]'],
  'g-synonyms': ['Swap and check', 'Put the new word in the same sentence. Does the meaning stay close?', 'A [tiny] seed → A [minute] seed'],
  'g-antonyms': ['Flip the meaning', 'Keep the sentence frame. Look for the opposite meaning.', 'The path is [wide] → The path is [narrow]'],
  'g-prefixes': ['Unclip the start', 'Cover the first part. How does it change the meaning of the root?', '[re]build → build again'],
  'g-suffixes': ['Check the ending', 'Find the root. What job does the ending give the new word? Check for spelling changes.', 'happy → happi[ness]'],
  'g-word-families': ['Trace the root', 'Look for shared meaning as well as shared letters.', '[act]ion · re[act] · [act]or'],
  'g-homophones': ['Say the meaning', 'Replace the word with its meaning. Which spelling fits that meaning?', '[Their] dog belongs to them. It is over [there].'],
};

const general: Trick = ['Swap the word', 'What job does the word do in this sentence? Replace it with another word doing the same job.', 'The [kite] flies. → The [bird] flies.'];
export const trickFor = (id: string): Trick => table[id] ?? general;
export function questionTrick(q: ItemQuestion, hint = false): Trick {
  // Never tell a word-class question which class its answer belongs to.
  if (hint && q.typeId === 'g-word-class') return general;
  if (hint && q.typeId === 'g-subjunctive') return ['Imagine or insist', 'Does the speaker imagine something or ask for it to happen?'];
  const id = skillOf(q);
  const prompt = q.body.flatMap(b => b.b === 'text' ? [b.text] : []).join(' ');
  if (id === 'g-prepositions' && hint && /\bin\b.*\bon\b.*\bat\b/i.test(prompt))
    return ['Zoom in on time', 'Find the time expression. Is it a whole month, a particular date or a time on the clock?', '[August] → [12 August] → [six o’clock]'];
  if (id === 'g-pronouns' && !/possessive/i.test(prompt))
    return ['Replace a name', 'Could this word take the place of a name or a whole noun group?', '[The two explorers] waved. → [They] waved.'];
  if (id === 'g-prepositions' && /\bin\b.*\bon\b.*\bat\b/i.test(prompt))
    return ['Zoom in on time', 'Think of a month, a day and a precise time. Which size of time are you describing?', '[in] May · [on] Tuesday · [at] noon'];
  if (id === 'g-verb-forms' && /future/i.test(prompt)) return topicCards[/progressive/i.test(prompt) ? 'future-progressive' : 'future'];
  return trickFor(id);
}

export function priority(rows: Mastery[]) {
  return rows.filter(r => r.loss > 0).sort((a, b) => b.loss - a.loss || b.lastMiss - a.lastMiss).map(r => r.id);
}

const topicCards: Record<string, Trick> = {
  'simple-present': ['Try every day', 'Does it describe a habit or a fact? Check the ending with he, she or it.', 'I [walk] daily. → Jo [walks] daily.'],
  'simple-past': ['Try yesterday', 'Look for a finished action. Some past forms change the whole word.', 'Today I [swim]. → Yesterday I [swam].'],
  'present-progressive': ['Freeze the action', 'Picture it happening now. Pair am, is or are with an -ing verb.', 'She [is] [skating].'],
  'past-progressive': ['Pause the film', 'What was happening at that moment? Find was or were and the -ing verb.', 'They [were] [skating] when it snowed.'],
  'present-perfect': ['Connect to now', 'Look for have or has plus a past participle. What matters now?', 'I [have lost] my key. I cannot get in.'],
  'past-perfect': ['Wind back twice', 'Which event happened before another past event? Look for had plus a past participle.', 'The film [had started] before we arrived.'],
  future: ['Jump ahead', 'Look for a plan or prediction. Look for a future helper followed by the base verb.', 'Tomorrow we [will sail].'],
  'future-progressive': ['Picture tomorrow', 'Imagine an action in progress at a future time. Look for will be and the -ing form.', 'At noon we [will be sailing].'],
  'nouns-adjectives': ['Name it, describe it', 'Which word names a thing? Which word tells you what it is like?', 'The [fluffy] [rabbit] hopped.'],
  'subject-object': ['Follow the action', 'In an active sentence, find the doer first. Then ask what or whom the action affects.', '[The fox] chased [a hare].'],
  'synonyms-antonyms': ['Same or opposite?', 'Try swapping the words. Synonyms keep a similar meaning. Antonyms flip it.', 'Synonym · [cold] → [chilly]', 'Antonym · [cold] → [hot]'],
  'hyphens-bullets': ['Check the shape', 'Join words that describe together. Keep bullet points parallel. Three dots can show a trailing thought.', 'A [well-known] tale', 'Pack → [a map] / [a torch]', 'What if[…]'],
};

export function topicTrick(id: string, types: string[]) {
  return topicCards[id] ?? trickFor(types.find(type => table[type]) ?? '');
}
