import { expect, test } from '@playwright/test';
import { collectErrors, signedIn, useScenario } from './app';

const isPhone = () => test.info().project.name === 'phone';

test('leads through the main pages', async ({ page }) => {
  const errors = collectErrors(page);
  await useScenario(page, signedIn);
  await page.goto('/');
  await expect(page).toHaveURL('/members');

  const navigation = page.getByRole('navigation', { name: 'Main' });
  for (const name of ['Lists', 'Messages', 'Admin', 'Members']) {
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

test('shows the number of unread messages and lowers it after reading', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/messages');
  const link = page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Messages' });
  await expect(link).toHaveAccessibleName(/3 unread/);
  await page.getByRole('link', { name: /Mark/ }).click();
  await expect(
    page.getByRole('region', { name: 'Messages' }).getByText('I could bring coffee.'),
  ).toBeInViewport();
  if (isPhone()) await page.getByRole('link', { name: 'Back to all messages' }).click();
  await expect(link).toHaveAccessibleName(/1 unread/);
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

test('opens a conversation again after "Unblock"', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/messages/c12');
  await expect(page.getByText('You blocked Thomas')).toBeVisible();
  await page.getByRole('button', { name: 'Unblock' }).click();
  await expect(page.getByLabel('Message', { exact: true })).toBeVisible();
});

test('sends a message with the keyboard and deletes it', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/messages/c2');
  const text = 'Saturday would be good.';
  await page.getByLabel('Message', { exact: true }).fill(text);
  await page.keyboard.press('Enter');
  const message = page.getByRole('region', { name: 'Messages' }).getByRole('listitem').last();
  await expect(message).toContainText(text);
  await expect(message).toContainText('Sent');

  await message.hover();
  await message.getByRole('button', { name: 'Delete message' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete message' }).click();
  await expect(message).not.toContainText(text);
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

test('filters the members and keeps the filter in the address', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  if (isPhone()) await page.getByRole('button', { name: 'Filter' }).click();
  await page.getByRole('combobox', { name: 'Show' }).click();
  await page.getByRole('option', { name: 'Female' }).click();
  await page.getByLabel('Age to').fill('30');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL('/members?gender=female&maxAge=30');
  await expect(page.getByText('3 found')).toBeVisible();
  await page.goBack();
  await expect(page.getByText('15 found')).toBeVisible();
});

test('asks before unsaved changes are lost', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/profile');
  await page.getByLabel('City').fill('Pécs');
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Lists' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('button', { name: 'Keep editing' }).click();
  await expect(page).toHaveURL('/profile');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Profile saved')).toBeVisible();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Lists' }).click();
  await expect(page).toHaveURL('/lists');
});

test('keeps the chosen colors after a reload', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await page.getByRole('button', { name: 'Menu of Anna' }).click();
  await page.getByRole('menuitemradio', { name: 'Dark' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
});

test('says when the connection is gone', async ({ page, context }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await expect(page.getByText('15 found')).toBeVisible();
  await context.setOffline(true);
  await expect(page.getByText('Offline', { exact: true })).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText('Offline', { exact: true })).toHaveCount(0);
});

test('shows the error page when the code of a page cannot be loaded', async ({ page }) => {
  await useScenario(page, signedIn);
  let broken = true;
  await page.route('**/chunk-*.js', (route) => (broken ? route.abort() : route.continue()));
  await page.goto('/lists');
  await expect(page.getByText('The server does not answer')).toBeVisible();
  await expect(page).toHaveURL('/lists');
  broken = false;
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Lists' })).toBeVisible();
});
