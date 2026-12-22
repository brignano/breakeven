// Drawing cards on the felt, shared by the Daily table and Count cards. Their
// colours are in felt.css. Importing this adds the suit and tick shapes to the page.
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" class="visually-hidden" aria-hidden="true"><defs>
  <symbol id="s" viewBox="0 0 32 32"><path d="M16 2C12 9 3 13 3 20a6.5 6.5 0 0 0 11 4.700C14 27 13 29 11 30h10c-2-1-3-3-3-5.300A6.5 6.5 0 0 0 29 20C29 13 20 9 16 2Z"/></symbol>
  <symbol id="h" viewBox="0 0 32 32"><path d="M16 29C12 23 3 18 3 10.500A6.8 6.8 0 0 1 16 8a6.8 6.8 0 0 1 13 2.500C29 18 20 23 16 29Z"/></symbol>
  <symbol id="d" viewBox="0 0 32 32"><path d="M16 2c3 5 6 9.5 10 14-4 4.5-7 9-10 14-3-5-6-9.5-10-14 4-4.5 7-9 10-14Z"/></symbol>
  <symbol id="c" viewBox="0 0 32 32"><path d="M16 2a6.3 6.3 0 0 1 5.4 9.6 6.4 6.4 0 1 1-3.4 11C18 26 19 29 21 30H11c2-1 3-4 3-7.400a6.4 6.4 0 1 1-3.4-11A6.3 6.3 0 0 1 16 2Z"/></symbol>
  <symbol id="yes" viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="no" viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></symbol>
</defs></svg>`);

export const ico = (n) => `<svg aria-hidden="true"><use href="#${n}"/></svg>`;

const COL = { 2: [[50, 20], [50, 80]], 3: [[50, 20], [50, 50], [50, 80]] };
const L = 40, R = 62, side = (ys) => ys.flatMap((y) => [[L, y], [R, y]]);
COL[4] = side([20, 80]); COL[5] = [...COL[4], [50, 50]]; COL[6] = side([20, 50, 80]); COL[7] = [...COL[6], [50, 35]];
COL[8] = [...COL[7], [50, 65]]; COL[9] = [...side([20, 40, 60, 80]), [50, 50]]; COL[10] = [...side([20, 40, 60, 80]), [50, 30], [50, 70]];
export function cardEl([r, s]) {
  const el = document.createElement('div'); el.className = 'card3';
  const use = `<svg><use href="#${s}"/></svg>`, ix = `<b>${r}</b>${use}`;
  const mid = COL[r] ? `<div class="pips">${COL[r].map(([x, y]) => `<svg style="left:${x}%;top:${y}%${y > 50 ? ';rotate:180deg' : ''}"><use href="#${s}"/></svg>`).join('')}</div>`
    : r === 'A' ? `<div class="pips one"><svg style="left:50%;top:50%"><use href="#${s}"/></svg></div>`
      : `<div class="court"><div>${r}</div><div>${r}</div></div>`;
  el.innerHTML = `<div class="flip"><div class="face${s === 'h' || s === 'd' ? ' red' : ''}"><div class="ix">${ix}</div>${mid}<div class="ix b">${ix}</div></div><div class="bk"></div></div>`;
  return el;
}

// Deal a card out of the shoe, turning it face up on the way unless it stays down.
export function slideFrom(shoe, e, delay = 0, turn = true) {
  const s = shoe.getBoundingClientRect(), b = e.getBoundingClientRect();
  const from = `translate(${s.left + s.width / 2 - b.left - b.width / 2}px,${s.bottom - b.top - b.height / 2}px) scale(.55) rotate(24deg)`;
  e.animate([{ transform: from, opacity: 0 }, { transform: from, opacity: 1, offset: .02 }, { transform: 'none', opacity: 1 }], { duration: 330, delay, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
  if (turn) e.firstChild.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(180deg)', offset: .35 }, { transform: 'none' }], { duration: 380, delay, fill: 'backwards' });
}
