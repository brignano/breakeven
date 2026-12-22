// Review hands: site/review/hands.mjs reads the same things from the same files
// as breakeven.py (tests/hands/expected.json), plus the words the page shows.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cost, explain, grade, leftOut, parseHand, playerStats, playerStyle, review, splitHands, summary } from '../site/review/hands.mjs';
import { grader } from '../site/review/grader.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const expected = JSON.parse(read('hands/expected.json'));
const texts = { history: read('hands/history.txt'), example: read('../site/review/example.txt') };
const parse = (text) => splitHands(text).map(parseHand);
const hands = (text) => parse(text).flatMap((r) => r.hand ?? []);
const STYLE = { 'Tight-aggressive': 'Plays few hands, bets hard', 'Loose-aggressive': 'Plays a lot, bets a lot', 'Tight-passive': 'Plays few hands, rarely bets', 'Loose-passive': 'Plays a lot, rarely bets', 'Not enough hands': undefined };

for (const [name, text] of Object.entries(texts)) {
  test(`${name}.txt: every hand, bet and player matches breakeven.py`, () => {
    const got = hands(text).map((h) => ({
      id: h.id, hero: h.hero, hole: h.hole, blinds: [h.smallBlind, h.bigBlind], currency: h.currency, net: h.net,
      decisions: h.decisions.map((d) => [d.street, d.board, d.pot, d.call, d.opponents, d.action]),
      players: [...h.players].map(([n, p]) => [n, p.played, p.raised, p.bets, p.calls]),
    }));
    assert.deepEqual(got, expected[name].hands);
    const stats = playerStats(hands(text));
    assert.deepEqual(stats.map((s) => [s.name, s.hands, s.plays, s.raises]), expected[name].stats.map((s) => s.slice(0, 4)));
    assert.deepEqual(stats.map((s) => playerStyle(s)?.[0]), expected[name].stats.map((s) => STYLE[s[4]]));
  });
}

test('hands it can’t use say why, and Windows line endings are fine', () => {
  assert.deepEqual(parse(texts.history).map((r) => r.skipped ?? 'read'), ['read', 'read', 'game', 'read', 'read', 'watched', 'read', 'damaged']);
  assert.equal(hands(texts.example.replaceAll('\n', '\r\n')).length, 60);
  assert.deepEqual(splitHands('Dear diary, today I played PokerStars Hand #12'), []);
  assert.equal(parseHand('').skipped, 'damaged');
});

test('player styles', () => {
  const style = (o) => playerStyle({ hands: 100, plays: 0.18, raises: 0.15, bets: 0, calls: 0, ...o })?.[0];
  assert.equal(style({ hands: 19 }), undefined);
  assert.equal(style({ bets: 5, calls: 2 }), STYLE['Tight-aggressive']);
  assert.equal(style({ bets: 5 }), STYLE['Tight-aggressive']); // all bets, no calls
  assert.equal(style({ plays: 0.4, bets: 4, calls: 2 }), STYLE['Loose-aggressive']);
  assert.equal(style({ bets: 1, calls: 2 }), STYLE['Tight-passive']);
  assert.equal(style({ plays: 0.45, raises: 0.05 }), STYLE['Loose-passive']); // no action after the flop yet
  assert.equal(style({ plays: 0, raises: 0 }), STYLE['Tight-passive']);
});

test('price checks', () => {
  assert.deepEqual(grade('calls', 0.4, 0.33), { state: 'success', look: false, word: 'Good call' });
  assert.equal(grade('calls', 0.2, 0.33).state, 'attention');
  assert.equal(grade('calls', 0.2, 0.33, true).state, 'danger');
  assert.equal(grade('folds', 0.2, 0.33).word, 'Good fold');
  assert.deepEqual(grade('folds', 0.4, 0.33, true), { state: 'attention', look: true, word: 'Folding gave up a good price' });
  assert.equal(grade('raises', 0.9, 0.1).look, false);
});

test('the costliest bets come first, measured in big blinds', () => {
  assert.equal(cost({ pot: 60, call: 20, blind: 2 }, 0.5), 10);
  assert.equal(cost({ pot: 60, call: 20, blind: 2 }, 0), 10); // losing a call costs as much as missing one
  assert.equal(cost({ pot: 60, call: 20, blind: null }, 0.5), 20);
});

test('what it says about a bet', () => {
  const spot = { action: 'folds', call: 0.56, pot: 1.31, currency: '$' };
  assert.equal(explain(spot, 0.35), 'Folded to $0.56 with $1.31 in the pot. You’d win 35% and needed 30%.');
  assert.match(explain(spot, 0.302), /win 30\.2% and needed 29\.9%/);
  assert.match(explain({ ...spot, action: 'calls', call: 1250, pot: 4000, currency: '' }, 0.1), /^Called 1,250 with 4,000 in/);
});

test('sessions: split by a six hour break, newest first, each hand once', () => {
  const all = hands(texts.history), r = review([...all, ...all]);
  assert.equal(r.hands, 5);
  assert.deepEqual(r.sessions.map((s) => s.hands), [2, 1, 2]);
  assert.deepEqual(r.sessions.at(-1).players.sort(), ['alice', 'bbplayer', 'bob', 'btn guy', 'player1', 'sb player']);
  assert.ok(!r.players.some((p) => p.name === 'Hero'));
  assert.equal(summary(r.sessions[0]), '2 hands on Thursday, January 2, 2025. You’re down $1,250.50.');
  assert.equal(summary(r.sessions.at(-1)), '2 hands on Wednesday, January 1, 2025.'); // dollars and chips don't add up
  assert.equal(summary({ at: null, hands: 2, nets: { '': -30 } }), '2 hands. You’re down 30 chips.');
  assert.deepEqual(JSON.parse(JSON.stringify(r)), r); // it's kept in the tab as JSON
  assert.deepEqual(review([]).sessions, []);
});

test('the example shows a session with something in it', () => {
  const r = review(hands(texts.example));
  assert.equal(r.sessions.length, 1);
  assert.deepEqual(r.players.map((p) => p.name), ['Anchor_Bay', 'foldmaster', 'quietkid', 'riverrat88', 'late guest']);
});

test('what was left out', () => {
  const none = { files: [], game: 0, watched: 0, damaged: 0 };
  assert.deepEqual(leftOut(none), []);
  assert.deepEqual(leftOut({ ...none, files: ['a.txt'], game: 1, damaged: 1200 }), [
    '1 file has no PokerStars hands in English: a.txt.',
    '1 hand isn’t Texas Hold’em. Other games, like Omaha, aren’t covered yet.',
    '1,200 hands are cut off or in a format Breakeven can’t read.']);
  assert.match(leftOut({ ...none, files: ['a', 'b', 'c', 'd'] })[0], /^4 files have .*: a, b, c and more\.$/);
});

test('odds land on the session they were asked for, even after switching', () => {
  const sent = [], done = [], worker = { postMessage: (m) => sent.push(m) };
  const check = grader(() => worker, (s) => done.push(s), () => {});
  const a = { spots: [{ hole: [1], board: [], opponents: 1 }] }, b = { spots: [] };
  check(a); check(b); check(a); // back to the first before either answer: not asked twice
  assert.equal(sent.length, 2);
  worker.onmessage({ data: { id: sent[1].id, equities: [] } });
  worker.onmessage({ data: { id: sent[0].id, equities: [0.4] } });
  assert.deepEqual([a.equities, b.equities], [[0.4], []]);
  assert.deepEqual(done, [b, a]);
});
