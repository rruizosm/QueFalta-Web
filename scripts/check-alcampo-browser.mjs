// Build with build-alcampo-tiendas.mjs first. Uses the existing mobile workspace's browser.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const require = createRequire(new URL('../../MercaAppMobile/package.json', import.meta.url));
const { chromium } = require('playwright');
const root = resolve('dist-alcampo'), publicRoot = resolve('public');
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
  const paths = ['/supermercados/alcampo/tiendas/', '/supermercados/alcampo/tiendas/madrid/', '/supermercados/alcampo/tiendas/madrid/madrid/', '/supermercados/alcampo/tiendas/madrid/madrid/avenida-de-monforte-de-lemos-36-cc-la-vaguada/'];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const [i, path] of paths.entries()) {
      await page.goto(base + path, { waitUntil: 'domcontentloaded' });
      await page.locator('h1').waitFor();
      assert.equal(await page.locator('a[href^="tel:"]').count(), 0);
      if (i === 3) assert.equal(await page.locator('[data-week-calendar] [data-date]').count(), 7);
      assert.equal(await page.locator('h1').count(), 1);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${width}: desbordamiento en ${path}`);
      await page.screenshot({ path: resolve('outputs/alcampo-review', `review-${width}-${i}.png`), fullPage: true });
    }
  }
  assert.deepEqual(errors, []);
  console.log('Alcampo: 4 niveles a 1440/390 px, sin desbordamientos ni errores JavaScript. Capturas en outputs/alcampo-review/.');
} finally { if (browser) await browser.close(); await new Promise((done) => server.close(done)); }
