import {
  answerArithmetic,
  arithmetic,
  chooseSubject,
  createProfile,
  finish,
  openedPaper,
  savedData,
  resultScore,
} from './app';
import { expect, test } from './fixtures';

for (const subject of ['English', 'Maths'] as const)
  test(subject + ' adaptive lesson, review and family plan', async ({ page }) => {
    test.setTimeout(90000);
    const tap = (name: RegExp) => page.getByRole('button', { name }).filter({ visible: true }).first().tap();
    const fits = async () =>
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await createProfile(page);
    await chooseSubject(page, subject);
    await page.getByText('Choose my own practice').tap();
    await page.getByLabel('Adaptive focus').selectOption(subject === 'English' ? 'g-prepositions' : 'add-column');
    await tap(/^Adaptive practice/);
    const a = await openedPaper(page);
    if (subject === 'Maths') {
      await answerArithmetic(page, arithmetic(a.questions[0]));
      await tap(/^Check answer/);
      await expect(page.getByText('✓ Correct')).toBeVisible();
      await tap(/^Next question/);
    }
    await tap(/^Skip for 0/);
    await page.getByLabel('What got in the way?').selectOption('I misread it');
    await fits();
    await tap(/^Save and exit/);
    await expect
      .poll(async () => Object.values((await savedData(page))?.attempts[0]?.reflections ?? {}))
      .toContain('I misread it');
    await page.reload();
    await tap(/^Resume /);
    await tap(/^Try a similar/);
    for (let i = subject === 'English' ? 1 : 2; i < 10; i++) {
      await tap(/^Skip for 0/);
      await tap(i === 9 ? /^See results/ : /^(Try a similar|Next question)/);
    }
    await expect(resultScore(page)).toHaveText(subject === 'English' ? '0 / 10' : '1 / 10');
    await tap(/^See the report/);
    await page.getByLabel('Mastery subject').selectOption(subject.toLowerCase());
    const bands = page.getByRole('group', { name: 'Filter skills' });
    await expect(bands.getByRole('button')).toHaveCount(5);
    await bands.getByRole('button', { name: /Fully Mastered/ }).tap();
    await expect(bands.getByRole('button', { name: /Fully Mastered/ })).toHaveAttribute('aria-pressed', 'true');
    await bands.getByRole('button', { name: /Not enough data/ }).tap();
    await page.getByText(/Skills and milestones/).tap();
    await expect(page.locator('.band-chip').first()).toHaveText('Not enough data');
    await bands.getByRole('button', { name: /Weak skills/ }).tap();
    await expect(page.getByText('No skills in this group.')).toBeVisible();
    await page.getByRole('button', { name: 'Show all skills' }).tap();
    await tap(/^Parent report/);
    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByLabel('Mastery subject').selectOption(subject.toLowerCase());
    await expect(page.getByRole('button', { name: /Fully Mastered/ })).toBeVisible();
    await page.getByText(/Set today’s .* plan/).tap();
    const code = await page.locator('.path-code').innerText();
    await page.getByText(/Trouble spots · last/).tap();
    await expect(page.getByText(/I misread it · pupil/)).toBeVisible();
    await fits();
    await page.reload();
    await page.getByText('Enter family plan code').tap();
    await page.getByPlaceholder('From Family Hub').fill(code);
    await tap(/^Apply on this device/);
    await expect(page.getByRole('heading', { name: 'Family plan' })).toBeVisible();
    await fits();
  });

for (const paper of ['reasoning', 'gps'] as const)
  test(paper + ' independent skill check leads to targeted practice', async ({ page }) => {
    await createProfile(page);
    if (paper === 'gps') await chooseSubject(page, 'English');
    await page.getByText('Choose my own practice').tap();
    await page.locator('.path-box select').first().selectOption(paper);
    await page.getByRole('button', { name: /^Skill check →/ }).tap();
    const a = await openedPaper(page);
    expect(a.path?.mode).toBe('checkup');
    expect(a.paper).toBe(paper);
    await expect(page.locator('.trick-hint, .trick-card')).toHaveCount(0);
    await finish(page, 0, 6);
    await page.getByRole('button', { name: 'Practise →', exact: true }).first().tap();
    await expect
      .poll(async () => (await savedData(page))?.attempts.find((x) => x.path?.mode === 'adaptive')?.path?.skill)
      .toBeTruthy();
    await page.getByRole('button', { name: 'Skip for 0 marks' }).filter({ visible: true }).first().tap();
    await expect(page.getByText('Let’s work it out')).toBeVisible();
  });
