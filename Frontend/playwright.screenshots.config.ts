import { defineConfig } from '@playwright/test';
import base from './playwright.config';

/** `npm run screenshots`: pictures of every page. SCREENSHOTS names the folder, otherwise they go to test-results/. */
export default defineConfig(base, { testIgnore: [], testMatch: '**/screenshots.spec.ts' });
