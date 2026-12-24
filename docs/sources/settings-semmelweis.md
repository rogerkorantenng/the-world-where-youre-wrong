# Settings: Semmelweis

**Not blind.** The engine was run on these same values before this file was written (confounding 0/0/197, selection 0/0/0). The lead had also run a quick check. Nothing was changed after those runs.

```json
{
  "study": {
    "n_per_group": 3556,
    "groups": "similar_people",
    "assignment": "chosen",
    "entry": "everyone",
    "entry_percent": 100,
    "baseline": false,
    "outcome": "yes_no",
    "yes_percent": 89,
    "marking": "objective",
    "weeks": 104,
    "population": "adult",
    "dropout_percent": 0,
    "outcomes_tested": 1,
    "looks": 1,
    "classes_per_group": 0,
    "rival": "confounding"
  },
  "seen": {
    "yes_percent": 98.73,
    "base_percent": 88.55
  },
  "strengths": null,
  "effect": null,
  "seed": 1
}
```

## What each setting rests on
| Setting | Rests on |
|---|---|
| n_per_group | 4,010 births in 1846 and 3,556 in 1848. The smaller, because the form has one number |
| groups, assignment | Women in the same clinic, before and after. They were not put in groups by chance: the calendar decided |
| baseline | false. Different women each year, so nobody was measured twice |
| outcome, yes_percent | "Yes" means the mother survived. 1846: 459 deaths in 4,010, so 88.55% survived, rounded to 89 |
| marking | objective: deaths |
| weeks | Two calendar years, 1846 to 1848. Not used by any rival here in a way that matters |
| dropout_percent | 0. **Not quite true:** some dying women were moved to the general hospital and not counted, by his own account. We have no share for it |
| seen | 1848: 45 deaths in 3,556, so 98.73% survived |
| strengths | default ranges |
| effect | the app's own rule: the size seen |
