// Pot odds on the web: the same checks breakeven.py's maths has in
// tests/test_breakeven.py, plus the words the page shows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amount, answer, ask, callEv, cardId, classify, equity, handRank, omahaBoard, omahaLow, omahaRank, potOdds, spotRandom, step } from '../site/pot-odds/poker.mjs';

const p = (t) => t.split(' ').map(cardId);
const near = (a, b, within) => assert.ok(Math.abs(a - b) < within, `${a} is not within ${within} of ${b}`);
const after = (hole, board, opponents, runs) => {
  const random = spotRandom(hole, board, opponents), out = {};
  for (let c = 0; c < 52; c++) if (!hole.includes(c) && !board.includes(c)) out[c] = equity(hole, [...board, c], opponents, runs, random);
  return out;
};

test('hands rank in order, best to worst', () => {
  const order = ['Ah Kh Qh Jh Th 2d 3c', 'Ah 2h 3h 4h 5h Kd Kc', '7h 7d 7c 7s 2h 3d 9c', 'Kh Kd Kc 2s 2h 2d 9c', 'Ah Kh 2h 7h 9h Qh 3c',
    '6h 7d 8c 9s Th 2d 2c', 'Ah 2d 3c 4s 5h Kd Kc', '9h 9d 9c As 4h 2d 7c', '9h 9d 4c 4s 2h 2d Ac', '9h 9d Ac 7s 5h 3d 2c', 'Ah Jd 9c 7s 5h 3d 2c'].map((h) => handRank(p(h)));
  for (let i = 1; i < order.length; i++) assert.ok(order[i - 1] > order[i], `hand ${i - 1} should beat hand ${i}`);
});

test('kickers decide, and only the best five count', () => {
  assert.ok(handRank(p('9h 9d Ac 7s 5h 3d 2c')) > handRank(p('9s 9c Kc 7d 5s 3h 2d')));
  assert.equal(handRank(p('2h 3d Ac Kc Qs Jd Th')), handRank(p('4h 5d Ac Kc Qs Jd Th'))); // both play the board
  assert.equal(handRank(p('9h 9d 4c 4s 2h 2d Ac')), handRank(p('9h 9d 4c 4s Kh Qd As'))); // a third pair doesn't
  assert.ok(handRank(p('Kh Kd Kc 9s 9h 2d 2c')) > handRank(p('Kh Kd Kc 8s 8h Ad Qc')));
});

test('pot odds and EV', () => {
  near(potOdds(100, 50), 1 / 3, 1e-9);
  assert.equal(potOdds(100, 0), 0);
  near(callEv(100, 50, 0.5), 25, 1e-9);
});

test('equity matches known values', () => {
  near(equity(p('Ah Ad'), [], 1, 20000, spotRandom(p('Ah Ad'), [], 1)), 0.852, 0.01);
  near(equity(p('7h 2d'), [], 1, 20000, spotRandom(p('7h 2d'), [], 1)), 0.346, 0.01);
  near(equity(p('Ah Kh'), p('Qh 7h 2c'), 3, 20000, spotRandom([0], [], 3)), 0.529, 0.012);
  assert.equal(equity(p('Ah Kh'), p('Qh Jh Th 2c 3d'), 9, 200), 1);
  assert.equal(equity(p('2c 3d'), p('Ah Kh Qh Jh Th'), 1, 200), 0.5); // the board is the nuts: split
});

test('the same spot always gives the same answer, whatever order the cards went in', () => {
  const run = (h, b, n) => equity(h, b, 1, 500, spotRandom(h, b, n));
  assert.equal(spotRandom(p('Ah Kh'), p('Qh 7h 2c'), 1)(), spotRandom(p('Kh Ah'), p('2c 7h Qh'), 1)());
  assert.equal(run(p('Ah Kh'), p('Qh 7h 2c'), 1), run(p('Ah Kh'), p('Qh 7h 2c'), 1));
  assert.notEqual(spotRandom(p('Ah Kh'), [], 1)(), spotRandom(p('Ah Kh'), [], 2)());
});

test('outs: every flush card, and never a blank as a danger', () => {
  const eq = after(p('Ah Kh'), p('Qh Jh 2c'), 1, 600), { outs, dangers } = classify(eq, 1 / 3);
  assert.equal(Object.keys(eq).length, 47);
  assert.equal(eq[cardId('Th')], 1);
  for (const c of p('2h 3h 4h 5h 6h 7h 8h 9h Th')) assert.ok(outs.includes(c));
  assert.ok(!dangers.some((c) => outs.includes(c)));
  assert.deepEqual(classify(after(p('7s 6s'), p('Ah Kh Qh'), 1, 1500), 1 / 3).dangers, []);
});

