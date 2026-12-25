# How these texts were collected

One AI wrote this whole key: it chose the texts, cut them, and wrote every answer. No second reader has checked it. It did not open the app's AI prompt or any earlier output, and no model was run on the texts.

- **A.json** 30 texts, **B.json** 30 texts, 7 not runnable in each. 60 texts from 60 different posts: 46 Hacker News comments, 14 Stack Exchange posts.
- **Shuffle seed:** 20261225 (Python `random.Random`), runnable and not runnable shuffled together, then split evenly by kind.
- **Texts are cut by deletion only.** Every kept piece was checked by script to appear in the source post in the same order. Gaps are marked " … ". Line breaks and links' markup were removed. Some pieces start mid-sentence.

## What is in these files

The posts belong to the people who wrote them, so their words aren't here. We took them out of these files, and out of the project's history, before publishing. Each entry has a link to the post, the key, and for set A Claude's answers. `true` under `from` means Claude showed the person's own words for that fact. Claude's retellings are left out too, as they follow the posts closely. The scorer needs none of this and gives the same numbers as before.

## Where we looked

Stack Exchange API (search/excerpts, then the full posts), about 290 requests. 1290 posts fetched from: academia, bicycles, boardgames, coffee, cooking, crafts, cseducators, diy, fitness, gardening, health, homebrew, interpersonal, languagelearning, lifehacks, matheducators, music, outdoors, parenting, pets, pm, rpg, softwareengineering, sustainability, ux, woodworking, workplace, writing. Most of these sites gave no text that fitted.
Terms included: "we tried half of them the other half difference", "I tried an experiment results better than before", "after we started doing this improved noticed", "control group versus experiment", "experiment half control", "tried noticed improvement weeks", "as an experiment", "split batch", "side by side", "blind taste", "my students tried better", "we tried", "I tested", "we tested users".

Hacker News search (hn.algolia.com), 22037 comments fetched. Several hundred phrase searches, such as "as an experiment", "we ran an experiment", "my team switched", "the other half", "control group", "after we started", "since we switched", "productivity went", "sales went up", "complaints dropped", "no-shows", "tomato plants", "my chickens", "my patients", "blind taste test", "light bulbs". The full lists are in the `h*.py` files.

23327 posts were fetched in all. A script looked for a change plus a result in the same few sentences. Roughly 900 of those snippets were read.

## What was dropped

- Most snippets: no trial in them, opinion, quotes from papers or other people, hypothetical examples.
- Same story as one of the 43 texts already used (four or five, for example the flipped chemistry class, one team on two backlogs, phoning leads within a minute).
- Unsure whether runnable: tasting tests where people try to tell two things apart, a family's "our kids" with no number, comparisons with what someone expected.
- Near repeats of a topic already in (a second React to Vue switch, a second price rise, a second toxic colleague).
- One comment whose readers said it was written by a chatbot.

## Known weak points

- Stack Exchange search gave little that fitted, so most texts are from Hacker News, and work and software topics are over half of the set. Gardening, animals, health, teaching, brewing, shopping and home are there in smaller numbers.
- The searches looked for words like "improved" and "dropped", so texts with a clear result are over-represented. The first pass favoured people who report success.
- Confounding is an accepted explanation for most runnable texts, because most are plain before and after stories. A reader that always answered "something else made the difference" would do well on that field.
- Stack Exchange posts are by the authors named, under the CC BY-SA licence given with each.

## Reading the key

- `said: false` means the text does not tell you. `ok` then holds the values we accept as a sensible blank; a wide min and max means any value.
- `"skip"` means do not score that field.
- For before and after stories, `assignment` and `baseline` are skipped because the other answers force them.
