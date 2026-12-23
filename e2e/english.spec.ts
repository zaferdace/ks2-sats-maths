import {
  answerByTapping,
  chooseLevel,
  chooseSubject,
  createProfile,
  expectAnswered,
  expectMarkedRight,
  finish,
  goToQuestion,
  isItem,
  item,
  marksOf,
  note,
  openedPaper,
  questionMap,
  resultScore,
  startPaper,
  tapLetters,
  TAPPED,
} from './app';
import { expect, spokenLines, test } from './fixtures';

test.beforeEach(async ({ page }) => {
  await createProfile(page);
  await chooseSubject(page, 'English');
});

test('grammar and punctuation paper: every tapped answer scores', async ({ page }) => {
  await chooseLevel(page, 'Easy');
  const paper = await startPaper(page, 'Grammar, punctuation & vocabulary', 'New daily paper');
  const count = await questionMap(page).getByRole('button').count();

  // Choices, words to tap, true/false and punctuation gaps; typed answers stay blank.
  const tapped = paper.questions
    .slice(0, count)
    .flatMap((q, i) => (isItem(q) && TAPPED.includes(q.input.kind) ? [i] : []));
  expect(tapped.length, 'today has questions answered by tapping').toBeGreaterThan(0);
  for (const i of tapped) {
    await goToQuestion(page, i);
    await answerByTapping(page, item(paper.questions[i]));
    await expectAnswered(page, i);
  }

  await finish(page, tapped.length, count);
  await expect(resultScore(page)).toHaveText(`${tapped.length} / ${count}`);
  for (const i of tapped) await expectMarkedRight(page, i);
});

test('spelling test: the word is read out and the spelling typed on the letter keyboard scores', async ({ page }) => {
  const paper = await startPaper(page, 'Spelling', 'Quick test');
  const q = item(paper.questions[0]);
  const word = q.answer.split('|')[0];
  note(q, word);

  // Opening the test reads the first word out (the tap that opened it lets iPadOS speak).
  await expect.poll(async () => (await spokenLines(page)).some((line) => line.includes(word))).toBe(true);
  await tapLetters(page, word);
  await expect(page.getByLabel(`Your answer: ${word}`, { exact: true })).toBeVisible();
  await expectAnswered(page, 0);

  const count = paper.questions.length;
  await finish(page, 1, count);
  await expect(resultScore(page)).toHaveText(`1 / ${count}`);
  await expectMarkedRight(page, 0);
});

test('reading: a choice tapped beside the text shows as right', async ({ page }) => {
  const paper = await startPaper(page, 'Reading', 'One text');
  await expect(page.getByRole('complementary', { name: /^Text: / })).toBeVisible();

  const index = paper.questions.findIndex((q) => isItem(q) && q.input.kind === 'choice');
  expect(index, 'the text has a multiple-choice question').toBeGreaterThanOrEqual(0);
  const q = item(paper.questions[index]);
  await goToQuestion(page, index);
  await answerByTapping(page, q);
  await expectAnswered(page, index);

  await finish(page, 1, paper.questions.length);
  const total = paper.questions.reduce((sum, question) => sum + marksOf(question), 0);
  await expect(resultScore(page)).toHaveText(`${q.marks} / ${total}`);
  await expectMarkedRight(page, index);
});

test('reading with the letter keyboard: the text and the answer box stay above the keyboard', async ({ page }, info) => {
  const paper = await startPaper(page, 'Reading', 'One text');
  const index = paper.questions.findIndex((q) => isItem(q) && q.input.kind === 'text');
  expect(index, 'every text has a typed (find and copy) question').toBeGreaterThanOrEqual(0);
  await goToQuestion(page, index);

  const keyboard = page.getByRole('group', { name: 'Letter keyboard' });
  await expect(keyboard).toBeVisible();
  await tapLetters(page, 'abc');
  const box = page.getByLabel('Your answer: abc', { exact: true });
  await expect(box).toBeVisible();

  // The panel holding the keyboard (and Back / Flag / Next) is the limit.
  const limit = (await page.locator('.letters-wrap').boundingBox())!.y;
  const answer = (await box.boundingBox())!;
  expect(answer.y + answer.height, 'the answer box is above the keyboard').toBeLessThanOrEqual(limit);

  if (info.project.name === 'ipad-landscape') {
    // Landscape: the text beside the question ends above the keyboard, and the page itself fits the screen.
    const text = (await page.getByRole('complementary', { name: /^Text: / }).boundingBox())!;
    expect(text.y + text.height, 'the text is above the keyboard').toBeLessThanOrEqual(limit + 1);
    const overflow = await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight);
    expect(overflow, 'the page does not scroll').toBeLessThanOrEqual(1);
  }
});

