// The smallest change that would have told you. Searches realistic changes to a study, cheapest first, and stops at the
// first one whose stands come apart. Every answer comes from runs. The rules were fixed in eval/smallest/PASSMARKS.md.
import { SCHEMA, validate, TOGETHER } from './engine.js';
import { stand, applyChange, picked, classOptions } from './sim.js';
import { jobsFor, togetherJobs, allClear, missing } from './lineup.js';
import { CUT } from './verdict.js';

const size = k => ({ kind: 'size', times: k, can: s => s.n_per_group * k <= 5000 && !classOptions(s).length, make: s => ({ ...s, n_per_group: s.n_per_group * k }) });
const classes = k => ({ kind: 'size', can: s => classOptions(s).includes(k), make: s => applyChange(s, { classes: k }) });
const flip = (name, can) => ({ can, make: s => applyChange(s, { [name]: true }) });
// In the order that settles ties. `points` is effort, our own judgement: it only sets the order.
export const CHANGES = {
  one_outcome: { points: 1, ...flip('one_outcome', s => s.outcomes_tested > 1) },
  fixed_end: { points: 1, ...flip('fixed_end', s => s.looks > 1) },
  blind: { points: 1, ...flip('blind', s => s.marking === 'judged_not_blind') },
  by_class: { points: 1, ...flip('by_class', s => s.groups !== 'one' && s.classes_per_group > 0) },
  // Picked on a first score and compared from a second: the bad day is over before the study starts.
  measure_twice: { points: 2, can: s => s.entry === 'extreme_scores' && s.outcome === 'score' && s.baseline, make: s => ({ ...s, entry: 'everyone', entry_percent: 100 }) },
  before_too: { points: 2, can: s => s.groups !== 'one' && !s.baseline, make: s => ({ ...s, baseline: true }) },
  trace: { points: 2, ...flip('trace', s => s.dropout_percent > 0) },
  n2: { points: 2, ...size(2) },
  similar: { points: 3, kind: 'compare', can: s => s.groups !== 'similar_people', make: s => applyChange(s, { compare: 'similar_people' }) },
  n4: { points: 4, ...size(4) },
  random: { points: 4, kind: 'compare', can: s => !s.assignment.startsWith('random'), make: s => applyChange(s, { compare: 'random' }), easier: s => s.groups === 'similar_people' ? 2 : 4 },
  n10: { points: 6, ...size(10) },
  classes5: { points: 4, ...classes(5) },
  classes10: { points: 6, ...classes(10) },
};
const IDS = Object.keys(CHANGES);
const cost = (s, id) => CHANGES[id].easier?.(s) ?? CHANGES[id].points;
export function plans(study) {
  const able = IDS.filter(id => CHANGES[id].can(study)), make = ids => ids.reduce((s, id) => CHANGES[id].make(s), study), out = [[]];
  able.forEach((a, i) => { out.push([a]); for (const b of able.slice(i + 1)) if (!CHANGES[a].kind || CHANGES[a].kind !== CHANGES[b].kind) out.push([a, b]); });
  return out.map(ids => ({ ids, study: make(ids), points: ids.reduce((p, id) => p + cost(study, id), 0) }))
    .filter(p => !validate(Object.fromEntries(Object.entries({ ...p.study, rival: 'confounding' }).filter(([k]) => k[0] !== '_'))).length)
    .sort((a, b) => a.points - b.points || a.ids.length - b.ids.length || a.study.n_per_group - b.study.n_per_group || order(a.ids) - order(b.ids));
}
const order = ids => ids.reduce((n, id) => n * 100 + IDS.indexOf(id) + 1, 0);

