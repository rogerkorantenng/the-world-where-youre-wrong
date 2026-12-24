# How the saved readings were made

`ai/saved/*.json` are real Claude Haiku 5.5 outputs, one per text. No API key was used and no live API call has been made yet.

**Method.** `node ai/tools.js prompts <dir>` writes one file per text holding the server's own system prompt, the JSON schema and the visitor message. Each file went to a fresh helper agent running `claude-haiku-5-5`, which was told to read only that file and write only its JSON. `node ai/tools.js save <dir>` checks each answer and copies it unchanged. Nothing was written or edited by hand. The server tidies a reading each time it is used (see `ai/check.js`), so the file and the page can differ slightly.

**Differences from the live reader.** A helper agent has its own surrounding instructions and tools, its effort level was not set, and the schema was given as text and not enforced. Live answers may differ.

**Texts.** `ai/texts.json`: 15 invented stories, two of them read a second time for another claim, plus the stories in `public/data/stories.json` (three: florida, wellness, camden). The stories were also used while the prompt was being written, so they show how the reader behaves and cannot measure how often it is right.

**Papers.** `paper-*.json` are six of the 22 answers from the check in `eval/papers/`, copied unchanged.

## Rounds (24 Dec 2026)
| Round | Texts run | What went wrong | Change |
|---|---|---|---|
| 1 | 4 | One failed the check: a single hand-picked group was given `assignment: chosen` | One group is always `none` |
| 2 | 6 | One failed the check: retelling of 144 characters. The same story turned "way less pain" into a yes/no result | Shorter target for the retelling; yes/no only when people are counted |
| 3 | 9 | All passed. Two judged the size of a change from two bare numbers with no idea of the usual spread | Two numbers alone are not grounds for a size |
| 4 | 20 | All passed first time. These are the saved files | Prompt and schema frozen (commit 6dcc66b) |

An answer that fails twice would be recorded with `tries: 2`; none needed it in round 4. The failures in rounds 1 and 2 led to a prompt change and were run again fresh, not repaired.

## Weak spots seen in the saved files
- `standing-desks-sickness`: the quote for `marking` is about back pain, not sickness, and only one of the two claims is listed.
- `hamstrings-speed`: quoted "nobody timed it" for the size. The check drops it, because no size was given.
- `camden`: the share before is 2 (everyone had just been in hospital), but its quote was left empty although the text supports it.
- `slug-pellets`: lettuces in one bed count as one class per group, which is right, but the text never says who chose the bed.
- The check proves a quote is in the text. It cannot prove that the quote supports the value; the visitor sees both side by side for that reason.

To add texts: put them in `ai/texts.json` (or `stories.json`), run `prompts`, one fresh agent per file, `check`, then `save`.
