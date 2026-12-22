// Runs the tray app and checks what it does, on Windows, Mac or Linux:
//   node tests/desktop.mjs <test build> [<release build>]
// The test build (cargo build --features e2e) reports what's inside its window.
// The release build is watched from outside. Each run gets a pretend home folder,
// with a pretend PokerStars that is only a program by that name.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import assert from 'node:assert/strict';

const [testBuild, release] = process.argv.slice(2).map((p) => resolve(p));
const win = process.platform === 'win32', mac = process.platform === 'darwin';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (what, ms, check) => {
  for (const end = Date.now() + ms; Date.now() < end; await wait(250)) { const v = check(); if (v) return v; }
  throw new Error(`Timed out waiting for ${what}`);
};
const running = new Set();

function home({ hands = true, settings } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'breakeven-'));
  const local = win ? join(dir, 'AppData/Local') : mac ? join(dir, 'Library/Application Support') : dir;
  const config = win ? join(dir, 'AppData/Roaming') : mac ? local : join(dir, '.config');
  const folder = join(local, 'PokerStars/HandHistory/me'), log = join(dir, 'log.jsonl');
  for (const d of [local, config, folder]) mkdirSync(d, { recursive: true });
  if (hands) copyFileSync('site/review/example.txt', join(folder, 'one.txt'));
  const saved = join(dir, 'settings.json');
  if (settings) writeFileSync(saved, JSON.stringify(settings));
  const env = { ...process.env, HOME: dir, CFFIXED_USER_HOME: dir, LOCALAPPDATA: local, APPDATA: config, XDG_CONFIG_HOME: config, WEBVIEW2_USER_DATA_FOLDER: join(dir, 'webview'), BREAKEVEN_E2E: log, BREAKEVEN_E2E_SETTINGS: saved };
  const events = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
  return { dir, folder, env, events, last: (event) => events().filter((e) => e.event === event).at(-1) };
}
function start(exe, env, args = []) {
  const p = spawn(exe, args, { env, stdio: ['ignore', 'inherit', 'inherit'] });
  p.done = new Promise((r) => p.on('exit', (code) => { running.delete(p); p.ended = true; p.code = code; r(code); }));
  p.on('error', (e) => { console.log(String(e)); p.ended = true; });
  running.add(p);
  return p;
}
async function stop(p) { if (!p.ended) { p.kill('SIGKILL'); await p.done; } await wait(500); }
async function pokerstars(dir) { // a program that waits, under PokerStars' name
  const exe = join(dir, win ? 'PokerStars.exe' : 'PokerStarsUK'); // the folder beside it is already called PokerStars
  if (!existsSync(exe)) { copyFileSync(process.execPath, exe); chmodSync(exe, 0o755); }
  const p = start(exe, process.env, ['-e', 'setTimeout(() => {}, 120000)']);
  await wait(1000);
  // Homebrew's Node can't run as a copy. Node from nodejs.org can.
  assert.ok(!p.ended, 'the pretend PokerStars stopped by itself, so this check would prove nothing');
  return p;
}

