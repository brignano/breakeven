# 0012: The home page opens with a hand to play

Status: accepted
Date: 2026-12-28

## Context

The home page listed the tools (ADR 0007). On a phone its first screen was a paragraph and part of a list, and its only solid button downloaded an app for Windows and Mac. Nothing there could be done right away (#72).

## Decision

- `/` opens with one blackjack hand on the Daily table's felt, graded by the Daily table's own odds and coach. It plays out to the end, and the main button then deals today's table.
- The starting hands are fixed, so they never give away the day's cards. Every later card is a fair shuffle, so a right move can still lose, and the page says so.
- The tools become a list by game under the hand, with a link to poker beside the headline. This replaces ADR 0007's card per tool. Its one header stays.
- The desktop app's button is secondary, and moves into the menu on phones.
- `tests/safari.mjs` plays the hand in WebKit, Safari's engine, on every pull request.

## Consequences

- Poker players see blackjack first. `home_to_poker` counts how many go looking for poker, next to `home_first_move` and `home_to_table`. Look again after two months: many poker taps would mean opening with a poker hand.
- A change to the shared table files now touches the home page too.
