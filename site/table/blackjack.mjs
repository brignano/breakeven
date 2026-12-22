// Blackjack rules, strategy and the daily shoe. Pure functions, no DOM, no
// network: the page imports them and so do the tests (tests/blackjack.test.mjs).
// Rules: 6 decks, dealer stands on all 17s, dealer peeks, double any two cards,
// double after a split, one split per hand, split aces get one card each.
import { tag } from '../count/hilo.mjs';

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['s', 'h', 'd', 'c'];
export const DECKS = 6, SEG = 24, DAILY_HANDS = 8, SHOE_HANDS = 10;
export const CLOSE = 0.01; // moves within a penny per dollar are a coin toss: accept both
export const val = (r) => (r === 'A' ? 1 : /^(10|J|Q|K)$/.test(r) ? 10 : +r);
const add = (t, s, v) => { // running total with an ace held as 11 when it fits
  t += v; if (v === 1 && t + 10 <= 21) { t += 10; if (s) t -= 10; else s = true; }
  if (t > 21 && s) { t -= 10; s = false; }
  return [t, s];
};
export const total = (cards) => cards.reduce(([t, s], c) => add(t, s, val(c[0])), [0, false]);

// ── Odds, treating every draw as a fresh deck (close enough for 6 decks) ──
const P = [[1, 1 / 13], ...[2, 3, 4, 5, 6, 7, 8, 9].map((v) => [v, 1 / 13]), [10, 4 / 13]];
const memo = new Map();
const once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const dealerFrom = (t, s) => once(`d${t}${s}`, () => {
  const o = {};
  if (t > 21) return { bust: 1 };
  if (t >= 17) return { [t]: 1 };
  for (const [v, p] of P) { const n = dealerFrom(...add(t, s, v)); for (const k in n) o[k] = (o[k] || 0) + p * n[k]; }
  return o;
});
// Upcard as 1 to 10. The dealer has already checked for blackjack.
export const dealer = (up) => once(`u${up}`, () => {
  const o = {}, no = up === 1 ? 10 : up === 10 ? 1 : 0, start = add(0, false, up);
  const q = 1 - (P.find(([v]) => v === no)?.[1] || 0);
  for (const [v, p] of P) if (v !== no) { const n = dealerFrom(...add(...start, v)); for (const k in n) o[k] = (o[k] || 0) + (p / q) * n[k]; }
  return o;
});
const stand = (t, up) => {
  if (t > 21) return -1;
  let e = 0; const d = dealer(up);
  for (const k in d) e += d[k] * (k === 'bust' || +k < t ? 1 : +k > t ? -1 : 0);
  return e;
};
const hit = (t, s, up) => once(`h${t}${s}${up}`, () => P.reduce((e, [v, p]) => {
  const [n, m] = add(t, s, v); return e + p * (n > 21 ? -1 : n === 21 ? stand(21, up) : Math.max(stand(n, up), hit(n, m, up)));
}, 0));
const dbl = (t, s, up) => 2 * P.reduce((e, [v, p]) => e + p * stand(add(t, s, v)[0], up), 0);
const split = (v, up) => 2 * P.reduce((e, [w, p]) => {
  const [t, s] = add(...add(0, false, v), w);
  return e + p * (v === 1 || t === 21 ? stand(t, up) : Math.max(stand(t, up), hit(t, s, up), dbl(t, s, up)));
}, 0);
// The value of every move open to this hand, per 1 bet.
export const odds = (cards, up, canSplit) => {
  const [t, s] = total(cards), u = val(up), o = { s: stand(t, u), h: hit(t, s, u) };
  if (cards.length === 2) o.d = dbl(t, s, u);
  if (canSplit) o.p = split(val(cards[0][0]), u);
  const best = Object.keys(o).reduce((a, b) => (o[b] > o[a] + 1e-9 ? b : a));
  return { ...o, best };
};

