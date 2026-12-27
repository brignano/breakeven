// The Pot odds page. Everything runs on this device. The only thing sent is
// one odds_checked event per page load (visits.js), with no cards or amounts.
// The maths and the words are in poker.mjs; the simulating is in equity-worker.mjs.
import { RANKS, SUITS, amount, answer, ask, cardId, classify, money, percent, potOdds, step } from './poker.mjs';
import { cardEl, ico } from '../table/cards.mjs';

const $ = (id) => document.getElementById(id);
const KEY = 'breakeven.odds', GAMES = ['holdem', 'omaha', 'hilo'];
const BOARD = ['Flop card 1', 'Flop card 2', 'Flop card 3', 'Turn', 'River'], SHORT = ['Flop', 'Flop', 'Flop', 'Turn', 'River'];
const size = () => (st.game === 'holdem' ? 2 : 4); // your cards come first in st.slots, then the board
const name = (i) => (i < size() ? `You, ${['first', 'second', 'third', 'fourth'][i]} card` : BOARD[i - size()]);
const SUIT = { c: 'clubs', d: 'diamonds', h: 'hearts', s: 'spades' }, WORD = { T: '10', J: 'jack', Q: 'queen', K: 'king', A: 'ace' };
const parts = (c) => [RANKS[c >> 2].replace('T', '10'), SUITS[c & 3]];
const say = (c) => `${WORD[RANKS[c >> 2]] || RANKS[c >> 2]} of ${SUIT[SUITS[c & 3]]}`;

const empty = (keep) => ({ game: 'holdem', slots: Array(['omaha', 'hilo'].includes(keep?.game) ? 9 : 7).fill(null), next: 0, pot: '', call: '', opponents: 1, blind: '', ...keep });
let st = empty(), need = 0, run = 0, checked = false;

// ── What this browser remembers: the hand on the table, so a refresh keeps it ──
try {
  const m = JSON.parse(localStorage.getItem(KEY)), cards = m?.slots?.filter((c) => c !== null) ?? [];
  if ([undefined, ...GAMES].includes(m?.game) && m?.slots?.length === (['omaha', 'hilo'].includes(m.game) ? 9 : 7) && cards.every((c) => Number.isInteger(c) && c >= 0 && c < 52) && new Set(cards).size === cards.length
    && m.next >= 0 && m.next < m.slots.length && m.opponents >= 1 && m.opponents <= 9 && ['pot', 'call', 'blind'].every((k) => typeof m[k] === 'string')) st = empty(m);
} catch { /* blocked or unreadable: start empty */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch { /* fine */ } };

// ── The table ──
let slots = [];
function laySlots() {
  $('mine').replaceChildren(); $('board').replaceChildren();
  $('mine').classList.toggle('four', size() === 4);
  slots = st.slots.map((_, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.addEventListener('click', () => { st.slots[i] = null; st.next = i; update(); });
    $(i < size() ? 'mine' : 'board').append(b);
    return b;
  });
  $('seats').replaceChildren();
}
function drawTable(pot) {
  if (slots.length !== st.slots.length) laySlots();
  slots.forEach((b, i) => {
    const c = st.slots[i];
    b.className = `slot${c === null ? ' empty' : ''}${c === null && i === st.next ? ' next' : ''}`;
    b.setAttribute('aria-label', c === null ? `${name(i)}, empty${i === st.next ? ', filled next' : ''}` : `${name(i)}, ${say(c)}. Take it back`);
    if (b.dataset.card !== String(c)) {
      b.replaceChildren(c === null ? (i < size() ? 'You' : SHORT[i - size()]) : cardEl(parts(c)));
      b.firstElementChild?.setAttribute('aria-hidden', 'true'); // the label names the card
      // Draw the ranks from CSS: as text, "KKKK" is what voice control takes the button to be called.
      for (const e of b.querySelectorAll('.ix b, .court div')) { e.dataset.rank = e.textContent; e.textContent = ''; }
    }
    b.dataset.card = c;
  });
  const n = st.opponents;
  if ($('seats').children.length !== n) $('seats').replaceChildren(...Array.from({ length: n }, (_, i) => {
    const seat = document.createElement('div'), spread = n < 4 ? 0.3 : 0.38, x = n === 1 ? 0 : (i / (n - 1) - 0.5) * 2 * spread;
    seat.className = `villain${size() === 4 ? ' four' : ''}`; seat.style.left = `${50 + x * 100}%`; seat.style.top = `${2 + (Math.abs(x) / 0.42) ** 3 * 14}%`;
    for (let k = 0; k < size(); k++) { const e = cardEl(['A', 's']); e.classList.add('down'); seat.append(e); }
    return seat;
  }));
  const chips = pot > 0 ? Math.min(5, 1 + Math.floor(Math.log2(1 + pot / (2 * (amount(st.blind) || 1))))) : 0;
  $('chips').innerHTML = '<i></i>'.repeat(chips);
  $('potsum').innerHTML = pot > 0 ? `Pot <b>$${money(pot)}</b>` : 'Pot';
}

