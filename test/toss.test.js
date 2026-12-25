// The coin toss: the figure beside the headline uses one yardstick before and after, and comes from the engine.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stand, applyChange, seenSize, SIZE } from '../public/app/sim.js';
import { lineup, jobsFor } from '../public/app/lineup.js';
import { settle, BLANK } from '../public/app/form.js';
import { tossWords } from '../public/app/plain.js';
const load = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), strip = ({ rival, ...s }) => s;
// Both worlds before and after the toss, for one yardstick, with the same explanation at the same strength. After it, only luck is left if chance rules that explanation out.
async function toss(study, { seen, strengths } = {}) {
  const size = seenSize(study, seen), effect = size?.sd ?? SIZE.medium, { first } = await lineup(study, { strengths, min: size?.min, effect }), after = applyChange(study, { compare: 'random' });
  const count = (s, min) => { const j = jobsFor(s, first, { strengths, min, effect }), q = j?.study ?? { ...s, rival: 'confounding' }, o = j?.mid ?? { min, seed: 1, strength: 0 }; return [stand(q, o).count, stand(q, { ...o, effect }).count]; };
  return { shown: count(study, size?.min), same: count(study), now: count(after), strict: size ? count(after, size.min) : null };
}
const stories = load('../public/data/stories.json'), story = id => { const x = stories.find(s => s.id === id); return toss(strip(x.study_by_hand), x); };
test('Florida: 331 to 26 as shown, and 1,000 to 26 with one yardstick', async () => {
  const r = await story('florida'); assert.deepEqual(r.shown, [331, 1000]); assert.deepEqual(r.now, [26, 992]); assert.deepEqual(r.same, [1000, 1000]); assert.deepEqual(r.strict, [0, 513]);
  assert.deepEqual(tossWords({ now: 26, same: 1000, works: 992 }), [['like', 'Like for like: 1,000 to 26, counting any clear improvement both times.'], ['sub', 'A card now means any clear improvement, big or small. Where it works, 992 still see one.']]);
});
test('Illinois: 173 to 21 as shown, and 1,000 to 21 with one yardstick', async () => { const r = await story('wellness'); assert.deepEqual([r.shown[0], r.same[0], r.now[0]], [173, 1000, 21]); });
test('a yardstick that counts more can never make the first figure smaller', async () => { for (const id of ['florida', 'wellness', 'camden']) { const r = await story(id); assert.ok(r.same[0] >= r.shown[0] && r.same[1] >= r.shown[1], id); } });
test('own studies and papers with no size given use one yardstick all along, and the words say so', async () => {
  for (const [id, was, now] of [['tell-maths-club', 281, 23], ['tell-standing', 406, 30], ['tell-seaweed', 174, 27], ['paper-568', 215, 30]]) {
    const { study, seen } = load(`../ai/saved/${id}.json`).reading, s = settle({ ...BLANK.study, ...strip(study) }), r = await toss(s, { seen });
    assert.equal(seenSize(s, seen), null, id); assert.deepEqual(r.shown, r.same, id); assert.deepEqual([r.same[0], r.now[0]], [was, now], id);
  }
  const w = tossWords({ now: 23, works: 484, weak: true }); assert.equal(w.length, 1); assert.match(w[0][1], /before and after\. Where it works, only 484/);
});
test('an own study that gives a size gets the like-for-like figure too', async () => {
  const { study } = load('../ai/saved/tell-maths-club.json').reading, r = await toss(settle({ ...BLANK.study, ...strip(study) }), { seen: { size: 'medium' } });
  assert.ok(r.shown[0] < r.same[0]); assert.equal(r.same[0], 281); assert.equal(r.now[0], 23);
});
