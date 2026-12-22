// Tests for site/table/coach.mjs and days.mjs. Run: node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { odds, total, val } from '../site/table/blackjack.mjs';
import { handName, why, wins } from '../site/table/coach.mjs';
import { back, keyOf, noon, record, stats, streak } from '../site/table/days.mjs';

const say = (hand, up) => {
  const cards = hand.split(' ').map((r) => [r, 's']);
  const { best } = odds(cards, up, cards.length === 2 && val(cards[0][0]) === val(cards[1][0]));
  return why({ best, did: best, ok: true, cards, up });
};
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

test('doubling is only mentioned when it was open', () => {
  assert.equal(say('3 4 2', '5'), 'No card can bust you.');
  assert.equal(say('6 5', 'A'), "No card can bust you. Doubling 11 against an ace doesn't pay.");
});

test('a soft hand is told how often standing really wins', () => {
  assert.equal(say('A 5', '3'), "One more card can't bust you, and standing on 16 wins only 37% of the time against a 3.");
  assert.ok(Math.abs(wins(16, 3) - 0.374) < 0.001);
});

test('every hand of two or three cards gets a reason that fits it', () => {
  for (const up of RANKS) for (const a of RANKS) for (const b of RANKS) for (const c of [null, ...RANKS]) {
    const hand = [a, b, c].filter(Boolean).join(' '), cards = hand.split(' ').map((r) => [r, 's']), [n, soft] = total(cards);
    if (n >= 21) continue;
    const s = say(hand, up), at = `${hand} v ${up}: ${s}`;
    assert.ok(!/undefined|NaN/.test(s), at);
    if (/No card can bust|can't bust you/.test(s)) assert.ok(soft || n <= 11, at);
    if (/Only a 10 busts/.test(s)) assert.equal(n, 12, at);
    if (/most cards would bust/.test(s)) assert.ok(!soft && n >= 17, at);
    const w = s.match(/wins only (\d+)%/);
    if (w) assert.ok(+w[1] < 50, at);
    if (/Doubl|twice the bet/.test(s)) assert.equal(cards.length, 2, at);
  }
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
