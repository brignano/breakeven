// The one Breakeven header (issue 39): every page carries the same header,
// and only aria-current moves to mark where you are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../site/${p}`, import.meta.url), 'utf8');
const header = (html) => html.match(/<header class="site-header tier-marketing">[\s\S]*?<\/header>/)?.[0];
const pages = { 'index.html': null, 'pot-odds/index.html': 'Pot odds', 'review/index.html': 'Review hands', 'count/index.html': 'Count cards', 'table/index.html': 'Daily table', '404.html': null };

test('every page has the shared header', () => {
  for (const p of Object.keys(pages)) assert.ok(header(read(p)), `${p} has no site-header`);
});

test('the headers match except for aria-current', () => {
  const plain = (p) => header(read(p)).replace(/ aria-current="page"/g, '');
  const first = plain('index.html');
  for (const p of Object.keys(pages)) assert.equal(plain(p), first, `${p} header differs`);
});

test('the current page is marked in the nav', () => {
  for (const [p, label] of Object.entries(pages)) {
    const marked = [...header(read(p)).matchAll(/<a [^>]*aria-current="page"[^>]*>([^<]+)<\/a>/g)].map((m) => m[1]);
    assert.deepEqual(marked, label ? [label] : [], p);
  }
});

test('nav links go to pages, not sections of one page', () => {
  const hrefs = [...header(read('index.html')).matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(hrefs, ['/pot-odds/', '/review/', '/table/', '/count/', '/#questions']);
});

test('the desktop app is in the menu, for phones, and in the header button', () => {
  const top = header(read('index.html'));
  assert.match(top, /<li class="menu-app"><a href="\/pot-odds\/#download">Desktop app<\/a><\/li>/);
  assert.match(top, /<div class="site-actions"><a [^>]*href="\/pot-odds\/#download">Desktop app<\/a>/);
});

test('the sitemap lists every page', () => {
  const map = read('sitemap.xml');
  for (const u of ['/', '/pot-odds/', '/review/', '/count/', '/table/']) assert.ok(map.includes(`<loc>https://breakeven.brignano.io${u}</loc>`), u);
});

test('every page counts visits, and every footer says so with a way out', () => {
  for (const p of Object.keys(pages)) assert.ok(read(p).includes('<script src="/visits.js"></script>'), p);
  for (const p of Object.keys(pages).filter((p) => p !== '404.html')) assert.match(read(p), /counts visits with Google Analytics[\s\S]*?https:\/\/brignano\.io\/api\/visits\?count=off/, p);
});

test('visits.js sends nothing off the public site or from an opted-out browser', () => {
  const run = (hostname, cookie) => {
    const added = [];
    const window = {};
    new Function('window', 'location', 'document', read('visits.js'))(window, { hostname }, { cookie, createElement: () => ({}), head: { append: (s) => added.push(s.src) } });
    return added.length;
  };
  assert.equal(run('breakeven.brignano.io', ''), 1);
  assert.equal(run('breakeven.brignano.io', '_ga=1; visits=off'), 0);
  assert.equal(run('preview.workers.dev', ''), 0);
  assert.equal(run('localhost', ''), 0);
});

test('visits from the tray app are counted under its own name', () => {
  const run = (window) => {
    new Function('window', 'location', 'document', read('visits.js'))(window, { hostname: 'breakeven.brignano.io' }, { cookie: '', createElement: () => ({}), head: { append() {} } });
    return window.dataLayer.map((a) => [...a]);
  };
  const app = run({ breakevenApp: {} }), named = app.findIndex((a) => a[0] === 'set');
  assert.deepEqual(app[named][1], { campaign_source: 'breakeven-app', campaign_medium: 'app' });
  assert.ok(named < app.findIndex((a) => a[0] === 'config'), 'named before the visit is counted');
  assert.ok(!run({}).some((a) => a[0] === 'set'));
});

test('the Pot odds screenshots open in the image viewer', () => {
  const html = read('pot-odds/index.html');
  assert.match(html, /import \{ zoomable \} from '\/design\/image-viewer\.mjs'/);
  const shots = html.match(/<picture>[\s\S]*?<\/picture>/g);
  assert.equal(shots.length, 2);
  for (const s of shots) assert.match(s, /data-zoom-title="[^"]+"/);
});
