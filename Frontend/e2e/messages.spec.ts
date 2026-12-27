import { expect, Page, test } from '@playwright/test';
import { changeScenario, isPhone, mainNavigation, signedIn, useScenario } from './app';
import { inMenu, testPages } from './pages';

const conversation = { fixed: true };

testPages([
  { name: 'messages', path: '/messages', heading: 'Messages', ...conversation },
  {
    name: 'messages-empty',
    path: '/messages',
    heading: 'Messages',
    scenario: { ...signedIn, empty: true },
    ...conversation,
  },
  { name: 'conversation', path: '/messages/c2', heading: 'Mark', ...conversation },
  { name: 'conversation-closed', path: '/messages/c6', heading: 'Peter', ...conversation },
  { name: 'conversation-blocked', path: '/messages/c12', heading: 'Thomas', ...conversation },
  {
    name: 'conversation-not-found',
    path: '/messages/c99',
    heading: 'Conversation',
    ...conversation,
  },
  {
    name: 'conversation-not-sent',
    path: '/messages/c2',
    heading: 'Mark',
    scenario: { ...signedIn, failSending: true },
    open: async (page) => {
      await write(page, 'Yes, on Saturday around ten.');
      await messages(page).getByText('Not sent').waitFor();
      await page.context().setOffline(true);
    },
    ...conversation,
  },
  {
    name: 'part-message-menu',
    path: '/messages/c2',
    heading: 'Mark',
    open: (page) => messages(page).getByRole('button').last().click(),
    ...inMenu,
  },
]);

const messages = (page: Page) => page.getByRole('region', { name: 'Messages' });

async function write(page: Page, text: string): Promise<void> {
  await page.getByLabel('Message', { exact: true }).fill(text);
  await page.keyboard.press('Enter');
}

test('shows the number of unread messages and lowers it after reading', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/messages');
  const link = mainNavigation(page).getByRole('link', { name: 'Messages' });
  await expect(link).toHaveAccessibleName(/3 unread/);
  await page.getByRole('link', { name: /Mark/ }).click();
  await expect(messages(page).getByText('I could bring coffee.')).toBeInViewport();
  if (isPhone()) await page.getByRole('link', { name: 'Back to all messages' }).click();
  await expect(link).toHaveAccessibleName(/1 unread/);
});

test('opens a conversation again after "Unblock"', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/messages/c12');
  await expect(page.getByText('You blocked Thomas')).toBeVisible();
  await page.getByRole('button', { name: 'Unblock' }).click();
  await expect(page.getByLabel('Message', { exact: true })).toBeVisible();
});

test('sends, copies and deletes a message with the keyboard alone', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/messages/c2');
  const text = 'Saturday would be good.';
  await write(page, text);
  const message = messages(page).getByRole('listitem').last();
  await expect(message).toContainText(text);
  await expect(message).toContainText('Sent');

  await message.getByRole('button').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Copy' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Message copied')).toBeVisible();

  await expect(message.getByRole('button')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Copy' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Delete' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Delete message' }).click();
  await expect(message).not.toContainText(text);
});

test('keeps an unsent message, shows it in the list and sends it later', async ({ page }) => {
  await useScenario(page, { ...signedIn, failSending: true });
  await page.goto('/messages/c2');
  await write(page, 'Yes, on Saturday.');
  await expect(messages(page)).toContainText('Not sent');
  if (isPhone()) await page.getByRole('link', { name: 'Back to all messages' }).click();
  await expect(page.getByText('Not sent: Yes, on Saturday.')).toBeVisible();

  await page.getByRole('link', { name: /Nora/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nora' })).toBeVisible();
  if (isPhone()) await page.getByRole('link', { name: 'Back to all messages' }).click();
  await page.getByRole('link', { name: /Mark/ }).click();
  await expect(messages(page).getByText('Yes, on Saturday.')).toBeVisible();

  await changeScenario(page, { failSending: false });
  await messages(page).getByRole('button', { name: 'Try again' }).click();
  await expect(messages(page).getByRole('listitem').last()).toContainText('· Sent');
});

test('has only one bar on a phone, with the connection in it', async ({ page, context }) => {
  test.skip(!isPhone(), 'only on phones');
  await useScenario(page, signedIn);
  await page.goto('/messages/c2');
  await expect(page.getByRole('heading', { level: 1, name: 'Mark' })).toBeVisible();
  await expect(mainNavigation(page)).toHaveCount(0);
  await expect(page.getByRole('banner')).toHaveCount(0);
  await context.setOffline(true);
  const conversation = page.getByRole('region', { name: 'Conversation' });
  await expect(conversation.getByText('Offline', { exact: true })).toBeVisible();
});

test('keeps the input above the on-screen keyboard', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/messages/c2');
  const input = page.getByLabel('Message', { exact: true });
  await expect(input).toBeVisible();
  // A browser under test has no such keyboard, but this is what the page sees of it: less visible height.
  const visible = await page.evaluate(() => {
    const height = window.innerHeight * 0.55;
    Object.defineProperty(window.visualViewport, 'height', { value: height });
    window.visualViewport?.dispatchEvent(new Event('resize'));
    return height;
  });
  await expect
    .poll(async () => {
      const box = await input.boundingBox();
      return box ? box.y + box.height : Infinity;
    })
    .toBeLessThan(visible);
  await expect(messages(page).getByText('I could bring coffee.')).toBeInViewport();
});
