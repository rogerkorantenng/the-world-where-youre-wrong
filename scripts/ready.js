// Runs the true stories ahead of time with the same code the page uses, so their stands fill at once.
// Usage: node scripts/ready.js      Checked by test/ready.test.js, which runs every one again.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { stand, dial, seenSize, applyChange, compareOptions, switchOptions, SIZE } from '../public/app/sim.js';
import { lineup, cancelled } from '../public/app/lineup.js';
import { applies } from '../public/app/engine.js';
import { keyOf, pack } from '../public/app/runs.js';
import { COPY } from '../public/app/copy.js';
const at = p => new URL(`../${p}`, import.meta.url);

// Everything the first few screens need: the study as it was, and each single change to it.
export async function runsFor(x) {
  const { rival: _, ...study } = x.study_by_hand, runs = {}, seen = seenSize(study, x.seen), effect = seen?.sd ?? SIZE.medium;
  const run = (s, o) => { const k = keyOf(s, o); runs[k] ??= stand(s, o); return runs[k]; };
  const row = async (s, min) => lineup(s, { strengths: x.strengths, min, effect }, run);
  const plans = [...compareOptions(study).filter(k => k !== 'as_is').map(k => ({ compare: k })), ...switchOptions(study).map(k => ({ [k]: true }))].map(c => applyChange(study, c));
  const base = await row(study, seen?.min); await row(study); for (const p of plans) await row(p);
  for (const r of base.rows.filter((r, i) => i === 0 || r.status === 'can' || r.status === 'might')) for (const [s, min] of [[study, seen?.min], [study], ...plans.map(p => [p])]) {
    const t = { ...s, rival: r.rival }, d = dial({ ...study, rival: r.rival }, x.strengths?.[r.rival]);
    const out = applies(t) || cancelled(s, r.rival);
    if (d && !out) for (const v of [d.low, d.mid, d.high]) for (const e of [undefined, effect]) run(t, { min, seed: 1, strength: d.toStrength(v), effect: e });
    if (out) for (const e of [undefined, effect]) run({ ...s, rival: 'confounding' }, { min, seed: 1, strength: 0, effect: e });
  }
  return runs;
}
export function readingOf(x) {
  for (const f of readdirSync(at('ai/saved')).filter(f => f.endsWith('.json'))) { const r = JSON.parse(readFileSync(at(`ai/saved/${f}`), 'utf8')); if (r.text === x.text && r.reading) return r.reading; }
  return null;
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const all = JSON.parse(readFileSync(at('public/data/stories.json'), 'utf8'));
  for (const id of Object.keys(COPY)) {
    const x = all.find(s => s.id === id), runs = await runsFor(x);
    const out = JSON.stringify({ reading: readingOf(x), runs: Object.fromEntries(Object.entries(runs).map(([k, r]) => [k, pack(r)])) });
    writeFileSync(at(`public/data/ready/${id}.json`), out); console.log(id, Object.keys(runs).length, 'runs', Math.round(out.length / 1024), 'KB');
  }
}
