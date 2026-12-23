// Three-step hints written for GPS bank questions that a shared template does not fit: vocabulary
// questions with no sentence to test, Standard English errors other than agreement, verb questions
// about time order or irregular forms, pronouns, speech punctuation and definitions.
// “Double quotes” are highlighted on the question, so they only ever quote words that are printed there
// and never the answer. Model sentences use ‘single quotes’, which are not highlighted.
import type { ItemQuestion } from '../gen/types';

type Trio = [string, string, string];

/** Word building: what the new word means, the fixed part to join to every option, a parallel word. */
const JOINS: Record<string, [meaning: string, prefix: string, root: string, parallel: string]> = {
  'past-2018-011a': [
    '“im” means not, as in ‘impossible’.',
    'im',
    '',
    'Look at the first letter of each choice. This prefix usually sits before m, b or p.',
  ],
  'past-2018-011b': [
    '“in” means not, as in ‘invisible’.',
    'in',
    '',
    'The new word describes an answer with a mistake in it.',
  ],
  'past-2018-011c': [
    '“en” can mean make, as in ‘enrich’.',
    'en',
    '',
    'The new verb means to make something possible for someone.',
  ],
  'past-2018-011d': [
    '“mis” means wrongly or badly, as in ‘misbehave’.',
    'mis',
    '',
    'The new word is a noun that means bad luck.',
  ],
  'past-2019-005a': [
    '“inter” means between, as in ‘international’.',
    'inter',
    '',
    'The new word describes people or things having an effect on each other.',
  ],
  'past-2019-005b': [
    '“dis” reverses the meaning, as in ‘dishonest’.',
    'dis',
    '',
    'The new noun names what a frown shows when someone thinks you are wrong.',
  ],
  'past-2019-005c': [
    '“semi” means half or partly.',
    'semi',
    '',
    'Which choice could you draw and then cut exactly in half to make a new shape?',
  ],
  'past-2019-005d': [
    '“anti” means against, as in ‘anticlockwise’.',
    'anti',
    '',
    'The new word describes behaviour that upsets the people living nearby.',
  ],
  'past-2022-003a': [
    '“en” can mean make, as in ‘enrich’.',
    'en',
    '',
    'The new verb is what you do to a photo when you want it bigger.',
  ],
  'past-2022-003b': [
    '“de” can mean remove or undo, as in ‘defuse’.',
    'de',
    '',
    'The new verb is what a driver does to an icy windscreen.',
  ],
  'past-2022-003c': [
    '“dis” reverses the meaning. Compare ‘appear’ and ‘disappear’.',
    'dis',
    '',
    'The new verb means to find something that nobody knew about.',
  ],
  'past-2026-020a': [
    '“im” means not, as in ‘immature’.',
    'im',
    '',
    'Look at the first letter of each choice. This prefix usually sits before m, b or p.',
  ],
  'past-2026-020b': [
    '“in” means not, as in ‘invisible’.',
    'in',
    '',
    'The opposite you are making describes a route that goes the long way round.',
  ],
  'past-2026-020c': [
    '“dis” reverses the meaning, as in ‘dishonest’.',
    'dis',
    '',
    'The opposite you are making describes a friend who lets you down.',
  ],
  'past-2026-020d': [
    '“de” can mean undo, as in ‘defrost’.',
    'de',
    '',
    'The opposite you are making means to take a model apart piece by piece.',
  ],
  'past-2019-002a': [
    'The new word is a noun for something you are proud to have done.',
    '',
    'accomplish',
    '‘Achieve’ takes the same ending when it becomes a noun.',
  ],
  'past-2019-002b': [
    'The new word is a noun. You offer it when you stop being cross with someone.',
    '',
    'forgive',
    '‘Kind’ and ‘ill’ take the same ending when they become nouns.',
  ],
  'past-2019-002c': [
    'The new word describes someone who is very happy.',
    '',
    'joy',
    '‘Cheer’ takes the same ending when it becomes an adjective.',
  ],
  'past-2019-002d': [
    'The new word describes a silly choice.',
    '',
    'fool',
    '‘Child’ takes the same ending when it becomes an adjective.',
  ],
  'past-2022-002a': [
    'The new word names the years when you are young.',
    '',
    'child',
    '‘Parent’ takes the same ending.',
  ],
  'past-2022-002b': [
    'The new word names a contest to find the best player or team.',
    '',
    'champion',
    '‘Leader’ takes the same ending.',
  ],
  'past-2022-002c': [
    'The new word names the area around your home.',
    '',
    'neighbour',
    '‘Brother’ takes the same ending.',
  ],
  'past-2022-002d': [
    'The new word names the bond between people who like each other.',
    '',
    'friend',
    '‘Relation’ takes the same ending.',
  ],
  'past-2022-002e': [
    'The new word names what you have when you belong to a club.',
    '',
    'member',
    '‘Owner’ takes the same ending.',
  ],
  'past-2023-003a': [
    'The new word is a verb that means to spend time with friends.',
    '',
    'social',
    '‘Real’ takes the same ending when it becomes a verb.',
  ],
  'past-2023-003b': [
    'The new word names the connection between two people.',
    '',
    'relation',
    '‘Friend’ takes the same ending.',
  ],
  'past-2023-003c': [
    'The new word describes behaviour that is silly for someone’s age.',
    '',
    'child',
    '‘Fool’ takes the same ending when it becomes an adjective.',
  ],
  'past-2023-003d': [
    'The new word describes fruit that is only ripe at one time of year.',
    '',
    'season',
    '‘Music’ and ‘nation’ take the same ending when they become adjectives.',
  ],
  'past-2025-020a': [
    'The new word is a noun for finding new people to join a team.',
    '',
    'recruit',
    '‘Employ’ and ‘enjoy’ take the same ending when they become nouns.',
  ],
  'past-2025-020b': [
    'The new word is a verb that means to tell people about something for sale.',
    '',
    'advert',
    '‘Real’ takes the same ending when it becomes a verb.',
  ],
  'past-2025-020c': [
    'The new word is a verb that means to sort things into groups.',
    '',
    'class',
    '‘Solid’ takes the same ending when it becomes a verb.',
  ],
  'past-2025-020d': [
    'The new word is a verb that means to make someone feel left out.',
    '',
    'alien',
    '‘Captive’ loses its e and takes the same ending when it becomes a verb.',
  ],
  'past-2026-003a': [
    'The new word is a noun for the way something grows or improves.',
    '',
    'develop',
    '‘Improve’ takes the same ending when it becomes a noun.',
  ],
  'past-2026-003b': [
    'The new word is an adjective for something shocking.',
    '',
    'outrage',
    '‘Danger’ takes the same ending when it becomes an adjective.',
  ],
  'past-2026-003c': [
    'The new word is a noun. It is the opposite of strength.',
    '',
    'weak',
    '‘Dark’ and ‘kind’ take the same ending when they become nouns.',
  ],
  'past-2026-003d': [
    'The new word describes someone who cannot change what is happening.',
    '',
    'power',
    'The ending you need means without. ‘Fear’ can take it too.',
  ],
};

/** Tap the possessive pronoun: what is owned, an owner word that is not one, why, and what fits after ‘Sam’s’. */
const OWNED: Record<string, [thing: string, decoy?: string, why?: string, swap?: string]> = {
  'extension-001': ['whistle'],
  'extension-002': ['scarf'],
  'extension-003': ['slice'],
  'extension-004': ['tent'],
  'extension-005': ['boots'],
  'extension-006': ['design'],
  'extension-007': ['ticket', 'My ticket'],
  'extension-008': ['kite', 'Our kite'],
  'extension-009': ['coat', 'Her coat'],
  'extension-010': ['drawing', 'Your drawing'],
  'extension-011': ['bags', 'their bags'],
  'extension-012': ['trainers', 'His muddy trainers'],
  'past-2017-042': ['classroom', 'me', 'does not show who owns anything, so it is an ordinary pronoun'],
  'past-2018-042': ['gloves', "Oliver's gloves", 'names the owner, so it is not a pronoun'],
  'past-2022-031': ['house', 'which', 'starts extra information about the house next door'],
  'past-2023-036': ['pencil', "Zak's pencil", 'names the owner, so it is not a pronoun', 'pencils'],
  'past-2025-044a': ['sport', "Mum's favourite sport", 'names the owner, so it is not a pronoun'],
  'past-2025-044b': ['sport', "Karen's favourite sport", 'names the owner, so it is not a pronoun'],
  'past-2026-042': ['pen', 'whose name', 'has a noun straight after the owner word', 'pens'],
};

/** Choose two sentences with a possessive pronoun: what the four sentences are about. */
const OWNERS: Record<string, string> = {
  'extension-025': 'medals and trophies',
  'extension-026': 'a paddle, a canoe and some gloves',
  'extension-027': 'cats and dogs',
  'extension-028': 'cameras and photographs',
  'extension-029': 'a prize, a cup and a team',
  'extension-030': 'cycling',
  'extension-031': 'a train journey',
  'extension-032': 'gardens',
  'extension-033': 'lunch',
  'extension-034': 'things on a school desk',
  'extension-035': 'flags',
  'extension-036': 'dressing up',
  'pronouns-025': 'a bike and an umbrella',
};

