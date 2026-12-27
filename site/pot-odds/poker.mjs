// The poker maths behind Pot odds: a port of breakeven.py (hand ranking, equity
// against random hands, and which next cards help or hurt). No page code, so it
// is tested on its own and runs in a worker. Cards are 0 to 51: rank * 4 + suit.
export const RANKS = '23456789TJQKA', SUITS = 'cdhs';
export const cardId = (t) => RANKS.indexOf(t[0]) * 4 + SUITS.indexOf(t[1]);

// `pot` is everything in the middle, including the bet you face.
export const potOdds = (pot, call) => (call > 0 ? call / (pot + call) : 0);
export const callEv = (pot, call, equity) => equity * (pot + call) - call;

// What someone typed -> a number, null if it's blank, NaN if it isn't an amount.
// Commas only count between thousands: 12,50 is not read as 1,250.
export function amount(text) {
  let t = text.replace(/[$€£\s]/g, '');
  if (!t) return null;
  if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replaceAll(',', '');
  return /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN;
}
export const step = (value, by) => String(Math.max(0, +((value || 0) + by).toFixed(2)));

const high = (mask) => 31 - Math.clz32(mask);
const straight = (m) => { // the straight's high rank, or -1; the ace also plays low
  for (let h = 12; h > 3; h--) if ((m >> (h - 4) & 31) === 31) return h;
  return (m & 0x100f) === 0x100f ? 3 : -1;
};
const top = (mask, n, v = 0) => { // the n highest ranks in a mask, packed 4 bits each
  for (; n > 0; n--) { const h = high(mask); v = v << 4 | h; mask &= ~(1 << h); }
  return v;
};

// The best five of five to seven cards, as one number. Higher wins, equal ties.
const suited = new Int32Array(4), many = new Int32Array(4);
export function handRank(cards) {
  let one = 0, two = 0, three = 0, four = 0;
  suited.fill(0); many.fill(0);
  for (const c of cards) {
    const bit = 1 << (c >> 2);
    four |= three & bit; three |= two & bit; two |= one & bit; one |= bit;
    suited[c & 3] |= bit; many[c & 3]++;
  }
  let flush = 0;
  for (let s = 0; s < 4; s++) if (many[s] > 4) flush = suited[s];
  if (flush) { const h = straight(flush); if (h >= 0) return 8 << 20 | h; }
  if (four) { const q = high(four); return 7 << 20 | q << 4 | high(one & ~(1 << q)); }
  if (three) {
    const t = high(three), rest = two & ~(1 << t);
    if (rest) return 6 << 20 | t << 4 | high(rest);
  }
  if (flush) return 5 << 20 | top(flush, 5);
  const h = straight(one);
  if (h >= 0) return 4 << 20 | h;
  if (three) { const t = high(three); return 3 << 20 | top(one & ~(1 << t), 2, t); }
  if (two) {
    const a = high(two), rest = two & ~(1 << a);
    if (rest) { const b = high(rest); return 2 << 20 | top(one & ~(1 << a) & ~(1 << b), 1, a << 4 | b); }
    return 1 << 20 | top(one & ~(1 << a), 3, a);
  }
  return top(one, 5);
}

// Omaha: the best hand from exactly two of your cards and three of the board.
// Higher wins, equal ties. Its numbers only compare with each other, not with
// handRank's: the kind of hand, then two 13-bit rank masks to break ties.
const ones = new Int32Array(10), twos = new Int32Array(10), threes = new Int32Array(10), suitOf = new Int32Array(10), lows = new Int32Array(10);
let anyLow = false;
const lowMask = (one) => (one & 0x7f) << 1 | one >> 12; // ace to eight as bits 0 to 7, for hands with nothing higher