// ── The deck: aces first, one row a suit ──
const deck = new Map();
for (const s of 'shdc') for (const r of [...RANKS].reverse()) {
  const c = cardId(r + s), b = document.createElement('button'), [rank] = parts(c);
  b.type = 'button'; b.className = `dk${s === 'h' || s === 'd' ? ' red' : ''}`;
  b.innerHTML = `${rank}${ico(s)}`;
  b.addEventListener('click', () => pick(c));
  deck.set(c, b); $('deck').append(b);
}
function pick(c) {
  const at = st.slots.indexOf(c);
  if (at >= 0) { st.slots[at] = null; st.next = at; } else {
    if (!st.slots.includes(null)) return;
    st.slots[st.next] = c;
    for (let k = 1, n = st.slots.length; k < n && st.slots[st.next] !== null; k++) if (st.slots[(st.next + k) % n] === null) st.next = (st.next + k) % n;
  }
  update();
}
function drawDeck({ outs = [], dangers = [] } = {}) {
  for (const [c, b] of deck) {
    const used = st.slots.includes(c), out = outs.includes(c), bad = dangers.includes(c);
    b.classList.toggle('used', used); b.classList.toggle('out', out); b.classList.toggle('bad', bad);
    b.setAttribute('aria-label', say(c) + (used ? ', on the table. Take it back' : out ? st.game === 'hilo' ? ', helps you' : ', puts you ahead' : bad ? ', hurts you' : ''));
  }
  const n = outs.length, d = dangers.length, hilo = st.game === 'hilo'; // half a pot isn't being ahead
  const now = !st.slots.includes(null) ? 'Every card is out' : `Pick ${st.next < size() ? 'your cards' : ['the flop', 'the flop', 'the flop', 'the turn', 'the river'][st.next - size()]}`;
  $('deckhead').textContent = n || d ? [n && `${n} card${n > 1 ? 's' : ''} ${hilo ? 'help' : 'put'}${n > 1 ? '' : 's'} you${hilo ? '' : ' ahead'}`, d && `${d} hurt${d > 1 ? '' : 's'} you`].filter(Boolean).join(', ') : now;
  $('deckhint').textContent = n || d ? [n && (hilo ? '✓ helps' : '✓ ahead'), d && '! hurts'].filter(Boolean).join('  ') : st.slots.includes(null) ? 'Tap a card to put it on the table' : 'Tap a card to take it back';
}

