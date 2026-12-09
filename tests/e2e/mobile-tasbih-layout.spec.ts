import { expect, type Locator, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

async function expectFullReadout(locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
  await expect
    .poll(() =>
      locator.evaluate((element) => {
        const text = document.createRange();
        text.selectNodeContents(element);
        const value = text.getBoundingClientRect();
        const stage = element.closest('.tasbih-dash-stage')?.getBoundingClientRect();
        return Boolean(stage && value.left >= stage.left - 1 && value.right <= stage.right + 1);
      })
    )
    .toBe(true);
}

test('large counts and target progress fit cleanly at 200% text size', async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  const count = page.locator('#free-counter');
  await count.click();
  await page.locator('#number-input-value').fill('999999999');
  await page.locator('#number-input-modal').getByRole('button', { name: 'Simpan' }).click();
  await expect(count).toHaveText('999999999');
  await expect(count).toHaveAccessibleName(/999999999/);
  await expectFullReadout(count);

  await page.locator('.tasbih-target-btn').click();
  await page.locator('#number-input-value').fill('33');
  await page.locator('#number-input-modal').getByRole('button', { name: 'Simpan' }).click();
  await expect(page.locator('#free-target-progress')).toBeVisible();
  await expect(page.locator('#dashboard-main-btn')).toBeVisible();
});

for (const [width, height] of [
  [568, 320],
  [599, 375],
  [600, 375],
  [667, 375]
] as const) {
  test(`focused Free Counter keeps main action in reach at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.locator('#dashboard-mode-switcher')).toHaveCount(0);
    await page.locator('#page-dashboard').evaluate((dashboard) => {
      dashboard.scrollTop = 0;
    });
    await expect(page.locator('#free-counter')).toBeVisible();
    await expect(page.locator('#dashboard-main-btn')).toBeInViewport({ ratio: 0.99 });
  });
}

test('rapid consecutive taps and overlapping two-thumb touches on #dashboard-main-btn register 1:1', async ({
  page
}) => {
  await page.goto('/');
  const btn = page.locator('#dashboard-main-btn');
  const count = page.locator('#free-counter');
  await expect(count).toHaveText('0');

  for (let i = 0; i < 15; i++) {
    await btn.tap();
  }
  await expect(count).toHaveText('15');

  // Simulate 10 rapid overlapping two-thumb pointer presses + trailing clicks
  await btn.evaluate((el) => {
    for (let i = 1; i <= 10; i++) {
      el.dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch', pointerId: i, button: 0 })
      );
      if (i > 1) {
        el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', pointerId: i - 1 }));
      }
    }
    el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch', pointerId: 10 }));
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  });
  await expect(count).toHaveText('25');
});
