import { defineConfig } from '@playwright/test';
import base from './playwright.config';

const url = 'http://127.0.0.1:3114';

export default defineConfig({
  ...base,
  testDir: './tests/auth-e2e',
  outputDir: './test-results/auth',
  workers: 1,
  use: { baseURL: url, trace: 'off', video: 'off', screenshot: 'off' },
  webServer: {
    command: 'npm run dev -- --hostname 127.0.0.1 --port 3114',
    url,
    timeout: 120_000,
  },
});
