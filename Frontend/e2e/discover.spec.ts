import { expect, Page, test } from '@playwright/test';
import { changeScenario, isPhone, mainNavigation, signedIn, useScenario, userMenu } from './app';
import { inMenu, testPages } from './pages';

const name = (page: Page, text: string) => page.getByRole('heading', { level: 2, name: text });
const pass = (page: Page) => page.getByRole('button', { name: 'Pass', exact: true });
const like = (page: Page) => page.getByRole('button', { name: /^Like / });
const undo = (page: Page) => page.getByRole('button', { name: 'Undo', exact: true });
/** What the browser remembers for the account. */
const remembered = (page: Page) =>
  page.evaluate(() => Object.keys(localStorage).filter((key) => key.includes('account')));

/** Passes everybody whom the demo has for Anna. */
async function passAll(page: Page): Promise<void> {
  for (const next of ['Daniel, 38', 'Adam, 26', 'Oliver, 29', /^David/]) {
    await expect(page.getByRole('heading', { level: 2, name: next })).toBeVisible();
    await pass(page).click();
  }
}

testPages([
  { name: 'discover', path: '/discover', heading: 'Daniel, 38' },
  // What is in view before anybody scrolls
  { name: 'discover-first-view', path: '/discover', heading: 'Daniel, 38', fixed: true },
  {
    name: 'discover-long-name',
    path: '/discover?minAge=43',
    heading: 'David-Alexander von Hohenberg-Lindenthal the Elder, 43',
    fixed: true,
  },
  {
    name: 'discover-no-photo-yet',
    path: '/discover',
    heading: 'Daniel, 38',
    scenario: { ...signedIn, ownPhoto: 'none' },
    fixed: true,
  },
  {
    name: 'discover-empty',
    path: '/discover',
    heading: 'Nobody new for these filters',
    scenario: { ...signedIn, empty: true },
  },
  {
    name: 'discover-end',
    path: '/discover',
    heading: 'Daniel, 38',
    open: async (page) => {
      await passAll(page);
      await expect(name(page, 'Nobody new for these filters')).toBeVisible();
    },
  },
  {
    name: 'discover-refused',
    path: '/discover',
    heading: 'Daniel, 38',
    scenario: { ...signedIn, failChoosing: true },
    open: async (page) => {
      await like(page).click();
      await expect(page.getByText('The server has a problem.')).toBeVisible();
    },
    fixed: true,
  },
  {
    name: 'part-filter-dialog',
    path: '/discover?gender=all',
    heading: 'Daniel, 38',
    open: async (page) => {
      await page.getByRole('button', { name: 'Filters (1)' }).click();
      await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
    },
    fixed: true,
  },
  {
    name: 'part-filter-interests',
    path: '/discover',
    heading: 'Daniel, 38',
    open: async (page) => {
      await page.getByRole('button', { name: 'Filters' }).click();
      await page.getByRole('combobox', { name: 'Interests' }).click();
      for (const name of ['Baking', 'Board games', 'Camping', 'Cats', 'Chess']) {
        await page.getByRole('option', { name }).click();
      }
      await expect(page.getByRole('option', { name: 'Coffee' })).toBeDisabled();
    },
    ...inMenu,
  },
  {
    name: 'part-match-dialog',
    path: '/discover?maxAge=26',
    heading: 'Adam, 26',
    open: async (page) => {
      await like(page).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    },
    fixed: true,
  },
]);

test('likes and passes with the buttons, and takes a pass back', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/discover');
  await expect(name(page, 'Daniel, 38')).toBeVisible();
  await expect(undo(page)).toBeDisabled();
  await pass(page).click();
  await expect(name(page, 'Adam, 26')).toBeVisible();
  await expect(pass(page)).toBeFocused();
  await undo(page).click();
  await expect(name(page, 'Daniel, 38')).toBeVisible();
  await expect(undo(page)).toBeDisabled();
  await page.getByRole('button', { name: 'Like Daniel' }).click();
  await expect(name(page, 'Adam, 26')).toBeVisible();
  await expect(undo(page)).toBeDisabled();
  await mainNavigation(page).getByRole('link', { name: 'Likes' }).click();
  await expect(page.getByRole('link', { name: 'Daniel, 38' })).toBeVisible();
});

test('likes and passes with the arrow keys, but not from a dialog', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/discover');
  const announced = page.locator('.cdk-live-announcer-element');
  await expect(name(page, 'Daniel, 38')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(name(page, 'Adam, 26')).toBeVisible();
  await expect(announced).toHaveText('Next: Adam, 26');
  // Only for screen readers: it would stand below the page and push up the navigation of a phone.
  expect(await announced.boundingBox()).toMatchObject({ width: 1, height: 1 });
  await page.getByRole('button', { name: 'Filters' }).click();
  await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(name(page, 'Adam, 26')).toBeVisible();
  await page.keyboard.press('ArrowLeft');
  await expect(name(page, 'Oliver, 29')).toBeVisible();
  await expect(announced).toHaveText('Next: Oliver, 29');
  await page.keyboard.press('ArrowRight');
  await expect(name(page, 'David-Alexander')).toBeVisible();
});

