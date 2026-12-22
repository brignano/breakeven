// The Review hands page. Files are read here, on this device. The only thing
// sent is a hands_reviewed event when you open hands (visits.js), with nothing from
// the hands. Reading and wording are in hands.mjs; the simulating is in grade-worker.mjs.
import { cost, explain, grade, leftOut, parseHand, playerStyle, review, splitHands, summary } from './hands.mjs';
import { grader } from './grader.mjs';
import { RANKS, SUITS, percent, potOdds, step } from '../pot-odds/poker.mjs';
import { cardEl, ico } from '../table/cards.mjs';

const $ = (id) => document.getElementById(id);
const app = window.breakevenApp; // only in the tray app's window (desktop/src/main.rs): finds your hands by itself
const KEY = 'breakeven.review'; // sessionStorage: gone when the tab closes
const SUIT = { c: 'clubs', d: 'diamonds', h: 'hearts', s: 'spades' }, WORD = { T: '10', J: 'jack', Q: 'queen', K: 'king', A: 'ace' };
const say = (c) => `${WORD[RANKS[c >> 2]] || RANKS[c >> 2]} of ${SUIT[SUITS[c & 3]]}`;
const plural = (n, word) => `${n.toLocaleString('en-US')} ${word}${n === 1 ? '' : 's'}`;
const el = (tag, className, ...inside) => { const e = document.createElement(tag); if (className) e.className = className; e.append(...inside); return e; }; // text only: names come from files
const pick = (name, value) => { document.querySelector(`[name="${name}"][value="${value}"]`).checked = true; };
const picked = (name) => document.querySelector(`[name="${name}"]:checked`).value;

let st = null, reading = 0; // st: { review, source, example, left, at, view, show, y, from }
const save = () => { try { if (st) sessionStorage.setItem(KEY, JSON.stringify(st)); else sessionStorage.removeItem(KEY); } catch { /* full or blocked: it lasts until the page closes */ } };

for (let i = 0; i < 5; i++) { const c = cardEl(['A', 's']); c.classList.add('down'); $('fan').append(c); }

// ── Reading files ──
function problem(title, text) {
  $('problem').replaceChildren(...(title ? [el('div', 'msg msg-attention', el('div', 'msg-content', el('p', 'msg-title', title), el('p', 'msg-body', text)))] : []));
}
function busy(on) { for (const id of ['folder', 'files', 'example']) $(id).disabled = on; }
const HUGE = 100e6; // no hand history is this big

async function read(files, example = false, from = null) {
  const me = ++reading, hands = [], left = { files: [], game: 0, watched: 0, damaged: 0 };
  let used = 0, unreadable = 0;
  problem(); busy(true); $('missing').hidden = true; $('loading').hidden = !from || !!st;
  for (const [i, file] of files.entries()) {
    if (i % 20 === 0) { // let the page draw, and say how far along it is
      $('loading').textContent = $('folder').textContent = $('files').textContent = files.length > 20 ? `Reading ${i + 1} of ${files.length}…` : 'Reading…';
      await new Promise((go) => setTimeout(go));
    }
    let text = '';
    try { if (file.size < HUGE) text = await file.text(); } catch { unreadable++; continue; } // moved, or locked by PokerStars
    if (me !== reading) return;
    const parts = splitHands(text);
    if (!parts.length) { left.files.push(file.name); continue; }
    used++;
    for (const p of parts) { const { hand, skipped } = parseHand(p); if (hand) hands.push(hand); else left[skipped]++; }
  }
  $('folder').textContent = 'Choose your folder'; $('files').textContent = 'Choose files'; $('loading').hidden = true; busy(false);
  const why = leftOut(left);
  if (unreadable) why.push(`${plural(unreadable, 'file')} couldn’t be opened. Close PokerStars and try again.`);
  if (!hands.length) {
    if (from) return notFound(why.join(' '));
    return files.length ? problem('No Hold’em hands of yours in there', why.join(' ')) : problem('No hand histories in that folder', 'PokerStars saves them as .txt files. “Where are my hands?” below shows where to look.');
  }
  st = { review: review(hands), source: example ? '' : `${plural(hands.length === 1 ? 1 : new Set(hands.map((h) => h.id)).size, 'hand')} from ${from ? `your ${from.picked ? '' : 'PokerStars '}folder.${from.emptyPick ? ' The folder you chose has no hands.' : ''}` : plural(used, 'file')}`, example, left: why, at: 0, view: st?.view ?? 'bets', show: st?.show ?? 'look', y: 0, from: from?.key };
  if (!example) window.gtag?.('event', 'hands_reviewed');
  show(); scrollTo(0, 0); $('heading').focus({ preventScroll: true });
}

