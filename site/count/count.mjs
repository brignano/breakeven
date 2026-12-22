// Count cards page. Everything runs on this device. The only thing sent is one
// count_checked event per page load (visits.js), with no cards in it.
import { tag, decksLeft, trueCount, signed, buildShoe } from './hilo.mjs';
import { FIRST, HINTS, LESSONS, ROUNDS, SPOTS, VALUES, cardSays, choices, countOf, edge, edgeSays, pace, spotSays, why } from './lessons.mjs';
import { cardEl, ico, slideFrom } from '../table/cards.mjs';

const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');

// ── What this browser remembers: the live count, and which lessons are done ──
const LIVE = 'breakeven.count.live', LEARN = 'breakeven.count.learn';
const load = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked: fine */ } };

// ── The table ──
const SUIT = { '♠': ['s', 'spades'], '♥': ['h', 'hearts'], '♦': ['d', 'diamonds'], '♣': ['c', 'clubs'] };
const RANK = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' };
function draw([rank, suit]) {
  const [code, name] = SUIT[suit], el = cardEl([rank, code]);
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', `${RANK[rank] || rank} of ${name}`);
  return el;
}
function lay(cards, how = '') {
  const els = cards.map(draw);
  $('mid').className = `mid ${how}`; $('mid').replaceChildren(...els);
  if (!still.matches) els.forEach((e, i) => slideFrom($('stock').parentNode, e, i * 160));
}
const sign = (big, small) => { $('mid').className = 'mid'; $('mid').innerHTML = `<div class="sign"><strong>${big}</strong><span>${small}</span></div>`; };
function shoeAt(left, of) {
  $('stock').style.height = `${left / of * 80}%`; $('pile').style.height = `${(1 - left / of) * 84}%`;
  $('decks').textContent = `${left === .5 ? '½' : String(left).replace('.5', '½')} deck${left > 1 ? 's' : ''}\nleft`;
}
const say = (head, text, state = '', more = '') => { $('coach').innerHTML = `<h2 class="${state}">${state && ico(state === 'ok' ? 'yes' : 'no')}${head}</h2><p>${text}</p>${more}`; };

// Redrawing the buttons drops keyboard focus: put it back on the same one, or the main one.
let held = '';
function acts(list, cls = '') {
  const el = $('acts');
  if (el.contains(document.activeElement)) held = document.activeElement.dataset.m;
  el.className = `acts ${cls}`;
  el.innerHTML = list.map(({ m, label, hint, kind = 'btn-secondary', href }) => (href ? `<a class="btn ${kind}" href="${href}">${label}</a>` : `<button type="button" class="btn ${kind}" data-m="${m}">${label}${hint ? `<small>${hint}</small>` : ''}</button>`)).join('');
  if (held && list.length) { (el.querySelector(`[data-m="${held}"]`) || el.querySelector('.btn-primary, .btn')).focus({ preventScroll: true }); held = ''; }
}
const go = (m, label) => acts([{ m, label, kind: 'btn-primary wide' }]);
const three = (key, hints = true) => acts([[1, '2 to 6'], [0, '7 to 9'], [-1, '10 to ace']].map(([v, hint]) => ({ m: `${key}:${v}`, label: signed(v), hint: hints && hint })), 'three');

// ── Lessons ──
const known = load(LEARN);
const passed = LESSONS.map((_, i) => !!known?.passed?.[i]);
let step = Math.max(0, passed.indexOf(false)), n = 0, right = 0, run = 0, cards = [], shoe = [], timer, locked = false, counted = false;
const next = () => { if (!shoe.length) shoe = buildShoe(6); return shoe.pop(); };
const tally = (text) => { $('tally').textContent = text; };

function track() {
  $('track').innerHTML = LESSONS.map((name, i) => `<li class="${i === step ? 'now' : passed[i] ? 'ok' : ''}"><button type="button" data-step="${i}"${i === step ? ' aria-current="step"' : ''}>${passed[i] ? `${ico('yes')}<span class="visually-hidden">Done: </span>` : ''}${name}</button></li>`).join('');
}
function begin(i) {
  clearTimeout(timer); step = i; n = 0; right = 0; run = 0; locked = false; held = '';
  $('play').dataset.lesson = i; track(); shoeAt(6, 6); tally('');
  if (i === 0) value();
  else if (i === 1) { sign('0', 'Every new shoe starts here'); say('Now keep a running total', 'Cards come out two at a time. Add them up in your head, then say what you got. It gets faster.'); go('round', 'Deal me in'); }
  else bet();
}

