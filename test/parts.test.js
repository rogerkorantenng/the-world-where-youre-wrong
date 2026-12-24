import test from 'node:test';
import assert from 'node:assert/strict';
import { stand, block, parts, join } from '../public/app/sim.js';

const big = { n_per_group: 5000, groups: 'similar_people', assignment: 'chosen', entry: 'everyone', entry_percent: 100, baseline: true, outcome: 'score', yes_percent: 50, marking: 'objective', weeks: 6, population: 'adult', dropout_percent: 0, outcomes_tested: 5, looks: 1, classes_per_group: 0, rival: 'many_outcomes' };
test('a very big study run in blocks still gives 1,000 different runs, whoever adds them up', () => {
  const o = { strength: 0.5, seed: 1 }, p = parts(big, o);
  assert.equal(p.length, 10); assert.equal(new Set(p.map(x => x.seed)).size, 10); assert.equal(p.reduce((a, x) => a + x.runs, 0), 1000);
  const all = stand(big, o), again = join(p.map(x => block(big, x)));
  assert.equal(all.up.length, 1000); assert.deepEqual(all, again); assert.ok(new Set(all.size).size > 990);
  // Five outcomes and no effect: between one outcome's 25 in 1,000 and five separate chances at it (119).
  assert.ok(all.count > 40 && all.count < 119, String(all.count));
});
test('an ordinary study is not split', () => assert.equal(parts({ ...big, n_per_group: 1000, outcomes_tested: 1 }, {}), null));
