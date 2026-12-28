# Working on Breakeven

Breakeven is a free casino helper: a platform of tools, never only pot odds. Today that's a tray app (`desktop/`, Rust and Tauri) that opens the website and finds your PokerStars hands, the old desktop calculator it replaced (`breakeven.py`, one file, standard library only, no longer built), and the website (`site/`): a home page that opens with a blackjack hand to play and then lists the tools, Pot odds (the poker calculator, then the app's story), Review hands (PokerStars bets worth a second look), and the Daily table (which move to make) and Count cards (when to bet more) for blackjack.

## Commands

- Tests: `pip install pytest && pytest -q`
- Tray app: `cd desktop && cargo test --features e2e` (after `sh scripts/build-site.sh`)
- Product page, built and served locally: `sh scripts/build-site.sh && npx --yes serve _site`

## Keep docs and context in sync

- **The tray app (`desktop/`) opens the live website.** People keep old copies of it, so never remove or change what `window.breakevenApp` offers (list, read, choose); only add, and check it's there first. It reads hand files only, never writes, never looks at PokerStars' window, and never reads a hand while PokerStars is open (ADR 0011). `node tests/desktop.mjs` runs it; CI does so on Windows and Mac.
- **Release notes are `releases/<version>.md`**, written by hand for players before the release runs. CI refuses a version without them.
- **README and the page say the same things.** A PR that changes a feature, the FAQ, the download names or the screenshots updates `README.md` and the site together (`site/index.html` for the pitch and FAQ, `site/pot-odds/index.html` for Pot odds). The PR body lists both, or says why only one changed.
- **Screenshots live only in `docs/images/`.** `scripts/build-site.sh` copies them into the gitignored `_site/`. Never add a copy under `site/`.
- **Design tokens.** `DESIGN_TOKENS` in `.github/workflows/build.yml` names the `brignano/design` release. Bumping it also means replacing `assets/tokens.css` (the old desktop app's colours). The web pages use `site/design/`, pinned by `SITE_DESIGN`; bump its four files together. CI checks both. No literal colours in `site/` either, except `site/table/felt.css` (the drawn table's own colours).
- **Daily table.** Everyone gets the same cards from the date, so a change to the shuffle, the rules or `worth()` in `site/table/blackjack.mjs` changes the day's cards for everyone. Bump `RULES` in `table.mjs` with it. There is no betting: it grades moves, not winnings (ADR 0008).
- **The home page opens with a hand** (`site/home/`, ADR 0012), graded by the Daily table's odds and coach. Its starting cards are fixed and must never come from the day's shoe. Its buttons have to fit an iPhone's first screen: `tests/safari.mjs` plays it in Safari's engine on every PR.
- **Count cards shares the table.** `/count/` uses `site/table/cards.mjs`, `felt.css` and `table.css`. So does the home page. Check all three after changing any of them.
- **Pot odds has its maths twice.** `site/pot-odds/poker.mjs` is a port of `breakeven.py`. Fix a maths bug in both, with a test in both, until `breakeven.py` is removed (ADR 0010). Omaha is website only: `equity()` takes four hole cards as Omaha and ranks them with `omahaRank`, never `handRank` (exactly two from the hand, three from the board). Its `hilo` flag splits the pot with `omahaLow` (eight or better, lower wins), and the answer is then a share of the pot, not a chance to win. It shares `site/table/cards.mjs` and `felt.css` too.
- **So does Review hands.** `site/review/hands.mjs` ports the parser, price checks and player stats; `tests/hands/expected.json` holds both to the same results (`python3 tests/hands/expected.py` rewrites it). It only reads finished hands from files the player opens, and player names go into the page as text, never as HTML.
- **One header.** Every page has the same site-header, always with `tier-marketing` on it (even on tool-tier Count cards) so its height never changes; only `aria-current` moves (`tests/site.test.mjs`). A new tool goes in the header on every page and in the home page's tool list. The desktop app's button moves into the menu on phones.
- Proposals and decisions: see `proposals/README.md` and `decisions/README.md`. Product page design: `proposals/product-page.md`, ADR 0005; the platform home and one header: ADR 0007.

## Product page hosting

- A Cloudflare Worker `breakeven` serves `_site/` as static assets (`wrangler.jsonc`), deployed by Workers Builds. There is no deploy workflow here.
- `breakeven.brignano.io` is public through a **hostname** Access application (Bypass / Everyone). `workers.dev` and PR previews stay behind the account-wide `Me` floor.
- **Never add a Worker-level bypass.** It would open every preview too.
- The Cloudflare steps are in `proposals/product-page.md`. Threads do them through the Cloudflare API (brignano/ai-tools fleet README, "Repos, settings and deploys"), but a new public hostname still needs Anthony's yes first.
