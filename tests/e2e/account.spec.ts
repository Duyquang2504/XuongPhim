import { expect, test, type Page } from '@playwright/test';

const owner = '11111111-1111-4111-8111-111111111111';
async function mockAccount(page: Page, failRead = false) {
  const row = { user_id: owner, movie_slug: 'progress-demo', title: 'Phim đang xem', episode: 0, server: 0, episode_name: 'Tập 1', position: 290, duration: 900, completed: false };
  let stored = { ...row };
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
      if (request.method() === 'POST') {
        const body = request.postDataJSON();
        writes.push(body); stored = { ...stored, ...body };
        return route.fulfill({ status: 201, contentType: 'application/json', body: '' });
      }
      if (failRead) return route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ message: 'Test unavailable' }) });
      const single = request.headers().accept?.includes('object');
      return route.fulfill({ contentType: 'application/json', body: JSON.stringify(single ? stored : stored.completed ? [] : [stored]) });
    }
    return route.fulfill({ status: 400, contentType: 'application/json', body: '{}' });
  });
  return writes;
}

test('account history links to the saved episode and clears on sign out', async ({ page }) => {
  await mockAccount(page);
  await page.goto('/');
  await expect(page.getByText('Người xem thử', { exact: true })).toBeVisible();
  await expect(page.getByText('Tiếp tục từ 4:50')).toBeVisible();
  await expect(page.getByRole('link', { name: /Phim đang xem/ })).toHaveAttribute('href', '/xem/progress-demo/0?server=0');
  await page.getByRole('button', { name: 'Đăng xuất', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Đăng nhập Google' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Tiếp tục xem' })).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Tiếp tục xem' })).toHaveCount(0);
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

test('history errors and invalid OAuth callbacks show useful messages', async ({ page }) => {
  await mockAccount(page, true);
  await page.goto('/');
  await expect(page.getByText('Chưa tải được lịch sử xem. Vui lòng tải lại trang.')).toBeVisible();
  await page.goto('/auth/callback?error=access_denied');
  await expect(page.getByRole('heading', { name: /Đăng nhập chưa hoàn tất/ })).toBeVisible();
});

test('OAuth callback exchanges its code once and returns to the home page', async ({ page }) => {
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
  await page.goto('/auth/callback?code=test-code');
  await expect(page).toHaveURL('http://localhost:3100/');
  await expect(page.getByRole('button', { name: 'Đăng xuất', exact: true })).toBeVisible();
  expect(exchanges).toBe(1);
});
