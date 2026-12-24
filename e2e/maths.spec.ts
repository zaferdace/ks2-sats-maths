import {
  answerArithmetic,
  answerNumber,
  arithmetic,
  createProfile,
  decimal,
  digits,
  expectAnswered,
  expectMarkedBlank,
  expectMarkedRight,
  finish,
  fraction,
  goToQuestion,
  isItem,
  item,
  marksOf,
  savedData,
  openedPaper,
  promptDigits,
  questionChip,
  questionMap,
  resultScore,
  startPaper,
  tapNumber,
} from './app';
import { expect, test } from './fixtures';

test('arithmetic daily paper: the answer typed on the keypad scores 1 / 8', async ({ page }) => {
  await createProfile(page);
  const paper = await startPaper(page, 'Paper 1: Arithmetic', 'New daily paper');
  const q = arithmetic(paper.questions[0]);

  const prompt = await page.locator('.q-text').innerText();
  expect(digits(prompt), `question 1 on screen ("${prompt}") is the saved one`).toBe(promptDigits(q.parts));
  await answerArithmetic(page, q);

  await page.getByRole('button', { name: /^Next/ }).tap();
  await expect(questionChip(page, 1)).toHaveAttribute('aria-current', 'true');
  await expectAnswered(page, 0);

  await finish(page, 1, 8);
  await expect(page.getByRole('heading', { name: 'Arithmetic · Day 1' })).toBeVisible();
  await expect(resultScore(page)).toHaveText('1 / 8');
  await expect(page.getByRole('heading', { name: 'Back to the example' })).toBeVisible();
  await expect(page.locator('.eraser-scene .openbook')).toHaveCSS('animation-name', 'eraser-openBook');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.eraser-scene .openbook')).toHaveCSS('animation-name', 'none');
  await expectMarkedRight(page, 0);
  await expectMarkedBlank(page, 1);
});

test('arithmetic fractions practice: a fraction typed in the boxes scores', async ({ page }) => {
  await createProfile(page);
  await page.getByRole('button', { name: 'Practise a topic', exact: true }).tap();
  await page.getByLabel('More categories').selectOption('arithmetic');
  await page.getByLabel('Practice group').selectOption({label:'Arithmetic · Fractions'});
  await page.getByRole('button', {name:'Practise 10 · Fractions (all)'}).tap();
  const paper = await openedPaper(page);

  const index = paper.questions.findIndex((q) => !isItem(q) && q.kind === 'frac' && fraction(q.answer).d > 1);
  expect(index, 'the practice has a question with a fraction answer').toBeGreaterThanOrEqual(0);
  await goToQuestion(page, index);
  const integer = page.getByRole('button', { name: /^Integer answer/ });
  await integer.tap();
  await tapNumber(page, '45');
  await expect(integer).toHaveText('45');
  await page.getByRole('button', { name: /^Numerator/ }).tap();
  await expect(integer).toHaveText('45');
  await answerArithmetic(page, arithmetic(paper.questions[index]));
  await expect(integer).toHaveText('');
  await expectAnswered(page, index);

  const count = paper.questions.length;
  await finish(page, 1, count);
  await expect(page.getByRole('heading', { name: 'Arithmetic · Practice: Fractions' })).toBeVisible();
  await expect(resultScore(page)).toHaveText(`1 / ${count}`);
  await expectMarkedRight(page, index);
});

test('reasoning full paper: numbers typed on the keypad score their marks', async ({ page }) => {
  await createProfile(page);
  const paper = await startPaper(page, 'Papers 2 & 3: Reasoning', 'New full paper');
  await expect(page.getByText(/Think before you calculate/)).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Give me a hint' })).toBeVisible();

  // Questions with one number box (the time boxes are tested elsewhere): the first whole number,
  // and the first decimal and negative answers when the paper has them (the . and − keys).
  const oneBox = paper.questions.flatMap((q, i) =>
    isItem(q) && q.input.kind === 'number' && q.input.boxes.length === 1 && q.input.layout !== 'time' ? [i] : [],
  );
  const typed = (i: number) => decimal(paper.questions[i].answer);
  const picked = [
    oneBox.find((i) => /^\d+$/.test(typed(i))),
    oneBox.find((i) => typed(i).includes('.')),
    oneBox.find((i) => typed(i).startsWith('-')),
  ].filter((i, k, all): i is number => i !== undefined && all.indexOf(i) === k);
  expect(picked.length, 'the paper has a one-box number question').toBeGreaterThan(0);
  for (const i of picked) {
    await goToQuestion(page, i);
    await answerNumber(page, item(paper.questions[i]));
    await expectAnswered(page, i);
  }

  await finish(page, picked.length, paper.questions.length);
  const scored = picked.reduce((sum, i) => sum + marksOf(paper.questions[i]), 0);
  const total = paper.questions.reduce((sum, question) => sum + marksOf(question), 0);
  await expect(resultScore(page)).toHaveText(`${scored} / ${total}`);
  for (const i of picked) await expectMarkedRight(page, i);
});

