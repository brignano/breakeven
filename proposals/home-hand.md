# The home page opens with a hand

Status: building
Issue: #72
ADR: [0012](../decisions/0012-home-opens-with-a-hand.md)

## Summary

A first-time visitor on a phone sees a blackjack hand and Hit, Stand, Double and
Split. One tap says whether the move was right and why. The hand plays out, and
the main button deals today's table. The tools are listed by game below.

## Approach

`site/home/` draws the hand with the Daily table's own cards, felt, odds and
coach, so there is one set of blackjack rules. Four starting hands are fixed and
the rest of the shoe is shuffled. `/table/#deal` skips the Daily table's first
screen. `tests/safari.mjs` plays all of it in Safari's engine on pull requests.

## Rejected

- **The day's own first hand on the home page.** It would give away a card
  everyone is graded on, and count as a start they didn't ask for.
- **A poker hand first.** Pot odds needs a pot and a bet explained before the
  first tap. Poker gets a link beside the headline, and taps on it are counted.
- **Keeping the cards and only moving the button.** There is still nothing to do.

## Cost

No running cost. Changes to the shared table files now touch a third page.
