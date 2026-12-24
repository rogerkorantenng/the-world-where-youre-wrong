# Semmelweis: sources (all opened 24 Dec 2026)

1. Loudon 2013, Journal of the Royal Society of Medicine, https://pmc.ncbi.nlm.nih.gov/articles/PMC3807776/ (full text). © The Royal Society of Medicine; short quotes only.
   - "In 1848, the maternal mortality rate in the first clinic fell to 12.7 per 1000 births, comparable to the rate of 13.3 per 1000 births in the second (midwives) clinic."
   - "patients were allocated to the clinics on alternate days."
   - He calls some later claims about Semmelweis "sheer nonsense", for example that he ended the disease. We do not repeat them.
2. "Pioneering Hand Hygiene", https://pmc.ncbi.nlm.nih.gov/articles/PMC11568873/ (full text, CC BY 4.0). Table 1, 1846: first clinic 4,010 births, 459 deaths, 11.4; second clinic 3,754 and 105, 2.7.
3. Wikipedia, https://en.wikipedia.org/wiki/Historical_mortality_rates_of_puerperal_fever (CC BY-SA). 1848: first clinic 3,556 births, 45 deaths; second clinic 3,319 and 43. It warns of "various inconsistencies in the datasets".

**Cross-check:** 45 / 3,556 = 12.65 and 43 / 3,319 = 12.96 per 1,000. Loudon gives 12.7 and 13.3. The first agrees; the second differs slightly.

## Does it survive in the engine? Not cleanly
- Deaths fell from 11.45% to 1.27%, a gain of 10.2 points in survival, or 1.03 SD.
- Hidden cause, at 0.05 and 0.25: 0 in 1,000. At the top of the range, 0.5: **197 in 1,000**. About half are fooled at 0.53 to 0.54.
- Head start (selection), up to 0.5: 0. About half are fooled near 1.2 SD.
- **Why the two differ:** with two groups the engine's hidden cause also pushes the untreated group down. At 0.5 its "before" group has about 84.5% survival, when the record says 88.6%. The size matching looks only at the gap between groups, so it accepts worlds that do not match the "before" figure. We report this and have not adjusted anything.
- The second clinic is outside the form. Its deaths also fell, from 2.8% to 1.3%.
