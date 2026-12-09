import { expect, test, type Page } from '@playwright/test';

const owner = '11111111-1111-4111-8111-111111111111';
async function mockAccount(page: Page, failRead = false, options: { position?: number; duration?: number; failDelete?: boolean; historyCount?: number } = {}) {
  const row = { user_id: owner, movie_slug: 'progress-demo', title: 'Phim đang xem', episode: 0, server: 0, episode_name: 'Tập 1', position: 290, duration: 900, completed: false };
  let stored = { ...row, position: options.position ?? row.position, duration: options.duration ?? row.duration };
  let deleted = false;
  const writes: Record<string, unknown>[] = [];
  await page.addInitScript(({ owner }) => {
    if (!localStorage.getItem('test-session-seeded')) {
      const exp = Math.floor(Date.now() / 1000) + 3600;
      const payload = btoa(JSON.stringify({ sub: owner, exp, role: 'authenticated' }));
      localStorage.setItem('sb-test-project-auth-token', JSON.stringify({
        access_token: `eyJhbGciOiJIUzI1NiJ9.${payload}.test`, refresh_token: 'test-refresh', token_type: 'bearer', expires_at: exp, expires_in: 3600,
        user: { id: owner, aud: 'authenticated', role: 'authenticated', email: 'test@example.com', app_metadata: { provider: 'google' }, user_metadata: { full_name: 'Người xem thử' }, created_at: new Date().toISOString() },
      }));
      localStorage.setItem('test-session-seeded', 'true');
    }
    const descriptor = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'src')!;
    Object.defineProperty(HTMLMediaElement.prototype, 'src', { ...descriptor, set(value: string) {
      if (value.endsWith('/test-stream.m3u8')) {
        Object.defineProperty(this, 'duration', { configurable: true, value: 900 });
        setTimeout(() => this.dispatchEvent(new Event('loadedmetadata')), 10);
      } else descriptor.set!.call(this, value);
    } });
    HTMLMediaElement.prototype.canPlayType = () => 'probably';
  }, { owner });
  await page.route('https://test-project.supabase.co/**', async route => {
    const request = route.request();
    if (request.url().includes('/auth/v1/logout')) return route.fulfill({ status: 204 });
    if (request.url().includes('/rest/v1/watch_progress')) {
      if (request.method() === 'DELETE') {
        const url = new URL(request.url());
        expect(url.searchParams.get('user_id')).toBe(`eq.${owner}`);
        expect(url.searchParams.get('movie_slug')).toBe('eq.progress-demo');
        if (options.failDelete) return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Delete failed' }) });
        deleted = true;
        return route.fulfill({ contentType: 'application/json', body: JSON.stringify([{ movie_slug: stored.movie_slug }]) });
      }
      if (request.method() === 'POST') {
        const body = request.postDataJSON();
        writes.push(body); stored = { ...stored, ...body };
        return route.fulfill({ status: 201, contentType: 'application/json', body: '' });
      }
      if (failRead) return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Test unavailable' }) });
      const single = request.headers().accept?.includes('object');
      const rows = Array.from({ length:options.historyCount ?? 1 }, (_, index) => index === 0 ? stored : { ...stored, movie_slug:`progress-demo-${index}`, title:`Phim đang xem ${index + 1}` });
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(single ? stored : stored.completed || deleted ? [] : rows) });
    }
    return route.fulfill({ status: 400, contentType: 'application/json', body: '{}' });
  });
  return writes;
}

test('account history links to the saved episode and clears on sign out', async ({ page }, testInfo) => {
  await mockAccount(page);
  await page.goto('/');
  const avatar = page.getByRole('button', { name: 'Mở menu tài khoản', exact: true });
  await avatar.click();
  await expect(page.getByText('Người xem thử', { exact: true })).toBeVisible();
  const avatarBox = await avatar.boundingBox();
  const panelBox = await page.locator('#account-panel').boundingBox();
  expect(avatarBox).not.toBeNull();
  expect(panelBox).not.toBeNull();
  expect(Math.abs(panelBox!.y - (avatarBox!.y + avatarBox!.height + 8))).toBeLessThan(1);
  expect(Math.abs(panelBox!.x + panelBox!.width - avatarBox!.x - avatarBox!.width)).toBeLessThan(1);
  expect(panelBox!.x).toBeGreaterThanOrEqual(0);
  await expect(page.locator('#account-panel').getByRole('link', { name: /Phim đang xem/ })).toHaveAttribute('href', '/dang-xem');
  await expect(page.locator('#account-panel').getByRole('link', { name: /Phim yêu thích/ })).toHaveAttribute('href', '/yeu-thich');
  await page.screenshot({ path: testInfo.outputPath('account-menu.png') });
  await page.keyboard.press('Escape');
  await expect(avatar).toHaveAttribute('aria-expanded', 'false');
  await expect(avatar).toBeFocused();
  const card = page.locator('.continue-card');
  await card.scrollIntoViewIfNeeded();
  await expect(page.locator('.continue-controls')).toHaveCount(0);
  await expect(card.getByRole('img', { name: 'Phim đang xem' })).toBeVisible({ timeout:15000 });
  await expect(card.locator('img')).toHaveJSProperty('naturalWidth', 400);
  await expect(card.locator('.continue-time')).toHaveCount(0);
  await expect(page.getByRole('link', { name: /Phim đang xem/ })).toHaveAttribute('href', '/xem/progress-demo/0?server=0');
  await avatar.click();
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Đăng nhập Google' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Tiếp tục xem' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Tiếp tục xem' })).toHaveCount(0);
});

