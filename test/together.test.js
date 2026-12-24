// Explanations running together. The rule is in eval/together/PASSMARKS.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { stand, seenSize, SIZE } from '../public/app/sim.js';
import { lineup, survives, alone, verdict, togetherJobs, allClear, jobsFor } from '../public/app/lineup.js';
import { smallest } from '../public/app/smallest.js';
import { TOGETHER } from '../public/app/engine.js';
import { CUT } from '../public/app/verdict.js';
import { keyOf } from '../public/app/runs.js';
import { headline, names } from '../public/app/words.js';
import { COPY } from '../public/app/copy.js';
const read = p => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')), stories = read('public/data/stories.json').filter(x => COPY[x.id]), saved = read('public/data/smallest.json');
const remember = () => { const m = new Map(); return (s, o) => { const k = keyOf(s, o); if (!m.has(k)) m.set(k, stand(s, o)); return m.get(k); }; };
const trial = { n_per_group: 60, groups: 'similar_people', assignment: 'random_people', entry: 'everyone', entry_percent: 100, baseline: true, outcome: 'score', yes_percent: 50, marking: 'objective', weeks: 12, population: 'adult', dropout_percent: 0, outcomes_tested: 1, looks: 1, classes_per_group: 0 };
// People picked in a bad week, nobody to compare them with, rating themselves, 19% gone by the end, several things measured.
const weak = { ...trial, n_per_group: 48, groups: 'one', assignment: 'none', entry: 'extreme_scores', entry_percent: 25, marking: 'judged_not_blind', weeks: 6, dropout_percent: 19, outcomes_tested: 4 };

test('a weak pilot that no single explanation can account for gets no all-clear', async () => {
  const run = remember(), o = { min: .76, effect: .76 }, L = await lineup(weak, o, run), r = L.rows[0];
  assert.ok(alone(L.rows), 'the case that used to slip through'); assert.equal(survives(L), false); assert.ok(L.together.mid > 900);
  assert.equal(verdict(L, { n: r.mid, w: r.works, lo: r.lo, hi: r.hi }), 'together'); assert.equal(await allClear(weak, o, run), null);
  assert.deepEqual([...L.together.names].sort(), ['confounding', 'dropout', 'many_outcomes', 'maturation', 'regression_to_mean', 'unblinded_marking']);
  assert.notDeepEqual((await smallest(weak, o, run)).answer, []);
});
test('a sound randomised study keeps its all-clear, and so does one where a tenth left', async () => {
  for (const s of [trial, { ...trial, marking: 'judged_blind', dropout_percent: 10 }, { ...trial, marking: 'judged_blind', dropout_percent: 10, outcomes_tested: 3 }]) {
    const run = remember(), o = { min: .5, effect: .5 }; assert.ok(await allClear(s, o, run)); assert.deepEqual((await smallest(s, o, run)).answer, []);
  }
});
test('a result too big for any clear improvement to be the test still agrees on both screens', async () => {
  const s = { ...trial, dropout_percent: 20, marking: 'judged_blind' }, run = remember(), o = { min: .5, effect: .5 }, r = await smallest(s, o, run), c = await allClear(s, o, run);
  assert.deepEqual(r.answer, []); assert.equal(r.sized, true); assert.deepEqual([r.best.nothing, r.best.works], [c.nothing, c.works]);
});
for (const x of stories) test(`${x.id}: the headline and the next screen agree`, async () => {
  const { rival, ...s } = x.study_by_hand, seen = seenSize(s, x.seen), o = { strengths: x.strengths, min: seen?.min, effect: seen?.sd ?? SIZE.medium };
  assert.equal(Boolean(await allClear(s, o, remember())), saved[x.id].answer?.length === 0);
});
test('together, one explanation does exactly what it does alone', () => {
  for (const rival of ['regression_to_mean', 'confounding', 'maturation', 'unblinded_marking', 'dropout', 'many_outcomes']) {
    const j = jobsFor(weak, rival, {}), a = stand(j.study, j.mid), b = stand({ ...weak, rival: TOGETHER }, { ...j.mid, strength: { [rival]: j.mid.strength } });
    assert.deepEqual([...a.up], [...b.up], rival);
  }
  const peek = { ...trial, looks: 5 }, j = jobsFor(peek, 'stopping_early', {});
  assert.deepEqual([...stand(j.study, j.mid).up], [...stand({ ...peek, rival: TOGETHER }, { ...j.mid, strength: { stopping_early: 0 } }).up]);
});
test('nothing to combine when fewer than two are in play', () => { assert.equal(togetherJobs(trial), null); assert.equal(togetherJobs({ ...trial, dropout_percent: 10 }), null); assert.equal(togetherJobs({ ...trial, dropout_percent: 10, outcomes_tested: 2 }).names.length, 2); });
test('“so many times as common” is not said when all of them at once would do it', () => {
  const rows = [{ status: 'might', hi: 100 }], v = { n: 10, w: 1000, lo: 0, hi: 100 };
  assert.equal(verdict({ rows, together: { status: 'might', hi: 900 } }, v), 'mixed'); assert.equal(verdict({ rows, together: { status: 'might', hi: 1000 * CUT.unclear - 1 } }, v), 'leans'); assert.equal(verdict({ rows, together: null }, v), 'leans');
});
test('the headline is plain and the explanations are named', () => {
  assert.equal(headline('together', { many: 'three' }), 'No single explanation does this alone. Together, these three can.');
  assert.equal(names(['dropout', 'unblinded_marking']), '“the strugglers left” and “the marker knew”');
});
test('every script the page loads parses as a module', () => {
  const dir = new URL('../public/app/', import.meta.url);
  for (const f of readdirSync(dir).filter(f => f.endsWith('.js'))) { const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: readFileSync(new URL(f, dir)) }); assert.equal(r.status, 0, `${f}: ${r.stderr}`); }
});
