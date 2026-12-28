// The hands the home page opens with: each has a clear answer, and the shoe
// behind it is a full, fair one that can't end the hand before the first move.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { CLOSE, DECKS, odds, table, total, val } from '../site/table/blackjack.mjs';
import { cardName, handName } from '../site/table/coach.mjs';
import { HANDS, shoeFor } from '../site/home/hands.mjs';

test('every hand has one right answer', () => {
  for (const { me, up } of HANDS) {
    const { best, ...moves } = odds(me, up[0], val(me[0][0]) === val(me[1][0]));
    const [first, second] = Object.values(moves).sort((a, b) => b - a);
    assert.ok(first - second > CLOSE, `${handName(me)} against ${up[0]}`);
  }
});

test('the hand always starts with a move to make, and the dealer never has blackjack', () => {
  for (const h of HANDS) for (let seed = 0; seed < 500; seed++) {
    const shoe = shoeFor(h, seed), t = table('free', () => shoe);
    t.play('n');
    assert.equal(t.g.phase, 'play');
    assert.deepEqual(t.g.hand.hands[0].cards, h.me);
    assert.deepEqual(t.g.hand.dealer[0], h.up);
    assert.notEqual(total(t.g.hand.dealer)[0], 21);
    assert.equal(shoe.length, DECKS * 52 + 3);
  }
});

test('the next card is an ace one time in 13, as in a fair shoe', () => {
  for (const h of HANDS) {
    let aces = 0;
    for (let seed = 0; seed < 5000; seed++) aces += shoeFor(h, seed)[4][0] === 'A';
    assert.ok(Math.abs(aces / 5000 - 1 / 13) < 0.02, `${handName(h.me)}: ${aces} aces in 5000`);
  }
});

test('every way of playing a hand ends it', () => {
  for (const h of HANDS) for (const first of ['h', 's', 'd', 'p']) for (let seed = 0; seed < 50; seed++) {
    const t = table('free', () => shoeFor(h, seed));
    t.play('n');
    if (!t.moves().includes(first)) continue;
    t.play(first);
    for (let i = 0; i < 20 && t.g.phase === 'play'; i++) t.play('s');
    assert.equal(t.g.phase, 'over');
  }
});

test('the page is written with the first hand, so nothing moves when the script arrives', () => {
  const html = readFileSync(new URL('../site/index.html', import.meta.url), 'utf8'), { me, up } = HANDS[0];
  assert.ok(html.includes(`<p>You have ${handName(me)}. The dealer shows ${cardName(up[0])}.</p>`));
});
