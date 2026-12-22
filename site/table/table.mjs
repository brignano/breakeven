// The daily table page. Everything runs on this device. The only thing
// sent is one daily_table_done event (visits.js), with no moves or score.
// Rules, odds and the shoe are in blackjack.mjs.
import * as bj from './blackjack.mjs';
import { cardName, explain, handName, phrase, rule } from './coach.mjs';
import { back, keyOf, noon, record, stats, streak } from './days.mjs';
import { signed, decksLeft } from '../count/hilo.mjs';

const $ = (id) => document.getElementById(id);
const ico = (n) => `<svg aria-hidden="true"><use href="#${n}"/></svg>`;
const vh = (s) => `<span class="visually-hidden">${s}</span>`;
const still = matchMedia('(prefers-reduced-motion: reduce)');
const NAME = { h: 'hit', s: 'stand', d: 'double', p: 'split' };

// ── What this browser remembers: { days: { date: { log, done } } } ──
// log is the day's moves so far, so a refresh picks the table up where you left
// it. done is that day's score. Bump RULES when blackjack.mjs changes how a
// saved log would play out: an unfinished table then starts again.
const KEY = 'breakeven.table', RULES = 1;
let mem = { days: {} }, log = [];
let read = null; // the wrong move whose explanation has been read; the hand waits until it has
// Read again before every use: another tab may have finished a day since.
const load = () => { try { const m = JSON.parse(localStorage.getItem(KEY)); if (m?.days) mem = m; } catch { /* blocked: play without it */ } };
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* fine */ } };

// The date this table was dealt for. It stays put if you play past midnight, so
// the cards, the score, the streak and the copied result all name the same day.
let day = noon(new Date());
const rolled = () => keyOf(new Date()) !== keyOf(day);

let quiz = false; // asked for the count twice a day, if you want to be
let held = ''; // the button that had focus before a redraw
let mode = 'daily', t, g, said = 0, busy = false, timers = [];
const cards = new Map(); // card id -> element, so cards move instead of redrawing

function open() {
  timers.forEach(clearTimeout); timers = []; busy = false; said = 0;
  $('dealer').replaceChildren(); $('me').replaceChildren(); cards.clear();
  day = noon(new Date()); log = []; read = null; load();
  const key = keyOf(day);
  if (mode === 'daily') {
    const shoe = bj.daily(key);
    for (const k in mem.days) if (k !== key) delete mem.days[k].log; // only today needs its moves
    const saved = mem.days[key];
    if (saved && saved.rules !== RULES && !saved.done) delete mem.days[key];
    log = [...(mem.days[key]?.log || [])];
    // A table under way keeps the choice it was dealt with. The first tables always had the count quiz.
    if (mem.days[key]?.log) quiz = mem.days[key].quiz ?? true; else quiz = !!mem.quiz;
    t = bj.table('daily', () => shoe, quiz);
    for (const m of log) t.play(m);
  } else {
    const r = Math.random() * 1e9 | 0;
    t = bj.table('free', (n) => bj.shuffled(r + n));
  }
  g = t.g; paint(false);
}

function move(m) {
  if (busy) return;
  const was = g.phase;
  if (!t.play(m)) return;
  if (mode === 'daily') {
    log.push(m); load();
    const entry = { rules: RULES, quiz, log };
    if (g.phase === 'done') {
      entry.done = { right: g.right, calls: g.calls, ...(quiz && { counts: g.counts.filter((c) => c.ok).length }) };
      window.gtag?.('event', 'daily_table_done');
    }
    mem.days = record(mem.days, keyOf(day), entry);
    save();
  }
  if (m === 'n') said = 0;
  paint(true, was);
}

