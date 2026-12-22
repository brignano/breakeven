// Tests for site/table/blackjack.mjs. Run: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOSE, DAILY_HANDS, daily, odds, shuffled, table, total } from '../site/table/blackjack.mjs';

const cards = (...ranks) => ranks.map((r) => [r, 's']);
const UPS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
// Published basic strategy for 4 to 8 decks, dealer stands on soft 17, double
// after split. One letter per dealer card, 2 to ace: h hit, s stand, d double, p split.
const CHART = {
  '3 5': 'hhhhhhhhhh', '4 5': 'hddddhhhhh', '4 6': 'ddddddddhh', '5 6': 'dddddddddh', '10 2': 'hhssshhhhh', '10 3': 'ssssshhhhh', '10 4': 'ssssshhhhh', '10 5': 'ssssshhhhh', '10 6': 'ssssshhhhh', '10 7': 'ssssssssss',
  'A 2': 'hhhddhhhhh', 'A 3': 'hhhddhhhhh', 'A 4': 'hhdddhhhhh', 'A 5': 'hhdddhhhhh', 'A 6': 'hddddhhhhh', 'A 7': 'sddddsshhh', 'A 8': 'ssssssssss', 'A 9': 'ssssssssss',
  '2 2': 'pppppphhhh', '3 3': 'pppppphhhh', '4 4': 'hhhpphhhhh', '5 5': 'ddddddddhh', '6 6': 'ppppphhhhh', '7 7': 'pppppphhhh', '8 8': 'pppppppppp', '9 9': 'pppppsppss', '10 10': 'ssssssssss', 'A A': 'pppppppppp',
};

test('every move the chart calls right is graded right', () => {
  const differ = [];
  for (const [hand, row] of Object.entries(CHART)) {
    const [a, b] = hand.split(' ');
    UPS.forEach((up, i) => {
      const o = odds(cards(a, b), up, a === b);
      assert.ok(o[o.best] - o[row[i]] < CLOSE, `${hand} against ${up}: chart ${row[i]}, odds say ${o.best}`);
      if (o.best !== row[i]) differ.push(`${hand} v ${up}`);
    });
  }
  assert.deepEqual(differ, ['A 2 v 5', 'A 4 v 4']); // near ties: both moves count as right
});

test('hand totals handle aces', () => {
  assert.deepEqual(total(cards('A', '6')), [17, true]);
  assert.deepEqual(total(cards('A', 'A')), [12, true]);
  assert.deepEqual(total(cards('A', '6', '10')), [17, false]);
  assert.deepEqual(total(cards('A', 'A', 'K', '9')), [21, false]);
});

test('the same date always gives the same full shoe', () => {
  const a = daily('2027-1-1');
  assert.deepEqual(a, daily('2027-1-1'));
  assert.notDeepEqual(a, daily('2027-1-2'));
  assert.equal(a.length, 312);
  assert.equal(new Set(a.map(String)).size, 52);
});

// Plays a whole day. pick chooses a move from the open ones.
function playDay(key, pick) {
  const shoe = daily(key), t = table('daily', () => shoe), log = [];
  const go = (m) => { assert.ok(t.play(m)); log.push(m); };
  go('n');
  while (t.g.phase !== 'done') {
    assert.ok(log.length < 300, 'the table never ends');
    const ms = t.moves();
    go(ms.length ? pick(ms, t.g) : t.g.phase === 'count' ? `c${t.g.running}` : 'n');
    if (t.g.phase === 'over') assert.ok([...t.g.hand.dealer, ...t.g.hand.hands.flatMap((h) => h.cards)].every(Boolean));
  }
  return { g: t.g, log, shoe };
}

test('any way you play it, a day is eight graded hands and two counts', () => {
  let n = 0;
  for (let d = 1; d <= 120; d++) {
    const { g, log, shoe } = playDay(`2027-2-${d}`, (ms) => ms[n++ % ms.length]);
    assert.equal(g.results.length, DAILY_HANDS);
    assert.ok(g.results.every((r) => r.calls.length));
    assert.deepEqual(g.counts.map((c) => c.ok), [true, true]);
    // A saved log plays back to the same table after a refresh.
    const again = table('daily', () => shoe);
    log.forEach((m) => again.play(m));
    assert.deepEqual([again.g.right, again.g.calls, again.g.running], [g.right, g.calls, g.running]);
  }
});

test('how you play a hand never changes the cards the next one starts with', () => {
  const starts = (move) => {
    const seen = [];
    playDay('2027-3-1', (ms, g) => { if (!g.hand.calls.length) seen.push(String([g.hand.hands[0].cards, g.hand.dealer])); return move; });
    return seen;
  };
  assert.deepEqual(starts('h'), starts('s'));
});

test('playing the best move scores every call right', () => {
  const { g } = playDay('2027-4-1', (ms, s) => odds(s.hand.hands[s.hand.active].cards, s.hand.dealer[0][0], ms.includes('p')).best);
  assert.equal(g.right, g.calls);
});

test('skipping a count is a miss, and moves are refused out of turn', () => {
  const shoe = daily('2027-5-1'), t = table('daily', () => shoe);
  assert.equal(t.play('h'), false);
  t.play('n');
  assert.equal(t.play('c0'), false);
  while (t.g.phase !== 'count') t.play(t.moves().length ? 's' : 'n');
  t.play('cx');
  assert.deepEqual([t.g.counts[0].said, t.g.counts[0].ok], [null, false]);
});

test('practice goes on past one shoe and restarts the count', () => {
  const t = table('free', (n) => shuffled(n + 1));
  t.play('n');
  while (t.g.shoeNo === 0) t.play(t.moves().length ? 's' : 'n');
  assert.ok(t.g.seen <= 4);
});

test('without the count quiz a day is eight hands and nothing else', () => {
  const shoe = daily('2027-6-1'), t = table('daily', () => shoe, false);
  t.play('n');
  while (t.g.phase !== 'done') { assert.ok(!t.g.phase.startsWith('count')); t.play(t.moves().length ? 's' : 'n'); }
  assert.deepEqual([t.g.results.length, t.g.counts.length], [DAILY_HANDS, 0]);
});
