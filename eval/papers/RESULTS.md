# Reading published studies: results

First run, 24 December 2026, by the marks in `PASSMARKS.md`. Nothing was rerun, repaired or edited.

| | Result | Mark | |
|---|---|---|---|
| Forms right | 12 of 15 | 11 | pass |
| Rightly turned away | 6 of 7 | 5 | pass |
| Settled facts that came with a quote from the paper | 85 of 109, on the 13 papers it kept | none | |

**The four misses**
- 1178, a comparison of two kinds of pain relief: turned away because patients were matched one to one. The key says the form can hold it.
- 1942, a national survey comparing town and country: turned away because nothing was given to anyone. The key says the form can hold it.
- 546, peer tutoring for nursing students: 0 weeks. The key says 4 to 15.
- 874, people with severe social withdrawal against others: run, though the key says to turn it away.

**The earlier check.** A shorter prompt without quotes got 14 of 15 on the same papers. This one is stricter about what it accepts, and two of its three wrong forms are papers it turned away.

**Limits**
- 22 papers, one journal (F1000Research), mostly teaching and health.
- They are not new: the same papers and the same answer key were used for the first check, and this prompt was written by someone who had seen those results.
- An AI wrote the answer key. No person has checked it.
- Nine of the 15 were posted before the end of the model's training data, so it may have seen them.
- Helper agents, four or five papers each in turn, and not the live API.
- The papers were picked because they fit. When we went through 93 recent papers from this journal, 87 did not fit the form.

`node eval/papers/score.mjs` prints every line above.

## After this test: the instructions changed
Later on 24 December we changed three lines of the paper instructions, so **the numbers above belong to the wording before that** (commit 3d4119a). We haven't scored the new wording.
- **Who judged the result.** People rating their own pain, mood or skill, knowing what they had, now count as "someone who knew". Before, their own answers counted as objective. The answer key leaves this open for every paper that used people's own ratings, so it doesn't favour either wording.
- **Picked at a bad moment.** People recruited during a flare-up or a crisis now count as picked for an unusual result.
- **The retelling** is asked for in words, not characters.

We also stopped refusing a reading because its one-line retelling was too long. That check had turned down good readings of real papers twice in 11 live requests.