// ── Cards ──
const COL = { 2: [[50, 20], [50, 80]], 3: [[50, 20], [50, 50], [50, 80]] };
const L = 40, R = 62, side = (ys) => ys.flatMap((y) => [[L, y], [R, y]]);
COL[4] = side([20, 80]); COL[5] = [...COL[4], [50, 50]]; COL[6] = side([20, 50, 80]); COL[7] = [...COL[6], [50, 35]];
COL[8] = [...COL[7], [50, 65]]; COL[9] = [...side([20, 40, 60, 80]), [50, 50]]; COL[10] = [...side([20, 40, 60, 80]), [50, 30], [50, 70]];
function cardEl([r, s]) {
  const el = document.createElement('div'); el.className = 'card3';
  const use = `<svg><use href="#${s}"/></svg>`, ix = `<b>${r}</b>${use}`;
  const mid = COL[r] ? `<div class="pips">${COL[r].map(([x, y]) => `<svg style="left:${x}%;top:${y}%${y > 50 ? ';rotate:180deg' : ''}"><use href="#${s}"/></svg>`).join('')}</div>`
    : r === 'A' ? `<div class="pips one"><svg style="left:50%;top:50%"><use href="#${s}"/></svg></div>`
      : `<div class="court"><div>${r}</div><div>${r}</div></div>`;
  el.innerHTML = `<div class="flip"><div class="face${s === 'h' || s === 'd' ? ' red' : ''}"><div class="ix">${ix}</div>${mid}<div class="ix b">${ix}</div></div><div class="bk"></div></div>`;
  return el;
}
const sumText = (c) => { const [n, soft] = bj.total(c); return soft && n < 21 ? `<b>${n - 10}/${n}</b>` : `<b>${n}</b>`; };
const OUT = { win: 'You win', lose: 'Dealer wins', push: 'Push', bust: 'Bust', blackjack: 'Blackjack' };

function paint(anim, was) {
  anim = anim && !still.matches;
  const h = g.hand, step = 230;
  const showTable = !!h && !['intro', 'count', 'counted', 'done'].includes(g.phase);
  const live = new Set(), fresh = [];
  const before = new Map([...cards].map(([k, e]) => [k, e.getBoundingClientRect()]));

  // Sweep the last hand into the discard tray.
  const handId = showTable ? `${g.shoeNo}.${g.results.length + (g.phase === 'play' ? 0 : -1)}` : '';
  let wait = 0;
  for (const [k, e] of cards) if (!k.startsWith(`${handId}:`) || !showTable) {
    cards.delete(k);
    if (anim && g.phase !== 'done') {
      const a = e.getBoundingClientRect(), b = $('pile').parentNode.getBoundingClientRect(), ghost = e.cloneNode(true);
      ghost.style.cssText = `position:fixed;margin:0;z-index:5;left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px;--cw:${a.width}px`;
      document.body.append(ghost);
      ghost.animate([{}, { transform: `translate(${b.left + b.width / 2 - a.left - a.width / 2}px,${b.top + b.height / 2 - a.top - a.height / 2}px) scale(.4) rotate(-90deg)`, opacity: .2 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).onfinish = () => ghost.remove();
      wait = 260;
    }
    e.remove();
  }

  const lay = (box, list) => {
    while (box.children.length > list.length) box.lastChild.remove();
    while (box.children.length < list.length) { const d = document.createElement('div'); d.className = 'hand'; d.innerHTML = '<div class="row" aria-hidden="true"></div><div class="sum"></div>'; box.append(d); }
    box.classList.toggle('two', list.length > 1);
    list.forEach((x, i) => {
      const row = box.children[i].firstChild;
      box.children[i].classList.toggle('many', x.cards.length > (box.id === 'dealer' ? 2 : 3));
      x.ids.forEach((id, j) => {
        let e = cards.get(id);
        if (!e) { e = cardEl(x.cards[j]); cards.set(id, e); fresh.push([id, e, x.cards[j]]); }
        if (row.children[j] !== e) row.insertBefore(e, row.children[j] || null);
        live.add(id);
      });
    });
  };
  if (showTable) {
    // Ids follow the card object, so a split card keeps its element.
    h.ids ||= new Map();
    const id = (c) => { if (!h.ids.has(c)) h.ids.set(c, `${handId}:${h.ids.size}`); return h.ids.get(c); };
    const d = h.dealer, m = h.hands[0].cards;
    if (!h.ids.size) [m[0], d[0], m[1], d[1]].forEach(id);
    lay($('dealer'), [{ cards: d, ids: d.map(id) }]);
    lay($('me'), h.hands.map((x) => ({ cards: x.cards, ids: x.cards.map(id) })));
  } else { $('dealer').replaceChildren(); $('me').replaceChildren(); }

  // Slide what was there, then deal what's new from the shoe, one at a time.
  const hole = showTable && cards.get(h.ids.get(h.dealer[1]));
  const flipNow = hole && h.shown && (!anim || hole.classList.contains('down') || fresh.some(([, e]) => e === hole));
  if (hole && !h.shown) hole.classList.add('down');
  let at = wait;
  if (anim) {
    for (const [k, e] of cards) if (before.has(k)) {
      const a = before.get(k), b = e.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top;
      if (Math.abs(dx) + Math.abs(dy) > 1) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, {}], { duration: 220, easing: 'ease-out' });
    }
    const s = $('stock').parentNode.getBoundingClientRect();
    const deal = (e) => {
      const b = e.getBoundingClientRect(), from = `translate(${s.left + s.width / 2 - b.left - b.width / 2}px,${s.bottom - b.top - b.height / 2}px) scale(.55) rotate(24deg)`;
      e.animate([{ transform: from, opacity: 0 }, { transform: from, opacity: 1, offset: .02 }, { transform: 'none', opacity: 1 }], { duration: 330, delay: at, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
      if (e !== hole || h.shown) e.firstChild.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: .35 }, { transform: 'none' }], { duration: 380, delay: at, fill: 'backwards' });
      at += step;
    };
    const mine = new Set(showTable ? h.hands.flatMap((x) => x.cards) : []);
    const first = fresh.length >= 4 && was !== 'play';
    if (first) { if (h.shown) hole.classList.add('down'); fresh.sort((a, b) => a[0].split(':')[1] - b[0].split(':')[1]).slice(0, 4).forEach(([, e]) => deal(e)); at += 150; }
    else fresh.filter((f) => mine.has(f[2])).forEach(([, e]) => deal(e));
    if (flipNow) { const n = at + 120; timers.push(setTimeout(() => hole.classList.remove('down'), n)); at = n + 420; }
    fresh.slice(first ? 4 : 0).filter((f) => first || !mine.has(f[2])).forEach(([, e]) => { at += 170; deal(e); });
    at += fresh.length ? 160 : 0;
  } else if (hole && h.shown) hole.classList.remove('down');

  busy = at > 0;
  words(!busy);
  if (busy) timers.push(setTimeout(() => { busy = false; words(true); }, at));
}

