import {
  answerArithmetic,
  answerBox,
  arithmetic,
  card,
  createProfile,
  decimal,
  expectAnswered,
  finish,
  note,
  questionChip,
  resultScore,
  savedData,
  shown,
  startPaper,
  tapNumber,
} from './app';
import { expect, test } from './fixtures';

test('resume: a typed answer is still there after the app is closed and opened again', async ({ page }) => {
  await createProfile(page);
  const paper = await startPaper(page, 'Paper 1: Arithmetic', 'New daily paper');
  const q = arithmetic(paper.questions[0]);
  const typed = decimal(q.answer);
  note(q, typed);
  await tapNumber(page, typed);
  await expect(answerBox(page, 'Answer')).toHaveText(shown(typed));

  await expect
    .poll(async () => (await savedData(page))?.attempts.find((a) => a.id === paper.id)?.answers[0]?.whole)
    .toBe(typed);
  await page.reload();

  await card(page, 'Paper 1: Arithmetic').getByRole('button', { name: 'Continue Day 1 (1/8 answered)' }).tap();
  await expect(page.getByText(`Paper ${paper.paperCode} · 1 of 8`)).toBeVisible();
  await expect(questionChip(page, 0)).toHaveAttribute('aria-current', 'true');
  await expect(answerBox(page, 'Answer')).toHaveText(shown(typed));
  await expectAnswered(page, 0);
});

/** A profile with one finished Day 1 (1 / 8), and the backup text the app offers to copy by hand. */
async function backupWithOnePaper(page: import('@playwright/test').Page) {
  // Copying is blocked, so the app puts the backup in a box to copy by hand.
  await page.addInitScript(() => {
    const blocked = () => Promise.reject(new DOMException('Blocked by the test', 'NotAllowedError'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: blocked } });
  });
  await createProfile(page, 'Ava');
  const paper = await startPaper(page, 'Paper 1: Arithmetic', 'New daily paper');
  await answerArithmetic(page, arithmetic(paper.questions[0]));
  await finish(page, 1, 8);
  await expect(resultScore(page)).toHaveText('1 / 8');

  await page.getByRole('button', { name: 'Home', exact: true }).tap();
  await page.getByRole('button', { name: 'Settings' }).tap();
  await page.getByRole('button', { name: 'Copy backup text' }).tap();
  await expect(page.getByText('Copying is blocked here.')).toBeVisible();
  const backup = await page.getByLabel('Backup text to copy').inputValue();
  expect(JSON.parse(backup)).toMatchObject({ profiles: [{ name: 'Ava' }], attempts: [{ id: paper.id }] });
  return { paper, backup };
}

test('backup: a new iPad restores it from the first screen, with no profile to make first', async ({ page, newAppPage }) => {
  const { paper, backup } = await backupWithOnePaper(page);

  const fresh = await newAppPage();
  await fresh.goto('./');
  await fresh.getByRole('button', { name: 'Restore from a backup…' }).tap();
  await fresh.getByLabel('Backup text', { exact: true }).fill(backup);
  await fresh.getByRole('button', { name: 'Restore pasted text' }).tap();
  await expect(fresh.getByRole('heading', { name: 'Hi, Ava' })).toBeVisible();
  await expect(fresh.getByRole('row').filter({ hasText: 'Arithmetic · Day 1' })).toContainText('1 / 8');

  // The restored paper carries on at Day 2.
  await card(fresh, 'Paper 1: Arithmetic').getByRole('button', { name: 'Start Day 2' }).tap();
  await expect(fresh.getByText(`Paper ${paper.paperCode} · 1 of 8 today`)).toBeVisible();
  await expect(questionChip(fresh, 8)).toHaveAttribute('aria-current', 'true');
});

test('backup: restoring in Settings switches to the restored profile and keeps the others', async ({ page, newAppPage }) => {
  const { backup } = await backupWithOnePaper(page);

  const fresh = await newAppPage();
  await createProfile(fresh, 'Ben');
  await fresh.getByRole('button', { name: 'Settings' }).tap();
  await fresh.getByLabel('Backup text', { exact: true }).fill(backup);
  await fresh.getByRole('button', { name: 'Restore pasted text' }).tap();
  await expect(fresh.getByText('Restored 1 paper and 1 profile')).toBeVisible();
  await fresh.getByRole('button', { name: 'Done' }).tap();
  await expect(fresh.getByRole('heading', { name: 'Hi, Ava' })).toBeVisible();

  await fresh.getByRole('button', { name: 'Switch' }).tap();
  await expect(fresh.getByRole('button', { name: 'Ben', exact: true })).toBeVisible();
  await expect(fresh.getByRole('button', { name: 'Ava', exact: true })).toBeVisible();
});

test('school tests: marks typed into the report are totalled, compared with the standard and kept', async ({ page }) => {
  await createProfile(page, 'Ava');
  await page.getByRole('button', { name: 'Report and heat maps' }).tap();
  await page.getByRole('button', { name: 'Add a school test' }).tap();
  const form = page.getByRole('dialog');
  await form.getByLabel('Date').fill('2026-11-20');
  await form.getByLabel('Name (optional)').fill('Autumn mock');
  await form.getByLabel('Maths Paper 1: arithmetic (out of 40)').fill('36');
  await form.getByLabel('Maths Paper 2: reasoning (out of 35)').fill('13');
  // A mark above the paper's total is refused.
  await form.getByLabel('Maths Paper 3: reasoning (out of 35)').fill('91');
  await form.getByRole('button', { name: 'Save' }).tap();
  await expect(form.getByRole('alert')).toContainText('out of 35');
  await form.getByLabel('Maths Paper 3: reasoning (out of 35)').fill('19');
  await form.getByLabel('Maths: scaled score (80 to 120)').fill('102');
  await form.getByLabel('Reading: scaled score (80 to 120)').fill('95');
  await form.getByRole('button', { name: 'Save' }).tap();
  await expect(form).toBeHidden();

  const card = page.locator('section').filter({ has: page.getByRole('heading', { name: 'School tests', exact: true }) });
  await expect(card).toContainText('20 Nov 2026 · Autumn mock');
  await expect(card).toContainText('68 of 110');
  await expect(card).toContainText('Above the expected standard (58)');
  await expect(card).toContainText('Scaled score 102');
  await expect(card).toContainText('Scaled score 95');
  await expect(card).toContainText('13/35 · 37%');

  await expect.poll(async () => (await savedData(page))?.schoolTests?.length).toBe(1);
  await page.reload();
  await page.getByRole('button', { name: 'Report and heat maps' }).tap();
  await expect(page.getByText('68 of 110')).toBeVisible();
});
