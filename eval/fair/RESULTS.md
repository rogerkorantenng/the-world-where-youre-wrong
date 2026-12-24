# An all-clear needs a fair comparison: results

Run by the rule in PASSMARKS.md, 24 December 2026. "Before" is commit 20d1116. Counts are out of 1,000, where the treatment does nothing and where it works.

## The three weak studies, each with a large change
| Study | Counts | Before | Now | Smallest change now |
|---|---|---|---|---|
| One class of 28, aged 8 to 11, nobody to compare with | 0 and 984 | all-clear | something else could: nobody to compare with | toss a coin |
| One class a side, chosen by a coin | 7 and 523 | all-clear | one class a side, nobody can tell | compare group with group, five classes a side |
| 40 office workers who chose, 40 who didn't | 0 and 958 | all-clear | something else could: chance didn't decide | toss a coin |

## Who keeps the all-clear
- True stories: the 1948 streptomycin trial, as before. No other story had one. Every saved smallest-change answer is the same.
- Listed papers: none of the four has one, as before.
- Randomised one by one, 30, 60, 100 and 300 a group, half a standard deviation: of 56 combinations of size, leavers, marking and results, 27 keep it, the same 27 as before. Nobody left and a test did the marking: all keep it. A tenth left and the marker didn’t know: all keep it when measured before and after, if the size of the change is given. If it isn’t, any clear improvement counts and none of these keeps it, as before.
- Whole classes of 28 chosen by chance, five, ten or twenty a side: all keep it, for a medium and a large change.
- Two classes a side: keeps it for a large change when pupils are compared one by one, not for a medium one. That comes from the counts, not from this rule.

## The twelve made-up studies
10 of 12 right, as before, with the same answers.

## The 23 later trials
13 of 23 match (`node eval/trials/again.mjs`). The first count, with the first rule, was 14. The combined run made it 15 and this rule takes away two studies that did hold up. We had seen all the cases by then, so neither later count is a fresh test.

## Sizes worked out from a paper's own averages: tried and removed
For a while, code worked out the size of the change when a paper's quoted sentence held two averages with their standard deviations. None of our 22 papers had such a sentence, so it had only been tried on test sentences.

We then tried it on one new paper, a randomised trial of 1,282 medical students (JMIR Medical Education, PMC12310184, CC BY 4.0). The sum was right and the quote was really in the paper, but the two averages were for one specialty, clinical medicine. The page gave its size, 1.41 standard deviations, for the whole study. The averages for everyone give 0.79. So we removed it. When the result is a score, the page no longer takes the size of the change from a paper: the visitor picks it.
