# 0009: Count cards teaches at the Daily table's felt

Status: accepted
Date: 2026-12-22

## Context

#54: Count cards was a bare counter with a settings-heavy trainer, drawn differently from the Daily table, and it wasn't clear why both pages exist.

## Decision

- Two pages with one job each: the Daily table teaches which move to make, Count cards teaches when to bet more. The home page and header list them in that order.
- Count cards opens on three lessons. The live counter stays as the second half. The old Trainer, with its watch mode, speed and deck choices, is removed.
- Both pages draw the table from the same files (`site/table/cards.mjs`, `felt.css`, `table.css`).

## Consequences

- A change to the shared table files shows on both pages, so check both.
- Trainer streaks saved by the old page are no longer shown.
