// Reads PokerStars hand histories: a port of breakeven.py's parser, price
// checks and player stats (tests/hands/ holds both to the same answers). No
// page code, so it is tested on its own. It only ever sees finished hands,
// from the files PokerStars writes itself.
import { callEv, cardId, money, percent, potOdds, RANKS, SUITS } from '../pot-odds/poker.mjs';

const START = /^\uFEFF?PokerStars (?:Zoom )?(?:Hand|Game) #(\d+)/gm;
const AMOUNT = '[$€£]?([\\d,]+(?:\\.\\d+)?)';
const STREETS = { '*** HOLE CARDS ***': 'Preflop', '*** FLOP ***': 'Flop', '*** TURN ***': 'Turn', '*** RIVER ***': 'River' };
const re = (s) => new RegExp(s);
const LINE = {
  blinds: re(`^\\s*${AMOUNT}\\s*/\\s*${AMOUNT}`), seat: re(`^Seat \\d+: (.+?) \\(${AMOUNT} in chips`),
  dealt: /^Dealt to (.+?) \[([^\]]+)\]/, uncalled: re(`^Uncalled bet \\(${AMOUNT}\\) returned to (.+)$`), collected: re(`^(.+?) collected ${AMOUNT} from`),
  blind: re(`^posts (?:small|big) blind ${AMOUNT}$`), both: re(`^posts small & big blinds ${AMOUNT}$`), ante: re(`^posts the ante ${AMOUNT}$`),
  act: /^(?:folds|checks|(?:calls|bets|raises) .*)$/, puts: re(`^(?:calls|bets) ${AMOUNT}$`), raises: re(`^raises ${AMOUNT} to ${AMOUNT}$`),
};
const num = (t) => parseFloat(t.replaceAll(',', ''));
const cents = (x) => +x.toFixed(2) || 0;

// 'Ah Kd' -> card numbers, or null if any of it isn't a card.
function cardsIn(text) {
  const all = (text.match(/\S+/g) ?? []).map((t) => (t.length === 2 && RANKS.includes(t[0]) && SUITS.includes(t[1]) ? cardId(t) : -1));
  return all.includes(-1) || new Set(all).size !== all.length ? null : all;
}

export function splitHands(text) {
  const starts = [...text.matchAll(START)].map((m) => m.index);
  return starts.map((a, i) => text.slice(a, starts[i + 1]).trim());
}

