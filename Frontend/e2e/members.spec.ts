import { expect, Page, test } from '@playwright/test';
import { changeScenario, isPhone, mainNavigation, signedIn, useScenario } from './app';
import { inMenu, testPages } from './pages';

const options = (page: Page) => page.getByRole('button', { name: /^More about / });
/** "Hiking" and "Photography", which the demo has under these ids. */
const interests = [16, 21].map((id) => `00000000-0000-4000-8000-0000000000${id}`).join(',');
const filters = (page: Page, count = 0) =>
  page.getByRole('button', { name: count ? `Filters (${count})` : 'Filters', exact: true });
const longName = 'David-Alexander von Hohenberg-Lindenthal the Elder, 43';

async function openReport(page: Page): Promise<void> {
  await options(page).click();
  await page.getByRole('menuitem', { name: 'Report this person' }).click();
  await expect(page.getByRole('dialog', { name: 'Report this person' })).toBeVisible();
}

async function chooseReason(page: Page, name: string): Promise<void> {
  await page.getByRole('combobox', { name: 'Reason' }).click();
  await page.getByRole('option', { name }).click();
}

testPages([
  { name: 'members', path: '/members', heading: 'Members' },
  {
    name: 'members-everyone',
    path: '/members?country=Any&gender=all&page=2',
    heading: 'Members',
  },
  {
    name: 'members-filter',
    path: `/members?country=Any&gender=all&minAge=25&lookingFor=LongTerm&interests=${interests}`,
    heading: 'Members',
  },
  { name: 'members-nobody', path: '/members?country=AT', heading: 'Nobody matches' },
  {
    name: 'part-sort-menu',
    path: '/members',
    heading: 'Members',
    open: (page) => page.getByRole('button', { name: 'Sort: Last active' }).click(),
    ...inMenu,
  },
  { name: 'member', path: '/members/m2', heading: 'Mark, 34' },
  // What is in view before anybody scrolls
  { name: 'member-first-view', path: '/members/m2', heading: 'Mark, 34', fixed: true },
  { name: 'member-one-photo', path: '/members/m4', heading: 'Daniel, 38' },
  { name: 'member-without-photo', path: '/members/m14', heading: 'Gabriel, 35' },
  { name: 'member-long-texts', path: '/members/m18', heading: longName },
  { name: 'member-no-texts', path: '/members/m10', heading: 'Adam, 26' },
  { name: 'member-own', path: '/members/m1', heading: 'Anna, 31' },
  {
    name: 'part-member-menu',
    path: '/members/m2',
    heading: 'Mark, 34',
    open: (page) => options(page).click(),
    ...inMenu,
  },
  {
    name: 'part-report-dialog',
    path: '/members/m2',
    heading: 'Mark, 34',
    open: openReport,
    fixed: true,
  },
  {
    name: 'part-report-block-failed',
    path: '/members/m2',
    heading: 'Mark, 34',
    scenario: { ...signedIn, failBlocking: true },
    open: async (page) => {
      await openReport(page);
      await chooseReason(page, 'Fake profile');
      await page.getByRole('checkbox', { name: 'Also block this person' }).check();
      await page.getByRole('button', { name: 'Send report' }).click();
      await expect(page.getByRole('dialog', { name: 'Your report was sent' })).toBeVisible();
    },
    fixed: true,
  },
  {
    name: 'part-toast-error',
    path: '/members/m2',
    heading: 'Mark, 34',
    scenario: { ...signedIn, failBlocking: true },
    open: async (page) => {
      await options(page).click();
      await page.getByRole('menuitem', { name: 'Block' }).click();
      await page.getByRole('button', { name: 'Block', exact: true }).click();
      await expect(page.getByRole('button', { name: 'Close' })).toBeVisible();
    },
    fixed: true,
  },
  { name: 'member-not-found', path: '/members/nobody', heading: 'Member' },
]);

test('shows the other gender first and keeps the filter in the address', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await expect(page.getByText('6 members')).toBeVisible();
  await expect(page.getByText('Male · Hungary')).toBeVisible();
  await filters(page).click();
  const show = page.getByRole('combobox', { name: 'Show' });
  await expect(show).toHaveText('Male');
  await show.click();
  await page.getByRole('option', { name: 'Everyone' }).click();
  await page.getByLabel('Age to').fill('30');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL('/members?gender=all&maxAge=30');
  await expect(page.getByText('4 members')).toBeVisible();
  // The keyboard goes on at the button that opened the dialog.
  await expect(filters(page, 2)).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL('/members');
});

test('starts with the own country, which the keyboard can switch off', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await filters(page).press('Enter');
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  await page.keyboard.press('Tab');
  const country = page.getByRole('combobox', { name: 'Country' });
  await expect(country).toBeFocused();
  await expect(country).toHaveValue('Hungary');
  await country.press('ControlOrMeta+a');
  await country.pressSequentially('any');
  await expect(page.getByRole('option', { name: 'Any country' })).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(country).toHaveValue('Any country');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/members?country=Any');
  await expect(page.getByText('7 members')).toBeVisible();
  await expect(page.getByText('Male · Any country')).toBeVisible();
  await page.reload();
  await expect(filters(page, 1)).toBeVisible();
  await expect(page.getByText('7 members')).toBeVisible();
});

test('filters by what somebody is looking for and by interests', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await filters(page).click();
  await page.getByRole('combobox', { name: 'Looking for' }).click();
  await page.getByRole('option', { name: 'A long-term relationship' }).click();
  await page.getByRole('combobox', { name: 'Interests' }).click();
  await page.getByRole('option', { name: 'Hiking' }).click();
  await page.getByRole('option', { name: 'Photography' }).click();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL(`/members?lookingFor=LongTerm&interests=${interests}`);
  await expect(
    page.getByText('Male · Hungary · A long-term relationship · Hiking or Photography'),
  ).toBeVisible();
  await expect(page.getByText('4 members')).toBeVisible();

  await filters(page, 2).click();
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect(page).toHaveURL('/members');
  await expect(page.getByText('6 members')).toBeVisible();
});

