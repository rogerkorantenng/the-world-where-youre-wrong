# Plan

**One line.** Say what you tried and what you saw. We build the world where it does nothing beside the world where it works, run your study 1,000 times in each, and show whether your result could tell them apart.

## Screens (one page, no login)
1. **Open.** A real case, already loaded: Florida's lowest-scoring schools got an extra hour of reading and scores rose. One big figure holds an "It worked" card in front of empty stands. One button runs it. "Use my own study" sits beside it.
2. **Own study.** One box. The AI returns a filled form. "Is this your study?" shows it as an editable sentence; anything the AI had to guess is marked and must be seen before running. Studies the form cannot hold are turned away in plain words.
3. **Both worlds.** Two stands of 1,000: "It does nothing" and "It works". Same people, same luck. The headline compares the two. Under it: the rival explanation, and the assumption that drives it on a slider, with the believable range, its source, and the card counts drawn along the track. If the size the visitor saw is known, a card needs a result at least that big. If no believable setting fools many people: "We couldn't build a believable world where you're wrong."
4. **Change the study.** Who you compare with, how many people (never fewer), who marks, and so on. Fixes can fail. Missed real effects sit beside false alarms. "Other explanations" lets the visitor try the next rival on the changed study.
5. **What really happened** (real cases), **How it works** (method, cut-offs, sources, credits to DeclareDesign and Dorothy Bishop).

## Files and owners
| Files | Owner |
|---|---|
| `public/app/engine.js`, `sim.js`, `worker.js`, `verdict.js`, `test/engine*.js` | lead |
| `public/index.html`, `public/style.css`, `public/app/main.js`, `words.js`, README | lead |
| `public/app/stadium.js`, `public/stadium-demo.html` | helper: stadium |
| `server/**`, `ai/**`, `test/reading*.js`, `package.json`, `wrangler.toml` | helper: reader |
| `public/data/stories.json`, `docs/sources/**`, `test/stories*.js` | helper: stories |
| nothing in the app; writes faults to `~/.cache/world/qa/` | helper: browser tester |

No build step: plain ES modules in `public/`. One server route, `POST /api/describe`, runs as a Cloudflare Worker and as a small local Node server from the same handler.

## Contract 1: a reading (AI output, also stored in stories)
```
{ can_run: bool,
  turn_away: 'none'|'nothing_tried'|'no_result'|'link_only'|'too_many_groups'|'one_person'|'over_time'|'too_few'|'other',
  words: { runners:'teachers', people:'pupils', thing:'the app', outcome:'reading scores' },   // short lower-case noun phrases
  retelling: 'You gave your weakest readers a new app. Their scores rose.',                    // max 120 chars
  reason: 'one or two plain sentences: the rival explanation in this story',                    // max 220 chars, no numbers
  health: bool,                                   // medical or personal-safety topic
  study: { the 16 engine fields in public/app/engine.js SCHEMA },
  seen: { size:'not_said'|'small'|'medium'|'large'|'huge', yes_percent: 0..100 or null },       // size for scores, yes_percent for yes/no
  guessed: [ names of study fields the text did not settle ] }
```
For yes/no outcomes "yes" is always the hoped-for result, and `study.yes_percent` is how common it is WITHOUT the treatment.
Code owns every strength and count. The AI never sees a result.

## Contract 2: stadium
```
createStadium(canvas, { reducedMotion }) ->
  one({ tag })                                  // big figure with card, empty stands behind
  crowd({ stands:[{ label, up:Uint8Array(1000), was?:Uint8Array(1000) } x2], you, tag }, how) -> Promise   // how: 'fill' | 'wave' | 'none'
  skip()  hit(x,y) -> {stand, seat}|null  mark({stand,seat}|null)  resize()  destroy()
```
Seat N is run N in both stands. Every one of the 2,000 is always drawn.

## Contract 3: stories.json
`[{ id, tag, title, text, reading, strength?:{low,mid,high,why,source}, seen?:{sd?,yes_percent?,why}, happened:[paragraphs], fairness, sources:[{label,url,quote,read:'full'|'abstract'}] }]`

## Order
engine for two worlds and size matching -> stand with real runs -> screens 3 and 4 on Florida -> screen 1 -> own studies -> turn-aways -> phone, keyboard, reduced motion -> browser faults -> README.
No claim about AI accuracy appears anywhere until measured results arrive.