// ── Everything that's text: labels, progress, coach, buttons ──
function words(ready) {
  const h = g.hand, daily = mode === 'daily', p = g.phase, done = p === 'done';
  $('h1').textContent = !daily ? 'Practice table' : rolled() ? "Yesterday's table" : "Today's table";
  $('play').dataset.phase = p;
  $('sub').textContent = daily ? day.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }) : 'Random hands';
  $('table').hidden = done; $('result').hidden = !done;
  $('quizbar').hidden = !daily || p !== 'intro'; $('quiz').checked = quiz;
  $('track').hidden = !daily; $('countbar').hidden = daily;

  // Table labels wait until the cards have landed.
  if (h && (p === 'play' || p === 'over')) {
    const ds = $('dealer').querySelector('.sum');
    if (ready) ds.innerHTML = `Dealer ${sumText(h.shown ? h.dealer : [h.dealer[0]])}`; else if (p === 'play' && !h.calls.length) ds.textContent = '';
    [...$('me').children].forEach((el, i) => {
      const x = h.hands[i], lbl = el.querySelector('.sum');
      if (ready) lbl.innerHTML = `${x.out ? OUT[x.out] : h.hands.length > 1 ? '' : 'You'} ${sumText(x.cards)}${x.bet > 1 ? ' doubled' : ''}`; else if (p === 'play' && !h.calls.length) lbl.textContent = '';
      el.classList.toggle('live', p === 'play' && h.hands.length > 1 && i === h.active);
      el.classList.toggle('off', p === 'play' && h.hands.length > 1 && i !== h.active);
    });
  }
  if (ready) {
    const gone = g.seen / (bj.DECKS * 52), left = decksLeft(bj.DECKS, g.seen);
    $('pile').style.height = `${gone * 84}%`; $('stock').style.height = `${(1 - gone) * 80}%`;
    $('decks').textContent = `${left === .5 ? '½' : String(left).replace('.5', '½')} decks\nleft`;
  }

  if (daily) {
    let html = '';
    for (let i = 0; i < bj.DAILY_HANDS; i++) {
      const r = g.results[i], shut = r && (i < g.results.length - 1 || ready || p !== 'over'), ok = shut && r.calls.every((c) => c.ok);
      const now = !shut && i === g.i && (p === 'play' || p === 'over');
      html += `<li class="${shut ? (ok ? 'ok' : 'miss') : now ? 'now' : ''}" >${vh(`Hand ${i + 1}${shut ? (ok ? ', played right' : ', had a slip') : now ? ', playing' : ''}`)}${shut ? ico(ok ? 'yes' : 'no') : `<span aria-hidden="true">${i + 1}</span>`}</li>`;
      if (quiz && i % 4 === 3) { const c = g.counts[i >> 2], n = p === 'count' && g.counts.length === i >> 2; html += `<li class="ct ${c ? (c.ok ? 'ok' : 'miss') : n ? 'now' : ''}" >${c ? vh(`Count check, ${c.ok ? 'right' : 'missed'}`) + ico(c.ok ? 'yes' : 'no') : 'Count'}</li>`; }
    }
    $('track').innerHTML = html;
  } else {
    const show = $('showcount').checked;
    $('tally').innerHTML = show ? `Running count <span class="num">${ready ? signed(g.running) : '…'}</span>` : g.calls ? `<span class="num">${g.right} of ${g.calls}</span> right calls` : 'Hi-Lo count is hidden';
  }
  coach(ready); buttons(ready); follow(ready);
  if (done) result();
}

