# Reading published studies: what we will check

Written and committed before the reader in `ai/paper.js` had been run on any paper.

**Why again.** The first check (24 December, 14 of 15 forms right) used a shorter prompt with no quotes, and Claude Haiku read seven or eight papers at a time. The reader on the page also has to quote the paper and to turn papers away, so it is a different prompt and needs its own number.

**Papers.** The same 22 from F1000Research, all CC BY: the 15 that fit the form, and 7 that the first check had turned away with a reason. Text given: title, abstract (first 2,500 characters) and methods (first 9,000). These papers are not new to us. The answer key is the one from the first check, unchanged (`gold.json`). It was written by an AI from the papers before any form was filled in. Nine of the 15 were posted before Haiku 5.5's training data ends (June 2026), so it may have seen them.

**How.** Claude Haiku 5.5 through helper agents, one file per paper, four or five papers to an agent one after another, first answer kept. If the server's own check refuses an answer, it is sent back once, as the live server does.

**Marks**
1. Form right: every design fact the key settles is right, and group size is within 20%. At least 11 of 15 (the first check's mark was 70%).
2. Turned away: at least 5 of the 7. Turning away one of the 15 counts as a wrong form.
3. No mark, reported: how many settled facts come with a quote that is really in the paper.

If 1 fails, the page makes no claim about how often forms are right. Both numbers are shown either way. Any change to the prompt after this run needs different papers.
