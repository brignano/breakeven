// What the coach says about a move, in words for someone learning the game.
// Pure functions, tested in tests/coach.test.mjs: every number here comes from
// the odds, and every rule is checked against them.
import { busts, dealer, losses, total, val, wins } from './blackjack.mjs';

export const cardName = (r) => (r === 'A' ? 'an ace' : r === '8' ? 'an 8' : /[JQK]/.test(r) ? 'a 10' : `a ${r}`);
const isPair = (c) => c.length === 2 && val(c[0][0]) === val(c[1][0]);
export const handName = (c) => {
  const [n, soft] = total(c);
  if (isPair(c)) return c[0][0] === 'A' ? 'a pair of aces' : `a pair of ${val(c[0][0])}s`;
  return `${soft ? 'soft ' : ''}${n}`;
};
// A move and its hand, as you'd say it: "stand on 16", "hit soft 17", "split a pair of 8s".
export const phrase = (move, c) => (move === 's' ? `stand on ${total(c)[1] ? 'soft ' : ''}${total(c)[0]}` : `${{ h: 'hit', d: 'double', p: 'split' }[move]} ${handName(c)}`);
const ing = { h: 'hitting', s: 'standing', d: 'doubling', p: 'splitting' };
const pct = (x) => `${Math.round(x * 100)}%`;
const the = (up) => (up === 'A' ? 'ace' : val(up));

// The rule of thumb for this spot, and the move it gives. If you split when you
// shouldn't have, or didn't when you should, it's the rule for that pair.
export function rule({ best, did, cards: c, up }) {
  const [n, soft] = total(c), u = val(up), two = c.length === 2;
  const between = (a, b) => u >= a && u <= b;
  if (isPair(c) && (best === 'p' || did === 'p')) {
    const v = val(c[0][0]), hard = rule({ best: '', did: '', cards: c, up }).move;
    if (v === 1 || v === 8) return { text: 'Always split aces and 8s.', move: 'p' };
    if (v === 10) return { text: 'Never split 10s. 20 is too good to break up.', move: 's' };
    if (v === 5) return { text: 'Never split 5s. Play them as a 10.', move: hard };
    if (v === 9) return { text: 'Split 9s against 2 to 9, except 7. Otherwise stand.', move: between(2, 9) && u !== 7 ? 'p' : 's' };
    if (v === 4) return { text: 'Split 4s only against 5 or 6. Otherwise hit.', move: between(5, 6) ? 'p' : 'h' };
    if (v === 6) return { text: 'Split 6s against 2 to 6. Otherwise hit.', move: between(2, 6) ? 'p' : 'h' };
    return { text: `Split ${v}s against 2 to 7. Otherwise hit.`, move: between(2, 7) ? 'p' : 'h' };
  }
  if (soft) {
    if (n >= 19) return { text: 'Stand on soft 19 or more.', move: 's' };
    if (n === 18) return two
      ? { text: 'Soft 18: double against 3 to 6, stand against 2, 7 or 8, and hit against 9, 10 or an ace.', move: between(3, 6) ? 'd' : between(2, 8) ? 's' : 'h' }
      : { text: 'Soft 18: stand against 2 to 8, and hit against 9, 10 or an ace.', move: between(2, 8) ? 's' : 'h' };
    if (!two || n === 12) return { text: 'Never stand on soft 17 or less. Hit.', move: 'h' };
    const from = n === 17 ? 3 : n >= 15 ? 4 : 5;
    // Hitting and doubling can come out almost level. When hitting is a hair better, don't tell them to double.
    if (best === 'h' && between(from, 6)) return { text: `Never stand on soft ${n}.`, move: 'h' };
    return { text: `Never stand on soft ${n}. Double against ${from === 5 ? '5 or 6' : `${from} to 6`}, otherwise hit.`, move: between(from, 6) ? 'd' : 'h' };
  }
  if (n >= 17) return { text: 'Always stand on 17 or more, unless an ace makes it soft.', move: 's' };
  if (n >= 13) return { text: 'With 13 to 16, stand against 2 to 6 and hit against anything higher.', move: between(2, 6) ? 's' : 'h' };
  if (n === 12) return { text: 'With 12, stand against 4 to 6. Otherwise hit.', move: between(4, 6) ? 's' : 'h' };
  if (!two || n <= 8) return { text: `Always hit ${two ? 8 : 11} or less. No card can take you over 21.`, move: 'h' };
  if (n === 11) return { text: 'With 11, double against everything except an ace.', move: u === 1 ? 'h' : 'd' };
  return { text: `With ${n}, double against ${n === 10 ? '2 to 9' : '3 to 6'}. Otherwise hit.`, move: (n === 10 ? between(2, 9) : between(3, 6)) ? 'd' : 'h' };
}

