import { expect, test } from '@playwright/test';

test('home, metadata and API are available', async ({ page, request }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/XưởngPhim/);
  await expect(page.getByRole('banner').getByRole('link', { name: 'XưởngPhim — trang chủ', exact: true })).toBeVisible();
  const icon = await request.get('/icon.svg');
  expect(icon.ok()).toBe(true);
  expect(await icon.text()).toContain('#FF8A3D');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Đêm điện ảnh');
  await expect(page.getByRole('heading', { name: 'Mới lên sóng' })).toBeVisible();
  const health = await request.get('/api/health');
  expect((await health.json()).status).toBe('ok');
  const detail = await request.get('/phim/dem-dien-anh');
  expect(await detail.text()).toContain('Đêm điện ảnh · XưởngPhim');
});

test('search and pagination preserve query', async ({ page }) => {
  await page.goto('/');
  if (await page.getByRole('button', { name: 'Mở tìm kiếm', exact: true }).isVisible()) await page.getByRole('button', { name: 'Mở tìm kiếm', exact: true }).click();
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

test('numbered pagination jumps to a valid page and preserves search', async ({ page }, testInfo) => {
  await page.goto('/tim-kiem?q=nhieu-trang');
  const pager = page.getByRole('navigation', { name:'Phân trang', exact:true });
  await expect(pager.getByRole('link', { name:'Trang 1', exact:true })).toHaveAttribute('aria-current', 'page');
  await expect(pager.getByRole('link', { name:'Trang 2', exact:true })).toHaveText('2');
  await expect(pager.getByRole('link', { name:'Trang sau', exact:true })).toHaveText('>');
  await expect(pager.getByRole('button', { name:'Trang trước', exact:true })).toBeDisabled();
  await pager.getByRole('link', { name:'Trang 3', exact:true }).click();
  await expect(pager.getByRole('link', { name:'Trang 4', exact:true })).toBeVisible();
  await pager.getByRole('link', { name:'Trang 4', exact:true }).click();
  await expect(pager.getByRole('link', { name:'Trang 5', exact:true })).toBeVisible();
  await pager.getByRole('link', { name:'Trang 1', exact:true }).click();
  const gap = pager.getByRole('button', { name:'Nhập số trang', exact:true });
  await gap.click();
  const dialog = page.getByRole('dialog', { name:'Đi đến trang', exact:true });
  const input = dialog.getByRole('spinbutton', { name:'Số trang', exact:true });
  await expect(dialog).toBeVisible();
  await expect(input).toBeFocused();
  await input.fill('51');
  await dialog.getByRole('button', { name:'Đi đến', exact:true }).click();
  await expect(dialog.getByRole('alert')).toContainText('1 đến 50');
  await input.fill('25');
  await page.screenshot({ path:testInfo.outputPath('page-jump.png') });
  await input.press('Enter');
  await expect(page).toHaveURL(/q=nhieu-trang&page=25$/);
  await expect(pager.getByRole('link', { name:'Trang 25', exact:true })).toHaveAttribute('aria-current', 'page');
  await expect(pager.getByRole('link', { name:'Trang 26', exact:true })).toBeVisible();
  await pager.getByRole('button', { name:'Nhập số trang', exact:true }).first().click();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await pager.getByRole('link', { name:'Trang trước', exact:true }).click();
  await expect(page).toHaveURL(/q=nhieu-trang&page=24$/);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  if (testInfo.project.name === 'mobile') {
    const title = page.locator('.grid .card h3').first();
    await expect(title).toHaveCSS('white-space', 'nowrap');
    await expect(title).toHaveCSS('text-overflow', 'ellipsis');
    expect(await title.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
    const foot = page.locator('.grid .card-foot').first();
    const original = (await foot.locator('p').boundingBox())!;
    const heart = (await foot.locator('.save-mini').boundingBox())!;
    expect(Math.abs(original.y + original.height / 2 - heart.y - heart.height / 2)).toBeLessThan(2);
    await page.screenshot({ path:testInfo.outputPath('mobile-titles.png'), fullPage:true });
  }
});

test('play control turns orange when directly hovered', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Hover requires a mouse');
  await page.goto('/tim-kiem?q=nhieu-trang');
  const poster = page.locator('.grid .poster').first();
  await poster.hover({ position:{ x:12, y:12 } });
  const play = poster.locator('.card-play');
  await expect(play).toHaveCSS('opacity', '1');
  await play.hover();
  await expect(play).toHaveCSS('background-color', 'rgb(255, 138, 61)');
  await expect(play).toHaveCSS('color', 'rgb(8, 15, 28)');
  await page.mouse.move(0, 0);
  await expect(play).toHaveCSS('opacity', '0');
});

test('catalog filters navigate to dedicated routes', async ({ page }, testInfo) => {
  await page.goto('/danh-sach/phim-bo');
  if (testInfo.project.name === 'mobile') {
    const toggle = page.getByRole('button', { name:'Bộ lọc', exact:true });
    await expect(page.getByRole('combobox', { name:'Duyệt theo thể loại' })).toBeHidden();
    await toggle.click();
    const positions = await page.locator('.filters select').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().top));
    expect(new Set(positions).size).toBe(1);
    await page.getByRole('button', { name:'Đóng bộ lọc', exact:true }).click();
    await expect(page.getByRole('combobox', { name:'Duyệt theo thể loại' })).toBeHidden();
    await toggle.click();
  }
  await page.getByRole('combobox', { name: 'Duyệt theo thể loại' }).selectOption('hanh-dong');
  await expect(page).toHaveURL(/the-loai\/hanh-dong/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hành động');
  if (testInfo.project.name === 'mobile') await page.getByRole('button', { name:'Bộ lọc', exact:true }).click();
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

test('mobile navigation opens from the left while desktop keeps its navbar', async ({ page }, testInfo) => {
  await page.goto('/');
  const toggle = page.getByRole('button', { name: 'Mở menu điều hướng', exact: true });
  if (testInfo.project.name === 'desktop') {
    await expect(toggle).toBeHidden();
    await expect(page.getByRole('navigation', { name: 'Điều hướng chính', exact: true })).toBeVisible();
    return;
  }
  await expect(page.getByRole('navigation', { name: 'Điều hướng chính', exact: true })).toBeHidden();
  await toggle.click();
  const navigation = page.getByRole('navigation', { name: 'Điều hướng di động', exact: true });
  await expect(navigation).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('mobile-menu.png') });
  await navigation.getByRole('link', { name: 'Phim bộ', exact: true }).click();
  await expect(page).toHaveURL(/\/danh-sach\/phim-bo$/);
  await expect(navigation).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Mở menu điều hướng', exact: true })).toHaveAttribute('aria-expanded', 'false');
});

test('home banner shows eighteen movies in groups of six and scrolls to the catalog', async ({ page }, testInfo) => {
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'Phim mới cập nhật', exact: true });
  await expect(hero.locator('.hero-slide')).toHaveCount(18);
  await expect(hero.locator('.hero-thumbnail-page:not([inert]) .hero-thumbnail')).toHaveCount(6);
  const box = await hero.boundingBox();
  const viewport = page.viewportSize()!;
  if (viewport.width <= 760) expect(box!.height).toBeLessThan(viewport.height);
  else expect(box!.height).toBeGreaterThanOrEqual(viewport.height);
  expect(Math.abs(box!.width - viewport.width)).toBeLessThan(1);
  const header = page.getByRole('banner');
  await expect(header).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  if (viewport.width <= 760) await hero.locator('.hero-mobile-pagination button').nth(2).click();
  else await hero.getByRole('button', { name: 'Hiển thị phim 3: Hành trình mới', exact: true }).click();
  await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Hành trình mới');
  await expect(hero.getByRole('link', { name: 'Xem ngay', exact: true })).toHaveAttribute('href', '/xem/hanh-trinh-moi/0');
  await expect(hero.locator('.hero-thumbnail img')).toHaveCount(18);
  await expect(hero.locator('.hero-rating')).toContainText('8.2');
  await expect(hero.locator('.hero-meta')).toContainText('2026');
  await expect(hero.locator('.hero-quality')).toHaveText('HD');
  if (viewport.width <= 760) await hero.locator('.hero-mobile-pagination button').nth(3).click();
  else await hero.getByRole('button', { name: 'Hiển thị phim 4: Phía sau ánh đèn', exact: true }).click();
  await expect(hero.getByRole('heading', { level: 1 })).toHaveText('Phía sau ánh đèn');
  await expect(hero.locator('.hero-controls')).toHaveCount(0);
  if (viewport.width <= 760) {
    const dots = hero.locator('.hero-mobile-pagination button');
    await expect(dots).toHaveCount(18);
    await expect(hero.locator('.hero-thumbnail-slider')).toBeHidden();
    await dots.nth(17).click();
    await hero.evaluate(element => {
      const start = new Touch({ identifier:1, target:element, clientX:280, clientY:200 });
      const end = new Touch({ identifier:1, target:element, clientX:80, clientY:200 });
      element.dispatchEvent(new TouchEvent('touchstart', { bubbles:true, touches:[start] }));
      element.dispatchEvent(new TouchEvent('touchend', { bubbles:true, changedTouches:[end] }));
    });
    await expect(dots.first()).toHaveAttribute('aria-pressed', 'true');
    await hero.evaluate(element => {
      const start = new Touch({ identifier:1, target:element, clientX:200, clientY:100 });
      const end = new Touch({ identifier:1, target:element, clientX:130, clientY:400 });
      element.dispatchEvent(new TouchEvent('touchstart', { bubbles:true, touches:[start] }));
      element.dispatchEvent(new TouchEvent('touchend', { bubbles:true, changedTouches:[end] }));
    });
    await expect(dots.first()).toHaveAttribute('aria-pressed', 'true');
    const poster = hero.locator('.hero-mobile-poster.is-active');
    await expect(poster).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(async () => { const rect = (await poster.boundingBox())!; return Math.abs(rect.x + rect.width / 2 - viewport.width / 2); }).toBeLessThan(6);
    const sidePoster = hero.locator('.hero-mobile-poster[aria-hidden="false"]:not(.is-active)').first();
    await expect.poll(async () => (await poster.boundingBox())!.height - (await sidePoster.boundingBox())!.height).toBeGreaterThan(40);
    expect((await sidePoster.boundingBox())!.y).toBeGreaterThan((await poster.boundingBox())!.y + 20);
    await expect(hero.getByRole('heading', { level:1 })).toHaveText('Đêm điện ảnh');
  } else {
    await hero.locator('.hero-thumbnail-slider').hover();
    await hero.getByRole('button', { name: 'Nhóm phim banner tiếp theo', exact: true }).click();
    await expect(hero.locator('.hero-thumbnail.is-active')).toHaveAttribute('aria-label', /^Hiển thị phim 7:/);
    await hero.getByRole('button', { name: 'Nhóm phim banner tiếp theo', exact: true }).click();
    await expect(hero.locator('.hero-thumbnail.is-active')).toHaveAttribute('aria-label', /^Hiển thị phim 13:/);
    await expect(hero.getByRole('button', { name: 'Nhóm phim banner tiếp theo', exact: true })).toBeDisabled();
    await hero.getByRole('button', { name: /^Hiển thị phim 18:/ }).click();
    await expect(hero.locator('.hero-thumbnail.is-active')).toHaveAttribute('aria-label', /^Hiển thị phim 18:/);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('home-banner.png') });
  if (viewport.width <= 760) await page.locator('#home-content').scrollIntoViewIfNeeded();
  else await hero.getByRole('link', { name: 'Khám phá thêm', exact: true }).click();
  await expect(header).toHaveClass(/is-scrolled/);
  await expect(header).toHaveCSS('background-color', /^rgba\(16, 27, 45, 0\.96\d*\)$/);
});