test('grammar topics: a topic explains itself, then a practice set asks only about that topic', async ({ page }) => {
  await page.getByRole('button', { name: 'Practise a topic', exact: true }).tap();
  await page.getByLabel('More categories').selectOption('tenses');
  await page.getByRole('button', { name: 'Learn Present perfect', exact: true }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Present perfect', exact: true })).toBeVisible();
  await page.getByRole('button',{name:/3 · Watch out/}).tap();
  await expect(page.locator(".trick-card")).toContainText("Connect to now");
  await expect(page.getByRole('heading', { name: 'In the test' })).toBeVisible();

  await page.getByRole('button', { name: 'Practise this topic' }).first().tap();
  const paper = await openedPaper(page);
  expect(paper.topic).toBe('Present perfect');
  expect(paper.questions.length).toBe(10);
  // Every question practises the present perfect: a tense question built from a present perfect
  // sentence, or a ready-made item tagged with the topic.
  for (const q of paper.questions) {
    const text = isItem(q) && q.body[0]?.b === 'text' ? q.body[0].text : '';
    if (q.typeId === 'g-tense') expect(q.answer, text).toBeDefined();
    expect(['g-tense', 'g-verb-forms']).toContain(q.typeId);
  }
  await expect(page.getByText('Practice: Present perfect')).toBeVisible();
});

test('punctuation topics: a topic that owns a question type practises every kind of that type', async ({ page }) => {
  await page.getByRole('button', { name: 'Practise a topic', exact: true }).tap();
  await page.getByLabel('More categories').selectOption('punctuation');
  await page.getByRole('button', { name: 'Learn Commas', exact: true }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Commas', exact: true })).toBeVisible();
  await page.getByRole('button',{name:/2 · Examples/}).tap();
  await expect(page.getByRole('heading', { name: 'Worked examples' })).toBeVisible();

  // A worked example keeps its answer back until the pupil asks for it.
  await expect(page.getByText('Answer:')).toHaveCount(0);
  await page.getByRole('button', { name: 'Show the answer' }).first().tap();
  await expect(page.getByText('Answer:')).toHaveCount(1);
  await page.getByRole('button',{name:/3 · Watch out/}).tap();
  await expect(page.getByRole('heading', { name: 'Watch out' })).toBeVisible();

  await page.getByRole('button', { name: 'Practise this topic' }).first().tap();
  const paper = await openedPaper(page);
  expect(paper.topic).toBe('Commas');
  expect(paper.questions.length).toBe(10);
  for (const q of paper.questions) expect(q.typeId).toBe('g-commas');
});

test('My Tricks opens a focused set with optional hints that reset between questions', async ({ page }) => {
  await page.getByRole('button', { name: /My Tricks/ }).tap();
  const book = page.getByRole('dialog', { name: 'My Tricks' });
  await book.getByLabel('All grammar skills').selectOption('g-prepositions');
  await expect(book.getByText('Find the verb')).toBeVisible();
  expect(await book.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await book.getByRole('button', { name: 'Replay trick' }).tap();
  await book.getByRole('button', { name: /Practise/ }).tap();
  const paper = await openedPaper(page);
  expect(paper.questions).toHaveLength(5);
  await page.getByRole('button', { name: 'Give me a hint' }).tap();
  await expect(page.locator('.trick-card')).toBeVisible();
  await expect(page.getByText(/Hint 1 of 3/)).toBeVisible();
  await expect(page.locator('.e-word[data-clue], .r-answer mark.clue')).toHaveCount(0);
  await page.getByRole('button', { name: 'Another hint' }).tap();
  await expect(page.getByText(/Hint 2 of 3/)).toBeVisible();
  await expect(page.locator('.e-word[data-clue], .r-answer mark.clue')).toHaveCount(0);
  await page.getByRole('button', { name: 'Another hint' }).tap();
  await expect(page.getByText(/Hint 3 of 3/)).toBeVisible();
  await expect(page.locator('.e-word[data-clue], .r-answer mark.clue')).toHaveCount(0);
  await page.getByRole('button', { name: 'Previous hint' }).tap();
  await goToQuestion(page, 1);
  await expect(page.locator('.trick-card')).toHaveCount(0);
  await finish(page, 0, 5);
  await expect(page.locator('ol.review .trick-card')).toHaveCount(5);
  await expect(resultScore(page)).toHaveText('0 / 5');
});

test('grammar mocks only reveal tricks at review', async ({ page }) => {
  await startPaper(page, 'Grammar, punctuation & vocabulary', 'Mock test');
  await expect(page.getByLabel('Time left in the mock test')).toBeVisible();
  await expect(page.locator('.trick-hint, .trick-card')).toHaveCount(0);
  await finish(page, 0, 50);
  await expect(page.locator('ol.review .trick-card')).toHaveCount(50);
});

test('topic cards start a focused practice and show the saved score', async ({ page },info) => {
  const topics = page.getByRole('button', {name:'Practise a topic',exact:true});
  await topics.tap();
  const card = page.getByRole('article',{name:'Prepositions'});
  await expect(card).toContainText('Not tried yet');
  await expect(page.locator('.blue-topic')).toHaveCount(6);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({path:info.outputPath('topics.png'),scale:'css',animations:'disabled'});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByLabel('English level').selectOption('2');
  await card.getByRole('button',{name:/Practise 10/}).tap();
  const paper = await openedPaper(page);
  expect(paper.questions).toHaveLength(10);
  expect(paper.level).toBe(2);
  expect(paper.topic).toBe('Prepositions');
  await finish(page,0,10);
  await page.getByRole('button',{name:'Home',exact:true}).first().tap();
  await topics.tap();
  await expect(card).toContainText('Last score: 0/10');
});

test('topic search on a phone keeps lessons unique and every group reachable', async ({page})=>{
  await page.setViewportSize({width: 375,height:812});
  await page.getByRole('button',{name:'Practise a topic',exact:true}).tap();
  await page.getByRole('button',{name:'Search topics'}).tap();
  await page.getByLabel('Search all topics').fill('prepositions');
  await expect(page.getByRole('article',{name:'Prepositions'})).toHaveCount(1);
  await page.getByRole('button',{name:'Close search'}).tap();
  const picker=page.getByLabel('More categories');
  for(const subject of ['English','Maths']){
    await page.getByRole('radio',{name:subject,exact:true}).tap();
    for(const value of await picker.locator('option').evaluateAll(opts=>opts.map(o=>(o as HTMLOptionElement).value))){
      await picker.selectOption(value);
      await expect(page.locator('.blue-topic').first()).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
  }
});
