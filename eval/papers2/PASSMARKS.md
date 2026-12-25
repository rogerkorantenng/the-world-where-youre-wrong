# Reading published studies again: new papers

Written on 25 December 2026, before either wording had read any of these papers.

**Why.** The shipped instructions got 9 of 15 forms right on the first set (`eval/papers`), and the misses had a pattern: a recruited comparison group read as "everyone else", too few results counted, and weeks left at 0. We rewrote those four lines of `ai/paper.js`. A new wording needs papers it hasn't seen.

**Papers.** 24 open-access papers, CC BY, posted from July to December 2026, from 22 journals. 17 fit the form and 7 don't. One AI wrote the key from the text and had not seen the instructions. How they were found is in `COLLECTED.md`.

**How.** Both wordings read all 24, once each, through the live API and the page's own checks with their one repair. `old` is the wording from before (commit 484de1c) and `new` is the one here.

**Marks**, for the new wording
1. Form right: every fact the key settles is right, group size within 20%. At least 12 of 17.
2. Turned away: at least 5 of 7.
3. No mark, reported: single facts right, and how many come with a quote.

**What we do with it.** The new wording ships only if it gets at least as many forms right as the old one. If it misses mark 1 the page says so, as it does now. Neither wording is run on these papers again.
