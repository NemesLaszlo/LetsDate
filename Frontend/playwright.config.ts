import { defineConfig } from '@playwright/test';

/** PORT makes room for a second run at the same time. */
const port = Number(process.env['PORT'] ?? 4211);

/** Runs against the built application (`npm run build` first), at the four sizes that every page supports. */
export default defineConfig({
  testDir: './e2e',
  // The pictures are only taken by `npm run screenshots`.
  grepInvert: /@picture/,
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    browserName: 'chromium',
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'phone',
      use: { viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true },
    },
    {
      name: 'tablet',
      use: { viewport: { width: 768, height: 1024 }, hasTouch: true, isMobile: true },
    },
    {
      name: 'tablet-turned',
      use: { viewport: { width: 1024, height: 768 }, hasTouch: true, isMobile: true },
    },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: 'node e2e/serve.mjs',
    env: { PORT: String(port) },
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  },
});
