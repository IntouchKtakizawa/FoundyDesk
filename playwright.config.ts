import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const BASE_PATH = '/FoundyDesk/';

/**
 * End-to-end smoke tests run against the production build via `vite preview`.
 * They always run headless (no visible browser windows). Run `npm run build`
 * first, or use `npm run test:e2e` which builds and then runs these tests.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 30_000,
  expect: { timeout: 7_000 },
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${PORT}${BASE_PATH}`,
    headless: true,
    viewport: { width: 1440, height: 900 },
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], headless: true } }],
  webServer: {
    // `vite preview` defaults to base "/", so pass the build's base explicitly.
    command: `npm run preview -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    env: { ...(process.env as Record<string, string>), BASE_PATH },
    url: `http://127.0.0.1:${PORT}${BASE_PATH}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
