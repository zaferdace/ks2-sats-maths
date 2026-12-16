# KS2 SATs

SATs-style practice for Year 6, maths and English, as an offline web app made for an iPad.

**Maths**

- **Paper 1: Arithmetic.** 40 questions generated on the device from 31 question types (place
  value, the four operations, long multiplication and division, order of operations, squares and
  cubes, fractions, decimals, percentages). Long multiplication and division are worth 2 marks, as
  in the real test, so a paper has 44 marks; the mock test is the real format: 36 questions, 40
  marks, 30 minutes.
- **Papers 2 and 3: Reasoning.** 25 questions worth 35 marks from 65 templates, with tables,
  charts, conversion graphs, angle diagrams, coordinate grids, number lines, measuring jugs and
  thermometers, column calculations with missing digits, shapes made of cubes and shapes on
  square grids. The mix of topics follows the real 2024 to 2026 papers, and about a quarter of a
  paper is real questions from those papers (Crown copyright, Open Government Licence v3.0),
  shown with a source badge and not repeated once seen. Besides one-answer questions there are
  several-box calculations, tables to complete, true-or-false statements and "explain how you
  know" questions, which are self-marked against a model answer. Two-mark questions score 2 or
  0, because a typed answer cannot show working.
- **Worked solutions.** Every reasoning question a pupil gets wrong shows "How to work it out":
  the method in two to five short steps, ending at the answer.
- **Reasoning topics.** Twelve topics (place value, word problems, factors and multiples,
  fractions, decimals and percentages, ratio, units and time, area and volume, angles, shapes and
  position, statistics, algebra), each with a short explanation, worked examples and what to watch
  out for, based on the National Curriculum and Oak National Academy lessons, and a ten-question
  practice narrowed to that topic.
- Both run from easy to hard and can be done as a daily paper (five days), in one go, or as a
  timed mock test. Equivalent answers score as in the real mark schemes (3/4, 6/8 and 0.75 for 3/4),
  and forms the real test refuses do not: 6 9/8 for 7 1/8, £4.4 for £4.40, 50 for 50.0.

**English**

- **Grammar, punctuation & vocabulary (GPS Paper 1).** 50 one-mark questions: ready-made items
  and questions built from annotated sentences (word classes, clauses, tenses, the passive and
  more). Answers are tapped (words, gaps for punctuation, choices, true/false) or typed on an
  on-screen letter keyboard.
- **Spelling (GPS Paper 2).** The iPad reads each word, a sentence and the word again in a British
  voice; the pupil types the word into the printed sentence. Words come from the statutory
  Year 3/4 and Year 5/6 lists, the spelling rules and the homophones. Misspelt words come back in
  later tests.
- **Reading.** Stories, poems and non-fiction texts with questions across the reading domains
  (vocabulary, retrieval, inference, prediction, summary, structure, language). Each text carries
  16-17 marks, so three texts make a paper close to the real 50 marks, and written answers
  (including 2- and 3-mark explanations) are over half of them, as in the real test. The text stays
  on screen beside the questions; with the letter keyboard in landscape, the text and the question
  each scroll above it. Explanation questions are self-marked against a model answer, and what the
  pupil wrote is kept for a grown-up to read.
- **Grammar topics.** Thirty-four topics across the whole grammar, punctuation and vocabulary
  test: the tenses, modal verbs, active and passive, the subjunctive, word classes (nouns and
  adjectives, adverbs, pronouns, determiners, prepositions, conjunctions), sentences and clauses
  (sentence types, main and subordinate clauses, relative clauses, subject and object),
  punctuation (capital letters, commas, apostrophes, inverted commas, parenthesis, colons and
  semi-colons, hyphens, bullet points and ellipsis), vocabulary (prefixes, suffixes, word families,
  synonyms and antonyms) and formal and Standard English. Each has a short explanation anchored on
  the National Curriculum glossary and Oak National Academy lessons, worked examples (a question,
  its answer and why), what to watch out for, and a ten-question practice narrowed to that topic.
  The practices mix generated questions with real questions from past KS2 tests (Crown copyright,
  Open Government Licence v3.0) and Oak lesson quizzes (OGL v3.0); those carry a source badge.
- **Levels.** Every English paper can be Easy, Medium, Hard or Mixed (easy to hard, like the real
  test). New papers prefer questions not seen before. Mock tests (grammar 45 minutes, reading
  60 minutes) are Mixed, like the real papers.
- **Written answers** are marked after Finish against a model answer and marking points, ideally
  with a grown-up, who can also accept a typed reading answer with a spelling slip.

**Everywhere**

- **Report.** A SATs estimate (recent full papers scaled to the real tests, against the 2025
  expected standard), then three tabs: an overview (accuracy, streak, the question types to
  practise next and the score per session), topics and skills (accuracy by topic and a heat map of
  every question type) and progress over time (by week and by question number), for maths,
  English or both.
- **School tests.** A grown-up can type in the marks from a mock test at school (each paper, and the
  scaled scores); the report shows them beside the practice, against the expected standard.
- **Local by default.** Practice and backups use the existing IndexedDB and localStorage store.
  Family sync is optional and does not replace backups.

## SATs Tricks (v7)

In English, open My Tricks to revisit skills ranked by the current child's marked grammar work or start a five-question practice. Each grammar lesson opens with a replayable example. Give me a hint uses a separate example in practice. Full papers and timed mocks show tricks only during review. Smart Mixed Practice shows feedback after each checked answer. After a mistake, Try a similar question offers two unscored examples. Opening hints and doing these examples leave existing scores unchanged.

## Smart Learning (v6)

English → Smart Mixed Practice opens a 15-question daily grammar mission. Under Learn the difference, try a short comparison quiz or a five-question focused set. A mission has an independent resume slot. The first checked answer counts. Optional follow-ups and the comparison quiz do not change marks. Full papers show coaching only after submission.

