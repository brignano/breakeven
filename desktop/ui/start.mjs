// The first thing the window opens. Goes on to the website, or says you're
// offline, because the browser's own error page would be a dead end here.
const SITE = 'https://breakeven.brignano.io';
const $ = (id) => document.getElementById(id);

async function go() {
  $('again').disabled = true;
  try {
    await fetch(`${SITE}/icon.svg`, { mode: 'no-cors', cache: 'no-store', signal: AbortSignal.timeout(8000) });
    location.replace(`${SITE}/review/`);
  } catch {
    $('offline').hidden = false;
    $('again').disabled = false;
  }
}
$('again').addEventListener('click', go);
addEventListener('online', go);
go();
