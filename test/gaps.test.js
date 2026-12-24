// An all-clear takes the same test as any change we suggest. The rule is in eval/gaps/PASSMARKS.md.
import test from 'node:test';
import assert from 'node:assert/strict';
import { stand, seenSize } from '../public/app/sim.js';
import { lineup, survives, verdict, allClear, soundness } from '../public/app/lineup.js';
import { smallest, test as passes } from '../public/app/smallest.js';
import { settle, needsClasses, BLANK } from '../public/app/form.js';
import { gap, headline } from '../public/app/words.js';
import { QUESTIONS } from '../public/app/question.js';
import { keyOf } from '../public/app/runs.js';
const base = { ...BLANK.study, n_per_group: 48, groups: 'similar_people', assignment: 'random_people' };
const remember = () => { const m = new Map(); return (s, o) => { const k = keyOf(s, o); if (!m.has(k)) m.set(k, stand(s, o)); return m.get(k); }; };
const WEAK = [
  ['people rated themselves and knew who had it', { marking: 'judged_not_blind' }, 'large', 'smaller', ['blind']],
  ['60 in 100 dropped out', { dropout_percent: 60 }, 'large', 'smaller', ['trace']],
  ['20 different results checked', { n_per_group: 15, outcomes_tested: 20 }, 'large', 'smaller', ['one_outcome']],
  ['the results were looked at ten times', { looks: 10 }, 'large', 'smaller', ['fixed_end']],
  ['four people a side', { n_per_group: 4 }, 'huge', 'misses', ['n2']],
];
for (const [name, change, size, part, next] of WEAK) test(`${name}: chance decided and nothing gets this far, but there is no all-clear`, async () => {
  const s = { ...base, ...change }, z = seenSize(s, { size }), o = { min: z.min, effect: z.sd }, run = remember(), L = await lineup(s, o, run);
  assert.ok(survives(L), 'the case that used to slip through'); assert.equal(L.missing, null);
  L.sound = await soundness(s, o, run); assert.equal(L.sound.gap, part); assert.equal(await allClear(s, o, run), null);
  assert.equal(verdict(L, { n: 0, w: 474, lo: 0, hi: 0 }, 900), part); assert.deepEqual((await smallest(s, o, run)).answer, next);
});
test('the first screen and the search ask the same thing of a study', async () => {
  for (const change of [{}, { n_per_group: 15 }, { dropout_percent: 10, marking: 'judged_blind' }, { dropout_percent: 20 }, { outcomes_tested: 3 }, { n_per_group: 30, looks: 3 }]) {
    const s = { ...base, ...change }, o = { min: .5, effect: .5 }, run = remember(), q = await soundness(s, o, run), t = await passes(s, o, run);
    assert.deepEqual([q.nothing, q.works, !q.gap], [t.nothing, t.works, t.apart]);
    assert.equal(Boolean(await allClear(s, o, run)), (await smallest(s, o, run)).answer?.length === 0);
  }
});
test('the page says which part failed, with its count', () => {
  assert.match(headline('smaller', {}), /smaller one can/); assert.match(gap({ gap: 'smaller', nothing: 870, rival: 'unblinded_marking' }), /up to 870 of 1,000 .* “the marker knew”/); assert.match(gap({ gap: 'misses', works: 613 }), /only 613 .* at least 800/);
});
test('nobody saying how many classes is not the same as two', async () => {
  const s = settle({ ...base, assignment: 'random_classes' }); assert.equal(s.classes_per_group, 1); assert.ok(needsClasses(s)); assert.equal(needsClasses(base), false);
  assert.equal(settle({ ...s, classes_per_group: 6 }).classes_per_group, 6); assert.equal(await allClear(s, { min: .8, effect: .8 }, remember()), null);
  const q = QUESTIONS.find(q => q.id === 'classes'); assert.ok(q.only(s)); assert.equal(q.only(base), false);
});
