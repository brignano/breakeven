# Using Breakeven

The full guide. For a quick tour, see the [README](../README.md).

## Pot odds in your browser

[breakeven.brignano.io/pot-odds](https://breakeven.brignano.io/pot-odds/) works on a phone or a computer, with nothing to install.

- **Hold'em, Omaha or Omaha hi-lo.** Choose at the top. In Omaha you pick four cards, and your hand is always exactly two of them plus three from the table. In regular Omaha the best hand takes the whole pot. In hi-lo the best high hand and the best low hand split it, and the answer goes by your average share of the pot. A low needs five different cards, 8 or lower, with aces low ("eight or better"); if nobody has one, the high hand takes it all. No-limit and pot-limit have the same odds, so there's nothing to choose. Five-card Omaha isn't covered. Changing the game keeps the board, the amounts and your cards, except that Hold'em keeps only the first two.
- **Cards.** Tap cards in the deck to fill your hand, then the flop, turn and river. The bright slot is filled next. Tap a card on the table, or the same card in the deck, to take it back.
- **Pot, with their bet.** Everything in the middle, including the bet you're facing. It can't be less than your call.
- **You have to call.** What you would put in. Type 0 if it's free to stay in. **−** and **+** move an amount by the big blind (1 until you set it).
- **The answer.** **Call**, **Fold** or **Check**, how often you beat random hands, how often you need to, and what calling makes or loses on average. The mark on the bar is what you need.
- **Cards to come.** On the flop and turn, ✓ marks cards that put you ahead and ! marks cards that hurt you, by the same rules as the desktop app's outs and danger cards.

Your hand stays in your browser. **New hand** clears the cards and amounts. 
## Reviewing your hands in your browser

[breakeven.brignano.io/review](https://breakeven.brignano.io/review/) opens the hand histories PokerStars saves on your computer (see [where they are](#tracking-your-pokerstars-hands)). Close PokerStars first ([why](#playing-by-the-rules)). Hold'em hands only, in English.

- **Choose your folder** reads every `.txt` file in it and the folders inside. The folder is hidden on both systems. On Windows, paste its path into the box at the bottom of the window. On a Mac, press Command, Shift and G, then paste. **Choose files** opens just the ones you pick. Your browser may call this an upload, but nothing leaves your device.
- **Your bets** uses the same [price checks](#your-spots) as the desktop app, in plainer words. *Folding gave up a good price* and *This call cost too much* are worth a look. *This river call cost too much* is a plain mistake, because no cards were left to come. The costliest come first. Tap a bet to open it in Pot odds.
- **Players** is everyone in that session, read from every hand you opened. *Plays a lot* means 28% of hands or more. *Bets a lot* or *bets hard* means at least 1.5 bets or raises per call after the flop.
- **Earlier session** and **Later session** appear when there's more than one. A break of six hours or more starts a new one.

Anything it couldn't use is listed at the bottom, with why. Closing the tab clears everything.

The rest of this guide is about the desktop app.

## The desktop calculator

| Input | Meaning |
|---|---|
| Pot | Type everything in the middle, **including the bet you're facing** |
| To call | Type what you would put in |
| Blinds | Small and big blind (1 / 2 to start). **+BB** and **−BB** under the pot and to call step them a big blind at a time, and the amounts are shown in big blinds too. **New hand** puts both blinds in the pot, sets to call to the big blind and clears the cards |
| Your cards | Optional. Click cards in the deck to fill your hand, then the flop, turn and river in order. The outlined blue slot is filled next. Click a slot, or the card again, to take it back |
| Opponents | Use **−** and **+** to set how many players are still in the hand |
| Outs | Counted for you on the flop and turn (see below). Before that, or to override the count, use **−** and **+** or a preset: flush draw (9), open-ended straight draw (8), gutshot (4) |

The window opens at a size that fits your screen. Drag it bigger or smaller, or maximize it, and the cards and text scale with it. The results update as you go. There is no button to press. A big banner shows **✓ CALL** (green) or **✕ FOLD** (red), with a bar comparing your equity to the tick that marks the equity you need.

It follows your system's light or dark mode. To pick one yourself, start it with `BREAKEVEN_THEME=light` or `BREAKEVEN_THEME=dark`.

### What you get back

- **Your outs and the danger cards, highlighted**: on the flop and turn, the app tries every card that could come next. Cards that put you ahead are filled green and marked **✓**, and cards that help but not enough get a green edge and a **+**. Cards that help your opponents are filled red and marked **▼**: ones that leave you 10 points worse off than a typical next card, or 5 points when that turns a call into a fold (the third flush card, the card that fills a straight). Every card is measured against a typical next card, not against your chance right now, so a blank turn that just uses up one of your draws isn't flagged. Point at a card to see your chance to win if it comes, next to the chance after a typical card. The ✓ cards are your outs, and the app counts them for you.
- **Pot odds** and the **equity you need** to break even: call ÷ (pot + call).
- **Outs**: the exact chance of hitting on the next card and by the river.
- **Equity**: your chance to win at showdown. It runs 5,000 simulated hands against random opponent hands, and ties split the pot. In the calculator, the same cards and number of opponents always give the same equity and the same marked cards.
- **A verdict** (CALL or FOLD) and the EV of calling.

The verdict uses pot odds alone. It doesn't count implied odds (what you could win on later streets) or your read on the other players' ranges.

## Tracking your PokerStars hands

Start Breakeven after you play, once PokerStars is closed ([why](#playing-by-the-rules)). PokerStars saves each hand to a text file, and Breakeven picks those files up from where PokerStars keeps them:

- **Windows:** `%LOCALAPPDATA%\PokerStars\HandHistory\<your name>`
- **Mac:** `~/Library/Application Support/PokerStars/HandHistory/<your name>`

The line under the title shows what it has: *Tracking PokerStars · 42 hands this session · 3,180 in your history*. Hands from the 12 hours before you opened the app count as this session. If it says the folder wasn't found, turn on **Settings → Playing History → Hand History** in PokerStars. To use a different folder, start Breakeven with `BREAKEVEN_HAND_HISTORY=/path/to/folder`.

Click **Review session** to see the session's hands. You can also use **Open file…** for any hand history file, or copy a hand from PokerStars and click **Paste hand**.

Only Hold'em hands are read.

### Your spots

Every spot where you faced a bet: the street, your cards and the board, the call and the pot, the equity you needed, your equity, and what you did. Each spot gets a price check:

| Check | Means |
|---|---|
| **✓ call paid** / **✓ good fold** | Your call had the price, or your fold didn't |
| **▲ called short** | Before the river you called without the price. The cards to come may still pay for it, so it's worth a look |
| **▲ fold had the price** | You folded with enough equity against random hands. Players who bet usually hold better than random hands, so it's worth a look, not a mistake |
| **✕ called short** | On the river you called without the price. Nothing is left to come, so this one cost you |

Select a row to load that spot into the calculator: the pot, the call, the blinds, the players left, your cards and the board.

### Players

Everyone you played with this session, read from every hand of theirs in your history:

| Column | Means |
|---|---|
| **Plays** | Share of hands they put money in by choice. Posting a blind doesn't count |
| **Raises** | Share of hands they raised before the flop |
| **Aggression** | Bets and raises per call after the flop. Above 1.5 counts as aggressive |
| **Style** | Tight or loose (playing at least 28% of hands is loose), and passive or aggressive, with what that usually means for you |

Under 20 hands, the numbers are mostly noise, so the player is greyed out and marked *Not enough hands*. Only hands you were dealt into are counted, and nothing leaves your computer.

## Playing by the rules

Review hands and the desktop app read only finished hands from the files PokerStars itself writes, and the Pot odds page reads nothing but what you type and tap. Breakeven never reads the PokerStars window, its memory, or its logs, and it never looks at a hand while it's being played.

Close PokerStars before you open Breakeven. [PokerStars' rules for outside tools](https://cms.rationalcdn.com/v3/assets/blteecf9626d9a38b03/blt02c85850f029e8fb/tpt-reference-guide.pdf), updated in September 2026, ban tools that analyze hand histories or tell you what to do while its software is open. They go by whether PokerStars is running, not whether you're at a table, and they say players can be warned even when that part of a tool is switched off. Other poker sites ban advice during a hand (real-time assistance) and close accounts for it, so check their rules too.
