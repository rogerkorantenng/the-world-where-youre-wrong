// The runs shipped with the true stories must be exactly what the simulator gives today.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runsFor, readingOf } from '../scripts/ready.js';
import { pack, unpack } from '../public/app/runs.js';
import { stand } from '../public/app/sim.js';
import { COPY } from '../public/app/copy.js';
const read = p => JSON.parse(readFileSync(new URL(`../public/data/${p}`, import.meta.url), 'utf8')), all = read('stories.json');
for (const id of Object.keys(COPY)) test(`${id}: saved runs match a fresh run`, async () => {
  const x = all.find(s => s.id === id), saved = read(`ready/${id}.json`), fresh = await runsFor(x);
  assert.deepEqual(saved.reading, readingOf(x));
  assert.deepEqual(Object.keys(saved.runs), Object.keys(fresh));
  for (const k in fresh) assert.deepEqual(saved.runs[k], pack(fresh[k]));
});
test('packing keeps every card and rounds sizes to a thousandth', () => {
  const { rival, ...s } = all.find(x => x.id === 'florida').study_by_hand, a = stand({ ...s, rival }, { strength: .84 }), b = unpack(pack(a));
  assert.deepEqual(b.up, a.up); assert.equal(b.count, a.up.reduce((x, y) => x + y, 0)); a.size.forEach((v, i) => assert.ok(Math.abs(v - b.size[i]) < 6e-4));
});
test('Florida, a reconstruction: the report expected 7.1 on one year and 3.7 on two', async () => {
  const x = all.find(s => s.id === 'florida'), rise = (strength, runs = 1000) => { const r = stand(x.study_by_hand, { strength, runs }); return r.size.reduce((a, b) => a + b, 0) / runs * 22.31; };
  const one = x.strengths.regression_to_mean.mid, two = 2 * one / (1 + one);           // averaging two years steadies the measure (Spearman and Brown)
  assert.ok(Math.abs(rise(one) - 7.1) < .15); assert.ok(Math.abs(rise(two) - 3.7) < .25);
});
