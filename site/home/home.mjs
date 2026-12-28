// One blackjack hand on the home page, graded by the Daily table's own odds and
// coach. What it sends (visits.js) is that someone made a first move, or went on
// to the Daily table or to poker, never the cards or the move.
import { table, total } from '../table/blackjack.mjs';
import { cardName, explain, handName, phrase } from '../table/coach.mjs';
import { cardEl, ico, slideFrom } from '../table/cards.mjs';
import { HANDS, shoeFor } from './hands.mjs';

const NAME = { h: 'Hit', s: 'Stand', d: 'Double', p: 'Split' };
const $ = (id) => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const OUT = { win: 'You win', lose: 'Dealer wins', push: 'Push', bust: 'Bust', blackjack: 'Blackjack' };
const count = (name) => window.gtag?.('event', name);
let i = 0, t, g, drawn = new Map(), moved = false;

const sum = (c) => { const [n, soft] = total(c); return soft && n < 21 && g.phase === 'play' ? `${n - 10}/${n}` : n; };

function paint() {
  const h = g.hand, fresh = [], el = (c) => { if (!drawn.has(c)) { drawn.set(c, cardEl(c)); fresh.push(c); } return drawn.get(c); };
  const seat = (box, hands) => $(box).replaceChildren(...hands.map(({ cards, label, cls = '' }) => {
    const hand = document.createElement('div'), row = document.createElement('div'), s = document.createElement('div');
    hand.className = `hand ${cards.length > 2 ? 'many' : ''} ${cls}`; row.className = 'row'; s.className = 'sum'; s.textContent = label;
    row.append(...cards.map(el)); hand.append(row, s); return hand;
  }));
  const hole = h.dealer[1], flip = h.shown && drawn.get(hole)?.classList.contains('down');
  seat('me', h.hands.map((x, k) => ({ cards: x.cards, label: `${x.out ? OUT[x.out] : 'You'} ${sum(x.cards)}`, cls: h.hands.length > 1 && !x.out ? (k === h.active ? 'live' : 'off') : '' })));
  $('me').classList.toggle('two', h.hands.length > 1);
  seat('dealer', [{ cards: h.dealer, label: `Dealer ${sum(h.shown ? h.dealer : [h.dealer[0]])}` }]);
  drawn.get(hole).classList.toggle('down', !h.shown);
  let at = 0;
  if (!still.matches) {
    const mine = h.hands.flatMap((x) => x.cards), first = fresh.length === 4 && !h.calls.length;
    const order = first ? [mine[0], h.dealer[0], mine[1], hole] : fresh;
    for (const c of order) { if (flip && !mine.includes(c)) at = Math.max(at, 450); slideFrom($('shoe'), drawn.get(c), at, c !== hole); at += 170; }
  }
  $('table').setAttribute('aria-label', `Blackjack table. ${h.hands.map((x) => `You have ${handName(x.cards)}.`).join(' ')} The dealer ${h.shown ? `has ${total(h.dealer)[0]}` : `shows ${cardName(h.dealer[0][0])}`}.`);
}

const button = (m, label, on = true) => `<button class="btn btn-secondary" data-m="${m}"${on ? '' : ' disabled'}>${label}</button>`;
function words() {
  const h = g.hand, last = h.calls.at(-1), x = last && explain(last), over = g.phase === 'over';
  const bars = x?.bars ? `<dl class="bars">${x.bars.map((b) => `<div><dt>${NAME[b.move]}</dt><dd><i style="width:${b.n}%"></i><span>${b.verb} about <span class="num">${b.n}</span> in 100</span></dd></div>`).join('')}</dl>` : '';
  const verdict = last ? `<h2 class="${last.ok ? 'ok' : 'miss'}">${ico(last.ok ? 'yes' : 'no')}${last.ok ? `Right, ${phrase(last.did, last.cards)}` : `Better to ${phrase(last.best, last.cards)}`}</h2><p>${x.why}</p>${bars}` : '';
  if (over) {
    const ok = h.calls.every((c) => c.ok), luck = h.net > 0 && !ok ? 'You won this time, but that was luck.' : h.net < 0 && ok ? 'You lost this one, but you played it right.' : '';
    $('coach').innerHTML = verdict + (luck ? `<p><strong>${luck}</strong></p>` : '');
    $('acts').innerHTML = `<a class="btn btn-primary" href="/table/#deal" data-go>Play today's 8 hands</a>${i + 1 < HANDS.length ? button('next', 'Try another hand') : ''}`;
  } else {
    $('coach').innerHTML = `${verdict}${last ? '<p>' : "<h2>What's your move?</h2><p>"}You ${last ? 'now ' : ''}have ${handName(h.hands[h.active].cards)}. ${last ? 'Your move.' : `The dealer shows ${cardName(h.dealer[0][0])}.`}</p>`;
    $('acts').innerHTML = Object.entries(NAME).map(([m, l]) => button(m, l, t.moves().includes(m))).join('');
  }
  $('acts').className = over ? 'acts after' : 'acts';
}
function deal() {
  drawn = new Map(); t = table('free', () => shoeFor(HANDS[i])); g = t.g; t.play('n'); paint(); words();
}
$('acts').addEventListener('click', (e) => {
  const m = e.target.closest('[data-m]')?.dataset.m, behavior = still.matches ? 'auto' : 'smooth';
  if (e.target.closest('[data-go]')) count('home_to_table');
  if (!m) return;
  if (!moved) { moved = true; count('home_first_move'); }
  if (m === 'next') { i++; deal(); } else { t.play(m); paint(); words(); }
  $('coach').focus({ preventScroll: true });
  const head = document.querySelector('.site-header').offsetHeight + 12, by = $('acts').getBoundingClientRect().bottom + 12 - innerHeight, top = $('table').getBoundingClientRect().top - head;
  if (by > 0) scrollBy({ top: by, behavior }); else if (m === 'next' && top < 0) scrollBy({ top, behavior });
});
$('to-poker').addEventListener('click', () => count('home_to_poker'));
deal();