/** Moves a real finger, step by step, so that the browser also decides about scrolling as it does on a phone. */
async function drag(page: Page, to: { x: number; y: number }, lift = true): Promise<void> {
  const box = await page.locator('app-profile-photo').first().boundingBox();
  if (!box) throw new Error('There is no profile to drag.');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  const browser = await page.context().newCDPSession(page);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', share: number) =>
    browser.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x: x + to.x * share, y: y + to.y * share }],
    });
  await touch('touchStart', 0);
  for (let step = 1; step <= 10; step++) {
    await touch('touchMove', step / 10);
    await page.waitForTimeout(20);
  }
  // Without a rest, every drag would end as a flick.
  await page.waitForTimeout(150);
  if (lift) await touch('touchEnd', 1);
}

test('likes and passes by dragging the profile to the side', async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, 'needs a touch screen');
  await useScenario(page, signedIn);
  await page.goto('/discover');
  await expect(name(page, 'Daniel, 38')).toBeVisible();

  // Not far enough: it comes back.
  await drag(page, { x: -60, y: 0 });
  await expect(page.locator('app-profile-photo').first()).toHaveCSS('transform', 'none');
  await expect(name(page, 'Daniel, 38')).toBeVisible();

  await drag(page, { x: -200, y: 10 });
  await expect(name(page, 'Adam, 26')).toBeVisible();
  await expect(undo(page)).toBeEnabled();
  await drag(page, { x: 200, y: 10 });
  await expect(page.getByRole('dialog', { name: 'You and Adam like each other' })).toBeVisible();
});

test('scrolls when the finger moves up and down, and chooses nothing', async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, 'needs a touch screen');
  await useScenario(page, signedIn);
  await page.goto('/discover?gender=all&minAge=43');
  await expect(name(page, 'David-Alexander')).toBeVisible();
  await drag(page, { x: 25, y: -200 });
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(50);
  await expect(name(page, 'David-Alexander')).toBeAttached();
  await expect(undo(page)).toBeDisabled();
});

test('drops the drag when the device is turned', async ({ page }) => {
  test.skip(!test.info().project.use.hasTouch, 'needs a touch screen');
  await useScenario(page, signedIn);
  await page.goto('/discover');
  await expect(name(page, 'Daniel, 38')).toBeVisible();
  await drag(page, { x: 200, y: 0 }, false);
  const photo = page.locator('app-profile-photo').first();
  await expect(photo).not.toHaveCSS('transform', 'none');
  const { width, height } = page.viewportSize() ?? { width: 0, height: 0 };
  await page.setViewportSize({ width: height, height: width });
  await expect(photo).toHaveCSS('transform', 'none');
  await expect(name(page, 'Daniel, 38')).toBeVisible();
});

test('nothing moves for somebody who does not want it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await useScenario(page, signedIn);
  await page.goto('/discover');
  await expect(name(page, 'Daniel, 38')).toBeVisible();
  // Looks at every change of the page until the next profile is there.
  await page.evaluate(() => {
    const seen = ((window as unknown as { seen: string[] }).seen = [] as string[]);
    const look = () => {
      const photo = document.querySelector('app-profile-photo');
      if (photo) seen.push(getComputedStyle(photo).transform);
    };
    new MutationObserver(look).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
    });
  });
  await pass(page).click();
  await expect(name(page, 'Adam, 26')).toBeVisible();
  const seen = await page.evaluate(() => (window as unknown as { seen: string[] }).seen);
  expect(new Set(seen)).toEqual(new Set(['none']));
});

test('brings the profile back when the server refuses the like', async ({ page }) => {
  await useScenario(page, { ...signedIn, failChoosing: true });
  await page.goto('/discover');
  await page.getByRole('button', { name: 'Like Daniel' }).click();
  await expect(page.getByText('The server has a problem.')).toBeVisible();
  await expect(name(page, 'Daniel, 38')).toBeVisible();
  // The message leaves the buttons free.
  await changeScenario(page, { failChoosing: false });
  await page.getByRole('button', { name: 'Like Daniel' }).click();
  await expect(name(page, 'Adam, 26')).toBeVisible();
});

test('asks once when both like each other, and leads to the conversation', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/discover?maxAge=29');
  const dialog = page.getByRole('dialog', { name: 'You and Adam like each other' });
  await expect(name(page, 'Adam, 26')).toBeVisible();
  await like(page).click();
  await dialog.getByRole('button', { name: 'Keep looking' }).click();
  await expect(name(page, 'Oliver, 29')).toBeVisible();
  await like(page).click();
  await expect(name(page, 'Nobody new for these filters')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.goto('/discover?maxAge=26');
  await page.getByRole('button', { name: 'Like Adam' }).click();
  await dialog.getByRole('button', { name: 'Write a message' }).click();
  await expect(page).toHaveURL(/\/messages\/.+/);
  await expect(page.getByRole('heading', { level: 1, name: 'Adam' })).toBeVisible();
});

