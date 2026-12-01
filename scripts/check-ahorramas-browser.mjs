// Build with build-ahorramas-tiendas.mjs first. Uses the existing mobile workspace's browser.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const require = createRequire(new URL('../../MercaAppMobile/package.json', import.meta.url));
const { chromium } = require('playwright');
const root = resolve('dist-ahorramas'), publicRoot = resolve('public');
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
  const paths = ['/supermercados/ahorramas/tiendas/', '/supermercados/ahorramas/tiendas/madrid/', '/supermercados/ahorramas/tiendas/madrid/madrid/',
    '/supermercados/ahorramas/tiendas/madrid/madrid/c-de-amparo-usera-18/',
    '/supermercados/ahorramas/tiendas/madrid/madrid/av-del-manzanares-90-92/',
    '/supermercados/ahorramas/tiendas/madrid/madrid/c-alcala-c-v-calle-hermanos-garcia-noblejas/',
    '/supermercados/ahorramas/tiendas/madrid/madrid/av-de-la-peseta-81/'];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [i, path] of paths.entries()) {
      await page.goto(base + path, { waitUntil: 'domcontentloaded' });
      await page.locator('h1').waitFor();
      assert.equal(await page.locator('a[href^="tel:"]').count(), 0);
      if (i >= 3) {
        assert.equal(await page.locator('[data-week-calendar] [data-date]').count(), 7);
        const days = JSON.parse(await page.locator('[data-week-calendar]').getAttribute('data-week-hours'));
        if (i === 4) assert(days.some((d) => d[5] === '17:00' && d[6] === '21:00'), 'Horario partido');
        if (i === 5) assert(days.some((d) => d[0] === '2026-12-06' && d[4] === 'SPECIAL' && d[3] === '15:00'), 'Excepción oficial');
        if (i === 6) assert.match(await page.locator('.qt-store-info').innerText(), /A comer/);
      }
      assert.equal(await page.locator('h1').count(), 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}: desbordamiento en ${path}`);
      await page.screenshot({ path: resolve('outputs/ahorramas-review', `review-${width}-${i}.png`), fullPage: true });
    }
  }
  assert.deepEqual(errors, []);
  console.log('Ahorramás: 4 niveles, horario partido, excepción oficial y A comer a 1440/390 px, sin desbordamientos ni errores JavaScript. Capturas en outputs/ahorramas-review/.');
} finally { if (browser) await browser.close(); await new Promise((done) => server.close(done)); }
