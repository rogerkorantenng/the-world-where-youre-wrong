# Settings: Chocolate diet

Written and committed before the engine was run on this case.

```json
{
  "study": {
    "n_per_group": 5,
    "groups": "similar_people",
    "assignment": "random_people",
    "entry": "everyone",
    "entry_percent": 100,
    "baseline": true,
    "outcome": "score",
    "yes_percent": 50,
    "marking": "objective",
    "weeks": 3,
    "population": "adult",
    "dropout_percent": 6,
    "outcomes_tested": 18,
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
| n_per_group | 15 people in three diet groups, so about 5 each. We compare the two groups in the headline: low-carb with chocolate, and low-carb alone |
| assignment | random_people: "randomly assigned the subjects to one of three diet groups" |
| baseline | true: weighed every morning, with questionnaires and blood tests at the start and the end |
| marking | objective: weight and blood tests. **Judgement:** sleep and well-being were self-reported |
| dropout_percent | 1 of 16 people was dropped, 6% |
| outcomes_tested | "18 different measurements" |
| seen | Not given. "10 percent faster" is not a size we can turn into SDs, so any clear improvement counts |
| strengths | default ranges |
| effect | 0.5. **Judgement:** a middling real effect, because no size was reported |

## Output, unedited
Run 2026-12-24T17:05Z, engine code at commit 2439bd7, 1,000 runs per cell, seed 1.

Reported size a card must reach: none given, so any clear improvement counts. True effect in the works world: 0.500 SD.

| Rival explanation | Nothing-world, weakest | middle | strongest | Works-world, middle | Status |
|---|---|---|---|---|---|
| many_outcomes | 121 | 209 | 303 | 733 | can |
| confounding | 29 | 28 | 29 | 196 | cannot |
| selection | 22 | 22 | 22 | 183 | cannot |
| maturation | 22 | 22 | 22 | 183 | cannot |
| dropout | 22 | 22 | 22 | 183 | cannot |
| regression_to_mean | cannot happen in this design | | | | blocked |
| unblinded_marking | cannot happen in this design | | | | blocked |
| stopping_early | cannot happen in this design | | | | blocked |
| clustering | cannot happen in this design | | | | blocked |
