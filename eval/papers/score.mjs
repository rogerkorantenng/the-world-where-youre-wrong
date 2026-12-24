// node eval/papers/score.mjs [folder]     Scores a folder of answers against gold.json by the marks in PASSMARKS.md.
// second: the instructions we ship (the default). out: the first run, with the earlier wording.
import { readFileSync, existsSync } from 'node:fs';
import { check } from '../../ai/check.js';
const load = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const dir = process.argv[2] ?? 'second', papers = load('papers.json'), gold = load('gold.json'); let right = 0, away = 0, settled = 0, quoted = 0, exact = 0; const filled = new Set();
for (const p of papers) {
  let r = null; for (const f of [`${dir}/${p.id}.out.json`, `${dir}/${p.id}.out2.json`]) if (!r?.ok && existsSync(new URL(f, import.meta.url))) r = check(load(f), p.text, undefined, 'paper');
  if (!r?.ok) { console.log(p.id, 'NO USABLE ANSWER', r?.problems ?? ''); continue; }
  const x = r.reading;
  if (p.set === 'away') { if (!x.can_run) away++; console.log(p.id, x.can_run ? 'RUN, should be turned away' : `turned away: ${x.turn_away}`, `(key: ${gold.away[p.id]})`); continue; }
  if (!x.can_run) { console.log(p.id, 'WRONG, turned away:', x.turn_away); continue; }
  filled.add(String(p.id)); const g = gold.runs[p.id], miss = Object.entries(g).filter(([k, v]) => k === 'n_per_group' ? Math.abs(x.study[k] / v - 1) > .2 : !v.includes(x.study[k])).map(([k, v]) => `${k} is ${x.study[k]}, key ${v}`);
  for (const k of Object.keys(g)) { if (x.study[k] === undefined || (k === 'assignment' && x.study.groups === 'one')) continue; settled++; if (x.from[k]) quoted++; }
  exact += Object.keys(g).length - miss.length; if (!miss.length) right++; console.log(p.id, miss.length ? `WRONG: ${miss.join('; ')}` : 'right', '|', x.found);
}
console.log(`\nForms right: ${right} of 15. Turned away: ${away} of 7. Settled facts with a quote: ${quoted} of ${settled}. On the forms it filled in, facts right: ${exact} of ${Object.entries(gold.runs).filter(([id]) => filled.has(id)).reduce((n, [, g]) => n + Object.keys(g).length, 0)}.`);
