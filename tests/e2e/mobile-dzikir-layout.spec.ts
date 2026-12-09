import { expect, type Locator, type Page, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

const densePage = {
  arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
  latin: 'x'.repeat(264),
  translation: { id: 'Aku memohon ampun kepada Allah', en: 'I seek forgiveness from Allah' },
  reference: 'HR. Muslim',
  target: 100
};

async function openMenu(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Buka menu dzikir' }).click();
}

async function openImport(page: Page): Promise<void> {
  const payload = { name: 'Uji Dzikir', pages: [densePage, { ...densePage, latin: 'Astaghfirullah' }] };
  const bytes = new TextEncoder().encode(JSON.stringify(payload));
  const token = btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  await page.goto(`/#dzikir=${token}`);
}

async function expectTextToFit(locator: Locator): Promise<void> {
  await expect(locator).toBeVisible();
  await expect.poll(() => locator.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThan(2);
}

test('Receive methods reflow with enlarged text and the link field remains reachable', async ({ page }) => {
  await openMenu(page);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.getByRole('button', { name: 'Terima Dzikir' }).click();
  for (const tab of await page.locator('#receive-dzikir-modal [role="tab"]').all()) {
    await expectTextToFit(tab);
  }
  await page.locator('#recv-tab-link').click();
  const input = page.locator('#receive-dzikir-input');
  await input.fill('https://example.com/');
  await expect(input).toBeInViewport();
});

test('dense imported text wraps in Receive and in the reader', async ({ page }) => {
  await openImport(page);
  await expectTextToFit(page.locator('.dzikir-recv-latin').first());
  await expect(page.locator('.dzikir-recv-arabic').first()).toHaveAttribute('lang', 'ar');
  await page.locator('.dzikir-recv-save').click();
  await page.locator('.custom-dzikir-card button').first().click();
  await expectTextToFit(page.locator('#player-latin'));
  await expect(page.locator('#player-arabic')).toHaveAttribute('dir', 'rtl');
});

test('Receive keeps Save visible while the enlarged preview scrolls independently', async ({ page }) => {
  await openImport(page);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  const save = page.locator('.dzikir-recv-save');
  await expect(save).toBeInViewport({ ratio: 0.99 });
  const preview = page.locator('.dzikir-recv-preview-body');
  await preview.locator('.dzikir-recv-rename-btn').press('End');
  await expect.poll(() => preview.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(save).toBeInViewport({ ratio: 0.99 });
  await save.tap();
  await expect(page.getByRole('button', { name: /Bagikan Uji Dzikir/ })).toBeVisible();
});

test('the guided reader leaves room to read and tap at 320×275 with enlarged text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 275 });
  await openMenu(page);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.getByRole('button', { name: /Wirid Ba.da Shalat Tasbih/ }).tap();
  const reading = page.locator('.player-scroll-viewport');
  await expect(reading).toBeVisible();
  expect((await reading.boundingBox())?.height).toBeGreaterThanOrEqual(96);
  const tap = page.locator('#player-main-btn');
  await expect(tap).toBeInViewport({ ratio: 0.99 });
  await tap.tap();
  await expect(page.locator('#player-counter')).toHaveText('1');
});

test('guided editing keeps Save in reach and reveals added pages', async ({ page }) => {
  await openMenu(page);
  await page.getByRole('button', { name: 'Edit Wirid Shalat' }).click();
  const cards = page.locator('.editor-page-card');
  await expect(cards.first()).toBeVisible();
  const initialCount = await cards.count();
  await expect(page.locator('.editor-save-wrap button')).toBeInViewport({ ratio: 0.95 });
  await page.locator('.editor-pages-actions button').last().click();
  await expect(cards).toHaveCount(initialCount + 1);
  const title = cards.last().locator('.editor-card-title');
  await expect(title).toBeFocused();
  await expect(title).toBeInViewport();
});

test('Library rows and AI fields remain reachable at reduced viewport height', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 275 });
  await openMenu(page);
  await page.getByRole('button', { name: 'Edit Wirid Shalat' }).click();
  await page.getByRole('button', { name: 'Pustaka', exact: true }).click();
  const card = page.locator('.dzikir-lib-card').first();
  await card.scrollIntoViewIfNeeded();
  await expect(card).toBeInViewport({ ratio: 0.95 });
  await expect.poll(() => card.evaluate((element) => element.scrollHeight - element.clientHeight)).toBeLessThan(2);
  await page.keyboard.press('Escape');
  await page.locator('#page-editor .top-bar button').first().click();
  await page.locator('.custom-dzikir-empty-actions .m3-btn-action').click();
  await page.locator('#editor-ai-card button').click();
  await expect(page.locator('#ai-dzikir-modal-title')).toBeFocused();
  const response = page.locator('#ai-dhikr-response-input');
  await response.scrollIntoViewIfNeeded();
  await expect(response).toBeInViewport({ ratio: 0.95 });
  await response.fill('Test response');
  await expect(response).toBeFocused();
});

for (const viewport of [
  { width: 320, height: 568 },
  { width: 568, height: 320 },
  { width: 667, height: 375 }
]) {
  test(`multi-page Share delivers a tap immediately after import at ${viewport.width}×${viewport.height}`, async ({
    page
  }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
    await page.setViewportSize(viewport);
    await openImport(page);
    if (viewport.width === 320) await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
    await page.locator('.dzikir-recv-save').tap();
    await page.getByRole('button', { name: /Bagikan Uji Dzikir/ }).tap();
    const cards = page.locator('.custom-dzikir-card .btn-tonal-mini');
    for (const button of await cards.all()) expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(48);
    const actions = page.locator('.dzikir-share-primary button');
    await expect(actions.first()).toBeEnabled();
    await expect(actions.first()).toBeInViewport({ ratio: 0.95 });
    await expect(actions.last()).toBeInViewport({ ratio: 0.95 });
    await expect(page.locator('.m3-toast.active')).toContainText('berhasil ditambahkan');
    const [download] = await Promise.all([page.waitForEvent('download'), actions.first().tap({ timeout: 1500 })]);
    expect(download.suggestedFilename()).toMatch(/\.png$/);
    const option = page.locator('.dzikir-share-pill').first();
    expect((await option.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  });
}

test('rapid consecutive taps on #player-main-btn register 1:1 with zero drops', async ({ page }) => {
  await openImport(page);
  await page.locator('.dzikir-recv-save').tap();
  await page.locator('.custom-dzikir-card button').first().tap();
  const tap = page.locator('#player-main-btn');
  const counter = page.locator('#player-counter');
  await expect(counter).toHaveText('0');

  for (let i = 0; i < 15; i++) {
    await tap.tap();
  }
  await expect(counter).toHaveText('15');
});
