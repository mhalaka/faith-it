import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  use: {
    baseURL: 'http://127.0.0.1:3099',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  webServer: [
    {
      command: 'npm start',
      url: 'http://127.0.0.1:3099/api/v1/health',
      env: { NODE_ENV: 'test', HOST: '127.0.0.1', PORT: '3099', APP_ORIGIN: 'http://localhost:3099' },
      timeout: 30_000,
    },
    {
      command: 'npm run dev:web -- --port 3100 --strictPort --bypass-lock',
      url: 'http://127.0.0.1:3100/design-system',
      timeout: 30_000,
    },
  ],
});