test('danger cards: the ones that fill a flush or straight against a set', () => {
  const { dangers } = classify(after(p('Kd Kc'), p('Ks Qs Js 2h'), 1, 1500), 1 / 3);
  for (const c of p('As Ts 9s 8s 7s 6s 5s 4s 3s Th Td Tc')) assert.ok(dangers.includes(c));
  assert.deepEqual(classify({ 0: 0.48, 1: 0.44, 2: 0.38, 3: 0.50, 4: 0.50, 5: 0.52, 6: 0.55 }, 0.45).dangers, [1, 2]);
});

test('amounts read as people type them', () => {
  for (const [typed, value] of [['60', 60], ['$1,500', 1500], ['1,234,567.5', 1234567.5], [' 12.50 ', 12.5], ['.5', 0.5], ['5.', 5], ['', null], ['0', 0]]) assert.equal(amount(typed), value, typed);
  for (const bad of ['abc', '-5', '1.2.3', 'Infinity', '1e9', '12,50', '2,5', '1,50,000']) assert.ok(Number.isNaN(amount(bad)), bad);
  assert.deepEqual([step(100, 2), step(3, -2), step(1, -2), step(null, 2), step(NaN, 2), step(0.1, 0.2)], ['102', '1', '0', '2', '2', '0.3']);
});

test('the page asks for what is missing, and never calls a mistake "Check"', () => {
  const at = (o) => ask({ pot: 60, call: 20, hole: 2, board: 3, ...o });
  assert.equal(at({}), null);
  assert.equal(at({ pot: null, call: null }), null); // cards alone still show your chances
  assert.equal(at({ pot: NaN })[0], 'That isn’t an amount');
  assert.equal(at({ pot: 10 })[0], 'The pot looks too small');
  assert.equal(at({ hole: 0 })[0], 'Pick your two cards');
  assert.match(at({ hole: 0 })[1], /at least 25%/);
  assert.equal(at({ hole: 1 })[0], 'Pick your other card');
  assert.equal(at({ board: 2 })[1], '1 more card to go.');
});

test('the answer', () => {
  const say = (o) => answer({ pot: 60, call: 20, equity: 0.72, opponents: 1, ...o });
  assert.equal(say({}).word, 'Call');
  assert.equal(say({}).text, 'You beat a random hand 72% of the time. You only need 25%, so calling makes about $37.60 on average.');
  assert.equal(say({ equity: 0.1, opponents: 3 }).word, 'Fold');
  assert.equal(say({ equity: 0.1, opponents: 3 }).text, 'You beat 3 random hands 10% of the time, but you need 25%. Calling loses about $12 on average.');
  assert.match(say({ equity: 0.248 }).text, /24\.8% of the time, but you need 25\.0%/);
  assert.match(say({ equity: 0.2498 }).text, /25\.0% of the time, right at the 25\.0% you need/);
  assert.equal(say({ call: 0 }).word, 'Check');
  assert.equal(say({ call: null }).state, 'ask');
  assert.match(say({ call: null, pot: null }).text, /Type the pot and what it costs to call to see/);
  assert.match(say({ pot: null }).text, /Type the pot to see/);
});

// Omaha: exactly two of your four cards with exactly three from the table.
const omaha = (hole, board) => { omahaBoard(board); return omahaRank(hole); };
const slow = (h, b) => { // the best of all sixty hands, one at a time
  let best = 0;
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 4; j++) for (let x = 0; x < 3; x++) for (let y = x + 1; y < 4; y++) for (let z = y + 1; z < 5; z++)
    best = Math.max(best, handRank([h[i], h[j], b[x], b[y], b[z]]));
  return best;
};

test('Omaha ranks hands the same way as trying all sixty', () => {
  const random = spotRandom([1, 2, 3, 4], [], 1), deck = [...Array(52).keys()];
  for (let n = 0; n < 20000; n++) {
    for (let j = 0; j < 13; j++) { const k = j + Math.floor(random() * (52 - j)); [deck[j], deck[k]] = [deck[k], deck[j]]; }
    const board = deck.slice(0, 5), a = deck.slice(5, 9), b = deck.slice(9, 13);
    assert.equal(Math.sign(omaha(a, board) - omaha(b, board)), Math.sign(slow(a, board) - slow(b, board)), `${a} against ${b} on ${board}`);
  }
});

test('Omaha uses two of your cards, no more and no fewer', () => {
  // One heart isn't a flush, even with four on the table: a pair of kings beats it.
  assert.ok(omaha(p('Kc Kd 7s 6s'), p('Qh 9h 5h 2h Jc')) > omaha(p('Ah Tc 4s 3d'), p('Qh 9h 5h 2h Jc')));
  // Three kings in your hand are only ever two of them.
  assert.equal(omaha(p('Kc Kd Kh 4s'), p('Qh 9h 7d 2c Jc')), omaha(p('Kc Kd 3h 4s'), p('Qh 9h 7d 2c Jc')));
  // A full house on the table isn't yours: two aces with it are.
  assert.ok(omaha(p('Ac Ad 7s 6s'), p('Qh Qd Qs 2h 2c')) > omaha(p('Kc Jd 7s 6s'), p('Qh Qd Qs 2h 2c')));
});

