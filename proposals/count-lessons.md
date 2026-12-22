# Teach counting at the table

Status: done · Issue: #54 · ADR: [0009](../decisions/0009-count-cards-teaches-at-the-table.md)

## Why

Count cards opened on three buttons and three numbers, and never said why you'd count. The Trainer behind it led with settings, and on a phone its answers were a long scroll below the card. Beside the Daily table it wasn't clear what the page was for.

## What it is

The Daily table is about which move to make; Count cards is about when to bet more. `/count/` now has two halves on the Daily table's felt and cards.

- **Learn**, three lessons: what each card is worth, keeping the count as cards come faster, and dividing by the decks left to see who the cards favor.
- **Counter**, the live count from #35, for home games.

Tried first as a playable preview: [Breakeven count cards](https://claude.ai/artifact/8PvfCvsDysoictWM9XBWLL).

## How it works

- `lessons.mjs` holds the questions and answers and is tested without a browser. Your edge uses the usual rule of thumb: the house starts about half a percent ahead, and each point of true count is worth about that much to you.
- Card drawing and dealing moved out of `table.mjs` into `cards.mjs`, used by both pages.
- The browser remembers finished lessons, the live count and which half you used last. Someone with a count already under way opens on the Counter.

## Options passed over

- One blackjack page: it would hold four modes, and someone learning the moves would meet counting too early.
- Removing the page: the Daily table's count quiz would have nothing that teaches it.
