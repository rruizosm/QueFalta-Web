// Run check-eljamon-pages.mjs first. Uses the existing mobile workspace's browser.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const require = createRequire(new URL('../../MercaAppMobile/package.json', import.meta.url));
const { chromium } = require('playwright');
const root = resolve('outputs/eljamon-review'), publicRoot = resolve('public');
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  for (const base of [root, publicRoot]) {
    const file = resolve(base, `.${path}${path.endsWith('/') ? 'index.html' : ''}`);
    if (!file.startsWith(base + sep)) continue;
    try { const data = await readFile(file); res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream' }); res.end(data); return; } catch {}
  }
  res.writeHead(404); res.end();
});
await new Promise((done) => server.listen(0, '127.0.0.1', done));
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const base = `http://127.0.0.1:${server.address().port}`;
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const info = JSON.parse(await readFile(resolve(root, 'review-paths.json'), 'utf8'));
  const paths = info.paths;
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [i, path] of paths.entries()) {
      await page.goto(base + path, { waitUntil: 'domcontentloaded' });
      await page.locator('h1').waitFor();
      assert.equal(await page.locator('h1').count(), 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}: desbordamiento en ${path}`);
      await page.screenshot({ path: resolve(root, `review-${width}-${i}.png`), fullPage: true });
    }
  }
  await page.goto(base + paths[3], { waitUntil: 'domcontentloaded' });
  const faq = page.locator('.qt-faq details').first();
  await faq.locator('summary').click();
  assert.equal(await faq.getAttribute('open'), '');
  // A tab opened during a holiday must not reuse the previous week's opening.
  await page.clock.install({ time: new Date('2026-12-08T10:00:00+01:00') });
  await page.goto(base + paths[3], { waitUntil: 'domcontentloaded' });
  const calendar = page.locator('[data-week-calendar]');
  await page.waitForFunction(() => document.querySelector('[data-week-calendar] li')?.getAttribute('data-date') === '2026-12-07');
  assert.equal(await calendar.locator('li').count(), 7);
  assert((await calendar.locator('[data-date="2026-12-08"]').innerText()).includes('Sin horario publicado'));
  assert((await page.locator('[data-hours]').first().innerText()).includes('Sin horario publicado para hoy'));
  assert.deepEqual(errors, []);
  console.log('El Jamón: 4 niveles y casos especiales a 1440/390 px; FAQ y cambio de semana en festivo OK, sin desbordamientos ni errores JavaScript. Capturas en outputs/eljamon-review/.');
} finally { if (browser) await browser.close(); await new Promise((done) => server.close(done)); }
