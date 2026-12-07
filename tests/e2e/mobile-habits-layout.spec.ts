import { expect, type Page, test } from '@playwright/test';

test.use({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true });
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

async function openHabits(page: Page): Promise<void> {
  await page.goto('/');
  await page.locator('#mode-habit-btn').click();
}

async function addHabit(page: Page, name: string, description = ''): Promise<void> {
  await page.getByRole('button', { name: /Tambah Kebiasaan/ }).click();
  await page.locator('#habit-input-name').fill(name);
  if (description) await page.locator('#habit-input-desc').fill(description);
  await page.locator('#habit-modal').getByRole('button', { name: 'Simpan' }).click();
  await expect(page.locator('#habit-modal')).toBeHidden();
}

test('Habit Add opens on its heading and weekdays keep usable touch targets', async ({ page }) => {
  await openHabits(page);
  await page.getByRole('button', { name: /Tambah Kebiasaan/ }).click();
  await expect(page.locator('#habit-modal-title')).toBeFocused();
  await page.locator('#habit-schedule-type').selectOption('specific');
  const days = page.locator('.day-checkbox-label');
  await expect(days).toHaveCount(7);
  for (const day of await days.all()) {
    const size = await day.boundingBox();
    expect(size?.width).toBeGreaterThanOrEqual(48);
    expect(size?.height).toBeGreaterThanOrEqual(48);
  }
  const weekday = days.first().getByRole('checkbox');
  const wasChecked = await weekday.isChecked();
  await days.first().tap();
  await expect(weekday).toBeChecked({ checked: !wasChecked });
});

test('Habit detail fits long copy and exposes a compact date picker', async ({ page }) => {
  await openHabits(page);
  const name = 'Membaca Al-Qur’an dan merenungkan terjemahan setelah salat Subuh';
  const desc = 'Baca satu halaman dengan perlahan dan tulis ringkasan ayat yang berkesan hari ini.';
  await addHabit(page, name, desc);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await page.locator('.habit-detail-trigger').click();
  const title = page.locator('#habit-detail-title');
  const description = page.locator('#habit-detail-desc');
  await expect(title).toHaveText(name);
  await expect(description).toHaveText(desc);
  for (const text of [title, description]) {
    await expect.poll(() => text.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThan(2);
  }

  const dates = page.getByRole('combobox', { name: 'Pilih tanggal untuk dicatat' });
  await expect(dates).toBeVisible();
  expect((await dates.boundingBox())?.height).toBeGreaterThanOrEqual(48);
  await expect(page.locator('#calendar-picker-grid')).toBeHidden();
  await dates.selectOption({ index: 1 });
  await expect(page.locator('#habit-log-modal')).toBeVisible();
});

test('a habit can move within its routine by keyboard or tap', async ({ page }) => {
  await openHabits(page);
  await addHabit(page, 'Baca halaman pertama');
  await addHabit(page, 'Baca halaman kedua');
  const titles = page.locator('.habit-card .habit-title');
  await expect(titles).toHaveText(['Baca halaman pertama', 'Baca halaman kedua']);
  await page.locator('.habit-detail-trigger').filter({ hasText: 'Baca halaman kedua' }).click();
  await page.locator('.habit-detail-reorder summary').press('Enter');
  await page.getByRole('button', { name: 'Pindah ke atas' }).press('Enter');
  await expect(page.locator('.habit-detail-reorder [role="status"]')).toHaveText('Urutan 1 dari 2');
  await page.getByRole('button', { name: 'Pindah ke bawah' }).tap();
  await expect(page.locator('.habit-detail-reorder [role="status"]')).toHaveText('Urutan 2 dari 2');
  await page.getByRole('button', { name: 'Pindah ke atas' }).tap();
  await page.locator('#habit-detail-modal').getByRole('button', { name: 'Kembali' }).click();
  await expect(titles).toHaveText(['Baca halaman kedua', 'Baca halaman pertama']);
});
