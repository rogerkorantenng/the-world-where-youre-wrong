# Reading a sentence or two: pass marks

Written on 25 December 2026, before any text in this test was sent to a model.

**What is tested.** Someone types what they tried and what happened. Claude Haiku 5.5 (`ai/tell.js`) drafts the form, copies the words behind each answer, and proposes the likeliest other explanation with the words that point to it. The page then asks for what is missing. Code runs the study. We want this on the first screen, so it has to be good enough for a stranger.

**The texts.** Real descriptions by real people, from public posts, shortened by deleting only. None had been used before. They are split at random into set A and set B. A is run first. If A misses a mark, we change the reader and run B, once. A is never run again for a new number.

**The key.** Written by one AI from the texts alone. It hadn't seen our instructions to Claude, and it was committed before any run. Where two careful readers could disagree, a fact is marked "skip" and not counted. For the other explanation, the key lists every one a careful reader would accept.

**One run each.** The live API, the page's own checks, one repair if a check fails, and nothing edited by hand.

| | What we count | Mark |
|---|---|---|
| a | Texts the form can hold that are read and not turned away | at least 85% |
| b | Of the facts shown with the person's own words, how many are right | at least 90% |
| c | Of the facts the person did say, how many are read right with their words beside them | at least 70% |
| d | Of the other explanations shown, how many are on the key's list | at least 80%, and one is shown for at least 70% of the texts that are read |
| e | The page's headline from the draft is the same as from the key | at least 80% of the texts that are read |
| f | Texts the form can't hold that are turned away | at least 75% |

For **e**, the page asks about any main fact with no words behind it, and the person answers as the key does. If the key doesn't know either, both sides use the same ordinary value. The person corrects nothing, so this is the worst case.

**The rule.** All six pass: it goes on the first screen beside Florida. Any miss on B as well: it stays behind the form.

**A note on d, added before any run.** The key accepts "something else made the difference" for most of these texts, so a reader that always gave that answer would do well on the first half of **d**. The result is reported beside that score.
