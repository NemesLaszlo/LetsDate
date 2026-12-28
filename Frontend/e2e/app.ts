import { expect, Page, test } from '@playwright/test';
import type { Scenario } from '../src/app/api/demo/scenario';

/** Starts the page with this behavior of the demo data. Without a user, nobody is signed in. */
export async function useScenario(page: Page, scenario: Scenario): Promise<void> {
  await page.addInitScript((value) => {
    // Only at the start, so that a reload in the test keeps what the application changed.
    sessionStorage['letsdate.demo'] ??= value;
    // A message that something is done disappears after four seconds. A slow computer may look for it later than that.
    const start = window.setTimeout.bind(window);
    window.setTimeout = ((run: () => void, wait?: number) =>
      start(run, wait === 4000 ? 60_000 : wait)) as typeof window.setTimeout;
  }, JSON.stringify(scenario));
}

/** Changes the behavior while the page is open, for example a connection that comes back. */
export async function changeScenario(page: Page, change: Scenario): Promise<void> {
  await page.evaluate((more) => {
    const now = JSON.parse(sessionStorage['letsdate.demo'] ?? '{}') as object;
    sessionStorage['letsdate.demo'] = JSON.stringify({ ...now, ...more });
  }, change);
}

export const signedIn: Scenario = { user: 'anna' };
/** The first administrator of a new installation, who has no dating profile. */
export const withoutProfile: Scenario = { user: 'anna', incomplete: true };

export const isPhone = () => test.info().project.name === 'phone';
export const mainNavigation = (page: Page) => page.getByRole('navigation', { name: 'Main' });
export const userMenu = (page: Page) => page.getByRole('button', { name: /^Menu of / });

/** Fails the test for every error in the console, for example something that the Content-Security-Policy blocks. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

/** Waits until the page shows its heading and its data. */
export async function ready(page: Page, heading: string): Promise<void> {
  await expect(page.getByRole('heading', { name: heading, exact: true }).first()).toBeAttached();
  await expect(page.locator('app-loading')).toHaveCount(0);
  await page.waitForFunction(() =>
    [...document.images].every((image) => image.complete || image.loading === 'lazy'),
  );
  await settled(page);
}

/** Waits for the end of the short animations: a text that is still fading in has too little contrast. */
export async function settled(page: Page): Promise<void> {
  // Time for them to start
  await page.waitForTimeout(300);
  await page.evaluate(() =>
    Promise.allSettled(
      document
        .getAnimations()
        .filter((one) => Number.isFinite(one.effect?.getComputedTiming().endTime))
        .map((one) => one.finished),
    ),
  );
}
