// The one Breakeven header (issue 39): every page carries the same header,
// and only aria-current moves to mark where you are.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../site/${p}`, import.meta.url), 'utf8');
const header = (html) => html.match(/<header class="site-header tier-marketing">[\s\S]*?<\/header>/)?.[0];
const pages = { 'index.html': null, 'pot-odds/index.html': 'Pot odds', 'count/index.html': 'Count cards', 'table/index.html': 'Daily table', '404.html': null };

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
  assert.deepEqual(hrefs, ['/pot-odds/', '/count/', '/table/', '/#questions']);
});

test('the sitemap lists every page', () => {
  const map = read('sitemap.xml');
  for (const u of ['/', '/pot-odds/', '/count/', '/table/']) assert.ok(map.includes(`<loc>https://breakeven.brignano.io${u}</loc>`), u);
});