test('catalog shelves contain fifteen films and reveal arrows on desktop hover', async ({ page }, testInfo) => {
  await page.goto('/');
  const shelf = page.getByRole('region', { name: 'Phim lẻ', exact: true });
  await expect(shelf.locator('.shelf-slide')).toHaveCount(15);
  if (testInfo.project.name === 'desktop') {
    await shelf.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    await expect(shelf.locator('.shelf-controls')).toHaveCSS('opacity', '0');
    await shelf.locator('.shelf-slider').hover();
    await expect(shelf.locator('.shelf-controls')).toHaveCSS('opacity', '1');
    await shelf.getByRole('button', { name: 'Phim tiếp theo trong Phim lẻ', exact: true }).click();
    await expect.poll(() => shelf.locator('.shelf-track').evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  }
});

test('anime section follows animation, shows twenty alternating cards and opens its own list', async ({ page, request }) => {
  await page.goto('/');
  const anime = page.getByRole('region', { name: 'Anime cuồng nhiệt', exact: true });
  await expect(anime.locator('.shelf-slide')).toHaveCount(20);
  await expect.poll(() => anime.locator('.poster').nth(0).evaluate(element => getComputedStyle(element).clipPath)).toContain('anime-left');
  await expect.poll(() => anime.locator('.poster').nth(1).evaluate(element => getComputedStyle(element).clipPath)).toContain('anime-right');
  await expect(anime.locator('.poster .quality')).toHaveCount(0);
  await expect(anime.locator('.poster .episode')).toHaveCount(0);
  await expect(anime.locator('.anime-card-badges')).toHaveCount(20);
  await expect(anime.locator('.anime-card-episode').first()).toHaveText('2 / 2');
  const sections = await page.locator('.movie-shelf h2').allTextContents();
  expect(sections.indexOf('Anime cuồng nhiệt')).toBe(sections.indexOf('Hoạt hình') + 1);
  const response = await request.get('/api/anime?country=trung-quoc&limit=100');
  expect(response.ok()).toBe(true);
  const body = await response.json();
  expect(body.data.items).toHaveLength(20);
  expect(body.data.items[0].country[0].slug).toBe('nhat-ban');
  await anime.getByRole('link', { name: /Xem tất cả/ }).click();
  await expect(page).toHaveURL(/\/danh-sach\/anime$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Anime cuồng nhiệt');
  await page.getByRole('link', { name: 'Trang sau', exact: true }).click();
  await expect(page).toHaveURL(/\/danh-sach\/anime\?page=2$/);
  await expect(page.getByRole('link', { name: 'Anime Nhật 1', exact: true })).toBeVisible();
});

test('Western action section uses ticket cards and opens its curated catalog', async ({ page, request }, testInfo) => {
  await page.goto('/');
  const shelf = page.getByRole('region', { name: 'Bom tấn Âu Mỹ', exact: true });
  await expect(shelf.locator('.cinema-card')).toHaveCount(20);
  await expect(shelf.locator('.cinema-poster-outline')).toHaveCount(20);
  if (page.viewportSize()!.width <= 760) {
    const first = (await shelf.locator('.shelf-slide').nth(0).boundingBox())!;
    const second = (await shelf.locator('.shelf-slide').nth(1).boundingBox())!;
    expect(Math.abs(first.y - second.y)).toBeLessThan(2);
    expect(second.x).toBeGreaterThanOrEqual(first.x + first.width);
    expect(first.width).toBeGreaterThanOrEqual(190);
    await shelf.screenshot({ path:testInfo.outputPath('western-mobile.png') });
  }
  await expect(shelf.locator('.anime-card-episode').first()).toHaveText('Full');
  await expect.poll(() => shelf.locator('.poster').first().evaluate(element => getComputedStyle(element).clipPath)).toContain('cinema');
  const sections = await page.locator('.movie-shelf h2').allTextContents();
  expect(sections.indexOf('Bom tấn Âu Mỹ')).toBe(sections.indexOf('Anime cuồng nhiệt') + 1);
  const response = await request.get('/api/bom-tan-au-my?country=nhat-ban&category=tinh-cam');
  expect(response.ok()).toBe(true);
  const body = await response.json();
  expect(body.data.items).toHaveLength(20);
  expect(body.data.items[0].country[0].slug).toBe('au-my');
  expect(body.data.items[0].category[0].slug).toBe('hanh-dong');
  await shelf.getByRole('link', { name: /Xem tất cả/ }).click();
  await expect(page).toHaveURL(/\/danh-sach\/bom-tan-au-my$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bom tấn Âu Mỹ');
  await page.getByRole('link', { name: 'Trang sau', exact: true }).click();
  await expect(page).toHaveURL(/\/danh-sach\/bom-tan-au-my\?page=2$/);
});

test('mobile search replaces the header and restores it when dismissed', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'mobile', 'Mobile search layout');
  await page.goto('/');
  const open = page.getByRole('button', { name: 'Mở tìm kiếm', exact: true });
  await expect(page.getByRole('searchbox')).toBeHidden();
  await open.click();
  const input = page.getByRole('searchbox');
  await expect(input).toBeFocused();
  await expect(page.getByRole('banner').getByRole('link', { name: 'XưởngPhim — trang chủ', exact: true })).toBeHidden();
  await expect(page.locator('.account-control')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Mở menu điều hướng', exact: true })).toBeHidden();
  await page.getByRole('button', { name: 'Đóng tìm kiếm', exact: true }).click();
  await expect(open).toBeVisible();
  await open.click();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
});

test('one grouped card opens details with a season dropdown and keeps the selected season watch URL', async ({ page }) => {
  await page.goto(`/tim-kiem?q=${encodeURIComponent('Vũ Trụ Thử Nghiệm')}`);
  await expect(page.locator('.grid .card')).toHaveCount(1);
  await page.getByRole('link', { name: 'Vũ Trụ Thử Nghiệm', exact: true }).click();
  await expect(page).toHaveURL(/\/phim\/vu-tru-thu-nghiem-phan-1$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Vũ Trụ Thử Nghiệm (Phần 1)');
  const seasons = page.getByRole('button', { name: 'Chọn phần phim', exact: true });
  await expect(seasons).toContainText('Phần 1');
  await seasons.click();
  await expect(page.locator('.season-menu-option')).toHaveCount(5);
  await page.locator('.season-menu-option[href="/phim/vu-tru-thu-nghiem-phan-3"]').click();
  await expect(page).toHaveURL(/\/phim\/vu-tru-thu-nghiem-phan-3$/);
  await page.getByRole('link', { name: 'Xem phim', exact: true }).click();
  await expect(page).toHaveURL(/\/xem\/vu-tru-thu-nghiem-phan-3\/0\?server=0$/);
  await seasons.click();
  await page.locator('.season-menu-option[href*="vu-tru-thu-nghiem-phan-5"]').click();
  await expect(page).toHaveURL(/\/xem\/vu-tru-thu-nghiem-phan-5\/0\?server=0$/);
  await page.goto('/bo-phim/vu-tru-thu-nghiem-phan-2');
  await expect(page).toHaveURL(/\/phim\/vu-tru-thu-nghiem-phan-2$/);
});

test('movie detail tabs expose episodes, cast and a keyboard-dismissible photo gallery', async ({ page }, testInfo) => {
  await page.goto('/phim/long-description');
  await expect(page.locator('.detail-synopsis')).toBeVisible();
  await expect(page.locator('.detail-facts-panel')).toHaveCount(0);
  await expect(page.locator('.detail-release-status')).toHaveCount(0);
  const paragraph = page.locator('.detail-synopsis p');
  const collapsedHeight = (await paragraph.boundingBox())!.height;
  await page.getByRole('button', { name:/Xem thêm/ }).click();
  await expect(page.locator('.detail-synopsis button')).toHaveAttribute('aria-expanded', 'true');
  expect((await paragraph.boundingBox())!.height).toBeGreaterThan(collapsedHeight);
  await page.getByRole('button', { name:/Thu gọn/ }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.detail-synopsis button')).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.detail-synopsis')).toBeVisible();
  await expect(page.locator('.detail-banner img')).toHaveAttribute('src', /backdrop.svg$/);
  await expect(page.getByRole('tab', { name: 'Tập phim', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tabpanel', { name: 'Tập phim', exact: true }).locator('.episodes a')).toHaveCount(2);
  await page.getByRole('tab', { name: /Diễn viên/ }).click();
  await expect(page.locator('.detail-person h3')).toHaveText('Diễn viên mẫu');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: /Gallery/ })).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('.detail-gallery-photo')).toHaveCount(2);
  await page.getByRole('button', { name: 'Xem Ảnh nền', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Ảnh phim', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.detail-lightbox-image')).toHaveAttribute('src', /backdrop.svg$/);
  await dialog.getByRole('button', { name: 'Ảnh tiếp theo', exact: true }).click();
  await expect(dialog.locator('.detail-lightbox-image')).toHaveAttribute('src', /poster.svg$/);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await page.getByRole('tab', { name: 'Tập phim', exact: true }).click();
  await expect(page.getByRole('tabpanel', { name: 'Tập phim', exact: true })).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: testInfo.outputPath('movie-detail.png'), fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});