// 1. One card at a time.
function value() {
  let card = next(); while (n < FIRST.length && tag(card[0]) !== FIRST[n]) card = next();
  cards = [card]; locked = false; lay(cards, 'one'); tally(`Count ${signed(run)}`);
  if (!n) say('What is this card worth?', 'Low cards are +1, high cards are −1, and the middle is 0.');
  else say(`Card ${n + 1} of ${VALUES}`, n < HINTS ? 'Tap what it adds to the count.' : 'Now without the hints.');
  three('value', n < HINTS);
}
function valued(said) {
  const rank = cards[0][0], worth = tag(rank), ok = said === worth;
  run += worth; n++; if (ok) right++;
  tally(`Count ${signed(run)}`);
  say(ok ? `Right, ${signed(worth)}` : `${cardSays(rank)} is ${signed(worth)}`, why(rank), ok ? 'ok' : 'miss');
  // Once the hints are gone, a right answer moves on by itself.
  if (ok && n > HINTS && n < VALUES) { locked = true; timer = setTimeout(value, 900); } else go(n === VALUES ? 'end' : 'next', n === VALUES ? 'See how you did' : 'Next card');
}

// 2. A run of cards, two at a time, then the count.
function round() {
  cards = Array.from({ length: ROUNDS[n] }, next); run = countOf(cards);
  say(`Round ${n + 1} of ${ROUNDS.length}`, n ? 'Start again from 0.' : 'Start from 0. Look for pairs that cancel out, like a 5 and a king.'); acts([]);
  let i = 0;
  const pair = () => { if (i >= cards.length) return ask(); lay(cards.slice(i, i + 2)); i += 2; timer = setTimeout(pair, pace(n)); };
  pair();
}
function ask() {
  sign('?', `${cards.length} cards`); say("What's the count?", 'Low +1, middle 0, high −1.');
  acts(choices(run).map((c) => ({ m: `count:${c}`, label: signed(c) })));
}
function answered(said) {
  const ok = said === run; n++; if (ok) right++;
  if (!counted) { counted = true; window.gtag?.('event', 'count_checked'); }
  $('mid').className = 'mid all';
  $('mid').replaceChildren(...cards.map((c) => { const cell = document.createElement('div'), worth = document.createElement('span'); cell.className = 'cell'; worth.className = 'worth'; worth.textContent = signed(tag(c[0])); cell.append(draw(c), worth); return cell; }));
  say(ok ? `Right, it's ${signed(run)}` : `It was ${signed(run)}`, ok ? 'Here are the cards you just counted.' : `You said ${signed(said)}. Here's every card, so you can see where it slipped.`, ok ? 'ok' : 'miss');
  go(n === ROUNDS.length ? 'end' : 'round', n === ROUNDS.length ? 'See how you did' : 'Next round');
}

// 3. The same count means more when fewer cards are left.
function bet() {
  const [count, decks] = SPOTS[n];
  sign(signed(count), 'is the count'); shoeAt(decks, 6);
  say(n ? `Shoe ${n + 1} of ${SPOTS.length}` : 'Bet small, or bet more?', `The count is ${signed(count)} with ${decks} deck${decks > 1 ? 's' : ''} left.${n ? '' : ' Divide the count by the decks left. At +2 or more, the cards favor you.'}`);
  acts([{ m: 'bet:0', label: 'Bet small' }, { m: 'bet:1', label: 'Bet more' }], 'two');
}
function lean(tc) {
  const e = edge(tc);
  return `<div class="lean"><div aria-hidden="true"><i class="${e > 0 ? 'you' : ''}" style="${e > 0 ? 'left' : 'right'}:50%;width:${Math.min(50, Math.abs(e) * 20)}%"></i></div><p aria-hidden="true"><span>Favors the house</span><span>Favors you</span></p><p class="visually-hidden">${edgeSays(tc)}</p></div>`;
}
function betted(more) {
  const { ok, best, tc, sum } = spotSays(n, more), move = best ? 'bet more' : 'bet small'; n++; if (ok) right++;
  say(ok ? `Right, ${move}` : `Better to ${move}`, sum, ok ? 'ok' : 'miss', lean(tc));
  go(n === SPOTS.length ? 'end' : 'spot', n === SPOTS.length ? 'See how you did' : 'Next shoe');
}

