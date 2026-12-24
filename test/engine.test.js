// The simulator against answers known from textbooks. Tolerances are about four standard errors of the simulation.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../public/app/engine.js';
import * as S from '../public/app/sim.js';
import { lineup, survives, status } from '../public/app/lineup.js';
import { rankQuestions } from '../public/app/question.js';
import { judge, judgeChange } from '../public/app/verdict.js';

const base = { n_per_group: 30, groups: 'one', assignment: 'none', entry: 'everyone', entry_percent: 100, baseline: true, outcome: 'score', yes_percent: 50, marking: 'objective', weeks: 12, population: 'age8_11', dropout_percent: 0, outcomes_tested: 1, looks: 1, classes_per_group: 0, rival: 'maturation' };
const fair = { ...base, groups: 'similar_people', assignment: 'random_people', marking: 'judged_blind', rival: 'confounding' };
const RUNS = 20000, near = (got, want, tol, what) => assert.ok(Math.abs(got - want) <= tol, `${what}: got ${got.toFixed(4)}, expected ${want} within ${tol}`);
const any = (s, k, o = {}) => E.run(s, k, { runs: RUNS, ...o }).any;

test('t and normal tables', () => { near(E.pT(2.228, 10), .05, 1e-4, 't 10'); near(E.pT(2, 60), .05, 1e-4, 't 60'); near(E.zQuantile(.975), 1.959964, 1e-4, 'z'); });
test('a fair study is fooled 5 times in 100, half of them in the hoped-for direction', () => {
  for (const n of [10, 30, 100]) near(any({ ...fair, n_per_group: n }, .5), .05, .0062, `n=${n}`);
  near(S.stand({ ...fair }, { strength: .5, runs: RUNS }).count / RUNS, .025, .0045, 'cards');
});
test('picked for low scores: average rise matches the formula', () => {
  for (const [r, p] of [[.8, 25], [.6, 10], [.84, 6]]) {
    const s = { ...base, entry: 'extreme_scores', entry_percent: p, rival: 'regression_to_mean', n_per_group: 200 }, x = S.stand(s, { strength: r, runs: 1000, seed: 3 });
    near(x.size.reduce((a, b) => a + b, 0) / 1000, (1 - r) * E.phi(E.zQuantile(p / 100)) / (p / 100), .006, `r=${r}`);
  }
});
test('several outcomes: 1 - 0.95^m', () => { for (const m of [2, 5, 10]) near(any({ ...fair, rival: 'many_outcomes', outcomes_tested: m, n_per_group: 50 }, 0), 1 - .95 ** m, .014, `m=${m}`); });
test('repeated looks match Armitage and others', () => { for (const [L, w] of [[2, .083], [5, .142]]) near(any({ ...fair, rival: 'stopping_early', looks: L, n_per_group: 200, baseline: false }, 0, { runs: 10000 }), w, .015, `looks=${L}`); });
test('classes ignored: design-effect formula', () => near(any({ ...fair, assignment: 'random_classes', rival: 'clustering', classes_per_group: 20, n_per_group: 500, baseline: false }, .1, { runs: 5000 }), 2 * (1 - E.Phi(1.959964 / Math.sqrt(1 + 24 * .1))), .027, 'icc .1'));
test('kind marker: ordinary power formula', () => near(any({ ...fair, marking: 'judged_not_blind', rival: 'unblinded_marking', baseline: false, n_per_group: 100 }, .23), .3665, .015, 'power'));

const shapes = [base, { ...base, entry: 'extreme_scores', entry_percent: 25 }, { ...base, groups: 'everyone_else', assignment: 'chosen', entry: 'extreme_scores', entry_percent: 25 }, { ...base, groups: 'similar_people', assignment: 'chosen', baseline: false },
  { ...fair, marking: 'judged_not_blind', dropout_percent: 25, outcomes_tested: 4, looks: 3, classes_per_group: 2 }, { ...fair, outcome: 'yes_no', yes_percent: 30 }];