// One hand's text -> { hand }, or { skipped } with why it can't be used:
// 'game' (not Hold'em), 'watched' (you weren't dealt in) or 'damaged'.
export function parseHand(text) {
  const lines = text.replace(/^\uFEFF/, '').trim().split(/\r\n|\r|\n/).map((l) => l.trim());
  const id = [...lines[0].matchAll(START)][0]?.[1];
  if (!id) return { skipped: 'damaged' };
  if (!lines[0].includes("Hold'em")) return { skipped: 'game' };
  let smallBlind = null, bigBlind = null, currency = '';
  for (const [, group] of lines[0].matchAll(/\(([^()]*)\)/g)) {
    const m = group.match(LINE.blinds);
    if (m) { smallBlind = num(m[1]); bigBlind = num(m[2]); currency = [...'$€£'].find((c) => group.includes(c)) ?? ''; break; }
  }
  const t = lines[0].match(/(\d{4})\/(\d\d?)\/(\d\d?) (\d\d?):(\d\d):(\d\d)/);
  const played = t ? Date.UTC(t[1], t[2] - 1, t[3], t[4], t[5], t[6]) : null; // the table's clock, whatever its zone

  const stacks = new Map(), dealt = [];
  for (const line of lines) {
    if (line.startsWith('*** HOLE CARDS ***')) break;
    const m = line.match(LINE.seat);
    if (m) { stacks.set(m[1], num(m[2])); if (!line.includes('is sitting out')) dealt.push(m[1]); }
  }
  const names = [...stacks.keys()].sort((a, b) => b.length - a.length); // longest first: names can contain spaces

  let hero = null, hole = null, street = null, board = [], acting = false, total = 0, bets = new Map();
  const folded = new Set(), invested = new Map(), won = new Map(), seen = new Map(), decisions = [];
  const add = (map, name, x) => map.set(name, (map.get(name) ?? 0) + x);
  const putIn = (name, x, live = true) => { total += x; add(invested, name, x); add(stacks, name, -x); if (live) add(bets, name, x); };

  for (const line of lines.slice(1)) {
    let m;
    if (line.startsWith('***')) {
      const marker = Object.keys(STREETS).find((k) => line.startsWith(k));
      acting = !!marker;
      if (marker) street = STREETS[marker];
      if (marker && street !== 'Preflop') {
        bets = new Map();
        board = cardsIn([...line.matchAll(/\[([^\]]*)\]/g)].map((g) => g[1]).join(' '));
        if (!board) return { skipped: 'damaged' };
      }
      continue;
    }
    if (hero === null && (m = line.match(LINE.dealt))) { hero = m[1]; hole = cardsIn(m[2]); if (hole?.length !== 2) return { skipped: 'damaged' }; continue; }
    if ((m = line.match(LINE.uncalled))) { add(won, m[2], num(m[1])); continue; }
    if ((m = line.match(LINE.collected))) { add(won, m[1], num(m[2])); continue; }
    const name = names.find((n) => line.startsWith(`${n}: `));
    if (name === undefined) continue;
    const what = line.slice(name.length + 2).replace(' and is all-in', '');
    if ((m = what.match(LINE.blind))) putIn(name, num(m[1]));
    else if ((m = what.match(LINE.both))) {
      const x = num(m[1]), live = bigBlind ? Math.min(x, bigBlind) : x;
      putIn(name, live); putIn(name, x - live, false);
    } else if ((m = what.match(LINE.ante))) putIn(name, num(m[1]), false);
    else if (acting && LINE.act.test(what)) {
      const verb = what.split(' ')[0];
      if (name === hero && ['calls', 'folds', 'raises'].includes(verb)) {
        const facing = Math.max(0, ...bets.values()) - (bets.get(hero) ?? 0), toCall = Math.min(facing, Math.max(stacks.get(hero) ?? 0, 0));
        if (toCall > 0) decisions.push({ street, hole, board, pot: cents(total), call: cents(toCall), opponents: Math.max(1, dealt.filter((n) => !folded.has(n)).length - 1), action: verb });
      }
      if (!seen.has(name)) seen.set(name, { played: false, raised: false, bets: 0, calls: 0 });
      const p = seen.get(name);
      if (street === 'Preflop') { p.played ||= ['calls', 'bets', 'raises'].includes(verb); p.raised ||= ['bets', 'raises'].includes(verb); }
      else if (verb === 'bets' || verb === 'raises') p.bets++;
      else if (verb === 'calls') p.calls++;
      if (verb === 'folds') folded.add(name);
      else if ((m = what.match(LINE.puts))) putIn(name, num(m[1]));
      else if ((m = what.match(LINE.raises))) putIn(name, num(m[2]) - (bets.get(name) ?? 0));
    }
  }
  if (hero === null) return { skipped: 'watched' };
  const players = new Map(dealt.map((n) => [n, seen.get(n) ?? { played: false, raised: false, bets: 0, calls: 0 }]));
  return { hand: { id, played, hero, hole, smallBlind, bigBlind, currency, net: cents((won.get(hero) ?? 0) - (invested.get(hero) ?? 0)), decisions, players } };
}

// Everyone in `hands`, most hands first. `plays` and `raises` are shares of the
// hands they were dealt; `bets` and `calls` count what they did after the flop.
export function playerStats(hands) {
  const totals = new Map();
  for (const hand of hands) for (const [name, p] of hand.players) {
    const t = totals.get(name) ?? totals.set(name, { name, hands: 0, plays: 0, raises: 0, bets: 0, calls: 0 }).get(name);
    t.hands++; t.plays += p.played; t.raises += p.raised; t.bets += p.bets; t.calls += p.calls;
  }
  return [...totals.values()].map((t) => ({ ...t, plays: t.plays / t.hands, raises: t.raises / t.hands }))
    .sort((a, b) => b.hands - a.hands || (a.name < b.name ? -1 : 1));
}

export const MIN_HANDS = 20; // fewer than this and the numbers are mostly noise
// What a player's numbers usually mean: [how they play, what to do], or null
// when it's too early to tell. Rules of thumb, not a verdict.
export function playerStyle({ hands, plays, raises, bets, calls }) {
  if (hands < MIN_HANDS) return null;
  const loose = plays >= 0.28;
  const aggressive = bets || calls ? bets >= 1.5 * calls : plays > 0 && raises >= 0.5 * plays;
  if (loose) return aggressive ? ['Plays a lot, bets a lot', 'Their bets are often weaker than they look.'] : ['Plays a lot, rarely bets', 'Bet your good hands. Don’t bother bluffing.'];
  return aggressive ? ['Plays few hands, bets hard', 'Respect their raises.'] : ['Plays few hands, rarely bets', 'A bet usually means a strong hand.'];
}

