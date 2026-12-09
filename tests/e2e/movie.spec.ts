import { expect, test } from '@playwright/test';

test('home, metadata and API are available', async ({ page, request }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Đêm điện ảnh');
  await expect(page.getByRole('heading', { name: 'Mới lên sóng' })).toBeVisible();
  const health = await request.get('/api/health');
  expect((await health.json()).status).toBe('ok');
  const detail = await request.get('/phim/dem-dien-anh');
  expect(await detail.text()).toContain('Đêm điện ảnh · Phim Đêm');
});

test('search and pagination preserve query', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('đêm');
  await page.getByRole('button', { name: 'Tìm kiếm', exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText('đêm');
  await page.getByRole('link', { name: 'Trang sau', exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  expect(new URL(page.url()).searchParams.get('q')).toBe('đêm');
  await expect(page.getByRole('link', { name: 'Chuyện đêm — trang 2', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.locator('.pager')).toContainText('Trang 1 / 2');
});

test('catalog filters navigate to dedicated routes', async ({ page }) => {
  await page.goto('/danh-sach/phim-bo');
  await page.getByRole('combobox', { name: 'Duyệt theo thể loại' }).selectOption('hanh-dong');
  await expect(page).toHaveURL(/the-loai\/hanh-dong/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hành động');
  await page.getByRole('combobox', { name: 'Duyệt theo thể loại' }).selectOption('khoa-hoc');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Khoa học');
  await page.goto('/the-loai/phim-hai');
  await expect(page).toHaveURL(/the-loai\/hai-huoc/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hài hước');
});

test('episode and server survive reload; invalid indices normalize', async ({ page }) => {
  await page.goto('/phim/dem-dien-anh');
  await page.getByRole('link', { name: 'Tập 2', exact: true }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/player\/0\/1$/);
  await page.reload();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/player\/0\/1$/);
  await page.getByRole('link', { name: 'Server 2', exact: true }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/player\/1\/0$/);
  await page.getByRole('link', { name: 'Tập tiếp', exact: true }).click();
  await expect(page.locator('iframe')).toHaveAttribute('src', /\/player\/1\/1$/);
  await page.goto('/xem/dem-dien-anh/999?server=999');
  await expect(page).toHaveURL(/\/xem\/dem-dien-anh\/0\?server=0$/);
});

test('favorites persist and support old storage format', async ({ page }) => {
  await page.goto('/phim/dem-dien-anh');
  const save = page.getByRole('button', { name: 'Yêu thích Đêm điện ảnh', exact: true });
  await expect(save).toBeEnabled();
  await save.click();
  await page.goto('/yeu-thich');
  await expect(page.getByRole('heading', { level: 3 })).toHaveText('Đêm điện ảnh');
  await page.reload();
  await expect(page.getByRole('heading', { level: 3 })).toHaveText('Đêm điện ảnh');
  await page.getByRole('button', { name: 'Bỏ yêu thích Đêm điện ảnh' }).click();
  await expect(page.getByText('Bộ sưu tập đang chờ bạn')).toBeVisible();
  await page.evaluate(() => localStorage.setItem('phim-dem:favorites', JSON.stringify([{ slug: 'phim-cu', name: 'Phim đã lưu trước đây', quality: 'HD' }])));
  await page.reload();
  await expect(page.getByRole('heading', { level: 3 })).toHaveText('Phim đã lưu trước đây');
});

test('storage events update favorites in another tab', async ({ page, context }) => {
  await page.goto('/yeu-thich');
  const other = await context.newPage();
  await other.goto('/phim/dem-dien-anh');
  await other.getByRole('button', { name: 'Yêu thích Đêm điện ảnh', exact: true }).click();
  await expect(page.getByRole('heading', { level: 3 })).toHaveText('Đêm điện ảnh');
  await other.close();
});

test('empty results and upstream errors have useful UI', async ({ page }) => {
  await page.goto('/tim-kiem?q=rong');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy phim' })).toBeVisible();
  await page.goto('/tim-kiem?q=loi-api');
  await expect(page.getByRole('main').getByRole('alert')).toContainText('Chưa tải được phim');
  await expect(page.getByRole('button', { name: 'Thử lại' })).toBeVisible();
});

test('unknown routes and movies show not found; API rejects arbitrary paths', async ({ page, request }) => {
  const response = await page.goto('/khong-co-trang-nay');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { name: 'Trang không tồn tại' })).toBeVisible();
  await page.goto('/phim/khong-ton-tai');
  await expect(page.getByRole('heading', { name: 'Trang không tồn tại' })).toBeVisible();
  expect((await request.get('/api/private')).status()).toBe(404);
  expect((await request.post('/api/phim/dem-dien-anh')).status()).toBe(405);
});

test('layout fits the viewport', async ({ page }) => {
  await page.goto('/');
  const overflows = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflows).toBe(false);
});
