import { expect, type Page, test } from '@playwright/test';

const shortPage = {
  arabic: 'أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ',
  latin: 'Astaghfirullahal azhim',
  translation: { id: 'Aku memohon ampun kepada Allah Yang Maha Agung', en: 'I seek forgiveness from Allah' },
  reference: 'HR. Muslim no. 2702',
  target: 100
};
const shortItem = { name: 'Istighfar Pagi', pages: [shortPage] };

// Distinct, deterministic text makes the collection exceed the full-QR limit.
function denseText(seed: number): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  return Array.from({ length: 344 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return alphabet.charAt(seed >>> 26);
  }).join('');
}

const sequence = {
  name: 'Test sequence',
  pages: Array.from({ length: 5 }, (_, page) => ({
    ...shortPage,
    latin: denseText(page + 1),
    target: page + 1
  }))
};

async function openShare(page: Page, item: typeof shortItem): Promise<void> {
  const bytes = new TextEncoder().encode(JSON.stringify(item));
  const token = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  await page.goto(`/#dzikir=${token}`, { waitUntil: 'domcontentloaded' });
  await page.locator('.dzikir-recv-save').click();
  const toolbar = page.locator('.custom-dzikir-card').filter({ hasText: item.name });
  await toolbar.getByRole('button', { name: /^(Bagikan|Share) / }).click();
}

async function importCardImage(page: Page, width: number): Promise<void> {
  const image = page.locator('.dzikir-share-preview-img');
  await expect(image).toBeVisible();
  const file = await image.evaluateHandle(async (el: HTMLImageElement, size) => {
    await el.decode();
    if (size === el.naturalWidth) {
      const png = await (await fetch(el.src)).blob();
      return new File([png], 'card.png', { type: png.type });
    }
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = (size * el.naturalHeight) / el.naturalWidth;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Missing 2D context');
    ctx.drawImage(el, 0, 0, canvas.width, canvas.height);
    const jpeg = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('JPEG encoding failed'))), 'image/jpeg', 0.8)
    );
    return new File([jpeg], 'resized.jpg', { type: jpeg.type });
  }, width);
  try {
    await page.locator('#share-dzikir-modal .dzikir-modal-close').click();
    await page.getByRole('button', { name: /Terima Dzikir/ }).click();
    await page.locator('#receive-qr-file').evaluate((input: HTMLInputElement, imageFile: File) => {
      const transfer = new DataTransfer();
      transfer.items.add(imageFile);
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, file);
  } finally {
    await file.dispose();
  }
}

test.beforeEach(async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) => route.abort());
});

for (const width of [1080, 720, 540, 360]) {
  test(`QR from the ${width}px short card imports the original dhikr`, async ({ page }) => {
    await openShare(page, shortItem);
    await importCardImage(page, width);
    await expect(page.locator('#receive-preview-name')).toHaveText(shortItem.name);
    await expect(page.locator('.dzikir-recv-arabic')).toHaveText(shortPage.arabic);
    await expect(page.locator('.dzikir-recv-ref')).toContainText(shortPage.reference);
  });
}

test('QR from a dense 720px card imports only the selected third page', async ({ page }) => {
  await openShare(page, sequence);
  const next = page.getByRole('button', { name: 'Halaman berikutnya' });
  await next.click();
  await next.click();
  await expect(page.locator('.dzikir-share-preview-img')).toHaveAttribute('alt', /mengimpor halaman 3 saja/);
  await importCardImage(page, 720);
  await expect(page.locator('.dzikir-recv-card')).toHaveCount(1);
  await expect(page.locator('.dzikir-recv-latin')).toHaveText(sequence.pages[2]?.latin ?? '');
});

