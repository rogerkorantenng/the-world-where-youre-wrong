// A sentence or two: the reading, the verdict in one sentence, the next step and the plan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../ai/check.js';
import { handle } from '../server/handler.js';
import { verdictLine, nextStep, planSteps } from '../public/app/plain.js';
import { enough } from '../public/app/smallest.js';
import { missing } from '../public/app/lineup.js';
import { BLANK, settle } from '../public/app/form.js';
import { CUT } from '../public/app/verdict.js';
const load = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), examples = load('../ai/examples.json');
const saved = id => load(`../ai/saved/${id}.json`), study = x => settle({ ...BLANK.study, ...x });

test('the ready examples answer at once, with no key, and match what the page shows', async () => {
  assert.deepEqual(load('../public/data/examples.json'), examples);
  for (const { text } of examples) {
    const r = await (await handle(new Request('http://x/api/describe', { method: 'POST', headers: { origin: 'http://x' }, body: JSON.stringify({ text, kind: 'tell' }) }), {})).json();
    assert.equal(r.source, 'saved'); assert.equal(r.reading.can_run, true); assert.ok(text.includes(r.reading.rival.because));
  }
});
test('Claude’s idea is dropped when its words are not in the text or the study rules it out', () => {
  const { reading, text } = saved('tell-maths-club'), read = rival => check({ ...structuredClone(reading), rival }, text, undefined, 'tell');
  assert.equal(read({ ...reading.rival, because: 'words nobody wrote' }).reading.rival, null);
  assert.equal(read({ ...reading.rival, name: 'selection' }).reading.rival, null);
  assert.equal(read({ ...reading.rival, name: 'luck' }).ok, false);
});
test('a reading with hardly any quotes is sent back', () => {
  const { reading, text } = saved('tell-maths-club'), bare = structuredClone(reading); for (const k in bare.from) bare.from[k] = '';
  assert.match(check(bare, text, undefined, 'tell').problems.join(), /nearly every quote is empty/);
});
test('every verdict has one plain sentence that never says whether it worked', () => {
  for (const kind of ['survives', 'together', 'mixed', 'this_fails', 'misses', 'either', 'unclear', 'depends', 'leans', 'no_test']) { const s = verdictLine(kind, { hinge: 'how kind the marker was' }); assert.ok(s && s.length < 90, kind); assert.doesNotMatch(s, /it worked\b(?!,)|did work|didn’t work|proves|chance/i); }
  for (const m of ['nobody', 'chose', 'one_class', 'few_classes', 'knew', 'left', 'many', 'looks']) assert.match(verdictLine('unfair', { missing: m, people: 'pupils', study: study({}) }), /tell|settle/);
});
test('the next step goes at what spoiled the result', () => {
  const one = study({}), to = (s, v) => nextStep(s, v);
  assert.equal(to(one, { kind: 'unclear', rival: 'maturation' }).to, 'toss');
  assert.deepEqual(to(study({ marking: 'judged_not_blind' }), { kind: 'unclear', rival: 'unblinded_marking' }).change, { blind: true });
  assert.deepEqual(to(study({ groups: 'similar_people', assignment: 'random_people', dropout_percent: 40 }), { kind: 'unfair', rival: 'dropout', missing: 'left' }).change, { trace: true });
  assert.equal(to(study({ groups: 'similar_people', assignment: 'random_people' }), { kind: 'misses', rival: 'confounding' }).to, 'smallest');
  assert.equal(to(one, { kind: 'survives' }).to, 'done');
});
test('when two changes are not enough, the plan is still a fair test that passes', async () => {
  const s = study({ n_per_group: 20, marking: 'judged_not_blind', weeks: 4 }), r = await enough(s, { effect: 0.5 });
  assert.ok(r.nothing <= CUT.survives && r.works >= CUT.sees && r.study.n_per_group >= 20); assert.equal(missing(r.study), null);
  const steps = planSteps(r.study, { people: 'team members', thing: 'standing meetings', outcome: 'result' });
  assert.ok(steps[0].includes(String(2 * r.study.n_per_group))); assert.ok(steps.length <= 6);
});
