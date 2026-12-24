# Settings: Streptomycin 1948

Written and committed before the engine was run on this case.

```json
{
  "study": {
    "n_per_group": 52,
    "groups": "similar_people",
    "assignment": "random_people",
    "entry": "everyone",
    "entry_percent": 100,
    "baseline": false,
    "outcome": "yes_no",
    "yes_percent": 71,
    "marking": "objective",
    "weeks": 26,
    "population": "recovering",
    "dropout_percent": 0,
    "outcomes_tested": 1,
    "looks": 1,
    "classes_per_group": 0,
    "rival": "confounding"
  },
  "seen": {
    "yes_percent": 92.7,
    "base_percent": 71.2
  },
  "strengths": null,
  "effect": null,
  "seed": 1
}
```

## What each setting rests on
| Setting | Rests on |
|---|---|
| n_per_group | 55 patients had streptomycin and 52 had bed rest alone. The smaller |
| assignment | random_people: random numbers in sealed envelopes |
| outcome, yes_percent | "Yes" means alive after six months. 15 of 52 died with bed rest, so 71.2% lived, rounded to 71 |
| marking | objective: deaths |
| weeks | Six months |
| population | **Judgement.** Ill patients who may improve or worsen by themselves |
| dropout_percent | 0. The source gives deaths out of everyone who started |
| seen | 4 of 55 died with streptomycin, so 92.7% lived |
| strengths | default ranges |
| effect | the app's own rule: the size seen |

## Output, unedited
Run 2026-12-24T17:05Z, engine code at commit 2439bd7, 1,000 runs per cell, seed 1.

Reported size a card must reach: 0.215 (share of people; 0.895 SD). True effect in the works world: 0.895 SD.

| Rival explanation | Nothing-world, weakest | middle | strongest | Works-world, middle | Status |
|---|---|---|---|---|---|
| selection | 4 | 4 | 4 | 456 | cannot |
| confounding | 5 | 3 | 5 | 470 | cannot |
| maturation | 3 | 0 | 0 | 36 | cannot |
| regression_to_mean | cannot happen in this design | | | | blocked |
| unblinded_marking | cannot happen in this design | | | | blocked |
| dropout | cannot happen in this design | | | | blocked |
| many_outcomes | cannot happen in this design | | | | blocked |
| stopping_early | cannot happen in this design | | | | blocked |
| clustering | cannot happen in this design | | | | blocked |
