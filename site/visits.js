// Counts visits with Google Analytics, in the one property every
// *.brignano.io site reports to (brignano/ai-tools#158), so we can see how many
// people come back. Only on the public hostname: previews and local copies send
// nothing. Neither does a browser that opened
// https://brignano.io/api/visits?count=off, which sets the visits=off cookie.
(() => {
  const ID = 'G-QGJLCCQ9X8';
  if (location.hostname !== 'breakeven.brignano.io' || /(^|; )visits=off/.test(document.cookie)) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', ID);
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${ID}`;
  document.head.append(s);
})();
