import { expect, Page } from '@playwright/test';
import type { Scenario } from '../src/app/api/demo/scenario';

/** Starts the page with this behavior of the demo data. Without a user, nobody is signed in. */
export async function useScenario(page: Page, scenario: Scenario): Promise<void> {
  await page.addInitScript((value) => {
    // Only at the start, so that a reload in the test keeps what the application changed.
    sessionStorage['letsdate.demo'] ??= value;
  }, JSON.stringify(scenario));
}

export const signedIn: Scenario = { user: 'anna' };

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
  // The end of short animations.
  await page.waitForTimeout(300);
}

/** Nothing may be wider than the screen. */
export async function expectNoSidewaysScroll(page: Page): Promise<void> {
  const tooWide = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(tooWide).toBe(0);
}

/** The pages with their heading, for the tests that go through all of them. */
export const memberPages = [
  { name: 'members', path: '/members', heading: 'Members' },
  { name: 'member', path: '/members/m2', heading: 'Mark, 34' },
  { name: 'member-photos', path: '/members/m2?tab=photos', heading: 'Mark, 34' },
  { name: 'lists', path: '/lists', heading: 'Lists' },
  { name: 'messages', path: '/messages', heading: 'Messages' },
  { name: 'conversation', path: '/messages/c2', heading: 'Mark' },
  { name: 'conversation-closed', path: '/messages/c6', heading: 'Peter' },
  { name: 'conversation-blocked', path: '/messages/c12', heading: 'Thomas' },
  { name: 'profile', path: '/profile', heading: 'Your profile' },
  { name: 'profile-photos', path: '/profile?tab=photos', heading: 'Your profile' },
  { name: 'account', path: '/account', heading: 'Your account' },
  { name: 'admin-users', path: '/admin', heading: 'Admin' },
  { name: 'admin-photos', path: '/admin?tab=photos', heading: 'Admin' },
  { name: 'not-found', path: '/no-such-page', heading: 'Not found' },
];

export const accountPages: { name: string; path: string; heading: string; scenario: Scenario }[] = [
  { name: 'sign-in', path: '/sign-in', heading: 'Sign in', scenario: {} },
  { name: 'register', path: '/register', heading: 'Create an account', scenario: {} },
  {
    name: 'setup',
    path: '/sign-in',
    heading: 'Set up LetsDate',
    scenario: { options: { setupNeeded: true } },
  },
  {
    name: 'complete-profile',
    path: '/complete-profile',
    heading: 'Complete your profile',
    scenario: { user: 'anna', incomplete: true },
  },
  { name: 'server-error', path: '/server-error', heading: 'Server error', scenario: {} },
];
