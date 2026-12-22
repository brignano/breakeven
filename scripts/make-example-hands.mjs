// Writes site/review/example.txt: made-up hands between made-up players, in
// PokerStars' format, for "Show me an example" and the parser tests. Run
// `node scripts/make-example-hands.mjs`, then `python3 tests/hands/expected.py`.
import { writeFileSync } from 'node:fs';
import { RANKS, SUITS, equity, handRank } from '../site/pot-odds/poker.mjs';

let seed = 61;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
// How often each plays a hand, how often that's a raise, and how often they bet when they could.
const PEOPLE = { riverrat88: [0.46, 0.65, 0.6], Hero: [0.4, 0.4, 0.35], Anchor_Bay: [0.52, 0.12, 0.1], foldmaster: [0.18, 0.8, 0.65], quietkid: [0.2, 0.15, 0.08], 'late guest': [0.4, 0.3, 0.3] };
const usd = (c) => `$${(c / 100).toFixed(2)}`, card = (c) => RANKS[c >> 2] + SUITS[c & 3], cards = (a) => a.map(card).join(' ');
const out = [];

for (let n = 0; n < 60; n++) {
  const seats = Object.keys(PEOPLE).filter((p) => p !== 'late guest' || n >= 48), button = n % seats.length;
  const order = seats.map((_, i) => seats[(button + 1 + i) % seats.length]); // small blind first
  const deck = Array.from({ length: 52 }, (_, i) => i);
  for (let i = 51; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  const hole = Object.fromEntries(seats.map((p) => [p, [deck.pop(), deck.pop()]])), full = deck.splice(0, 5);
  const alive = new Set(seats), at = new Date(Date.UTC(2026, 11, 20, 20, 2 + n * 2, 17)).toISOString();
  const say = [`PokerStars Hand #2590000${1000 + n}:  Hold'em No Limit ($0.25/$0.50 USD) - ${at.slice(0, 10).replaceAll('-', '/')} ${at.slice(11, 19)} ET`,
    `Table 'Example' 6-max Seat #${button + 1} is the button`, ...seats.map((p, i) => `Seat ${i + 1}: ${p} ($200.00 in chips)`),
    `${order[0]}: posts small blind $0.25`, `${order[1]}: posts big blind $0.50`, '*** HOLE CARDS ***', `Dealt to Hero [${cards(hole.Hero)}]`];
  let pot = 0, bets = { [order[0]]: 25, [order[1]]: 50 }, winner = null;

  for (const [street, shown] of [['', 0], ['FLOP', 3], ['TURN', 4], ['RIVER', 5]]) {
    const board = full.slice(0, shown);
    if (street) { say.push(`*** ${street} *** [${cards(board.slice(0, street === 'FLOP' ? 3 : -1))}]${street === 'FLOP' ? '' : ` [${card(board.at(-1))}]`}`); bets = {}; }
    let high = street ? 0 : 50, raises = 0, last = null;
    const turns = street ? [...order] : [...order.slice(2), order[0], order[1]], left = [...turns];
    while (left.length && alive.size > 1) {
      const p = left.shift();
      if (!alive.has(p)) continue;
      const [plays, raise, bet] = PEOPLE[p], owe = high - (bets[p] ?? 0), now = pot + Object.values(bets).reduce((a, b) => a + b, 0);
      const eq = equity(hole[p], board, Math.max(1, alive.size - 1), 300, rnd), roll = rnd();
      const strong = street ? eq * alive.size / 2 > 0.62 : eq * alive.size > 1.42 - plays * 0.85 + (rnd() - 0.5) * 0.15;
      const up = raises < 2 && (street ? (strong ? roll < bet + 0.25 : roll < bet * 0.35) : strong && roll < raise);
      if (up) {
        const to = high ? high * 3 : Math.max(50, Math.round(now * (0.5 + rnd() * 0.3) / 5) * 5);
        say.push(high ? `${p}: raises ${usd(to - high)} to ${usd(to)}` : `${p}: bets ${usd(to)}`);
        bets[p] = to; high = to; raises++; last = p;
        left.splice(0, left.length, ...turns.slice(turns.indexOf(p) + 1), ...turns.slice(0, turns.indexOf(p)));
      } else if (!owe) say.push(`${p}: checks`);
      else if (street ? eq + (rnd() - 0.5) * (p === 'Hero' ? 0.24 : 0.1) + plays * 0.12 > owe / (now + owe) + 0.08 : strong) { say.push(`${p}: calls ${usd(owe)}`); bets[p] = high; }
      else { say.push(`${p}: folds`); alive.delete(p); }
    }
    const top = Math.max(0, ...Object.values(bets)), over = top - Math.max(0, ...Object.entries(bets).filter(([p]) => p !== last).map(([, b]) => b));
    if (alive.size === 1) {
      [winner] = alive;
      const back = last === winner ? over : Math.max(0, (bets[winner] ?? 0) - Math.max(0, ...Object.entries(bets).filter(([p]) => p !== winner).map(([, b]) => b)));
      if (back) { say.push(`Uncalled bet (${usd(back)}) returned to ${winner}`); bets[winner] -= back; }
    }
    pot += Object.values(bets).reduce((a, b) => a + b, 0);
    if (winner) break;
  }
  if (!winner) {
    say.push('*** SHOW DOWN ***');
    const rank = (p) => handRank([...hole[p], ...full]);
    winner = [...alive].sort((a, b) => rank(b) - rank(a))[0];
    for (const p of alive) say.push(p === winner ? `${p}: shows [${cards(hole[p])}]` : `${p}: mucks hand`);
  }
  say.push(`${winner} collected ${usd(pot)} from pot`, '*** SUMMARY ***', `Total pot ${usd(pot)} | Rake $0.00`);
  out.push(say.join('\n'));
}
writeFileSync(new URL('../site/review/example.txt', import.meta.url), `${out.join('\n\n\n')}\n`);
