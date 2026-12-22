// image-viewer.mjs: open a picture full screen, zoom it and move it (ADR-0028).
//
//   import { zoomable } from '@brignano/design/image-viewer.mjs'
//   zoomable(document.querySelectorAll('.prose img'))
//
// The CSS is .zoomable, .zoomable-open and .image-viewer* in components.css.
// The page's own <img> stays where it is, so without script nothing is lost.
// Importing it touches nothing: the dialog is built the first time it opens.
// Plain browser code, no dependencies, no build.

const icon = (d) => `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
// icons/maximize-2.svg, minus.svg, plus.svg and x.svg, inline so they take the text's colour.
const EXPAND = icon('<path d="M15 3h6v6"/><path d="m21 3-7 7"/><path d="m3 21 7-7"/><path d="M9 21H3v-6"/>');
const MINUS = icon('<path d="M5 12h14"/>');
const PLUS = icon('<path d="M5 12h14"/><path d="M12 5v14"/>');
const CLOSE = icon('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>');

const MAX = 3; // times the picture's own size
const STEP = 1.5; // one press of plus or minus
const PAD = 16;

let viewer;

function build() {
  const dialog = document.createElement('dialog');
  dialog.className = 'image-viewer';
  dialog.tabIndex = -1;
  dialog.setAttribute('aria-labelledby', 'image-viewer-title');
  dialog.innerHTML = `
  <div class="image-viewer-bar">
    <p class="image-viewer-title" id="image-viewer-title"></p>
    <button type="button" class="btn btn-ghost btn-icon" data-act="out" aria-label="Zoom out">${MINUS}</button>
    <span class="image-viewer-level"></span>
    <button type="button" class="btn btn-ghost btn-icon" data-act="in" aria-label="Zoom in">${PLUS}</button>
    <button type="button" class="btn btn-ghost" data-act="fit">Fit</button>
    <button type="button" class="btn btn-ghost btn-icon" data-act="close" aria-label="Close">${CLOSE}</button>
  </div>
  <div class="image-viewer-stage" tabindex="0" role="group" aria-label="Picture. Arrow keys move it, plus and minus zoom, 0 fits it."><img alt="" draggable="false"><p class="image-viewer-hint"></p></div>`;
  document.body.append(dialog);

  const stage = dialog.querySelector('.image-viewer-stage');
  const pic = stage.querySelector('img');
  const hint = stage.querySelector('.image-viewer-hint');
  // Inline, because a site's own unlayered `img { max-width: 100% }` beats the CSS and squashes a zoomed picture.
  pic.style.maxWidth = pic.style.maxHeight = 'none';
  const level = dialog.querySelector('.image-viewer-level');

  let nw = 1, nh = 1; // the picture's own size
  let drawing = false; // an SVG, sharp at any size
  let k = 1, x = 0, y = 0; // its scale, and its corner on the stage
  let fitted = true; // showing whole, so it follows the window when that changes size

  // As big as the window allows. A small drawing grows to it; a small photo or
  // screenshot stops at its own size, because past that it blurs.
  const fitScale = () => Math.min((stage.clientWidth - 2 * PAD) / nw, (stage.clientHeight - 2 * PAD) / nh, drawing ? MAX : 1);
  // Centred while it is smaller than the stage; otherwise its edges stop at the padding.
  const hold = (at, size, room) => (size + 2 * PAD <= room ? (room - size) / 2 : Math.min(PAD, Math.max(room - size - PAD, at)));
  function draw() {
    x = hold(x, nw * k, stage.clientWidth);
    y = hold(y, nh * k, stage.clientHeight);
    // A real width, not a scale(), so an SVG stays sharp at every size.
    pic.style.width = `${nw * k}px`;
    pic.style.height = `${nh * k}px`;
    pic.style.transform = `translate(${x}px, ${y}px)`;
    level.textContent = `${Math.round(k * 100)}%`;
  }
  // Zoom, keeping the point (cx, cy) of the stage still.
  function zoomTo(next, cx = stage.clientWidth / 2, cy = stage.clientHeight / 2) {
    const whole = fitScale();
    const to = Math.min(Math.max(MAX, whole * 2), Math.max(whole, next)); // even a small picture zooms in from whole
    fitted = to <= whole;
    x = cx - ((cx - x) * to) / k;
    y = cy - ((cy - y) * to) / k;
    k = to;
    draw();
  }
  const fit = () => { fitted = true; k = fitScale(); draw(); };
  const used = () => hint.toggleAttribute('data-done', true);

  const acts = { in: () => zoomTo(k * STEP), out: () => zoomTo(k / STEP), fit, close: () => dialog.close() };
  dialog.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act) { used(); acts[act](); }
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // the browser's own zoom
    const move = { ArrowLeft: [80, 0], ArrowRight: [-80, 0], ArrowUp: [0, 80], ArrowDown: [0, -80] }[e.key];
    if (move) { x += move[0]; y += move[1]; draw(); }
    else if (e.key === '+' || e.key === '=') acts.in();
    else if (e.key === '-') acts.out();
    else if (e.key === '0') fit();
    else return;
    e.preventDefault();
    used();
  });
  let opened = 0;
  let reading; // the hint's timer
  addEventListener('resize', () => { if (dialog.open) fitted ? fit() : zoomTo(k); });

  const at = (e) => { const r = stage.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    used();
    const step = Math.max(-60, Math.min(60, e.deltaY * (e.deltaMode === 1 ? 16 : 1)));
    // Chrome and Firefox report a trackpad pinch as a wheel with ctrlKey.
    zoomTo(k * Math.exp(-step * (e.ctrlKey ? 0.012 : 0.004)), ...at(e));
  }, { passive: false });

  const fingers = new Map();
  // Safari on a Mac reports a trackpad pinch as gesture events instead. On an
  // iPhone the same events come with the touches below, which do the work.
  let from = 1;
  stage.addEventListener('gesturestart', (e) => { e.preventDefault(); from = k; });
  stage.addEventListener('gesturechange', (e) => {
    e.preventDefault();
    if (!fingers.size) { used(); zoomTo(from * e.scale, ...at(e)); }
  });

  let start = [0, 0], onPicture = false, moved = false, last = { t: 0, x: 0, y: 0 };
  const spread = () => {
    const [a, b] = [...fingers.values()];
    return { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2 };
  };
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (!fingers.size) { start = at(e); onPicture = e.target === pic; moved = false; }
    fingers.set(e.pointerId, at(e));
    if (fingers.size > 1) moved = true; // a pinch is never a press
    stage.setPointerCapture(e.pointerId);
  });
  stage.addEventListener('pointermove', (e) => {
    const was = fingers.get(e.pointerId);
    if (!was || fingers.size > 2) return;
    const now = at(e);
    if (fingers.size === 2) {
      const a = spread();
      fingers.set(e.pointerId, now);
      const b = spread();
      x += b.x - a.x;
      y += b.y - a.y;
      zoomTo((k * b.d) / a.d, b.x, b.y);
      used();
      return;
    }
    if (!moved && Math.hypot(now[0] - start[0], now[1] - start[1]) < 6) return;
    moved = true;
    used();
    stage.toggleAttribute('data-moving', true);
    x += now[0] - was[0];
    y += now[1] - was[1];
    fingers.set(e.pointerId, now);
    draw();
  });
  function lift(e) {
    if (!fingers.delete(e.pointerId) || fingers.size) return;
    stage.removeAttribute('data-moving');
    if (moved || e.type === 'pointercancel') return;
    if (!onPicture) return;
    // A double click or double tap zooms in there, or back to the whole picture.
    const [px, py] = start;
    if (e.timeStamp - last.t < 350 && Math.hypot(px - last.x, py - last.y) < 30) {
      used();
      last.t = 0;
      if (k > fitScale() * 1.05) fit();
      else zoomTo(Math.max(1, k * 2), px, py);
    } else last = { t: e.timeStamp, x: px, y: py };
  }
  // A press outside the picture closes it. On the click, not the pointerup: a
  // tap's click comes later and would land on the page underneath. And not on
  // the second half of a double click on the page's picture.
  stage.addEventListener('click', (e) => {
    if (!moved && !onPicture && e.target !== pic && e.timeStamp - opened > 350) dialog.close();
  });
  stage.addEventListener('pointerup', lift);
  stage.addEventListener('pointercancel', lift);

  function open(img, title) {
    dialog.querySelector('.image-viewer-title').textContent = title;
    pic.alt = img.alt;
    pic.src = img.currentSrc || img.src;
    nw = img.naturalWidth;
    nh = img.naturalHeight;
    drawing = /^data:image\/svg|\.svg($|[?#])/i.test(pic.src);
    hint.textContent = matchMedia('(pointer: coarse)').matches ? 'Pinch to zoom, drag to move' : 'Scroll or pinch to zoom, drag to move';
    hint.removeAttribute('data-done');
    clearTimeout(reading);
    reading = setTimeout(used, 3000); // it can sit on the foot of a tall picture
    fingers.clear();
    dialog.showModal();
    opened = performance.now();
    dialog.focus({ preventScroll: true }); // not a button: the keys work from here, with no ring on a mouse press
    fit();
  }
  return { dialog, open };
}

/**
 * Open one <img> in the viewer, whole, fitted to the window.
 */
export function openImage(img, { title = img.alt || 'Picture' } = {}) {
  if (!img.naturalWidth) {
    // Lazy and not loaded yet: fetch it, then open. A broken picture stays shut.
    if (!img.complete || img.loading === 'lazy') {
      img.addEventListener('load', () => openImage(img, { title }), { once: true });
      img.loading = 'eager';
    }
    return;
  }
  // A site that swaps its page content may have dropped the dialog with it.
  if (!viewer?.dialog.isConnected) viewer = build();
  if (!viewer.dialog.open) viewer.open(img, title);
}

/**
 * Let each <img> open in the viewer: by pressing it, or the Enlarge button
 * added under it. Its name comes from data-zoom-title, then the figure's
 * caption, then its alt text. An image inside a link is left alone, unless the
 * link goes straight to an image file; the viewer then shows the picture on the
 * page. Safe to call twice.
 */
export function zoomable(images) {
  for (const img of images) {
    const link = img.closest('a');
    if (img.classList.contains('zoomable') || (link && !/\.(svg|png|jpe?g|webp|avif|gif)$/i.test(link.pathname))) continue;
    const title = img.dataset.zoomTitle || img.closest('figure')?.querySelector('figcaption')?.textContent.trim() || img.alt || 'Picture';
    img.classList.add('zoomable');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-ghost btn-sm zoomable-open';
    button.setAttribute('aria-label', `Enlarge: ${title}`);
    button.innerHTML = `${EXPAND}Enlarge`;
    button.addEventListener('click', () => openImage(img, { title }));
    (link || img.closest('picture') || img).after(button);
    (link || img).addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // open the link in a new tab, as asked
      e.preventDefault();
      openImage(img, { title });
    });
  }
}
