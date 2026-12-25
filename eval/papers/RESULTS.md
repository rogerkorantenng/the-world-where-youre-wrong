# Reading published studies: results

**Newer:** the wording changed again on 25 December and was tested on 24 new papers. See `eval/papers2/RESULTS.md`. Everything below is about the earlier wordings.

## The second wording

One run, 24 December 2026, by the second set of marks in `PASSMARKS.md`. All 22 papers went through the running server and the live API. Nothing was rerun or edited, and the server never needed its retry.

| | Result | Mark | |
|---|---|---|---|
| Forms right | 9 of 15 | 11 | **not passed** |
| Rightly turned away | 6 of 7 | 5 | pass |
| Settled facts that came with a quote from the paper | 92 of 118 | none | |

A form counts as right only if every fact the key settles is right. Counted afterwards, with no mark set for it: 118 of 124 single facts were right on the 14 forms it filled in.

**The seven misses**
- 1132, English speaking lessons: compared with "everyone else". The key says a similar group.
- 1015, the chatbot app for student nurses: the same mistake, and the students' ages were read as 12 to 17. The key says adults.
- 637 and 948: one result tested. The key says several.
- 546, peer tutoring for nursing students: 0 weeks. The key says 4 to 15. The first run missed this too.
- 1942, a national survey comparing town and country: turned away. The first run did the same.
- 874, people with severe social withdrawal against others: run, though the key says to turn it away. The first run did the same.

None of the misses is about the lines we changed. The two runs also differ in how the model was reached (helper agents then, the live API now), so we can't say whether the wording made it worse or the answers simply vary from run to run.

## The earlier wording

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

`node eval/papers/score.mjs out` prints every line of this run, and `node eval/papers/score.mjs` the one at the top.

## After this test: the instructions changed
Later on 24 December we changed three lines of the paper instructions, so **the numbers in this section belong to the wording before that** (commit a57f9ec). The new wording has its own score at the top.
- **Who judged the result.** People rating their own pain, mood or skill, knowing what they had, now count as "someone who knew". Before, their own answers counted as objective. The answer key leaves this open for every paper that used people's own ratings, so it doesn't favour either wording.
- **Picked at a bad moment.** People recruited during a flare-up or a crisis now count as picked for an unusual result.
- **The retelling** is asked for in words, not characters.

We also stopped refusing a reading because its one-line retelling was too long. That check had turned down good readings of real papers twice in 11 live requests.
