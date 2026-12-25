# Settings: Two neurologists

Written and committed before the engine was run on this case.

```json
{
  "study": {
    "n_per_group": 56,
    "groups": "similar_people",
    "assignment": "random_people",
    "entry": "everyone",
    "entry_percent": 100,
    "baseline": true,
    "outcome": "score",
    "yes_percent": 50,
    "marking": "judged_not_blind",
    "weeks": 104,
    "population": "adult",
    "dropout_percent": 0,
    "outcomes_tested": 1,
    "looks": 1,
    "classes_per_group": 0,
    "rival": "confounding"
  },
  "seen": null,
  "strengths": null,
  "effect": 0.5,
  "seed": 1
}
```

## What each setting rests on
| Setting | Rests on |
|---|---|
| n_per_group | 57 patients had plasma exchange and drugs; 56 had sham treatment. The smaller |
| assignment | random_people: "randomised" |
| baseline | true: scored on a disability scale at the start and every six months |
| marking | judged_not_blind: this is the doctor who knew who had what |
| weeks | 24 months, the last date in the abstract for the apparent benefit |
| dropout_percent | 0. The abstract gives no figure |
| outcomes_tested | 1. The trial had other measures and a third group; **judgement** to tell only this comparison |
| seen | Not given in the abstract, only "p < 0.05" |
| strengths | default ranges |
| effect | 0.5. **Judgement**, because no size was reported |

## Output, unedited
Run 2026-12-24T17:05Z, engine code at commit 8d8775a, 1,000 runs per cell, seed 1.

Reported size a card must reach: none given, so any clear improvement counts. True effect in the works world: 0.500 SD.

| Rival explanation | Nothing-world, weakest | middle | strongest | Works-world, middle | Status |
|---|---|---|---|---|---|
| unblinded_marking | 81 | 513 | 933 | 1000 | can |
| selection | 28 | 28 | 28 | 991 | cannot |
| maturation | 28 | 28 | 28 | 991 | cannot |
| confounding | 29 | 25 | 27 | 986 | cannot |
| regression_to_mean | cannot happen in this design | | | | blocked |
| dropout | cannot happen in this design | | | | blocked |
| many_outcomes | cannot happen in this design | | | | blocked |
| stopping_early | cannot happen in this design | | | | blocked |
| clustering | cannot happen in this design | | | | blocked |
