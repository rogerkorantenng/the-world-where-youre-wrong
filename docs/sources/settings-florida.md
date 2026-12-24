# Settings: Florida

**Not blind.** Florida was run several times while the case was being prepared, before this file existed. Its strength range for regression to the mean was committed after a first look at counts for values from 0.6 to 0.95. The ranges and what they rest on are in florida.md.

```json
{
  "study": {
    "n_per_group": 100,
    "groups": "one",
    "assignment": "none",
    "entry": "extreme_scores",
    "entry_percent": 6,
    "baseline": true,
    "outcome": "score",
    "yes_percent": 50,
    "marking": "objective",
    "weeks": 52,
    "population": "age8_11",
    "dropout_percent": 0,
    "outcomes_tested": 1,
    "looks": 1,
    "classes_per_group": 0,
    "rival": "regression_to_mean"
  },
  "seen": {
    "sd": 0.345
  },
  "strengths": {
    "regression_to_mean": {
      "low": 0.9,
      "mid": 0.84,
      "high": 0.77
    },
    "maturation": {
      "low": 0,
      "mid": 0.07,
      "high": 0.14
    }
  },
  "effect": 0.2,
  "seed": 1
}
```

The effect, 0.20, is the first-year gain between schools in Figlio, Holden and Ozek 2018 (section 7), not a guess.

## Output, unedited
Run 2026-12-24T17:08Z, engine code at commit 2439bd7, 1,000 runs per cell, seed 1.

Reported size a card must reach: 0.345 (SD). True effect in the works world: 0.200 SD.

| Rival explanation | Nothing-world, weakest | middle | strongest | Works-world, middle | Status |
|---|---|---|---|---|---|
| regression_to_mean | 0 | 331 | 956 | 1000 | might |
| confounding | 0 | 66 | 994 | 958 | might |
| maturation | 0 | 0 | 1 | 115 | cannot |
| selection | cannot happen in this design | | | | blocked |
| unblinded_marking | cannot happen in this design | | | | blocked |
| dropout | cannot happen in this design | | | | blocked |
| many_outcomes | cannot happen in this design | | | | blocked |
| stopping_early | cannot happen in this design | | | | blocked |
| clustering | cannot happen in this design | | | | blocked |
