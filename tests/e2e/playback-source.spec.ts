import { expect, test } from '@playwright/test';

test('visible server buttons retain episode and saved provider URL', async ({ page }) => {
  await page.goto('/xem/dem-dien-anh/1?server=0');
  const servers = page.getByRole('group', { name: 'Máy chủ', exact: true });
  await expect(servers.getByRole('link')).toHaveCount(3);
  for (const link of await servers.getByRole('link').all()) await expect(link).toBeVisible();
  await servers.locator('a[href$="server=1000"]').click();
  await expect(page).toHaveURL(/\/1\?server=1000$/);
  await expect(page.locator('.player iframe')).toHaveAttribute('src', /\/player\/nguonc\/1$/);
  await page.reload();
  await expect(servers.locator('a[href$="server=1000"]')).toHaveAttribute('aria-current', 'true');
  await page.getByRole('link', { name: 'Tập trước', exact: true }).click();
  await expect(page).toHaveURL(/\/0\?server=1000$/);
  await servers.locator('a[href$="server=0"]').click();
  await expect(page.locator('.player iframe')).toHaveAttribute('src', /\/player\/0\/0$/);
});

test('missing and unavailable sources are hidden and stale links recover', async ({ page }) => {
  for (const slug of ['nguonc-missing', 'nguonc-unavailable']) {
    await page.goto('/xem/' + slug + '/0?server=1000');
    await expect(page).toHaveURL(/server=0$/);
    const servers = page.getByRole('group', { name: 'Máy chủ', exact: true });
    await expect(servers.getByRole('link')).toHaveCount(2);
    await expect(servers.locator('a[href$="server=1000"]')).toHaveCount(0);
    await expect(page.locator('.player iframe')).toHaveAttribute('src', /\/player\/0\/0$/);
  }
});

test('compact season and server toolbar works on detail and watch pages', async ({ page }, testInfo) => {
  await page.goto('/phim/vu-tru-thu-nghiem-phan-2');
  const seasons = page.getByRole('button', { name: 'Chọn phần phim', exact: true });
  const servers = page.getByRole('group', { name: 'Máy chủ', exact: true });
  await expect(seasons).toContainText('Phần 2');
  await servers.locator('a[href$="server=1000"]').click();
  await expect(page.locator('.detail-watch')).toHaveAttribute('href', /server=1000$/);
  await page.locator('.detail-watch').click();
  await expect(page).toHaveURL(/\/xem\/vu-tru-thu-nghiem-phan-2\/0\?server=1000$/);
  await expect(servers.locator('a[href$="server=1000"]')).toHaveAttribute('aria-current', 'true');
  await expect(seasons).toContainText('Phần 2');
  await page.locator('.playback-toolbar').screenshot({ path: testInfo.outputPath('playback-toolbar.png') });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await seasons.click();
  await page.locator('.season-menu-option[href*="vu-tru-thu-nghiem-phan-3"]').click();
  await expect(page).toHaveURL(/vu-tru-thu-nghiem-phan-3/);
});

test('part numbers use film identity rather than metadata defaults or list position', async ({ page }, testInfo) => {
  await page.goto('/phim/numbered-series-3');
  const trigger = page.getByRole('button', { name: 'Chọn phần phim', exact: true });
  await expect(trigger).toContainText('Phần 3');
  await trigger.click();
  const options = page.locator('.season-menu-option');
  await expect(options.locator('strong')).toHaveText(['Phần 2', 'Phần 3', 'Phần 7']);
  await expect(options.filter({ hasText: 'Phần 3' })).toHaveAttribute('aria-current', 'page');
  await page.locator('.playback-toolbar').screenshot({ path: testInfo.outputPath('season-menu.png') });
  await trigger.press('ArrowDown');
  await expect(options.first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.locator('.season-menu')).not.toHaveAttribute('open');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.locator('.season-menu-option[href="/phim/numbered-series-7"]').click();
  await expect(page).toHaveURL(/numbered-series-7$/);
  await expect(trigger).toContainText('Phần 7');
  await page.locator('.detail-watch').click();
  await expect(page).toHaveURL(/\/xem\/numbered-series-7\/0\?server=0$/);
  await expect(trigger).toContainText('Phần 7');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('matches server aliases with differing release years beyond the first search page', async ({ page }) => {
  await page.goto('/phim/alias-series-2');
  const servers = page.getByRole('group', { name: 'Máy chủ', exact: true });
  await expect(servers.getByRole('link')).toHaveCount(3);
  await expect(servers.locator('a[href$="server=1000"]')).toBeVisible();
  await servers.locator('a[href$="server=1000"]').click();
  await expect(page.locator('.detail-watch')).toHaveAttribute('href', /server=1000$/);
  await page.locator('.detail-watch').click();
  await expect(page).toHaveURL(/\/xem\/alias-series-2\/0\?server=1000$/);
  await expect(page.locator('.player iframe')).toHaveAttribute('src', /\/player\/nguonc\/0$/);
});
