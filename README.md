<div align="center">

<img src="assets/icon.png" width="96" height="96" alt="">

# Breakeven

**Know the math before you play.**

Breakeven is a free casino helper. Each tool does one job:<br>
**[Pot odds](https://breakeven.brignano.io/pot-odds/)** for Texas Hold'em and Omaha (in your browser, plus a Windows and Mac app for Hold'em), **[Review hands](https://breakeven.brignano.io/review/)**, which finds the PokerStars bets worth a second look (in your browser), the **[Daily table](https://breakeven.brignano.io/table/)**, a new blackjack challenge every day (in your browser), and **[Count cards](https://breakeven.brignano.io/count/)**, three short lessons in blackjack card counting (in your browser), with more on the way.<br>
[breakeven.brignano.io](https://breakeven.brignano.io)

[![Latest release](https://img.shields.io/github/v/release/brignano/breakeven?label=release)](https://github.com/brignano/breakeven/releases/latest)
[![Downloads](https://img.shields.io/github/downloads/brignano/breakeven/total)](https://github.com/brignano/breakeven/releases)
[![Build](https://img.shields.io/github/actions/workflow/status/brignano/breakeven/build.yml?branch=main)](https://github.com/brignano/breakeven/actions/workflows/build.yml)
[![License: MIT](https://img.shields.io/github/license/brignano/breakeven)](LICENSE)

[**Download for Windows**](https://github.com/brignano/breakeven/releases/latest/download/Breakeven-windows.zip) · [**Download for Mac**](https://github.com/brignano/breakeven/releases/latest/download/Breakeven-mac.zip)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/calculator-dark.png">
  <img src="docs/images/calculator-light.png" width="560" alt="Breakeven with A♥K♥ on a Q♥7♥2♣ flop, facing 20 into 60: a green CALL verdict at 74% equity against 25% needed, with the 15 outs highlighted green in the deck">
</picture>

</div>

## Why Breakeven

- **A verdict, not a formula.** A big **✓ CALL** or **✕ FOLD** with your equity, the equity you need and the EV of calling. It updates as you type. There's no button to press.
- **Your outs and the danger cards, in colour.** On the flop and turn, every card that could come next is checked. Cards that put you ahead turn green, and cards that help your opponents turn red. It counts your outs for you.
- **Review every session.** Open your PokerStars hand histories in the browser, or let the desktop app pick them up on its own. It grades every spot where you faced a bet: calls that paid, calls that didn't, and folds worth a second look.
- **Know who you're up against.** See how loose, tight, passive or aggressive everyone at your table plays, with what that usually means for you.
- **Private and free.** No account, no subscription, no internet connection. It's open source under the MIT license.

## Download

| | |
|---|---|
| **Windows** | [Breakeven-windows.zip](https://github.com/brignano/breakeven/releases/latest/download/Breakeven-windows.zip). Unzip it and double-click `Breakeven.exe` |
| **Mac** (Apple Silicon, M1 and later) | [Breakeven-mac.zip](https://github.com/brignano/breakeven/releases/latest/download/Breakeven-mac.zip). Unzip it and drag `Breakeven` into Applications |

Nothing else to install. Older versions are on the [releases page](https://github.com/brignano/breakeven/releases).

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

[breakeven.brignano.io/review](https://breakeven.brignano.io/review/) reads your PokerStars hand histories on your device. Close PokerStars first, because [its rules](docs/usage.md#playing-by-the-rules) ban tools like this one while it's open. Then choose the folder PokerStars keeps them in (the page tells you where), or a few files.

- **Your bets** starts with the calls and folds worth a second look, costliest first, with what you paid and how often you'd win. **Every bet** shows the rest. Tap one to open it in Pot odds.
- **Players** says how everyone at your table plays and what to do about it, from every hand you opened that they were in. Under 20 hands is too early to tell.
- **Sessions** are split by any break of six hours or more.

Nothing is sent anywhere, and closing the tab clears it. **Show me an example** opens made-up hands.

## The desktop calculator

1. Type the **pot** (including the bet you're facing) and what it costs **to call**.
2. Click your two cards in the deck, then the flop, turn and river as they come. Cards are optional, and the pot odds work without them.
3. Set how many **opponents** are still in the hand.

That's it. Breakeven shows the **pot odds** and the **equity you need**, then runs 5,000 simulated hands to find **your equity**. On the flop and turn it marks every **✓ out** and **▼ danger card** in the deck. Point at any card to see your chance to win if it comes.

The **+BB / −BB** buttons step amounts a big blind at a time, and **New hand** posts the blinds and clears the cards. The window scales to any size and follows your system's light or dark mode.

## Review sessions in the desktop app

Open Breakeven after you play, once PokerStars is closed ([why](docs/usage.md#playing-by-the-rules)). It finds PokerStars' hand history folder on its own and shows what you played: *Tracking PokerStars · 42 hands this session*. Click **Review session**.

**Your spots** lists every time you faced a bet and checks the price you paid. Select a row to load that exact spot into the calculator.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/review-spots-dark.png">
  <img src="docs/images/review-spots-light.png" width="760" alt="The Your spots tab: one row per spot facing a bet, with the street, cards, call and pot, the equity needed, your equity, what you did, and a price check such as call paid, good fold or called short">
</picture>

**Players** shows how everyone at your table plays, read from every hand of theirs in your history.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/images/review-players-dark.png">
  <img src="docs/images/review-players-light.png" width="760" alt="The Players tab: each opponent's hands, how often they play and raise, their aggression, a style such as loose-aggressive, and what that usually means">
</picture>

You can also open any hand history file, or paste a hand copied from PokerStars.

**[Read the full guide →](docs/usage.md)**: every input, how outs and danger cards are worked out, and what each price check and player stat means.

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
Not while PokerStars is open. [Its rules](https://cms.rationalcdn.com/v3/assets/blteecf9626d9a38b03/blt02c85850f029e8fb/tpt-reference-guide.pdf) ban tools that analyze your hands or tell you what to do while its software is running, even if you aren't at a table, and it can warn players who have one open. Close PokerStars first, then use Pot odds, Review hands or the desktop app. Review hands and the desktop app only read finished hands from the files PokerStars writes itself. They never read the PokerStars window or memory, and never look at a hand in progress. [More on playing by the rules](docs/usage.md#playing-by-the-rules).

**Can I use Count cards at a casino?**
It's made for home games and practice. Many casinos, and some states, ban using a phone or any device to count at the table.

**Is the Daily table gambling?**
No. There's no betting and nothing to win or buy. You're scored on whether each move was right, not on how the cards fell.

**Does it send my hands anywhere?**
No. Your cards, amounts, counts and moves stay on your device, and the Pot odds app makes no network connections at all. Hand histories you open are read in your browser, and kept only until you close the tab. The website only counts visits, and that someone played the hand on the home page or went on from it, started or finished a Daily table, checked a count, got a Pot odds answer or reviewed their hands.

**Does Pot odds account for implied odds or reads?**
No. The verdict is pot odds against random hands. That's the honest baseline. Your read on the other players is still yours to add.

**Which games does it support?**
Pot odds covers Texas Hold'em and Omaha, in cash games and tournaments. Omaha means four cards, regular or hi-lo (eight or better), no-limit or pot-limit, not five-card. Review hands and the desktop app cover Hold'em only. Count cards and the Daily table cover blackjack, with the Hi-Lo count. Earlier releases were called Poker Helper.

## For developers

The app is one Python file and uses only the standard library (Tkinter).

```bash
python3 breakeven.py
```

```bash
pip install pytest && pytest -q
```

### Design system

Colours, type and the mark follow [brignano/design](https://github.com/brignano/design) (tool tier). `assets/tokens.css` is a copy of that repo's `tokens.css` at the release named by `DESIGN_TOKENS` in `.github/workflows/build.yml`, and CI fails if the two drift. The app reads every colour from that file, in light or dark, so `breakeven.py` holds no hex of its own (a test checks). To move to a newer release, replace the file, bump `DESIGN_TOKENS`, and regenerate the icon with `pip install pillow && python3 scripts/make_icon.py`.

### Tray app

`desktop/` is the download from the next release on ([proposal](proposals/web-first.md), phase 4; [ADR 0011](decisions/0011-tray-app-in-tauri.md)). It's a small [Tauri](https://tauri.app) app: an icon whose window opens the live website, so new features don't need a new download.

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

In the Actions tab, open **build**, click **Run workflow**, and enter a version such as `v0.2.0`. You can also push a tag with that name. Either way, GitHub Actions runs the tests, builds the tray app for Windows and Mac, runs it on both, and attaches both zips to a release. Every push to `main` also builds them, and you can download those builds from the Actions run.

### Product page

`site/` is the plain HTML and CSS behind [breakeven.brignano.io](https://breakeven.brignano.io), styled only from the design system. `scripts/build-site.sh` assembles it into `_site/` with the screenshots from `docs/images/`, and a Cloudflare Worker (see `wrangler.jsonc`) serves that. Run it locally with `sh scripts/build-site.sh && npx --yes serve _site`. It repeats the README's pitch and FAQ, so change both together.

- `index.html` is the home page: a blackjack hand to play, the tools by game, and the FAQ for every tool. The hand is in `home/`: its starting cards are fixed in `hands.mjs`, and the Daily table's odds and coach grade it. Old links to sections of the old one-page site (`/#download` and the like) are sent on to `/pot-odds/`.
- `pot-odds/` is Pot odds (below): the calculator, then the desktop app's story and downloads. The app's screenshots open full screen with the design system's image viewer.
- `review/` is Review hands (below).
- `count/` is Count cards (below).
- `table/` is the Daily table (below).
- Every page carries the same header (Pot odds, Review hands, Daily table, Count cards, FAQ, Desktop app); only `aria-current` moves. `tests/site.test.mjs` checks that. Add a new tool to the header on every page and to the home page's tool list.
- `site.css` is shared by every page (fonts, the wordmark, the header's download, the footer). `design/` holds `@brignano/design` files copied unchanged at the release named by `SITE_DESIGN` in `.github/workflows/build.yml` (`tokens.css`, `components.css`, `product-page.css`, `image-viewer.mjs`), and CI checks them. The desktop app's `assets/tokens.css` stays on its own pin (`DESIGN_TOKENS`).
- `visits.js` counts visits in the Google Analytics property every brignano.io site shares, on the public hostname only. Three events follow the home page's hand: `home_first_move`, `home_to_table` and `home_to_poker`. Five say someone used a tool: `daily_table_start` and `daily_table_done` (once a day each), `count_checked`, `odds_checked` and `hands_reviewed` (`odds_checked` and `count_checked` once per page load, `hands_reviewed` each time you open hands, never for the example). None carries cards, amounts, names, moves or scores. The footer says so and links the opt-out.
- The home page, Review hands, Count cards and the Daily table share `docs/images/social-preview-home.png`, rendered from `scripts/og-home.html` at 1200x630 in dark mode. Pot odds keeps `social-preview.png`.

### Pot odds page

`site/pot-odds/` ([proposal](proposals/web-first.md), phase 2). `poker.mjs` is a port of the maths in `breakeven.py`, plus Omaha (website only) and the words the page shows, tested with `node --test tests/*.test.mjs`. `equity-worker.mjs` runs the simulations off the page's thread, and `pot-odds.mjs` is the page. It draws the cards and felt with the Daily table's `cards.mjs` and `felt.css`. A change to the maths goes in both `breakeven.py` and `poker.mjs` until the desktop app is replaced.

### Review hands page

`site/review/` ([proposal](proposals/web-first.md), phase 3). `hands.mjs` is a port of the hand history parser, price checks and player stats in `breakeven.py`, plus the words the page shows. `grade-worker.mjs` plays the hands out with the same runs and random numbers as Pot odds, so a bet opened there shows the same chance. `grader.mjs` puts each answer on the session it was asked for. `review.mjs` is the page. It keeps the result in `sessionStorage`, so you can open a bet in Pot odds and come back.

Both parsers are held to `tests/hands/expected.json`. After changing one, change the other and run `python3 tests/hands/expected.py`. The example hands come from `node scripts/make-example-hands.mjs`.

### Count cards page

`site/count/` is the first piece of Breakeven on the web ([proposal](proposals/web-first.md)). `hilo.mjs` holds the counting maths and `lessons.mjs` what the lessons ask and say ([proposal](proposals/count-lessons.md)); both are tested with `node --test tests/*.test.mjs`. `count.mjs` is the page. It uses the Daily table's `cards.mjs`, `felt.css` and `table.css`, so a change to those shows on both pages.

### Daily table page

`site/table/` ([proposal](proposals/daily-table.md)). `blackjack.mjs` holds the rules, the odds and the shoe picked from the date, tested against the published strategy chart with `node --test tests/*.test.mjs`. `coach.mjs` explains each move, `cards.mjs` draws and deals the cards, `days.mjs` keeps dates and streaks, and `table.mjs` is the page. `felt.css` holds the colours of the table itself, the only literal colours in `site/`. Changing the rules or the shuffle changes everyone's cards for the day: bump `RULES` in `table.mjs` with it.

### Docs

`docs/` holds what users read: the [guide](docs/usage.md) and its screenshots. Designs and specs live in [`proposals/`](proposals/README.md), and decisions in [`decisions/`](decisions/README.md), one ADR per decision.

The screenshots in `docs/images/` are real captures of the app on sample hands. `docs/images/social-preview.png` is the repository's link preview (Settings → Social preview).

## License

[MIT](LICENSE)
