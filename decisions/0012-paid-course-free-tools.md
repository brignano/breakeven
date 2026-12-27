# 0012: The tools stay free, and the paid course lives in a private repo

Status: proposed
Date: 2026-12-27

## Context

#67: Breakeven has always been free and open source. A paid blackjack course needs lessons that people can't read for free, and this repo is public.

## Decision

- Every tool on the site today stays free and MIT. Only new lessons are paid.
- Paid lessons, and the code that checks a buyer's key, live in a private repo with their own Worker on `breakeven.brignano.io/course/*`. This repo holds only the sales page and the links to it.
- Gumroad sells the course. It's paid once, with a key and no account.
- The course teaches. It never decides a bet, promises a profit or links to a casino.

## Consequences

- The course copies the shared table files, so a fix to the odds has to be made in both places.
- "Free" on the site has to mean the tools, not everything, once the sales page ships (#68).
- Buyers depend on Gumroad to get in on a new browser. If it goes away, keys need another check.
