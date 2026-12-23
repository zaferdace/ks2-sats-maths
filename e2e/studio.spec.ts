import { createProfile, finish, openedPaper, savedData } from './app';
import { expect, test } from './fixtures';

test('Daily 10 can resume, protects work when starting a lesson and keeps progress after a target edit', async ({ page }) => {
  await createProfile(page, 'Sam');
  await page.getByRole('button', { name: /Daily 10/ }).tap();
  const first = await openedPaper(page);
  expect(first.questions).toHaveLength(10);
  await page.getByRole('button', { name: 'Flag', exact: true }).first().tap();
  await page.getByRole('button', { name: 'Save and go home' }).tap();
  await page.getByRole('button', { name: 'Practise a topic', exact: true }).tap();
  await page.getByLabel('More categories').selectOption('measure-shape');
  await page.getByRole('button', { name: 'Learn Angles', exact: true }).tap();
  await page.getByRole('button', { name: 'Practise this topic' }).first().tap();
  const dialog = page.getByRole('dialog', { name: 'Start a new practice?' });
  await dialog.getByRole('button', { name: 'Cancel' }).tap();
  await expect.poll(async () => (await savedData(page))?.attempts[0].flagged[0]).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /Daily 10.*Continue/ }).tap();
  expect((await openedPaper(page)).id).toBe(first.id);
  await finish(page, 0, 10);
  await page.getByRole('button', { name: 'See the report' }).tap();
  await page.getByRole('button', { name: 'Parent report' }).tap();
  await expect(page.getByText('Target 96 / 110')).toBeVisible();
  await page.getByRole('button', { name: 'Edit targets' }).tap();
  await page.getByLabel('Arithmetic target').fill('36');
  await page.getByRole('button', { name: 'Save targets' }).tap();
  await expect(page.getByText('Target 94 / 110')).toBeVisible();
  await page.getByRole('radio', { name: '30 days' }).tap();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
  await expect.poll(async () => (await savedData(page))?.profiles[0].targets?.arithmetic).toBe(36);
  await page.reload();
  await page.getByRole('button', { name: /Daily 10.*Review/ }).tap();
  await expect(page.getByRole('heading', { name: 'Back to the example' })).toBeVisible();
  expect((await savedData(page))?.attempts).toHaveLength(1);
});

test('lesson experiments do not create attempts and the results keep replay and review',async({page})=>{
  await createProfile(page,'Sam');
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await page.getByRole('radio',{name:'English'}).tap();
  await button('Topics').tap();
  await button('Learn Prepositions').tap();
  for(const word of ['Beside','Behind','Above']){
    await button(word).tap();
    await expect(page.locator('.ball-demo')).toHaveClass(new RegExp(word.toLowerCase()));
    await expect(page.locator('.lesson-lab mark')).toHaveText(word.toLowerCase());
  }
  await button('4 · Quick check').tap();
  await button('hid').tap();
  await expect(page.locator('.quick-lab')).toContainText('Have another go');
  await button('beneath').tap();
  await expect(page.locator('.quick-lab')).toContainText('Exactly!');
  await expect.poll(async()=>(await savedData(page))?.attempts.length).toBe(0);
  await button('Practise this topic').tap();
  await openedPaper(page);
  await button('Give me a hint').tap();
  await finish(page,0,10);
  await button('Replay animation').tap();
  await expect(page.locator('.eraser-scene.is-playing svg')).toBeVisible();
  await expect(button('To revisit (10)')).toHaveAttribute('aria-pressed','true');
  await page.locator('.answer-drop > summary').first().tap();
  await expect(page.locator('.review-main').first()).toBeVisible();
  await button('All (10)').tap();
  await expect(page.locator('.review-item:visible')).toHaveCount(10);
});
