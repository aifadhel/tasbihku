import { expect, test } from '@playwright/test';

test.describe('TasbihKu Focused Free Counter & Regression Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => {
      localStorage.clear();
    });
    await page.reload();
    await page.waitForSelector('#page-dashboard.active');
  });

  // =========================================================================
  // FOCUSED FREE COUNTER DASHBOARD TESTS
  // =========================================================================

  test('should show focused Free Counter dashboard without stopwatch, timer, or inner mode tabs', async ({ page }) => {
    await expect(page.locator('#counting-display-area')).toBeVisible();
    await expect(page.locator('#dashboard-mode-title')).toHaveText('Hitungan Bebas');
    await expect(page.locator('#free-counter')).toHaveText('0');
    await expect(page.locator('#free-target-display')).toHaveText('∞');

    await expect(page.locator('#dashboard-mode-switcher')).toHaveCount(0);
    await expect(page.locator('#stopwatch-display-area')).toHaveCount(0);
    await expect(page.locator('#timer-display-area')).toHaveCount(0);
    await expect(page.locator('#time-input-modal')).toHaveCount(0);
    await expect(page.locator('#free-target-progress')).toHaveCount(0);
  });

  test('should show conditional target progress track only when targetLimit > 0', async ({ page }) => {
    await expect(page.locator('#free-target-progress')).toHaveCount(0);

    await page.click('.tasbih-target-btn');
    await page.locator('#number-input-value').fill('33');
    await page.locator('#number-input-modal').getByRole('button', { name: 'Simpan' }).click();

    await expect(page.locator('#free-target-display')).toHaveText('33');
    await expect(page.locator('#free-target-progress')).toBeVisible();
    await expect(page.locator('#free-target-progress-meta')).toHaveText('0 / 33');

    await page.click('#dashboard-main-btn');
    await expect(page.locator('#free-counter')).toHaveText('1');
    await expect(page.locator('#free-target-progress-meta')).toHaveText('1 / 33');

    await page.click('.tasbih-target-btn');
    await page.locator('#number-input-value').fill('0');
    await page.locator('#number-input-modal').getByRole('button', { name: 'Simpan' }).click();
    await expect(page.locator('#free-target-display')).toHaveText('∞');
    await expect(page.locator('#free-target-progress')).toHaveCount(0);
  });

  // =========================================================================
  // GUIDED DZIKIR RESTORE-TO-DEFAULT TESTS
  // =========================================================================

  test('should open dzikir editor for a guided type and show restore button', async ({ page }) => {
    await page.click('button[aria-label="Buka menu dzikir"]');
    await expect(page.locator('#page-menu')).toHaveClass(/active/);

    await page.click('button[aria-label="Edit Wirid Shalat"]');
    await page.waitForSelector('#page-editor.active');

    const restoreBtn = page.locator('#editor-btn-restore');
    await expect(restoreBtn).toBeVisible();
  });

  test('should restore guided dzikir to default and navigate back to menu', async ({ page }) => {
    await page.click('button[aria-label="Buka menu dzikir"]');
    await expect(page.locator('#page-menu')).toHaveClass(/active/);

    await page.click('button[aria-label="Edit Wirid Shalat"]');
    await page.waitForSelector('#page-editor.active');

    const firstTargetInput = page.locator('#editor-pages-container input[type="number"]').first();
    await firstTargetInput.fill('99');

    await page.click('button:has-text("Simpan")');
    await page.click('#modal-btn-yes');
    await page.waitForSelector('#page-menu.active');

    await page.click('button[aria-label="Edit Wirid Shalat"]');
    await page.waitForSelector('#page-editor.active');

    const updatedInput = page.locator('#editor-pages-container input[type="number"]').first();
    await expect(updatedInput).toHaveValue('99');

    const restoreBtn = page.locator('#editor-btn-restore');
    await restoreBtn.click();

    await page.click('#modal-btn-yes');
    await page.click('#modal-btn-yes');
    await page.waitForSelector('#page-menu.active');

    await page.click('button[aria-label="Edit Wirid Shalat"]');
    await page.waitForSelector('#page-editor.active');

    const restoredInput = page.locator('#editor-pages-container input[type="number"]').first();
    await expect(restoredInput).toHaveValue('3');
  });

  // =========================================================================
  // FREE COUNTER INTERACTION & PERSISTENCE TESTS
  // =========================================================================

  test('should increment and reset free counter cleanly', async ({ page }) => {
    await expect(page.locator('#free-counter')).toHaveText('0');
    await expect(page.locator('#dashboard-reset-btn')).toBeDisabled();

    await page.click('#dashboard-main-btn');
    await expect(page.locator('#free-counter')).toHaveText('1');
    await expect(page.locator('#dashboard-reset-btn')).toBeEnabled();

    await page.waitForTimeout(80);
    await page.click('#dashboard-main-btn');
    await expect(page.locator('#free-counter')).toHaveText('2');

    await page.click('#dashboard-reset-btn');
    await page.click('#modal-btn-yes');
    await expect(page.locator('#free-counter')).toHaveText('0');
    await expect(page.locator('#dashboard-reset-btn')).toBeDisabled();
  });

  test('should persist free counter when switching between Tasbih and Habit modes', async ({ page }) => {
    await page.click('#dashboard-main-btn');
    await page.waitForTimeout(80);
    await page.click('#dashboard-main-btn');
    await page.waitForTimeout(80);
    await page.click('#dashboard-main-btn');
    await expect(page.locator('#free-counter')).toHaveText('3');

    await page.click('#mode-habit-btn');
    await expect(page.locator('#habit-dashboard-view')).toBeVisible();

    await page.click('#mode-tasbih-btn');
    await expect(page.locator('#counting-display-area')).toBeVisible();
    await expect(page.locator('#free-counter')).toHaveText('3');
  });
});