test('in the first world the treatment changes nobody, exactly', () => {
  let worlds = 0;
  for (const s0 of shapes) for (const rival of E.SCHEMA.rival) { const s = { ...s0, rival }; for (const k of E.sizes(s)) { assert.equal(E.audit(s, k, { worlds: 3 }).biggest, 0); worlds++; } }
  assert.equal(worlds, 162);
  near(E.audit(fair, .25, { effect: .3 }).biggest, .3, 1e-9, 'the check itself can fail');
});
test('both worlds hold the same people with the same luck', () => {
  const a = S.stand(fair, { strength: .25 }), b = S.stand(fair, { strength: .25, effect: .5 });
  for (let i = 0; i < 1000; i++) near(b.size[i] - a.size[i], .5, 1e-5, `run ${i}`);
});
test('a card needs a result at least as big as the one seen', () => {
  const o = { strength: .8 }, s = shapes[1], r = { ...s, rival: 'regression_to_mean' }, all = S.stand(r, o), big = S.stand(r, { ...o, min: .5 });
  assert.ok(all.count > 500); assert.ok(big.count < 50);
  for (let i = 0; i < 1000; i++) if (big.up[i]) assert.ok(big.size[i] >= .5 && all.up[i]);
});
test('sizes seen', () => {
  assert.equal(S.seenSize(base, { size: 'not_said' }), null); assert.equal(S.seenSize(base, { size: 'medium' }).min, .5);
  const y = { ...fair, outcome: 'yes_no', yes_percent: 30 }; assert.equal(S.seenSize(y, { yes_percent: 0 }), null); near(S.seenSize(y, { yes_percent: 50 }).min, .2, 1e-9, 'share');
});
test('one class on each side has no fair test', () => assert.equal(S.stand({ ...fair, assignment: 'random_classes', classes_per_group: 1, rival: 'clustering', _byClass: true }, { strength: .1 }).noTest, true));
test('a smaller study is never offered', () => { for (const s of shapes) for (const n of S.sizeOptions(s)) assert.ok(n >= s.n_per_group); assert.equal(S.applyChange(base, { n: 5 }).n_per_group, 30); });

test('line-up: a coin toss knocks out what it should, and leaves the marker', async () => {
  const s = { ...base, groups: 'similar_people', assignment: 'chosen', baseline: false, marking: 'judged_not_blind', n_per_group: 60 }, before = await lineup(s, { effect: .5 }), after = await lineup(S.applyChange(s, { compare: 'random' }), { effect: .5 });
  const live = l => l.rows.filter(r => r.status === 'can' || r.status === 'might').map(r => r.rival).sort();
  assert.deepEqual(live(before), ['confounding', 'selection', 'unblinded_marking']); assert.deepEqual(live(after), ['unblinded_marking']);
  assert.equal(before.sure, false); assert.equal(survives(after.rows), false);
  assert.equal(survives((await lineup(fair, { effect: .5 })).rows), true);
});
test('plain-word verdicts', () => {
  assert.equal(status({ lo: 10, mid: 20, hi: 50 }), 'cannot'); assert.equal(status({ lo: 60, mid: 80, hi: 90 }), 'can'); assert.equal(status({ lo: 0, mid: 0, hi: 275 }), 'might');
  assert.equal(judge({ n: 25, w: 900, lo: 25, hi: 30 }), 'survives'); assert.equal(judge({ n: 20, w: 120, lo: 20, hi: 30 }), 'misses'); assert.equal(judge({ n: 700, w: 1000, lo: 300, hi: 900 }), 'either');
  assert.equal(judge({ n: 0, w: 1000, lo: 0, hi: 275 }), 'depends'); assert.equal(judge({ noTest: true }), 'no_test');
  assert.equal(judgeChange({ touched: true, n0: 600, w0: 1000, n: 900, w: 1000, hi: 1000 }), 'worse'); assert.equal(judgeChange({ touched: true, n0: 600, w0: 1000, n: 25, w: 300, hi: 30 }), 'safe_but_misses');
});
test('the question asked is one the visitor left open, and the most telling', async () => {
  const q = await rankQuestions(base, ['entry', 'marking', 'looks']); assert.deepEqual(q.map(x => x.id).sort(), ['entry', 'looks', 'marking']);
  assert.ok(q[0].cards >= q[1].cards && q[1].cards >= q[2].cards); assert.equal((await rankQuestions(base, [])).length, 0);
});