// How a call or fold compares with the price. `look` is worth a second look.
export function grade(action, equity, needed, river) {
  if (action === 'raises') return { state: 'neutral', look: false, word: 'You raised' };
  const pays = equity >= needed, look = pays !== (action === 'calls');
  if (!look) return { state: 'success', look, word: action === 'calls' ? 'Good call' : 'Good fold' };
  if (action === 'folds') return { state: 'attention', look, word: 'Folding gave up a good price' };
  // On the river no cards are left to pay for a short call, so it's a plain mistake.
  return river ? { state: 'danger', look, word: 'This river call cost too much' } : { state: 'attention', look, word: 'This call cost too much' };
}
// How much a second look is worth, in big blinds so chips and dollars compare.
export const cost = ({ pot, call, blind }, equity) => Math.abs(callEv(pot, call, equity)) / (blind || 1);
export const cash = (x, currency) => currency + money(x);
export function explain({ action, call, pot, currency }, equity) {
  const need = potOdds(pot, call), p = percent(equity) === percent(need) ? (x) => `${(x * 100).toFixed(1)}%` : percent; // 30% against 30% says nothing
  return `${{ calls: 'Called', folds: 'Folded to', raises: 'Raised over' }[action]} ${cash(call, currency)} with ${cash(pot, currency)} in the pot. You’d win ${p(equity)} and needed ${p(need)}.`;
}

// Hands -> what the page shows, as plain data small enough to keep in the tab.
// A break of six hours starts a new session. Newest session first.
const BREAK = 6 * 3600e3;
export function review(hands) {
  const once = [...new Map(hands.map((h) => [h.id, h])).values()].sort((a, b) => (a.played ?? 0) - (b.played ?? 0));
  const heroes = new Set(once.map((h) => h.hero)), sessions = [];
  let last = null;
  for (const h of once) {
    if (!last || (h.played ?? 0) - (last.played ?? 0) > BREAK) sessions.unshift({ at: h.played, hands: 0, nets: {}, spots: [], players: [] });
    last = h;
    const s = sessions[0];
    s.hands++; s.nets[h.currency] = cents((s.nets[h.currency] ?? 0) + h.net);
    for (const d of h.decisions) s.spots.push({ ...d, currency: h.currency, blind: h.bigBlind });
    for (const n of h.players.keys()) if (!heroes.has(n) && !s.players.includes(n)) s.players.push(n);
  }
  return { hands: once.length, sessions, players: playerStats(once).filter((p) => !heroes.has(p.name)) };
}

// "60 hands on Sunday, December 20, 2026. You're down $24.51."
export function summary({ at, hands, nets }) {
  const day = at === null ? '' : ` on ${new Date(at).toLocaleDateString('en-US', { dateStyle: 'full', timeZone: 'UTC' })}`;
  const kinds = Object.keys(nets), net = nets[kinds[0]]; // chips and dollars don't add up
  const said = kinds.length > 1 ? '' : net === 0 ? ' You broke even.' : ` You’re ${net > 0 ? 'up' : 'down'} ${cash(Math.abs(net), kinds[0])}${kinds[0] ? '' : ' chips'}.`;
  return `${hands} hand${hands === 1 ? '' : 's'}${day}.${said}`;
}

// What was left out and why, in plain words. `files` are names that held no hands.
export function leftOut({ files, game, watched, damaged }) {
  const n = (x, one, many) => `${x.toLocaleString('en-US')} ${x === 1 ? one : many}`, out = [];
  if (files.length) out.push(`${n(files.length, 'file has', 'files have')} no PokerStars hands in English: ${files.slice(0, 3).join(', ')}${files.length > 3 ? ' and more' : ''}.`);
  if (game) out.push(`${n(game, 'hand isn’t', 'hands aren’t')} Texas Hold’em. Other games, like Omaha, aren’t covered yet.`);
  if (watched) out.push(`${n(watched, 'hand doesn’t', 'hands don’t')} show your cards. You were watching or sitting out.`);
  if (damaged) out.push(`${n(damaged, 'hand is', 'hands are')} cut off or in a format Breakeven can’t read.`);
  return out;
}
