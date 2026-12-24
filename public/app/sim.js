// Turns a study into two stands of people. Pure functions: used by the worker and by the tests.
import { rng, makeWorld, tell, sizes, applies, Phi, zQuantile, TOGETHER } from './engine.js';
import { CUT } from './verdict.js';

export const SEATS = 1000;

// One stand: the same study run once by each of `runs` people. Seat i is run i. The same seed gives the same
// people and the same luck whatever the effect, so the two stands differ only in whether the treatment works.
export function stand(study, opt) { const p = parts(study, opt); return p ? join(p.map(o => block(study, o))) : block(study, opt); }
// A very big study is run in ten blocks, each with its own seed, so several workers can share it. The answer is the same however many there are.
export function parts(study, opt) {
  const { runs = SEATS, seed = 1 } = opt, has = r => study.rival === r || (study.rival === TOGETHER && r in opt.strength);
  const load = study.n_per_group * (has('many_outcomes') ? study.outcomes_tested : 1) * (has('regression_to_mean') ? 25 / study.entry_percent : 1) * (has('dropout') ? 5 : 1);
  return runs < SEATS || load < 20_000 ? null : Array.from({ length: 10 }, (_, k) => ({ ...opt, runs: runs / 10, seed: seed * 7919 + k }));
}
export function join(blocks) {
  const n = blocks.reduce((a, b) => a + b.up.length, 0), up = new Uint8Array(n), size = new Float32Array(n); let i = 0, count = 0;
  for (const b of blocks) { up.set(b.up, i); size.set(b.size, i); i += b.up.length; count += b.count; }
  return { noTest: blocks.some(b => b.noTest), count, up, size };
}
export function block(study, { strength, effect = 0, rel, min = -Infinity, runs = SEATS, seed = 1 }) {
  const R = rng(seed), draw = makeWorld(study, { strength, effect, rel });
  const up = new Uint8Array(runs), size = new Float32Array(runs);
  let count = 0;
  for (let i = 0; i < runs; i++) {
    const t = tell(study, draw(R), min);
    if (!t) return { noTest: true, count: 0, up, size };
    size[i] = t.size; if (t.worked) { up[i] = 1; count++; }
  }
  return { noTest: false, count, up, size };
}

// ---------- the dial: how strong the rival explanation is ----------
// Every dial runs from "not at all" upwards, so moving it right always means a stronger rival.
const FLIPPED = { regression_to_mean: true, many_outcomes: true };       // the engine's number falls as the rival grows
const round = x => Math.round(x * 1000) / 1000;
export function dial(study, override) {
  if (study.rival === 'stopping_early') return null;                       // the number of looks is a fact, not a guess
  const flip = FLIPPED[study.rival], raw = override ? [override.low, override.mid, override.high] : sizes(study);
  const [low, mid, high] = raw.map(v => round(flip ? 1 - v : v));
  const cap = { regression_to_mean: 0.95, many_outcomes: 1, dropout: 0.95, clustering: 0.6 }[study.rival] ?? 3;
  const max = round(Math.min(cap, Math.max(high * 1.4, high + 0.02)));
  const min = study.rival === 'regression_to_mean' ? 0.01 : 0;             // a test with no wobble at all does not exist
  return { min, low, mid, high, max, toStrength: d => round(flip ? 1 - d : d) };
}
// strengths to draw along the track: always includes the three marked points
export function ticks(d) {
  const inside = [d.min, (d.min + d.low) / 2, d.low, (d.low + d.mid) / 2, d.mid, d.mid + (d.high - d.mid) / 3, d.mid + 2 * (d.high - d.mid) / 3, d.high, d.max];
  return [...new Set(inside.map(round))].sort((a, b) => a - b);
}

// ---------- how big an improvement ----------
export const SIZE = { small: 0.2, medium: 0.5, large: 0.8, huge: 1.2 };   // conventional labels (Cohen 1988); "huge" is ours
export const beats = sd => Math.round(100 * Phi(sd));                      // an average treated person now beats this many in 100

