import { expect, test } from '@playwright/test';
import { isPhone, signedIn, useScenario } from './app';
import { inMenu, testPages } from './pages';

testPages([
  { name: 'members', path: '/members', heading: 'Members' },
  { name: 'members-everyone', path: '/members?gender=all&page=2', heading: 'Members' },
  {
    name: 'members-filter',
    path: '/members?gender=all&minAge=25',
    heading: 'Members',
    open: async (page) => {
      if (isPhone()) await page.getByRole('button', { name: 'Filter (2)' }).click();
    },
  },
  {
    name: 'part-sort-menu',
    path: '/members',
    heading: 'Members',
    open: (page) => page.getByRole('button', { name: 'Sort: Last active' }).click(),
    ...inMenu,
  },
  { name: 'member', path: '/members/m2', heading: 'Mark, 34' },
  { name: 'member-photos', path: '/members/m2?tab=photos', heading: 'Mark, 34' },
  { name: 'member-without-photo', path: '/members/m14', heading: 'Gabriel, 35' },
  { name: 'member-not-found', path: '/members/nobody', heading: 'Member' },
]);

test('shows the other gender first and keeps the filter in the address', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await expect(page.getByText('7 members')).toBeVisible();
  const toggle = page.getByRole('button', { name: 'Filter', exact: true });
  if (isPhone()) await toggle.click();
  const show = page.getByRole('combobox', { name: 'Show' });
  await expect(show).toHaveText('Male');
  await show.click();
  await page.getByRole('option', { name: 'Everyone' }).click();
  await page.getByLabel('Age to').fill('30');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL('/members?gender=all&maxAge=30');
  await expect(page.getByText('6 members')).toBeVisible();
  // The filter is closed, and the keyboard goes on at the button that opened it.
  if (isPhone()) await expect(page.getByRole('button', { name: 'Filter (2)' })).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL('/members');
});

test('an address past the last page leads to the last page', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members?gender=all&page=9');
  await expect(page).toHaveURL('/members?gender=all&page=2');
  await expect(page.getByRole('button', { name: /^Like / })).toHaveCount(3);
});

test('keeps the name of the member in the title after a change of the tab', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members/m2');
  await expect(page).toHaveTitle('Mark · LetsDate');
  await page.getByRole('tab', { name: 'Photos' }).click();
  await expect(page).toHaveURL('/members/m2?tab=photos');
  await expect(page.getByRole('tabpanel').getByRole('img')).toHaveCount(3);
  await expect(page).toHaveTitle('Mark · LetsDate');
});

test('writes to a member from the card and from the page', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await page.getByRole('button', { name: 'Write to Daniel' }).click();
  await expect(page).toHaveURL('/messages/c4');
  await expect(page.getByRole('heading', { level: 1, name: 'Daniel' })).toBeVisible();
  await page.goto('/members/m2');
  await page.getByRole('button', { name: 'Message', exact: true }).click();
  await expect(page).toHaveURL('/messages/c2');
});

test('the whole card leads to the member, except its buttons', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  const card = page.getByRole('listitem').filter({ hasText: 'Daniel, 38' });
  await card.getByRole('button', { name: 'Like Daniel' }).click();
  await expect(card.getByRole('button', { name: 'Like Daniel' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await card.click({ position: { x: 60, y: 60 } });
  await expect(page).toHaveURL('/members/m4');
});
