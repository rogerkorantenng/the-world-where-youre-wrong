// The simulator. Plain ES module: no Node APIs, no eval, no dependencies. Checked in test/engine.test.js.
// Units: 1 = one standard deviation (SD) of a single score in the general population.

// ---------- random numbers (seeded, so every result can be replayed) ----------
export function rng(seed) {
  let a = seed >>> 0, b = 0x9e3779b9, c = 0x243f6a88, d = 1, spare = NaN;
  const u32 = () => { // sfc32
    const t = (((a + b) | 0) + d) | 0; d = (d + 1) | 0;
    a = b ^ (b >>> 9); b = (c + (c << 3)) | 0; c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    return t >>> 0;
  };
  for (let i = 0; i < 16; i++) u32();
  const u = () => (u32() + 0.5) / 4294967296;
  const n = () => { // Marsaglia polar
    if (spare === spare) { const s = spare; spare = NaN; return s; }
    let x, y, s; do { x = 2 * u() - 1; y = 2 * u() - 1; s = x * x + y * y; } while (s >= 1);
    const m = Math.sqrt(-2 * Math.log(s) / s); spare = y * m; return x * m;
  };
  return { u, n };
}

// ---------- distributions ----------
export const phi = z => Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI);
function lgamma(x) {
  const g = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, t = x + 5.5; t -= (x + 0.5) * Math.log(t); let s = 1.000000000190015;
  for (const c of g) s += c / ++y; return -t + Math.log(2.5066282746310005 * s / x);
}
function ibeta(a, b, x) { // regularised incomplete beta, continued fraction
  if (x <= 0) return 0; if (x >= 1) return 1;
  if (x > (a + 1) / (a + b + 2)) return 1 - ibeta(b, a, 1 - x);
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  let c = 1, d = 1 - (a + b) * x / (a + 1); d = 1 / (Math.abs(d) < 1e-300 ? 1e-300 : d); let h = d;
  for (let m = 1; m < 300; m++) {
    let aa = m * (b - m) * x / ((a + 2 * m - 1) * (a + 2 * m));
    d = 1 / (1 + aa * d); c = 1 + aa / c; h *= d * c;
    aa = -(a + m) * (a + b + m) * x / ((a + 2 * m) * (a + 2 * m + 1));
    d = 1 / (1 + aa * d); c = 1 + aa / c; const e = d * c; h *= e; if (Math.abs(e - 1) < 1e-12) break;
  }
  return bt * h / a;
}
export const pT = (t, df) => ibeta(df / 2, 0.5, df / (df + t * t));            // two-sided
export const Phi = z => { const p = pT(z, 1e7) / 2; return z > 0 ? 1 - p : p; };
export function zQuantile(p) { let l = -9, h = 9; for (let i = 0; i < 70; i++) { const m = (l + h) / 2; Phi(m) < p ? l = m : h = m; } return (l + h) / 2; }
const critCache = new Map();
function tCrit(df) { // |t| needed for p < 0.05
  if (!critCache.has(df)) { let l = 1, h = 700; for (let i = 0; i < 60; i++) { const m = (l + h) / 2; pT(m, df) > 0.05 ? l = m : h = m; } critCache.set(df, h); }
  return critCache.get(df);
}

