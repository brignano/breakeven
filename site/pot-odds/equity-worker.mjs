// Simulates off the page's thread, so typing and picking cards stay smooth.
// In: { id, hole, board, opponents, hilo }. Out: { id, equity }, then on the flop and
// turn { id, after } with your equity after each possible next card.
import { equity, spotRandom } from './poker.mjs';

let latest = 0;
onmessage = async ({ data: { id, hole, board, opponents, hilo } }) => {
  latest = id;
  const random = spotRandom(hole, board, opponents);
  postMessage({ id, equity: equity(hole, board, opponents, 5000, random, hilo) });
  if (board.length !== 3 && board.length !== 4) return;
  const after = {};
  for (let c = 0; c < 52; c++) {
    if (hole.includes(c) || board.includes(c)) continue;
    after[c] = equity(hole, [...board, c], opponents, 3000, random, hilo);
    await new Promise((go) => setTimeout(go)); // let a newer spot take over
    if (id !== latest) return;
  }
  postMessage({ id, after });
};