const money = (c) => `$${(c * 10).toFixed(2)}`;

// "Soft" is the word beginners trip over, so say what it means each time.
const softNote = (c) => { const [n] = bj.total(c); return `, which counts as ${n - 10} or ${n}`; };
const paused = () => { const c = g.hand?.calls.at(-1); return g.phase === 'play' && !!c && !c.ok && c !== read; };

// A long explanation can push its button off a small screen. Bring the button up,
// but never the start of the explanation out of view, and go back to where you were for the next cards.
let from = null;
function follow(ready) {
  const h = g.hand, c = h?.calls.at(-1), behavior = still.matches ? 'auto' : 'smooth';
  if (ready && c && !c.ok && (paused() || g.phase === 'over')) {
    const top = $('coach').getBoundingClientRect().top - document.querySelector('.site-header').offsetHeight - 8, by = Math.min($('acts').getBoundingClientRect().bottom + 12 - innerHeight, top);
    if (by > 0) { from ??= scrollY; scrollBy({ top: by, behavior }); }
  } else if (from !== null) { scrollTo({ top: from, behavior }); from = null; }
}

function coach(ready) {
  const h = g.hand, p = g.phase, el = $('coach');
  let html = '';
  const last = h?.calls.at(-1);
  const wrong = last && !last.ok, x = last && explain(last), cap = (w) => w[0].toUpperCase() + w.slice(1);
  const verdict = last && `<h2 class="${last.ok ? 'ok' : 'miss'}">${ico(last.ok ? 'yes' : 'no')}${last.ok ? `Right, ${phrase(last.did, last.cards)}` : `Better to ${phrase(last.best, last.cards)}`}</h2>`
    + (wrong ? `<p>${x.trouble}${x.bars ? '' : ` It costs about ${money(last.cost)} on average on a $10 bet.`}</p><p>${x.why}</p>${x.bars ? `<dl class="bars">${x.bars.map((b) => `<div><dt>${cap(NAME[b.move])}</dt><dd><i style="width:${b.n}%"></i><span>${b.verb} about <span class="num">${b.n}</span> in 100</span></dd></div>`).join('')}</dl>` : ''}
      <p class="rule-of"><strong>Remember:</strong> ${x.rule}</p>` : `<p>${x.why}</p>`)
    + (ready && p === 'play' ? vh(`You now have ${handName(h.hands[h.active].cards)}.`) : '') + (ready && p === 'over' ? vh(`Dealer has ${bj.total(h.dealer)[0]}. ${h.hands.map((y) => OUT[y.out]).join('. ')}.`) : '');
  if (p === 'intro') html = mode === 'daily' ? '<h2>8 hands, about 3 minutes</h2><p>Everyone starts with the same cards today. You\'re scored on your moves, not your luck. Get one wrong and you\'ll find out why.</p>' + (stats(mem.days).days ? `<p>${since()}</p>` : '') : '<h2>Play as long as you like</h2><p>You\'ll hear after every move if it was the right one. Nothing here changes your daily score.</p>';
  else if (p === 'play') html = (last && (last !== read || last.ok) && verdict) || (ready ? `<h2>Your move</h2><p>You have ${handName(h.hands[h.active].cards)}${bj.total(h.hands[h.active].cards)[1] ? softNote(h.hands[h.active].cards) : ''}. The dealer shows ${cardName(h.dealer[0][0])}.</p>` : '');
  else if (p === 'over') html = verdict || (ready ? `<h2>${OUT[h.hands[0].out]}</h2><p>Nothing to decide that time.</p>` : '');
  else if (p === 'count') html = `<h2>What's the running count?</h2><p>Every card since the start of the shoe. 2 to 6 is +1, 7 to 9 is 0, 10 to ace is −1.</p>`;
  else if (p === 'counted') { const c = g.counts.at(-1); html = `<h2 class="${c.ok ? 'ok' : 'miss'}">${ico(c.ok ? 'yes' : 'no')}${c.ok ? `Right, it's ${signed(c.was)}` : `It's ${signed(c.was)}`}</h2><p>${c.said === null ? 'Skipped.' : c.ok ? '' : `You said ${signed(c.said)}.`} ${g.i + 1 < bj.DAILY_HANDS ? `Carry on from ${signed(c.was)}.` : 'That\'s the whole table.'}</p>`; }
  if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
  el.hidden = p === 'done';
}