test('time answers: typed as the timetable shows them (08:58), the leading zero stays and the minutes follow', async ({ page }) => {
  await createProfile(page);
  await page.getByRole('button', { name: 'Practise a topic', exact: true }).tap();
  await page.getByRole('button', {name:'Search topics'}).tap();
  await page.getByLabel('Search all topics').fill('timetables');
  await page.getByRole('button', {name:'Practise 10 · Time and timetables'}).tap();
  const paper = await openedPaper(page);
  const index = paper.questions.findIndex((q) => isItem(q) && q.input.kind === 'number' && q.input.layout === 'time');
  expect(index, 'the practice has a question answered with a time').toBeGreaterThanOrEqual(0);
  const [h, m] = item(paper.questions[index]).answer.split(';').map((v) => fraction(v).n);
  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');

  await goToQuestion(page, index);
  await tapNumber(page, hh + '75');
  await page.getByRole('button', {name:'Finish',exact:true}).first().tap();
  await page.getByRole('button',{name:'Let me check again'}).tap();
  await page.getByRole('button',{name:'Delete',exact:true}).tap();
  await page.getByRole('button',{name:'Delete',exact:true}).tap();
  await tapNumber(page, mm);
  await expect(page.getByRole('button', { name: `Hours: ${hh}` })).toBeVisible();
  await expect(page.getByRole('button', { name: `Minutes: ${mm}` })).toBeVisible();

  await finish(page, 1, paper.questions.length);
  await expectMarkedRight(page, index);
});

test('portrait: the box being typed into is never hidden under the keypad', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'ipad-portrait', 'the keypad sits below the question only in portrait');
  await createProfile(page);
  const paper = await startPaper(page, 'Papers 2 & 3: Reasoning', 'New full paper');
  await expect(page.getByText(/Think before you calculate/)).toHaveCount(0);
  const clearOfKeypad = () =>
    page.evaluate(() => {
      const box = document.querySelector('.question-card .abox.focus')?.getBoundingClientRect();
      const pad = document.querySelector('.keypad-wrap')?.getBoundingClientRect();
      return box !== undefined && pad !== undefined && box.bottom <= pad.top + 1;
    });
  let checked = 0;
  for (const [i, q] of paper.questions.entries()) {
    if (!isItem(q) || q.input.kind !== 'number' || checked === 8) continue;
    await goToQuestion(page, i);
    await expect.poll(clearOfKeypad, { message: `question ${i + 1}: the answer box is above the keypad` }).toBe(true);
    checked++;
  }
  expect(checked, 'the paper has questions with number boxes').toBeGreaterThan(0);
});

test('mock arithmetic paper: the real format (36 questions, 40 marks) and a 30-minute countdown', async ({ page }) => {
  await createProfile(page);
  const paper = await startPaper(page, 'Paper 1: Arithmetic', 'Mock test');
  expect(paper.questions).toHaveLength(36);
  expect(paper.questions.reduce((sum, q) => sum + marksOf(q), 0)).toBe(40);
  expect(paper.timeLimitMs).toBe(30 * 60_000);
  await expect(page.getByText('Arithmetic · Mock test')).toBeVisible();
  await expect(page.getByLabel('Time left in the mock test')).toContainText(/(30:00|29:5\d) left/);
  await expect(questionMap(page).getByRole('button')).toHaveCount(36);
  if (await page.evaluate(() => matchMedia('(orientation: landscape)').matches)) {
    const fits = await questionMap(page).evaluate((map) => {
      const width = document.documentElement.clientWidth;
      return map.scrollWidth <= map.clientWidth + 1 && document.documentElement.scrollWidth <= width + 1 &&
        [...map.querySelectorAll('button')].every((button) => {
          const box = button.getBoundingClientRect();
          return box.left >= 0 && box.right <= width;
        });
    });
    expect(fits, 'every question number fits without a sideways swipe').toBe(true);
  }
});


test('reasoning topics: a topic explains itself, then its practice asks only about that topic', async ({ page }) => {
  await createProfile(page);
  await page.getByRole('button', { name: 'Practise a topic', exact: true }).tap();
  await page.getByLabel('More categories').selectOption('measure-shape');
  await page.getByRole('button', { name: 'Learn Angles', exact: true }).tap();
  await expect(page.getByRole('heading', { level: 1, name: 'Angles', exact: true })).toBeVisible();
  await page.getByLabel('Angle in degrees').fill('90');
  await expect(page.locator('.lesson-lab')).toContainText('a right angle');
  await page.getByRole('button',{name:/3 · Watch out/}).tap();
  await expect(page.getByRole('heading', { name: 'In the test' })).toBeVisible();
  await page.getByRole('button',{name:/2 · Examples/}).tap();
  const steps = page.locator('.lesson-working').first();
  await expect(steps.getByRole('listitem')).toHaveCount(0);
  await steps.getByRole('button', { name: 'Show the first step' }).tap();
  await expect(steps.getByRole('listitem')).toHaveCount(1);

  await page.getByRole('button', { name: 'Practise this topic' }).first().tap();
  const paper = await openedPaper(page);
  expect(paper.topic).toBe('Angles');
  expect(paper.questions).toHaveLength(10);
  for (const q of paper.questions) expect(q.typeId, 'an angles question').toMatch(/^r-(angles-|angle-types|regular-polygon)/);
  await expect(page.getByText('Practice: Angles')).toBeVisible();
  await page.getByRole('button', { name: 'Give me a hint' }).tap();
  await expect(page.getByText(/Hint 1 of 3/)).toBeVisible();
  await page.getByRole('button', { name: 'Another hint' }).tap();
  await expect(page.getByText(/Hint 2 of 3/)).toBeVisible();
  await page.getByRole('button', { name: 'Another hint' }).tap();
  await expect(page.getByText(/Hint 3 of 3/)).toBeVisible();
  await page.getByRole('button', { name: 'Previous hint' }).tap();

  // A wrong answer shows how to work it out.
  await finish(page, 0, 10);
  const first = page.locator('ol.review > li').first();
  await expect(first).toContainText('No answer');
  await expect(first).toContainText('3 hints used');
});

