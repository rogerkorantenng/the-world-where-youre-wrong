// An all-clear needs a fair comparison. The rule is in eval/fair/PASSMARKS.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stand, seenSize, applyChange, classOptions, sizeOptions } from '../public/app/sim.js';
import { lineup, survives, verdict, allClear, missing } from '../public/app/lineup.js';
import { smallest } from '../public/app/smallest.js';
import { unfair, changeHeadline, allOf, doing } from '../public/app/words.js';
import { keyOf } from '../public/app/runs.js';
import { sizeFrom } from '../ai/size.js';
const study = x => ({ n_per_group: 28, groups: 'one', assignment: 'none', entry: 'everyone', entry_percent: 100, baseline: true, outcome: 'score', yes_percent: 50, marking: 'objective', weeks: 2, population: 'age8_11', dropout_percent: 0, outcomes_tested: 1, looks: 1, classes_per_group: 0, ...x });
const remember = () => { const m = new Map(); return (s, o) => { const k = keyOf(s, o); if (!m.has(k)) m.set(k, stand(s, o)); return m.get(k); }; };
const CASES = [
  ['one class, nobody to compare with', study({}), 'nobody'],
  ['one class a side, chosen by a coin', study({ groups: 'similar_people', assignment: 'random_classes', classes_per_group: 1 }), 'one_class'],
  ['office workers who chose', study({ n_per_group: 40, groups: 'similar_people', assignment: 'chosen', population: 'adult', weeks: 6 }), 'chose'],
];
for (const [name, s, lacks] of CASES) test(`${name}: nothing simulated reaches it, and it still gets no all-clear`, async () => {
  const run = remember(), z = seenSize(s, { size: 'large' }), o = { min: z.min, effect: z.sd }, L = await lineup(s, o, run), r = L.rows[0];
  assert.ok(survives(L), 'the case that used to slip through'); assert.equal(L.missing, lacks); assert.equal(await allClear(s, o, run), null);
  assert.equal(verdict(L, { n: r.mid, w: r.works, lo: r.lo, hi: r.hi }, 900), 'unfair');
  const q = await smallest(s, o, run); assert.notDeepEqual(q.answer, []); assert.equal(missing(q.best.study), null, 'the change it offers is a fair comparison');
});
test('people chosen one by one need no classes, and whole classes need more than one a side', () => {
  const two = { groups: 'similar_people' };
  assert.equal(missing(study({ ...two, assignment: 'random_people' })), null); assert.equal(missing(study({ ...two, assignment: 'random_classes', classes_per_group: 2 })), null);
  assert.equal(missing(study({ ...two, assignment: 'random_people', classes_per_group: 1 })), 'one_class'); assert.equal(missing(study({ groups: 'everyone_else', assignment: 'chosen' })), 'chose');
});
test('more classes of the same size take the place of more people in the one class', () => {
  const s = CASES[1][1]; assert.deepEqual(classOptions(s), [1, 5, 10]); assert.deepEqual(sizeOptions(s), [28]); assert.deepEqual(classOptions(CASES[0][1]), []);
  const t = applyChange(s, { classes: 5 }); assert.deepEqual([t.n_per_group, t.classes_per_group], [140, 5]); assert.deepEqual(classOptions({ ...s, n_per_group: 900 }), [1, 5]);
  assert.equal(doing(['by_class', 'classes5'], 'pupils'), 'compare group with group, and have five classes or teams this size on each side');
});
test('the page names what is missing, and uses the line it already had for one class', () => {
  assert.equal(unfair('one_class').title, changeHeadline('no_test')); assert.match(unfair('nobody', 'pupils').why, /nobody to compare the pupils with/); assert.match(unfair('chose').why, /Chance didn’t decide/);
  assert.equal(allOf(2), 'both'); assert.equal(allOf(3), 'all three');
});

const two = study({ groups: 'similar_people', assignment: 'random_people' }), one = study({});
const size = (t, s = two, q = t) => sizeFrom(q, t, s)?.sd ?? null;
test('a size is worked out from two averages with standard deviations', () => {
  assert.equal(size('The app group scored higher (M = 14.0, SD = 4.0) than the control group (M = 12.0, SD = 4.0).'), 0.5);
  assert.equal(size('Scores were 14.0 ± 4.0 with the app and 12.0 ± 4.0 without. Data are mean ± SD.', two, 'Scores were 14.0 ± 4.0'), 0.5);
  assert.equal(size('Mean (SD) knowledge was 14.0 (4.0) in one arm and 12.0 (4.0) in the other.'), 0.5);
  assert.equal(size('Pain fell from 6.0 (SD 2.0) before the course to 4.4 (SD 2.0) after it.', one), 0.8);
  assert.equal(size('The means were 10 (SD 3) and 13 (SD 5).'), 0.73);
});
test('and is left alone when the numbers could mean something else', () => {
  assert.equal(size('Scores were 14.0 ± 4.0 with the app and 12.0 ± 4.0 without.'), null, 'the paper never says ± is a standard deviation');
  assert.equal(size('Scores were 14.0 ± 0.4 and 12.0 ± 0.4 (mean ± SEM; SD in the supplement).'), null);
  assert.equal(size('The mean change was 3.0 (SD 4.0) with the app and 1.0 (SD 4.0) without.'), null);
  assert.equal(size('The app group rose from 10 (SD 2) to 15 (SD 3).'), null, 'one group before and after, in a study with two');
  assert.equal(size('Women scored 10 (SD 2) and men 15 (SD 3).', one), null); assert.equal(size('Scores were 10 (SD 2), 12 (SD 2) and 15 (SD 3).'), null);
  assert.equal(size('The average was 14.0 (SD 4.0).'), null); assert.equal(sizeFrom('', 'x', two), null);
});
