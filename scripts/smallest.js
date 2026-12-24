// Searches for the smallest change for each true story ahead of time, with the same code the page uses. Checked by test/smallest.test.js.
// Usage: node scripts/smallest.js
import { readFileSync, writeFileSync } from 'node:fs';
import { smallest } from '../public/app/smallest.js';
import { stand, seenSize, SIZE } from '../public/app/sim.js';
import { keyOf, pack } from '../public/app/runs.js';
import { COPY } from '../public/app/copy.js';
const at = p => new URL(`../${p}`, import.meta.url);
export async function searchFor(x) {
  const { rival, ...study } = x.study_by_hand, memory = new Map(), seen = seenSize(study, x.seen), effect = seen?.sd ?? SIZE.medium;
  const run = (s, o) => { const k = keyOf(s, o); if (!memory.has(k)) memory.set(k, stand(s, o)); return memory.get(k); };
  const r = await smallest(study, { effect, min: seen?.min, strengths: x.strengths }, run);
  return r.best ? { ...r, best: { ...r.best, stands: r.best.stands.map(pack) } } : r;
}
if (process.argv[1] === new URL(import.meta.url).pathname) {
  const all = JSON.parse(readFileSync(at('public/data/stories.json'), 'utf8')), out = {};
  for (const id of Object.keys(COPY)) {
    const t = Date.now(), r = out[id] = await searchFor(all.find(s => s.id === id));
    console.log(id, r.answer === null ? 'nothing is enough' : r.answer.join(' + ') || 'nothing to change', r.best ? `${r.best.nothing} v ${r.best.works}, best ${r.best.ids.join(' + ')}, ${r.best.study.n_per_group} a group, worst ${r.best.rival}` : 'not searchable', `${((Date.now() - t) / 1000).toFixed(1)} s`);
    writeFileSync(at('public/data/smallest.json'), JSON.stringify(out));
  }
}