test('ends with a way on, and brings the last one back', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/discover');
  await passAll(page);
  await expect(name(page, 'Nobody new for these filters')).toBeVisible();
  // The keyboard goes on at the start of the page.
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  await expect(page.getByRole('link', { name: 'Look at all members' })).toBeVisible();
  await page.getByRole('button', { name: 'Undo passing David' }).click();
  await expect(name(page, 'David-Alexander')).toBeVisible();
});

test('starts with the filter of the last visit, until somebody signs out', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/discover');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByLabel('Age to').fill('30');
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL('/discover?maxAge=30');
  await expect(name(page, 'Adam, 26')).toBeVisible();

  await page.goto('/discover');
  await expect(page.getByRole('button', { name: 'Filters (1)' })).toBeVisible();
  await expect(name(page, 'Adam, 26')).toBeVisible();
  await page.goto('/discover?minAge=43');
  await expect(name(page, 'David-Alexander')).toBeVisible();

  expect(await remembered(page)).toHaveLength(1);
  await userMenu(page).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page).toHaveURL('/sign-in');
  expect(await remembered(page)).toEqual([]);
});

test('goes on with the people whom another filter finds', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/discover');
  await page.getByRole('button', { name: 'Filters', exact: true }).click();
  await page.getByRole('combobox', { name: 'Looking for' }).click();
  await page.getByRole('option', { name: 'Not sure yet' }).click();
  await page.getByRole('button', { name: 'Apply' }).click();
  await expect(page).toHaveURL('/discover?lookingFor=NotSure');
  await expect(name(page, 'David-Alexander')).toBeVisible();
  await page.goto('/discover?country=DK');
  await expect(name(page, 'Nobody new for these filters')).toBeVisible();
});

test('forgets the filter when the session has ended before the start', async ({ page }) => {
  await useScenario(page, {});
  await page.addInitScript(() => localStorage.setItem('letsdate.account.m1.filter', '{}'));
  await page.goto('/discover');
  await expect(page).toHaveURL('/sign-in');
  await expect.poll(() => remembered(page)).toEqual([]);
});

for (const [ownPhoto, text, link] of [
  ['none', 'Nobody sees you here yet, because you have no photo.', 'Add a photo'],
  ['Pending', 'Nobody sees you here until your photo is approved.', 'Your photos'],
  ['Rejected', 'your photo was not approved: Your face cannot be seen.', 'Choose another photo'],
] as const) {
  test(`says why nobody sees the user: ${ownPhoto}`, async ({ page }) => {
    await useScenario(page, { ...signedIn, ownPhoto });
    await page.goto('/discover');
    await expect(page.getByText(text)).toBeVisible();
    await page.getByRole('link', { name: link }).click();
    await expect(page).toHaveURL('/profile?tab=photos');
  });
}

for (const [who, path] of [
  ['a short name', '/discover'],
  ['a long name', '/discover?minAge=43'],
]) {
  test(`shows photo, name and buttons without scrolling: ${who}`, async ({ page }) => {
    await useScenario(page, signedIn);
    await page.goto(path);
    await expect(like(page)).toBeVisible();
    const boxOf = async (part: ReturnType<Page['locator']>) => {
      const box = await part.boundingBox();
      if (!box) throw new Error('A part is not there.');
      return { top: box.y, bottom: box.y + box.height };
    };
    const buttons = await boxOf(pass(page));
    const heading = await boxOf(page.getByRole('heading', { level: 2 }).first());
    const photo = await boxOf(page.locator('app-profile-photo').first());
    const navigation = await boxOf(mainNavigation(page));
    expect(photo.top).toBeGreaterThanOrEqual(56);
    expect(heading.top).toBeGreaterThan(photo.bottom);
    expect(heading.bottom).toBeLessThanOrEqual(buttons.top);
    expect(buttons.bottom).toBeLessThanOrEqual(
      isPhone() ? navigation.top : (page.viewportSize()?.height ?? 0),
    );
    // They also stay there while the profile scrolls.
    await page.getByText('Member since').scrollIntoViewIfNeeded();
    await expect(pass(page)).toBeInViewport({ ratio: 1 });
    await expect(like(page)).toBeInViewport({ ratio: 1 });
  });
}

test('a blocked member is gone, and the next one is there', async ({ page }) => {
  await useScenario(page, signedIn);
  await page.goto('/discover');
  await page.getByRole('button', { name: 'More about Daniel' }).click();
  await page.getByRole('menuitem', { name: 'Block' }).click();
  await page.getByRole('button', { name: 'Block', exact: true }).click();
  await expect(name(page, 'Adam, 26')).toBeVisible();
  await expect(undo(page)).toBeDisabled();
});
