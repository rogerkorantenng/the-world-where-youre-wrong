# Settings: Illinois workplace wellness

Written and committed before the engine was run on this case.

```json
{
  "study": {
    "n_per_group": 1452, "groups": "everyone_else", "assignment": "chosen",
    "entry": "everyone", "entry_percent": 100, "baseline": false,
    "outcome": "yes_no", "yes_percent": 3, "marking": "objective",
    "weeks": 33, "population": "adult", "dropout_percent": 0,
    "outcomes_tested": 1, "looks": 1, "classes_per_group": 0,
    "rival": "selection"
  },
  "seen": { "yes_percent": 9.2, "base_percent": 3.3 },
  "strengths": null,
  "effect": null,
  "seed": 1
}
```

## Why this outcome
The paper compares both methods on many outcomes (Table IV). We took "ran in the local race" because it is yes or no, it comes from published race results and not from a survey, and the authors' own text names it as one where the two methods clearly disagree. This choice was made from the paper, before any run.

## What each setting rests on
| Setting | Value | Rests on |
|---|---|---|
| n_per_group | 1452 | Counted in the authors' public data: 1,848 took part, 1,452 were offered it and did not. The form has one number for both groups, so we use the smaller |
| groups, assignment | everyone_else, chosen | Staff decided for themselves. The others are simply the rest of those offered it |
| entry | everyone | Nobody was picked for a low or high score |
| baseline | false | The simple comparison looks only at who ran afterwards. (Earlier races were on record; the authors used them to show the head start) |
| outcome, yes_percent | yes_no, 3 | 48 of 1,452 non-participants ran in 2017 (3.31%), rounded to a whole number as the form needs |
| marking | objective | Race results are published; staff were matched by name, age, sex and home town |
| weeks | 33 | **Judgement.** Screenings were in August and September 2016 and the race was in April 2017 |
| population | adult | University employees |
| dropout_percent | 0 | Race data exist for all 3,300 |
| outcomes_tested | 1 | **Judgement.** The claim as we tell it is about one outcome. The full study looked at 42 |
| looks, classes_per_group | 1, 0 | One race; staff joined one by one |
| rival | selection | Only a placeholder. Every rival is run |
| seen | 9.2 against 3.3 | 170 of 1,848 (9.20%) and 48 of 1,452 (3.31%). The paper's Table IV gives the same gap, 0.059 |
| strengths | default ranges | The units are people and ordinary SDs, so nothing is overridden |
| effect | default | The works world gets the size that was seen, by the app's own rule |

For reference only, not used as a setting: before the programme began, 290 of 1,848 (15.69%) later participants had run in 2014 to 2016, against 99 of 1,452 (6.82%). That measured head start is 0.48 SD.

## Output, unedited
Run 2026-12-24T16:58Z, engine code at commit 2439bd7, 1,000 runs per cell, seed 1.

Reported size a card must reach: 0.059 (share of people; 0.510 SD). True effect in the works world: 0.510 SD.

| Rival explanation | Nothing-world, weakest | middle | strongest | Works-world, middle | Status |
|---|---|---|---|---|---|
| selection | 0 | 0 | 275 | 1000 | might |
| confounding | 0 | 0 | 0 | 998 | cannot |
| maturation | 0 | 0 | 0 | 973 | cannot |
| regression_to_mean | cannot happen in this design | | | | blocked |
| unblinded_marking | cannot happen in this design | | | | blocked |
| dropout | cannot happen in this design | | | | blocked |
| many_outcomes | cannot happen in this design | | | | blocked |
| stopping_early | cannot happen in this design | | | | blocked |
| clustering | cannot happen in this design | | | | blocked |

## Added after seeing the output
Not settings. These runs show how much the result leans on two numbers. Selection only, 1,000 runs, seed 1.

| Head start (SD) | 0.40 | 0.45 | 0.48 | 0.50 | 0.51 | 0.55 | 0.60 | 0.75 |
|---|---|---|---|---|---|---|---|---|
| Fooled, "yes" at 3% (the setting) | 7 | 74 | 173 | 275 | 338 | 601 | 896 | 1000 |
| Fooled, "yes" at 3.31% (the exact share) | 30 | 151 | 308 | 432 | 492 | 774 | 958 | 1000 |

- 0.48 is the head start the authors' data show before the programme began.
- The form takes whole numbers, so 3.31% became 3%. That makes the counts lower than they should be.
- The true head start sits at the very top of the engine's default range (0.05 to 0.5). The range was not widened.