export function omahaBoard(board) { // the ten sets of three, worked out once a board
  for (let i = 0, t = 0; i < 3; i++) for (let j = i + 1; j < 4; j++) for (let k = j + 1; k < 5; k++, t++) {
    const a = 1 << (board[i] >> 2), b = 1 << (board[j] >> 2), c = 1 << (board[k] >> 2), s = board[i] & 3;
    ones[t] = a | b | c; twos[t] = a & b | a & c | b & c; threes[t] = a & b & c;
    suitOf[t] = s === (board[j] & 3) && s === (board[k] & 3) ? s : -1;
    lows[t] = twos[t] || ones[t] & 0xf80 ? 0 : lowMask(ones[t]); // three different cards, eight or lower
    anyLow = t ? anyLow || !!lows[t] : !!lows[t];
  }
}
export function omahaRank(cards, from = 0) { // four cards at `from`, on the last omahaBoard
  let best = 0;
  for (let i = from; i < from + 3; i++) for (let j = i + 1; j < from + 4; j++) {
    const x = 1 << (cards[i] >> 2), y = 1 << (cards[j] >> 2), hand = x | y, pair = x & y;
    const s = (cards[i] & 3) === (cards[j] & 3) ? cards[i] & 3 : -2;
    for (let t = 0; t < 10; t++) {
      const one = ones[t] | hand, two = twos[t] | ones[t] & hand | pair;
      let v;
      if (two) {
        const three = threes[t] | twos[t] & hand | ones[t] & pair, four = threes[t] & hand | twos[t] & pair, rest = two & ~three;
        if (four) v = 7 << 26 | four << 13 | one & ~four;
        else if (three) v = (rest ? 6 : 3) << 26 | three << 13 | one & ~three;
        else v = (two & two - 1 ? 2 : 1) << 26 | two << 13 | one & ~two;
      } else {
        const h = straight(one), flush = s === suitOf[t];
        v = h >= 0 ? (flush ? 8 : 4) << 26 | h : (flush ? 5 << 26 : 0) | one;
      }
      if (v > best) best = v;
    }
  }
  return best;
}

// The low half of Omaha hi-lo, eight or better: five different cards, eight or
// lower, again two of yours and three of the board. Aces are low, and straights
// and flushes don't count against you. LOWER wins, equal ties, 0 is no low.
export function omahaLow(cards, from = 0) {
  let best = 0;
  if (!anyLow) return 0;
  for (let i = from; i < from + 3; i++) for (let j = i + 1; j < from + 4; j++) {
    const x = 1 << (cards[i] >> 2), y = 1 << (cards[j] >> 2);
    if (x === y || (x | y) & 0xf80) continue;
    const hand = lowMask(x | y);
    for (let t = 0; t < 10; t++) if (lows[t] && !(lows[t] & hand) && (!best || (lows[t] | hand) < best)) best = lows[t] | hand;
  }
  return best;
}
// One finished hi-lo deal: half the pot for the best high hand and half for the
// best low, or all of it for the high when nobody has a low.
function splitShare(hole, deck, from, to) {
  const high = omahaRank(hole), low = omahaLow(hole);
  let highs = 1, lowsTied = low ? 1 : 0, played = !!low; // 0 is beaten, 2 is tied with one other
  for (let o = from; o < to; o += 4) {
    if (highs) { const h = omahaRank(deck, o); if (h > high) highs = 0; else if (h === high) highs++; }
    const l = omahaLow(deck, o);
    if (l) { played = true; if (l < low) lowsTied = 0; else if (l === low && lowsTied) lowsTied++; }
  }
  const half = played ? 0.5 : 1;
  return (highs && half / highs) + (lowsTied && half / lowsTied);
}

// Your share of the pot against `opponents` random hands. Ties split it. Four
// cards in `hole` means Omaha, and `hilo` splits the pot with the best low.
export function equity(hole, board, opponents, runs = 5000, random = Math.random, hilo = false) {
  const deck = [], omaha = hole.length === 4, size = hole.length;
  for (let c = 0; c < 52; c++) if (!hole.includes(c) && !board.includes(c)) deck.push(c);
  const need = 5 - board.length, drawn = need + size * opponents, at = (omaha ? 0 : 2) + board.length;
  const mine = [...(omaha ? [] : hole), ...board, ...Array(need).fill(0)], theirs = [...mine];
  let share = 0;
  if (omaha && !need) omahaBoard(board);
  for (let i = 0; i < runs; i++) {
    for (let j = 0; j < drawn; j++) {
      const k = j + Math.floor(random() * (deck.length - j)), c = deck[k];
      deck[k] = deck[j]; deck[j] = c;
    }
    for (let j = 0; j < need; j++) mine[at + j] = theirs[at + j] = deck[j];
    if (omaha && need) omahaBoard(mine);
    if (hilo) { share += splitShare(hole, deck, need, drawn); continue; }
    const me = omaha ? omahaRank(hole) : handRank(mine);
    let tied = 1;
    for (let o = need; o < drawn && tied; o += size) {
      let them;
      if (omaha) them = omahaRank(deck, o);
      else { theirs[0] = deck[o]; theirs[1] = deck[o + 1]; them = handRank(theirs); }
      if (them > me) tied = 0; else if (them === me) tied++;
    }
    if (tied) share += 1 / tied;
  }
  return share / runs;
}

