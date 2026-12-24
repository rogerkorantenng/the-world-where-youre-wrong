# Messy-story test: results

**It failed.** By the marks fixed beforehand, we may not say our reader "beats a plain prompt". It asked a better follow-up question than the plain prompt did, but always asking "how many were there?" did clearly better than ours.

43 stories, paraphrased from public posts on Stack Exchange and Hacker News: 33 the form should hold, 10 it should turn away. Both arms were Claude Haiku, run through helper agents. Rules: `PASSMARKS.md`. Everything that was changed or rerun: `LOG.md`.

| Measure (33 stories unless noted) | Ours | Plain | Ours minus plain (95% interval) | Mark for ours alone | Mark against plain |
|---|---|---|---|---|---|
| (a) Stated fields read correctly | 27.1% | 28.7% | -1.6 (-12.4 to 9.5) | 80%: **fail** | above -5: **fail** |
| (b) Unstated fields left unstated | 66.2% | 48.9% | 17.3 (-2.3 to 36.4) | 80%: **fail** | 10 points better, above 0: **fail** |
| (c) Question: share of the best card change | 48.7% | 18.8% | 29.9 (13.3 to 46.0) | 70%: **fail** | 15 points better, above 0: **pass** |
| (d) Rightly turned away (10 stories) | 10 | 10 | | 75%: **pass** | |
| (d) Wrongly turned away | 11 of 33 | 15 of 33 | | at most 10%: **fail** | |
| (e) Both claims listed (13 stories) | 5 | 8 | | 70%: **fail** | |

**The question against simple rules**

| Asked | Share of best | Ours minus it (95% interval) |
|---|---|---|
| Ours | 48.7% | |
| Always "how many?" | 75.2% | -26.5 (-41.2 to -13.2) |
| Fixed list, first unstated item | 71.9% | -23.2 (-40.8 to -5.7) |
| Any open question at random | 49.8% | -1.1 (-19.5 to 17.4) |
| Plain arm's form, our engine's question | 14.9% | 33.8 (19.5 to 48.9) |

A second set of defaults for unstated fields gives the same order for the two simple rules, ours and plain.

## What went wrong
- **We turned away a third of the good stories.** 8 of the 11 were called "over time", mostly teams and classes that changed how they work. Each scores 0 on (a), (b) and (c).
- **The engine nearly always asks the same thing.** On the 22 stories we kept, it asked "how many?" 20 times. There ours scored 73.0% and always asking "how many?" 76.4%. So working out the question added nothing here.
- **We mark too little as said.** See the next table.
- **We miss second claims.** Of our 8 misses, 4 listed only one claim, 2 were stories we turned away, 1 named a different pair (S02), and 1 (S38) did give both but in words the gold's pattern did not match; it stays a miss. Plain found more, but also gave 9 of the 20 one-claim stories two or more (ours: 1).

## Added after seeing outputs, not pass marks
| | Ours | Plain |
|---|---|---|
| (a) split: value right, whether or not it was marked as said (this half was planned) | 62.0% | 51.9% |
| (a) split: marked as said | 28.7% | 28.7% |
| 14 stories both arms kept: (a) | 39.4% | 50.0% |
| 14 stories both arms kept: (b) | 96.6% | 89.7% |
| 14 stories both arms kept: (c) | 70.8% | 31.4% |

When ours keeps a story it seldom passes a guess off as something said. But those 14 are the easier stories, picked by the arms themselves, so this is a clue and not a result.

## Limits
- **One kind of AI did nearly everything.** Claude wrote the paraphrases, the gold forms, both prompts and the scoring. No person checked the gold.
- **One reader for the gold**, so there is no measure of how far two careful readers would agree. 266 of 528 fields were skipped as forced, not applicable or doubtful.
- **The "said" rule drives (a).** The gold counts a field as said if it follows from ordinary meaning (a manager's own opinion means "judged, not blind"). Our prompt wants words that show it, and otherwise an empty quote. The plain prompt was not told the gold's rule either. Part of (a) is this disagreement and not misreading.
- **(c) uses our own engine as the judge.** It shows agreement with the engine, not that a question is truly the best one.
- **"How many?" was added as a yardstick** after the gold was ranked, before any output was opened. The fixed list was in the pass marks from the start, and it beats ours too.
- **The plain prompt could be better.** It does not say that loosely told stories are welcome, and ours does. Plain turned away 13 good stories as having no result.
- **Paraphrases, not the original posts**, and mostly classrooms and software teams. Selection was by one AI, partly from short extracts.
- **Helper agents, not the live API**: up to 8 stories at a time instead of one, no enforced answer format, one run per story. Three runs were restarted after connection failures; none had written anything.
- **Small sample.** (d) and (e) rest on 10 and 13 stories.

Any fix to the prompt or the engine needs a new test on new stories. These 43 are used up.

Rerun the scoring: `node eval/score.mjs`
