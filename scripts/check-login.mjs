import { chromium } from '@playwright/test';

const target = new URL(process.argv[2] || 'https://xuongphimreal.vercel.app');
target.search = ''; target.hash = '';
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  let finish;
  const captured = new Promise(resolve => { finish = resolve; });
  await page.route('**/auth/v1/authorize**', async route => {
    try {
      const url = new URL(route.request().url());
      const response = await route.fetch({ maxRedirects:0 });
      const location = response.headers().location;
      const next = location ? new URL(location, url) : null;
      let resolvedRedirect;
      try {
        const state = next?.searchParams.get('state');
        const payload = JSON.parse(Buffer.from(state.split('.')[1], 'base64url').toString());
        resolvedRedirect = payload.redirect_to;
      } catch { /* Not every auth server exposes the redirect in its OAuth state. */ }
      // Never print authorization codes, keys, state or PKCE challenges.
      finish({ supabaseOrigin:url.origin, provider:url.searchParams.get('provider'), requestedRedirect:url.searchParams.get('redirect_to'), status:response.status(), nextHost:next?.hostname, googleCallback:next?.searchParams.get('redirect_uri'), resolvedRedirect });
    } catch (error) { finish({ error:error.name }); }
    finally { await route.abort(); }
  });
  await page.goto(target.href, { waitUntil:'domcontentloaded' });
  const button = page.locator('button.account-login');
  await button.waitFor();
  await button.click();
  let timer;
  const result = await Promise.race([captured, new Promise(resolve => { timer = setTimeout(async () => resolve({ error:'No authorization request', message:await page.locator('.account-error').textContent().catch(() => null) }), 15000); })]);
  clearTimeout(timer);
  console.log(JSON.stringify(result, null, 2));
} finally { await browser.close(); }
