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
    skills: ['g-active-passive', 'g-voice'],
    prompt: 'Who receives the action? Move them to the front. Check when it happened.',
    examples: [
      ['Active · past', 'The keeper **fed** the seals.', 'The keeper did the feeding. Fed puts the action in the past.'],
      ['Passive · past', 'The seals **were fed** by the keeper.', 'The seals received the food. Were keeps the past tense.'],
      ['Passive · present', 'The seals **are fed** by the keeper.', 'Are puts the feeding in the present. This changes the time.'],
      ['Passive · present perfect', 'The seals **have been fed** by the keeper.', 'The active form is “The keeper has fed the seals.” The new subject is plural.'],
    ],
  },
  {
    title: 'A fact, a wish or a request?',
    skills: ['g-subjunctive'],
    prompt: 'Look at the verb. Is this real, imagined or something someone wants to happen?',
    examples: [
      ['Fact', 'Lina **is** the captain.', 'Is tells us what is true now.'],
      ['Imagined situation', 'If Lina **were** the captain, she would choose you.', 'In formal English, were can signal an imaginary situation, even with one person. This is the subjunctive.'],
      ['Formal request', 'I suggest that Lina **be** the captain.', 'After a suggestion, the subjunctive uses the base form be. Try the same pattern with “I ask that he stay”.'],
    ],
  },
  {
    title: 'Read the whole verb',
    skills: ['g-tense', 'g-verb-forms', 'verbs'],
    prompt: 'Find every word in the verb phrase. Which word tells you the time?',
    examples: [
      ['Simple past', 'Noah **jumped** into the pool.', 'Jumped tells us the action happened in the past.'],
      ['Past progressive', 'Noah **was jumping** into the pool.', 'Was puts the action in the past. The -ing form shows it in progress.'],
      ['Present progressive', 'Noah **is jumping** into the pool.', 'Is and the -ing form show an action in progress now.'],
      ['Present perfect', 'Noah **has jumped** into the pool.', 'Has and the past participle link an earlier action to now.'],
    ],
  },
  {
    title: 'What does the modal tell us?',
    skills: ['g-modals'],
    prompt: 'Keep the main verb the same. Listen to how the meaning changes.',
    examples: [
      ['Possibility', 'We **might** swim today.', 'The decision is still open.'],
      ['Permission', 'You **may** swim here.', 'Someone is allowing the swim.'],
      ['Obligation', 'You **must** wear a cap.', 'Wearing a cap is required.'],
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
    skills: ['g-main-clause', 'g-clauses', 'g-relative-pronouns'],
    prompt: 'Which part could stand alone? Which part adds detail?',
    examples: [
      ['Main clause', 'When it rained, **we ran home**.', 'We ran home makes sense by itself.'],
      ['Time clause', '**When it rained**, we ran home.', 'This subordinate clause tells us when and leaves us waiting for the main event.'],
      ['Relative clause', 'The dog **that followed us** got wet.', 'This subordinate clause describes the dog. Try taking it out.'],
    ],
  },
  {
    title: 'What is the sentence doing?',
    skills: ['g-sentence-type', 'g-end-punctuation', 'g-capitals'],
    prompt: 'Look at the opening words and the final punctuation.',
    examples: [
      ['Statement', '**The kite is high.**', 'This tells us a fact.'],
      ['Question', '**Is the kite high?**', 'Is comes before the subject to ask a question.'],
      ['Command', '**Hold the string!**', 'Hold tells you what to do. A command can end with an exclamation mark.'],
      ['Exclamation', '**How high the kite is!**', 'How introduces a strong feeling. The kite comes before is.'],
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
    skills: ['g-synonyms', 'g-antonyms', 'g-word-families'],
    prompt: 'Start with “The lake was calm.” Try swapping the word calm.',
    examples: [
      ['Synonym', 'The lake was **tranquil**.', 'Tranquil means peaceful. The meaning stays much the same.'],
      ['Antonym', 'The lake was **rough**.', 'Rough suggests waves. The meaning changes to the opposite.'],
      ['Related word', 'A **calmness** settled over the lake.', 'The suffix -ness turns the adjective calm into a noun.'],
    ],
  },
  {
    title: 'Same sound, different spelling',
    skills: ['g-homophones'],
    prompt: 'The three words sound alike. Use the rest of the sentence to decide.',
    examples: [
      ['A place', 'The boats are over **there**.', 'There tells us where to look.'],
      ['Belonging', '**Their** boat is blue.', 'Their tells us whose boat it is.'],
      ['Short form', '**They’re** sailing today.', 'Expand it to they are to check.'],
    ],
  },
  {
    title: 'Build a word',
    skills: ['g-prefixes', 'g-suffixes'],
    prompt: 'Start with the word help. Where do the extra letters go?',
    examples: [
      ['Prefix', 'His reply was **un**helpful.', 'Un- goes at the front and reverses the meaning of helpful.'],
      ['Root', 'His reply was un**help**ful.', 'Help carries the central meaning.'],
      ['Suffix', 'His reply was help**ful**.', 'The ending -ful makes an adjective here.'],
    ],
  },
  {
    title: 'Punctuation with a purpose',
    skills: ['g-commas', 'g-colons-semicolons', 'g-bullet-points', 'g-parenthesis'],
    prompt: 'Read both sides of the mark.',
    examples: [
      ['Comma', 'After the race**,** I rested.', 'A comma separates the opening time phrase from the main clause.'],
      ['Colon', 'I packed two things**:** shoes and socks.', 'The words before the list make a complete sentence.'],
      ['Semicolon', 'I was tired**;** I rested.', 'Both sides are complete sentences with closely linked ideas.'],
      ['Parenthesis', 'My shoes **(the red ones)** were wet.', 'Brackets mark extra information. The sentence still works without it.'],
      ['Bullet points', 'I packed two things:\n**• shoes\n• socks**', 'Use the same capitalisation and punctuation for each item in a list like this.'],
    ],
  },
  {
    title: 'Listen for the punctuation',
    skills: ['g-speech', 'g-ellipsis', 'g-hyphens'],
    prompt: 'Which mark shows spoken words, a trailing thought or a link between words?',
    examples: [
      ['Inverted commas', 'Ella said, **“Look up!”**', 'The marks wrap around the exact words Ella said.'],
      ['Ellipsis', '“I wonder**…**” said Ella.', 'Three dots let the thought trail off.'],
      ['Hyphen', 'Ella saw a **long-eared** owl.', 'Long and eared work together to describe the owl.'],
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
