import { chromium } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

const urls = process.argv.slice(2);
if (urls.length < 2) throw new Error('Usage: node scripts/compare-ui.mjs <local-url> <deployed-url>');
const browser = await chromium.launch();
const reports = [];
await mkdir('test-results/ui-comparison', { recursive: true });
try {
  for (const width of [390, 1366, 1920]) {
    for (const [index, url] of urls.entries()) {
      const context = await browser.newContext({ viewport:{ width, height:900 }, deviceScaleFactor:1 });
      const page = await context.newPage();
      await page.goto(url, { waitUntil:'networkidle', timeout:90000 });
      await page.locator('.hero-carousel h1').waitFor();
      await page.evaluate(() => document.fonts.ready);
      const report = await page.evaluate(() => {
        const selectors = ['body', 'header .bar', '.logo', '.desktop-navigation', '.hero-carousel', '.hero-content', '.hero-carousel h1', '.hero-carousel p', '.hero-play', '.home-content', '.movie-shelf', '.shelf-heading h2', '.shelf-slide'];
        return {
          viewport:{ width:innerWidth, height:innerHeight, dpr:devicePixelRatio, scale:visualViewport?.scale },
          meta:document.querySelector('meta[name="viewport"]')?.getAttribute('content'),
          stylesheets:[...document.querySelectorAll('link[rel="stylesheet"]')].map(link => link.getAttribute('href')),
          elements:Object.fromEntries(selectors.map(selector => {
            const element = document.querySelector(selector);
            if (!element) return [selector, null];
            const css = getComputedStyle(element);
            const rect = element.getBoundingClientRect();
            return [selector, { fontSize:css.fontSize, fontFamily:css.fontFamily, lineHeight:css.lineHeight, width:Math.round(rect.width), height:Math.round(rect.height), padding:css.padding, gap:css.gap, maxWidth:css.maxWidth, minHeight:css.minHeight, display:css.display }];
          })),
        };
      });
      reports.push({ url, width, ...report });
      await page.screenshot({ path:`test-results/ui-comparison/${width}-${index}.png` });
      await context.close();
    }
  }
  await writeFile('test-results/ui-comparison/report.json', JSON.stringify(reports, null, 2));
  for (const width of [390, 1366, 1920]) {
    const variants = reports.filter(report => report.width === width);
    const [local, ...others] = variants;
    for (const other of others) {
      const changes = Object.keys(local.elements).filter(selector => JSON.stringify(local.elements[selector]) !== JSON.stringify(other.elements[selector]));
      console.log(JSON.stringify({ width, local:local.url, other:other.url, changes:Object.fromEntries(changes.map(selector => [selector, { local:local.elements[selector], other:other.elements[selector] }])) }, null, 2));
    }
  }
} finally { await browser.close(); }
