// The hands the home page opens with. Pure, so tests/home.test.mjs can check them.
// The first cards are fixed, so they never give away today's table, and every
// card after them is a fair shuffle.
import { shuffled, val } from '../table/blackjack.mjs';

export const HANDS = [
  { me: [['10', 's'], ['6', 'd']], up: ['7', 'h'] },
  { me: [['A', 'c'], ['7', 'h']], up: ['9', 's'] },
  { me: [['8', 'h'], ['8', 's']], up: ['10', 'd'] },
  { me: [['Q', 'd'], ['2', 'c']], up: ['3', 's'] },
];

// The fixed start, then six shuffled decks. The dealer never holds blackjack: it would end the hand first.
// The hole card comes from the far end, so a skipped ace never becomes the player's next card.
export function shoeFor({ me, up }, seed = Math.random() * 1e9 | 0) {
  const rest = shuffled(seed), natural = { A: 10, 10: 1 }[up[0]];
  const hole = rest.splice(rest.findLastIndex((c) => val(c[0]) !== natural), 1)[0];
  return [me[0], up, me[1], hole, ...rest];
}
