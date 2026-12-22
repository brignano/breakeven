// What the Count cards lessons ask and what they say back. Pure functions, no
// DOM: the page imports them and so do the tests (tests/lessons.test.mjs).
import { tag, trueCount, signed } from './hilo.mjs';

export const LESSONS = ['Card values', 'Keep count', 'When to bet'];
export const VALUES = 12; // cards in the first lesson
export const HINTS = 4; // how many of them show which cards each button covers
export const FIRST = [1, -1, 0]; // the lesson opens with one card of each kind
export const ROUNDS = [4, 6, 6, 8, 10]; // cards in each round of the second lesson
export const pace = (round) => 1900 - round * 250; // ms between pairs, faster each round
// Running count and decks left. The second repeats the first count with fewer decks.
export const SPOTS = [[6, 6], [6, 2], [-3, 4], [8, 4], [3, 3], [4, 1]];

const NAME = { A: 'An ace', J: 'A jack', Q: 'A queen', K: 'A king', 8: 'An 8' };
export const cardSays = (rank) => NAME[rank] || `A ${rank}`;
export const why = (rank) => ({
  1: "It's low. With it gone, more of the cards left are 10s and aces, and those help you.",
  0: "It's in the middle. Losing it doesn't change much either way.",
  '-1': "It's high. High cards make blackjacks, so having one fewer left hurts you.",
})[tag(rank)];

export const countOf = (cards) => cards.reduce((n, [rank]) => n + tag(rank), 0);
// Four answers in order, with the right one anywhere among them.
export const choices = (count, rng = Math.random) => { const from = count - Math.floor(rng() * 4); return [0, 1, 2, 3].map((k) => from + k); };

// Your edge in percent, by the usual rule of thumb: the house starts about half
// a percent ahead, and each point of true count is worth about that much to you.
export const edge = (tc) => tc * 0.5 - 0.5;
export const edgeSays = (tc) => (edge(tc) ? `About $${Math.abs(edge(tc)).toFixed(2)} per $100 bet in ${edge(tc) > 0 ? 'your' : "the house's"} favor.` : 'About even.');
export const betMore = (tc) => tc >= 2;

export function spotSays(i, more) {
  const [count, decks] = SPOTS[i], tc = trueCount(count, decks), best = betMore(tc);
  const same = i > 0 && SPOTS[i - 1][0] === count ? ' Same count as before, but fewer cards are left.' : '';
  return { ok: more === best, best, tc, sum: `${signed(count)} ÷ ${decks} is ${count % decks ? 'about ' : ''}${signed(tc)}.${same}` };
}
