// The search for the smallest change that would have told you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { plans, smallest, test as judge } from '../public/app/smallest.js';
import { stand, applyChange } from '../public/app/sim.js';
import { keyOf } from '../public/app/runs.js';
import { searchFor } from '../scripts/smallest.js';
import { doing } from '../public/app/words.js';
import { BLANK } from '../public/app/form.js';
import { COPY } from '../public/app/copy.js';
const read = p => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')), stories = read('public/data/stories.json'), saved = read('public/data/smallest.json');
const base = x => ({ ...BLANK.study, n_per_group: 30, groups: 'one', assignment: 'none', ...x });

test('plans go from least to most effort, start with no change, and never shrink the study', () => {
  const s = base({ marking: 'judged_not_blind', dropout_percent: 20, outcomes_tested: 4 }), p = plans(s);
  assert.deepEqual(p[0].ids, []); assert.ok(p.every((x, i) => !i || x.points >= p[i - 1].points)); assert.ok(p.every(x => x.study.n_per_group >= 30 && x.ids.length <= 2));
  assert.ok(!p.some(x => x.ids.includes('n2') && x.ids.includes('n4')) && !p.some(x => x.ids.includes('similar') && x.ids.includes('random')));
  assert.ok(plans(base({ n_per_group: 5000 })).every(x => x.study.n_per_group === 5000));
});
test('the answer passes its own test and everything cheaper failed', async () => {
  const s = base({ marking: 'judged_not_blind', n_per_group: 60 }), r = await smallest(s, { effect: .5 });
  assert.deepEqual([...r.answer].sort(), ['blind', 'random']); assert.ok(r.best.nothing <= 50 && r.best.works >= 800);
  for (const p of plans(s).slice(0, r.tried - 1)) assert.equal((await judge(p.study, { effect: .5 }, stand)).apart, false, p.ids.join());
});
test('the counts shown are the cards in the stands', async () => {
  const { best } = await smallest(base({ n_per_group: 60 }), { effect: .5 }); assert.deepEqual(best.stands.map(x => x.up.reduce((a, b) => a + b, 0)), [best.nothing, best.works]);
});
test('says so when nothing is enough', async () => {
  const r = await smallest(base({ n_per_group: 5 }), { effect: .2 }); assert.equal(r.answer, null); assert.equal(r.tried, r.of); assert.ok(r.best.works < 800 || r.best.nothing > 50);
});
test('every true story has a saved search', () => assert.deepEqual(Object.keys(saved), Object.keys(COPY)));
for (const id of ['florida', 'chocolate']) test(`${id}: the saved search matches a fresh one`, async () => assert.deepEqual(JSON.parse(JSON.stringify(await searchFor(stories.find(x => x.id === id)))), saved[id]));
test('reads as an instruction', () => assert.equal(doing(['n2', 'random'], 'schools'), 'toss a coin for who gets it, and have twice as many schools'));
test('the same change is the same study, so the coin toss and the search show the same run', () => {
  const how = { random: { compare: 'random' }, similar: { compare: 'similar_people' }, blind: { blind: true }, trace: { trace: true }, one_outcome: { one_outcome: true }, fixed_end: { fixed_end: true }, by_class: { by_class: true } };
  for (const x of stories.filter(x => COPY[x.id])) { const { rival, ...s } = x.study_by_hand;
    for (const p of plans(s).filter(p => p.ids.length === 1 && (how[p.ids[0]] || /^n\d/.test(p.ids[0])))) { const id = p.ids[0], c = how[id] ?? { n: s.n_per_group * id.slice(1) }; assert.equal(keyOf(p.study, {}), keyOf(applyChange(s, c), {}), `${x.id} ${id}`); }
    if (saved[x.id].best) assert.equal(keyOf(saved[x.id].best.study, {}), keyOf(plans(s).find(p => p.ids.join() === saved[x.id].best.ids.join()).study, {})); }
});