// ---------- what the language model may say ----------
export const SCHEMA = {
  n_per_group: 'int', groups: ['one', 'similar_people', 'everyone_else'],
  assignment: ['none', 'chosen', 'random_people', 'random_classes'],
  entry: ['everyone', 'extreme_scores'], entry_percent: 'int',
  baseline: 'bool', outcome: ['score', 'yes_no'], yes_percent: 'int',
  marking: ['objective', 'judged_blind', 'judged_not_blind'],
  weeks: 'int', population: ['age5_7', 'age8_11', 'age12_17', 'adult', 'recovering'],
  dropout_percent: 'int', outcomes_tested: 'int', looks: 'int', classes_per_group: 'int',
  rival: ['regression_to_mean', 'selection', 'confounding', 'maturation', 'unblinded_marking', 'dropout', 'many_outcomes', 'stopping_early', 'clustering'],
};
const RANGE = { n_per_group: [4, 5000], entry_percent: [5, 100], yes_percent: [2, 98], weeks: [0, 260], dropout_percent: [0, 70], outcomes_tested: [1, 20], looks: [1, 20], classes_per_group: [0, 500] };
export function validate(s) {
  const bad = [];
  for (const k of Object.keys(s)) if (!(k in SCHEMA)) bad.push(`unknown field ${k}`);
  for (const [k, t] of Object.entries(SCHEMA)) {
    const v = s[k];
    if (Array.isArray(t)) { if (!t.includes(v)) bad.push(`${k}: must be one of ${t.join('|')}`); }
    else if (t === 'bool') { if (typeof v !== 'boolean') bad.push(`${k}: true or false`); }
    else if (!Number.isInteger(v) || v < RANGE[k][0] || v > RANGE[k][1]) bad.push(`${k}: whole number ${RANGE[k].join(' to ')}`);
  }
  if (bad.length) return bad;
  if (s.groups === 'one' && s.assignment !== 'none') bad.push('one group cannot have an assignment');
  if (s.groups !== 'one' && s.assignment === 'none') bad.push('two groups need an assignment');
  if (s.groups === 'one' && !s.baseline) bad.push('one group with no before-measure has nothing to compare');
  if (s.groups === 'everyone_else' && s.assignment !== 'chosen') bad.push('everyone_else is never randomised');
  if (s.assignment === 'random_classes' && s.classes_per_group < 1) bad.push('random_classes needs classes_per_group');
  if (s.classes_per_group > s.n_per_group) bad.push('more classes than people');
  if (s.looks > 1 && s.n_per_group / s.looks < 3) bad.push('too few people per look');
  if (s.outcome === 'yes_no' && s.rival === 'clustering' && s.classes_per_group < 1) bad.push('clustering needs classes');
  return bad;
}
// Is the named rival possible in this study at all? Says so rather than showing a misleading 5%.
export function applies(s) {
  const r = s.rival;
  if (r === 'regression_to_mean' && (s.entry !== 'extreme_scores' || !s.baseline)) return 'people were not picked for extreme scores on the before-measure';
  if (r === 'selection' && s.groups === 'one') return 'there is only one group';
  if (r === 'unblinded_marking' && s.marking !== 'judged_not_blind') return 'marking is objective or blind';
  if (r === 'dropout' && s.dropout_percent === 0) return 'nobody dropped out';
  if (r === 'many_outcomes' && s.outcomes_tested < 2) return 'only one outcome was tested';
  if (r === 'stopping_early' && s.looks < 2) return 'results were looked at once';
  if (r === 'clustering' && (s.classes_per_group < 1 || s.groups === 'one')) return 'no classes, or only one group';
  return null;
}

// ---------- rival sizes: owned by code, never by the model. low / middle / high ----------
export function sizes(s) {
  const yr = s.weeks / 52, grow = { age5_7: [0.6, 1.0, 1.5], age8_11: [0.32, 0.4, 0.6], age12_17: [0.06, 0.2, 0.26] }[s.population];
  return {
    regression_to_mean: [0.9, 0.8, 0.6],                    // test-retest reliability (lower = more regression)
    selection: [0.05, 0.25, 0.5],                           // starting gap between groups, SD
    confounding: [0.05, 0.25, 0.5],                         // average push from the hidden cause, SD
    maturation: grow ? grow.map(g => g * yr) : s.population === 'recovering' ? [0.2, 0.5, 0.8] : [0.1, 0.25, 0.4],
    unblinded_marking: [0.06, 0.23, 0.40],                  // marker's shift, SD
    dropout: [0.2, 0.45, 0.7],                              // correlation of "leaves" with doing badly
    many_outcomes: [0.8, 0.5, 0.2],                         // correlation between outcomes
    stopping_early: [0, 0, 0],                              // no strength: the number of looks is the mechanism
    clustering: [0.01, 0.10, 0.20],                         // intraclass correlation
  }[s.rival];
}

