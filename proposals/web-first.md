# Breakeven goes web first, with a tray companion

Status: building · Issue: #37 · Phase 1: #35 · Phase 2: #56 · Phase 3: #59 · Phase 4: #61 · ADRs: [0006](../decisions/0006-web-first-tray-companion.md), [0010](../decisions/0010-one-set-of-screens.md), [0011](../decisions/0011-tray-app-in-tauri.md)

## Why

Breakeven started as one desktop app. It is becoming a casino helper with more tools, and a new download for every tool doesn't scale. A page also works on a phone. Anthony's direction (2026-12-20): every tool runs in the browser with manual entry and nothing pre-filled. The download shrinks to a tray icon that opens the same screens in its own window (2026-12-22, ADR 0010) and connects them to things on your computer, such as PokerStars hand history files.

## How it works

```mermaid
flowchart LR
  U[You] --> W[Breakeven web app<br/>breakeven.brignano.io]
  W -- "manual entry, no install" --> T[Count cards · Pot odds · Trainer]
  C[Tray app<br/>Windows / Mac] -- "opens in its own window" --> W
  C -- "reads, never writes" --> F[(Hand history files)]
```

- **Static and local.** Static files on the existing `breakeven` Worker, with no accounts and no backend, so it costs $0. Settings and counts stay in the browser (localStorage). Pages make no network requests with your data.
- **One header.** Each tool gets its own path (`/count/`, `/pot-odds/`) under one shared site-header, and the home page lists every tool. (This replaced the app-shell sidebar first planned here: ADR 0007, #39.)
- **Tray app (phase 4).** An icon beside the clock (menu bar on a Mac), built with Tauri. Its window opens the live website, and only that website can ask it for hand history files (ADR 0011). This replaces the paired localhost bridge first planned here.
- **Finding the hands.** The app looks in the places PokerStars normally uses, then for the folder set in PokerStars' own settings file. It asks only when neither has hands, and remembers the answer.
- **While PokerStars is open,** Breakeven closes itself unless the player turned on "Stay open with PokerStars", because [PokerStars' rules](https://cms.rationalcdn.com/v3/assets/blteecf9626d9a38b03/blt02c85850f029e8fb/tpt-reference-guide.pdf) ban hand analysis tools while its software runs. The setting is off at first and behind a warning, and it only keeps the icon: no hand is graded until PokerStars closes. The app checks the list of running programs, never PokerStars' window.
- **Folder choice before the tray.** You choose the hand history folder or some files each time, with the browser's ordinary folder input, which works in Chrome, Edge, Firefox and Safari. Chrome's newer folder picker (File System Access API), planned here first, could have remembered the folder, but it [refuses](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/chrome/browser/file_system_access/chrome_file_system_access_permission_context.cc) everything inside `%LOCALAPPDATA%` and `~/Library`, which is where PokerStars keeps hands (#59). Remembering and following the folder is the tray app's job.

## Phases

1. Count cards on the web (#35): the shell, Live count and Trainer. Done.
2. Pot odds on the web (#56): the calculator and its tests ported to JS at the green table, with Monte Carlo in a Web Worker. Done, from [this preview](https://claude.ai/artifact/TmA8QkjbgYty4ydjQnEmn4).
3. Review hands on the web (#59): the bets worth a second look and the players, from a folder or files you choose. Done, from the same preview.
4. Tray app (#61): as above, from [this wireframe](https://claude.ai/artifact/Q3VX9wWeZVC4GeroKJ7U3L).
5. Retire the Tkinter app once the tray app covers it.

## Limits we keep

- Breakeven never reads casino or poker-client windows, screens or sites. It only reads hand history files the client already wrote, after hands finish.
- Poker sites ban real-time assistance. PokerStars' rules (September 2026) go further and ban analyzing hand histories while its software is open, so the tray app closes then, or pauses if the player chose to keep it open.
- Counting cards with a device is banned at many casino tables. Count cards says it's for home games and practice.