/** Tap one pronoun that receives the action: a question about it, the nouns to rule out, a swap. */
const RECEIVER: Record<string, Trio> = {
  'extension-013': ['Who was thanked?', '“coach” is a noun for a person', 'The coach thanked the team.'],
  'extension-014': ['Who jumped in surprise?', '“spider” is a noun for an animal', 'A spider startled Ella.'],
  'extension-015': ['Who should get the invitation?', '“invite” is a verb', 'Please invite the twins.'],
  'extension-016': [
    'Who might be hidden from view?',
    '“driver” is a noun for a person',
    'Can the driver see Sam?',
  ],
  'extension-017': ['Who had done well?', '“judge” is a noun for a person', 'The judge congratulated Omar.'],
  'extension-018': ['Who needed help?', '“neighbour” is a noun for a person', 'A neighbour helped Priya.'],
  'pronouns-001': [
    'Who ended up with the parcel?',
    '“Lily” and “parcel” are nouns',
    'Lily gave the parcel to Omar.',
  ],
};

/** Tap two pronouns, one doing the action and one receiving it: a question, the verb, a swap. */
const PAIRS: Record<string, Trio> = {
  'extension-019': ['Who waved, and who saw the wave?', 'waved', 'The twins waved at Sam.'],
  'extension-020': ['Who had the salt first, and who got it next?', 'passed', 'Ella passed Omar the salt.'],
  'extension-021': ['Who was singing, and who was listening?', 'heard', 'The class heard the birds singing.'],
  'extension-022': ['Who knew the clue, and who needed it?', 'gave', 'Leo gave Ava a clue.'],
  'extension-023': [
    'Who is making the plan, and who else will be there?',
    'meet',
    'Leo will meet Ava tomorrow.',
  ],
  'extension-024': ['Who was walking home, and what was behind?', 'followed', 'The cat followed Ella home.'],
  'pronouns-007': [
    'Who wanted a new player, and who was the new player?',
    'asked',
    'The captain asked Ella to join the team.',
  ],
};

