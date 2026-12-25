# The World Where You're Wrong

You're a teacher, a manager, a nurse or a researcher. You tried something and it got better. This shows you whether that result could have told you if it worked.

Pick a true story, open a published paper or describe your own study, then press **Run it in both worlds**. A stadium fills with 2,000 people: 1,000 ran the study in a world where the treatment does nothing, and 1,000 ran it in a world where it works. Everyone who got a good result holds up a card. If both stands fill with cards, the result can't tell you which world you're in. Then you change the study and see which explanations fall.

The opening story shows the point. Florida gave its 100 weakest schools an extra hour of reading, and scores rose. Count any clear improvement as a success, and the study Florida ran sees one in all 1,000 runs where the hour does nothing. Toss a coin for which schools get the hour and that falls to 26, while 992 still see one where the hour works.

It only gives an all-clear after a fair comparison: two groups, chance deciding who gets it, and at least four classes or teams on each side if people came in them. It also holds back when whoever judged the result knew who had it, when more than 20 in 100 dropped out, when more than five results were checked, and when too few would see a real effect. The cut-offs and the reasons are in [eval/gaps](eval/gaps/PASSMARKS.md).

It tells you whether a result could tell, not whether the treatment worked. The counts are not the chance that you're wrong.

## What you can do

- **Open a true story.** It starts with Florida, which gave its 100 weakest schools an extra hour of reading. Scores rose. In the world where the hour does nothing, 331 of 1,000 still see a rise that big. Florida is a reconstruction, built from the official report after we had read it.
- **Read a paper.** Paste a study's title, abstract and methods. Claude fills in the form and shows the paper's own words beside each answer it finds. The stands run the study at once, and again each time you answer something the paper leaves open. Four open-access papers are one tap away, along with two that Claude turns away, with the reason.
- **Tell us what you tried.** One or two sentences are enough. Claude drafts the study, points to your own words and suggests what else could explain the result. It asks for anything missing, one short question at a time. You check it and correct it before anything runs. You leave with a short plan for a fairer test. Three examples open at once, and there is a form if you’d rather fill it in.

`DEMO.md` has a 60-second path through the app.

## How well Claude reads a sentence or two

We tried it once on 30 real descriptions it had never seen, with the pass marks and the answer key written first. It read 22 of the 23 that fit and turned away all 7 that didn't. Of the facts it showed with the person's words beside them, 75 of 83 were right. Its suggested explanation was on the key's list 15 times out of 16; always answering "something else made the difference" would have been right for 19 of 23. One AI wrote the key. Everything is in `eval/tell/`.

## How well Claude reads papers

On 24 open-access papers it had never seen, checked against an answer key written beforehand by an AI, Claude got every fact right on 9 of 17 studies that fit, and turned away 6 of 7 that didn't. We had aimed for 12. Fact by fact, 143 of 152 were right on the forms it filled in. On an earlier set of 22 papers, with older wording, it got 9 of 15 and 6 of 7. That's why each line shows the paper's own words, and why you check it before the stands count. The 24 papers, the key, the pass marks and every answer are in [eval/papers2](eval/papers2), with the details in [RESULTS.md](eval/papers2/RESULTS.md). The earlier set is in [eval/papers](eval/papers).

## Against later trials

We took 23 early studies that a fair trial later tested. Our answer, "could tell" or "couldn't tell", matched what the trial found in 14 of 23. We had aimed for 70%. So don't use this to guess which results will hold up. We've made the all-clear stricter three times since then. On the same cases, which we had already seen, the app now matches 13. The cases, the marks set beforehand and the results are in [eval/trials](eval/trials).

## Run it

You need Node 20 or later.

```
npm install
npm start          # http://localhost:4700
node --test        # simulator, reader and stories
```

Without a key you can use the true stories, the three ready examples, the six listed papers and the form you fill in by hand. To have Claude read new text, set `ANTHROPIC_API_KEY` on the server. `READER=saved` turns the live reader off.

## Who does what

- **Claude Haiku 5.5** (`claude-haiku-5-5`) reads the study and fills in a form of 15 facts, with a quote beside each one it found. It turns away studies whose shape the form can't hold.
- **Code** checks that every quote is really in the text, then does all the simulating and counting. `public/app/engine.js` simulates studies, `lineup.js` tries nine other explanations, one at a time and then together, and `verdict.js` holds every cut-off behind a headline.
- **You** answer what the text leaves open. Questions come in a fixed order, starting with how many people.

The form runs studies with one group before and after, or two groups, with 4 to 5,000 people in each.

If chance decided who got the treatment, a head start and a hidden difference are ruled out. If there are two groups, both grow alike, so "they'd have grown up anyway" is ruled out too.

There is no build step and no framework. The page is plain modules in `public/`, and the simulation runs in background workers. Very big studies are shared between workers in ten seeded blocks, so the answer doesn't depend on the machine. The site is set up for Vercel: static files from `public/` and two small functions in `api/`, configured in `vercel.json`. The same handler runs locally in Node (`server/node.js`). `server/worker.js` and `wrangler.toml` are there as an alternative for Cloudflare.

The true stories come with their runs already worked out. After changing a story or the simulator, rebuild them with `node scripts/ready.js` and `node scripts/smallest.js`.

## Where the numbers come from

- True stories: `public/data/stories.json`, with quotes and page numbers in `docs/sources/`.
- The wellness story uses the head start measured in the paper itself. We made that change after a first run with our usual range. Both are written up in `docs/sources/`.
- The strength of each explanation: the How it works page lists every range and its source, or says it is our assumption.
- Saved Claude readings: `ai/NOTES.md` says how they were made.

## Built on

The idea of simulating a study to see what it can tell you comes from [DeclareDesign](https://declaredesign.org/) (Blair, Cooper, Coppock and Humphreys, 2019). Dorothy Bishop and Paul Thompson's *Evaluating What Works* teaches the same lesson with simulated data. The fonts are Big Shoulders Display and Archivo.

Claude was used to write the code and to help find sources.

## Licence

The code is under the [MIT licence](LICENSE). The texts of the 46 test papers and the fonts keep their own licences, listed in [CREDITS.md](CREDITS.md).
