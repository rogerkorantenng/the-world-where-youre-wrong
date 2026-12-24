# The smallest change that would have told you: the rules

Written and committed before the search was run on any study.

## Apart
A changed study pulls the two worlds apart when both hold, for a card meaning any clear improvement:
- **Few false alarms.** Where it does nothing, no more than 50 of 1,000 hold up a card, for every explanation the changed study leaves in play, at its weakest, middle and strongest believable setting.
- **Few misses.** Where it works, at least 800 of 1,000 do, for every one of them at its middle setting.

These are the page's own cut-offs (`CUT.survives`, `CUT.sees`). How much it helps where it works: as much as the study saw, or half a standard deviation if it didn't say. The page shows that and lets the visitor change it.

## Changes it may try, and what each costs
Effort points are our judgement, fixed here. They set the order and are never shown as a measurement.

| Change | Points | Offered when |
|---|---|---|
| Name one result in advance | 1 | more than one was checked |
| Fix the end date | 1 | looked more than once |
| Hide who got it from the person judging | 1 | someone who knew judged it |
| Compare group with group | 1 | people came in classes or teams |
| Measure twice before starting, and use the second as "before" | 2 | picked for an extreme score, with a score as the result |
| Measure before as well as after | 2 | two groups, measured only after |
| Track down everyone who left | 2 | some left |
| Twice as many people | 2 | up to 5,000 a group |
| A similar group that doesn't get it | 3 | no similar group yet |
| Four times as many | 4 | up to 5,000 |
| Toss a coin for who gets it | 4 | not yet by chance (2 if there is already a similar group) |
| Ten times as many | 6 | up to 5,000 |

Never offered: fewer people, a different treatment, a different question.

It tries nothing at all first, then every single change and every pair (not two sizes, not two kinds of comparison), cheapest first. Ties: one change before two, then fewer people, then the order of this table. The first that passes is the answer. If none does, it tries nothing further and says plainly that no one or two realistic changes would be enough, and shows the best it found (most cards right among those with few false alarms, otherwise fewest false alarms).

"Measure twice" is run by dropping the drift back to normal: people are picked on the first score and compared from the second, so the bad day is already over. For two groups measured before and after, a head start cancels out in the simulator, because it is the same on both days.

## Does it name the right change?
Twelve made-up studies with one flaw each (some two), whose right answer follows from textbook reasoning and is fixed in `cases.json`, committed with this file. Mark: at least 10 of 12 exact. All are reported.

The true stories are run too. They have no answer key, so they are shown and not scored.

## Checks
- The winner is run again with a different seed: still apart in at least 11 of 12.
- No cheaper option passes (the search log is kept).
- In a browser on this laptop: under 5 seconds for studies of up to 300 people. Saved results for the true stories.