test('continue watching slides on phones, tablets and desktops only when needed', async ({ page }, testInfo) => {
  test.setTimeout(60000);
  const options = { historyCount:20 };
  await mockAccount(page, false, options);
  await page.goto('/');
  const section = page.getByRole('region', { name:'Tiếp tục xem', exact:true });
  const track = section.locator('.continue-track');
  await expect(section.locator('.continue-card')).toHaveCount(20);
  for (const width of [390, 834, 1440]) {
    await page.setViewportSize({ width, height:900 });
    await track.evaluate(element => element.scrollTo({ left:0, behavior:'instant' }));
    const next = section.getByRole('button', { name:'Phim tiếp theo trong tiếp tục xem', exact:true });
    const controls = section.locator('.continue-controls');
    const touch = await page.evaluate(() => matchMedia('(hover:none), (pointer:coarse)').matches);
    if (touch) {
      await expect(controls).toBeHidden();
      await track.evaluate(element => element.scrollBy({ left:element.clientWidth, behavior:'instant' }));
    } else {
      await page.locator('header .logo').focus();
      await page.mouse.move(0, 0);
      await expect(controls).toHaveCSS('opacity', '0');
      await section.locator('.shelf-slider').hover();
      await expect(controls).toHaveCSS('opacity', '1');
      await expect(next).toBeEnabled();
      await next.click();
    }
    await expect.poll(() => track.evaluate(element => element.scrollLeft)).toBeGreaterThan(20);
    await expect(controls.locator('button').first()).toBeEnabled();
    await track.focus();
    await page.keyboard.press('ArrowLeft');
    await expect.poll(() => track.evaluate(element => element.scrollLeft)).toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)).toBe(false);
    await section.screenshot({ path:testInfo.outputPath(`continue-${width}.png`) });
  }
  options.historyCount = 1;
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(section.locator('.continue-card')).toHaveCount(1);
  await expect(section.locator('.continue-controls')).toHaveCount(0);
});

test('HLS resumes at 4:50, saves on pause and hides completed movies', async ({ page }) => {
  const writes = await mockAccount(page);
  await page.goto('/xem/progress-demo/0?server=0');
  const video = page.locator('video');
  await expect(video).toBeVisible();
  await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBe(290);
  await video.evaluate((element: HTMLVideoElement) => {
    element.dispatchEvent(new Event('play'));
    element.currentTime = 310;
    element.dispatchEvent(new Event('pause'));
  });
  await expect.poll(() => writes.some(row => row.position === 310 && row.user_id === owner)).toBe(true);
  await video.evaluate((element: HTMLVideoElement) => {
    element.currentTime = 890; element.dispatchEvent(new Event('pause'));
  });
  await expect.poll(() => writes.some(row => row.completed === true)).toBe(true);
  await page.goto('/');
  await expect(page.getByText('Phim bạn đang xem sẽ xuất hiện ở đây.')).toBeVisible();
});

test('card opens the saved episode without a time panel or play overlay', async ({ page }, testInfo) => {
  await mockAccount(page, false, { position: 0, duration: 0 });
  await page.goto('/');
  const card = page.locator('.continue-card');
  await expect(card.locator('.continue-time')).toHaveCount(0);
  const canHover = await page.evaluate(() => matchMedia('(hover:hover) and (pointer:fine)').matches);
  await expect(card.getByRole('button')).toHaveCSS('opacity', canHover ? '0' : '1');
  await card.hover();
  await expect(card.getByRole('button')).toHaveCSS('opacity', '1');
  await expect.poll(() => card.locator('.poster').evaluate(element => getComputedStyle(element, '::after').content)).toBe('""');
  await expect.poll(() => card.locator('.poster').evaluate(element => getComputedStyle(element, '::after').opacity)).toBe('1');
  await expect(card.locator('img')).toHaveJSProperty('naturalWidth', 400);
  await card.screenshot({ path: testInfo.outputPath('continue-card.png') });
  await card.getByRole('link').click();
  await expect(page).toHaveURL(/\/xem\/progress-demo\/0\?server=0$/);
});

