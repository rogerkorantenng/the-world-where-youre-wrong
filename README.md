# The World Where You're Wrong

You tried something and it seemed to work. This builds two worlds, one where it does nothing and one where it works, and has 1,000 people run your study in each. If they hold up "It worked" cards in both stands, your result can't tell you which world you're in. Then you change the study and see which explanations fall.

It opens on a true story: Florida gave its 100 weakest schools an extra hour of reading, and scores rose.

## Run it

Needs Node 20 or later.

```
npm install
npm start          # http://localhost:4700
node --test        # simulator, reader and stories
```

Without a key, the true stories, the form you fill in by hand and the saved example stories in `ai/saved/` all work. To read new stories live, put a Claude API key in the server's `ANTHROPIC_API_KEY` environment variable. `READER=saved` turns the live reader off.

## Who does what

- **Claude Haiku 5.5** (`claude-haiku-5-5`) turns a messy story into a 15-field form, with the visitor's own words beside each answer. It does not look for flaws, choose explanations, or set or see any number that comes out.
- **Code** does the rest: `public/app/engine.js` simulates studies, `lineup.js` runs all nine rival explanations, `question.js` works out which missing detail matters most, `verdict.js` holds every cut-off behind a headline.

There is no build step and no framework. The page is plain modules in `public/`, with simulation in background workers. The server is one route, `POST /api/describe`, that runs in Node (`server/node.js`) or as a Cloudflare Worker (`server/worker.js`, `wrangler.toml`).

## Where the numbers come from

- True stories: `public/data/stories.json`, with quotes and page numbers in `docs/sources/`. Settings for the wellness and Camden stories were committed before the simulator was run on them. Florida is a reconstruction made after reading the report.
- The strength of each explanation: the How it works page lists each range and its source, or says it is our assumption.
- How saved readings were made: `ai/NOTES.md`.

## Built on

The approach comes from DeclareDesign (Blair, Cooper, Coppock and Humphreys, 2019) and from Dorothy Bishop and Paul Thompson's *Evaluating What Works*. Fonts are Anybody and Schibsted Grotesk, SIL Open Font Licence, texts in `public/fonts/`.

Claude was used to write the code and to help find sources.
