<div align="center">

<img src="assets/icon.png" width="96" height="96" alt="">

# Breakeven

**Know the math before you play.**

Breakeven is a free casino helper. Each tool does one job:<br>
**[Pot odds](https://breakeven.brignano.io/pot-odds/)** for Texas Hold'em and Omaha, **[Review hands](https://breakeven.brignano.io/review/)**, which finds the PokerStars bets worth a second look, the **[Daily table](https://breakeven.brignano.io/table/)**, a new blackjack challenge every day, and **[Count cards](https://breakeven.brignano.io/count/)**, three short lessons in blackjack card counting, with more on the way.<br>
Use them in your browser, or in the Windows and Mac app.<br>
[breakeven.brignano.io](https://breakeven.brignano.io)

[![Latest release](https://img.shields.io/github/v/release/brignano/breakeven?label=release)](https://github.com/brignano/breakeven/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/brignano/breakeven/total)](https://github.com/brignano/breakeven/releases)
[![Build](https://img.shields.io/github/actions/workflow/status/brignano/breakeven/build.yml?branch=main)](https://github.com/brignano/breakeven/actions/workflows/build.yml)
[![License: MIT](https://img.shields.io/github/license/brignano/breakeven)](LICENSE)

[**Download for Windows**](https://github.com/brignano/breakeven/releases/latest/download/Breakeven-windows.zip) · [**Download for Mac**](https://github.com/brignano/breakeven/releases/latest/download/Breakeven-mac.zip)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/calculator-dark.png">
  <img src="docs/images/calculator-light.png" width="760" alt="Pot odds with A♥K♥ on a Q♥7♥2♣ flop, facing 20 into 60: it says Call, because you win 72% of the time and need 25%, and marks the 15 cards that put you ahead">
</picture>

</div>

## Why Breakeven

- **A verdict, not a formula.** A big **Call** or **Fold**, how often you win, how often you need to, and what calling makes on average. It updates as you type.
- **The cards that help you, marked.** On the flop and turn, every card that could come next is checked. Cards that put you ahead get a ✓, and cards that hurt you get a !.
- **Review every session.** Open your PokerStars hand histories in the browser, or let the Windows and Mac app find them for you. It checks every bet you faced: calls that paid, calls that didn't, and folds worth a second look.
- **Know who you're up against.** See how everyone at your table plays, and what to do about it.
- **Private and free.** No account and no subscription. Your cards and hands stay on your device. It's open source under the MIT license.

## Download

The app puts every tool above in one window, and finds your PokerStars hands for you. It lives beside the clock on Windows and in the menu bar on a Mac. You don't need it: everything also works in your browser.

| | |
|---|---|
| **Windows** 10 and 11 | [Breakeven-windows.zip](https://github.com/brignano/breakeven/releases/latest/download/Breakeven-windows.zip). Unzip it and double-click `Breakeven.exe` |
| **Mac** (Apple Silicon, M1 and later) | [Breakeven-mac.zip](https://github.com/brignano/breakeven/releases/latest/download/Breakeven-mac.zip). Unzip it and drag `Breakeven` into Applications |

It needs the internet, because it opens the Breakeven website. New features show up without a new download. Version 1.0 replaces the older calculator app, which is still on the [releases page](https://github.com/brignano/breakeven/releases).

<details>
<summary><b>Your computer warns you the first time you open it?</b> That's expected. Here's how to open it.</summary>

The app isn't signed yet (signing costs money every year), so the first launch shows a warning. You only have to do this once.

- **Windows** shows "Windows protected your PC". Click **More info**, then **Run anyway**.
- **Mac** says the app "can't be opened". Open **System Settings → Privacy & Security**, scroll down, and click **Open Anyway**. On older macOS versions, right-click the app and choose **Open** instead.

Every release is built in public from this repository by GitHub Actions ([`build.yml`](.github/workflows/build.yml)), so you can check exactly what went into it.

</details>

## Pot odds in your browser

[breakeven.brignano.io/pot-odds](https://breakeven.brignano.io/pot-odds/) is the calculator at a poker table, on your phone or computer. Choose Hold'em, Omaha or Omaha hi-lo, tap your cards and the board in the deck, type the pot and what it costs to call, and it says **Call**, **Fold** or **Check** and why in one or two sentences. On the flop and turn it marks the cards that put you ahead (✓) and the ones that hurt you (!). Nothing is filled in for you, and your hand survives a refresh.

## Review your hands in your browser

[breakeven.brignano.io/review](https://breakeven.brignano.io/review/) reads your PokerStars hand histories on your device. Close PokerStars first, because [its rules](docs/usage.md#playing-by-the-rules) ban tools like this one while it's open. Then choose the folder PokerStars keeps them in (the page tells you where), or a few files. The [Windows and Mac app](#the-windows-and-mac-app) finds the folder for you.

- **Your bets** starts with the calls and folds worth a second look, costliest first, with what you paid and how often you'd win. **Every bet** shows the rest. Tap one to open it in Pot odds.
- **Players** says how everyone at your table plays and what to do about it, from every hand you opened that they were in. Under 20 hands is too early to tell.
- **Sessions** are split by any break of six hours or more.

Nothing is sent anywhere, and closing the tab clears it. **Show me an example** opens made-up hands.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/review-spots-dark.png">
  <img src="docs/images/review-spots-light.png" width="760" alt="Review hands: 10 bets worth a second look from 60 hands, each with your cards, what went wrong, how often you'd win and how often you needed to">
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/review-players-dark.png">
  <img src="docs/images/review-players-light.png" width="760" alt="The Players view: how each player plays, what to do about it, and bars for how many hands they play and raise">
</picture>

## The Windows and Mac app

Open Breakeven after you play. It finds the folder where PokerStars saves your hands and goes straight to your review, with nothing to choose. The other tools are in the same window.

- **Click the icon** to open the window. Closing the window leaves the icon there.
- **Right-click it** for the menu: **Change hands folder…** if you save your hands somewhere unusual, and **Quit Breakeven**.
- **It closes when PokerStars opens.** PokerStars' rules ban tools like this one while it's open. You can turn on **Stay open with PokerStars** in the menu, after a warning, and the risk is then yours. Even then it reads no hands until PokerStars closes.

**[Read the full guide →](docs/usage.md)**: every input, how the marked cards are worked out, and what each price check and player style means.

## Daily table (blackjack)

[breakeven.brignano.io/table](https://breakeven.brignano.io/table/) deals eight blackjack hands a day, and everyone starts with the same cards. It runs in your browser.

- **It explains your mistakes.** After a wrong move the hand waits while you read what was wrong with it, why the other move is better, how often each one wins, and one rule to remember. It's written for someone still learning. You're scored on your moves, not on luck.
- **Card counting is optional.** Turn on the quiz and it asks for the Hi-Lo count after hands 4 and 8.
- **A reason to come back.** Your streak, best streak and accuracy are kept in your browser, and you can copy your result to send to a friend.
- **Practice** deals as many random hands as you like, with the count shown or hidden.

There's no betting and no account, and your cards and moves stay on your device.

## Count cards (blackjack)

[breakeven.brignano.io/count](https://breakeven.brignano.io/count/) teaches you to count cards at the same table, in your browser. The Daily table is about which move to make. Counting tells you when to bet more.

- **Learn** is three short lessons. Say what each card is worth, keep the count as cards come faster, then decide when the count and the decks left make it worth betting more. A wrong answer shows you why.
- **Counter** is for home games. Tap **+1** (2 to 6), **0** (7 to 9) or **−1** (10 to ace) as each card lands. It shows the true count, the running count, the decks left and who the cards favor. Undo and New shoe are one tap each, and your count survives a refresh.

It's made for home games and practice. Many casinos, and some states, ban using a phone or any device to count at the table. Your cards and counts stay on your device.

## FAQ

**Is Pot odds allowed on PokerStars?**
Not while PokerStars is open. [Its rules](https://cms.rationalcdn.com/v3/assets/blteecf9626d9a38b03/blt02c85850f029e8fb/tpt-reference-guide.pdf) ban tools that analyze your hands or tell you what to do while its software is running, even if you aren't at a table, and it can warn players who have one open. Close PokerStars first, then use Pot odds or Review hands, in your browser or the app. The app closes itself when PokerStars opens, unless you tell it not to. Review hands only reads finished hands from the files PokerStars writes itself. Breakeven never reads the PokerStars window or memory, and never looks at a hand in progress. [More on playing by the rules](docs/usage.md#playing-by-the-rules).

**Can I use Count cards at a casino?**
It's made for home games and practice. Many casinos, and some states, ban using a phone or any device to count at the table.

**Is the Daily table gambling?**
No. There's no betting and nothing to win or buy. You're scored on whether each move was right, not on how the cards fell.

**Does it send my hands anywhere?**
No. Your cards, amounts, counts and moves stay on your device. Hand histories are read on your device, in your browser or the app, and kept only until you close it. The app needs the internet to open the website, but your hands never leave your computer. The website only counts visits, and that someone played the hand on the home page or went on from it, started or finished a Daily table, checked a count, got a Pot odds answer or reviewed their hands.

**Does Pot odds account for implied odds or reads?**
No. The verdict is pot odds against random hands. That's the honest baseline. Your read on the other players is still yours to add.

**Which games does it support?**
Pot odds covers Texas Hold'em and Omaha, in cash games and tournaments. Omaha means four cards, regular or hi-lo (eight or better), no-limit or pot-limit, not five-card. Review hands covers Hold'em only. Count cards and the Daily table cover blackjack, with the Hi-Lo count. Earlier releases were called Poker Helper.

## For developers

```bash
pip install pytest && pytest -q       # the old desktop app and the maths both share
node --test tests/*.test.mjs          # the web pages
```

### Design system

Colours, type and the mark follow [brignano/design](https://github.com/brignano/design) (tool tier). `assets/tokens.css` is a copy of that repo's `tokens.css` at the release named by `DESIGN_TOKENS` in `.github/workflows/build.yml`, and CI fails if the two drift. The old desktop app reads every colour from that file, in light or dark, so `breakeven.py` holds no hex of its own (a test checks). To move to a newer release, replace the file, bump `DESIGN_TOKENS`, and regenerate the icon with `pip install pillow && python3 scripts/make_icon.py`.

### Tray app

`desktop/` is the download since version 1.0 ([proposal](proposals/web-first.md), phase 4; [ADR 0011](decisions/0011-tray-app-in-tauri.md)). It's a small [Tauri](https://tauri.app) app: an icon whose window opens the live website, so new features don't need a new download.

- `src/main.rs` is the icon, the windows, and what happens when PokerStars opens. `hands.rs` finds and reads the hand history files. `pokerstars.rs` checks the names of the running programs. `settings.rs` remembers a folder you picked and whether to stay open.
- `capabilities/` says who may call the app. The website can list hand files, read one from that list, and open your computer's folder window. No other site can call anything.
- `ui/` holds the app's own pages: the messages about PokerStars and "You're offline".
- On the website, `window.breakevenApp` exists only inside the app. `site/review/review.mjs` uses it to load your hands.

You need [Rust](https://rustup.rs) and the [Tauri prerequisites](https://tauri.app/start/prerequisites/). `cargo run` in `desktop/` opens the app on the live website. To run the full check against your copy of the pages:

```bash
sh scripts/build-site.sh
(cd desktop && cargo test --features e2e && cargo build --features e2e)
node tests/desktop.mjs desktop/target/debug/breakeven
```

`breakeven.py` is the old desktop app. It's still tested, but no longer built for download.

### Releasing

In the Actions tab, open **build**, click **Run workflow**, and enter a version such as `v0.2.0`. You can also push a tag with that name. Write the notes first, for the people who use it, in `releases/<version>.md`: a release without them stops before it builds. Either way, GitHub Actions runs the tests, builds the tray app for Windows and Mac, runs it on both, and attaches both zips to a release with those notes. Every push to `main` also builds them, and you can download those builds from the Actions run.

### Product page

`site/` is the plain HTML and CSS behind [breakeven.brignano.io](https://breakeven.brignano.io), styled only from the design system. `scripts/build-site.sh` assembles it into `_site/` with the screenshots from `docs/images/`, and a Cloudflare Worker (see `wrangler.jsonc`) serves that. Run it locally with `sh scripts/build-site.sh && npx --yes serve _site`. It repeats the README's pitch and FAQ, so change both together.

- `index.html` is the home page: a blackjack hand to play, the tools by game, and the FAQ for every tool. The hand is in `home/`: its starting cards are fixed in `hands.mjs`, and the Daily table's odds and coach grade it. Old links to sections of the old one-page site (`/#download` and the like) are sent on to `/pot-odds/`.
- `pot-odds/` is Pot odds (below): the calculator, then the app's story and downloads. The screenshots open full screen with the design system's image viewer.
- `review/` is Review hands (below).
- `count/` is Count cards (below).
- `table/` is the Daily table (below).
- Every page carries the same header (Pot odds, Review hands, Daily table, Count cards, FAQ, Desktop app); only `aria-current` moves. `tests/site.test.mjs` checks that. Add a new tool to the header on every page and to the home page's tool list.
- `site.css` is shared by every page (fonts, the wordmark, the header's download, the footer). `design/` holds `@brignano/design` files copied unchanged at the release named by `SITE_DESIGN` in `.github/workflows/build.yml` (`tokens.css`, `components.css`, `product-page.css`, `image-viewer.mjs`), and CI checks them. The old desktop app's `assets/tokens.css` stays on its own pin (`DESIGN_TOKENS`).
- `visits.js` counts visits in the Google Analytics property every brignano.io site shares, on the public hostname only. Visits from the tray app show as `breakeven-app / app`. Three events follow the home page's hand: `home_first_move`, `home_to_table` and `home_to_poker`. Five say someone used a tool: `daily_table_start` and `daily_table_done` (once a day each), `count_checked`, `odds_checked` and `hands_reviewed` (`odds_checked` and `count_checked` once per page load, `hands_reviewed` each time you open hands, never for the example). None carries cards, amounts, names, moves or scores. The footer says so and links the opt-out.
- The home page, Review hands, Count cards and the Daily table share `docs/images/social-preview-home.png`, rendered from `scripts/og-home.html` at 1200x630 in dark mode. Pot odds has `social-preview.png`, rendered from `scripts/og-pot-odds.html` at 1280x640.

### Pot odds page

`site/pot-odds/` ([proposal](proposals/web-first.md), phase 2). `poker.mjs` is a port of the maths in `breakeven.py`, plus Omaha (website only) and the words the page shows, tested with `node --test tests/*.test.mjs`. `equity-worker.mjs` runs the simulations off the page's thread, and `pot-odds.mjs` is the page. It draws the cards and felt with the Daily table's `cards.mjs` and `felt.css`. A change to the maths goes in both `breakeven.py` and `poker.mjs` until `breakeven.py` is removed.

### Review hands page

`site/review/` ([proposal](proposals/web-first.md), phase 3). `hands.mjs` is a port of the hand history parser, price checks and player stats in `breakeven.py`, plus the words the page shows. `grade-worker.mjs` plays the hands out with the same runs and random numbers as Pot odds, so a bet opened there shows the same chance. `grader.mjs` puts each answer on the session it was asked for. `review.mjs` is the page. It keeps the result in `sessionStorage`, so you can open a bet in Pot odds and come back.

Both parsers are held to `tests/hands/expected.json`. After changing one, change the other and run `python3 tests/hands/expected.py`. The example hands come from `node scripts/make-example-hands.mjs`.

### Count cards page

`site/count/` is the first piece of Breakeven on the web ([proposal](proposals/web-first.md)). `hilo.mjs` holds the counting maths and `lessons.mjs` what the lessons ask and say ([proposal](proposals/count-lessons.md)); both are tested with `node --test tests/*.test.mjs`. `count.mjs` is the page. It uses the Daily table's `cards.mjs`, `felt.css` and `table.css`, so a change to those shows on both pages.

### Daily table page

`site/table/` ([proposal](proposals/daily-table.md)). `blackjack.mjs` holds the rules, the odds and the shoe picked from the date, tested against the published strategy chart with `node --test tests/*.test.mjs`. `coach.mjs` explains each move, `cards.mjs` draws and deals the cards, `days.mjs` keeps dates and streaks, and `table.mjs` is the page. `felt.css` holds the colours of the table itself, the only literal colours in `site/`. Changing the rules or the shuffle changes everyone's cards for the day: bump `RULES` in `table.mjs` with it.

### Docs

`docs/` holds what users read: the [guide](docs/usage.md) and its screenshots. Designs and specs live in [`proposals/`](proposals/README.md), and decisions in [`decisions/`](decisions/README.md), one ADR per decision.

The screenshots in `docs/images/` are the pages as the app shows them, with the example hands. `docs/images/social-preview.png` is the repository's link preview (Settings → Social preview).

## License

[MIT](LICENSE)
