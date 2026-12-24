// Runs every rival explanation the design allows and sorts them by what they can do. No AI and no hand-picking.
import { SCHEMA, applies, TOGETHER } from './engine.js';
import { dial, stand, picked } from './sim.js';
import { CUT, judge } from './verdict.js';

// The runs needed for one rival: nothing-world at the weakest, middle and strongest believable setting, works-world at the middle.
export function jobsFor(study, rival, { strengths, min, effect, rel, seed = 1 } = {}) {
  const s = { ...study, rival };
  if (applies(s) || cancelled(study, rival)) return null;
  const d = dial(s, strengths?.[rival]), at = x => (d ? d.toStrength(x) : 0), o = { min, rel, seed };
  return { study: s, dial: d,
    lo: { ...o, strength: at(d?.low) }, mid: { ...o, strength: at(d?.mid) }, hi: { ...o, strength: at(d?.high) },
    works: { ...o, strength: at(d?.mid), effect } };
}
// Every explanation the design leaves in play, running at once in the same study, each at its own settings. Null when fewer than two are.
export function togetherJobs(study, opt = {}) {
  const jobs = picked(study) ? [] : SCHEMA.rival.map(rival => [rival, jobsFor(study, rival, opt)]).filter(([, j]) => j);
  if (jobs.length < 2) return null;
  const at = k => ({ ...jobs[0][1][k], strength: Object.fromEntries(jobs.map(([rival, j]) => [rival, j[k].strength])) });
  return { study: { ...study, rival: TOGETHER }, names: jobs.map(([rival]) => rival), lo: at('lo'), mid: at('mid'), hi: at('hi'), works: at('works') };
}
// Where chance decided who got it, no hidden difference can favour one side. What luck is left is already in every run.
export const byChance = (study, rival) => study.assignment.startsWith('random') && (rival === 'selection' || rival === 'confounding');
// Time passes for both groups, so it can't open a gap between them.
export const cancelled = (study, rival) => byChance(study, rival) || (study.groups !== 'one' && rival === 'maturation');
// can: fools people even at its weakest believable setting. might: only if strong enough. cannot: not even at its strongest.
export function status({ blocked, noTest, lo, mid, hi }) {
  if (blocked) return 'blocked';
  if (noTest) return 'no_test';
  const top = Math.max(lo, mid, hi), low = Math.min(lo, mid, hi);
  return top <= CUT.survives ? 'cannot' : low > CUT.survives ? 'can' : 'might';
}
const RANK = { no_test: 0, can: 1, might: 1, cannot: 2, blocked: 3 };
// `run(study, opt)` returns a stand or a promise of one, so the page can use its workers and the tests can run directly.
export async function lineup(study, opt, run = stand) {
  const mix = togetherJobs(study, opt), all = mix && Promise.all(['lo', 'mid', 'hi', 'works'].map(k => run(mix.study, mix[k])));
  const [rows, ran] = await Promise.all([Promise.all(SCHEMA.rival.map(async rival => {
    const j = jobsFor(study, rival, opt);
    if (picked(study) && rival !== 'regression_to_mean') return { rival, blocked: true, unheld: true, status: 'blocked' };   // the simulator only picks people in that one world
    if (!j) return { rival, blocked: true, status: 'blocked' };
    const same = !j.dial, lo = run(j.study, j.lo), [a, b, c, w] = await Promise.all([lo, same ? lo : run(j.study, j.mid), same ? lo : run(j.study, j.hi), run(j.study, j.works)]);
    const row = { rival, noTest: a.noTest, lo: a.count, mid: b.count, hi: c.count, works: w.count, dial: j.dial };
    return { ...row, status: status(row) };
  })), all]);
  rows.sort((a, b) => RANK[a.status] - RANK[b.status] || (b.mid ?? 0) - (a.mid ?? 0) || (b.hi ?? 0) - (a.hi ?? 0));
  let together = null;
  if (mix) { const [a, b, c, w] = ran; together = { names: mix.names, noTest: a.noTest, lo: a.count, mid: b.count, hi: c.count, works: w.count }; together.status = status(together); }
  return { rows, together, missing: missing(study), first: rows[0].rival, sure: sureFirst(rows) };
}
// The first row is only called the strongest if its weakest setting beats every other row's strongest one.
export function sureFirst(rows) {
  const live = rows.filter(r => r.status === 'can' || r.status === 'might');
  return live.length > 0 && live.slice(1).every(r => live[0].lo > r.hi);
}
// What stops this from getting an all-clear, whatever the counts, or null. The rules are in eval/fair/PASSMARKS.md and eval/gaps/PASSMARKS.md.
export function missing(s) {
  if (s.groups === 'one') return 'nobody';
  if (!s.assignment.startsWith('random')) return 'chose';
  if (s.classes_per_group === 1) return 'one_class';                          // people chosen one by one, in no classes, need none
  if (s.classes_per_group > 0 && s.classes_per_group < CUT.classes) return 'few_classes';
  if (s.marking === 'judged_not_blind') return 'knew';
  if (s.dropout_percent > CUT.left) return 'left';
  return s.outcomes_tested > CUT.tries ? 'many' : s.looks > CUT.tries ? 'looks' : null;
}
export const alone = rows => rows.every(r => (r.status === 'cannot' || r.status === 'blocked') && !r.unheld);      // no single explanation does it
export const survives = ({ rows, together }) => alone(rows) && (!together || together.status === 'cannot');         // and neither do all of them at once
// The headline for the explanation in view. `sees`: how many see any clear improvement where it works.
export function verdict(L, { n, w, lo, hi, noTest }, sees = 0) {
  const kind = judge({ n, w, lo, hi, noTest }), clear = survives(L), mixed = L.together && !clear;
  if (kind === 'leans' && mixed && L.together.hi / w >= CUT.unclear) return alone(L.rows) ? 'together' : 'mixed';
  if (kind !== 'survives' && !(kind === 'misses' && sees >= CUT.misses)) return kind;                              // a bar set at the true size is missed half the time by luck alone
  return clear ? (L.missing ? 'unfair' : L.works < CUT.sees ? 'misses' : 'survives') : alone(L.rows) && mixed ? 'together' : 'this_fails';
}
// How many see any clear improvement where it works, at the fewest, over every explanation in play.
export async function seeing(study, opt, run = stand) {
  const s = { ...study, rival: 'confounding' }, o = { ...opt, min: undefined };
  const [L, b] = await Promise.all([lineup(study, o, run), run(s, { min: undefined, rel: opt.rel, seed: opt.seed ?? 1, strength: 0, effect: opt.effect })]);
  return Math.min(b.count, ...[...L.rows.filter(r => r.status !== 'blocked'), ...(L.together ? [L.together] : [])].map(r => r.noTest ? 0 : r.works));
}
// Is the study fine as it was? The first screen and the search for the smallest change both ask this.
export async function allClear(study, opt, run = stand) {
  if (missing(study)) return null;
  const L = await lineup(study, opt, run); if (!survives(L)) return null;
  const works = await seeing(study, opt, run); if (works < CUT.sees) return null;
  const j = jobsFor(study, L.first, opt), luck = { ...study, rival: 'confounding' }, o = { min: opt.min, rel: opt.rel, seed: 1, strength: 0 }, [s, off, on] = j ? [j.study, j.mid, j.works] : [luck, o, { ...o, effect: opt.effect }];
  const [a, b, any] = await Promise.all([run(s, off), run(s, on), run(s, { ...on, min: undefined })]), row = j ? L.rows[0] : { lo: a.count, hi: a.count };
  return verdict({ ...L, works }, { n: a.count, w: b.count, lo: row.lo, hi: row.hi, noTest: a.noTest }, any.count) === 'survives' ? { nothing: a.count, works: b.count, sees: works, stands: [a, b] } : null;
}
