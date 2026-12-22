# 0008: The daily table grades moves, and the date picks the cards

Status: accepted
Date: 2026-12-22

## Context

#45 asks for a daily shoe that's the same for everyone, saved streaks and a result to share, with no account and no server. A blackjack game can score winnings or decisions, and the page needs colours (felt, wood, card stock) the design system doesn't have.

## Decision

- The Daily table is its own tool at `/table/`, in the header and on the home page (ADR 0007).
- It scores whether each move was right, never winnings. There is no betting.
- The visitor's local date seeds the shoe in the browser. There's no server, so there's no leaderboard, and a determined person could look ahead. That's fine for a practice game.
- Scores and streaks live in this browser only (`localStorage`). Clearing it, or changing device, starts again.
- The drawn table keeps its own colours and shapes in `site/table/felt.css`, the one file the literal-colour check skips and the design audit excepts line by line, until brignano/design#255 gives them a home.

## Consequences

- Any change to the shuffle or the rules changes the day's cards for everyone, so it needs a `RULES` bump in `table.mjs`, which restarts unfinished tables.
- Two people in different time zones get the same table for the same date, not at the same moment.
