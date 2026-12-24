// node eval/smallest/run.mjs        Runs the 12 studies in cases.json and the true stories by the rules in PASSMARKS.md. Writes out.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { smallest, test } from '../../public/app/smallest.js';
import { stand, seenSize, SIZE } from '../../public/app/sim.js';
import { keyOf } from '../../public/app/runs.js';
import { BLANK } from '../../public/app/form.js';
import { COPY } from '../../public/app/copy.js';
const load = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), memory = new Map();
const run = (s, o) => { const k = keyOf(s, o); if (!memory.has(k)) memory.set(k, stand(s, o)); return memory.get(k); };
const words = a => a === null ? 'nothing is enough' : a.join(' + ') || 'nothing to change', out = { cases: [], stories: [] }; let right = 0, again = 0;
for (const c of load('cases.json')) {
  const study = { ...BLANK.study, ...c.study }, t = performance.now(), r = await smallest(study, { effect: SIZE.medium }, run), hit = JSON.stringify([...(r.answer ?? ['none'])].sort()) === JSON.stringify([...c.answer].sort());
  const second = await test(r.best.study, { effect: SIZE.medium, seed: 2 }, run); if (hit) right++; if (r.answer && second.apart) again++;
  console.log(hit ? 'right' : 'WRONG', c.id.padEnd(20), words(r.answer).padEnd(24), hit ? '' : `(key: ${words(c.answer)})`, `${r.best.nothing} v ${r.best.works}`, `| again ${second.nothing} v ${second.works}`, `| ${r.tried} tried, ${((performance.now() - t) / 1000).toFixed(1)} s`);
  out.cases.push({ id: c.id, key: c.answer, answer: r.answer, right: hit, nothing: r.best.nothing, works: r.best.works, again: [second.nothing, second.works], log: r.log });
}
console.log(`\nRight: ${right} of 12. Still apart with another seed: ${again} of 12.\n`);
for (const x of load('../../public/data/stories.json').filter(s => COPY[s.id])) {
  const { rival, ...study } = x.study_by_hand, seen = seenSize(study, x.seen), effect = seen?.sd ?? SIZE.medium, r = await smallest(study, { effect, strengths: x.strengths }, run);
  console.log(x.id.padEnd(14), words(r.answer), r.best ? `${r.best.nothing} v ${r.best.works}, ${r.best.ids.join(' + ')}, ${r.best.study.n_per_group} a group` : '', `effect ${effect}`, `${r.tried} tried`);
  out.stories.push({ id: x.id, effect, answer: r.answer, best: r.best && { ids: r.best.ids, nothing: r.best.nothing, works: r.best.works, rival: r.best.rival, n: r.best.study.n_per_group }, log: r.log });
}
writeFileSync(new URL('out.json', import.meta.url), JSON.stringify(out, null, 1));