// The browser's own folder input, not showDirectoryPicker(): Chrome refuses that
// one anything inside AppData or Library, which is where PokerStars saves hands.
function choose(folder) {
  const input = document.createElement('input');
  input.type = 'file'; input.multiple = true;
  if (folder) input.webkitdirectory = true; else input.accept = '.txt,text/plain';
  input.addEventListener('change', () => read([...input.files].filter((f) => !folder || /\.txt$/i.test(f.name))));
  input.click();
}
$('folder').hidden = !('webkitdirectory' in HTMLInputElement.prototype);
$('folder').addEventListener('click', () => choose(true));
$('files').addEventListener('click', () => choose(false));
$('example').addEventListener('click', async () => {
  busy(true);
  try {
    const r = await fetch('example.txt');
    if (!r.ok) throw new Error(r.status);
    read([new File([await r.blob()], 'example.txt')], true);
  } catch { busy(false); problem('The example didn’t load', 'Check your connection and try again.'); }
});
for (const b of document.querySelectorAll('[data-copy]')) b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($(b.dataset.copy).textContent); b.textContent = 'Copied'; $('status').textContent = 'Copied'; } catch { getSelection().selectAllChildren($(b.dataset.copy)); }
});

// ── In the tray app ──
// Reads the folder the app found: on opening, whenever the window comes back,
// and when you pick another folder. Skipped when no file has changed.
let lastKey = null;
function notFound(why = '') { // why: it found files, but nothing in them to review
  st = null; lastKey = null; save(); show();
  $('missing-title').textContent = why ? 'No Hold’em hands of yours yet' : 'We couldn’t find your hands';
  $('missing-why').textContent = why; $('missing-why').hidden = !why; $('missing-how').hidden = !!why;
  $('missing').hidden = false;
}
async function fromApp() {
  let found;
  try { found = await app.list(); } catch { return; } // PokerStars just opened, so the app is taking this window away
  if (!found.files.length) return notFound();
  const key = JSON.stringify([found.picked, found.emptyPick, ...found.files.map((f) => [f.id, f.size, f.modified])]);
  if (key === (st?.from ?? lastKey)) return;
  lastKey = key;
  await read(found.files.map((f) => ({ name: f.name, size: f.size, text: () => app.read(f.id) })), false, { ...found, key });
}

// ── Your bets ──
const card = (c) => {
  const [r, s] = [RANKS[c >> 2].replace('T', '10'), SUITS[c & 3]], e = el('span', `dk${s === 'h' || s === 'd' ? ' red' : ''}`);
  e.innerHTML = `${r}${ico(s)}`;
  return e;
};
function openInPotOdds(s) {
  const cards = [...s.hole, ...s.board];
  try {
    localStorage.setItem('breakeven.odds', JSON.stringify({ slots: [...cards, ...Array(7 - cards.length).fill(null)], next: Math.min(6, cards.length), pot: step(s.pot, 0), call: step(s.call, 0), opponents: Math.min(9, s.opponents), blind: s.blind ? step(s.blind, 0) : '' }));
  } catch { /* storage is blocked: Pot odds opens empty */ }
}
function spotEl(s, equity) {
  const g = grade(s.action, equity, potOdds(s.pot, s.call), s.board.length === 5), a = el('a', 'spot'), mini = el('span', 'mini', ...[...s.hole, ...s.board].map(card)), title = el('strong', '', g.word);
  a.href = '/pot-odds/'; a.dataset.state = g.state;
  mini.setAttribute('role', 'img');
  mini.setAttribute('aria-label', `Your ${s.hole.map(say).join(' and ')}${s.board.length ? `, with ${s.board.map(say).join(', ')} on the table` : ', before the flop'}.`);
  if (g.state === 'success') title.insertAdjacentHTML('afterbegin', ico('yes'));
  a.append(mini, el('div', '', title, el('p', '', explain(s, equity))));
  a.addEventListener('click', () => openInPotOdds(s));
  a.addEventListener('auxclick', () => openInPotOdds(s));
  return el('li', '', a);
}
const check = grader(
  () => new Worker(new URL('./grade-worker.mjs', import.meta.url), { type: 'module' }),
  (s) => { if (!st?.review.sessions.includes(s)) return; save(); if (s === st.review.sessions[st.at]) bets(); },
  () => { $('heading').textContent = 'That didn’t work'; $('none').textContent = 'Refresh the page to try again.'; $('none').hidden = false; },
);
function bets() {
  const s = st.review.sessions[st.at], many = st.review.sessions.length > 1;
  $('summary').textContent = summary(s);
  $('days').hidden = !many; $('earlier').disabled = st.at === st.review.sessions.length - 1; $('later').disabled = st.at === 0;
  $('spots').replaceChildren(); $('none').hidden = true; $('filter').hidden = !s.spots.length;
  if (!s.spots.length) { $('heading').textContent = 'No bets to look at'; $('none').textContent = 'Nobody bet into you in this session.'; $('none').hidden = false; return; }
  if (!s.equities) { $('heading').textContent = 'Checking your bets…'; return check(s); }
  const looks = s.spots.map((b, i) => grade(b.action, s.equities[i], potOdds(b.pot, b.call), b.board.length === 5).look), n = looks.filter(Boolean).length;
  $('heading').textContent = n ? `${plural(n, 'bet')} worth a second look` : 'Nothing needs a second look';
  $('status').textContent = $('heading').textContent;
  const all = picked('show') === 'all';
  const order = s.spots.map((_, i) => i).filter((i) => all || looks[i]); // every bet in the order you played, or the ones worth a look with the costliest first
  if (!all) order.sort((a, b) => cost(s.spots[b], s.equities[b]) - cost(s.spots[a], s.equities[a]));
  $('spots').replaceChildren(...order.map((i) => spotEl(s.spots[i], s.equities[i])));
  if (!all && !n) { $('none').textContent = `You faced ${plural(s.spots.length, 'bet')}, and the price was right every time you called or folded.`; $('none').hidden = false; }
}

