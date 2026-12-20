// Hi-Lo card counting maths. Pure functions, no DOM, no network: the page
// imports them and so do the tests (tests/hilo.test.mjs).

export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['♠', '♥', '♦', '♣'];

// 2 to 6 count +1, 7 to 9 count 0, 10 to ace count -1.
export function tag(rank) {
  if (['2', '3', '4', '5', '6'].includes(rank)) return 1;
  if (['7', '8', '9'].includes(rank)) return 0;
  if (['10', 'J', 'Q', 'K', 'A'].includes(rank)) return -1;
  throw new Error(`Not a card rank: ${rank}`);
}

// Decks still in the shoe, to the nearest half deck, never below half a deck,
// the way a player estimates it from the discard tray.
export function decksLeft(decks, cardsSeen) {
  const left = Math.max(0, decks * 52 - cardsSeen);
  return Math.max(0.5, Math.round(left / 26) / 2);
}

// Running count divided by decks left, rounded toward zero.
export function trueCount(running, left) {
  return Math.trunc(running / left) || 0;
}

// "+3", "0", "−2" (a real minus sign, which reads better than a hyphen).
export function signed(n) {
  if (n > 0) return `+${n}`;
  if (n < 0) return `−${-n}`;
  return '0';
}

// A shuffled shoe of [rank, suit] pairs. rng is Math.random unless a test
// passes its own.
export function buildShoe(decks, rng = Math.random) {
  const shoe = [];
  for (let d = 0; d < decks; d++) for (const r of RANKS) for (const s of SUITS) shoe.push([r, s]);
  for (let i = shoe.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shoe[i], shoe[j]] = [shoe[j], shoe[i]];
  }
  return shoe;
}
