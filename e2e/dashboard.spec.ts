import { createProfile, finish, savedData } from './app';
import { expect, test } from './fixtures';

test('V11 keeps scores when changing support, reviewing filtered results and retrying', async ({ page }, info) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true }).first();
  await createProfile(page);
  await page.getByRole('button', { name: /Daily 10/ }).tap();
  await finish(page, 0, 10);
  await page.getByRole('button', { name: /We worked together/ }).tap();
  await expect.poll(async () => (await savedData(page))?.attempts[0]?.together).toBe(true);
  await page.screenshot({ path: info.outputPath('result.png') });
  await button('See the report').tap();
  await expect(page.locator('button.v-row').first()).toContainText('Worked together');
  await page.screenshot({ path: info.outputPath('progress.png') });
  await button('Parent report').tap();
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole('radio', { name: 'English', exact: true }).tap();
  await expect(page.getByText('Maths targets')).toHaveCount(0);
  await expect(page.getByText('Topic breakdown')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await button('My progress').tap();
  await page.locator('button.v-row').first().tap();
  await button('Retry missed questions (10)').tap();
  await expect.poll(async () => (await savedData(page))?.attempts.length).toBe(2);
  const data = (await savedData(page))!;
  const previous = data.attempts.find((a) => a.together)!;
  expect(previous.completedAt).toBeTruthy();
  expect(data.attempts.find((a) => !a.together)?.questions).toEqual(previous.questions);
});
