# A daily table people come back to

Status: done · Issues: #45, #47 · ADR: [0008](../decisions/0008-daily-table-grades-moves.md)

## Why

Count cards has a trainer, but nothing brings you back: its streak was lost on refresh and every shoe is random. Blackjack practice is a daily habit if there's something new each day that you can compare with a friend.

## What it is

A page at `/table/`. Eight blackjack hands, the same starting cards for everyone that day. Each move is graded as you make it. After a wrong one the hand waits on an explanation for beginners. Two Hi-Lo count checks, if you turn them on. At the end: right moves, counts, the mistakes worth remembering, your streak, and a result to copy. A Practice switch deals random hands without end.

Tried first as a playable preview: [Breakeven daily table](https://claude.ai/artifact/UNPFV3FWXLeThP6BYuKiBV).

## How it works

- **The date picks the shoe.** The local date seeds the shuffle, so there's no server and it costs $0. Each hand starts at its own place in the shoe, so how you play one never changes what the next one starts with.
- **Shoes worth playing.** Of the shuffles a date can give, the first one is used where no hand is over before it starts and at least six make you think.
- **Graded by odds, not a lookup.** `blackjack.mjs` works out the value of every move, treating each draw as a fresh deck. The tests check all 280 cells of the published chart. Moves within a penny per dollar both count as right.
- **Kept in the browser.** The day's moves are saved as you make them, so a refresh picks up where you were. Nothing is sent anywhere.

- **Mistakes teach one rule.** The coach says what was wrong with your move, why the other is better, how often each wins (or loses, when they win about equally), and the rule of thumb for that spot. The tests check every rule and every comparison against the odds, for all hands of two or three cards.
- **The count quiz is off until you turn it on.** Someone learning the moves shouldn't be asked to count as well. A table already under way keeps the choice it started with.

## Limits we keep

- No betting, prizes or accounts.
- It's a practice game with its own cards. It never helps with a hand being played somewhere else.
- The count checks ask for the running count only. The true count stays in Count cards.

## Options passed over

- Scoring winnings: a lucky day would beat good play.
- A daily shoe inside the Trainer: counting alone gives you one thing to get right, and the page would hold three modes.
- A 3D table: a large download for a page that has to open fast on a phone.