// ---------- design changes ----------
const noRival = {};
export const FIXES = {
  comparison: s => s.groups === 'one' ? { ...s, groups: 'similar_people', assignment: 'chosen' } : s.groups === 'everyone_else' ? { ...s, groups: 'similar_people' } : s,
  random: s => ({ ...s, groups: 'similar_people', assignment: s.classes_per_group ? 'random_classes' : 'random_people' }),
  blind: s => s.marking === 'judged_not_blind' ? { ...s, marking: 'judged_blind' } : s,
  larger: s => ({ ...s, n_per_group: Math.min(5000, s.n_per_group * 4) }),
  dropouts: s => ({ ...s, dropout_percent: 0 }),             // everyone is traced and measured
  prespecify: s => ({ ...s, outcomes_tested: 1 }),
  fixed_end: s => ({ ...s, looks: 1 }),                      // extra: not in the brief's six
  class_analysis: s => ({ ...s, _byClass: true }),           // extra: not in the brief's six
};
export const applyFixes = (s, names) => names.reduce((x, f) => FIXES[f](x), s);

// ---------- one world ----------
export const TOGETHER = 'together';
// opt.strength : rival strength; opt.effect : true effect (0 in the product; non-zero only to test the auditor)
// opt.force    : undefined = as the study assigns; 0 or 1 = everyone forced off / on
// Every random draw happens BEFORE treatment is consulted, so forcing cannot change the draws.
export function makeWorld(s, opt) {
  // rival 'together': several explanations at once, opt.strength = { rival: strength }. Each does just what it does alone.
  const n = s.n_per_group, two = s.groups !== 'one', N = two ? 2 * n : n, mix = s.rival === TOGETHER ? opt.strength : null;
  const on = applies(s) === null, is = x => mix ? x in mix : on && s.rival === x, K = x => mix ? mix[x] : opt.strength;
  const rel = is('regression_to_mean') ? K('regression_to_mean') : opt.rel ?? 0.8, sr = Math.sqrt(1 - rel * rel);
  const sdA = s.baseline ? Math.sqrt(2 * (1 - rel)) : 1;     // SD of the analysed number (gain, or after-score)
  const cut = is('regression_to_mean') ? zQuantile(s.entry_percent / 100) : Infinity;
  const M = is('many_outcomes') ? s.outcomes_tested : 1, rho = is('many_outcomes') ? K('many_outcomes') : 0;
  const random = s.assignment.startsWith('random');
  const C = is('clustering') ? s.classes_per_group : 0;
  const yesCut = zQuantile(1 - s.yes_percent / 100);
  const before = new Float64Array(N * M), truth = new Float64Array(N * M), rec = new Float64Array(N * M), noise = new Float64Array(N * M);
  const treat = new Uint8Array(N), arm = new Uint8Array(N), here = new Uint8Array(N), cls = new Int32Array(N), leave = new Float64Array(N), hidden = new Float64Array(N);
  const eff = opt.effect || 0, q = is('dropout') ? s.dropout_percent / 100 : 0;
  // hidden cause: the half with more of it is the half that chose the treatment (split at the median)
  const pushPerSD = K('confounding') / (2 * phi(0) * 2);                    // makes the between-group gap equal k: E[H|H>0]-E[H|H<0]=4*phi(0)
  return function draw(R) {
    const Rn = R.n, u = C ? Float64Array.from({ length: 2 * C }, Rn) : null, amp = C ? Math.sqrt(K('clustering') / (1 - K('clustering'))) * sdA : 0;
    for (let i = 0; i < N; i++) {
      const a = i < n ? 1 : 0; arm[i] = a;
      // who gets in
      let b0 = Rn(); const mustBeExtreme = s.groups !== 'everyone_else' || a;
      if (cut < Infinity && mustBeExtreme) while (b0 > cut) b0 = Rn();
      const base = b0, later = rel * b0 + sr * Rn();
      const g = is('selection') && !random && a ? K('selection') : 0;     // group formed with a head start (stable, so on both occasions)
      let push = 0;
      if (is('confounding')) {
        if (!two) push = K('confounding');                                  // something else happened to everyone at the same time
        else {                                               // hidden cause H; if people choose, arm = (H > 0)
          let h = Rn(); if (!random) h = a ? Math.abs(h) : -Math.abs(h); hidden[i] = h; push = pushPerSD * h;
        }
      }
      if (is('maturation')) push += K('maturation');                        // everyone improves, treated or not
      cls[i] = C ? (a ? 0 : C) + (i % n) % C : 0;
      if (C) push += amp * u[cls[i]];
      for (let m = 0; m < M; m++) {
        const j = i * M + m; let x = base, y = later;
        if (rho || M > 1) { const z = Rn(); x = Math.sqrt(rho) * base + Math.sqrt(1 - rho) * z; y = Math.sqrt(rho) * later + Math.sqrt(1 - rho) * (rel * z + sr * Rn()); }
        before[j] = x + g; noise[j] = y + g + push;
      }
      leave[i] = Rn();
    }
    // ---- treatment enters the world here and nowhere earlier ----
    for (let i = 0; i < N; i++) {
      treat[i] = opt.force === undefined ? arm[i] : opt.force;
      for (let m = 0; m < M; m++) {
        const j = i * M + m;
        truth[j] = noise[j] + eff * treat[i];                // the ONLY path from treatment to the true outcome
        rec[j] = truth[j] + (is('unblinded_marking') && treat[i] ? K('unblinded_marking') : 0); // what the marker writes down
      }
      here[i] = 1;
    }
    if (q > 0) {                                             // in the treated group those doing worst tend to leave; elsewhere, at random
      for (const a of two ? [1, 0] : [1]) {
        const ids = []; for (let i = 0; i < N; i++) if (arm[i] === a) ids.push(i);
        const w = a ? K('dropout') : 0, sc = i => w * (truth[i] - (s.baseline ? before[i] : 0)) / sdA + Math.sqrt(1 - w * w) * leave[i];
        const v = new Map(ids.map(i => [i, sc(i)])); ids.sort((x, y) => v.get(x) - v.get(y));
        const out = Math.min(ids.length - 2, Math.round(q * ids.length)); for (let z = 0; z < out; z++) here[ids[z]] = 0;
      }
    }
    if (s.outcome === 'yes_no') for (let j = 0; j < N * M; j++) { before[j] = before[j] > yesCut ? 1 : 0; truth[j] = truth[j] > yesCut ? 1 : 0; rec[j] = rec[j] > yesCut ? 1 : 0; }
    return { peeks: Boolean(mix) && 'stopping_early' in mix, N, n, M, two, C, before, truth, rec, treat, arm, here, cls, hidden };
  };
}