const REVIEW: Record<string, Trio> = {
  // ---- Pronouns: subject or object, one or many, what a pronoun points back to ----
  'pronouns-002': [
    'Count the people in “Jack and Ella”. Is the speaker one of them?',
    '“Jack and Ella” do the walking, so you need a subject pronoun.',
    'Try each choice before “walked”. Cross out any that only works after a verb, as in ‘Mum saw …’.',
  ],
  'pronouns-003': [
    'Who looked for the hat?',
    'The gap comes before “looked”, so it does the action.',
    'Put ‘Omar’ in the gap first. Then find the pronoun that can start ‘… looked everywhere’.',
  ],
  'pronouns-004': [
    'Who was hugged? “Chloe” is one girl.',
    '“Chloe” comes after “hugged”, so you need the form for the person who receives the action.',
    'Finish ‘I can see …’ about one girl. The same word fits after “hugged”.',
  ],
  'pronouns-005': [
    'A pronoun can stand in for a name. Think of two friends, Mia and Leo.',
    'Try each choice in ‘Mia and Leo are late, so … must run.’',
    'Ask what job each word does. Does it name a thing, say how, say where, or stand in for someone?',
  ],
  'pronouns-006': [
    'How many players got a drink: one, or more than one?',
    'The coach does the giving. “the players” receive the drink, so use an object pronoun.',
    'Finish ‘I can see …’ about several people. Put the same word after “gave”.',
  ],
  'pronouns-008': [
    'The speaker is talking about their own bike.',
    'Match the job of “yours”. It stands alone, with no noun after it.',
    'Try each choice at the end of ‘This seat is …’. Cross out any that needs another word after it.',
  ],
  'pronouns-009': [
    'Who owns the pencil?',
    'The gap is the last word, so no noun follows it. ‘Her’ would need ‘pencil’ after it.',
    'Replace ‘Priya’s pencil’ with one word. It ends in s and has no apostrophe.',
  ],
  'pronouns-010': [
    'How many puppies are there?',
    '“the puppy” does the falling, so you need a subject pronoun.',
    'Try each choice before “fell over”. Remember that a word showing who owns something needs a noun, as in “its tail”.',
  ],
  'pronouns-011': [
    'How many books are there: one, or more than one?',
    'The books come after ‘put’. Do they do the action or receive it?',
    'Shorten each choice to ‘I put … on the shelf’. Which pronoun works there for several things?',
  ],
  'pronouns-012': [
    'The question offers two possible owners of the “scarf”.',
    'Try ‘Sam’s scarf’ in place of a single word. Two different words can be replaced like this.',
    'Check that each word stands alone, with no noun after it.',
  ],
  'pronouns-013': [
    'Cover “Amir and” for a moment. What is left?',
    'Say ‘… built a den in the woods’ with each choice.',
    'The gap is part of the subject, so it does the building. Put “Amir and” back once it sounds right.',
  ],
  'pronouns-014': [
    'Take one statement at a time. Find its word in the sentence and ask what it stands for.',
    'A noun names the thing itself. A pronoun points to someone or something without naming it.',
    'Compare ‘The twins told Sam that the idea was Ella’s.’ Which words changed, and which one stayed?',
  ],
  'pronouns-015': [
    'Why did Dad climb up?',
    'Put each choice in place of “it”: Dad climbed up to rescue … What makes sense?',
    'Go back to the start of the sentence. What was stuck?',
  ],
  'pronouns-016': [
    'Who or what did Isla feed?',
    '“The kittens” are plural, and they receive the food. You need an object pronoun.',
    'Read the second half as ‘so Isla fed the kittens’. Which word have you replaced?',
  ],
  'pronouns-017': [
    'Who did the baby see in the mirror?',
    'The baby does the smiling and is also the one smiled at. A special kind of pronoun shows this.',
    'Think of ‘I hurt myself’. Find the word that points back to “The baby” in the same way.',
  ],
  'pronouns-018': [
    'Two people share the prize.',
    'The gap comes straight after “to”. Which form can follow a preposition?',
    'Try ‘a letter to …’ with each choice. No noun follows, so a word that introduces a noun will not fit.',
  ],
  'pronouns-019': [
    'Who won the prize? Try to answer from the sentence alone.',
    'Read it once with ‘Sam’ in place of ‘he’, then with ‘Leo’. Do both versions make sense?',
    'If a reader could believe either version, what is the problem? Choose the reason about meaning.',
  ],
  'pronouns-020': [
    'Is the speaker part of “Finn and me”?',
    '“Finn and me” comes after “thanked”, so the pair receive the action.',
    'Try each choice after ‘The coach thanked’. It must include the speaker and need no noun after it.',
  ],
  'pronouns-021': [
    'The speaker is one of the two friends.',
    '“Isla and I” comes before “are”, so it is the subject.',
    'Imagine telling someone about yourself and a friend: ‘… are best friends.’ The word has two letters.',
  ],
  'pronouns-022': [
    'Split the pair. Test each person alone with ‘went to the cinema’.',
    'Say ‘Me went’, then ‘I went’. Say ‘Her went’, then ‘She went’. Which sound right?',
    'Both people do the going, so both words must be subject pronouns. Check both halves of every choice.',
  ],
  'pronouns-023': [
    'Look at the word straight after “this” in every sentence.',
    'If a noun follows, “this” is only introducing it, as in ‘this pencil’.',
    'Find the sentence where “this” stands for the whole thing and a verb comes next.',
  ],
  'pronouns-024': [
    'Cover “Ava and” for a moment. What is left?',
    'Say ‘The teacher gave the prize to …’ with each choice.',
    'The gap follows “to”, so this person receives the prize. Put “Ava and” back once it sounds right.',
  ],
  'past-2017-020a': [
    'How many people took the family out? Is the speaker one of them?',
    'The underlined words come before “took”, so you need a subject pronoun.',
    'Try each choice in ‘and … took the whole family to the cinema’.',
  ],
  'past-2017-020b': [
    'Who was taken to the cinema?',
    'The underlined name comes after “took”, so James receives the action.',
    'Try each choice in ‘Gran took … to the park.’ One form starts sentences and another needs a noun after it.',
  ],
  'past-2018-024a': [
    'Who was given the money?',
    'The underlined name comes after “gave”, so Jack receives something.',
    'Try ‘Gran sent … a card’ with each choice. Which one works with no noun of its own?',
  ],
  'past-2018-024b': [
    'Who used the money?',
    'Look at “his money”. What does it tell you about the pronoun for Jack?',
    'The pronoun starts the sentence and does the action. Check that it matches “his”.',
  ],
  'past-2018-024c': [
    'Is “the new game” one thing or several?',
    'Jack wants to play a thing, not a person.',
    'Try each choice after ‘Jack could not wait to play’. Match the number of games.',
  ],
  'past-2019-017': [
    'Who did the friends rush to meet?',
    'Swap “him” for a name. Does the sentence still work?',
    'Does the word name Josef, describe Josef, or stand in for Josef’s name? Match that job to a word class.',
  ],
  'past-2019-021': [
    'What is “Our school” being compared with?',
    'Swap “theirs” for ‘their school’. One word has replaced an owner and a noun.',
    'Does “theirs” join two ideas, start extra information or stand for something that belongs to people?',
  ],
  'past-2022-010': [
    'Where can the plants and animals survive?',
    'Read ‘can survive in …’ and put each choice after it.',
    'Go back to the opening of the sentence. Which places are described as very dry?',
  ],
  'past-2023-020a': [
    'Count the people in the underlined words. Is the speaker one of them?',
    'The underlined words come before “tried”, so you need a subject pronoun.',
    'Try each choice in ‘so … tried to go there after school’. It must point back to two people.',
  ],
  'past-2023-020b': [
    'Is the underlined part a person, a thing or several things?',
    'Look at the verb “was”. Does that match one thing or more than one?',
    'Try each choice in ‘but … was closed’.',
  ],
  'past-2024-008': [
    'Ask the same question about each underlined word: does it show who owns something?',
    'A relative pronoun follows a noun and adds more about it. A possessive pronoun replaces an owner and a thing.',
    'Try ‘Sam’s helmet’ or ‘Sam’s bike’ in place of each underlined word. Where does the sentence still work?',
  ],
  'past-2024-015': [
    'Who was pushing? The pronoun points back to whoever did that action.',
    'It is plural, so check each plural noun in the sentence.',
    'Try ‘The … had to push the … along.’ Who could use their own feet to do that?',
  ],
  'past-2025-028': [
    'List everyone in the sentence. There are two friends and some other players.',
    'Ask who “they” could be. Is there only one possible answer?',
    'Read it once for each group. What can the reader not be sure about? Look for a reason about meaning.',
  ],

  // ---- Standard English: the kind of error in this sentence ----
  'standard-english-001': [
    'Who is late? “We” is more than one person.',
    'Say ‘They … late for school’ about yesterday. “We” takes the same form.',
    'Check the verb after “We” in every choice. It needs the past form that goes with a group.',
  ],
  'standard-english-002': [
    '“started” tells you the time is past.',
    '“They” is a group. Which past form of ‘to be’ goes with a group?',
    'Say ‘You … playing football yesterday.’ “They” takes the same form as ‘you’.',
  ],
  'standard-english-003': [
    'The speaker is pointing at some “books”. How many are there?',
    'The gap needs a word that introduces a noun, like ‘the’. A word that replaces a noun cannot do that job.',
    'Think of ‘this book’. How does it change when there are several books further away?',
  ],
  'standard-english-004': [
    'The speaker is telling you about something finished.',
    'The verb ‘see’ is irregular. One past form works alone and another needs have in front of it.',
    'Say ‘Yesterday I … it’ and ‘I have … it’. Check that every choice uses the form that matches.',
  ],
  'standard-english-005': [
    'Who is the sentence about: one person or a group?',
    'Find the helper in front of “going”. It must match the subject.',
    'Say ‘They … going to the park yesterday.’ Does the sentence use the same helper?',
  ],
  'standard-english-006': [
    'Check the subject and its helper in each sentence separately.',
    'Say ‘He does’ and ‘They do’. The negative helper follows the same pattern.',
    'Expand every short form. Would a newsreader say it?',
  ],
  'standard-english-007': [
    'Check two things: the word before “shoes” and the verb after it.',
    'You need a word that introduces a noun, like ‘the’. ‘Them’ replaces a noun instead.',
    '“shoes” is plural. Swap in ‘they’ and listen for the verb that follows.',
  ],
  'standard-english-008': [
    '“Priya” is one person. Swap in ‘she’.',
    '“been” needs a form of ‘to have’ in front of it.',
    'Say ‘I have been to France’, then change ‘I’ to ‘she’. What happens to the helper?',
  ],
  'standard-english-009': [
    'Is there a helper in front of “done”?',
    '“done” needs a helper, as in ‘I have done it’. This sentence has none, so use the simple past.',
    'Finish ‘Today I do my homework. Last night I … my homework.’',
  ],
  'standard-english-010': [
    'Count the people in “Ava and Kai”.',
    'Swap the two names for ‘they’.',
    'Finish ‘They … laughing yesterday.’ The same helper works for two names.',
  ],
  'standard-english-011': [
    'Count the negative words in each sentence, including the one inside ‘didn’t’.',
    'Standard English uses one negative for one idea. A second negative turns the meaning round.',
    'Check the verb too. ‘Done’ needs a helper such as have.',
  ],
  'standard-english-012': [
    'Take Omar out of the sentence. What would you say about yourself?',
    'Say ‘Me went swimming’, then ‘I went swimming’.',
    'Both people do the swimming, so every pronoun must be a subject form. Check both halves.',
  ],
  'standard-english-013': [
    'Say ‘should’ve’ slowly. Which two words is it made from?',
    '“of” is a preposition, as in ‘a cup of tea’. This place needs a helper verb.',
    'The helper comes before “asked”, as in ‘they … asked’. It has four letters.',
  ],
  'standard-english-014': [
    'The speaker is pointing out some “ducks”.',
    'A word in front of a noun must introduce it, like ‘the’. Is there a word here that should replace a noun instead?',
    'Read the sentence again with ‘the’ before “ducks”. Which word did you take out?',
  ],
  'standard-english-015': [
    'Who gave the chess lesson, and who had the lesson?',
    'The verbs for giving a lesson and having a lesson are different. “My grandad” gave it.',
    'The past of ‘teach’ is irregular. Think how ‘catch’ changes.',
  ],
  'standard-english-016': [
    '“yesterday” tells you the visit is over.',
    '“come” is the form for now, or for after have. There is no helper here.',
    'Change the vowel to show the past. ‘Become’ changes in the same way.',
  ],
  'standard-english-017': [
    'Who was hurt, and who caused it? It was the same person.',
    'Words ending in -self follow a pattern: ‘themselves’ is them + selves.',
    'Split the -self word in this sentence. Would its first part fit after ‘I saw …’?',
  ],
  'standard-english-018': [
    'Can you count “people” one by one?',
    'One word goes with things you can count. Another goes with an amount, such as water.',
    'Try each choice before ‘bottles’, then before ‘water’. You need the one that fits ‘bottles’.',
  ],
  'standard-english-019': [
    'There are two pairs of sentences. Find what changes inside each pair.',
    'In one pair, ask whether you can count cars one by one or only measure an amount.',
    'In the other pair, ‘could’ needs a helper verb after it. Expand ‘could’ve’ to find it.',
  ],
  'standard-english-020': [
    'Can you count “apples” one by one?',
    '“less” goes with an amount, as in ‘less juice’.',
    'You need the word that means ‘a smaller number of’. It ends in -er.',
  ],
  'standard-english-021': [
    'Two people helped, and the same two people got the cake.',
    'Start with the form in ‘I saw …’ about two people. Then add the ending.',
    'One person takes -self. What happens to that ending for more than one person?',
  ],
  'standard-english-022': [
    'There are two verbs to check, one on each side of “because”.',
    'Start the sentence with ‘They’ instead of “We”. Which helper would come next?',
    'The verb before “a long walk” has no helper. Can that form work on its own?',
  ],
  'standard-english-023': [
    'Two things need to change: the short form and the second negative.',
    "“ain't” hides a helper and ‘not’. Which helper goes before “got”?",
    'Once the helper is negative, the pencil does not need a negative too. Check both parts of every choice.',
  ],
  'standard-english-024': [
    'Check two things: the verb and the word that says how.',
    'There is no helper before the gap. Say ‘Yesterday he … it’ to find the verb.',
    'To say how somebody did something you need an adverb. ‘Good’ describes a noun, as in ‘a good test’.',
  ],
  'standard-english-025': [
    '“The man” is a person.',
    'The gap starts extra information about “The man” and is also the subject of “fixed”.',
    'Try each choice in ‘the girl … won the race’. One link is for people, one is for things and one shows owners.',
  ],
  'standard-english-026': [
    'The verb is ‘bring’. When did the team do it?',
    'It does not follow the pattern ‘sing, sang, sung’. It is irregular in a different way.',
    '‘Buy’ and ‘think’ have past forms with the ending you need.',
  ],
  'standard-english-027': [
    'Who owns the “bike”?',
    'Nothing follows the gap, so the word must stand alone without a noun.',
    'Finish ‘Is this seat yours or …?’ The word you use there does not take an extra s.',
  ],
  'standard-english-028': [
    '‘Yesterday’ tells you the action is over.',
    'The verb ‘give’ is irregular, so an -ed ending will not work.',
    'One form needs a helper, as in ‘She has …’. Which form of ‘give’ shows the past without one?',
  ],
  'standard-english-029': [
    'Who owns the “pencil”, and who wants to use it?',
    'One verb means give something for a while. Its partner means take something for a while.',
    'The speaker wants to take the pencil for a while. Which word says the opposite?',
  ],
  'standard-english-030': [
    'What is the subject: “dogs” or “door”?',
    'The barking happened over a whole night, so look for a past form.',
    'Finish ‘They … barking last night.’ “dogs” takes the same form as ‘they’.',
  ],
  'standard-english-031': [
    'Check two things: the helper after “We” and the verb that follows it.',
    '“We” is a group. Say ‘They … on the wall yesterday’ to test the helper.',
    'For something in progress use the -ing form: ‘They were standing’, not ‘They were stood’.',
  ],
  'standard-english-032': [
    '“than” shows that two things are being compared.',
    'Short words add -er to compare. Longer words use more in front. Never use both together.',
    'Test each choice with ‘… than me’. The -est ending compares a whole group and does not go with “than”.',
  ],
  'standard-english-033': [
    'Find each describing word. What is it describing?',
    'An adjective describes a noun. You need a different form to say how somebody does something.',
    'Ask how the team “played”. Does the word that answers look like an adverb?',
  ],
  'standard-english-034': [
    'Look at the helper “have” in front of the underlined word.',
    '“wrote” works alone, as in ‘I wrote a letter’. After have you need a different form.',
    'Think of ‘bite, bit, bitten’. This verb makes its last form in the same way.',
  ],
  'standard-english-035': [
    'There are two pairs of sentences. Decide what changes inside each pair.',
    'After ‘should have’ use the same form as after ‘I have’, as in ‘eaten’, not ‘ate’.',
    'In the other pair, ‘didn’t’ already makes the idea negative. Does the sentence need a second negative?',
  ],
  'standard-english-036': [
    'Check the word in front of “boys” and the helper in front of “playing”.',
    'A word before a noun must introduce it, like ‘the’. A word that replaces a noun cannot do that.',
    '“boys” is plural. Say ‘They … playing yesterday’ and compare the helper.',
  ],
  'standard-english-037': [
    'Is there a helper such as have before “sung”?',
    'With no helper you need the simple past.',
    'Think of ‘ring, rang, rung’. Use the form of this verb that matches ‘rang’.',
  ],
  'past-2016-015': [
    'Check every verb in each sentence, including a second one after ‘and’.',
    'Some past forms need a helper: ‘I have eaten’, not ‘I eaten’.',
    'Say each verb on its own, then with have in front. If it only sounds right with have, it needs a helper.',
  ],
  'past-2017-006a': [
    'What is the verb about: the “place” or “Jack and Gwen”?',
    'Cover “I saw Jack and Gwen”. Read what is left.',
    'Finish ‘The last place … in the playground.’ Match the verb to one place.',
  ],
  'past-2017-006b': [
    'After “there”, the subject comes later than the verb.',
    'Find the noun after the gap. Is it one thing or several?',
    'Turn the sentence round: ‘Many exhibits … at the museum.’',
  ],
  'past-2017-006c': [
    'Is “The bikes” one thing or several?',
    'Swap “The bikes” for ‘they’.',
    'Finish ‘They … lined up yesterday.’ Use the same helper.',
  ],
  'past-2018-013': [
    'Check the verb in each sentence against its subject and its time words.',
    'A time word such as yesterday needs a past form. ‘Done’ needs a helper in front of it.',
    'Then match the helper to the subject: ‘he was’, but ‘they were’.',
  ],
  'past-2019-007a': [
    'What is the speaker asking for? “cartons” is a noun.',
    'Put ‘the’ in the gap. The missing word must do the same job.',
    'One choice introduces a noun and the other replaces a noun. Which job is needed before “cartons”?',
  ],
  'past-2019-007b': [
    'What does the missing word describe: the “song”, or how it was sung?',
    'To say how somebody does something you need an adverb.',
    'Compare ‘a kind teacher’ with ‘spoke kindly’. Which job does each choice do?',
  ],
  'past-2019-007c': [
    'Look before the gap. Is there a helper such as have?',
    'Finish ‘We have … it’ and ‘Last year we … it’. The two forms are different.',
    'Choose the form that works without have. Read the whole sentence back.',
  ],
  'past-2022-042': [
    'Each sentence may have its own problem. Check one at a time.',
    'Say ‘I … happy’ and ‘we … happy’ about yesterday to test each helper.',
    'Count the negative words, and check whether ‘done’ has a helper in front of it.',
  ],
  'past-2023-005a': [
    'What was crunching: one leaf or many?',
    'Swap “The autumn leaves” for ‘they’.',
    'Finish ‘They … crunching.’ Match the verb to the leaves, not to “our feet”.',
  ],
  'past-2023-005b': [
    'Is there a helper between “We” and the verb?',
    'With no helper you need the simple past of ‘do’.',
    'Finish ‘I have … it’ and ‘Yesterday I … it’. Which form belongs with yesterday?',
  ],
  'past-2023-005c': [
    "Expand “didn't”. Which small word is hidden inside?",
    'Count the negative words in each choice. Standard English uses one negative for one idea.',
    'Compare ‘I can’t see anyone’ with ‘I can’t see no one’. Which follows the rule?',
  ],
  'past-2024-017': [
    'Look at what comes between ‘You’ and ‘done’ in each sentence.',
    '‘Done’ needs a form of ‘to have’ in front of it. It can be shortened or negative.',
    'Expand each short form. Does it turn into words you could write in a letter?',
  ],
  'past-2025-007a': [
    'Is “We” one person or a group?',
    'Swap “We” for ‘they’.',
    'Finish ‘They … going on a trip last week.’ Use the same helper.',
  ],
  'past-2025-007b': [
    'Is there a helper such as have before the underlined pair?',
    'One of the two forms can only follow a helper.',
    'Finish ‘Yesterday I … a sound check.’ and ‘I have … a sound check.’ Which matches this sentence?',
  ],
  'past-2026-006': [
    'You are looking for the one sentence with a mistake.',
    'Check three things in turn: the verb and its subject, the past forms, and the words in front of nouns.',
    'A noun can be introduced by ‘the’ or ‘these’. Is there a word doing that job that should replace a noun instead?',
  ],

  // ---- Verb forms: time order, irregular verbs, keeping one tense, finding the verb ----
  'verb-forms-045': [
    'Is the parcel already here?',
    '“on Thursday” names one day. Is this about a single delivery or a regular one?',
    'Imagine saying the sentence on Wednesday. What do you know about the parcel?',
  ],
  'verb-forms-005': [
    'Imagine telling a new friend about Kai’s hobby.',
    'Look for a helper in front of the verb. The simple present does not use one here.',
    'Two choices have no helper. Check the verb ending in each: which one is about the past?',
  ],
  'verb-forms-088': [
    'Is this something Omar did once, or something that is part of his usual day?',
    'Look for a form of ‘to be’ or ‘to have’ in front of the verb. Those choices are not simple forms.',
    'Compare the endings of the two verbs that have no helper. Which one could follow ‘every day, he’?',
  ],
  'verb-forms-090': [
    '“Every Saturday” tells you that this happens again and again.',
    '“Priya” is one person. Swap in ‘she’.',
    'After an o, this verb needs more than one extra letter. Compare ‘I do’ and ‘she does’.',
  ],
  'verb-forms-094': [
    'This fact is true “every year”, so it needs a present form.',
    '“A swift” is one bird. Swap in ‘it’.',
    'The verb ends in a consonant and y. Compare ‘I cry’ and ‘he cries’.',
  ],
  'verb-forms-087': [
    'The simple present tells you about now. Think about the brother’s age today.',
    'You need a form of ‘to be’. This verb does not just add an ending. It changes completely.',
    'Say the present forms in order: ‘I …, you …, he …’. “My brother” takes the same form as ‘he’.',
  ],
  'verb-forms-089': [
    'Imagine introducing yourself and telling someone your age.',
    '‘To be’ is irregular. It has three different present forms.',
    'Say ‘you are’ and ‘she is’. “I” has a form that no other subject uses.',
  ],
  'verb-forms-091': [
    'Is “The twins” one person or more than one?',
    'Every choice comes from ‘to be’. Sort them into two present forms and two past forms.',
    'Swap “The twins” for ‘they’. Which present form follows it?',
  ],
  'verb-forms-095': [
    'Start with the positive sentence: ‘She likes spiders.’',
    'To make it negative, use a form of ‘to do’ with ‘not’. The helper now carries the -s.',
    'Check two things in every choice: the helper matches “She”, and the verb after it has no ending.',
  ],
  'verb-forms-096': [
    'What is the real subject: “Each” or “players”?',
    '“Each” means one at a time, so the verb must match one person.',
    'Finish ‘Every player … a number today.’ Keep to a present form.',
  ],
  'verb-forms-133': [
    'Underline the whole verb in each sentence, including any helper.',
    'Perfect and progressive forms are built from a helper and a main verb.',
    'A simple tense uses one verb on its own. Count the words in each verb.',
  ],
  'verb-forms-137': [
    '“Every morning” tells you that this is a habit.',
    'Use the simple present for a habit, as in ‘Every morning, I eat breakfast.’',
    'Does the model need a helper in front of ‘eat’? Follow the same pattern here.',
  ],
  'verb-forms-142': [
    'Is “She” one person or more than one?',
    '‘To have’ is irregular. One form goes with ‘he’, ‘she’ and ‘it’, and another with everyone else.',
    'Finish ‘He … a dog.’ Use the same form with “She”, and check that the sentence is not negative.',
  ],
  'verb-forms-143': [
    '“We all” is a group of people.',
    '‘To have’ is irregular. The form for one person is different from the form for a group.',
    'Finish ‘They … a dog.’ Use the same form with “We all”, and check that the sentence is not negative.',
  ],
  'verb-forms-160': [
    '“Yesterday” fixes the time in every choice.',
    'Look at the verb after ‘you’. Is it about before now, now or later?',
    'Some past forms change their vowel, as ‘grow’ becomes ‘grew’. Look for a verb that has changed like that.',
  ],
  'verb-forms-162': [
    'Find the time words in each sentence. When does each one happen?',
    'The present tense can describe something that happens again and again.',
    'Check the verb. For a present habit it has no helper and no past form.',
  ],
  'verb-forms-174': [
    'Say the sentence as if it is happening today. Which word has to change?',
    'Now say it about yesterday. The -ing word stays the same both times.',
    'The word you had to change is the one that carries the time.',
  ],
  'verb-forms-177': [
    'Ask of each sentence: is it over, going on now, or still to come?',
    'Look at the whole verb, including any helper.',
    'Put ‘Yesterday’ at the front of each sentence. Which one still sounds right?',
  ],
  'verb-forms-179': [
    "Has this already happened? Look at “didn't”.",
    "“didn't” already shows the past, so the verb after it goes back to its base form, as in ‘I didn’t go’.",
    'The second gap has no helper, so that verb has to show the past by itself.',
  ],
  'verb-forms-180': [
    'Change the sentence so that it is about tomorrow. Which word has to change?',
    'Tense belongs to the verb. What did Lucas and Sam do?',
    'Look at the ending of that action word. What does it tell you about the time?',
  ],
  'verb-forms-182': [
    'Expand “You’ll”. Which two words is it made from?',
    'Has the great time happened yet?',
    'Look at “have”. It has no ending. Match the helper and this form to a description.',
  ],
  'verb-forms-183': [
    'Follow the three things Jun did, in order.',
    'Say each one after ‘Yesterday, Jun …’. Which one sounds out of place?',
    'A run of past actions needs the same tense all the way through. Compare the verb endings.',
  ],
  'verb-forms-184': [
    'Place each sentence on a timeline: before now, now or after now.',
    'Check each verb for a helper or a past ending.',
    'Add ‘but not any more’ to each sentence. Which one does it suit?',
  ],
  'verb-forms-185': [
    'Be careful with time words: “every day” is in more than one choice.',
    'Has she stopped, does she still do it, or has she not started yet?',
    'Look for a verb with no helper and no past ending. That form shows a habit that is true now.',
  ],
  'verb-forms-186': [
    'Each sentence has two actions: waking up and brushing teeth.',
    'Decide whether each of the two verbs is past or present.',
    'Both actions happened on the same morning, so the two verbs should match. Check the pair in each choice.',
  ],
  'verb-forms-197': [
    'Find the verb in “I finished my homework”. Is there a helper in front of it?',
    'A progressive form needs a form of ‘to be’ and an -ing word. Can you see them?',
    'Is the homework done, being done or still to do? Match the time as well as the form.',
  ],
  'verb-forms-199': [
    'Something was going on when the balloon came into view. What was it?',
    'Say ‘I was eat’, ‘I was ate’ and ‘I was eating’. Which one works after “was”?',
    'Give this verb the same ending as the one that worked.',
  ],
  'verb-forms-203': [
    'Finish ‘Today I go to school. Yesterday I … to school.’',
    'This verb is irregular. Its past form looks nothing like ‘go’.',
    'Every choice is a past form, but of a different verb. Say which verb each one comes from.',
  ],
  'verb-forms-204': [
    '“He” is one person. What happens to a present verb for one person?',
    'Compare ‘They run’ with ‘He runs’.',
    'After ‘will’ the verb loses that ending, as in ‘He will run’. Check every choice for both rules.',
  ],
  'verb-forms-205': [
    'Does each sentence tell you about before now, these days or later?',
    'Look for a helper in front of the verb, or a past ending on it.',
    'Add ‘every Saturday, as usual’ to each one. Which describes what Jun does these days?',
  ],
  'verb-forms-206': [
    'Finish ‘Yesterday I … football.’',
    'A regular past ending has two letters, even when you hear only one sound.',
    'There is a vowel before the y in ‘play’, so the y stays. Check the ending of each choice letter by letter.',
  ],
  'verb-forms-216': [
    'Each sentence has two verbs. Find both before you decide.',
    'Throughout means every verb must be present. One past verb or one ‘will’ rules a sentence out.',
    'Ask of each part: is this true these days? Both parts must pass.',
  ],
  'verb-forms-217': [
    'Each sentence has two clauses. Find the subject and verb in both.',
    'Count how many times ‘will’ appears. You need one for each clause.',
    'Check that each ‘will’ is followed by an action in its base form.',
  ],
  'verb-forms-220': [
    'Change the sentence so that it is about yesterday. Which word changes?',
    'Not every verb is an action. Some link a person to a description.',
    'Start the sentence with ‘I’ instead. Which word has to change to match?',
  ],
  'verb-forms-221': [
    'Change the sentence so that it is about yesterday. Which word changes?',
    'This verb is not a movement. It is about owning something.',
    'Start the sentence with ‘They’ instead. Which word changes to match?',
  ],
  'verb-forms-222': [
    'You can mime an action verb. Try to mime the verb in each sentence.',
    'A being verb links the subject to who or what they are.',
    'Put an equals sign in place of the verb. Which sentence still makes sense, as in ‘Dad = a chef’?',
  ],
  'verb-forms-225': [
    'Find the two verbs in every sentence.',
    'A sentence can start in the present and then look ahead. Check the second verb as well as the first.',
    'Simple present in both parts means no helper in either part.',
  ],
  'past-2016-002s': [
    'Find the two time words, “now” and “once”.',
    'Match the first gap to “now” and the second gap to “once”.',
    'Read each pair in order. The first verb should be present and the second should be past.',
  ],
  'past-2017-005': [
    'Which happened first: collecting the medal or giving the interview?',
    '“gave” is already in the past. The earlier action has to go one step further back.',
    'Say ‘After they … eaten, they left.’ Use the same helper here, followed by a past participle.',
  ],
  'past-2017-030': [
    'Which came first: the coffee or leaving?',
    '“left” is past, and “after” tells you the coffee was over by then.',
    'You need a form for something completed before another past event, as in ‘They left after they had paid.’',
  ],
  'past-2017-038a': [
    'Finish ‘Today I play football. Yesterday I … football.’',
    'This verb is regular. The letter before its y is a vowel.',
    'Keep the whole of ‘play’, including the y, and add the usual past ending.',
  ],
  'past-2017-038b': [
    'Finish ‘I know the answer now. I … it yesterday, too.’',
    'This verb is irregular, so do not add -ed. ‘Grow’ and ‘throw’ change in the same way.',
    'Keep the silent first letter and the last letter. Only the vowel changes.',
  ],
  'past-2017-038c': [
    'Finish ‘I am ten now. Last year I … nine.’',
    'This verb is irregular. Its past forms look nothing like ‘be’.',
    'Use the form that goes with ‘I’ or the one that goes with ‘they’. Both start with w.',
  ],
  'past-2018-008': [
    'Find the time words in each sentence.',
    'Decide whether each time is before now or after now.',
    'Then check the verb. A time before now needs a past verb, and a time after now cannot have one.',
  ],
  'past-2019-024': [
    'Put two events in order: finding the spot and eating lunch.',
    'Both events are over, so no verb should slip into the present.',
    'Check every verb in each choice, including the second one after ‘and’.',
  ],
  'past-2019-029': [
    'Draw a timeline from two years ago to today.',
    '“has had” links the past to now. Is the bike still there at the end of your line?',
    'Read each choice as a fact. Which one must be true if the sentence is true?',
  ],
  'past-2023-019': [
    'Split each choice at its joining word. Check the verb in both halves.',
    'If the time changes in the middle, ask whether there is a good reason.',
    'You can have an opinion about something in the past and a different feeling that is still true now.',
  ],
  'past-2026-013': [
    'The sentence gives advice that is always true. Which tense does that need?',
    'Put each underlined verb after ‘every day, you’. Which one sounds finished?',
    'Two actions follow “that you”. They should both be in the same form.',
  ],

  // ---- Synonyms ----
  'past-2017-041a': [
    'What are you usually doing at school at “noon”?',
    'Picture a clock showing twelve. Is it light or dark outside?',
    'Two choices share twelve o’clock. In which one is the sun high in the sky?',
  ],
  'past-2017-041b': [
    'Picture the street lights coming on at “dusk”.',
    'Is the sky getting lighter or darker?',
    'Put the choices in order through one night. Which belongs as the day ends?',
  ],
  'past-2017-041c': [
    'Picture the birds starting to sing at “dawn”.',
    'Is the sky getting lighter or darker?',
    'Think of the very start of a morning. Which choice belongs there?',
  ],
  'past-2018-009': [
    'Think about what a factory does all day.',
    'Try each verb in ‘The factory can … a thousand bikes a week.’',
    'Does the thing exist before you “produce” it? Choose the verb that matches your answer.',
  ],
  'past-2025-002': [
    'Picture riding a bike along a “bumpy” path. What is the ground like?',
    'Put each choice into ‘a … path’. Which keeps the same picture?',
    'Think about the ground, not about how your legs feel afterwards. Watch out for an opposite.',
  ],
  'past-2026-008': [
    'Look at “worked hard on his model”. Could anyone looking at the model tell?',
    'Read the sentence with each choice in place of “apparent”.',
    'Does the word tell you how people felt, or how easy it was to see? Keep the same idea.',
  ],
  'past-2026-010a': [
    'Picture a “vast” ocean.',
    'Use each choice in ‘a … ocean’. Which are about size?',
    'Compare the size words. Which one fits something that takes days to cross?',
  ],
  'past-2026-010b': [
    'Think of an “unpleasant” smell.',
    'Which choices are about size, and which are about what something is like?',
    'Look inside “unpleasant”. What does ‘un-’ do? Do not choose its opposite by mistake.',
  ],
  'past-2026-010c': [
    'Think of an “agreeable” afternoon with friends.',
    'Which choices are about size, and which are about what something is like?',
    'Would you be glad or sorry to have a day like that? Choose the word with the same feeling.',
  ],
  'past-2026-010d': [
    'Picture a “tiny” insect.',
    'Which choices are about size, and which are about what something is like?',
    'Compare the size words. Which one fits an ant?',
  ],
  'synonyms-006': [
    'Picture what Leo is holding just before the splash.',
    'Think of a word for a piece of “rock” that you could skim across the water.',
    'It begins with s and has five letters. The e at the end makes the o say its name.',
  ],
  'synonyms-008': [
    'Why might everyone want another slice of the cake?',
    'Replace “delicious” with each choice. Does Grandma still get a compliment?',
    'Is the word about flavour, weight, temperature or a mistake in the oven? Match “delicious”.',
  ],
  'synonyms-009': [
    'Look for the reason Ella “fell asleep”.',
    'Put each choice into ‘so … that she needed her bed’.',
    'Think about what her body needed: food, quiet, a kind word or rest?',
  ],
  'synonyms-013': [
    'How long might it take to cross a “vast” desert?',
    'All four choices could describe a desert. Which one is about the same thing as “vast”?',
    'Think of ‘a vast ocean’. What is the same about that ocean and this desert?',
  ],
  'synonyms-014': [
    'The pool was cold. How did Omar feel about jumping in?',
    'Picture someone standing at the edge and stepping back. Try each choice for that picture.',
    'One choice means keen to do it. Is that the same as “reluctant” or the opposite?',
  ],
  'synonyms-016': [
    'When do you give a “reply”? Think about what comes before it.',
    'Find the word that finishes ‘question and …’.',
    'It begins with a and has six letters. One of them is silent.',
  ],
  'synonyms-017': [
    'Which sense was Noah using when he “spotted” the fox?',
    'The same word can mean covered in spots. Which meaning fits here?',
    'Read the sentence with each choice. Keep the one that only needs his eyes.',
  ],
  'synonyms-018': [
    'The pupil “solved the puzzle in seconds”. What does that tell you?',
    '“bright” can describe light or a person. Which meaning fits here?',
    'Set aside words that belong with lamps, paint or the weather.',
  ],
  'synonyms-023': [
    'There are dark clouds over a mountain. Would you feel safe setting off?',
    'Decide whether “ominous” is a good sign or a bad sign.',
    'Try each choice in ‘The clouds looked …’. Which one warns you about what might happen?',
  ],
  'synonyms-024': [
    'Grace wants the noise to stop. How does she feel about it?',
    '“bear” has more than one meaning. This one has nothing to do with lifting.',
    'Try each choice in ‘I cannot … this pain’. Which means put up with it?',
  ],
  'synonyms-025': [
    'Did “the whole family” enjoy the film?',
    '“hit” can be about punching or about being popular. Which fits a film?',
    'Think of ‘a hit song’. Is that good news or bad news for the singer? Match that meaning.',
  ],
  'synonyms-029': [
    'The “coin” was there, and then it was not. What did it do?',
    'Start with a verb that means come into view. Which prefix reverses it?',
    'It begins with d. After the prefix you will need a double letter.',
  ],

  // ---- Antonyms ----
  'antonyms-005': [
    'The “shop” was locked on Sunday. Picture it on Monday morning.',
    'One choice means the same as “closed”. Do not choose that one.',
    'Try each choice in ‘The shop was …, so we could go in.’',
  ],
  'antonyms-009': [
    'You can see the bottom of a “clear” pond.',
    'Now picture water that you cannot see through.',
    'Which choice is about how well you can see, not about temperature or depth?',
  ],
  'antonyms-013': [
    '“hard” can describe a floor or a test. Which meaning is used here?',
    'Do not choose the opposite that you would use for a floor or a pillow.',
    'Try each choice in ‘The test was …, so everyone finished early.’',
  ],
  'antonyms-014': [
    '“light” can be about brightness or about weight. Which does a suitcase need?',
    'Set aside the words about brightness.',
    'Ravi could “carry” this one alone. What would it be like if he needed help?',
  ],
  'antonyms-023': [
    'The “puppy hid behind the sofa”. How was it feeling?',
    'One choice means the same as “timid”. Do not choose that one.',
    'Picture a puppy that runs straight up to a stranger. Which word describes it?',
  ],
  'antonyms-024': [
    'Why was it not safe to “walk on” the ice?',
    'What would the ice have to be like to hold your weight?',
    '“thin” can describe a person or a slice of bread. Choose the opposite you would use for the bread.',
  ],
  'antonyms-025': [
    'Were the neighbours kind or unkind? “cold” is not about temperature here.',
    'Set aside the words about temperature.',
    'Picture neighbours who smile and ask you in. Which word describes that “welcome”?',
  ],
  'antonyms-028': [
    '“maximum” means the greatest amount. What is the opposite idea?',
    'Think of the sign on a fairground ride that shows the smallest height allowed.',
    'Keep the same ending, -imum. The first letter stays the same too.',
  ],
  'past-2017-024': [
    'What did people think of the collection at first, and what did it turn out to be?',
    'Antonyms have opposite meanings. The two halves of the sentence show a change of mind.',
    'Test each pair with ‘not … but …’. Which two words cannot both be true of the same treasure?',
  ],
  'past-2019-014': [
    'Would a “difficult” problem take a long time or a short time?',
    'Some choices mean the same as “difficult”, and one is even stronger. Set them aside.',
    'Try each choice in ‘The problem was … to solve, so we finished early.’',
  ],
  'past-2022-012a': [
    'Hold your hand “near” your face. Now do the opposite.',
    'Which choices are about distance, and which are about temperature?',
    'One of the distance words means the same as “near”. The antonym is not that one.',
  ],
  'past-2022-012b': [
    'Think of a “cold” drink and then its opposite.',
    'Keep the choices about temperature.',
    'Match the strength. “cold” is stronger than a little chilly, so its opposite should be strong too.',
  ],
  'past-2022-012c': [
    'Picture a “distant” hill on the horizon.',
    'Which choices are about distance, and which are about temperature?',
    'What would the hill be if you could almost touch it? Do not choose a word that means the same as “distant”.',
  ],
  'past-2022-012d': [
    'Think of a “warm” breeze and then its opposite.',
    'Keep the choices about temperature.',
    'Match the strength. “warm” is gentler than boiling, so its opposite should be gentle too.',
  ],
  'past-2024-010': [
    'Show “happy” on your face. Now show the opposite.',
    'Some choices mean nearly the same as “happy”. Set them aside.',
    'Which word is about strong sadness, not just having nothing to do?',
  ],

  // ---- Prefixes and suffixes that are not a simple join ----
  'past-2017-004': [
    'Split the word after “mis-”. Which part tells you the action?',
    'Compare ‘misspell’ and ‘misbehave’. What goes wrong in both?',
    'Imagine you misread a train time and missed the train. What did you do to the timetable?',
  ],
  'past-2018-003': [
    'Think of a goal shown a second time on television.',
    'Compare ‘rewrite’ and ‘refill’. What does “re-” add to both?',
    'Try each meaning in ‘The match was a draw, so they had to …’.',
  ],
  'past-2019-012': [
    'Picture something “multicoloured”. Does it have just a couple of colours?',
    'A multistorey car park has more than one or two floors.',
    'Test each meaning on all three words. Does a multipurpose tool do every job there is?',
  ],
  'past-2022-043a': [
    'The opposite of “obey” means refuse to follow a rule.',
    'One of these prefixes means badly or wrongly. The other reverses the meaning. Which job do you need?',
    '‘Agree’ takes the same prefix when its meaning is reversed.',
  ],
  'past-2022-043b': [
    'The opposite of “tolerant” describes someone who cannot accept other people’s ideas.',
    'Both prefixes can mean not, so the meaning will not decide it. Say each version aloud.',
    '‘Visible’ and ‘correct’ take the same prefix.',
  ],
  'past-2022-043c': [
    'The opposite of “patient” describes someone who hates waiting.',
    'Both prefixes can mean not. Look at the first letter of “patient”.',
    '‘Possible’ and ‘polite’ take the same prefix.',
  ],
  'past-2023-045a': [
    'The opposite of “honest” describes someone who tells lies.',
    'All three prefixes can mean not. Say each version aloud.',
    '‘Agree’ and ‘like’ take the same prefix when their meaning is reversed.',
  ],
  'past-2023-045b': [
    'The opposite of “separable” describes two friends who are always together.',
    'All three prefixes can mean not. Say each version aloud.',
    '‘Visible’ and ‘correct’ take the same prefix.',
  ],
  'past-2023-045c': [
    'The opposite of “noticeable” describes something nobody spots.',
    'All three prefixes can mean not. Say each version aloud.',
    '‘Happy’ and ‘kind’ take the same prefix.',
  ],
  'past-2024-027': [
    'The underlined letters are added to ‘happy’. What do they change?',
    'They turn an adjective into a noun. ‘-ment’ and ‘-ful’ are word parts of the same kind.',
    'A part added at the start, like ‘un-’, is a prefix. What do you call a part added at the end?',
  ],
  'past-2024-039': [
    'The opposite of “mature” describes someone who acts younger than their age.',
    'The prefix that means not changes to fit the next letter. Before m it is the same as in ‘impossible’.',
    'Keep every letter of “mature” after the prefix. The same letter appears twice at the join.',
  ],
  'past-2025-001': [
    'Picture the hands of a clock. Which way do they turn?',
    'Now picture something turning “anticlockwise”. What has changed?',
    'Put each meaning into ‘It turns in the … direction to the clock.’',
  ],
  'suffixes-004': [
    'Say “enjoy”, then say the new word. Does the end of “enjoy” sound different?',
    'Look at the letter before the y. After a vowel the y stays, as in ‘play’ and ‘playful’.',
    'Write all five letters of “enjoy”, then the four letters of the ending. Check that you have nine.',
  ],

  // ---- Contractions with no sentence to test ----
  'contractions-001': [
    'Say “do not” quickly. What do the two words turn into?',
    'Compare ‘does not’ and ‘doesn’t’. Which letter disappears?',
    'Close the space first. Then put the apostrophe where the letter was, not where the space was.',
  ],
  'contractions-002': [
    'Say “I am” quickly, as you would to give your name.',
    'The first word stays whole. Which letter of the second word do you stop hearing?',
    'Put the apostrophe in place of that letter. Keep the capital.',
  ],
  'contractions-003': [
    'Say “cannot” quickly. Which sound is left at the end?',
    'Keep the first three letters and the last one.',
    'Two letters disappear in the middle. One apostrophe takes the place of both.',
  ],
  'contractions-004': [
    'Say “it is” quickly in ‘it is raining’.',
    'Compare ‘she is’ and ‘she’s’. Which letter disappears?',
    'Put the apostrophe in place of the missing letter. Without it the word means belonging to it.',
  ],
  'contractions-007': [
    'Say “we will” quickly in ‘we will win’.',
    'Compare ‘they will’ and ‘they’ll’. How many letters disappear?',
    'Keep the first word whole and the double l at the end. The apostrophe goes between them.',
  ],
  'contractions-010': [
    "Say “didn't” slowly. The first word is a past form of ‘do’.",
    'The apostrophe shows a missing vowel. Put it back.',
    'Now write the two words with a space between them. The second word has three letters.',
  ],
  'contractions-011': [
    'Say ‘I will not go’ quickly. What do the two middle words turn into?',
    'This one is irregular. The vowel in the first word changes as well.',
    'The short form rhymes with ‘don’t’. Put the apostrophe where the o of “not” was.',
  ],
  'contractions-012': [
    'Say “should have” quickly in ‘I should have known’.',
    'Compare ‘could have’ and ‘could’ve’. Which two letters disappear?',
    'Keep the first word whole. The apostrophe takes the place of the start of the second word.',
  ],
  'contractions-013': [
    'Say ‘I won’t be late’ as a careful promise, without shortening anything.',
    'The second word is the one that makes it negative.',
    'This contraction changes its vowel. The first word is the helper you use for tomorrow.',
  ],
  'contractions-017': [
    'Read ‘I’ve finished’ aloud. The first word is what is left before the apostrophe.',
    'Say ‘they’ve finished’ slowly. Which helper do you hear?',
    'The apostrophe replaces the first two letters of the helper. Write both words in full.',
  ],
  'past-2022-014a': [
    'Say “was not” quickly in ‘it was not me’.',
    'Compare ‘is not’ and ‘isn’t’. Which letter disappears?',
    'Close the space, then put the apostrophe where that letter was.',
  ],
  'past-2022-014b': [
    'Say “he had” quickly in ‘he had already gone’.',
    'Compare ‘they had’ and ‘they’d’. Which letters disappear?',
    'Keep the first word whole and only the last letter of the second. The apostrophe goes between them.',
  ],

  // ---- Formality ----
  'formality-010': [
    'What do they need? They want information about what happened.',
    'Imagine a police report. Which choices sound more like friends chatting?',
    'Compare ‘get rid of’ and ‘remove’. The formal version is often one exact verb.',
  ],
  'formality-030': [
    'Imagine a notice on the club’s website. What has happened to the “match”?',
    'Check the meaning first. It will still be played, so a word for cancelling does not fit.',
    'Look for the exact word that means ‘arranged for a later date’.',
  ],
  'formality-036': [
    'What does “The headteacher” want to know about the “problem”?',
    'Imagine this sentence in an official letter to parents. Which choices sound like chat?',
    'Compare ‘talk about’ and ‘discuss’. The formal version is often one exact verb.',
  ],
  'past-2025-011a': [
    'Imagine this sentence in a printed history of the club.',
    'Both choices mean ‘started’. Which would you hear in a chat with friends?',
    'Compare ‘give back’ and ‘return’. The formal version is often one exact verb.',
  ],
  'past-2025-011b': [
    'Imagine this sentence in a letter to the school governors.',
    'How did new “people” come to join? One choice says it exactly.',
    'Which word has lots of everyday meanings? Formal writing usually avoids it.',
  ],
  'past-2025-011c': [
    'The club now takes part in a “local league”.',
    'One choice could describe a game at break time. The other is about trying to win.',
    'Which verb would you expect in a newspaper’s sports report?',
  ],

  // ---- Adverbials and word classes ----
  'adverbials-008': [
    'What question does “in the park” answer?',
    'Swap it for ‘at home’ or ‘by the river’. What kind of detail stays the same?',
    'Turn each choice into a question: ‘… did the children play?’ Which one fits the answer “in the park”?',
  ],
  'adverbials-012': [
    'Does the visit happen once, or again and again?',
    'Swap “every summer” for ‘twice a year’. What kind of detail stays the same?',
    'Turn each choice into a question: ‘… do we visit our cousins?’ Which one fits the answer “every summer”?',
  ],
  'adverbials-017': [
    'Does the underlined part come before or after “the doors opened”?',
    'Look for a verb with its own subject inside it. If there is none, it is not a clause.',
    'It adds a detail about the time and is followed by a comma. Which name describes both its place and its job?',
  ],
  'adverbials-024': [
    'The school was closed. What made that happen?',
    'Swap the underlined part for ‘Thanks to the storm’. What kind of detail stays the same?',
    'Turn each choice into a question: ‘… was the school closed?’ Which one fits the underlined answer?',
  ],
  'past-2024-043': [
    'In every sentence, find the word that “fast” tells you more about.',
    'An adjective describes a noun, such as a person or a time. An adverb tells you how an action is done.',
    'Try ‘quickly’ in place of “fast”. Which sentence still works?',
  ],

  // ---- Determiners ----
  'determiners-032': [
    'A determiner goes before a noun and tells you which one or whose.',
    'Try each word in ‘… house is old.’',
    'Now ask what each word adds. Is it a description of a house, or does it say which one or whose?',
  ],
  'determiners-035': [
    'Finish ‘the …’ in three ways: the dog, the idea, the park.',
    'What kind of word did you add each time: a name for something, an action or a description?',
    'A describing word can squeeze in, as in ‘the old park’. Which word does ‘the’ still belong to?',
  ],
  'determiners-041': [
    'Test each definition on a real sentence: ‘My sister found two coins.’',
    'The determiners there are ‘My’ and ‘two’. What comes after each of them?',
    'Does ‘two’ begin the clause? Does it sit before the main verb? Use your answers to rule definitions out.',
  ],
  'determiners-046': [
    'Look at ‘the red door’ and ‘some water’. What are ‘the’ and ‘some’ attached to?',
    'Cover the determiner. Which word did it belong with?',
    'In ‘the red door’ a describing word comes between. Decide which word ‘the’ is really pointing to.',
  ],
  'determiners-061': [
    'Think of ‘every’, ‘our’ and ‘six’. Put a word after each one.',
    'Try ‘every’ in front of ‘quickly’, ‘jump’ and ‘chair’. Which one works?',
    'Decide what kind of word ‘chair’ is.',
  ],

  // ---- Conjunctions ----
  'conjunctions-036': [
    'An adverbial clause tells you the time, the place or the reason for the main action.',
    'Try each word in ‘… we were eating, the phone rang.’ and ‘… it is late, we should go home.’',
    'Set aside words that point back to a noun, such as the link in ‘the girl … coat I found’.',
  ],
  'conjunctions-049': [
    'Picture a compound sentence: ‘I ran but I missed the bus.’ Both halves could stand alone.',
    'The joining word links two equal partners. ‘And’, ‘but’ and ‘or’ all do this job.',
    'The other type is subordinating. Name the type for equal partners. It begins with co.',
  ],

  // ---- Words that introduce a relative clause about a place or a time ----
  'relative-pronouns-004': [
    '“the park” is a place, not a person or an owner.',
    'The missing word joins the place to what happens there: ‘we play football there’.',
    'Try each choice and listen to the whole clause. Does it need an extra ‘in’ to make sense?',
  ],
  'relative-pronouns-008': [
    '“the day” is a time, not a person or an owner.',
    'The missing word joins the time to what happens then: ‘we visit Grandma then’.',
    'Try each choice in ‘I remember the year … we moved.’',
  ],
  'relative-pronouns-014': [
    'Find two pieces of extra information: one about “The village” and one about the “school”.',
    'Which word starts each piece? Does “tiny” start a clause, or does it only describe?',
    'Swap each word for the noun it follows. Then check the exact claim made in each statement.',
  ],
  'relative-pronouns-017': [
    '“the shop” is a place. What happened there?',
    'You are joining ‘This is the shop.’ and ‘Mum bought my trainers there.’',
    'Replace ‘there’ with one linking word that goes straight after “the shop”. It begins with w.',
  ],
  'relative-pronouns-021': [
    'Look at the word straight before “when” in each sentence.',
    'A relative clause gives more information about a noun. Is there a noun for a time just before it?',
    'Swap “when” for ‘on which’. Which sentence still works?',
  ],
  'relative-pronouns-024': [
    'Which noun has extra information straight after it?',
    '“After” starts a clause about the order of events. You need the clause that describes “the house”.',
    'What happened in “the house”? Find the word that joins the house to that information.',
  ],

  // ---- Speech punctuation ----
  'speech-002': [
    'Which words does “Mrs Patel” say aloud?',
    'The spoken words come first and the reporting clause follows. A comma separates them.',
    'Look at the model: ‘I am ready,’ said Ben. Is the comma before or after the closing speech mark?',
  ],
  'speech-004': [
    'Which words does Grace say aloud?',
    'The reporting clause comes first here. The reader needs a short pause before the speech begins.',
    'Look at the model: Ben said, ‘I am ready.’ Is the comma before or after the opening speech mark?',
  ],
  'speech-009': [
    'Which words does “Isla” say aloud, and which words tell you who spoke?',
    'Her sentence would normally end with a full stop. In speech that carries on, a comma takes its place.',
    'Look at the model: ‘Lunch is ready,’ said Ben. Put your comma in the same position.',
  ],
  'speech-011': [
    'Which words does Leo say aloud?',
    'Find where the storyteller stops and the speaker starts. A comma marks that change.',
    'Look at the model: Ben shouted, ‘Wait for me.’ Put your comma in the same position.',
  ],
  'speech-016': [
    'Find every capital letter. Ask why each one is there.',
    'The question mark ends the spoken words, but the sentence carries on to say who spoke.',
    'Names and the first spoken word keep their capitals. Does a reporting verb after the speech need one?',
  ],
  'speech-021': [
    'Read it aloud. Where does the sentence begin, and where does the speech begin?',
    'Is there a person’s name with a small letter?',
    'The first spoken word needs a capital too, even when it comes after a comma.',
  ],
  'speech-022': [
    'Omar’s speech is split in two by “said Omar”.',
    'The spoken sentence has not finished at either break, so both breaks need a comma.',
    'Look at the model: ‘If it rains,’ said Ben, ‘we will stay in.’ Compare both breaks with yours.',
  ],
  'speech-025': [
    '“laughed Ava” interrupts the words she says.',
    'There is already a comma after the reporting clause. Is there one at the end of the first spoken part?',
    'Look at the model: ‘Actually,’ said Ben, ‘I like it.’ Compare the first break with yours.',
  ],
  'speech-026': [
    'Find both pieces of Lily’s speech. Are they one sentence or two?',
    'Look at the punctuation after “Lily”. What must the next word do after a full stop?',
    'Speech that carries on after a comma keeps its small letter. Speech that starts a new sentence does not.',
  ],
  'speech-030': [
    '“said the coach” interrupts the words the coach says.',
    'There is already a comma after the reporting clause. Is there one at the end of the first spoken part?',
    'Look at the model: ‘When it rains,’ said Ben, ‘we stay in.’ Compare the first break with yours.',
  ],

  // ---- Bullet points and ellipsis ----
  'bullet-points-001': [
    'Read “You will need these things for the trip”. What does the reader expect next?',
    'Which mark can tell the reader that a list is about to start?',
    'Picture a recipe. What do you see after ‘You will need’, just before the ingredients?',
  ],
  'bullet-points-003': [
    'Read “walk in the corridors”. It is an instruction, so it can be a sentence by itself.',
    'How does a sentence begin? How does an instruction like this one end?',
    'Check both parts of every choice: the first letter and the final mark. Both must suit a full sentence.',
  ],
  'bullet-points-005': [
    'Read the two finished steps. How does each one begin and end?',
    'Each step is a full sentence that gives an instruction.',
    'Check the first letter and the final mark in every choice. Both must match the other steps.',
  ],
  'bullet-points-006': [
    'Read “two lions” and “a family of meerkats”. Are they full sentences?',
    'Look at their first letters. Then look at what comes after their last words.',
    'Give the missing animal the same pattern at the start and at the end.',
  ],
  'bullet-points-008': [
    'Read “Pack the following items”. What comes next?',
    'The word “following” makes a promise. How does the colon help to keep it?',
    'Test each reason against the torch, the map and the compass. Which one describes this page?',
  ],
  'bullet-points-012': [
    'Check one feature at a time: the first letters, then the end marks.',
    'Each aim finishes the sentence “Our school council has three aims”. Does it start a new sentence?',
    'The last bullet point ends the whole sentence. Which mark should it have?',
  ],
  'ellipsis-005': [
    'The newspaper printed only “part of what the mayor said”. What about the rest?',
    'Read “The new park … will open in May.” Did the mayor stop talking there, or carry on?',
    'Imagine the full speech: ‘The new park, which cost a lot of money, will open in May.’ What is different?',
  ],
  'ellipsis-009': [
    'Compare the long sentence with each short version. Which words have gone?',
    'The missing words are “which is next to the river”. Where did they sit in the long sentence?',
    'An ellipsis takes the place of the missing words. Look for it in that exact position.',
  ],
  'ellipsis-011': [
    'Finish the thought for the speaker. The sister can do what?',
    'Look back at the first half of the sentence. Some of its words are understood again at the end.',
    'Say ‘but my sister can …’ and add each choice. Which one completes the thought?',
  ],

  // ---- Hyphens in words ----
  'hyphens-004': [
    'Say “63” aloud. Which two number words do you hear?',
    'Number words from 21 to 99 are joined by a mark when they have two parts.',
    'Write the tens word, the joining mark, then the units word, as in ‘forty-two’.',
  ],
  'hyphens-029': [
    'Write “re” and “mark” next to each other.',
    'Without any punctuation you get a different word, one that means a comment.',
    'Something must keep the two parts separate. Compare ‘re-cover a chair’ with ‘recover from a cold’.',
  ],
};

