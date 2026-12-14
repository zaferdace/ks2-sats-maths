export interface Contrast {
  title: string;
  skills: string[];
  prompt: string;
  examples: [string, string, string][];
}

// Each row pairs a highlighted example with a question about the same contrast.
export const lessons: Contrast[] = [
  {
    title: 'Determiner, adjective or pronoun?',
    skills: ['g-determiners', 'g-pronouns', 'adjectives', 'nouns', 'g-noun-phrase'],
    prompt: 'She packed her blue kite.',
    examples: [
      ['Determiner', 'She packed **her** blue kite.', 'Her goes with the noun kite and tells us whose kite it is.'],
      ['Adjective', 'She packed her **blue** kite.', 'Blue describes the kite. It tells us what it looks like.'],
      ['Pronoun', '**She** packed her blue kite.', 'She takes the place of a name, such as Eva.'],
      ['Noun', 'She packed her blue **kite**.', 'Kite names the thing she packed.'],
    ],
  },
  {
    title: 'What comes after “before”?',
    skills: ['g-prepositions', 'g-conjunctions', 'g-adverbials', 'g-fronted'],
    prompt: 'Look just past the highlighted word.',
    examples: [
      ['Preposition', 'We ran **before** lunch.', 'Lunch is a noun. Before links the run to a time.'],
      ['Conjunction', 'We ran **before** lunch began.', 'Lunch began has a subject and a verb. Before joins the two clauses.'],
      ['Adverb', 'We have run here **before**.', 'Before stands on its own and tells us when.'],
    ],
  },
  {
    title: 'Change the voice, keep the time',
    skills: ['g-voice', 'g-active-passive', 'g-tense', 'g-verb-forms', 'g-modals', 'g-subjunctive', 'verbs'],
    prompt: 'Who receives the action? Move them to the front. Check when it happened.',
    examples: [
      ['Active · past', 'The keeper **fed** the seals.', 'The keeper did the feeding. Fed puts the action in the past.'],
      ['Passive · past', 'The seals **were fed** by the keeper.', 'The seals received the food. Were keeps the past tense.'],
      ['Passive · present', 'The seals **are fed** by the keeper.', 'Are puts the feeding in the present. This changes the time.'],
      ['Passive · present perfect', 'The seals **have been fed** by the keeper.', 'The active form is “The keeper has fed the seals.” The new subject is plural.'],
    ],
  },
  {
    title: 'Who did what?',
    skills: ['g-subject', 'g-object'],
    prompt: 'The little fox grabbed my red scarf.',
    examples: [
      ['Subject', '**The little fox** grabbed my red scarf.', 'Who grabbed something? Include the words that go with fox.'],
      ['Verb', 'The little fox **grabbed** my red scarf.', 'Grabbed tells us what the fox did.'],
      ['Object', 'The little fox grabbed **my red scarf**.', 'What did the fox grab? Choose the whole noun phrase, including my and red.'],
    ],
  },
  {
    title: 'Find the main clause',
    skills: ['g-main-clause', 'g-clauses', 'g-relative-pronouns', 'g-sentence-type'],
    prompt: 'Which part could stand alone? Which part adds detail?',
    examples: [
      ['Main clause', 'When it rained, **we ran home**.', 'We ran home makes sense by itself.'],
      ['Time clause', '**When it rained**, we ran home.', 'This subordinate clause tells us when and leaves us waiting for the main event.'],
      ['Relative clause', 'The dog **that followed us** got wet.', 'This subordinate clause describes the dog. Try taking it out.'],
    ],
  },
  {
    title: 'One mark, different jobs',
    skills: ['g-apostrophes', 'g-contractions'],
    prompt: 'Is something missing or does something belong to someone?',
    examples: [
      ['Contraction', '**It’s** raining.', 'It’s expands to it is here. The apostrophe replaces the missing i.'],
      ['Possession', 'The **dog’s** coat is wet.', 'The coat belongs to one dog.'],
      ['Plural', 'Two **dogs** got wet.', 'An ordinary plural just needs s here.'],
    ],
  },
  {
    title: 'Same meaning or opposite?',
    skills: ['g-synonyms', 'g-antonyms', 'g-word-families', 'g-prefixes', 'g-suffixes', 'g-homophones'],
    prompt: 'Start with “The lake was calm.” Try swapping the word calm.',
    examples: [
      ['Synonym', 'The lake was **tranquil**.', 'Tranquil means peaceful. The meaning stays much the same.'],
      ['Antonym', 'The lake was **rough**.', 'Rough suggests waves. The meaning changes to the opposite.'],
      ['Related word', 'A **calmness** settled over the lake.', 'The suffix -ness turns the adjective calm into a noun.'],
    ],
  },
  {
    title: 'Punctuation with a purpose',
    skills: ['g-commas', 'g-colons-semicolons', 'g-bullet-points', 'g-parenthesis','g-end-punctuation','g-ellipsis','g-hyphens','g-capitals','g-speech'],
    prompt: 'Read both sides of the mark.',
    examples: [
      ['Comma', 'After the race**,** I rested.', 'A comma separates the opening time phrase from the main clause.'],
      ['Colon', 'I packed two things**:** shoes and socks.', 'The words before the list make a complete sentence.'],
      ['Semicolon', 'I was tired**;** I rested.', 'Both sides are complete sentences with closely linked ideas.'],
    ],
  },
  {
    title: 'Speaking and writing',
    skills: ['g-formality', 'g-standard-english'],
    prompt: 'Who will read your message?',
    examples: [
      ['Informal', '**Can’t** you come?', 'A contraction sounds natural in a message to a friend.'],
      ['Formal', '**Are you unable to** attend?', 'Full forms and a precise verb suit a formal enquiry.'],
    ],
  },
];

export const lessonFor = (id: string) => lessons.find(l => l.skills.includes(id)) ?? lessons[0];
