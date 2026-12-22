// Tests for site/count/lessons.mjs. Run: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { RANKS, tag, trueCount } from '../site/count/hilo.mjs';
import { FIRST, ROUNDS, SPOTS, betMore, cardSays, choices, countOf, edge, edgeSays, spotSays, why } from '../site/count/lessons.mjs';

test('every card has a name and a reason that fits its value', () => {
  for (const r of RANKS) assert.match(why(r), { 1: /low/, 0: /middle/, '-1': /high/ }[tag(r)], r);
  assert.deepEqual(['A', '8', 'K', '5', '10'].map(cardSays), ['An ace', 'An 8', 'A king', 'A 5', 'A 10']);
});

test('the first lesson opens with one card of each kind', () => assert.deepEqual([...FIRST].sort(), [-1, 0, 1].sort()));

test('rounds are whole pairs and never get shorter', () => {
  ROUNDS.forEach((n, i) => { assert.equal(n % 2, 0); assert.ok(!i || n >= ROUNDS[i - 1]); });
});

test('the four answers always include the count, in any place', () => {
  const places = new Set();
  for (const count of [-5, 0, 3]) for (const r of [0, 0.3, 0.6, 0.99]) { const c = choices(count, () => r); assert.equal(new Set(c).size, 4); places.add(c.indexOf(count)); }
  assert.deepEqual([...places].sort(), [0, 1, 2, 3]);
});

test('a hand of cards adds up', () => assert.equal(countOf([['5', '♣'], ['K', '♥'], ['8', '♦'], ['2', '♠']]), 1));

test('you are told to bet more only when the odds are yours', () => {
  for (let tc = -10; tc <= 10; tc++) if (betMore(tc)) assert.ok(edge(tc) > 0);
  assert.equal(edgeSays(1), 'About even.');
  assert.equal(edgeSays(3), 'About $1.00 per $100 bet in your favor.');
  assert.equal(edgeSays(0), "About $0.50 per $100 bet in the house's favor.");
});

test('the betting lesson mixes both answers and explains the repeat', () => {
  const best = SPOTS.map((s, i) => spotSays(i, true).best);
  assert.ok(best.includes(true) && best.includes(false));
  SPOTS.forEach(([c, d], i) => { assert.equal(spotSays(i, betMore(trueCount(c, d))).ok, true); assert.equal(spotSays(i, !betMore(trueCount(c, d))).ok, false); });
  assert.equal(spotSays(1, true).sum, '+6 ÷ 2 is +3. Same count as before, but fewer cards are left.');
});