const btn = (m, label, cls = 'btn-secondary', off = false, key = '') => `<button class="btn ${cls}" data-m="${m}"${off ? ' disabled' : ''}>${label}${key ? ` <kbd class="kbd">${key}</kbd>` : ''}</button>`;
function buttons(ready) {
  const p = g.phase, ms = t.moves(), el = $('acts');
  let html = '';
  if (p === 'intro') html = btn('n', mode === 'daily' ? 'Deal me in' : 'Deal', 'btn-primary wide');
  else if (ready && paused()) html = btn('ok', 'Got it', 'btn-primary wide');
  else if (p === 'play' || (p === 'over' && !ready)) html = [['h', 'Hit'], ['s', 'Stand'], ['d', 'Double'], ['p', 'Split']].map(([m, l]) => btn(m, l, 'btn-secondary', !ready || !ms.includes(m), m.toUpperCase())).join('');
  else if (p === 'over') html = btn('n', mode === 'free' || g.i + 1 < bj.DAILY_HANDS || quiz ? (mode === 'daily' && quiz && (g.i + 1) % 4 === 0 ? 'Check my count' : 'Next hand') : 'See how you did', 'btn-primary wide');
  else if (p === 'count') html = `<div class="stepper">${btn('-', '−', 'btn-secondary')}<output id="said">${signed(said)}</output>${btn('+', '+', 'btn-secondary')}</div>${btn('cx', 'Skip', 'btn-ghost half')}${btn('c', 'Check', 'btn-primary half')}`;
  else if (p === 'counted') html = btn('n', g.i + 1 < bj.DAILY_HANDS ? 'Next hand' : 'See how you did', 'btn-primary wide');
  else html = btn('copy', 'Copy result', 'btn-secondary half') + (rolled() ? btn('today', "Play today's table", 'btn-primary half') : btn('free', 'Keep practicing', 'btn-primary half'));
  if (el.dataset.h !== html) {
    if (el.contains(document.activeElement)) held = document.activeElement.dataset.m;
    el.dataset.h = html; el.innerHTML = html;
  }
  // Redrawing drops keyboard focus: put it back on the same move, or the next one.
  if (held && ready) { (el.querySelector(`[data-m="${held}"]:not([disabled])`) || el.querySelector('.btn-primary, .btn:not([disabled])'))?.focus({ preventScroll: true }); held = ''; }
  el.querySelectorAll('[data-m="-"]').forEach((b) => b.setAttribute('aria-label', 'One lower')); el.querySelectorAll('[data-m="+"]').forEach((b) => b.setAttribute('aria-label', 'One higher'));
}

function press(m) {
  if (busy) return;
  if (m === '+' || m === '-') { said += m === '+' ? 1 : -1; $('said').textContent = signed(said); return; }
  if (m === 'copy') return copy();
  if (m === 'today') return open();
  if (m === 'ok') { read = g.hand.calls.at(-1); return words(true); }
  if (m === 'free') { mode = 'free'; document.querySelector('[name=mode][value=free]').checked = true; return open(); }
  if (g.phase === 'intro' && mode === 'daily' && rolled()) open(); // sat on the start screen past midnight
  move(m === 'c' ? `c${said}` : m);
}