// Worst case over every explanation the study leaves in play. A quick look, 200 runs at the strongest setting, throws out the hopeless ones.
const QUICK = 200;
export async function test(study, { effect, strengths, rel, seed = 1 }, run, quick = false) {
  const runs = quick ? QUICK : 1000, k = 1000 / runs, o = { rel, seed: quick ? 5 : seed, ...(quick && { runs }) };
  if (picked(study)) return { nothing: null, works: null, unheld: true, apart: false };                 // the simulator can only run one of the explanations here
  const luck = { ...study, rival: 'confounding' }, rows = [{ rival: null, d: 0, study: luck, strengths: [0], mid: 0 }];
  for (const rival of SCHEMA.rival) { const j = jobsFor(study, rival, { strengths, effect, rel }); if (j) rows.push({ rival, study: j.study, strengths: !j.dial ? [0] : (quick ? [j.hi] : [j.hi, j.mid, j.lo]).map(x => x.strength), mid: j.mid.strength, d: j.dial?.high }); }
  const mix = togetherJobs(study, { strengths, effect, rel }); if (mix) rows.push({ rival: TOGETHER, study: mix.study, strengths: (quick ? [mix.hi] : [mix.hi, mix.mid, mix.lo]).map(x => x.strength), mid: mix.mid.strength });
  const found = await Promise.all(rows.map(async r => {
    const off = await Promise.all(r.strengths.map(strength => run(r.study, { ...o, strength }))), on = await run(r.study, { ...o, strength: r.mid, effect });
    return { rival: r.rival, d: r.d, nothing: off.some(x => x.noTest) ? 1000 : Math.max(...off.map(x => x.count)) * k, works: on.noTest ? 0 : on.count * k, off: off.reduce((a, b) => b.count > a.count ? b : a), on };
  }));
  const bad = found.reduce((a, b) => b.nothing > a.nothing ? b : a), dim = found.reduce((a, b) => b.works < a.works ? b : a);
  return { nothing: bad.nothing, works: dim.works, rival: bad.rival, d: bad.d, stands: [bad.off, dim.on], apart: bad.nothing <= CUT.survives && dim.works >= CUT.sees };
}
// -> { answer: ids | null, best, tried, log }. `best` is the plan to show; when answer is null it is the nearest miss.
export async function smallest(study, opt, run = stand, { onstep = () => {}, stop = () => false } = {}) {
  const list = plans(study), log = [], failed = [];
  for (let i = 0; i < list.length; i++) {
    if (stop()) return null;
    const p = list[i], q = await test(p.study, opt, run, true); log.push({ ids: p.ids, points: p.points, quick: [q.nothing, q.works] }); onstep(p, q, i + 1, list.length);
    if (q.unheld) continue;
    const fair = !missing(p.study); if (!fair && q.nothing <= 120 && q.works >= 700) log.at(-1).unfair = true;      // the counts look good, but nothing here makes the comparison fair
    if (fair && q.nothing <= 120 && q.works >= 700) { const full = await test(p.study, opt, run); log.at(-1).full = [full.nothing, full.works]; if (full.apart) return { answer: p.ids, best: { ...p, ...full }, tried: i + 1, of: list.length, log }; }
    if (!i && opt.min > 0) { const ok = await allClear(study, opt, run); if (ok) return { answer: [], sized: true, best: { ...p, ...ok }, tried: 1, of: list.length, log }; }      // sound for a change as big as the one seen
    failed.push({ ...p, ...q });
  }
  // Nothing passed. Show the one with the most right among those that fool few, or else the one that fools fewest.
  const fair = failed.filter(p => !missing(p.study)), pool = fair.length ? fair : failed; let best = null;
  for (const p of pool.filter(p => p.nothing <= 120).sort((a, b) => b.works - a.works)) { const full = await test(p.study, opt, run); if (full.nothing <= CUT.survives) { best = { ...p, ...full }; break; } }
  if (!best && pool.length) { const p = pool.reduce((a, b) => b.nothing < a.nothing ? b : a); best = { ...p, ...await test(p.study, opt, run) }; }
  return { answer: null, best, tried: list.length, of: list.length, log };
}
// One or two changes weren't enough. Makes every fair-test change the study still needs, then adds people until it passes. Not called the smallest, because it isn't searched for.
export async function enough(study, opt, run = stand, stop = () => false) {
  let s = study; const ids = [];
  for (const id of ['random', 'before_too', 'blind', 'one_outcome', 'fixed_end', 'trace']) if (CHANGES[id].can(s) && (id !== 'before_too' || s.outcome === 'score')) { s = CHANGES[id].make(s); ids.push(id); }
  for (const id of [null, 'n2', 'n4', 'n10', 'classes5', 'classes10']) {
    if (stop()) return null; if (id && !CHANGES[id].can(s)) continue;
    const p = { ids: id ? [...ids, id] : ids, study: id ? CHANGES[id].make(s) : s }; if (missing(p.study) || picked(p.study)) continue;
    const full = await test(p.study, opt, run); if (full.apart) return { ...p, ...full };
  }
  return null;
}