const checks = {
  async 'finds the hands, shows new ones, and keeps running when the window closes'() {
    const h = home(), app = start(testBuild, h.env);
    const first = await until('the review', 40000, () => h.last('review'));
    console.log(first);
    assert.match(first.heading, /second look/);
    assert.match(first.source, /^\d+ hands from your PokerStars folder\.$/);
    assert.deepEqual([first.refused, first.chooser, first.download], [true, false, false]);
    const w = await until('the window to close and come back', 15000, () => h.last('window'));
    console.log(w);
    assert.deepEqual([w.hidden, w.back, w.stay], [true, true, false]);
    if (win || mac) assert.ok(w.tray, 'the icon is there');
    const gone = await until('the window to be rebuilt', 25000, () => h.last('gone'));
    assert.ok(gone.rebuilt, 'clicking the icon builds the window again');
    const second = start(testBuild, h.env);
    await until('the second copy to end', 15000, () => second.ended);
    assert.ok((await until('the first copy to answer', 25000, () => h.last('second'))).back, 'starting it again brings the window back');
    assert.ok(!app.ended);
    const more = readFileSync('site/review/example.txt', 'utf8').replace(/Hand #(\d+)/g, (_, n) => `Hand #9${n}`);
    writeFileSync(join(h.folder, 'two.txt'), more);
    const count = (e) => parseInt(e.source, 10);
    await until('the new hands', 15000, () => count(h.last('review')) === 2 * count(first));
    await stop(app);
  },
  async 'says so when there are no hands, or none it can review'() {
    const h = home({ hands: false }), app = start(testBuild, h.env);
    const e = await until('the message', 40000, () => h.last('review'));
    assert.match(e.missing, /couldn’t find your hands/);
    await stop(app);
    writeFileSync(join(h.folder, 'omaha.txt'), readFileSync('site/review/example.txt', 'utf8').replaceAll("Hold'em No Limit", 'Omaha Pot Limit'));
    const again = start(testBuild, h.env);
    await until('the reason', 40000, () => /^No Hold’em hands/.test(h.last('review').missing));
    await stop(again);
  },
  async 'closes itself when PokerStars opens'() {
    const h = home(), app = start(testBuild, h.env);
    await until('the review', 40000, () => h.last('review'));
    const stars = await pokerstars(h.dir), began = Date.now();
    await until('the app to close', 25000, () => app.ended);
    assert.equal(app.code, 0);
    assert.ok(Date.now() - began > 8000, 'it leaves time to read why');
    await stop(stars);
  },
  async 'reads nothing if PokerStars is already open'() {
    const h = home(), stars = await pokerstars(h.dir), app = start(testBuild, h.env);
    await until('the app to close', 40000, () => app.ended);
    assert.deepEqual([app.code, h.events()], [0, []]);
    await stop(stars);
  },
  async 'stays open but reads nothing when you chose that, then carries on'() {
    const h = home({ settings: { stay_open: true } }), stars = await pokerstars(h.dir), app = start(testBuild, h.env);
    await wait(15000);
    assert.deepEqual([!!app.ended, h.events()], [false, []]);
    await stop(stars);
    assert.match((await until('the review', 40000, () => h.last('review'))).heading, /second look/);
    await stop(app);
  },
  async 'gives the hands to the website, and to no other site'() {
    const ask = async (page) => {
      const h = home(), app = start(testBuild, { ...h.env, BREAKEVEN_E2E_PAGE: page });
      const e = await until(`an answer on ${page}`, 40000, () => h.last('asked'));
      console.log(e);
      await stop(app);
      assert.equal(e.from, new URL(page).origin);
      return e.answer;
    };
    assert.equal(await ask('https://breakeven.brignano.io/'), 'allowed 1');
    const other = createServer((_, res) => res.setHeader('content-type', 'text/html').end('<!doctype html><title>Another site</title>')).listen(0, 'localhost');
    await once(other, 'listening');
    try { assert.match(await ask(`http://localhost:${other.address().port}/`), /^refused .*not allowed/i); } finally { other.close(); other.closeAllConnections(); }
  },
};
if (release) checks['the release build starts, and closes when PokerStars opens'] = async () => {
  const h = home(), app = start(release, h.env);
  await wait(12000);
  assert.ok(!app.ended, 'it keeps running');
  const stars = await pokerstars(h.dir);
  await until('the app to close', 25000, () => app.ended);
  assert.deepEqual([app.code, h.events()], [0, []]);
  await stop(stars);
};

let failed = 0;
for (const [name, check] of Object.entries(checks)) {
  if (!name.includes(process.env.ONLY ?? '')) continue; // ONLY='no other site' runs just that one
  try { await check(); console.log(`✓ ${name}`); } catch (e) { failed++; console.log(`✕ ${name}\n${e.stack}`); }
  for (const p of [...running]) await stop(p);
}
process.exit(failed ? 1 : 0);