test('Omaha equity', () => {
  const run = (hole, board, opponents) => equity(p(hole), board ? p(board) : [], opponents, 20000, spotRandom(p(hole), board ? p(board) : [], opponents));
  assert.equal(run('Ah Kh 2c 3d', 'Qh Jh Th 4s 5c', 3), 1); // a royal flush can't lose
  near(run('Ah Kh Td 9c', 'Qh 7h 2c Js 3d', 1), 0.0763, 0.01); // every opposing hand counted: 7.63%
  assert.ok(run('As Ah Ks Kh', '', 1) > run('As Ah Ks Kh', '', 5));
});

test('Omaha asks for four cards', () => {
  const said = (hole) => ask({ pot: null, call: null, hole, board: 0, size: 4 })?.[0];
  assert.deepEqual([0, 1, 2, 3, 4].map(said), ['Pick your four cards', 'Pick 3 more cards', 'Pick 2 more cards', 'Pick your last card', undefined]);
});

// Omaha hi-lo, eight or better. The low is written out the long way here.
const low = (hole, board) => { omahaBoard(board); return omahaLow(hole); };
const slowLow = (h, b) => { // the best low as its ranks, highest first (ace is 1), or null
  let best = null;
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 4; j++) for (let x = 0; x < 3; x++) for (let y = x + 1; y < 4; y++) for (let z = y + 1; z < 5; z++) {
    const r = [h[i], h[j], b[x], b[y], b[z]].map((c) => ((c >> 2) + 1) % 13 + 1).sort((m, n) => n - m);
    if (r[0] <= 8 && new Set(r).size === 5 && (!best || r.join('') < best)) best = r.join('');
  }
  return best;
};

test('the low half matches trying all sixty, and splits the pot the same way', () => {
  const random = spotRandom([5, 6, 7, 8], [], 1), deck = [...Array(52).keys()];
  let lowsSeen = 0;
  for (let n = 0; n < 20000; n++) {
    for (let j = 0; j < 13; j++) { const k = j + Math.floor(random() * (52 - j)); [deck[j], deck[k]] = [deck[k], deck[j]]; }
    const board = deck.slice(0, 5), a = deck.slice(5, 9), b = deck.slice(9, 13), la = low(a, board), lb = low(b, board), sa = slowLow(a, board), sb = slowLow(b, board);
    assert.deepEqual([!!la, !!lb], [!!sa, !!sb], `${a} and ${b} on ${board}`);
    if (sa && sb) { lowsSeen++; assert.equal(Math.sign(la - lb), sa < sb ? -1 : +(sa > sb), `${a} against ${b} on ${board}`); }
  }
  assert.ok(lowsSeen > 500);
});

test('hi-lo: what makes a low', () => {
  const board = p('8h 7c 3h Kd Ks');
  assert.ok(low(p('Ah 2d Qc Qd'), board) < low(p('Ah 4d Qc Qd'), board)); // the lower one wins
  assert.equal(low(p('Ah Qd Qc Js'), board), 0); // one low card in your hand isn't enough
  assert.equal(low(p('3d 8d Qc Js'), board), 0); // pairing the table doesn't count
  assert.equal(low(p('Ah 2d Qc Qd'), p('8h 7c Kh Kd Ks')), 0); // the table needs three
  assert.ok(low(p('Ah 2h Kc Kh'), p('3h 4h 5h Kd Ks')) > 0); // a straight flush is still a low
});

test('hi-lo: your share of the pot', () => {
  const share = (hole, board, opponents = 1, runs = 20000) => equity(p(hole), p(board), opponents, runs, spotRandom(p(hole), p(board), opponents), true);
  assert.equal(share('Ah Kh Qc Js', 'Qh Jh Th 9s 9c', 3), 1); // no low is possible, so the best high takes it all
  const wheel = share('Ah 2h 6h 7h', '3h 4h 5h Ks 9c'); // the best high and the best low, but another ace-two can tie the low
  assert.ok(wheel > 0.95 && wheel < 1, `${wheel}`);
  near(share('Ah 2d Kc 9s', '8h 7c 3h Kd 4s'), 0.7381, 0.01); // every opposing hand counted: 73.81%
});

test('hi-lo talks about a share of the pot', () => {
  assert.match(answer({ pot: 60, call: 20, equity: 0.6, opponents: 2, hilo: true }).text, /^You win 60% of the pot on average against 2 random hands\. You only need 25%/);
  assert.equal(answer({ pot: null, call: null, equity: 0.6, opponents: 1, hilo: true }).word, '60% of the pot');
  assert.match(ask({ pot: 60, call: 20, hole: 0, board: 0, size: 4, hilo: true })[1], /at least 25% of the pot on average/);
});