// ---------- the test the researcher would use. Returns +1 / -1 (p < 0.05, for / against the claim) or 0 ----------
export function testName(s) {
  if (s._byClass) return 't test on class averages';
  if (s.groups === 'one') return s.outcome === 'yes_no' ? 'paired test on before/after yes-no answers' : 'paired t test, before vs after';
  if (s.outcome === 'yes_no') return 'two-proportion test on after answers';
  return s.baseline ? 't test comparing gains' : 't test comparing after scores';
}
function verdict(t, df) { return Math.abs(t) > tCrit(df) ? Math.sign(t) : 0; }
// `out`, if given, receives the size of the difference found (SD for scores, a share between -1 and 1 for yes/no).
function analyse(s, w, m, upto, out) {
  const { n, M, two, C, before, rec, here, cls } = w, gain = s.baseline && !(two && s.outcome === 'yes_no');
  const val = i => rec[i * M + m] - (gain ? before[i * M + m] : 0);
  const S = [[0, 0, 0], [0, 0, 0]];                          // [control, treated] count, mean, sum of squares
  const add = (a, v) => { const q = S[a]; q[0]++; const d = v - q[1]; q[1] += d / q[0]; q[2] += d * (v - q[1]); };
  if (s._byClass && C) {
    const sum = new Float64Array(2 * C), cnt = new Float64Array(2 * C);
    for (let i = 0; i < w.N; i++) if (here[i]) { sum[cls[i]] += val(i); cnt[cls[i]]++; }
    for (let c = 0; c < 2 * C; c++) if (cnt[c]) add(c < C ? 1 : 0, sum[c] / cnt[c]);
  } else for (let g = 0; g < (two ? 2 : 1); g++) for (let i = g * n; i < g * n + upto; i++) if (here[i]) add(g ? 0 : 1, val(i));
  const [c, t] = S;
  if (out) out.size = two ? t[1] - c[1] : t[1];
  if (!two) { const v = t[2] / (t[0] - 1); return v > 0 ? verdict(t[1] / Math.sqrt(v / t[0]), t[0] - 1) : 0; }
  const df = c[0] + t[0] - 2; if (df < 1 || c[0] < 1 || t[0] < 1) return NaN; // e.g. one class per group: no valid test exists
  if (s.outcome === 'yes_no' && !s._byClass) {
    const p = (c[0] * c[1] + t[0] * t[1]) / (c[0] + t[0]), v = p * (1 - p) * (1 / c[0] + 1 / t[0]);
    const z = v > 0 ? (t[1] - c[1]) / Math.sqrt(v) : 0; return Math.abs(z) > 1.959964 ? Math.sign(z) : 0;
  }
  const v = (c[2] + t[2]) / df * (1 / c[0] + 1 / t[0]); return v > 0 ? verdict((t[1] - c[1]) / Math.sqrt(v), df) : 0;
}
function study(s, w) {
  const L = s.rival === 'stopping_early' ? s.looks : 1;
  for (let l = 1; l <= L; l++) for (let m = 0; m < w.M; m++) { const v = analyse(s, w, m, Math.round(w.n * l / L)); if (v || v !== v) return v; } // NaN = no valid test: must not be counted as 'no effect found'
  return 0;
}
// One person's study, told the way they would tell it. They say "it worked" if any outcome, at any look, clearly
// improved (p < 0.05 in the hoped-for direction) and, when `min` is given, improved by at least that much.
// Returns { worked, size }, or null when no valid test exists.
export function tell(s, w, min = -Infinity) {
  const L = s.rival === 'stopping_early' || w.peeks ? s.looks : 1, out = { size: 0 }; let best = -Infinity;
  for (let l = 1; l <= L; l++) {
    best = -Infinity;
    for (let m = 0; m < w.M; m++) {
      const v = analyse(s, w, m, Math.round(w.n * l / L), out); if (v !== v) return null;
      if (v > 0 && out.size >= min) return { worked: true, size: out.size };
      best = Math.max(best, out.size);
    }
  }
  return { worked: false, size: best };
}
// ---------- headline ----------
export function run(s, strength, { runs = 1000, seed = 1, effect = 0, rel } = {}) {
  const R = rng(seed), draw = makeWorld(s, { strength, effect, rel }); let any = 0, pos = 0;
  for (let i = 0; i < runs; i++) { const v = study(s, draw(R)); if (v !== v) return { any: NaN, favour: NaN, runs }; if (v) any++; if (v > 0) pos++; }
  return { any: any / runs, favour: pos / runs, runs };
}
export const runRange = (s, o) => sizes(s).map(k => run(s, k, o));

