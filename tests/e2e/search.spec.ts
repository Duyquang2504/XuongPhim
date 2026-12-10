import { expect, test } from '@playwright/test';

test('search combines providers, deduplicates and opens NguonC exclusive movies', async ({ page }) => {
  await page.goto('/tim-kiem?q=hop-nhat');
  await expect(page.locator('.grid .card')).toHaveCount(3);
  await expect(page.locator('.grid .card').filter({ has: page.locator('h3 a[href="/phim/dem-dien-anh"]') })).toHaveCount(1);
  await page.locator('.grid h3 a[href="/phim/chi-co-nguonc"]').click();
  await expect(page).toHaveURL(/\/phim\/chi-co-nguonc$/, { timeout: 15000 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Chỉ có NguồnC');
  await page.locator('.detail-watch').click();
  await expect(page).toHaveURL(/\/xem\/chi-co-nguonc\/0\?server=1000$/);
  await expect(page.getByRole('group', { name: 'Máy chủ', exact: true }).getByRole('link')).toHaveCount(1);
  await expect(page.locator('.player iframe')).toHaveAttribute('src', /\/player\/nguonc\/0$/);
});

test('quick results support typing, keyboard, dismissing and full search', async ({ page }, testInfo) => {
  await page.goto('/');
  const mobile = page.getByRole('button', { name: 'Mở tìm kiếm', exact: true });
  if (await mobile.isVisible()) await mobile.click();
  const input = page.getByRole('searchbox');
  await input.fill('hop-nhat');
  const quick = page.getByRole('region', { name: 'Kết quả tìm kiếm nhanh' });
  await expect(quick.locator('li')).toHaveCount(3);
  await expect(quick.getByRole('link', { name: /Chỉ có NguồnC/ })).toBeVisible();
  await quick.screenshot({ path: testInfo.outputPath('quick-search.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await input.press('ArrowDown');
  await expect(quick.locator('li a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(quick).toBeHidden();
  if (await mobile.isVisible()) await mobile.click();
  await input.fill('chi-co-nguonc');
  await expect(quick.locator('li')).toHaveCount(1);
  await quick.getByRole('link', { name: /Xem tất cả kết quả/ }).click();
  await expect(page).toHaveURL(/tim-kiem\?q=chi-co-nguonc$/);
  await expect(page.locator('.grid .card')).toHaveCount(1);
});

test('search remains available when either provider fails', async ({ page }) => {
  await page.goto('/tim-kiem?q=kk-down');
  await expect(page.locator('.grid .card')).toHaveCount(1);
  await expect(page.getByRole('status').filter({ hasText: 'Một nguồn phim' })).toBeVisible();
  await page.goto('/tim-kiem?q=nc-down');
  await expect(page.locator('.grid .card')).toHaveCount(2);
});

test('NguonC raw pages are fully packed and relevant results reach quick search', async ({ page, request }) => {
  const quick = await request.get('/api/search?q=federated-ranking');
  expect(quick.ok()).toBe(true);
  expect((await quick.json()).items[0].slug).toBe('nc-ranked-10');
  await page.goto('/tim-kiem?q=federated-ranking');
  await expect(page.locator('.grid h3 a').first()).toHaveText('Federated Ranking');
  for (const index of [0, 9, 10, 19, 23]) await expect(page.locator(`.grid h3 a[href="/phim/nc-ranked-${index}"]`)).toBeVisible();
  await page.getByRole('link', { name: 'Trang sau', exact: true }).click();
  await expect(page).toHaveURL(/page=2$/);
  await expect(page.locator('.grid h3 a[href="/phim/nc-ranked-24"]')).toBeVisible();
  await expect(page.locator('.grid h3 a[href="/phim/nc-ranked-10"]')).toHaveCount(0);
});
