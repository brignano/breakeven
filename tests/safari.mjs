// Plays the home page's hands in WebKit, the engine Safari uses, at iPhone size,
// then goes on to today's table. Run by .github/workflows/ui-check.yml:
//   sh scripts/build-site.sh && npm install --no-save playwright && node tests/safari.mjs
// ENGINE=chromium runs it where WebKit isn't installed. It's Safari's engine, not
// an iPhone: the toolbar and the keyboard still need a look on a real one.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import playwright from 'playwright';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname, file = path.endsWith('/') ? `${path}index.html` : path;
  try { res.writeHead(200, { 'content-type': TYPES[extname(file)] || 'text/plain' }).end(await readFile(new URL(`../_site${file}`, import.meta.url))); }
  catch { res.writeHead(404).end(); }
}).listen(0);
await new Promise((ok) => server.once('listening', ok));
const base = `http://localhost:${server.address().port}`;

const browser = await playwright[process.env.ENGINE || 'webkit'].launch();
try {
  for (const device of ['iPhone 15', 'iPhone SE (3rd gen)']) for (const colorScheme of ['light', 'dark']) {
    const page = await (await browser.newContext({ ...playwright.devices[device], colorScheme, reducedMotion: colorScheme === 'dark' ? 'reduce' : 'no-preference' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    // Stands in for Google Analytics, and remembers across pages.
    await page.addInitScript(() => { window.gtag = (kind, name) => { sessionStorage.sent = `${sessionStorage.sent || ''}${name} `; }; });
    const bottom = (sel) => page.locator(sel).evaluate((e) => e.getBoundingClientRect().bottom - innerHeight);
    const onScreen = (sel) => page.waitForFunction((s) => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && r.top >= 0 && r.bottom <= innerHeight; }, sel, { timeout: 5000 });

    await page.goto(base);
    await page.locator('#me .card3').first().waitFor();
    if (device === 'iPhone 15') assert.ok(await bottom('#acts') <= 0, `the buttons are ${await bottom('#acts')}px below the first screen`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'the page scrolls sideways');
    assert.equal(await page.locator('.site-actions').isVisible(), false, 'the app is offered in a phone header');
    await page.locator('.site-menu-button').tap();
    assert.ok(await page.locator('.menu-app').isVisible(), 'the app is not in the menu');
    await page.locator('.site-menu-close').tap();

    for (let hand = 0; hand < 4; hand++) {
      for (let move = 0; await page.locator('#acts [data-m=s]').count(); move++) {
        assert.ok(move < 12, 'the hand never ends');
        const split = page.locator('#acts [data-m=p]:not([disabled])');
        await (await split.count() ? split : page.locator(`#acts [data-m=${move ? 's' : 'h'}]`)).tap();
      }
      await onScreen('#acts .btn-primary');
      assert.match(await page.locator('#coach h2').innerText(), /^(Right|Better to)/);
      if (hand < 3) { await page.locator('#acts [data-m=next]').tap(); await onScreen('#acts'); }
    }
    assert.equal(await page.locator('#acts [data-m=next]').count(), 0);

    await page.locator('#acts .btn-primary').tap();
    await page.waitForURL(`${base}/table/`);
    const hit = page.locator('#acts [data-m=h]:not([disabled])');
    await hit.waitFor({ timeout: 8000 });
    await page.reload();
    await hit.waitFor({ timeout: 8000 });
    assert.equal(await page.evaluate(() => sessionStorage.sent), 'home_first_move home_to_table daily_table_start ');
    assert.deepEqual(errors, []);
    console.log(`ok ${device} ${colorScheme}`);
    await page.context().close();
  }
} finally { await browser.close(); server.close(); }