// Why the best move is best. One or two short sentences.
function reason(b, c, up) {
  const [n, soft] = total(c), u = val(up), over = pct(dealer(u).bust), r = c[0][0], weak = u >= 2 && u <= 6;
  if (b === 'p') {
    if (r === 'A') return 'Together your aces are a clumsy 12. Apart, each one starts a new hand at 11, the best card to start with.';
    if (r === '8') return '16 is the worst hand in the game: too low to win, too high to hit safely. Two hands starting from 8 are both better.';
    return `Two hands starting from ${val(r)} do better against ${cardName(up)} than one hand of ${n}.`;
  }
  if (b === 'd') return `You win more than you lose from here, so it's the time to have twice the bet out.${soft ? " One more card can't take you over 21, because the ace can count as 1." : ''}`;
  if (b === 's') {
    if (wins(c, up, 's') > 0.5) return `${n} wins more than half the time as it is, so there's no need to risk another card.`;
    if (soft || n >= 19) return `${n} isn't a sure winner against ${cardName(up)}, but taking a card makes it worse more often than better.`;
    if (n >= 17) return `${n} isn't a strong hand, but most cards would take you over 21, so keep what you have.`;
    return `The dealer's ${u} is a weak card. The dealer has to keep drawing to 17, and goes over 21 about ${over} of the time. Let that happen.`;
  }
  if (soft && n >= 17) return `${n} isn't enough to settle for against ${cardName(up)}. One more card can't take you over 21, because the ace can count as 1, so try to improve.`;
  if (soft) return `The ace can count as 1 or 11, so one more card can't take you over 21. It's a free try at a better hand.`;
  if (n <= 11) return `No card can take you over 21, so there's no risk in taking one.${n >= 9 && c.length === 2 ? ` Doubling isn't worth it against ${cardName(up)}.` : ''}`;
  if (n === 12 && weak) return `Only a 10, jack, queen or king takes you over 21, and the dealer's ${u} isn't quite weak enough to wait on.`;
  return `The dealer's ${the(up)} ends on 17 or better about ${pct(1 - dealer(u).bust)} of the time, and that beats ${n}. You have to try to improve.`;
}

// What was wrong with the move you made.
function trouble({ did, best, cards: c, up }) {
  const [n, soft] = total(c), u = val(up);
  if (did === 'h') {
    if (best === 'd') return "Hitting isn't a bad move, but it leaves money behind.";
    if (best === 'p' && (soft || n < 12)) return 'Hitting plays them as one hand, when two would do better.';
    return soft ? `Hitting gives up ${n}, and most cards don't make it better.` : `About ${pct(busts(c))} of cards take ${n} over 21, and then you lose on the spot.`;
  }
  if (did === 's') {
    if (n <= 16) return `The dealer keeps drawing until 17 or more, so standing on ${n} only wins if the dealer goes over 21. With ${cardName(up)} showing, that's about ${pct(dealer(u).bust)} of the time.`;
    return `Standing on ${n} wins only about ${pct(wins(c, up, 's'))} of the time against ${cardName(up)}.`;
  }
  if (did === 'd') return best === 's' ? 'Doubling makes you take a card you don\'t want, for twice the money.' : 'Doubling bets twice as much and gives you exactly one card, with no second try.';
  return n === 20 ? 'Splitting breaks up 20, one of the best hands there is.' : n === 10 ? 'Splitting breaks up 10, a great start, into two weak ones.' : `Splitting puts a second bet out, and ${val(c[0][0])}s aren't worth it against ${cardName(up)}.`;
}

// Everything the coach has to say about one move.
export function explain(call) {
  const { did, best, ok, cards: c, up } = call;
  if (ok) return { why: did === best ? reason(best, c, up) : `This one's too close to call: ${ing[did]} and ${ing[best]} come out almost the same.` };
  return { trouble: trouble(call), why: reason(best, c, up), bars: compare(call), rule: rule(call).text };
}

// Hit and stand side by side: how often each wins or, when they win about as
// often as each other, how often each loses. Doubling and splitting change the
// bet, so counting wins wouldn't be a fair comparison.
function compare({ did, best, cards: c, up }) {
  if (![best, did].every((m) => m === 'h' || m === 's')) return null;
  const by = (verb, f) => [best, did].map((move) => ({ move, verb, n: Math.round(100 * f(c, up, move)) }));
  const won = by('wins', wins);
  return won[0].n > won[1].n ? won : by('loses', losses);
}