function end() {
  passed[step] = true; save(LEARN, { ...load(LEARN), passed }); track(); tally('');
  sign(`${right}<small> of ${n}</small>`, 'right');
  const good = right / n >= .8, again = { m: 'again', label: 'Go again' };
  if (step < LESSONS.length - 1) {
    say(good ? "You've got it" : 'Good start', good ? `Next: ${['adding them up as they come', 'what the number is for'][step]}.` : 'Go again if you like, or carry on.');
    acts([again, { m: 'on', label: 'Next lesson', kind: 'btn-primary' }], 'two');
  } else {
    say("That's all of counting", 'The rest is practice. Try it on real hands: turn on the count quiz at the Daily table.');
    acts([again, { label: "Today's table", kind: 'btn-primary', href: '/table/' }], 'two');
  }
}

// ── Counter, for a home game. The count is kept, so a refresh or a locked phone doesn't lose it. ──
let taps = [], last = null; // last: the shoe before this one, so Undo can bring it back
const deckInput = (d) => document.querySelector(`[name=decks][value="${d}"]`);
let decks = 6;
const live = load(LIVE);
if (live && Array.isArray(live.taps)) { taps = live.taps.filter((t) => t === 1 || t === 0 || t === -1); if (deckInput(live.decks)) decks = +live.decks; }

function counter() {
  const running = taps.reduce((a, b) => a + b, 0), left = decksLeft(decks, taps.length), tc = trueCount(running, left), e = edge(tc);
  deckInput(decks).checked = true;
  sign(signed(tc), `true count · running ${signed(running)}`); shoeAt(left, decks); tally('');
  $('undo').disabled = !taps.length && !last;
  say(e > 0 ? 'The cards favor you' : e < 0 ? 'The cards favor the house' : 'About even', `${e ? `${edgeSays(tc)} ` : ''}${taps.length} card${taps.length === 1 ? '' : 's'} seen.`);
  save(LIVE, { decks, taps });
}
function newShoe(d) { if (taps.length) last = { taps, decks }; taps = []; decks = d; counter(); }

// ── Which half of the page: the one used last. Someone with a count under way gets the counter. ──
let view = known?.view || (taps.length ? 'counter' : 'learn');
function show() {
  clearTimeout(timer); held = '';
  const learn = view === 'learn';
  document.querySelector(`[name=view][value=${learn ? 'learn' : 'counter'}]`).checked = true;
  $('track').hidden = !learn; $('setup').hidden = $('note').hidden = learn;
  $('sub').textContent = learn ? 'Three short lessons' : 'Tap each card as it lands';
  if (learn) begin(step); else { save(LEARN, { ...load(LEARN), view, passed }); delete $('play').dataset.lesson; locked = false; three('tap'); counter(); }
}

const DO = {
  value: valued, next: value, round, count: answered, bet: (v) => betted(v === 1), spot: bet, end,
  again: () => begin(step), on: () => { begin(step + 1); $('acts').querySelector('.btn').focus({ preventScroll: true }); },
  tap: (v) => { taps.push(v); last = null; counter(); },
};
$('acts').addEventListener('click', (e) => { const m = e.target.closest('[data-m]')?.dataset.m; if (!m || locked) return; const [what, v] = m.split(':'); DO[what](+v); });
$('track').addEventListener('click', (e) => { const i = e.target.closest('[data-step]')?.dataset.step; if (i) { begin(+i); $('track').querySelector(`[data-step="${i}"]`).focus({ preventScroll: true }); } });
document.querySelectorAll('[name=view]').forEach((i) => i.addEventListener('change', () => { view = i.value; save(LEARN, { ...load(LEARN), view, passed }); show(); }));
document.querySelectorAll('[name=decks]').forEach((i) => i.addEventListener('change', () => newShoe(+i.value)));
$('undo').addEventListener('click', () => { if (taps.length) taps.pop(); else if (last) { ({ taps, decks } = last); last = null; } counter(); });
$('fresh').addEventListener('click', () => newShoe(decks));
show();