/**
 * Hints for the reviewed bank questions, or undefined to leave a question to the general hints.
 * `text` is the question without its markup. Modal verbs, question tags, the future progressive and
 * typed answers set inside a sentence have their own hints elsewhere.
 */
export function gpsReview(q: ItemQuestion, text: string): Trio | undefined {
  const { input } = q;
  if (!q.sourceId?.startsWith('gi-')) return undefined;
  if (/\bmodal\b|question tag|future (progressive|continuous)/i.test(text)) return undefined;
  if (input.kind === 'text' && (input.before || input.after)) return undefined;
  const id = q.sourceId.slice(3);

  const join = JOINS[id];
  if (join && input.kind === 'choice') {
    const [meaning, prefix, root, parallel] = join;
    const joined = input.options.map((o) => (prefix ? prefix + ' + ' + o : root + ' + ' + o)).join(', ');
    return [meaning, 'Say each join aloud: ' + joined + '. Which one makes a real word?', parallel];
  }

  const owned = OWNED[id];
  if (owned) {
    const [
      thing,
      decoy,
      why = 'has a noun straight after the owner word, so that owner word is a determiner',
    ] = owned;
    return [
      'Find “' +
        thing +
        '”. Who could the owner be? Look for a word that shows an owner without using a name.',
      decoy
        ? '“' + decoy + '” ' + why + '. Keep looking for an owner word that stands alone.'
        : 'The word you need stands alone. It has no noun after it.',
      'Try ‘Sam’s ' +
        (owned[3] ?? thing) +
        '’ in place of one single word. Where does the sentence still make sense?',
    ];
  }

  const owners = OWNERS[id];
  if (owners)
    return [
      'The sentences are about ' + owners + '. Look in each one for a word that shows an owner.',
      'Check the word straight after the owner word. Is it the noun that belongs to somebody?',
      'Compare ‘This is my bag’ with ‘This bag is Sam’s’. In the second, the owner stands alone. Which sentences do the same with a pronoun?',
    ];

  const receiver = RECEIVER[id];
  if (receiver)
    return [
      receiver[0] + ' The sentence does not say the name.',
      receiver[1] + '. Look for a short word that stands in place of a noun.',
      'Compare ‘' + receiver[2] + '’ Which word in your sentence has been swapped for a noun?',
    ];

  const pair = PAIRS[id];
  if (pair)
    return [
      pair[0] + ' The sentence does not use any names.',
      'One pronoun does the action and comes before “' +
        pair[1] +
        '”. The other receives it and comes after.',
      'Compare ‘' + pair[2] + '’ Which two words in your sentence have been swapped for nouns?',
    ];

  return REVIEW[id];
}
