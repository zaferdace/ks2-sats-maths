// Run against a local Vite dev server with VITE_FAMILY_DEMO=true and the two emulators.
// Deliberately excluded from the offline-only Pages smoke suite.
import { test, expect } from '@playwright/test';
import { createProfile, finish, savedData } from '../e2e/app';

test('read-only phone, linked tablet, offline catch-up and revocation', async ({ page, browser }) => {
  const phone = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const fit = async () => expect(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  const tap = (name: string) => page.getByRole('button', { name, exact: true }).first().tap();
  const click = (name: string) => phone.getByRole('button', { name, exact: true }).first().click();
  await createProfile(page, 'Sam');
  await page.getByRole('button', { name: /Daily 10/ }).tap();
  await finish(page, 0, 10);
  await tap('See the report');
  await tap('Parent report');
  await tap('Pair this iPad');
  await phone.goto('./#parent');
  await expect(phone.getByText(/Running in emulator mode/i)).toBeAttached();
  const popup = phone.waitForEvent('popup');
  await click('Sign in with Google');
  const google = await popup;
  await google.locator('#add-account-button').click();
  await google.locator('#email-input').fill('owner@example.com');
  await google.locator('#sign-in').click();
  if (await phone.getByText('Disconnect iPad').isVisible()) {
    await click('Disconnect iPad');
    await click('Confirm disconnect');
  }
  await click('Create pairing code');
  const code = await phone.locator('.family-code').innerText();
  await fit();
  await page.getByLabel('Pairing code').fill('ABCD EFGH JKLM NPQR');
  await tap('Pair and share');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Pairing code').fill(code);
  await tap('Pair and share');
  await expect(page.getByText('Submitted results synced')).toBeVisible();
  await expect(phone.getByText('Parent report · Sam')).toBeVisible();
  await expect(phone.getByText('Edit targets')).toHaveCount(0);
  await fit();
  await phone.locator('.parent-row').first().click();
  await expect(phone.locator('.result-hero')).toBeVisible();
  await fit();
  await click('Back to report');
  await page.context().setOffline(true);
  await tap('Edit targets');
  await page.getByLabel('Arithmetic target').fill('35');
  await tap('Save targets');
  await expect.poll(async () => (await savedData(page))?.profiles[0].targets?.arithmetic).toBe(35);
  await expect(phone.getByText('Target 96 / 110')).toBeVisible();
  await page.context().setOffline(false);
  await expect(phone.getByText('Target 93 / 110')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hi, Sam' })).toBeVisible();
  await click('Disconnect iPad');
  await click('Confirm disconnect');
  await expect(phone.getByText('Create pairing code')).toBeVisible();
  await tap('My progress');
  await tap('Parent report');
  await tap('Edit targets');
  await page.getByLabel('Arithmetic target').fill('36');
  await tap('Save targets');
  await expect(page.getByText(/Sync paused/)).toBeVisible();
  expect((await savedData(page))?.attempts.length).toBe(1);
  expect(await savedData(phone)).toBeNull();
  await phone.close();
});
