// Weaknesses that rule out an all-clear in a randomised study. The rule is in eval/gaps/PASSMARKS.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stand, seenSize } from '../public/app/sim.js';
import { lineup, survives, verdict, allClear, seeing, missing } from '../public/app/lineup.js';
import { smallest } from '../public/app/smallest.js';
import { settle, needsClasses, BLANK } from '../public/app/form.js';
import { unfair, weak } from '../public/app/words.js';
import { CUT } from '../public/app/verdict.js';
import { QUESTIONS } from '../public/app/question.js';
import { keyOf } from '../public/app/runs.js';
const base = { ...BLANK.study, n_per_group: 48, groups: 'similar_people', assignment: 'random_people' };
const remember = () => { const m = new Map(); return (s, o) => { const k = keyOf(s, o); if (!m.has(k)) m.set(k, stand(s, o)); return m.get(k); }; };
const WEAK = [
  ['people rated themselves and knew who had it', { marking: 'judged_not_blind' }, 'large', 'knew', ['blind'], /judged by someone who knew/],
  ['60 in 100 dropped out', { dropout_percent: 60 }, 'large', 'left', ['trace'], /60 in 100 gone/],
  ['20 different results checked', { n_per_group: 15, outcomes_tested: 20 }, 'large', 'many', ['one_outcome'], /20 results checked/],
  ['two classes a side', { n_per_group: 28, assignment: 'random_classes', classes_per_group: 2 }, 'large', 'few_classes', ['by_class', 'classes5'], /only two classes/],
  ['the results were looked at ten times', { looks: 10 }, 'large', 'looks', ['fixed_end'], /10 looks/],
];
for (const [name, change, size, lacks, next, title] of WEAK) test(`${name}: chance decided and nothing gets this far, but there is no all-clear`, async () => {
  const s = { ...base, ...change }, z = seenSize(s, { size }), o = { min: z.min, effect: z.sd }, run = remember(), L = await lineup(s, o, run);
  assert.ok(survives(L), 'the case that used to slip through'); assert.equal(L.missing, lacks); assert.equal(await allClear(s, o, run), null);
  assert.equal(verdict(L, { n: 0, w: 474, lo: 0, hi: 0 }, 900), 'unfair'); assert.match(unfair(lacks, 'pupils', s).title, title); assert.ok(unfair(lacks).why);
  const q = await smallest(s, o, run); assert.deepEqual(q.answer, next); assert.equal(missing(q.best.study), null);
});
test('four people a side: nothing fools them, but too few would see a real effect', async () => {
  const s = { ...base, n_per_group: 4 }, z = seenSize(s, { size: 'huge' }), o = { min: z.min, effect: z.sd }, run = remember(), L = await lineup(s, o, run);
  assert.ok(survives(L)); assert.equal(L.missing, null); L.works = await seeing(s, o, run); assert.ok(L.works >= CUT.misses && L.works < CUT.sees, String(L.works));
  assert.equal(verdict(L, { n: 5, w: 441, lo: 5, hi: 5 }, L.works), 'misses'); assert.equal(await allClear(s, o, run), null); assert.match(weak(L.works), /only \d+ of 1,000/);
  assert.deepEqual((await smallest(s, o, run)).answer, ['n2']);
});
test('at the cut-offs themselves a study is still judged by its counts', () => {
  assert.equal(missing({ ...base, dropout_percent: 20, outcomes_tested: 5, looks: 5, marking: 'judged_blind' }), null);
  assert.equal(missing({ ...base, dropout_percent: 21 }), 'left'); assert.equal(missing({ ...base, outcomes_tested: 6 }), 'many'); assert.equal(missing({ ...base, looks: 6 }), 'looks');
});
test('nobody saying how many classes is not the same as two', async () => {
  const s = settle({ ...base, assignment: 'random_classes' }); assert.equal(s.classes_per_group, 1); assert.ok(needsClasses(s)); assert.equal(needsClasses(base), false);
  assert.equal(settle({ ...s, classes_per_group: 6 }).classes_per_group, 6); assert.equal(await allClear(s, { min: .8, effect: .8 }, remember()), null);
  const q = QUESTIONS.find(q => q.id === 'classes'); assert.ok(q.only(s)); assert.equal(q.only(base), false);
});
