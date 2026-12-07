import { expect, type Locator, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

async function expectNoInlineOverflow(locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
  await expect.poll(() => locator.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThan(2);
}

test('language and palette names fit at 320px and 200% in Indonesian and English', async ({ page }) => {
  await page.goto('/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.getByRole('button', { name: 'Buka menu dzikir' }).tap();
  const language = page.locator('#language-label');
  await expectNoInlineOverflow(language);
  await page.locator('#btn-toggle-customizer').tap();
  const secondary = page.locator('.customizer-swatch-tile--secondary');
  await expect(secondary).toHaveText('Sekunder');
  await expectNoInlineOverflow(secondary);

  await page.getByRole('button', { name: 'English' }).tap();
  await expect(secondary).toHaveText('Secondary');
  await expectNoInlineOverflow(language);
  for (const tile of await page.locator('.customizer-swatch-tile').all()) {
    await expectNoInlineOverflow(tile);
  }
  await expectNoInlineOverflow(page.locator('#page-menu'));
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 667, height: 375 },
  { width: 768, height: 900 }
]) {
  test(`About fits feature copy and license labels at ${viewport.width}×${viewport.height} with 200% text`, async ({
    page
  }) => {
    await page.setViewportSize(viewport);
    await page.goto('/about');
    const about = page.locator('#page-about.active');
    await about.waitFor();
    await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await expectNoInlineOverflow(about);
    for (const text of await about.locator('.about-feature-body, .about-license-header').all()) {
      await expectNoInlineOverflow(text);
    }
    const link = about.locator('.about-license-link').first();
    await link.scrollIntoViewIfNeeded();
    expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  });
}