test('removing a movie deletes its account history and stays removed after reload', async ({ page }) => {
  await mockAccount(page);
  await page.goto('/');
  await page.locator('.continue-card').hover();
  await page.getByRole('button', { name: 'Xóa Phim đang xem khỏi tiếp tục xem', exact: true }).click();
  await expect(page.locator('.continue-card')).toHaveCount(0);
  await expect(page.getByText('Phim bạn đang xem sẽ xuất hiện ở đây.')).toBeVisible();
  await expect(page).toHaveURL('http://localhost:3100/');
  await page.reload();
  await expect(page.getByText('Phim bạn đang xem sẽ xuất hiện ở đây.')).toBeVisible();
});

test('failed removal keeps the movie and allows retry', async ({ page }) => {
  await mockAccount(page, false, { failDelete: true });
  await page.goto('/');
  const remove = page.getByRole('button', { name: 'Xóa Phim đang xem khỏi tiếp tục xem', exact: true });
  await page.locator('.continue-card').hover();
  await remove.click();
  await expect(page.locator('.continue-card')).toHaveCount(1);
  await expect(page.locator('.continue-card').getByRole('alert')).toHaveText('Chưa xóa được phim. Vui lòng thử lại.');
  await expect(remove).toBeEnabled();
});

test('history errors and invalid OAuth callbacks show useful messages', async ({ page }) => {
  await mockAccount(page, true);
  await page.goto('/');
  await expect(page.getByText('Chưa tải được lịch sử xem. Vui lòng tải lại trang.')).toBeVisible();
  await page.goto('/auth/callback?error=access_denied');
  await expect(page.getByRole('heading', { name: /Đăng nhập chưa hoàn tất/ })).toBeVisible();
});

for (const callbackPath of ['/auth/callback?code=test-code', '/?code=test-code']) {
test(`OAuth return ${callbackPath} exchanges its code once and returns to the home page`, async ({ page }) => {
  let exchanges = 0;
  await mockAccount(page);
  await page.addInitScript(() => localStorage.setItem('sb-test-project-auth-token-code-verifier', JSON.stringify('test-verifier')));
  await page.route('https://test-project.supabase.co/auth/v1/token**', async route => {
    exchanges++;
    expect(route.request().postDataJSON()).toMatchObject({ auth_code: 'test-code', code_verifier: 'test-verifier' });
    const expires = Math.floor(Date.now() / 1000) + 3600;
    await route.fulfill({ contentType: 'application/json', body: JSON.stringify({
      access_token: `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify({ sub: owner, exp: expires })).toString('base64url')}.test`,
      refresh_token: 'test-refresh', token_type: 'bearer', expires_in: 3600,
      user: { id: owner, aud: 'authenticated', email: 'test@example.com', app_metadata: {}, user_metadata: { full_name: 'Người xem thử' }, created_at: new Date().toISOString() },
    }) });
  });
  await page.goto(callbackPath);
  await expect(page).toHaveURL('http://localhost:3100/');
  await expect(page.getByRole('button', { name: 'Mở menu tài khoản', exact: true })).toBeVisible();
  expect(exchanges).toBe(1);
});
}

test('account menu navigates to watching and favorites, and closes outside', async ({ page }) => {
  await mockAccount(page);
  await page.goto('/');
  const avatar = page.getByRole('button', { name: 'Mở menu tài khoản', exact: true });
  await avatar.click();
  await page.locator('#account-panel').getByRole('link', { name: /Phim đang xem/ }).click();
  await expect(page).toHaveURL(/\/dang-xem$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Phim đang xem' })).toBeVisible();
  await expect(page.locator('.continue-card')).toHaveCount(1);
  await expect(page.locator('#account-panel')).toHaveCount(0);
  await avatar.click();
  await page.locator('#account-panel').getByRole('link', { name: /Phim yêu thích/ }).click();
  await expect(page).toHaveURL(/\/yeu-thich$/);
  await avatar.click();
  await page.locator('main h1').click();
  await expect(avatar).toHaveAttribute('aria-expanded', 'false');
});
