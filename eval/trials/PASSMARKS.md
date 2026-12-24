# First results later checked by a fair trial: the rules

Written and committed before any case was picked, read or run. The list in `frame.json` had been fetched and only its first few titles seen.

## The question
Someone tries something on one group, sees an improvement, and reports it. Later a randomised trial tests the same thing. When our simulator looks only at the first study, does it say the result could tell the two worlds apart, and does that go with what the trial found?

## Which cases
1. **The list.** All 92 trials in `frame.json`: open-access papers in Europe PMC, 2012 to June 2026, with "randomised" or "randomized" and "trial" in the title, not a protocol, whose introduction mentions an uncontrolled or single-arm pilot (exact query in the file). Nobody added or removed a trial.
2. **Every one is screened, in order.** A case is kept if all of these hold:
   - a. The introduction points to an earlier study of the same treatment, and that study had one group measured before and after, with nobody to compare with. If it cites several, take the first one cited that meets c and d.
   - b. The trial compares the treatment with not having it: usual care, a waiting list, a placebo, a sham, or an attention control. Trials against another active treatment, or of an added part, are out.
   - c. The first study can be read in full, free. An abstract is enough only if it gives everything in "Settings" that is not marked optional.
   - d. The first study reports a numerical outcome (score or yes/no) that got better, by its own test at p < 0.05 or an interval that excludes no change.
   - e. The trial reports the same outcome, or a different scale of the same thing, with a between-group result.
   - f. At least four people in the first study.
3. Every trial left out is logged with the rule that failed. If two trials test the same first study, the earlier trial is used.

## Which outcome
The first study's named primary outcome if it improved; otherwise the improved outcome named first in its abstract. In the trial, the same outcome at the end of treatment, or at its primary time point if it names one.

## Settings, taken from the first study only
| Setting | Rule |
|---|---|
| groups, assignment, baseline | one, none, true |
| n_per_group | people analysed on the outcome |
| entry | extreme_scores if people had to score past a cut-off on this same outcome, or a scale of the same thing, to get in. Otherwise everyone |
| entry_percent | the share who qualified if the paper gives it, otherwise 25 |
| outcome, yes_percent | as reported; for yes/no, the share before |
| marking | objective for instruments, tests and people's own answers; judged_not_blind if staff rated them |
| weeks | first measurement to the one used |
| population | recovering if they had an illness, injury or condition being treated. Otherwise by age |
| dropout_percent | share who started and were not analysed |
| outcomes_tested | outcomes tested before against after, at most 20 |
| looks, classes_per_group | 1, 0 |
| seen | score: (after minus before) / SD before, sign turned so that better is positive. If no SD is given, from the paper's own effect size, or t / sqrt(n) x sqrt(0.4). Yes/no: shares before and after |

Everything else is the app's own default: its ranges of strength, 1,000 runs, seed 1. Effect in the second world: the size seen. Nothing in the engine is changed for this test.

## What the app says
Taken from the headline rule the page uses (`judge` in `verdict.js`), at the middle setting, for the explanation shown first.
- **Could tell**: `survives` or `leans`.
- **Couldn't tell**: everything else (`either`, `unclear`, `depends`, `misses`, `no_test`).

## What the trial found
- **Held up**: the between-group difference favours the treatment, with p < 0.05 or a 95% interval that excludes no difference, on that outcome.
- **Didn't hold up**: anything else.

## What counts
| | Trial: held up | Trial: didn't |
|---|---|---|
| App: could tell | hit | miss |
| App: couldn't tell | miss | hit |

Counting "couldn't tell" as a miss when the treatment worked is harsh, because "can't tell" is not "doesn't work". We count it anyway, so that an app that always says "can't tell" gets no free marks.

1. **Main mark**: hits on at least 70% of cases, and more hits than always giving the same answer (whichever single answer does best).
2. **Second mark**: the count of cards up in the world where it does nothing, at the middle setting, ranks cases that didn't hold up above cases that did: area under the curve at least 0.65.
3. Reported with no mark: the size first seen against the size the trial found, in SD.

If 1 fails we do not say the app predicts which results hold up. The page then shows the cases as what they are: how often a good first result met a fair test and what happened. All cases are shown either way, misses included.

Fewer than 12 cases is still reported, with the number.

## Who does it
One AI helper screens each trial and copies the figures with the sentence they came from. A second one, not told the first one's figures, reads every kept case again. Differences are settled from the source and logged. Settings are committed before the run.

## Two points made clear, 24 December, before any case was accepted, seen by the build lead or run
1. "The headline rule the page uses" includes the page's correction: `misses` becomes `survives` when at least 500 of 1,000 see any clear improvement where it works. A card here needs an improvement as big as the one seen, which luck alone misses about half the time even when the effect is real. Without the correction the answer would be a coin flip.
2. For yes/no outcomes the shares are of the good result, so if fewer relapses is better, the share who did not relapse.

## Settling two readers, written 24 December before any case was run
1. A case is in only if both readers say it fits. If the first was unsure and the second says it fits, it is in. If either names a rule that fails, it is out and logged with that rule.
2. A case the second reader calls unsure, but fitting, is in.
3. Where figures differ, the source decides. If the source can be read both ways: `entry_percent` is 25 unless the paper gives the share scoring past the cut-off; the first study is taken at the end of treatment, as the trial is; dropout is people who started and were not analysed on this outcome.
4. If the trial gives no test of this treatment alone against going without it, the result is "didn't hold up", as "anything else" says above.
5. Every change from the first reader's figures is listed in `cases.json` under `settled`.

## The cases, committed 24 December before any was run
23 of the 92 trials are in. Two readers agreed on 24. Trials 46 and 75 test the same first study, so 46, the later trial, is out by rule 3. `cases.json` lists every figure where the readers differed and what was settled. `left-out.json` gives one reason for each of the other 69.

Where a paper gives only how many people it turned away and why, that isn't "the share scoring past the cut-off", so `entry_percent` is 25 (cases 17, 64 and 69). `yes_percent` is filled in as 50 for scores, where the simulator doesn't use it.
