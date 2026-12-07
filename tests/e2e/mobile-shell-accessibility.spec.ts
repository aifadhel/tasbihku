import { expect, type Locator, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

async function expectBelowHeader(control: Locator): Promise<void> {
  await expect(control).toBeFocused();
  await expect
    .poll(() =>
      control.evaluate((element) => {
        const bounds = element.getBoundingClientRect();
        const header = element.closest('.page')?.querySelector('.top-bar')?.getBoundingClientRect();
        return Boolean(header && bounds.top >= header.bottom && bounds.bottom <= window.innerHeight);
      })
    )
    .toBe(true);
}

test('reverse tabbing reveals the language switch below the sticky header', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka menu dzikir' }).click();
  await page.locator('.footer-version-btn').focus();
  const english = page.getByRole('button', { name: 'English' });
  for (let i = 0; i < 25; i += 1) {
    await page.keyboard.press('Shift+Tab');
    if (await english.evaluate((element) => element === document.activeElement)) break;
  }
  await expectBelowHeader(english);
  await page.keyboard.press('Shift+Tab');
  await expectBelowHeader(page.getByRole('button', { name: 'Bahasa Indonesia' }));
});

test('adding a page reveals its focused title in a short window with enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 275 });
  await page.goto('/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.getByRole('button', { name: 'Buka menu dzikir' }).click();
  await page.locator('.custom-dzikir-empty-actions .m3-btn-action').click();
  await page.locator('.editor-pages-actions button').last().click();
  await expectBelowHeader(page.locator('.editor-card-title').last());
});

test('forced colors preserves the switch thumb and selected state', async ({ page }) => {
  await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka menu dzikir' }).click();
  const oled = page.getByRole('checkbox', { name: 'Mode Hemat OLED' });
  const colors = () =>
    oled.evaluate((input) => {
      const track = input.nextElementSibling;
      if (!track) throw new Error('Switch track missing');
      const thumb = getComputedStyle(track, '::before');
      return { track: getComputedStyle(track).backgroundColor, thumb: thumb.backgroundColor, offset: thumb.transform };
    });

  await expect(oled).not.toBeChecked();
  const off = await colors();
  expect(off.thumb).not.toBe(off.track);

  await oled.press('Space');
  await expect(oled).toBeFocused();
  await expect(oled).toBeChecked();
  const on = await colors();
  expect(on.thumb).not.toBe(on.track);
  expect(on.offset).not.toBe(off.offset);
});