// ── The answer ──
function show({ state, word, text }, equity = null) {
  const v = $('verdict');
  v.dataset.state = state;
  v.innerHTML = `<h2>${state === 'ok' ? ico('yes') : state === 'no' ? ico('no') : ''}${word}</h2><p>${text}</p>`
    + (need ? `<div class="odds" aria-hidden="true"><i style="width:${(equity ?? 0) * 100}%"></i><b style="left:${need * 100}%"></b><span style="left:${Math.max(14, need * 100)}%">need ${percent(need)}</span></div>` : '');
  $('example').hidden = st.slots.some((c) => c !== null) || !!st.pot || !!st.call;
}
let worker, spot = null;
function simulated({ data }) {
  if (data.id !== run) return;
  if (data.after) return drawDeck(classify(data.after, need));
  show(answer({ ...spot, equity: data.equity }), data.equity);
  if (!checked && spot.call !== null && spot.pot !== null) { checked = true; window.gtag?.('event', 'odds_checked'); }
}
function update() {
  save(); run++;
  const pot = amount(st.pot), call = amount(st.call), hole = st.slots.slice(0, size()).filter((c) => c !== null), board = st.slots.slice(size()).filter((c) => c !== null);
  need = pot && call && pot >= call ? potOdds(pot, call) : 0;
  drawTable(pot); drawDeck();
  $(st.game).checked = true; for (const g of ['omaha', 'hilo']) $(`${g}rule`).hidden = st.game !== g;
  $('opponents').textContent = st.opponents;
  $('fewer').disabled = st.opponents === 1; $('more').disabled = st.opponents === 9;
  const wait = ask({ pot, call, hole: hole.length, board: board.length, size: size(), hilo: st.game === 'hilo' });
  if (wait) return show({ state: 'ask', word: wait[0], text: wait[1] });
  spot = { pot, call, opponents: st.opponents, hilo: st.game === 'hilo' };
  if (!worker) {
    worker = new Worker(new URL('./equity-worker.mjs', import.meta.url), { type: 'module' });
    worker.onmessage = simulated;
    worker.onerror = () => { worker = null; show({ state: 'ask', word: 'That didn’t work', text: 'Refresh the page to try again. Your hand is saved.' }); };
  }
  worker.postMessage({ id: run, hole, board, opponents: st.opponents, hilo: spot.hilo });
}

// ── Amounts and buttons ──
const FIELDS = ['pot', 'call', 'blind'];
const fill = () => { for (const f of FIELDS) $(f).value = st[f]; };
for (const f of FIELDS) {
  $(f).addEventListener('input', () => { st[f] = $(f).value; update(); });
  $(f).addEventListener('focus', () => $(f).select());
}
for (const b of document.querySelectorAll('[data-step]')) b.addEventListener('click', () => {
  const [f, way] = b.dataset.step.split(':');
  st[f] = step(amount(st[f]), way * (amount(st.blind) || 1)); fill(); update();
});
$('fewer').addEventListener('click', () => { st.opponents--; update(); });
$('more').addEventListener('click', () => { st.opponents++; update(); });
$('fresh').addEventListener('click', () => { st = empty({ game: st.game, opponents: st.opponents, blind: st.blind }); fill(); update(); });
const EXAMPLE = { holdem: ['Ah', 'Kh', 'Qh', '7h', '2c'], omaha: ['Ah', 'Kh', 'Tc', '9d', 'Qh', '7h', '2c'], hilo: ['Ah', '2d', 'Kh', 'Qc', '8h', '7c', '3h'] };
$('example').addEventListener('click', () => {
  st = { ...st, slots: [...EXAMPLE[st.game].map(cardId), null, null], next: size() + 3, pot: '60', call: '20', opponents: 1 };
  fill(); update(); $('fresh').focus({ preventScroll: true });
});
// Changing game keeps the board, the amounts and as many of your cards as fit.
for (const g of GAMES) $(g).addEventListener('change', () => {
  const mine = st.slots.slice(0, size()), board = st.slots.slice(size());
  st.game = g;
  st.slots = [...Array.from({ length: size() }, (_, i) => mine[i] ?? null), ...board];
  st.next = Math.max(0, st.slots.indexOf(null));
  update();
});
fill(); update();
// Opened from Review hands in this tab: offer the way back.
try { $('back').hidden = !sessionStorage.getItem('breakeven.review'); } catch { /* storage is blocked */ }