async function mockLinkSharing(page: Page, mode: 'native' | 'cancel' | 'clipboard'): Promise<void> {
  await page.addInitScript((behavior) => {
    Object.defineProperty(navigator, 'canShare', { value: (data: ShareData) => Boolean(data.url) });
    Object.defineProperty(navigator, 'share', {
      value:
        behavior === 'clipboard'
          ? undefined
          : async (data: ShareData) => {
              sessionStorage.setItem('sent', JSON.stringify(data));
              if (behavior === 'cancel') throw new DOMException('Cancelled', 'AbortError');
            }
    });
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (value: string) => sessionStorage.setItem('copied', value) }
    });
  }, mode);
}

test('Send full dhikr sends all five pages when the card imports one', async ({ page }) => {
  await mockLinkSharing(page, 'native');
  await openShare(page, sequence);
  await expect(page.locator('.dzikir-share-note')).toContainText('QR hanya memuat halaman 1');
  const fullUrl = await page.locator('#share-link-input').inputValue();
  await page.getByRole('button', { name: 'Kirim Dzikir Lengkap' }).click();
  await expect
    .poll(() => page.evaluate(() => JSON.parse(sessionStorage.getItem('sent') ?? 'null')))
    .toEqual({
      title: sequence.name,
      url: fullUrl
    });
  const recipient = await page.context().newPage();
  await recipient.goto(fullUrl, { waitUntil: 'domcontentloaded' });
  await expect(recipient.locator('.dzikir-recv-card')).toHaveCount(sequence.pages.length);
  await expect(recipient.locator('.dzikir-recv-save')).toBeVisible();
});

test('A card without a QR offers a full link via the clipboard', async ({ page }) => {
  await mockLinkSharing(page, 'clipboard');
  await page.addInitScript(() => {
    localStorage.setItem('tasbihKuBootPrefs', JSON.stringify({ language: 'en' }));
  });
  const densePage = {
    ...shortPage,
    latin: sequence.pages
      .map((p) => p.latin)
      .join('')
      .slice(0, 980)
  };
  await openShare(page, { ...shortItem, pages: [densePage, shortPage] });
  await expect(page.locator('.dzikir-share-preview-img')).toHaveAttribute('alt', /ask the sender for the dhikr link/);
  await page.getByRole('button', { name: 'Send full dhikr' }).click();
  const fullUrl = await page.locator('#share-link-input').inputValue();
  expect(await page.evaluate(() => sessionStorage.getItem('copied'))).toBe(fullUrl);
  const recipient = await page.context().newPage();
  await recipient.goto(fullUrl, { waitUntil: 'domcontentloaded' });
  await expect(recipient.locator('.dzikir-recv-card')).toHaveCount(2);
  await expect(recipient.locator('.dzikir-recv-latin').first()).toHaveText(densePage.latin);
});

test('Cancelling native sharing leaves the clipboard and share sheet alone', async ({ page }) => {
  await mockLinkSharing(page, 'cancel');
  await openShare(page, { ...shortItem, pages: [shortPage, shortPage] });
  await expect(page.locator('.dzikir-share-preview-img')).toHaveAttribute('alt', /mengimpor seluruh 2 halaman/);
  await page.getByRole('button', { name: 'Kirim Dzikir Lengkap' }).click();
  expect(await page.evaluate(() => sessionStorage.getItem('sent'))).toBeTruthy();
  expect(await page.evaluate(() => sessionStorage.getItem('copied'))).toBeNull();
  await expect(page.locator('#share-dzikir-modal')).toBeVisible();
});

test('Full transfer remains available after PNG generation fails', async ({ page }) => {
  await mockLinkSharing(page, 'clipboard');
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.toBlob = (done) => done(null);
  });
  await openShare(page, shortItem);
  await expect(page.locator('#share-dzikir-modal [role="alert"]')).toBeVisible();
  await page.getByRole('button', { name: 'Kirim Dzikir Lengkap' }).click();
  const fullUrl = await page.locator('#share-link-input').inputValue();
  expect(await page.evaluate(() => sessionStorage.getItem('copied'))).toBe(fullUrl);
  expect(fullUrl).toContain('#d=');
});