// ── Seeded shoe: the same date gives the same cards on every device ──
const hash = (str) => { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rng = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const shuffled = (seed) => {
  const r = rng(seed), s = [];
  for (let d = 0; d < DECKS; d++) for (const a of RANKS) for (const b of SUITS) s.push([a, b]);
  for (let i = s.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [s[i], s[j]] = [s[j], s[i]]; }
  return s;
};
export const start = (shoe, i) => { const g = shoe.slice(i * SEG, i * SEG + 4); return { me: [g[0], g[2]], up: g[1], hole: g[3] }; };
const is21 = (c) => c.length === 2 && total(c)[0] === 21;
// A good daily shoe: no hand is over before it starts, most make you think.
export const worth = (shoe) => {
  let think = 0, big = 0; const kinds = new Set();
  for (let i = 0; i < DAILY_HANDS; i++) {
    const { me, up, hole } = start(shoe, i);
    if (is21(me) || is21([up, hole])) return false;
    const [t, s] = total(me), b = odds(me, up[0], val(me[0][0]) === val(me[1][0])).best;
    if (s || (t >= 9 && t <= 16)) think++;
    if (b === 'd' || b === 'p') big++;
    kinds.add(b);
  }
  return think >= 6 && big >= 2 && kinds.size >= 3;
};
export const daily = (key) => { for (let k = 0; ; k++) { const s = shuffled(hash(`breakeven ${key} ${k}`)); if (worth(s)) return s; } };

// ── One session at the table. Every change goes through play(move). ──
// Moves: n next, h hit, s stand, d double, p split, c<number> count, cx skip.
// quiz: stop for a count check after hands 4 and 8.
export function table(mode, shoeFor, quiz = true) {
  const g = { mode, phase: 'intro', shoeNo: 0, i: -1, hand: null, results: [], counts: [], running: 0, seen: 0, right: 0, calls: 0 };
  let shoe = shoeFor(0), front, back, extra;
  const see = (c) => { g.running += tag(c[0]); g.seen++; return c; };
  const draw = (forDealer) => {
    const base = g.i * SEG;
    const at = front > back ? extra-- : forDealer ? back-- : front++;
    return see(shoe[at < SEG ? base + at : at]);
  };
  const cur = () => g.hand.hands[g.hand.active];
  const deal = () => {
    g.i++;
    if (mode === 'free' && g.i === SHOE_HANDS) { g.i = 0; shoe = shoeFor(++g.shoeNo); g.running = 0; g.seen = 0; }
    front = 4; back = SEG - 1; extra = shoe.length - 1;
    const { me, up, hole } = start(shoe, g.i);
    [me[0], up, me[1]].forEach(see);
    g.hand = { hands: [{ cards: me, bet: 1, done: false }], active: 0, dealer: [up, hole], shown: false, calls: [], split: false };
    g.phase = 'play';
    if (is21(me) || is21([up, hole])) finish();
  };
  const finish = () => {
    const h = g.hand; h.shown = true; see(h.dealer[1]);
    const nat = !h.split && is21(h.hands[0].cards), dnat = is21(h.dealer);
    if (!nat && !dnat && h.hands.some((x) => total(x.cards)[0] <= 21)) while (total(h.dealer)[0] < 17) h.dealer.push(draw(true));
    const d = total(h.dealer)[0];
    h.net = 0;
    for (const x of h.hands) {
      const t = total(x.cards)[0];
      x.out = t > 21 ? 'bust' : nat && dnat ? 'push' : nat ? 'blackjack' : dnat ? 'lose' : d > 21 || t > d ? 'win' : t < d ? 'lose' : 'push';
      h.net += { bust: -1, lose: -1, push: 0, win: 1, blackjack: 1.5 }[x.out] * x.bet;
    }
    g.results.push({ calls: h.calls, net: h.net });
    g.phase = 'over';
  };
  const advance = () => {
    const h = g.hand;
    while (h.active < h.hands.length && (cur().done || total(cur().cards)[0] >= 21)) { cur().done = true; h.active++; }
    if (h.active === h.hands.length) finish();
  };
  const moves = () => {
    if (g.phase !== 'play') return [];
    const c = cur().cards, m = ['h', 's'];
    if (c.length === 2) m.push('d');
    if (c.length === 2 && !g.hand.split && val(c[0][0]) === val(c[1][0])) m.push('p');
    return m;
  };
  const play = (m) => {
    if (m === 'n') {
      if (g.phase === 'over' && mode === 'daily' && quiz && (g.i + 1) % 4 === 0) g.phase = 'count';
      else if (mode === 'daily' && ['over', 'counted'].includes(g.phase) && g.i + 1 === DAILY_HANDS) g.phase = 'done';
      else if (['intro', 'over', 'counted'].includes(g.phase)) deal();
      return true;
    }
    if (m[0] === 'c') {
      if (g.phase !== 'count') return false;
      const said = m === 'cx' ? null : +m.slice(1);
      g.counts.push({ said, was: g.running, ok: said === g.running }); g.phase = 'counted';
      return true;
    }
    if (!moves().includes(m)) return false;
    const h = g.hand, x = cur(), up = h.dealer[0][0], o = odds(x.cards, up, moves().includes('p'));
    const call = { did: m, best: o.best, ok: o[o.best] - o[m] < CLOSE, cost: o[o.best] - o[m] < CLOSE ? 0 : o[o.best] - o[m], cards: x.cards.slice(), up };
    h.calls.push(call); g.calls++; if (call.ok) g.right++;
    if (m === 's') x.done = true;
    if (m === 'h') x.cards.push(draw());
    if (m === 'd') { x.bet = 2; x.cards.push(draw()); x.done = true; }
    if (m === 'p') {
      const [a, b] = x.cards, aces = a[0] === 'A';
      h.split = true;
      h.hands = [{ cards: [a, draw()], bet: 1, done: aces }, { cards: [b, draw()], bet: 1, done: aces }];
    }
    advance();
    return true;
  };
  return { g, play, moves };
}

// ── How often a move wins the hand outright, playing on well after it. ──
// Ties aren't wins. Hit, stand and double only.
const standWins = (t, up) => { const d = dealer(up); return t > 21 ? 0 : Object.keys(d).reduce((a, k) => a + (k === 'bust' || +k < t ? d[k] : 0), 0); };
const hitWins = (t, s, up) => once(`w${t}${s}${up}`, () => P.reduce((a, [v, p]) => {
  const [n, m] = add(t, s, v);
  return a + p * (n >= 21 || stand(n, up) >= hit(n, m, up) ? standWins(n, up) : hitWins(n, m, up));
}, 0));
export const wins = (cards, up, move) => {
  const [t, s] = total(cards), u = val(up);
  if (move === 's') return standWins(t, u);
  return move === 'h' ? hitWins(t, s, u) : P.reduce((a, [v, p]) => a + p * standWins(add(t, s, v)[0], u), 0);
};
// How often it loses: whatever is left after wins and ties. Winning, losing and
// tying are worth 1, -1 and 0, so losses are the wins less what the move is worth.
export const losses = (cards, up, move) => wins(cards, up, move) - odds(cards, up, false)[move] / (move === 'd' ? 2 : 1);
// How often the next card takes this hand over 21.
export const busts = (cards) => { const [t, s] = total(cards); return P.reduce((a, [v, p]) => a + (add(t, s, v)[0] > 21 ? p : 0), 0); };
