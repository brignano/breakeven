# Breakeven goes web first, with a tray companion

Status: building · Issue: #37 · Phase 1: #35 · Phase 2: #56 · ADR: [0006](../decisions/0006-web-first-tray-companion.md)

## Why

Breakeven started as one desktop app. It is becoming a casino helper with more tools, and a new download for every tool doesn't scale. A page also works on a phone. Anthony's direction (2026-12-20): every tool runs in the browser with manual entry and nothing pre-filled. The download shrinks to a tray companion that only connects the browser to things on your computer, such as PokerStars hand history files.

## How it works

```mermaid
flowchart LR
  U[You] --> W[Breakeven web app<br/>breakeven.brignano.io]
  W -- "manual entry, no install" --> T[Count cards · Pot odds · Trainer]
  W -- "optional: localhost bridge, paired" --> C[Tray companion<br/>Windows / Mac]
  C -- "reads, never writes" --> F[(Hand history files)]
```

- **Static and local.** Static files on the existing `breakeven` Worker, with no accounts and no backend, so it costs $0. Settings and counts stay in the browser (localStorage). Pages make no network requests with your data.
- **One header.** Each tool gets its own path (`/count/`, `/pot-odds/`) under one shared site-header, and the home page lists every tool. (This replaced the app-shell sidebar first planned here: ADR 0007, #39.)
- **Tray bridge (phase 4).** The companion listens on `127.0.0.1` only, answers only `https://breakeven.brignano.io`, pairs once with a 6-digit code, and serves read-only data. Chrome and Edge ask before a public site can reach a local address (Local Network Access), so the page explains that prompt first.
- **Folder picker before the tray.** Chrome and Edge can read a folder you pick (File System Access API). Other browsers get a one-time upload.

## Phases

1. Count cards on the web (#35): the shell, Live count and Trainer. Done.
2. Pot odds on the web (#56): the calculator and its tests ported to JS at the green table, with Monte Carlo in a Web Worker. Done, from [this preview](https://claude.ai/artifact/TmA8QkjbgYty4ydjQnEmn4).
3. Session review and players in the browser, from a folder picker or upload. Wireframe first.
4. Tray companion. An ADR on the language comes first (Go recommended over Python plus a tray dependency).
5. Replace the Tkinter app: the download opens the web tools' own screens in its own window (ADR [0010](../decisions/0010-one-set-of-screens.md)).

## Limits we keep

- Breakeven never reads casino or poker-client windows, screens or sites. It only reads hand history files the client already wrote, after hands finish.
- Poker sites ban real-time assistance. Check PokerStars' rules before anything live ships in phase 4.
- Counting cards with a device is banned at many casino tables. Count cards says it's for home games and practice.
