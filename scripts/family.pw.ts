// Run against a local Vite dev server with VITE_FAMILY_DEMO=true and the two emulators.
import { createServer, get } from 'node:http';
import { test, expect, type Page } from '@playwright/test';
import { generatePaper } from '../src/gen/paper';
import { addProfile, createAttempt, emptyStore, submitSession } from '../src/store/model';
import { createProfile, finish, savedData, card } from '../e2e/app';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first();
const fit = async (phone: Page) => expect(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
async function login(phone: Page, email: string) {
  await phone.goto('./#parent');
  await expect(phone.getByText(/Running in emulator mode/i)).toBeAttached();
  await phone.addStyleTag({content:'.firebase-emulator-warning {pointer-events:none!important}'});
  const popup = phone.waitForEvent('popup');
  await button(phone, 'Sign in with Google').click();
  const google = await popup;
  await google.waitForLoadState('networkidle');
  await google.locator('#add-account-button').click();
  await google.locator('#email-input').fill(email);
  await google.locator('#sign-in').click();
  await expect(phone.getByRole('heading', { name: 'Family Hub' })).toBeVisible();
}

async function pair(page: Page, phone: Page, name: string) {
  await button(page, name === 'Sam' ? 'Parent report' : 'Family Hub').tap();
  if (name !== 'Sam') {
    await expect(page.getByRole('link', { name: /#parent/ })).toBeVisible();
    await expect(page.getByText('Copy family link')).toBeVisible();
  }
  await button(page, 'Enter child code').tap();
  if(await button(phone,'Family').isVisible())await button(phone,'Family').click();
  await button(phone, 'Add child').click();
  const code = await phone.locator('.family-code').innerText();
  await fit(phone);
  await page.getByLabel('Pairing code').fill('ABCD EFGH JKLM NPQR');
  await button(page, 'Continue').tap();
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Pairing code').fill(code);
  await button(page, 'Continue').tap();
  await button(page, 'Pair and share').tap();
  await expect(page.getByText('Submitted results synced')).toBeVisible();
  await expect(phone.locator('.v-sync summary').filter({hasText:name})).toBeVisible();
  await expect(phone.getByText('Edit targets')).toHaveCount(0);
  await fit(phone);
}

test('two siblings, two parents, isolated family, offline catch-up and independent revocation', async ({ page, browser }) => {
  test.setTimeout(90000);
  const phone = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const partner = await browser.newPage({ viewport: { width: 360, height: 800 } });
  const other = await browser.newPage();
  const stamp = Date.now();
  const email = 'parent' + stamp + '@example.com';
  const second = 'second' + stamp + '@example.com';
  const tap = (name: string) => button(page, name).tap();
  const click = (name: string) => button(phone, name).click();
  await createProfile(page, 'Sam');
  await page.getByRole('button', { name: /Daily 10/ }).tap();
  await finish(page, 0, 10);
  await tap('See the report');
  await login(phone, email);
  await pair(page, phone, 'Sam');
  await phone.screenshot({path:test.info().outputPath('family.png')});
  await phone.locator('button.v-row').first().click();
  await expect(phone.locator('.result-hero')).toBeVisible();
  await fit(phone);
  await click('Back to report');
  await click('Analytics');
  await phone.screenshot({path:test.info().outputPath('analytics.png')});
  await page.context().setOffline(true);
  await tap('Edit targets');
  await page.getByLabel('Arithmetic target').fill('35');
  await tap('Save targets');
  await expect.poll(async () => (await savedData(page))?.profiles[0].targets?.arithmetic).toBe(35);
  await expect(phone.getByText('Target 96 / 110')).toBeVisible();
  await page.context().setOffline(false);
  await expect(phone.getByText('Target 93 / 110')).toBeVisible();

  await tap('Switch');
  await page.getByLabel('Name', { exact: true }).fill('Alex');
  await tap('Start');
  await tap('Results');
  await pair(page, phone, 'Alex');
  await expect(phone.getByText('No matching results yet.')).toBeVisible();
  await click('Analytics');
  await expect(phone.getByText('Target 96 / 110')).toBeVisible();
  await tap('Back to practice');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Hi, Alex' })).toBeVisible();
  await tap('Switch');
  await tap('Sam');
  await tap('Results');
  await tap('Parent report');
  await tap('Edit targets');
  await page.getByLabel('Arithmetic target').fill('36');
  await tap('Save targets');
  await phone.getByLabel('Select child').selectOption({label:'Sam'});await button(phone,'Analytics').click();
  await expect(phone.getByText('Target 94 / 110')).toBeVisible();

  await login(partner, second);
  await login(other, 'unrelated' + stamp + '@example.com');
  await click('Family');
  await phone.getByText('Manage parent access').click();
  await phone.getByLabel('Other parent’s Google email').fill(second.toUpperCase());
  await click('Add parent');
  await click('Share reports');
  await fit(phone);
  await expect(button(partner,'Shared by '+email)).toHaveAttribute('aria-pressed','true');
  await expect(partner.locator('.v-sync summary').filter({hasText:'Alex'})).toBeVisible();
  await partner.getByLabel('Select child').selectOption({label:'Sam'});await button(partner,'Analytics').click();
  await expect(partner.getByText('Target 94 / 110')).toBeVisible();
  await expect(partner.getByText('Manage parent access')).toHaveCount(0);
  await expect(partner.getByText('Disconnect this profile')).toHaveCount(0);
  await fit(partner);
  await expect(other.getByText('Shared by ' + email)).toHaveCount(0);
  await expect(other.getByText(/Choose Add child/)).toBeVisible();
  await click('Remove');
  await click('Remove access');
  await expect(partner.getByText('Shared by ' + email)).toHaveCount(0);
  await expect(partner.locator('.v-sync summary').filter({hasText:'Sam'})).toHaveCount(0);
  await click('Disconnect this profile');
  await click('Confirm disconnect');
  await tap('Edit targets');
  await page.getByLabel('Arithmetic target').fill('37');
  await tap('Save targets');
  await expect(page.getByText(/Sync paused/)).toBeVisible();
  await tap('Stop sharing');
  await tap('Switch');
  await tap('Alex');
  await tap('Results');
  await tap('Parent report');
  await tap('Edit targets');
  await page.getByLabel('Arithmetic target').fill('34');
  await tap('Save targets');
  await phone.getByLabel('Select child').selectOption({label:'Alex'});await button(phone,'Analytics').click();
  await expect(phone.getByText('Target 92 / 110')).toBeVisible();
  expect((await savedData(page))?.attempts.length).toBe(1);
  expect(await savedData(phone)).toBeNull();
  await Promise.all([phone.close(), partner.close(), other.close()]);
});

test('a linked v4 tablet and parent keep their work when both upgrade', async ({ page, browser }) => {
  test.skip(!process.env.TEST_V4, 'Requires the original v4 dev server on port 5192');
  const phone = await browser.newPage();
  // Keep the browser origin (and both local stores) stable across the release.
  // A local server switch leaves Firebase streaming connections untouched.
  let port = 5192;
  const server = createServer((req, res) => {
    get({ hostname: 'localhost', port, path: req.url }, response => {
      res.writeHead(response.statusCode ?? 500, { ...response.headers, 'cache-control': 'no-store' });
      response.pipe(res);
    }).on('error', () => { res.writeHead(502); res.end(); });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Cannot open upgrade test server');
  const v4 = 'http://127.0.0.1:' + address.port + '/ks2-sats-maths/';
  try {
    await page.goto(v4);
    await page.getByLabel('Name').fill('Existing');
    await button(page, 'Start').click();
    await page.getByRole('button', { name: /Daily 10/ }).tap();
    await finish(page, 0, 10);
    await button(page, 'See the report').click();
    await button(page, 'Parent report').click();
    await button(page, 'Pair this iPad').click();
    await phone.goto(v4 + '#parent');
    await expect(phone.getByText(/Running in emulator mode/i)).toBeAttached();
    const popup = phone.waitForEvent('popup');
    await button(phone, 'Sign in with Google').click();
    const google = await popup;
    await google.locator('#add-account-button').waitFor();
    await google.waitForLoadState('networkidle');
    const previous = google.getByText('owner@example.com', { exact: true });
    if (await previous.isVisible()) await previous.click();
    else {
      await google.locator('#add-account-button').click();
      await google.locator('#email-input').fill('owner@example.com');
      await google.locator('#sign-in').click();
    }
    await phone.getByText(/Create pairing code|Disconnect iPad/).first().waitFor();
    if (await button(phone, 'Disconnect iPad').isVisible()) {
      await button(phone, 'Disconnect iPad').click();
      await button(phone, 'Confirm disconnect').click();
    }
    await button(phone, 'Create pairing code').click();
    await page.getByLabel('Pairing code').fill(await phone.locator('.family-code').innerText());
    await button(page, 'Pair and share').click();
    await expect(phone.getByText('Parent report · Existing')).toBeVisible();
    const before = await savedData(page);
    expect(before?.attempts[0].completedAt).toBeTruthy();
    port = 5191;
    await Promise.all([page.reload(), phone.reload()]);
    await expect(phone.getByRole('heading', { name: 'Family Hub' })).toBeVisible();
    await phone.addStyleTag({content:'.firebase-emulator-warning {pointer-events:none!important}'});
    await expect(phone.locator('.v-sync summary')).toContainText('Existing');
    await button(phone,'Analytics').click();
    await expect(page.getByRole('button', { name: 'Family Hub' })).toBeVisible();
    expect(await savedData(page)).toEqual(before);
    await button(page, 'Results').click();
    await button(page, 'Parent report').click();
    await button(page, 'Edit targets').click();
    await page.getByLabel('Arithmetic target').fill('31');
    await button(page, 'Save targets').click();
    await expect(phone.getByText('Target 89 / 110')).toBeVisible();
  } finally {
    server.close();
    server.closeAllConnections();
    await phone.close();
  }
});

test('one child signs in on an old profile and a clean device without losing either history', async ({ page, browser }) => {
  test.setTimeout(90000);
  const mac = await browser.newPage({ hasTouch: true, viewport: { width: 1280, height: 800 } });
  const phone = await browser.newPage({ viewport: { width: 360, height: 780 } });
  const clean = await browser.newPage();
  const click = (name: string) => button(phone, name).click();
  async function practise(device: Page) {
    await device.getByRole('button', { name: /Daily 10/ }).tap();
    await finish(device, 0, 10);
    await button(device, 'See the report').click();
  }
  async function signIn(device: Page, existing: boolean) {
    await click('Family');await click('Link another device');
    await click('Create sign-in code');
    const code = await phone.locator('.family-code').innerText();
    await fit(phone);
    await button(device, 'Family Hub').click();
    await button(device, 'Enter child code').click();
    await device.getByLabel('Pairing code').fill(code);
    await button(device, 'Continue').click();
    await expect(device.getByText(existing ? 'Gamze → Mert' : 'Sign in as Mert', { exact: true })).toBeVisible();
    await expect(phone.locator('.family-code')).toHaveCount(1);
    await button(device, existing ? 'Sign in and combine' : 'Sign in').click();
    await expect(device.getByText('Submitted results synced')).toBeVisible();
    await expect(phone.locator('.family-code')).toHaveCount(0);
    await click('Activity');
    await button(device, 'Back to practice').click();
    await expect(device.getByRole('heading', { name: 'Hi, Mert' })).toBeVisible();
    await button(device, 'Results').click();
  }
  const results = (device: Page, n: number) => expect(device.getByText('All linked devices · ' + n + ' results')).toBeVisible();
  await createProfile(mac, 'Gamze');
  await practise(mac);
  await expect.poll(async () => (await savedData(mac))?.attempts[0]?.completedAt).toBeTruthy();
  const old = await savedData(mac);
  await mac.reload();
  await createProfile(page, 'Mert');
  await practise(page);
  await login(phone, 'devices' + Date.now() + '@example.com');
  await pair(page, phone, 'Mert');
  await button(page, 'Back to practice').click();
  await button(page, 'Results').click();
  await signIn(mac, true);
  await results(page, 2);
  await results(mac, 2);
  await expect(phone.locator('.family-picker button')).toHaveCount(1);
  await expect(phone.locator('button.v-row')).toHaveCount(2);
  await expect.poll(async () => (await savedData(mac))?.profiles[0].name).toBe('Mert');
  expect((await savedData(mac))?.attempts).toEqual(old?.attempts);
  expect((await savedData(page))?.attempts).toHaveLength(1);
  await page.reload();
  await mac.reload();
  for (const device of [page, mac]) {
    await button(device, 'Results').click();
    await results(device, 2);
  }
  await clean.goto('./');
  await signIn(clean, false);
  await results(clean, 2);
  await button(clean, 'Open the answers').click();
  await expect(clean.locator('.result-hero')).toBeVisible();
  await button(clean, 'Back to report').click();
  await mac.context().setOffline(true);
  await button(mac, 'Home').click();
  await button(mac, 'Papers').click();
  await mac.getByRole('group', { name: 'Paper type' }).getByRole('button', { name: 'Arithmetic', exact: true }).click();
  await card(mac, 'Paper 1: Arithmetic').getByRole('button', { name: 'New daily paper' }).click();
  await finish(mac, 0, 8);
  await button(mac, 'See the report').click();
  await expect(phone.locator('button.v-row')).toHaveCount(2);
  await mac.context().setOffline(false);
  await results(page, 3);
  await results(clean, 3);
  await expect(phone.locator('button.v-row')).toHaveCount(3);
  await click('Family');await click('Unlink device');
  await click('Revoke access');await click('Activity');
  await expect(mac.getByText(/Sync paused/)).toBeVisible({ timeout: 12000 });
  await results(page, 3);
  await expect(phone.locator('button.v-row')).toHaveCount(3);
  await fit(phone);
  await Promise.all([mac.close(), phone.close(), clean.close()]);
});

test('a second parent can reopen a shared report with 93 sessions across two devices', async ({ page, browser }) => {
  test.setTimeout(60000);
  const owner = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const viewer = await browser.newPage({ viewport: { width: 375, height: 812 } });
  const laptop = await browser.newPage();
  const now = Date.now();
  const email = 'family' + now + '@example.com';
  const second = 'viewer' + now + '@example.com';
  async function seed(device: Page, name: string, count: number) {
    const data = addProfile(emptyStore(), name, now, name);
    const questions = generatePaper('TESTAB').slice(0, 8);
    data.attempts = Array.from({ length: count }, (_, n) => {
      const at = now - (n + 1) * 3600000;
      return submitSession(createAttempt(name, 'practice', 'TESTAB', questions, at, name + n), at + 1000);
    });
    await device.goto('./');
    await device.evaluate(store => localStorage.setItem('ks2-arithmetic/v1', JSON.stringify(store)), data);
    await device.reload();
    await expect(device.getByRole('heading', { name: 'Hi, ' + name })).toBeVisible();
  }
  await login(owner, email);
  await seed(page, 'Casey', 55);
  await pair(page, owner, 'Casey');
  await seed(laptop, 'Laptop', 38);
  await button(owner,'Family').click();await button(owner, 'Link another device').click();
  await button(owner, 'Create sign-in code').click();
  await button(laptop, 'Family Hub').click();
  await button(laptop, 'Enter child code').click();
  await laptop.getByLabel('Pairing code').fill(await owner.locator('.family-code').innerText());
  await button(laptop, 'Continue').click();
  await button(laptop, 'Sign in and combine').click();
  await button(owner,'Activity').click(); await expect(owner.locator('button.v-row')).toHaveCount(93);await button(owner,'Family').click();
  await owner.getByText('Manage parent access').click();
  await owner.getByLabel('Other parent’s Google email').fill(second);
  await button(owner, 'Add parent').click();
  await button(owner, 'Share reports').click();
  await login(viewer, second);
  for (const reopen of [false, true]) {
    if (reopen) {
      await button(viewer, 'Back to practice').click();
      await viewer.reload();
      await viewer.addStyleTag({content:'.firebase-emulator-warning {pointer-events:none!important}'});
      await button(viewer, 'Family Hub').click();
    }
    await button(viewer, 'Shared by ' + email).click();
    await button(viewer,'Activity').click();
    await expect(viewer.locator('button.v-row')).toHaveCount(93);
    await expect(viewer.getByText('Unlink device')).toHaveCount(0);
    await fit(viewer);
  }
  await Promise.all([owner.close(), viewer.close(), laptop.close()]);
});

test('Family Hub recovers once from a missing module and never enters a reload loop', async ({ page }) => {
  const modulePath = /\/ParentPhone(?:-[\w-]+\.js|\.tsx)(?:\?.*)?$/;
  let failures = 0;
  const miss = () => page.route(modulePath, route => {
    failures++;
    return route.fulfill({ status: 404, contentType: 'text/plain', body: 'Old version' });
  });
  await page.goto('./');
  await miss();
  await button(page, 'Family Hub').click();
  await expect(button(page, 'Reload Family Hub')).toBeVisible({ timeout: 10000 });
  expect(failures).toBe(2);
  await page.unroute(modulePath);
  await button(page, 'Reload Family Hub').click();
  await expect(button(page, 'Sign in with Google')).toBeVisible();
  await button(page, 'Back to practice').click();
  await page.reload();
  await page.route(modulePath, route => route.abort(), { times: 1 });
  await button(page, 'Family Hub').click();
  await expect(button(page, 'Sign in with Google')).toBeVisible();
  await expect(page).toHaveURL(/#parent$/);
});

test('a module failure leaves local practice available without a forced reload', async ({ page }) => {
  await createProfile(page, 'Sam');
  await expect.poll(async () => (await savedData(page))?.profiles[0]?.name).toBe('Sam');
  const old = await savedData(page);
  await page.route(/\/ParentPhone(?:-[\w-]+\.js|\.tsx)(?:\?.*)?$/, route => route.abort());
  await button(page, 'Family Hub').click();
  await expect(button(page, 'Reload Family Hub')).toBeVisible();
  await button(page, 'Back to practice').click();
  await expect(page.getByRole('heading', { name: 'Hi, Sam' })).toBeVisible();
  expect(await savedData(page)).toEqual(old);
});

test('cloud badge and automatic catch-up for a submitted offline paper', async ({ page, browser }) => {
  const phone = await browser.newPage();
  await createProfile(page, 'Robin');
  const badge = page.locator('.sync-badge');
  await expect(badge).toHaveCount(0);
  await login(phone, 'catchup' + Date.now() + '@example.com');
  await pair(page, phone, 'Robin');
  await button(page, 'Back to practice').tap();
  await expect(badge).toHaveText('Synced');
  await page.setViewportSize({ width: 768, height: 1024 });
  await fit(page);
  await page.getByRole('button', { name: /Daily 10/ }).tap();
  await page.context().setOffline(true);
  await finish(page, 0, 10);
  await expect(badge).toHaveText('Offline');
  await expect.poll(async () => (await savedData(page))?.attempts[0]?.completedAt).toBeTruthy();
  const before = (await savedData(page))!.attempts;
  await expect(phone.locator('button.v-row')).toHaveCount(0);
  await page.context().setOffline(false);
  await expect(badge).toHaveText('Synced', { timeout: 15000 });
  await expect(phone.locator('button.v-row')).toHaveCount(1);
  await page.reload();
  await expect(badge).toHaveText('Synced');
  await page.evaluate(() => {
    const cloud = document.querySelector('.sync-badge')!;
    new MutationObserver(() => {
      if (cloud.textContent === 'Syncing') cloud.setAttribute('data-restarted', 'yes');
    }).observe(cloud, { subtree: true, characterData: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(badge).toHaveAttribute('data-restarted', 'yes');
  await expect(badge).toHaveText('Synced');
  await expect(phone.locator('button.v-row')).toHaveCount(1);
  expect((await savedData(page))!.attempts).toEqual(before);
  await phone.close();
});
