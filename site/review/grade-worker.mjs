// Plays out every bet you faced, off the page's thread. The runs and the random
// numbers match the Pot odds page, so a bet opened there shows the same chance.
// In: { id, spots }. Out: { id, equities }.
import { equity, spotRandom } from '../pot-odds/poker.mjs';

onmessage = ({ data: { id, spots } }) => postMessage({
  id, equities: spots.map(({ hole, board, opponents }) => {
    const n = Math.min(9, opponents);
    return equity(hole, board, n, 5000, spotRandom(hole, board, n));
  }),
});
