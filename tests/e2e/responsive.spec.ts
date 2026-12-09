import { expect, test } from '@playwright/test';

for (const width of [320, 390, 600, 768, 1024, 1366, 1920, 2560]) {
  test(`pages fit a ${width}px display`, async ({ page }, testInfo) => {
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
        if (width <= 760) {
          expect(banner!.height).toBeLessThan(800);
          expect(banner!.height).toBeGreaterThanOrEqual(480);
        } else expect(banner!.height).toBeGreaterThanOrEqual(900);
      }
      if (route === '/phim/dem-dien-anh') {
        await expect(page.locator('header')).toHaveClass(/header-overlay/);
        await expect(page.locator('header')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
        const sidebar = (await page.locator('.detail-poster-column:visible').boundingBox())!;
        const heading = (await page.locator('.detail-heading:visible').boundingBox())!;
        const summary = (await page.locator('.detail-summary:visible').boundingBox())!;
        const tabs = (await page.locator('.detail-tabs-column:visible').boundingBox())!;
        const banner = (await page.locator('.detail-banner:visible').boundingBox())!;
        const synopsis = (await page.locator('.detail-synopsis:visible').boundingBox())!;
        if (width <= 600) {
          expect(sidebar.y).toBeLessThan(banner.y + banner.height);
          expect(Math.abs(sidebar.x + sidebar.width / 2 - width / 2)).toBeLessThan(2);
          expect(heading.y).toBeGreaterThanOrEqual(sidebar.y + sidebar.height);
        } else {
          expect(heading.y).toBeLessThan(banner.y + banner.height);
          expect(heading.x + heading.width).toBeLessThan(sidebar.x);
          expect(Math.abs(sidebar.y - heading.y)).toBeLessThan(2);
        }
        await expect(page.locator('.detail-breadcrumb')).toHaveCount(0);
        await expect(page.locator('.detail-facts-panel, .detail-release-status')).toHaveCount(0);
        expect(synopsis.y).toBeGreaterThanOrEqual(sidebar.y + sidebar.height);
        if (width > 900) {
          expect(Math.abs(synopsis.x - sidebar.x)).toBeLessThan(2);
          expect(Math.abs(summary.x - heading.x)).toBeLessThan(2);
          expect(Math.abs(tabs.x - heading.x)).toBeLessThan(2);
          expect(tabs.y).toBeGreaterThanOrEqual(summary.y + summary.height);
        } else {
          expect(summary.y).toBeGreaterThanOrEqual(Math.max(sidebar.y + sidebar.height, heading.y + heading.height) - 1);
          expect(tabs.y).toBeGreaterThanOrEqual(summary.y + summary.height);
        }
        if ([390, 768, 1366].includes(width)) {
          await page.screenshot({ path:testInfo.outputPath('detail-layout.png'), fullPage:true });
        }
        await page.evaluate(() => window.scrollTo(0, 200));
        await expect(page.locator('header')).toHaveClass(/is-scrolled/);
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
