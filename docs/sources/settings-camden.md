# Settings: Camden

Written and committed before the engine was run on this case.

```json
{
  "study": {
    "n_per_group": 393, "groups": "one", "assignment": "none",
    "entry": "extreme_scores", "entry_percent": 5, "baseline": true,
    "outcome": "yes_no", "yes_percent": 90, "marking": "objective",
    "weeks": 26, "population": "recovering", "dropout_percent": 2,
    "outcomes_tested": 1, "looks": 1, "classes_per_group": 0,
    "rival": "regression_to_mean"
  },
  "seen": { "yes_percent": 37.7, "base_percent": 0 },
  "strengths": null,
  "effect": 0.5,
  "seed": 1
}
```

"Yes" means: no stay in hospital for six months.

## What each setting rests on
| Setting | Value | Rests on |
|---|---|---|
| n_per_group | 393 | Patients given the programme and analysed |
| groups | one | The before-and-after comparison the paper itself reports and warns about |
| entry, entry_percent | extreme_scores, 5 | Everyone had been in hospital in the six months before. **5 is our judgement** and the lowest the form allows; the paper does not say what share of the city these patients were |
| baseline | true | Hospital records before and after |
| yes_percent | 90 | The paper says ordinary Camden adults averaged "less than 0.1" stays in six months. So at least 90% had none. We use 90 |
| marking | objective | Hospital discharge records |
| weeks | 26 | 180 days |
| population | recovering | **Judgement.** All had just left hospital |
| dropout_percent | 2 | 400 were assigned and 393 analysed |
| outcomes_tested, looks | 1, 1 | One main outcome, one date |
| rival | regression_to_mean | Only a placeholder. Every rival is run |
| seen | 37.7 against 0 | 62.3% were back in hospital within 180 days, so 37.7% were not. Before, all had been in hospital, so 0% |
| strengths | default ranges | **The default for regression to the mean was made for school tests.** We found no figure in the paper for how steady hospital use is from one half-year to the next, so we leave it and say so |
| effect | 0.5 | **Judgement.** The app's usual rule turns "seen" into SDs, but from a starting point of 0% that number has no meaning. This changes only the works-world column |
