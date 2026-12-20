// Count cards page. Everything runs on this device: nothing is sent anywhere.
// The live count is kept in this browser (localStorage) so a refresh or a
// locked phone doesn't lose it.
import { tag, decksLeft, trueCount, signed, buildShoe } from './hilo.mjs';

const $ = (id) => document.getElementById(id);
const val = (name) => document.querySelector(`input[name=${name}]:checked`).value;
const KEY = 'breakeven.count.live';

// ── Tools sidebar ──────────────────────────────────────────────────────────
const shell = document.querySelector('.app-shell');
const nav = $('app-nav');
const toggle = document.querySelector('.app-sidebar-toggle');

function go(tool) {
  document.querySelectorAll('[data-tool]').forEach((s) => { s.hidden = s.dataset.tool !== tool; });
  document.querySelectorAll('.app-sidebar a').forEach((a) => {
    if (a.dataset.go === tool) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  try { if (nav.matches(':popover-open')) nav.hidePopover(); } catch { /* no popover support */ }
  document.querySelector('.app-main').scrollTop = 0;
}
document.querySelectorAll('.app-sidebar a').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  history.replaceState(null, '', a.dataset.go === 'pot' ? '#pot-odds' : location.pathname);
  go(a.dataset.go);
}));
toggle.addEventListener('click', () => {
  const collapse = shell.dataset.sidebar === 'expanded';
  shell.dataset.sidebar = collapse ? 'collapsed' : 'expanded';
  toggle.setAttribute('aria-expanded', String(!collapse));
  toggle.setAttribute('aria-label', collapse ? 'Expand sidebar' : 'Collapse sidebar');
});
if (location.hash === '#pot-odds') go('pot');

// ── Live count / Trainer switch ────────────────────────────────────────────
document.querySelectorAll('input[name=view]').forEach((i) => i.addEventListener('change', () => {
  const live = val('view') === 'live';
  $('live').hidden = !live;
  $('trainer').hidden = live;
}));

// ── Live count ─────────────────────────────────────────────────────────────
let taps = [];
try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && Array.isArray(saved.taps)) {
    taps = saved.taps.filter((t) => t === 1 || t === 0 || t === -1);
    const deck = document.querySelector(`input[name=ldecks][value="${saved.decks}"]`);
    if (deck) deck.checked = true;
  }
} catch { /* storage blocked: start fresh */ }

function paintLive() {
  const running = taps.reduce((a, b) => a + b, 0);
  const left = decksLeft(+val('ldecks'), taps.length);
  $('lrc').textContent = signed(running);
  $('ltc').textContent = signed(trueCount(running, left));
  $('ldl').textContent = left;
  $('lseen').textContent = taps.length;
  $('lundo').disabled = taps.length === 0;
  try { localStorage.setItem(KEY, JSON.stringify({ decks: +val('ldecks'), taps })); } catch { /* fine */ }
}
document.querySelectorAll('.tap').forEach((b) => b.addEventListener('click', () => { taps.push(+b.dataset.tag); paintLive(); }));
$('lundo').addEventListener('click', () => { taps.pop(); paintLive(); });
$('lreset').addEventListener('click', () => { taps = []; paintLive(); });
document.querySelectorAll('input[name=ldecks]').forEach((i) => i.addEventListener('change', () => { taps = []; paintLive(); }));
paintLive();

// ── Trainer ────────────────────────────────────────────────────────────────
let shoe = [];
let dealt = 0;
let running = 0;
let timer = null;
const guess = { rc: 0, tc: 0 };
let right = 0;
let tries = 0;
let streak = 0;

const left = () => decksLeft(+val('decks'), dealt);
const practice = () => val('mode') === 'practice';

function paintTrainer() {
  const hide = practice();
  $('rc').textContent = hide ? '?' : signed(running);
  $('tc').textContent = hide ? '?' : signed(trueCount(running, left()));
  $('dl').textContent = left();
  $('rc').classList.toggle('hidden-val', hide);
  $('tc').classList.toggle('hidden-val', hide);
  $('quiz').hidden = !hide;
  // Nothing to check before the first card, or while a batch is dealing.
  $('check').disabled = dealt === 0 || timer !== null;
  document.querySelectorAll('.mini .t').forEach((e) => { e.hidden = hide; });
}