// How strong must the rival be before the study is fooled `target` of the time? (null = never within the search range)
export function tippingPoint(s, target = 0.5, o) {
  const span = { regression_to_mean: [0.999, 0.05], clustering: [0, 0.95], dropout: [0, 0.99], many_outcomes: [0.999, 0], stopping_early: null }[s.rival] ?? [0, 3];
  if (!span[0] && !span[1] || applies(s)) return null;
  if (run(s, span[1], o).any < target) return null;
  let [l, h] = span; for (let i = 0; i < 9; i++) { const m = (l + h) / 2; run(s, m, o).any < target ? l = m : h = m; } return h;
}
// ---------- the zero-effect audit: same people, same draws, treatment forced on, then off ----------
export function audit(s, strength, { worlds = 20, seed = 7, effect = 0 } = {}) {
  const off = makeWorld(s, { strength, effect, force: 0 }), on = makeWorld(s, { strength, effect, force: 1 }), A = rng(seed), B = rng(seed);
  let biggest = 0, people = 0, recorded = 0;
  for (let w = 0; w < worlds; w++) {
    const a = off(A), b = on(B);
    for (let j = 0; j < a.truth.length; j++) { biggest = Math.max(biggest, Math.abs(a.truth[j] - b.truth[j])); recorded = Math.max(recorded, Math.abs(a.rec[j] - b.rec[j])); people++; }
  }
  return { biggest, recorded, people };
}
