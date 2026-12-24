# Pass marks, fixed before any story was read or any model was run

**Claim under test.** People tell a messy everyday story. Claude Haiku 5.5 fills in our form and marks what was not said; our engine then picks the one missing detail to ask about. We claim this beats a plain "fill in this form and ask one follow-up question" prompt. The AI is not claimed to spot flaws, and that is not tested here.

When this was written its author had read `PLAN.md`, `engine.js`, `question.js`, `sim.js`, `ai/schema.js` and `ai/check.js`, and had **not** opened `ai/prompt.js`. It stays unopened until the gold forms and the plain prompt are committed.

## 1. Which stories
**Sites, in this order:** Stack Exchange `matheducators`, `cseducators`, `academia`, `parenting`, `gardening`, `pets`, `fitness`, `workplace`, `pm`, `homebrew`, `cooking`, `sustainability`; then Hacker News comments. (Reddit refused the request when tried: HTTP 403.)

**Search terms, in this order, on every site:** `we tried`, `I tried with my`, `half of them`, `experiment with my`, `control group`, `started doing`, `noticed that after`, `improved after`.
Hacker News gets the same terms as exact phrases, each with one extra word, because the bare phrases match everything: `"we tried" students`, `"we tried" "our team"`, `"half of them" tried`, `"experiment with my"`, `"control group" "we tried"`, `"started doing" "our team"`, `"improved after" "we"`.

**Order:** newest first, posts dated before 1 December 2026. One page (up to 50 posts) per term. Questions and answers both count on Stack Exchange.

**First sieve, by code:** plain text of 200 to 4,000 characters, containing a first-person try (`tried|started|switched|gave|introduced|experiment|tested|changed`) and a result word (`better|worse|improv|increas|decreas|dropped|rose|went up|went down|fewer|more|less|result|difference|helped|worked`), and a group of some kind (a number, or a word such as class, students, team, plants, seedlings, chickens, batch). Everything the sieve drops is counted.

**Eligible if** a person (or a group they belong to) tried something on at least 4 people, plants, animals or similar things, or on a group plainly that large, says what happened, and the comparison is one group before and after or two groups. A story told second-hand by someone who was there counts; a published paper being summarised does not.

**Should be turned away if** it reads like someone telling us about a try-out, but one of these holds: nothing was tried, no result is given, one person or thing (or fewer than 4), three or more groups compared, or a trend over time with no before and after.

**Passed over and counted:** not a try-out at all; a private person's medical crisis; minors in distress; a paper or news item being summarised; software or machines only; a duplicate; text that cannot be understood without a picture or thread; site already full.

**Caps:** at most 6 eligible stories from one Stack Exchange site; no cap on Hacker News. **Stop** at 36 eligible and 10 turn-aways. At least 30 and 8 are needed. If the list runs dry first, more terms are added in `LOG.md` before use, before any model output exists.

**What is stored:** a close paraphrase that keeps vague numbers, asides, order and gaps, plus site and month. No name, link or original wording. The models see the paraphrase, not the original.

## 2. The gold forms
Made by one AI (Claude Opus 5.6, the author of this file) from the paraphrases, committed with a sha256 before any model output exists. For each field: the acceptable values (a list, or a range for numbers), `unstated`, or `skip`.

- **Stated** means said outright or following from ordinary meaning ("my 7th graders" gives the age band). A guess at what is usual is not stated.
- `n_per_group`: for one group, the group; for two, each group. A total split in two is halved. Vague words get a range ("a couple dozen": 20 to 30).
- `entry`: stated if the story says who was picked, or that it was a whole class, team or bed.
- `marking`: `objective` if the result is a count, weight, sale, time or machine-marked score; `judged_not_blind` if the person who knew who got what judged it by eye or feel, or people rated themselves; otherwise unstated.
- `outcomes_tested`: stated only if several results are named (that many) or they say it was the only one.
- `dropout_percent`, `looks`: stated only if the story says something about people leaving, or about checking along the way.
- `seen`: stated if there is a size word or figures. "It got better" alone is unstated. Size labels are loose, so neighbouring labels may both be accepted.
- `skip` (scored for neither arm): values forced by another field (`assignment` and `baseline` when there is one group; `assignment` when compared with everyone else), `entry_percent` when everyone got in, `yes_percent` when the result is a score, `classes_per_group` when no classes are involved, `population` for plants and things, and anything where two careful readers could disagree on whether it was said. The number skipped for that last reason is reported.

