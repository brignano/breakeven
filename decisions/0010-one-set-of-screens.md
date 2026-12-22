# 0010: The website and the desktop app share one set of screens

Status: accepted
Date: 2026-12-22

## Context

The desktop calculator looks like a settings form next to the website's card table, and Tkinter can't easily draw the table. ADR 0006 already moves every tool to the web and shrinks the download to a tray icon with no window. Restyling the Tkinter window would be thrown away. Anthony chose to build the new look once, for both (#37).

## Decision

- Each tool is built once, as a web page. Pot odds comes first, at the Daily table's felt (#56).
- The download still becomes a tray icon, as in ADR 0006, but it is no longer windowless: the icon opens those same screens in the app's own window. The app adds what a browser can't do, such as following the PokerStars hand history folder. ADR 0006's other decisions stand.
- The manual outs buttons are dropped on the web: outs are counted from the cards.
- `breakeven.py` stays as it is until the web covers session review.

## Consequences

- One look and one set of tests per tool, and the calculator works on a phone.
- The poker maths lives in both Python and JavaScript until the desktop app is replaced, so a fix goes in both.
- How the app hosts the screens (which web view, and how it is packaged) still needs trying on Windows and Mac, and its own ADR.
