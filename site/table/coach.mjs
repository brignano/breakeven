// What the coach says about a move. Pure functions, tested in
// tests/coach.test.mjs: every number here comes from the odds.
import { dealer, total, val } from './blackjack.mjs';

export const cardName = (r) => (r === 'A' ? 'an ace' : r === '8' ? 'an 8' : /[JQK]/.test(r) ? 'a 10' : `a ${r}`);
export const handName = (c) => {
  const [n, soft] = total(c);
  if (c.length === 2 && val(c[0][0]) === val(c[1][0])) return c[0][0] === 'A' ? 'a pair of aces' : `a pair of ${val(c[0][0])}s`;
  return `${soft ? 'soft ' : ''}${n}`;
};
const pct = (x) => `${Math.round(x * 100)}%`;
// How often standing on n beats the dealer outright.
export const wins = (n, up) => Object.entries(dealer(up)).reduce((a, [k, p]) => a + (k === 'bust' || +k < n ? p : 0), 0);

// Why the best move is best, or why yours was fine if it was close enough.
export function why({ best, did, ok, cards: c, up }) {
  const b = ok ? did : best, [n, soft] = total(c), u = val(up), bust = pct(dealer(u).bust), r = c[0][0], weak = u >= 2 && u <= 6;
  if (b === 'p') {
    if (r === 'A') return 'Two hands that each start with 11 beat one soft 12.';
    if (r === '8') return '16 is the worst hand in the game. Two 8s are two better starts.';
    return `Two hands starting from ${val(r)} do better against ${cardName(up)} than one hand of ${n}.`;
  }
  if (b === 'd') return soft ? `You can't bust with one more card, and the dealer's ${u} busts ${bust} of the time.` : `${n} is a strong start against ${cardName(up)}. One more card, twice the bet.`;
  if (b === 's') {
    if (soft && n === 18) return `18 holds up fine against ${cardName(up)}.`;
    if (soft || n >= 19) return `${n} is strong enough to leave alone.`;
    if (n >= 17) return `${n} isn't great, but most cards would bust you.`;
    return `The dealer's ${u} busts ${bust} of the time. Don't bust first.`;
  }
  if (soft) return `One more card can't bust you, and standing on ${n} wins only ${pct(wins(n, u))} of the time against ${cardName(up)}.`;
  if (n <= 11) return `No card can bust you.${n >= 9 && c.length === 2 ? ` Doubling ${n} against ${cardName(up)} doesn't pay.` : ''}`;
  if (n === 12 && weak) return `Only a 10 busts you, and the dealer's ${u} isn't weak enough to wait on.`;
  return `The dealer's ${up === 'A' ? 'ace' : u} makes 17 or better ${pct(1 - dealer(u).bust)} of the time. ${n} won't hold up.`;
}