// Random numbers fixed by the spot, so the same cards always give the same answer.
export function spotRandom(hole, board, opponents) {
  const sorted = (a) => [...a].sort((x, y) => x - y);
  let s = opponents;
  for (const c of [...sorted(hole), 60, ...sorted(board)]) s = Math.imul(s, 67) + c + 1 | 0;
  return () => {
    s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
}

// Which next cards put you ahead and which hurt, from { card: equity after it }.
// Each is judged against a typical next card (the median), as in breakeven.py,
// so a blank that only uses up one of your draws isn't flagged.
export function classify(after, needed) {
  const v = Object.values(after).sort((a, b) => a - b), n = v.length;
  const base = n % 2 ? v[n >> 1] : (v[n / 2 - 1] + v[n / 2]) / 2, outs = [], dangers = [];
  for (const [card, e] of Object.entries(after)) {
    if (e >= needed && e >= base + 0.15) outs.push(+card);
    else if (e <= base - 0.10 || (e <= base - 0.05 && e < needed && needed <= base)) dangers.push(+card);
  }
  return { outs, dangers };
}

// What to tell the player before there's anything to simulate, or null once
// there is. `pot` and `call` come from amount().
export function ask({ pot, call, hole, board, size = 2, hilo = false }) {
  if (Number.isNaN(pot) || Number.isNaN(call)) return ['That isn’t an amount', 'Use numbers only, like 60 or 12.50.'];
  if (call && pot !== null && pot < call) return ['The pot looks too small', 'Count everything in the middle, including the bet you’re facing. It can’t be less than your call.'];
  const need = pot && call ? `Calling $${money(call)} to win $${money(pot)} pays if you win at least ${percent(potOdds(pot, call))} of the ${hilo ? 'pot on average' : 'time'}.` : '';
  if (hole < size) return [!hole ? `Pick your ${size === 4 ? 'four' : 'two'} cards` : size - hole === 1 ? `Pick your ${size === 4 ? 'last' : 'other'} card` : `Pick ${size - hole} more cards`, need || 'Then type the pot and what it costs to call.'];
  if (board === 1 || board === 2) return ['Finish the flop', `${3 - board} more card${board === 1 ? 's' : ''} to go.`];
  return null;
}

// The answer, once your equity is known.
export function answer({ pot, call, equity: eq, opponents, hilo = false }) {
  const them = opponents > 1 ? `${opponents} random hands` : 'a random hand';
  const beat = hilo ? `You win ${percent(eq)} of the pot on average against ${them}` : `You beat ${them} ${percent(eq)} of the time`;
  if (call === null || (call && pot === null)) return { state: 'ask', word: `${percent(eq)} ${hilo ? 'of the pot' : 'to win'}`, text: `${beat}. Type ${[pot === null && 'the pot', call === null && 'what it costs to call'].filter(Boolean).join(' and ')} to see if it pays.` };
  if (!call) return { state: 'ok', word: 'Check', text: `${beat}, and it costs nothing to stay in.` };
  const need = potOdds(pot, call), ev = callEv(pot, call, eq);
  // Two numbers that round to the same percent need a decimal to make sense.
  const p = percent(eq) === percent(need) ? (x) => `${(x * 100).toFixed(1)}%` : percent;
  const said = beat.replace(percent(eq), p(eq));
  if (p(eq) === p(need)) return { state: eq >= need ? 'ok' : 'no', word: eq >= need ? 'Call' : 'Fold', text: `${said}, right at the ${p(need)} you need. It’s too close to matter: calling about breaks even.` };
  return eq >= need
    ? { state: 'ok', word: 'Call', text: `${said}. You only need ${p(need)}, so calling makes about $${money(ev)} on average.` }
    : { state: 'no', word: 'Fold', text: `${said}, but you need ${p(need)}. Calling loses about $${money(-ev)} on average.` };
}
export const percent = (x) => `${Math.round(x * 100)}%`;
export const money = (x) => x.toLocaleString('en-US', Number.isInteger(x) ? {} : { minimumFractionDigits: 2, maximumFractionDigits: 2 });