test('offers other countries when nobody matches', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members?country=AT');
  await expect(page.getByRole('heading', { name: 'Nobody matches' })).toBeVisible();
  await page.getByRole('button', { name: 'Look in all countries' }).click();
  await expect(page).toHaveURL('/members?country=Any');
  await expect(page.getByText('7 members')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('an address past the last page leads to the last page', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members?country=Any&gender=all&page=9');
  await expect(page).toHaveURL('/members?country=Any&gender=all&page=2');
  await expect(page.getByRole('button', { name: /^Like / })).toHaveCount(3);
});

for (const [who, path] of [
  ['many photos', '/members/m2'],
  ['no photo', '/members/m14'],
  ['a long name', '/members/m18'],
]) {
  test(`shows photo, name and buttons without scrolling: ${who}`, async ({ page }) => {
    await useScenario(page, signedIn);
    await page.goto(path);
    await expect(options(page)).toBeVisible();
    const height = page.viewportSize()?.height ?? 0;
    const navigation = await mainNavigation(page).boundingBox();
    const [top, bottom] = isPhone() ? [0, navigation?.y ?? 0] : [56, height];
    for (const part of [
      page.locator('app-profile-photo').first(),
      page.getByRole('heading', { level: 1 }),
      page.getByRole('button', { name: 'Like', exact: true }),
      page.getByRole('button', { name: 'Message', exact: true }),
      options(page),
    ]) {
      const box = await part.boundingBox();
      expect(box?.y).toBeGreaterThanOrEqual(top);
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(bottom);
    }
  });
}

test('has one column, and two from 960 pixels', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members/m2');
  await expect(page).toHaveTitle('Mark · LetsDate');
  const photo = await page.locator('app-profile-photo').first().boundingBox();
  const texts = await page.getByRole('region').or(page.locator('.about')).first().boundingBox();
  if (!photo || !texts) throw new Error('The profile is not there.');
  expect(texts.width).toBeLessThanOrEqual(560);
  const isWide = (page.viewportSize()?.width ?? 0) >= 960;
  if (isWide) {
    expect(texts.x).toBeGreaterThan(photo.x + photo.width);
    // The buttons stay while the text scrolls.
    await page.getByText('Member since').scrollIntoViewIfNeeded();
    await expect(options(page)).toBeInViewport({ ratio: 1 });
  } else {
    expect(texts.x).toBe(photo.x);
    expect(texts.y).toBeGreaterThan(photo.y + photo.height);
  }
});

test('says "Likes you" only for a person who does', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members/m2');
  await expect(page.getByText('Likes you')).toBeVisible();
  await page.goto('/members/m4');
  await expect(page.getByRole('heading', { name: 'Daniel, 38' })).toBeVisible();
  await expect(page.getByText('Likes you')).toHaveCount(0);
});

test('nobody can report or block themselves', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members/m1');
  await expect(page.getByRole('link', { name: 'Edit your profile' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^(More about|Report)/ })).toHaveCount(0);
});

test('a blocked member is gone, and the way back does not lead there', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members');
  await page.getByRole('link', { name: 'Daniel, 38' }).click();
  await options(page).click();
  await page.getByRole('menuitem', { name: 'Block' }).click();
  await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(page.getByText('You blocked Daniel')).toBeVisible();
  await expect(page).toHaveURL('/members');
  await expect(page.getByText('5 members')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Daniel, 38' })).toHaveCount(0);
});

test('reports a photo and offers a block that failed again', async ({ page }) => {
  await useScenario(page, { ...signedIn, failBlocking: true });
  await page.goto('/members/m2');
  await page.getByRole('button', { name: 'Report photo 2' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAccessibleName('Report this photo');
  await chooseReason(page, 'Inappropriate content');
  await dialog.getByRole('checkbox', { name: 'Also block this person' }).check();
  await dialog.getByRole('button', { name: 'Send report' }).click();
  await expect(dialog).toHaveAccessibleName('Your report was sent');
  await expect(dialog.getByRole('alert')).toContainText('The server has a problem.');
  // The keyboard goes on at the button that now offers the block.
  await expect(dialog.getByRole('button', { name: 'Block this person' })).toBeFocused();
  await changeScenario(page, { failBlocking: false });
  await page.keyboard.press('Enter');
  await expect(page.getByText('Your report was sent, and this person is blocked')).toBeVisible();
  await expect(page).toHaveURL('/members');
  await expect(page.getByRole('link', { name: 'Mark, 34' })).toHaveCount(0);
});

test('the main photo is reported from the one menu beside "Message"', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members/m2');
  await expect(page.getByRole('button', { name: 'Report photo 1' })).toHaveCount(0);
  await options(page).click();
  await page.getByRole('menuitem', { name: 'Report main photo' }).click();
  await expect(page.getByRole('dialog', { name: 'Report this photo' })).toBeVisible();
  await page.keyboard.press('Escape');
  // Nobody can report a photo that is not there.
  await page.goto('/members/m14');
  await options(page).click();
  await expect(page.getByRole('menuitem')).toHaveText(['Report this person', 'Block']);
});

test('the report can be written and sent while the keyboard is open', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/members/m2');
  await openReport(page);
  const text = page.getByRole('textbox', { name: 'Details (optional)' });
  await text.focus();
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.setViewportSize({ width, height: height - 300 });
  await text.pressSequentially('One line\nand another one');
  await expect(text).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Send report' })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Cancel' })).toBeInViewport({ ratio: 1 });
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