// ── Players ──
function playerEl(p) {
  const style = playerStyle(p), rate = (label, x) => { const bar = el('i', '', el('i')); bar.firstChild.style.width = percent(x); return el('div', 'rate', el('span', '', label), bar, el('span', '', percent(x))); };
  return el('li', 'who',
    el('div', '', el('b', '', p.name), ' ', el('span', '', plural(p.hands, 'hand')), ...(style ? [el('p', 'style', style[0]), el('p', 'tip', style[1])] : [])),
    el('div', 'rates', rate('Hands they play', p.plays), rate('Hands they raise', p.raises)));
}
function people() {
  const here = new Set(st.review.sessions[st.at].players), all = st.review.players.filter((p) => here.has(p.name)), known = all.filter((p) => playerStyle(p)), few = all.filter((p) => !playerStyle(p));
  $('people').replaceChildren(...known.map(playerEl)); $('fewer').replaceChildren(...few.map(playerEl));
  $('few').hidden = !few.length; $('few').open = !known.length;
  $('few-title').textContent = `${plural(few.length, 'player')} with too few hands to tell`;
}

// ── The page ──
function show() {
  $('start').hidden = !!st || !!app; $('result').hidden = !st;
  if (!st) return;
  pick('view', st.view); pick('show', st.show);
  $('bets').hidden = st.view !== 'bets'; $('players').hidden = st.view !== 'players';
  $('source').textContent = st.example ? 'Example hands, not yours' : st.source;
  $('skipped').hidden = !st.left.length; $('why').replaceChildren(...st.left.map((t) => el('li', '', t)));
  bets(); people(); save();
}
for (const r of document.querySelectorAll('[name="view"], [name="show"]')) r.addEventListener('change', () => { st.view = picked('view'); st.show = picked('show'); show(); });
$('earlier').addEventListener('click', () => { st.at++; show(); });
$('later').addEventListener('click', () => { st.at--; show(); });
if (!app) $('again').addEventListener('click', () => { st = null; save(); show(); scrollTo(0, 0); $('files').focus({ preventScroll: true }); });
addEventListener('pagehide', () => { if (st) { st.y = scrollY; save(); } });

try { st = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* start fresh */ }
try { show(); if (st) scrollTo(0, st.y); } catch { st = null; save(); show(); } // saved by an older version
if (app) {
  $('again').textContent = 'Change folder';
  for (const id of ['again', 'pick-folder']) $(id).addEventListener('click', () => app.choose());
  $('look-again').addEventListener('click', fromApp);
  for (const e of ['breakeven:shown', 'breakeven:folder']) addEventListener(e, fromApp);
  fromApp();
}
