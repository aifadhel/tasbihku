import { expect, type Locator, type Page, test } from '@playwright/test';

const istighfar = {
  arabic: 'أَسْتَغْفِرُ اللَّهَ',
  latin: 'Astaghfirullah.',
  translation: 'Aku memohon ampun kepada Allah.',
  reference: 'HR. Muslim no. 591',
  target: 33
};
const shortDhikr = { name: 'Istighfar', pages: [istighfar] };

function denseLatin(seed: number): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  return Array.from({ length: 320 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return alphabet.charAt(seed >>> 26);
  }).join('');
}

const multiPageDhikr = {
  name: 'Shalawat Nabi',
  pages: Array.from({ length: 5 }, (_, i) => ({
    arabic: 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ',
    latin: denseLatin(i + 1),
    translation: 'Ya Allah, limpahkanlah rahmat kepada Nabi Muhammad dan keluarganya.',
    reference: "HR. An-Nasa'i",
    target: i + 10
  }))
};

const formats = [
  { name: 'Feed', label: '4:5 Feed', height: 1350 },
  { name: 'Story', label: '9:16 Story', height: 1920 },
  { name: 'Square', label: '1:1 Persegi', height: 1080 }
];

test.use({ viewport: { width: 375, height: 667 }, ignoreHTTPSErrors: true });

async function openCard(page: Page, item: typeof shortDhikr, format: (typeof formats)[number]): Promise<Locator> {
  const bytes = new TextEncoder().encode(JSON.stringify(item));
  const token = btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  await page.goto(`/#dzikir=${token}`, { waitUntil: 'domcontentloaded' });
  await page.locator('.dzikir-recv-save').click();
  await page.getByRole('button', { name: `Bagikan ${item.name}`, exact: true }).click();
  const formatButton = page.getByRole('button', { name: format.label, exact: true });
  await formatButton.click();
  await expect(formatButton).toHaveAttribute('aria-pressed', 'true');
  return page.locator('.dzikir-share-preview-img');
}

async function verifyPreview(image: Locator, height: number): Promise<void> {
  await expect(image).toBeVisible();
  const info = await image.evaluate(async (element: HTMLImageElement) => {
    await element.decode();
    const { width, height, left, right } = element.getBoundingClientRect();
    let storyMarginsClear = true;
    if (element.naturalHeight === 1920) {
      const canvas = document.createElement('canvas');
      canvas.width = element.naturalWidth;
      canvas.height = element.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas 2D context unavailable');
      ctx.drawImage(element, 0, 0);
      const matte = ctx.getImageData(0, 0, 1, 1).data;
      // Allow the one-pixel panel outline around y=248..1628.
      const bands = [ctx.getImageData(0, 0, canvas.width, 247), ctx.getImageData(0, 1629, canvas.width, 291)];
      storyMarginsClear = bands.every(({ data }) => data.every((value, i) => value === matte[i % 4]));
    }
    return {
      width: element.naturalWidth,
      height: element.naturalHeight,
      previewRatio: width / height,
      withinViewport: left >= 0 && right <= window.innerWidth,
      storyMarginsClear
    };
  });
  expect(info).toMatchObject({ width: 1080, height, withinViewport: true, storyMarginsClear: true });
  expect(info.previewRatio).toBeCloseTo(1080 / height, 2);
}

async function saveExport(page: Page, filename: string): Promise<void> {
  await page.getByText('Opsi lainnya', { exact: true }).click();
  const downloaded = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Unduh Kartu PNG' }).click();
  const file = await downloaded;
  expect(file.suggestedFilename()).toMatch(/\.png$/);
  await file.saveAs(test.info().outputPath(filename));
}

async function importCompressedCard(page: Page, image: Locator, width: number): Promise<void> {
  const jpeg = await image.evaluateHandle(async (element: HTMLImageElement, width) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = Math.round((width * element.naturalHeight) / element.naturalWidth);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable');
    ctx.drawImage(element, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((image) => (image ? resolve(image) : reject(new Error('JPEG encoding failed'))), 'image/jpeg', 0.8)
    );
    return new File([blob], 'compressed-card.jpg', { type: blob.type });
  }, width);

  try {
    await page.locator('#share-dzikir-modal .dzikir-modal-close').click();
    await page.getByRole('button', { name: 'Terima Dzikir' }).click();
    await page.locator('#receive-qr-file').evaluate((input: HTMLInputElement, file: File) => {
      const transfer = new DataTransfer();
      transfer.items.add(file);
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', { bubbles: true }));
    }, jpeg);
  } finally {
    await jpeg.dispose();
  }
}

for (const format of formats) {
  test(`${format.name} exports a concise Emerald card and imports it at 360px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const image = await openCard(page, shortDhikr, format);
    await page.getByRole('button', { name: 'Latin', exact: true }).click();
    await verifyPreview(image, format.height);
    await saveExport(page, 'emerald.png');
    await importCompressedCard(page, image, 360);
    await expect(page.locator('#receive-preview-name')).toHaveText(shortDhikr.name);
    await expect(page.locator('.dzikir-recv-arabic')).toHaveText(istighfar.arabic);
    expect(errors).toEqual([]);
  });

  test(`${format.name} exports a dense Parchment card and imports the selected page at 540px`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    const image = await openCard(page, multiPageDhikr, format);
    await page.getByRole('button', { name: 'Kertas', exact: true }).click();
    await page.getByRole('button', { name: 'Halaman berikutnya' }).click();
    await expect(image).toHaveAttribute('alt', /mengimpor halaman 2 saja/);
    await verifyPreview(image, format.height);
    await saveExport(page, 'parchment.png');
    await importCompressedCard(page, image, 540);
    await expect(page.locator('#receive-preview-name')).toHaveText(multiPageDhikr.name);
    await expect(page.locator('.dzikir-recv-card')).toHaveCount(1);
    await expect(page.locator('.dzikir-recv-latin')).toHaveText(denseLatin(2));
    expect(errors).toEqual([]);
  });
}
