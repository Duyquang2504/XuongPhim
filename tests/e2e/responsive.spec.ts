import { expect, test } from '@playwright/test';

for (const width of [320, 390, 600, 768, 1024, 1366, 1920, 2560]) {
  test(`pages fit a ${width}px display`, async ({ page }) => {
    test.setTimeout(60000);
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/', '/danh-sach/phim-bo', '/phim/dem-dien-anh', '/xem/dem-dien-anh/0', '/yeu-thich']) {
      await page.goto(route);
      await expect(page.locator('main')).toBeVisible();
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
        header: document.querySelector('header')!.getBoundingClientRect().height,
      }));
      expect(dimensions.content, `${route} overflows at ${width}px`).toBeLessThanOrEqual(dimensions.viewport + 1);
      expect(dimensions.header, `header wraps at ${width}px`).toBeLessThanOrEqual(80);
      if (route === '/') {
        const banner = await page.locator('.hero-carousel').boundingBox();
        expect(banner!.height).toBeGreaterThanOrEqual(900);
      }
    }
  });
}

for (const posterAvailable of [true, false]) {
  test(`banner chooses a sharp source with poster available: ${posterAvailable}`, async ({ page }) => {
    await page.setViewportSize({ width:1366, height:900 });
    await page.route('**/backdrop.svg', route => route.fulfill({
      contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="780" height="439"><rect width="100%" height="100%" fill="#345"/></svg>',
    }));
    await page.route('**/poster.svg', route => posterAvailable ? route.fulfill({
      contentType:'image/svg+xml', body:'<svg xmlns="http://www.w3.org/2000/svg" width="2000" height="3000"><rect width="100%" height="100%" fill="#543"/></svg>',
    }) : route.abort());
    await page.goto('/');
    const backdrop = page.locator('.hero-slide.is-active .hero-back');
    await expect(backdrop).toHaveAttribute('src', posterAvailable ? /\/poster.svg$/ : /\/backdrop.svg$/);
    await expect.poll(() => backdrop.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  });
}