const probit = share => zQuantile(Math.min(0.9999, Math.max(0.0001, share)));
// What the visitor saw, in engine units: `min` is what a card must reach, `sd` the same thing in standard deviations.
// One group, picked for being extreme, with a yes-or-no result: the share before says nothing about the usual spread.
// So the effect in the second world is found by trying: the smallest one that gives a result this big on average.
export const picked = s => s.outcome === 'yes_no' && s.groups === 'one' && s.entry === 'extreme_scores';
export function effectFor(study, need) {
  const s = { ...study, rival: 'regression_to_mean' }, strength = sizes(s)[1];
  const average = effect => stand(s, { strength, effect, runs: 60, seed: 11 }).size.reduce((a, b) => a + b, 0) / 60;
  let lo = 0, hi = 6; if (average(hi) < need) return undefined;
  for (let i = 0; i < 9; i++) { const m = (lo + hi) / 2; average(m) < need ? lo = m : hi = m; }
  return round(hi);
}
export function seenSize(study, seen) {
  if (!seen) return null;
  if (study.outcome === 'yes_no') {
    const p = seen.yes_percent, base = seen.base_percent ?? study.yes_percent;
    if (p == null || p <= base) return null;
    const need = (p - base) / 100;
    if (picked(study)) return { min: need, sd: effectFor(study, need) };
    // From 0 or 100 there is no spread to measure against, so the size has no meaning in standard deviations.
    const sd = base < 1 ? undefined : probit(p / 100) - probit(base / 100);
    return { min: (p - base) / 100, sd };
  }
  const sd = seen.sd ?? SIZE[seen.size];
  return sd > 0 ? { min: sd, sd } : null;
}

// ---------- other explanations the form can hold for this study ----------
const ORDER = ['regression_to_mean', 'confounding', 'selection', 'maturation', 'unblinded_marking', 'dropout', 'many_outcomes', 'stopping_early', 'clustering'];
export function otherRivals(study) {
  const random = study.assignment.startsWith('random'), one = study.groups === 'one';
  return ORDER.filter(rival => {
    if (rival === study.rival || applies({ ...study, rival })) return false;
    if (random && (rival === 'confounding' || rival === 'selection')) return false; // chance already dealt with it
    if (rival === 'selection' && study.baseline) return false;                       // measuring before as well cancels a head start
    if (!one && rival === 'maturation') return false;                                // both groups grow alike
    if (rival === 'regression_to_mean' && study.groups === 'similar_people') return false; // both picked the same way
    return true;
  });
}

// ---------- changing the study ----------
// `change` holds only what the visitor touched. A smaller study is never an option.
export function applyChange(study, change = {}) {
  let s = { ...study };
  const c = change.compare;
  if (c === 'everyone_else' || c === 'similar_people') s = { ...s, groups: c, assignment: 'chosen' };
  if (c === 'random') s = { ...s, groups: 'similar_people', assignment: s.classes_per_group ? 'random_classes' : 'random_people' };
  if (change.classes > study.classes_per_group && classOptions(study).includes(change.classes)) { s.n_per_group = classSize(study) * change.classes; s.classes_per_group = change.classes; }   // more classes of the same size
  if (change.n > study.n_per_group) s.n_per_group = Math.min(5000, change.n);
  if (change.blind) s.marking = 'judged_blind';
  if (change.trace) s.dropout_percent = 0;
  if (change.one_outcome) s.outcomes_tested = 1;
  if (change.fixed_end) s.looks = 1;
  if (change.by_class) s._byClass = true;
  return s;
}
export function compareOptions(study) {
  if (study.assignment.startsWith('random')) return [];
  if (study.groups === 'one') return ['as_is', 'random', 'similar_people', 'everyone_else'];
  if (study.groups === 'everyone_else') return ['as_is', 'random', 'similar_people'];
  return ['as_is', 'random'];
}
// One, two or three classes or teams on each side can't rule out luck in how they were shared out. More of them can. More people in the same few can't.
const fewClasses = s => s.groups !== 'one' && s.classes_per_group > 0 && s.classes_per_group < CUT.classes;
const classSize = s => Math.round(s.n_per_group / s.classes_per_group);
export const classOptions = s => fewClasses(s) ? [s.classes_per_group, 5, 10].filter(k => k === s.classes_per_group || classSize(s) * k <= 5000) : [];
export function sizeOptions(study) {
  if (fewClasses(study)) return [study.n_per_group];
  const n = study.n_per_group;
  return [...new Set([n, 2 * n, 4 * n, 10 * n].map(x => Math.min(5000, x)))];
}
export function switchOptions(study) {
  const s = [];
  if (study.marking === 'judged_not_blind') s.push('blind');
  if (study.dropout_percent > 0) s.push('trace');
  if (study.outcomes_tested > 1) s.push('one_outcome');
  if (study.looks > 1) s.push('fixed_end');
  if (study.classes_per_group > 0) s.push('by_class');
  return s;
}
