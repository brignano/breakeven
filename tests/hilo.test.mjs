// Tests for site/count/hilo.mjs. Run: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { tag, decksLeft, trueCount, signed, buildShoe, RANKS } from '../site/count/hilo.mjs';

test('Hi-Lo tags', () => {
  assert.deepEqual(RANKS.map(tag), [1, 1, 1, 1, 1, 0, 0, 0, -1, -1, -1, -1, -1]);
  assert.throws(() => tag('1'));
});

test('a full deck counts back to zero', () => {
  const sum = buildShoe(1).reduce((n, [r]) => n + tag(r), 0);
  assert.equal(sum, 0);
});

test('decks left rounds to the nearest half deck', () => {
  assert.equal(decksLeft(6, 0), 6);
  assert.equal(decksLeft(6, 120), 3.5); // 192 cards left
  assert.equal(decksLeft(2, 10), 2); // 94 cards left
  assert.equal(decksLeft(1, 52), 0.5); // never below half a deck
});

test('true count rounds toward zero', () => {
  assert.equal(trueCount(9, 3.5), 2);
  assert.equal(trueCount(3, 2), 1);
  assert.equal(trueCount(-3, 2), -1);
  assert.equal(trueCount(-1, 6), 0);
  assert.ok(Object.is(trueCount(-1, 6), 0)); // no negative zero on screen
});

test('the demo shoe from the issue', () => {
  const cards = ['K', '5', '3', 'Q', '6', '2', '9', '4', 'A', '5'];
  const running = cards.reduce((n, r) => n + tag(r), 0);
  assert.equal(running, 3);
  assert.equal(trueCount(running, decksLeft(2, cards.length)), 1);
});

test('signed numbers', () => {
  assert.equal(signed(3), '+3');
  assert.equal(signed(0), '0');
  assert.equal(signed(-2), '−2');
});

test('a shoe has every card once per deck', () => {
  const shoe = buildShoe(6, () => 0.5);
  assert.equal(shoe.length, 312);
  assert.equal(new Set(shoe.map(c => c.join(''))).size, 52);
});
