// node eval/trials/run.mjs      Runs every case in cases.json by the rules in PASSMARKS.md and writes out.json. Written before any case was picked.
import { readFileSync, writeFileSync } from 'node:fs';
import { stand, seenSize, dial, SIZE } from '../../public/app/sim.js';
import { lineup } from '../../public/app/lineup.js';
import { judge, CUT } from '../../public/app/verdict.js';
import { validate } from '../../public/app/engine.js';
import { pack } from '../../public/app/runs.js';
const cases = JSON.parse(readFileSync(new URL('cases.json', import.meta.url), 'utf8')), out = [];
export const TELLS = ['survives', 'leans'];
for (const c of cases) {
  const study = { groups: 'one', assignment: 'none', baseline: true, looks: 1, classes_per_group: 0, ...c.settings }, bad = validate({ ...study, rival: 'confounding' });
  if (bad.length) throw new Error(`${c.id}: ${bad.join(', ')}`);
  const seen = seenSize(study, c.seen); if (!seen?.sd) throw new Error(`${c.id}: no size`);
  const opt = { min: seen.min, effect: seen.sd }, { rows } = await lineup(study, opt), r = rows[0], blocked = r.status === 'blocked';
  const D = dial({ ...study, rival: r.rival }), at = blocked ? 0 : D ? D.toStrength(D.mid) : 0, s = { ...study, rival: blocked ? 'confounding' : r.rival };
  const stands = [stand(s, { ...opt, effect: undefined, strength: at, seed: 1 }), stand(s, { ...opt, strength: at, seed: 1 })], [n, w] = stands.map(x => x.count);
  // The page's own correction: a bar set at the true size is missed half the time by luck, so ask how many saw any clear improvement.
  const sees = stand(s, { effect: seen.sd, strength: at, seed: 1 }).count; let kind = judge({ n, w, lo: r.lo ?? n, hi: r.hi ?? n, noTest: r.noTest }); if (kind === 'misses' && sees >= CUT.misses) kind = 'survives';
  const tells = TELLS.includes(kind);
  out.push({ id: c.id, kind, tells, nothing: n, works: w, lo: r.lo ?? n, hi: r.hi ?? n, rival: s.rival, blocked, first_sd: seen.sd, trial_sd: c.trial_result.sd ?? null, held_up: c.trial_result.held_up, hit: tells === c.trial_result.held_up, stands: stands.map(pack) });
}
const k = out.length, hits = out.filter(x => x.hit).length, up = out.filter(x => x.held_up), down = out.filter(x => !x.held_up), always = Math.max(up.length, down.length);
let auc = 0; for (const a of down) for (const b of up) auc += a.nothing > b.nothing ? 1 : a.nothing === b.nothing ? .5 : 0;
auc = up.length && down.length ? auc / up.length / down.length : null;
for (const x of out) console.log(x.hit ? 'hit ' : 'MISS', x.id.padEnd(26), x.kind.padEnd(9), `${x.nothing} v ${x.works}`.padEnd(13), `range ${x.lo} to ${x.hi}`.padEnd(20), x.rival.padEnd(19), x.held_up ? 'held up' : 'did not', `first ${x.first_sd.toFixed(2)} trial ${x.trial_sd ?? '?'}`);
console.log(`\n${k} cases. Held up: ${up.length}. App said "could tell": ${out.filter(x => x.tells).length}.\nHits: ${hits} of ${k} (${Math.round(100 * hits / k)}%). Always giving the best single answer: ${always}. Main mark ${hits / k >= .7 && hits > always ? 'PASSED' : 'NOT PASSED'}.\nRanking: ${auc?.toFixed(2) ?? 'n/a'}. Second mark ${auc >= .65 ? 'PASSED' : 'NOT PASSED'}.`);
const both = out.filter(x => x.trial_sd !== null); console.log(`Sizes known for ${both.length}: first ${(both.reduce((a, x) => a + x.first_sd, 0) / both.length).toFixed(2)} SD on average, trial ${(both.reduce((a, x) => a + x.trial_sd, 0) / both.length).toFixed(2)}.`);
writeFileSync(new URL('out.json', import.meta.url), JSON.stringify({ hits, of: k, always, auc, cases: out }));
