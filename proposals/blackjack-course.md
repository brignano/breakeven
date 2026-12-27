# A paid blackjack course

Status: proposed · Issue: #67 (sales page: #68) · ADR: [0012](../decisions/0012-paid-course-free-tools.md)

## Why

The Daily table explains the hands you happen to meet that day, and Count cards teaches the first steps of counting. Someone who keeps hearing "you were supposed to hit" still has no way to learn the whole game in order, and nothing remembers what they get wrong.

## What it is

Ten short lessons on the same felt, paid once, opened right after payment.

| Part | Lessons |
|---|---|
| Know every move | How the house wins and which tables to skip · 12 to 16 (free to try) · Hands with an ace · When to double · When to split |
| Keep the count | Count at table speed · How many decks are left · When the count changes the move |
| Bring the right money | How much to bring, and how bad a bad night gets |
| Prove it | The last shoe: moves and count together |

A hand you get wrong goes to the back of the line, and is kept for next time until you get it right.

Playable preview: [wireframes](wireframes/README.md).

## What stays free

Everything on the site today: Daily table, Count cards (lessons and counter), Pot odds and Review hands. They keep working the same and stay MIT.

## How it works

```mermaid
flowchart LR
  A[Sales page<br>this repo] --> B[Gumroad checkout]
  B -->|key on the receipt| C[Key screen]
  C -->|checks the key| B
  C --> D[Lessons<br>private repo]
```

- **Payment.** Gumroad takes the money, handles sales tax and puts a key on each receipt. Nothing is stored here about buyers.
- **Getting in.** The course's Worker checks the key with Gumroad, turns away refunded ones, and sets a signed cookie, so a buyer enters it once in each browser. Lessons are only served with that cookie.
- **Address.** A second Worker answers `breakeven.brignano.io/course/*` in front of this site. This site's Worker stays static.
- **Progress** stays in the buyer's browser, like the rest of Breakeven.
- **Shared parts.** The course copies the felt, cards and odds from `site/table/` at a fixed commit, so a change here can't break a lesson.

## Limits

- It teaches. It has no tool for a live table, gives no picks and promises no winnings. [Gumroad](https://gumroad.com/prohibited) allows lessons on strategy, house edge and bankroll, and bans anything that decides the bet, promises a profit or sends people to a casino. So no casino links, either.
- A shared key works for whoever has it. Limiting browsers would lock out real buyers, so it waits until sharing is a problem.

## Order of work

1. This proposal and the preview (#67).
2. The ten lessons, private repo.
3. The key check and the Worker, private repo.
4. The sales page and links from the free tools (#68), last.

## Options passed over

- **Charging for something that's free today.** It would break the promise on the home page.
- **Paid lessons in this repo.** It's public, so anyone could read them.
- **Stripe directly.** Cheaper per sale, but sales tax and sending keys would be ours to run.
- **Video lessons.** Slower to make, and the table is what the free tools already do well.