## 3. The arms
Same model (Haiku), same batches of up to 8 stories, same order, one fresh agent per batch, no hand edits.
- **OURS**: `ai/prompt.js` as frozen, through `ai/check.js`, then `rankQuestions()` on what it read. The question asked is the top one. "Unstated" is an empty `from`.
- **PLAIN**: `eval/plain_prompt.txt`: the form, "fill it in, list what was not stated, ask the one most useful follow-up question". It names the form field its question is about.
- If an answer cannot be used (ours: `check()` refuses it; plain: not JSON), the problem is sent to a fresh agent once. A second failure scores 0 for that story.

Three yardsticks with no model of their own, reported beside the arms: **PLAIN FORM + ENGINE** (the plain arm's form, our engine's question), which shows whether any gain comes from our prompt or from the engine; **FIXED LIST**, which asks the first unstated thing in the order compare, assignment, n, marking, entry, baseline, seen, dropout, weeks, outcomes, looks (read off the gold form); and **RANDOM**, the average over all open questions.

## 4. The measures
Only stories the gold says can run count in a, b, c and e. If an arm turns such a story away, it scores 0 on that story.

- **(a) Stated fields read correctly**: value accepted and not marked unstated. Pooled over fields. Value alone is also reported.
- **(b) Unstated fields left unstated**: share of gold-unstated fields the arm marked as not said.
- **(c) The question**: cards changed by the question asked, divided by cards changed by the best question, both computed by `rankQuestions()` from the **gold** form. A question that maps to nothing on the list, or asks for something already said, scores 0. Mapping goes by the field the plain arm named, by rule: `entry_percent` to entry, `seen` to seen, `assignment` to compare if the comparison itself is unstated, `groups` to assignment if only the assignment is unstated, others to their own name. Stories where no question changes any card are left out. Mean over stories.
  Gold fields that are unstated still need a value to run: one group unless told otherwise, n 30, everyone, baseline yes, score, objective marking, 12 weeks, adults, nobody left, 1 outcome, 1 look, no classes. A second set (n 100, picked for being extreme, judged and not blind, 20% left, 26 weeks) checks whether the answer hangs on those defaults.
  **This measure uses our own engine as the judge. It shows agreement with the engine, not truth.**
- **(d) Turn-aways**: share of the turn-away stories turned away, and share of runnable stories wrongly turned away. The reason given is reported, not marked.
- **(e) Two claims**: of the stories with two claims, share where `claims` holds both (each matched by a pattern written in the gold). Also how often a one-claim story is given two or more.

Differences are OURS minus PLAIN with a paired bootstrap over stories: 10,000 resamples, seed 1, 95% percentile interval.

## 5. The pass marks
| | OURS on its own | OURS against PLAIN |
|---|---|---|
| (a) | at least 80% | interval stays above -5 points |
| (b) | at least 80% | at least 10 points better, interval above 0 |
| (c) | at least 70% | at least 15 points better, interval above 0 |
| (d) | at least 75% turned away, at most 10% wrongly | reported only (few stories) |
| (e) | at least 70% | reported only (few stories) |

**"Beats a plain prompt" may be said only if (c) passes both columns and (a) passes its second.** "Better at admitting what was not said" needs (b) in full. If FIXED LIST does as well as OURS on (c) (difference interval includes 0 or is below it), that is said next to the result, because then the engine adds nothing a short list would not. Anything else is a fail and is written as one.
