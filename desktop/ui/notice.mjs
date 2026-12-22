// The app's own messages. src/main.rs closes the app when the count runs out;
// this only shows the seconds (CLOSE_AFTER there).
let left = 10, timer;
const count = () => { document.getElementById('count').textContent = `Closes by itself in ${left} second${left === 1 ? '' : 's'}`; if (left > 1) left--; };

function show() {
  const which = location.hash.slice(1);
  for (const m of document.querySelectorAll('main')) m.hidden = m.id !== which;
  document.querySelector(`main:not([hidden]) .btn-primary, main:not([hidden]) .btn`)?.focus();
  if (which === 'closing' && !timer) { count(); timer = setInterval(count, 1000); }
}
for (const b of document.querySelectorAll('[data-do]')) b.addEventListener('click', () => window.__TAURI_INTERNALS__.invoke(b.dataset.do));
addEventListener('hashchange', show);
show();
