# 0011: The tray app is built with Tauri and opens the live website

Status: accepted
Date: 2026-12-22

## Context

The download becomes a tray icon that opens the website's screens in its own window and reads the PokerStars hand history folder (ADR 0006, ADR 0010, #61). It needs a language, a web view and a package. The same small app was built three ways and run on GitHub's Windows Server 2025 and Mac machines ([run 1](https://github.com/brignano/breakeven/actions/runs/51138558289), [run 2](https://github.com/brignano/breakeven/actions/runs/51139697544)). Each one had to show an icon, open Review hands, read a hand file, refuse a file outside the folder, notice a new hand, and keep running when its window closes.

| | Tauri 2.13 (Rust) | Wails 3.1 (Go) | pywebview 6.2 + pystray 0.19 (Python) |
|---|---|---|---|
| Windows download | 3.1 MB | 6.3 MB | 20.2 MB |
| Live website in the window | works | loads, but the app can't reach the page | works |
| Pages packed inside the app | works | works, once Wails' own script is added to the page | not tested properly: the trial opened the wrong address |
| New hand reaches the page | works | works with packed pages only | works |
| Keeps running when its window closes | works | works with packed pages | not tested properly: the trial hid the window itself |
| Memory with the live page open | 133 MB | about 155 MB | 201 MB |
| Limits which site can call the app | built in, by address | by hand, from the message's origin | none |
| Mac | works the same: 3.1 MB, live website and packed pages, 302 MB of memory (counted differently from Windows, so not comparable) | not run: cancelled in GitHub's Mac queue | not run: cancelled in GitHub's Mac queue |

All three use the web view the computer already has: WebView2 on Windows and WebKit on a Mac.

## Decision

- **Tauri 2, in Rust.** Its tray icon, closing to the tray and single running copy are all built in or official. It's the smallest download, and it can allow one website to call a short list of commands and refuse every other site. The build gets a test for the refusal, because the trials didn't try another site.
- **The window opens `https://breakeven.brignano.io`, not a copy packed inside the app.** The website changes most weeks. Every new download of an unsigned app means another security warning (ADR 0001), and the app has no automatic updates.
- **The page can list and read hand history files, and ask the app to look again or to open the computer's own folder window.** Only the player picks a folder there. The page never sends or sees where the folder is, and nothing it can call writes to a hand file. The commands answer only pages at `https://breakeven.brignano.io`.
- **Packaging stays as it is:** one unsigned `.exe` and one `.app`, zipped, under the same names (ADR 0001, ADR 0002).

Rejected:

- **Wails:** it holds back everything the app sends to a page until Wails' own script has loaded there. Packed pages can include that script, but every page of the public website would have to carry it too.
- **Python:** the largest download, any page in the window can call the app, and pystray's last release was in 2023. Keeping `breakeven.py`'s language matters little, because the parsing already lives in the page.
- **Electron**, not tried: it packs a whole browser into the download, for one icon and one window.
- **The paired localhost bridge to the browser.** This replaces that part of ADR 0006. The bridge needs pairing and a browser permission prompt. The app's own window needs neither.

## Consequences

- The app needs the internet, and shows its own "You're offline" page without it. The website's copy that says the app makes no network connections has to change when the app ships. Hands still never leave the computer.
- A mistake on the website reaches the app at once. What the page can touch is limited to the commands above.
- The page must work with older copies of the app, so it checks what the app offers before using it.
- The repo gains Rust code. CI builds it in about four minutes on Windows.
- GitHub's machines aren't a player's computer. A real Windows PC, a Mac and a real PokerStars folder get tried before the first release.
