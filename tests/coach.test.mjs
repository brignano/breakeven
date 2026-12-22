// Tests for site/table/coach.mjs and days.mjs. Run: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE, busts, dealer, losses, odds, total, val, wins } from '../site/table/blackjack.mjs';
import { explain, handName, phrase, rule } from '../site/table/coach.mjs';
import { back, keyOf, noon, record, stats, streak } from '../site/table/days.mjs';

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
const hand = (h) => h.split(' ').map((r) => [r, 's']);

// How often one more card leaves a hand worse off (lower, or over 21), less how often it improves it.
const harm = (cards) => RANKS.reduce((a, r) => {
  const was = total(cards)[0], [n] = total([...cards, [r, 's']]);
  return a + (n > 21 || n < was ? 1 : n > was ? -1 : 0) * (r === '10' ? 4 : 1) / 13;
}, 0);

// Every hand of two or three cards against every dealer card, with every move.
function* spots() {
  for (const up of RANKS) for (const a of RANKS) for (const b of RANKS) for (const c of [null, ...RANKS]) {
    const cards = hand([a, b, c].filter(Boolean).join(' '));
    if (total(cards)[0] >= 21) continue;
    const o = odds(cards, up, !c && a === b);
    for (const did of ['h', 's', 'd', 'p']) if (did in o) {
      const cost = o[o.best] - o[did];
      yield { did, best: o.best, ok: cost < CLOSE, cards, up, o, at: `${cards.map((x) => x[0]).join(' ')} against ${up}, ${did}` };
    }
  }
}

test('every rule to remember agrees with the odds', () => {
  for (const s of spots()) {
    const { text, move } = rule(s);
    assert.ok(text && move in s.o, s.at);
    assert.ok(s.o[s.o.best] - s.o[move] < CLOSE, `${s.at}: "${text}" says ${move}, the odds say ${s.o.best}`);
    // After a mistake the rule sits under "Better to ...", so it has to say the same thing.
    if (!s.ok) assert.equal(move, s.best, `${s.at}: "${text}"`);
  }
});

test('every explanation is whole, and what it says is true of that hand', () => {
  for (const s of spots()) {
    const x = explain(s), all = Object.values(x).filter((v) => typeof v === 'string').join(' '), [n, soft] = total(s.cards), at = `${s.at}: ${all}`;
    assert.ok(!/undefined|NaN|null/.test(all), at);
    assert.equal(!!x.trouble, !s.ok, at);
    if (/no risk in taking one|No card can take you/.test(all)) assert.ok(n <= 11, at);
    if (/ace can count as 1/.test(all)) assert.ok(soft, at);
    if (/weak card\. The dealer has/.test(all)) assert.ok(val(s.up) >= 2 && val(s.up) <= 6, at);
    if (/You win more than you lose/.test(all)) assert.ok(s.o.d > 0, at);
    if (/more than half the time as it is/.test(all)) assert.ok(wins(s.cards, s.up, 's') > 0.5, at);
    if (/free try/.test(all)) assert.ok(soft && harm(s.cards) <= 0, at);
    if (/settle for/.test(all)) assert.ok(soft && s.o.h > s.o.s, at);
    if (s.did === 'h' && !s.ok && busts(s.cards) > 0 && s.best !== 'd') assert.match(x.trouble, /lose on the spot/, at);
    if (/isn't a sure winner/.test(all)) assert.ok(wins(s.cards, s.up, 's') <= 0.5 && harm(s.cards) > 0, at);
    if (/Two hands|Two hands starting/.test(all)) assert.equal(s.best, 'p', at);
    if (/most cards would take you over/.test(all)) assert.ok(busts(s.cards) > 0.5, at);
  }
});

test('hit and stand are always compared, and the better move always looks better', () => {
  for (const s of spots()) {
    if (s.ok || !'hs'.includes(s.did) || !'hs'.includes(s.best)) continue;
    const [a, b] = explain(s).bars, at = `${s.at}: ${JSON.stringify([a, b])}`;
    assert.ok(a.verb === 'wins' ? a.n > b.n : a.n < b.n, at);
  }
});

test('win rates match a known case: 16 against a 10', () => {
  assert.ok(Math.abs(wins(hand('10 6'), '10', 's') - dealer(10).bust) < 1e-9);
  assert.ok(Math.abs(losses(hand('10 6'), '10', 's') - (1 - dealer(10).bust)) < 1e-9); // 16 can't tie
  assert.ok(wins(hand('10 6'), '10', 'h') < 0.3);
  assert.ok(Math.abs(busts(hand('10 6')) - 8 / 13) < 1e-9);
  assert.equal(busts(hand('A 5')), 0);
});

test('moves read the way people say them', () => {
  assert.equal(phrase('s', hand('10 10')), 'stand on 20');
  assert.equal(phrase('s', hand('A 8')), 'stand on soft 19');
  assert.equal(phrase('h', hand('A 6')), 'hit soft 17');
  assert.equal(phrase('p', hand('8 8')), 'split a pair of 8s');
});

test('a near tie is called one', () => {
  assert.match(explain({ did: 'h', best: 's', ok: true, cards: hand('10 2'), up: '4' }).why, /too close to call/);
});

test('hands are named the way players say them', () => {
  const name = (h) => handName(h.split(' ').map((r) => [r, 's']));
  assert.deepEqual(['A A', '8 8', 'K 10', 'A 6', '10 6'].map(name), ['a pair of aces', 'a pair of 8s', 'a pair of 10s', 'soft 17', '16']);
});

const done = { done: { right: 9, calls: 10 } };
test('a streak counts back from the day dealt, across months and clock changes', () => {
  const mar15 = noon(new Date(2027, 2, 15)), days = {};
  for (let b = 0; b < 20; b++) days[keyOf(back(mar15, b))] = done;
  assert.equal(streak(days, mar15), 20);
  assert.equal(streak(days, back(mar15, -1)), 20); // tomorrow, before playing
  assert.equal(streak(days, back(mar15, -2)), 0); // missed a day
});

test('finishing after midnight belongs to the day the table was dealt', () => {
  const dealt = noon(new Date(2027, 0, 4, 23, 58)), after = new Date(2027, 0, 5, 0, 3);
  const days = { [keyOf(dealt)]: done };
  assert.equal(keyOf(dealt), '2027-1-4');
  assert.notEqual(keyOf(after), keyOf(dealt));
  assert.equal(streak(days, dealt), 1);
  assert.equal(streak(days, after), 1); // still alive the next day
});

test('totals: best streak, days played, share of right moves', () => {
  const days = { '2027-1-30': done, '2027-1-31': done, '2027-2-1': done, '2027-2-5': { done: { right: 3, calls: 10 } }, '2027-2-6': { log: ['n'] } };
  assert.deepEqual(stats(days), { days: 4, best: 3, pct: 75 });
  assert.deepEqual(stats({}), { days: 0, best: 0, pct: 0 });
});

test('saving a day keeps what another tab saved', () => {
  const now = { '2027-1-4': done, '2027-1-5': done }, playing = { log: ['n'] };
  assert.deepEqual(record(now, '2027-1-6', playing), { ...now, '2027-1-6': playing });
  assert.equal(record(now, '2027-1-5', playing), now); // finished in another tab: it stays finished
  assert.deepEqual(record({ '2027-1-5': playing }, '2027-1-5', done), { '2027-1-5': done });
});
