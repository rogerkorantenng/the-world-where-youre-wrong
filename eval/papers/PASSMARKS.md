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

# Second run, for the instructions we ship

Written and committed on 24 December, before this run.

**Instructions.** `ai/paper.js`, `ai/check.js` and `ai/schema.js` as they stand in the commit that adds this section. They don't change after the run. If they ever do, the test runs again.

**What we tuned on.** The two lines about who judged the result and about people picked at a bad moment were changed because of a made-up paper about back pain, which is not in this set. But this set was not untouched. Six of its 22 papers (568, 1436, 1015, 1663, 415, 955) are the examples on the page, and we read them live once with the new wording. One of them, 1015, was refused because its retelling was too long, and that led to the last change: asking for the retelling in words, and allowing a longer one. So this run shows how the shipped wording does on these papers. It isn't a test on papers nobody has seen. The first section said new papers would be needed after a change; there wasn't time to make a new key.

**How.** All 22 go once through the running server and the live API, Claude Haiku 5.5, including the six the page would normally answer from saved readings. The server's own single retry counts as part of the answer. First answer kept. If no answer arrives because of the network or a busy API, that paper is asked once more. If the server refuses the answer, that paper is wrong.

**Marks.** The same key, the same scoring, the same marks: 11 of 15 forms right, and 5 of 7 turned away. We publish the result whatever it is and keep the first run beside it.
