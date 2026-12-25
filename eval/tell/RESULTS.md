# Reading a sentence or two: results

Run once on 25 December 2026, on set A: 30 real descriptions the reader had never seen. The key and the marks were committed first (`PASSMARKS.md`). Claude Haiku 5.5, live, one try each. `node eval/tell/score.mjs A` works the numbers out again from the saved answers.

| | What we counted | Mark | Result | |
|---|---|---|---|---|
| a | Texts the form can hold that were read | 85% | 22 of 23, 95.7% | pass |
| b | Facts shown with the person's words that are right | 90% | 75 of 83, 90.4% | pass, just |
| c | Facts the person said that were read right, with their words | 70% | 75 of 87, 86.2% | pass |
| d | Other explanations shown that are on the key's list | 80% | 15 of 16, 93.8% | pass |
| d | Texts where one was shown | 70% | 16 of 22, 72.7% | pass, just |
| e | Same headline from the draft as from the key | 80% | 21 of 22, 95.5% | pass |
| f | Texts the form can't hold that were turned away | 75% | 7 of 7, 100% | pass |

**What to know about these numbers.**
- Thirty texts is a small set, and one AI wrote the key. Two of the passes are close.
- For **d**, the key accepts "something else made the difference" for 19 of the 23 texts. A reader that always said that would score 83%. Claude gave 15 right out of 16, using several different explanations.
- Seven of the eight wrong facts in **b** are the same slip: words such as "our team" were taken to mean nobody was picked for doing badly, where the key says the person never said. The person sees that line and can change it.
- For **e**, the person's answers to the questions were taken from the key.
- Half the readings took 8.4 seconds or less. The slowest took 10.4.

Set B has not been used. It is kept for the next change to the reader.
