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

test('large counts and long timer durations fit at 200% text size', async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  const count = page.locator('#free-counter');
  await count.click();
  await page.locator('#number-input-value').fill('999999999');
  await page.locator('#number-input-modal').getByRole('button', { name: 'Simpan' }).click();
  await expect(count).toHaveText('999999999');
  await expect(count).toHaveAccessibleName(/999999999/);
  await expectFullReadout(count);

  const tab = page.getByRole('tab', { name: 'Timer' });
  await tab.click();
  const timer = page.locator('#timer-counter');
  await timer.click();
  const minutes = page.locator('#time-input-m');
  await minutes.fill('999');
  await page.locator('#time-input-s').fill('59');
  expect(await minutes.evaluate((input) => input.scrollWidth)).toBeLessThanOrEqual(
    await minutes.evaluate((input) => input.clientWidth)
  );
  await page.locator('#time-input-modal').getByRole('button', { name: 'Simpan' }).click();
  await expect(timer).toHaveText('16:39:59');
  await expectFullReadout(timer);
  await page.locator('#dashboard-main-btn').tap();
  await expect(timer).toHaveClass(/timer-running/);
  await expectFullReadout(timer);
});

for (const [width, height] of [
  [568, 320],
  [599, 375],
  [600, 375],
  [667, 375]
] as const) {
  test(`all dashboard modes keep the main action in reach at ${width}×${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    for (const name of ['Counting', 'Stopwatch', 'Timer']) {
      const tab = page.getByRole('tab', { name });
      await tab.click();
      await expect(tab).toHaveAttribute('aria-selected', 'true');
      await page.locator('#page-dashboard').evaluate((dashboard) => {
        dashboard.scrollTop = 0;
      });
      await expect(page.locator('#dashboard-main-btn')).toBeInViewport({ ratio: 0.99 });
    }
  });
}