const since = () => { const n = streak(mem.days, day), s = stats(mem.days); return `${n ? `<span class="num">${n}</span> day${n > 1 ? 's' : ''} in a row so far` : 'Your streak starts again today'}. Best <span class="num">${s.best}</span>, <span class="num">${s.pct}%</span> right moves overall.`; };
function result() {
  const slips = g.results.flatMap((r, i) => r.calls.filter((c) => !c.ok).map((c) => ({ ...c, i })));
  const right = g.counts.filter((c) => c.ok).length, n = streak(mem.days, day), cost = slips.reduce((a, c) => a + c.cost, 0), net = g.results.reduce((a, r) => a + r.net, 0), all = stats(mem.days);
  const week = [6, 5, 4, 3, 2, 1, 0].map((b) => { const d = back(day, b), r = mem.days[keyOf(d)]?.done; return `<span>${b || rolled() ? d.toLocaleDateString('en-US', { weekday: 'short' }) : 'Today'}<i class="${r ? 'ok' : ''}">${vh(r ? `${r.right} of ${r.calls} right` : 'Not played')}${r ? ico('yes') : ''}</i></span>`; }).join('');
  const m = Math.ceil((new Date(new Date().setHours(24, 0, 0, 0)) - Date.now()) / 6e4);
  const luck = net > 0 ? `The cards were kind: you'd be up $${net * 10} at $10 a hand.` : net < 0 ? `The cards left you down $${-net * 10} at $10 a hand. That part is luck.` : 'You broke even on the cards.';
  $('result').innerHTML = `<div class="score"><div><strong>${g.right}<small> of ${g.calls}</small></strong><span>right moves</span></div>${quiz ? `<div><strong>${right}<small> of 2</small></strong><span>counts</span></div>` : ''}</div>
    <p>${slips.length ? '' : 'You played every hand the right way. '}${luck}</p>
    ${slips.length ? `<div><h2>${slips.length === 1 ? 'One to remember' : 'Worth remembering'}</h2><ul class="slips">${slips.sort((a, b) => b.cost - a.cost).slice(0, 4).map((c) => { const s = phrase(c.best, c.cards); return `<li><strong>${s[0].toUpperCase() + s.slice(1)} against ${cardName(c.up)}</strong><span class="num" title="Average cost on a $10 bet">${money(c.cost)}</span><span>${rule(c).text}</span></li>`; }).join('')}</ul>${slips.length > 1 ? `<p class="sum-up">Together those ${slips.length} mistakes cost about <span class="num">${money(cost)}</span> on average, betting $10 a hand.</p>` : ''}</div>` : ''}
    <div><h2>${n > 1 ? `${n} days in a row` : 'Day one of your streak'}</h2><div class="week">${week}</div>
      <dl class="totals"><div><dt>best streak</dt><dd>${all.best}</dd></div><div><dt>days played</dt><dd>${all.days}</dd></div><div><dt>right overall</dt><dd>${all.pct}%</dd></div></dl></div>
    <p class="back">${rolled() ? 'A new table is ready.' : `Next table in <span class="num">${m >= 60 ? `${Math.floor(m / 60)}h ` : ''}${m % 60}m</span>`}</p>`;
}
function copy() {
  const row = (a) => g.results.slice(a, a + 4).map((r) => (r.calls.every((c) => c.ok) ? '🟩' : '🟨')).join('') + (quiz ? (g.counts[a / 4].ok ? ' ✅' : ' ▫️') : '');
  const text = `Breakeven table, ${day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}\n${row(0)}\n${row(4)}\n${g.right} of ${g.calls} right moves${quiz ? `, count ${g.counts.filter((c) => c.ok).length} of 2` : ''}\nhttps://breakeven.brignano.io/table/`;
  const b = document.querySelector('[data-m=copy]'), say = (s) => { b.textContent = s; setTimeout(() => { if (b.isConnected) b.textContent = 'Copy result'; }, 1800); };
  (navigator.clipboard?.writeText(text) || Promise.reject()).then(() => say('Copied'), () => say("Couldn't copy"));
}

$('acts').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) press(b.dataset.m); });
document.querySelectorAll('[name=mode]').forEach((i) => i.addEventListener('change', () => { mode = i.value; open(); }));
$('quiz').addEventListener('change', (e) => { load(); mem.quiz = quiz = e.target.checked; save(); open(); });
$('showcount').addEventListener('change', () => words(!busy));
// Left open overnight: bring up the new day's table, unless you're mid-hand.
document.addEventListener('visibilitychange', () => { if (!document.hidden && mode === 'daily' && rolled() && ['intro', 'done'].includes(g.phase)) open(); });
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || e.repeat || e.target.closest('input,[popover]')) return;
  const k = e.key.toLowerCase();
  if (g.phase === 'play' && !paused() && 'hsdp'.includes(k) && k.length === 1) { e.preventDefault(); if (t.moves().includes(k)) press(k); }
  else if (k === 'enter' && !e.target.closest('button,a,summary')) $('acts').querySelector('.btn-primary')?.click();
});
open();