test('detective saves a locked answer, resumes and reviews ten cases', async ({ page }) => {
  test.setTimeout(90000);
  await createProfile(page);
  const detective = page.getByRole('button', { name: /Detective Mode/ });
  await page.getByText('Magic words & maths tricks').tap();
  await page.getByRole('button',{name:'Money still in the purse'}).tap();
  await expect(page.getByText(/£10 spent leaves £30/)).toBeVisible();
  await page.getByLabel('Maths trick', {exact:true}).selectOption('volume');
  await expect(page.getByText(/Stack two layers/)).toBeVisible();
  await detective.tap();
  await expect.poll(async () => (await savedData(page))?.attempts.some(a=>a.detective)).toBe(true);
  const paper = (await savedData(page))!.attempts.find(a=>a.detective)!;
  expect(paper.questions.length).toBe(50);
  const picks = page.locator('.mc-pick');
  for (const [i,q] of paper.questions.entries()) {
    await picks.nth(Number(q.answer)).tap();
    if (i===0) {
      await page.getByRole('button', {name:'Save and exit'}).tap();
      await expect(detective).toContainText('Continue');
      await page.reload();
      await detective.tap();
      await expect(picks.first()).toBeDisabled();
    }
    await page.getByRole('button', {name:/Next clue|Next case|See results/}).tap();
  }
  await expect(page.getByRole('heading',{name:/Detective Mode · 50/})).toBeVisible();
  await page.getByRole('button',{name:'Home',exact:true}).tap();
  await expect(detective).toContainText('Review');
  await detective.tap();
  await page.getByRole('button',{name:'Back to report'}).tap();
  await page.getByRole('button',{name:'Parent report'}).tap();
  await page.getByText(/Maths · Reasoning review/).tap();
  await expect(page.getByText(/Question understanding · 0/)).toBeVisible();
  await expect(page.getByRole('button',{name:/Detective Mode.*50/})).toBeVisible();
});

test('timed reasoning never offers hints', async ({ page }) => {
  await createProfile(page);
  await startPaper(page, 'Papers 2 & 3: Reasoning', 'Mock test');
  await expect(page.getByLabel('Time left in the mock test')).toBeVisible();
  await expect(page.locator('.trick-hint, .trick-card')).toHaveCount(0);
});

test('a grown-up can give and undo one written method mark after the paper', async ({ page }) => {
  await createProfile(page);
  const paper = await startPaper(page, 'Paper 1: Arithmetic', 'New full paper');
  const index = paper.questions.findIndex(q => !isItem(q) && q.showMethod && q.marks === 2);
  expect(index).toBeGreaterThanOrEqual(0);
  await goToQuestion(page, index);
  await tapNumber(page, paper.questions[index].answer === '1/1' ? '2' : '1');
  await finish(page, 1, paper.questions.length);
  const row = page.locator('#review-' + index);
  await row.locator('.answer-drop > summary').tap();
  await row.getByText('Grown-up review · written method').tap();
  await row.getByRole('button', { name: /I checked the working/ }).tap();
  await expect(row).toContainText('1/2 marks');
  await expect(resultScore(page)).toHaveText('1 / 44');
  await row.getByRole('button', { name: 'Undo method mark' }).tap();
  await expect(row).toContainText('0/2 marks');
  await expect(resultScore(page)).toHaveText('0 / 44');
});

test('extra time keeps the at-limit result and labels late answers',async({page})=>{
  await page.clock.install();
  await createProfile(page);
  const paper=await startPaper(page,'Paper 1: Arithmetic','Mock test');
  // Keep every 10-second save tick. Minute jumps can hit the tablet sleep guard.
  for (let tick = 0; tick < 174; tick++) await page.clock.fastForward(10_000);
  await expect(page.getByRole('button', { name: 'Keep going (over time)' })).toHaveCount(0);
  for (let tick = 0; tick < 7; tick++) await page.clock.fastForward(10_000);
  await page.getByRole('button',{name:'Keep going (over time)'}).click();
  await answerArithmetic(page,arithmetic(paper.questions[0]));
  await finish(page,1,36);
  await expect(page.getByText(/At time limit · 0 \/ 40 · 1 edited later/)).toBeVisible();
  await expect(resultScore(page)).toHaveText('1 / 40');
});