Parent report → Topic mastery compares focused work with mixed sets and delayed checks. A missed skill is scheduled for days 1, 3, 7, 14 and 30. A new miss resets it. A delayed review shifts the remaining dates. Open work stays on the device until submission. Completed results use the existing linked child history. Review dates and mastery are computed locally from that history, including earlier results. No new account, storage migration or external AI service is needed.

## Family Hub (v5.1)

1. Open [Family Hub](https://zaferdace.github.io/ks2-sats-maths/#parent) on a phone and sign
   in with your Google account. The Family Hub button in the app also shows a phone QR code.
2. Choose **Add child**. In the existing iPad installation select or create a separate profile
   for that child, then open **Family Hub → Enter child code** and enter the private code within
   ten minutes. Only use codes you generated yourself. Repeat for siblings on the same iPad
   or different devices. An existing v4 pairing keeps its original link and storage.
3. For another device for the **same** v5 child, select that child on the owner's phone.
   Choose **Link another device → Create sign-in code**. On the other device, use the
   browser and profile that hold the old results. On a clean device skip creating a profile.
   Open **Family Hub → Enter child code**, check the names and confirm. This keeps the local
   ID and renames the local profile to the child's name. Only do this if all its work belongs
   to that child. Anyone who can open that profile can see the combined history.
4. Under **Manage parent access** confirm the other parent's exact Google email. That account
   can read all past and future reports in the family. No email is sent. The second parent
   signs in independently and selects **Shared by**. Only the owner manages sharing and can
   remove access. Do not leave a parent account signed in on a shared device.

Reports contain the profile name, targets, submitted papers, answers and timings. Multi-device
sync includes school tests entered manually. Draft answers and unfinished sessions stay local.
Online, My progress and parent reports combine results by paper ID. Edit a paper on the original
device. Offline practice and backup use local data only. Reopen online to catch up.
**Stop sharing** stops uploads here. The owner can use **Unlink device** for one additional
device or **Disconnect this profile** for all devices. Previously synced results are retained. The Firebase
project administrator can access stored data. Use a nickname and keep local backups.

The Firestore rules use an example email for the original v4 owner in tests. The private console
keeps the actual address. Do not replace the live v4 address with the example. Test on the local
Auth and Firestore emulators for `demo-sats-family` on ports 18999 and 18888 with these example rules.
Run `FAMILY_TEST_PORT=18888 node scripts/family-rules.cjs`, then `VITE_FAMILY_DEMO=true npm run dev -- --port 5191`
and `npx playwright test -c scripts/family.config.ts`. For the upgrade test, serve v4 with the same
demo flag on port 5192 and set `TEST_V4=1` for Playwright.

## Install on an iPad

1. Open <https://zaferdace.github.io/ks2-sats-maths/> in Safari.
2. Tap **Share**, then **Add to Home Screen**.
3. Open the app from its icon. After the first visit it also works offline.

Make a backup from Settings now and then: clearing Safari's website data removes the results.
Spelling tests need the sound on.

## Development

```bash
npm install
npm run dev      # http://localhost:5173/ks2-sats-maths/
npm test         # unit, property and content tests
npm run build    # type-check and build to dist/
npm run e2e      # browser smoke tests at iPad sizes (builds, then serves dist/ on port 4173)
```

`.npmrc` pins the public npm registry so installs work on machines with a different default.

The interface uses Tailwind CSS v4 (theme and utilities, no preflight: the older hand-written
styles sit in a lower cascade layer, so a utility class always wins), Radix UI primitives in the
shadcn/ui style (`src/components/ui`), lucide icons, Motion for the score ring and confetti, and the
Nunito font bundled with the app so it works offline.

## How the questions are made

| Path | What it holds |
|---|---|
| `src/math/rational.ts` | Exact fractions, so 0.1 + 0.2 is 0.3 and answers compare exactly |
| `src/gen/generators/` | One arithmetic generator per question type, each with three difficulty bands |
| `src/gen/reasoning/` | Reasoning templates, the 25-question blueprint and the paper builder |
| `src/gen/paper.ts` | Paper code → seeded random numbers → the same 40 questions every time |
| `src/gen/evaluate.ts` | An independent evaluator the tests use to check every generated answer |
| `src/english/content/` | The English bank: annotated sentences, GPS items, spelling words, reading texts |
| `src/english/validate.ts` | Checks every bank entry (run by `content.test.ts`) |
| `src/english/gps/` | Sentence templates and the 50-question GPS paper builder |
| `src/english/spelling.ts`, `reading.ts` | Spelling tests and reading sessions |
| `src/stats/stats.ts` | Statistics and heat-map data |

The maths property tests generate 1,000 questions per type and difficulty and check each answer
by re-evaluating the calculation with the answer put back in the box. The English tests check
that every bank entry and every generated question scores full marks with its stored answer and
nothing when left blank.

## Deployment

Every push to `main` lints, runs the tests, builds the app, runs the browser smoke tests
(`e2e/`) on that build and only then publishes it to GitHub Pages
(`.github/workflows/deploy.yml`). The design notes are in `docs/superpowers/specs/`.

## SATs Studio releases

The original live app is tagged `v1`. The SATs Studio release is developed on `feat/sats-studio-v2`. Both releases use the same Pages address, PWA scope and local data schema.

To publish a saved version, open **Actions → Deploy to GitHub Pages → Run workflow**, select the branch **feat/sats-studio-v2**, then choose **v1** or **v2** under **Version to publish**. The workflow checks out that tag, runs the release tests and deploys it to the existing address. Choose **current** to deploy the head of the selected branch. A push to **main** also deploys that branch. Reopen the online app to pick up the service worker update.
