import { expect, test } from '@playwright/test';
import {
  collectErrors,
  isPhone,
  mainNavigation,
  signedIn,
  userMenu,
  useScenario,
  withoutProfile,
} from './app';
import { inMenu, testPages } from './pages';

testPages([
  { name: 'server-error', path: '/server-error', heading: 'Server error', scenario: {} },
  { name: 'not-found', path: '/no-such-page', heading: 'Not found' },
  {
    name: 'state-loading',
    path: '/members',
    heading: 'Members',
    scenario: { ...signedIn, hang: true },
    open: (page) => page.getByText('Loading').waitFor(),
  },
  {
    name: 'state-error',
    path: '/members',
    heading: 'Members',
    scenario: { ...signedIn, fail: 'server' },
  },
  {
    name: 'state-offline',
    path: '/members',
    heading: 'Members',
    scenario: { ...signedIn, fail: 'offline' },
    open: (page) => page.context().setOffline(true),
  },
  {
    name: 'part-user-menu',
    path: '/members',
    heading: 'Members',
    open: (page) => userMenu(page).click(),
    ...inMenu,
  },
]);

test('leads through the main pages', async ({ page }) => {
  const errors = collectErrors(page);
  await useScenario(page, signedIn);
  await page.goto('/');
  await expect(page).toHaveURL('/discover');

  const navigation = mainNavigation(page);
  await expect(navigation.getByRole('link')).toHaveCount(4);
  for (const name of ['Members', 'Likes', 'Messages', 'Discover']) {
    await navigation.getByRole('link', { name }).click();
    const heading = page.getByRole('heading', { level: 1, name });
    await expect(heading).toBeVisible();
    // The keyboard and a screen reader continue at the new page.
    await expect(heading).toBeFocused();
    await expect(page).toHaveTitle(`${name} · LetsDate`);
    await expect(navigation.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
  }
  expect(errors).toEqual([]);
});

test('has everything else in the menu of the own picture', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await expect(userMenu(page)).toHaveAccessibleName('Menu of Anna, 5 to review');
  for (const [name, address, heading] of [
    ['Your profile', '/profile', 'Your profile'],
    ['Your account', '/account', 'Your account'],
    ['Administration', '/admin/users', 'Users'],
    ['Moderation 5 to review', '/moderation/photos', 'Photos'],
  ]) {
    await userMenu(page).click();
    await page.getByRole('menuitem', { name }).click();
    await expect(page).toHaveURL(address);
    await expect(page.getByRole('heading', { level: 1, name: heading })).toBeFocused();
  }
});

test('offers a member neither moderation nor administration', async ({ page }) => {
  await useScenario(page, { ...signedIn, permissions: [] });
  await page.goto('/admin/users');
  await expect(page.getByText('You may not open this')).toBeVisible();
  await expect(page).toHaveURL('/admin/users');
  await expect(userMenu(page)).toHaveAccessibleName('Menu of Anna');
  await userMenu(page).click();
  await expect(page.getByRole('menuitem')).toHaveText(['Your profile', 'Your account', 'Sign out']);
});

test('has no member navigation for somebody without a profile', async ({ page }) => {
  await useScenario(page, withoutProfile);
  await page.goto('/likes');
  await expect(page).toHaveURL('/admin/users');
  await expect(page.getByRole('link', { name: 'Complete your profile' })).toBeVisible();
  await expect(mainNavigation(page)).toHaveCount(0);
});

test('the skip link leads to the content', async ({ page }) => {
  test.skip(isPhone(), 'needs a keyboard');
  await useScenario(page, signedIn);
  await page.goto('/members');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('keeps the chosen colors after a reload', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await userMenu(page).click();
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
});

test('says when the connection is gone', async ({ page, context }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await expect(page.getByText('6 members')).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText('Offline', { exact: true })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText('Offline', { exact: true })).toHaveCount(0);
});

test('shows the error page when the code of a page cannot be loaded', async ({ page }) => {
  await useScenario(page, signedIn);
  let broken = true;
  await page.route('**/chunk-*.js', (route) => (broken ? route.abort() : route.continue()));
  await page.goto('/likes');
  await expect(page.getByText('The server does not answer')).toBeVisible();
  await expect(page).toHaveURL('/likes');
  broken = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Likes' })).toBeVisible();
});
