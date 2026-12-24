# Plan

**One line.** Say what you tried and what you saw. We build the world where it does nothing beside the world where it works, run your study 1,000 times in each, and show whether your result could tell them apart.

## Who does what
- **The AI only fills in the form.** It turns the visitor's story into the engine's fields and shows which of their words each value came from. Every value can be edited, and says "you didn't say" where the text is silent. It does not look for flaws, choose an explanation, or see a result.
- **Code runs every rival explanation** in its fixed list of nine that the design allows, across each one's believable range, and shows which could produce a result as big as the visitor's and which could not.
- Nothing on the page may say or suggest that the AI spots flaws. (Our own test showed a fixed checklist does that better.)

- **The AI's job is messy stories**: half-remembered numbers, missing details, two claims in one breath. It lists the claims it found; the visitor picks one.
- **The engine picks the one question to ask** (`public/app/question.js`): for each thing the visitor didn't say, it tries every ordinary answer, reruns every rival and counts the cards that would change. Only the most telling question is asked.
- Never "no rival explains your result". Say "none of the ones we simulate does".
- Aim: simple class, clinic and workplace comparisons told in plain words, not pasted papers.

## Screens (one page, no login)
1. **Open.** A real case with a known answer, already loaded: a workplace wellness programme whose users looked healthier, later tested by randomised trial on the same staff (or the Camden hospital case, whichever the engine holds honestly). Florida is a later case, where the answer was "can't tell". One big figure holds an "It worked" card in front of empty stands. One button runs it. "Use my own study" sits beside it.
2. **Own study.** One box. "Is this your study?" lists the form as plain questions, each with the visitor's own words it came from, or "you didn't say". All editable. Studies the form cannot hold are turned away in plain words. With no AI available, the same form can be filled in by hand.
3. **Both worlds.** Two stands of 1,000: "It does nothing" and "It works". Same people, same luck. One rival explanation at a time, strongest first, with its assumption on a slider: believable range, source, card counts along the track. If the believable ranges overlap so that the order could change, the page says so and does not claim a strongest. If the size the visitor saw is known, a card needs a result at least that big. If no explanation fools many people at any believable setting: "We couldn't build a believable world where you're wrong."
4. **All explanations.** Each as a bar from its weakest to strongest believable setting, in three groups: could do it, could if strong enough, couldn't. Plus the ones the design already rules out, and why.
5. **Change the study.** Who you compare with, how many (never fewer), who marks, and so on. Each change knocks out some explanations and leaves others standing. Missed real effects sit beside false alarms.
6. **What really happened** (real cases), **How it works** (method, cut-offs, sources, credits to DeclareDesign and Dorothy Bishop).

## Files and owners
| Files | Owner |
|---|---|
| `public/app/engine.js`, `sim.js`, `worker.js`, `verdict.js`, `test/engine*.js` | lead |
| `public/index.html`, `public/style.css`, `public/app/main.js`, `words.js`, README | lead |
| `public/app/stadium.js`, `public/stadium-demo.html` | helper: stadium |
| `server/**`, `ai/**`, `test/reading*.js`, `package.json`, `wrangler.toml` | helper: reader |
| `public/data/stories.json`, `docs/sources/**`, `test/stories*.js` | helper: stories |
| `eval/**` | helper: messy-story test |
| nothing in the app; writes faults to `~/.cache/world/qa/` | helper: browser tester |

No build step: plain ES modules in `public/`. One server route, `POST /api/describe`, runs as a Cloudflare Worker and as a small local Node server from the same handler.

## Contract 1: a reading (AI output, also stored in stories)
```
{ can_run: bool,
  turn_away: 'none'|'nothing_tried'|'no_result'|'link_only'|'too_many_groups'|'one_person'|'over_time'|'too_few'|'other',
  words: { runners:'teachers', people:'pupils', thing:'the app', outcome:'reading scores' },   // short lower-case noun phrases
  retelling: 'You gave your weakest readers a new app. Their scores rose.',                    // max 120 chars
  claims: ['...'],                                // each separate claim in the text, max 90 chars, the one read first
  health: bool,                                   // medical or personal-safety topic
  study: { the engine's SCHEMA fields WITHOUT `rival` },
  seen: { size:'not_said'|'small'|'medium'|'large'|'huge', yes_percent: 0..100 (0 = not said) },
  from: { one entry per study field, plus `seen`: the visitor's exact words it came from, or '' if they didn't say } }
```
Code checks every `from` against the text; words that are not really there are treated as "you didn't say".
For yes/no outcomes "yes" is always the hoped-for result, and `study.yes_percent` is how common it is WITHOUT the treatment.
There is no rival, no reason and no criticism in a reading.

## Contract 2: stadium
```
createStadium(canvas, { reducedMotion }) ->
  one({ tag })                                  // big figure with card, empty stands behind
  crowd({ stands:[{ label, up:Uint8Array(1000), was?:Uint8Array(1000) } x2], you, tag }, how) -> Promise   // how: 'fill' | 'wave' | 'none'
  skip()  hit(x,y) -> {stand, seat}|null  mark({stand,seat}|null)  resize()  destroy()
```
Seat N is run N in both stands. Every one of the 2,000 is always drawn.

## Contract 3: stories.json
`[{ id, tag, title, text, reading, strengths?:{ [rival]: {low,mid,high,why,source} }, seen?:{sd?,yes_percent?,why}, happened:[paragraphs], fairness, sources:[{label,url,quote,read:'full'|'abstract'}] }]`

## Order
engine for two worlds and size matching -> stand with real runs -> screens 3 and 4 on Florida -> screen 1 -> own studies -> turn-aways -> phone, keyboard, reduced motion -> browser faults -> README.
No claim about AI accuracy appears anywhere until measured results arrive.
