import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './src/Test/live',
  workers: 1,
  outputDir: 'test-results/live',
  timeout: 120_000,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-live-report', open: 'never' }],
    ['json', { outputFile: 'test-results/live-results.json' }],
  ],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: 'http://127.0.0.1:5173',
    trace: 'off',
    video: 'off',
    screenshot: process.env.PW_ISOLATED_DEV_LOG ? 'only-on-failure' : 'off',
    launchOptions: process.env.PW_CHROMIUM_PATH
      ? { executablePath: process.env.PW_CHROMIUM_PATH }
      : {},
  },
});
