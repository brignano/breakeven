# Using Breakeven

The full guide. For a quick tour, see the [README](../README.md).

## Pot odds in your browser

[breakeven.brignano.io/pot-odds](https://breakeven.brignano.io/pot-odds/) works on a phone or a computer, with nothing to install.

- **Hold'em, Omaha or Omaha hi-lo.** Choose at the top. In Omaha you pick four cards, and your hand is always exactly two of them plus three from the table. In regular Omaha the best hand takes the whole pot. In hi-lo the best high hand and the best low hand split it, and the answer goes by your average share of the pot. A low needs five different cards, 8 or lower, with aces low ("eight or better"); if nobody has one, the high hand takes it all. No-limit and pot-limit have the same odds, so there's nothing to choose. Five-card Omaha isn't covered. Changing the game keeps the board, the amounts and your cards, except that Hold'em keeps only the first two.
- **Cards.** Tap cards in the deck to fill your hand, then the flop, turn and river. The bright slot is filled next. Tap a card on the table, or the same card in the deck, to take it back.
- **Pot, with their bet.** Everything in the middle, including the bet you're facing. It can't be less than your call.
- **You have to call.** What you would put in. Type 0 if it's free to stay in. **−** and **+** move an amount by the big blind (1 until you set it).
- **The answer.** **Call**, **Fold** or **Check**, how often you beat random hands, how often you need to, and what calling makes or loses on average. The mark on the bar is what you need.
- **Cards to come.** On the flop and turn, every card that could come next is tried. ✓ marks cards that put you ahead. ! marks cards that leave you 10 points worse off than a typical next card, or 5 points when that turns a call into a fold.

Your hand stays in your browser. **New hand** clears the cards and amounts.

The chance to win comes from 5,000 simulated hands against random cards, and ties split the pot. The answer uses the price alone. It doesn't count what you could win on later streets, or your read on the other players.

## Reviewing your hands in your browser

[breakeven.brignano.io/review](https://breakeven.brignano.io/review/) opens the hand histories PokerStars saves on your computer (see [where they are](#tracking-your-pokerstars-hands)). Close PokerStars first ([why](#playing-by-the-rules)). Hold'em hands only, in English.

- **Choose your folder** reads every `.txt` file in it and the folders inside. The folder is hidden on both systems. On Windows, paste its path into the box at the bottom of the window. On a Mac, press Command, Shift and G, then paste. **Choose files** opens just the ones you pick. Your browser may call this an upload, but nothing leaves your device.
- **Your bets** starts with the calls and folds worth a second look, costliest first ([what the checks mean](#what-the-checks-mean)). **Every bet** shows the rest. Tap a bet to open it in Pot odds.
- **Players** is everyone in that session, read from every hand you opened. *Plays a lot* means 28% of hands or more. *Bets a lot* or *bets hard* means at least 1.5 bets or raises per call after the flop.
- **Earlier session** and **Later session** appear when there's more than one. A break of six hours or more starts a new one.

Anything it couldn't use is listed at the bottom, with why. Closing the tab clears everything.

### What the checks mean

Every time you faced a bet, it compares how often you'd win with how often you needed to at that price.

| It says | Means |
|---|---|
| **Good call** or **Good fold** | Your call had the price, or your fold didn't |
| **This call cost too much** | Before the river you called without the price. The cards to come may still pay for it, so it's worth a look |
| **Folding gave up a good price** | You folded with enough chance to win against random hands. Players who bet usually hold better than random hands, so it's worth a look, not a mistake |
| **This river call cost too much** | On the river you called without the price. Nothing is left to come, so this one cost you |

## The Windows and Mac app

The app is every tool on the website in its own window, and it finds your PokerStars hands for you. [Download it here](https://breakeven.brignano.io/pot-odds/#download). It needs the internet, because the window opens the website.

Open it after you play. Review hands opens with your hands already in it.

- **The icon** is beside the clock on Windows (it may be behind the **^** arrow) and in the menu bar on a Mac. Click it to open the window. Closing the window leaves the icon there.
- **Change hands folder…** in its right-click menu is for hands you save somewhere it didn't find. **Change folder** on the page does the same.
- **Quit Breakeven** closes it completely.

### When PokerStars is open

Breakeven tells you PokerStars has opened, then closes itself, because [PokerStars' rules](#playing-by-the-rules) ban having it open. Open it again after you play.

**Stay open with PokerStars** in the menu changes that. It's off until you turn it on, and it warns you first: PokerStars could warn or restrict your account, and that risk is yours. Even then, Breakeven pauses and reads no hands until PokerStars closes.

## Tracking your PokerStars hands

PokerStars saves each hand to a text file once **Settings → Playing History → Hand History** is on:

- **Windows:** `%LOCALAPPDATA%\PokerStars\HandHistory\<your name>`
- **Mac:** `~/Library/Application Support/PokerStars/HandHistory/<your name>`

In some countries the folder name starts with PokerStars and a few more letters, such as PokerStars.UK. The app looks in all of these, and in the folder set in PokerStars' own settings. In your browser, you choose the folder yourself.

## Playing by the rules

Review hands, in your browser or the app, reads only finished hands from the files PokerStars itself writes, and the Pot odds page reads nothing but what you type and tap. The app checks whether PokerStars is running, by the names of the programs that are open, so it can close itself. Breakeven never reads the PokerStars window, its memory, or its logs, and it never looks at a hand while it's being played.

Close PokerStars before you open Breakeven, in your browser or the app. [PokerStars' rules for outside tools](https://cms.rationalcdn.com/v3/assets/blteecf9626d9a38b03/blt02c85850f029e8fb/tpt-reference-guide.pdf), updated in September 2026, ban tools that analyze hand histories or tell you what to do while its software is open. They go by whether PokerStars is running, not whether you're at a table, and they say players can be warned even when that part of a tool is switched off. Other poker sites ban advice during a hand (real-time assistance) and close accounts for it, so check their rules too.
