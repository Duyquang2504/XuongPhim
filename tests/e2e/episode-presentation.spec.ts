import { expect, test } from '@playwright/test';

test('NguonC numeric episodes are labeled consistently and open the correct episode', async ({ page }) => {
  await page.goto('/xem/numeric-episodes/0?server=1000');
  const episodes = page.getByLabel('Chọn tập', { exact: true });
  await expect(episodes.getByRole('link')).toHaveText(['Tập 1', 'Tập 2']);
  await episodes.getByRole('link', { name: 'Tập 2', exact: true }).click();
  await expect(page).toHaveURL(/\/1\?server=1000$/);
  await expect(page.locator('.player iframe')).toHaveAttribute('src', /\/player\/nguonc\/1$/);
});

test('feature films offer illustrated play cards for both sources', async ({ page }, testInfo) => {
  await page.goto('/phim/feature-demo');
  const cards = page.locator('.feature-play-card');
  await expect(cards).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Danh sách tập', exact: true })).toHaveCount(0);
  for (const card of await cards.all()) {
    await expect(card.locator('img')).toBeVisible();
    await expect(card.locator('.feature-play-cta')).toHaveText('Xem bản này');
    await expect(card.locator('.feature-play-title')).toHaveText('Chuyến Tàu Qua Những Vì Sao');
  }
  await page.locator('.feature-play-section').screenshot({ path: testInfo.outputPath('feature-play-cards.png') });
  await cards.filter({ hasText: '(NC)' }).click();
  await expect(page).toHaveURL(/\/xem\/feature-demo\/0\?server=1000$/);
  await expect(page.locator('.player iframe')).toHaveAttribute('src', /\/player\/nguonc\/0$/);
  await expect(page.locator('.feature-play-card.is-playing .feature-play-cta')).toHaveText('Đang phát');
  await page.locator('.feature-play-card').filter({ hasText: '(KK)' }).click();
  await expect(page).toHaveURL(/server=0$/);
  await expect(page.locator('.player iframe')).toHaveAttribute('src', /\/player\/0\/0$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('NguonC-only films use the same feature card layout', async ({ page }) => {
  await page.goto('/phim/feature-nc-only');
  await expect(page.locator('.feature-play-card')).toHaveCount(1);
  await page.locator('.feature-play-card').click();
  await expect(page).toHaveURL(/\/xem\/feature-nc-only\/0\?server=1000$/);
  await expect(page.locator('.player iframe')).toHaveAttribute('src', /\/player\/nguonc\/0$/);
});
