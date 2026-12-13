import { defineConfig } from '@playwright/test';

export default defineConfig({
  testMatch: 'family.pw.ts',
  timeout: 45000,
  use: {
    baseURL: 'http://localhost:5191/ks2-sats-maths/',
    viewport: { width: 1024, height: 768 },
    hasTouch: true,
    actionTimeout: 7000,
    launchOptions: { executablePath: process.env.PW_CHROMIUM },
  },
});
