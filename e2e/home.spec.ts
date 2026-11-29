import { card, chooseSubject, createProfile, savedData } from './app';
import { expect, test } from './fixtures';

test('a new pupil makes a profile and gets Home with Maths and English', async ({ page }) => {
  await createProfile(page, 'Ava');

  const subject = page.getByRole('radiogroup', { name: 'Subject' });
  await expect(subject.getByRole('radio', { name: 'Maths' })).toBeChecked();
  await expect(page.getByRole('button', { name: 'Start practice' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Practise a topic' })).toBeVisible();

  await chooseSubject(page, 'English');
  await expect(page.getByRole('radiogroup', { name: 'Level' })).toBeVisible();
  await page.getByRole('button', { name: 'Try a paper' }).tap();
  const choices = page.getByRole('group', { name: 'Paper type' });
  for (const name of ['Grammar & punctuation', 'Spelling', 'Reading']) {
    await choices.getByRole('button', { name, exact: true }).tap();
    await expect(card(page, name === 'Grammar & punctuation' ? 'Grammar, punctuation & vocabulary' : name)).toBeVisible();
  }

  // Once saved, the profile is there after the app is closed and opened again.
  await expect.poll(async () => (await savedData(page))?.profiles.map((p) => p.name)).toEqual(['Ava']);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hi, Ava' })).toBeVisible();
  await expect(subject.getByRole('radio', { name: 'English' })).toBeChecked();
});