function newShoe() {
  clearTimeout(timer);
  timer = null;
  shoe = buildShoe(+val('decks'));
  dealt = 0;
  running = 0;
  $('deal').disabled = false;
  guess.rc = 0;
  guess.tc = 0;
  $('grc').textContent = '0';
  $('gtc').textContent = '0';
  $('trail').replaceChildren();
  $('result').replaceChildren();
  const big = $('big');
  big.className = 'pcard empty';
  big.textContent = 'Press Deal to start';
  paintTrainer();
}

function show([rank, suit]) {
  const red = suit === '♥' || suit === '♦';
  const big = $('big');
  big.className = red ? 'pcard red' : 'pcard';
  big.setAttribute('aria-label', `${rank}${suit}`);
  const corner = document.createElement('span'); corner.className = 'r'; corner.textContent = rank;
  const pip = document.createElement('span'); pip.className = 's'; pip.textContent = suit;
  const foot = corner.cloneNode(true); foot.classList.add('flip');
  big.replaceChildren(corner, pip, foot);

  const mini = document.createElement('div'); mini.className = 'mini';
  const face = document.createElement('div'); face.className = red ? 'f red' : 'f'; face.textContent = rank + suit;
  const t = document.createElement('div'); t.className = 't'; t.textContent = signed(tag(rank)); t.hidden = practice();
  mini.append(face, t);
  const trail = $('trail');
  trail.append(mini);
  while (trail.children.length > 7) trail.firstChild.remove();
}

function deal() {
  if (timer) return;
  $('result').replaceChildren();
  let n = 10;
  // Stop at the cut card: the last half deck is never dealt.
  const cut = shoe.length - 26;
  if (dealt >= cut) { $('big').textContent = 'End of the shoe. Press New shoe.'; return; }
  $('deal').disabled = true;
  $('check').disabled = true;
  timer = -1; // dealing; a real timeout id replaces it after the first card
  const step = () => {
    if (n-- <= 0 || dealt >= cut) { timer = null; $('deal').disabled = false; paintTrainer(); return; }
    const card = shoe[dealt++];
    running += tag(card[0]);
    show(card);
    paintTrainer();
    timer = setTimeout(step, +val('speed'));
  };
  step();
}

document.querySelectorAll('[data-step]').forEach((b) => b.addEventListener('click', () => {
  const [which, by] = b.dataset.step.split(':');
  guess[which] += +by;
  $(`g${which}`).textContent = signed(guess[which]);
}));

$('check').addEventListener('click', () => {
  const tc = trueCount(running, left());
  const ok = guess.rc === running && guess.tc === tc;
  tries++;
  if (ok) { right++; streak++; } else streak = 0;
  const box = document.createElement('div'); box.className = ok ? 'msg msg-success' : 'msg msg-danger';
  const content = document.createElement('div'); content.className = 'msg-content';
  const title = document.createElement('p'); title.className = 'msg-title'; title.textContent = ok ? 'Spot on' : 'Not quite';
  const body = document.createElement('p'); body.className = 'msg-body';
  body.textContent = `Running count ${signed(running)} ÷ ${left()} decks left = true count ${signed(tc)}.`;
  content.append(title, body); box.append(content);
  $('result').replaceChildren(box);
  $('streak').textContent = streak;
  $('score').textContent = `${right} of ${tries}`;
  document.querySelectorAll('.mini .t').forEach((e) => { e.hidden = false; });
});

$('deal').addEventListener('click', deal);
$('shuffle').addEventListener('click', newShoe);
document.querySelectorAll('input[name=decks]').forEach((i) => i.addEventListener('change', newShoe));
document.querySelectorAll('input[name=mode]').forEach((i) => i.addEventListener('change', paintTrainer));
newShoe();
