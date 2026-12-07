import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 393, height: 851 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('browser Back closes the target dialog and makes the dashboard interactive', async ({ page }) => {
  await page.goto('/');
  const trigger = page.locator('.tasbih-target-btn');
  await trigger.click();
  await expect(page.locator('#number-input-value')).toBeFocused();
  await expect(page.locator('#app')).toHaveJSProperty('inert', true);

  await page.goBack();
  await expect(page.locator('#number-input-modal')).toBeHidden();
  await expect(page.locator('#app')).toHaveJSProperty('inert', false);
  await expect(trigger).toBeFocused();
  await page.locator('#mode-habit-btn').tap();
  await expect(page.locator('#habit-dashboard-view')).toBeVisible();
  await page.getByRole('button', { name: 'Pengaturan' }).tap();
  await expect(page.getByRole('heading', { name: 'Pengaturan' })).toBeVisible();
});

test('Tab wraps in the active dialog and Escape returns to its trigger', async ({ page }) => {
  await page.goto('/');
  const trigger = page.locator('.tasbih-target-btn');
  await trigger.press('Enter');
  const input = page.locator('#number-input-value');
  const actions = page.locator('#number-input-modal .modal-actions button');
  await expect(input).toBeFocused();

  await page.keyboard.press('Shift+Tab');
  await expect(actions.last()).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(input).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
});

test('Back from Create Azkar reactivates Library and restores the initiating button', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka menu dzikir' }).click();
  await page.getByRole('button', { name: 'Edit Wirid Shalat' }).click();
  await page.getByRole('button', { name: 'Pustaka', exact: true }).click();
  const library = page.locator('#library-modal');
  const create = library.getByRole('button', { name: 'Buat Azkar Baru' });
  await create.click();
  const azkar = page.locator('#custom-azkar-modal');
  await expect(azkar).toBeVisible();
  await expect(library).toHaveJSProperty('inert', true);
  await page.locator('#custom-azkar-name').focus();
  await page.keyboard.press('Shift+Tab');
  await expect(azkar.locator(':focus')).toHaveCount(1);

  await page.goBack();
  await expect(azkar).toBeHidden();
  await expect(library).toHaveJSProperty('inert', false);
  await expect(create).toBeFocused();
  await expect(page.locator('#app')).toHaveJSProperty('inert', true);
});

test('browser Forward to a dismissed Receive sheet keeps its owning page', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka menu dzikir' }).click();
  const openReceive = page.getByRole('button', { name: 'Terima Dzikir' });
  await openReceive.click();
  const sheet = page.locator('#receive-dzikir-modal');
  await expect(sheet).toBeVisible();

  await page.goBack();
  await expect(sheet).toBeHidden();
  await page.goForward();
  await expect(page).toHaveURL(/#page-menu$/);
  await expect(page.locator('#page-menu')).toHaveClass(/active/);
  await expect(sheet).toBeHidden();
  await openReceive.tap();
  await expect(sheet).toBeVisible();
});

test('a swipe undoes a player tap only outside the confirmation dialog', async ({ page, context }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka menu dzikir' }).click();
  await page.getByRole('button', { name: /Wirid Ba.da Shalat Tasbih/ }).tap();
  await page.locator('#player-main-btn').tap();
  const count = page.locator('#player-counter');
  await expect(count).toHaveText('1');

  const input = await context.newCDPSession(page);
  async function swipe(): Promise<void> {
    await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 105, y: 432 }] });
    await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 145, y: 432 }] });
    await input.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 221, y: 432 }] });
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  await page.locator('.player-reset-btn').tap();
  const dialog = page.locator('#modal-overlay');
  await expect(dialog).toBeVisible();
  await swipe();
  await expect(dialog).toBeVisible();
  await expect(count).toHaveText('1');

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await swipe();
  await expect(count).toHaveText('0');
});
