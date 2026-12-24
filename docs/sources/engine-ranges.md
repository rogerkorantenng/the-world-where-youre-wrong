# Where the engine's ranges come from

Checked 24 Dec 2026 against ENGINE.md section 2.

| Rival | Range in code | Checked source | Verdict |
|---|---|---|---|
| Growing older, ages 5 to 7 | 0.6 / 1.0 / 1.5 a year | Bloom and others 2008, table 1: 1.52, 0.97, 0.60 | Holds. The low end is grades 2 to 3 (ages 7 to 8) |
| Ages 8 to 11 | 0.32 / 0.4 / 0.6 | Same: 0.60, 0.36, 0.40, 0.32 | Holds |
| Ages 12 to 17 | 0.06 / 0.2 / 0.26 | Same: 0.23, 0.26, 0.24, 0.19, 0.19, 0.06 | Holds |
| Adults, second try at a test | 0.1 / 0.25 / 0.4 | Hausknecht 2007: 0.26 on average | Middle holds. **Both ends are our assumption** |
| Recovering patients | 0.2 / 0.5 / 0.8 | None | **Our assumption** |
| Marker knew who had it | 0.06 / 0.23 / 0.40 | Hrobjartsson 2013: 0.23 (0.06 to 0.40) | Holds. The ends are the uncertainty in the average, not the spread between trials, which is wider |
| Class or school share | 0.01 / 0.10 / 0.20 | Adams 2004 and Westine 2013 | Ends hold for GP practices and schools. **The middle, and using them for classes, is our assumption** |
| Head start; hidden cause | 0.05 / 0.25 / 0.5 | What Works Clearinghouse 0.05 and 0.25 | The two limits are real, but they are rules for accepting a study, not measurements of how big gaps are. **0.5, and this use of them, is our assumption** |
| Picked for extreme scores | 0.9 / 0.8 / 0.6 | None | **Our assumption.** Florida uses its own measured 0.84 |
| People leaving | 0.2 / 0.45 / 0.7 | None | **Our assumption** |
| Many outcomes | 0.8 / 0.5 / 0.2 | None | **Our assumption** |

One real head start we could measure: before the Illinois wellness programme, people who later joined were ahead by **0.48 SD** in how many ran the local race (see wellness.md). That sits at the top of our range, so the range may be too low for people who choose for themselves.

## Quotes
- **Bloom, Hill, Black and Lipsey 2008** (MDRC working paper, full text): https://files.eric.ed.gov/fulltext/ED503202.pdf. Table 1, mean yearly reading gains across seven tests.
- **Hausknecht and others 2007** (abstract): https://pubmed.ncbi.nlm.nih.gov/17371085/. "Results from 107 samples and 134,436 participants revealed an adjusted overall effect size of .26."
- **Hrobjartsson and others 2013** (abstract; full text is free at PMC3589328): https://pubmed.ncbi.nlm.nih.gov/23359047/. "pooled difference in effect size -0.23 [95% confidence interval (CI) -0.40 to -0.06]", from "16 trials (involving 2854 patients)".
- **Adams and others 2004** (abstract): https://pubmed.ncbi.nlm.nih.gov/15485730/. "The median ICC was 0.010 (interquartile range [IQR] 0 to 0.032, range 0 to 0.840)."
- **Westine, Spybrook and Taylor 2013** (abstract): https://pubmed.ncbi.nlm.nih.gov/24785938/. "ICCs in science range from .172 to .196 across grades and are generally higher than comparable statistics in mathematics, .163-.172, and reading, .099-.156." So 0.196 is science; reading stops at 0.156.
- **What Works Clearinghouse Handbook, version 5.0** (relevant section read): https://ies.ed.gov/ncee/wwc/Docs/referenceresources/Final_WWC-HandbookVer5.0-0-508.pdf. Page 53: baseline "differences, or effect sizes, no greater than 0.25 standard deviation on key covariates", and between 0.05 and 0.25 "study authors must statistically adjust for those baseline covariates". This was from memory in ENGINE.md and is now confirmed.
- **Akl and others 2012** (abstract): https://pubmed.ncbi.nlm.nih.gov/22611167/. "the median percentage of participants lost to follow-up was 6%".

## Credits
- **DeclareDesign**: https://declaredesign.org/. "DeclareDesign is a set of software tools to plan, implement, analyze, and communicate about empirical research". Its paper: Blair, Cooper, Coppock and Humphreys 2019, "Declaring and Diagnosing Research Designs", American Political Science Review 113(3), 838-859, https://doi.org/10.1017/S0003055419000194 (details checked with Crossref; the paper was not opened).
  One line: free tools that let researchers describe a study and run it many times on a computer before doing it for real.
- **Dorothy V. M. Bishop and Paul A. Thompson, "Evaluating What Works"**: https://bookdown.org/dorothy_bishop/Evaluating_What_Works/ (preface opened).
  One line: a free book on how to tell whether help really helped, and the many ways a study can mislead you.
