import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validate, SCHEMA, sizes } from '../public/app/engine.js';
import { stand } from '../public/app/sim.js';
import { settings, runCase, table } from './stories-run.js';

const read = p => readFileSync(new URL(p, import.meta.url), 'utf8');
const stories = JSON.parse(read('../public/data/stories.json'));
const by = Object.fromEntries(stories.map(s => [s.id, s]));

test('every story has what the page needs', () => {
  assert.equal(new Set(stories.map(s => s.id)).size, stories.length);
  for (const s of stories) {
    for (const k of ['id', 'tag', 'title', 'text', 'fairness']) assert.ok(s[k]?.length, `${s.id}: ${k}`);
    assert.ok(s.happened.length >= 1 && s.sources.length >= 1, s.id);
    for (const q of s.sources) { assert.match(q.url, /^https:\/\//); assert.ok(q.label && q.quote); assert.ok(['full', 'abstract'].includes(q.read)); }
  }
});
test('every study is one the engine accepts, and matches its settings file', () => {
  for (const s of stories) {
    assert.deepEqual(validate(s.study_by_hand), [], s.id);
    assert.deepEqual(settings(s.id).study, s.study_by_hand, s.id);
    for (const f of Object.keys(s.study_notes)) assert.ok(f in SCHEMA || f === 'assignment', `${s.id}: note for ${f}`);
  }
});
test('strength overrides run from weak to strong and say why', () => {
  for (const s of stories) for (const [r, v] of Object.entries(s.strengths ?? {})) {
    const d = sizes({ ...s.study_by_hand, rival: r });
    assert.ok(Math.sign(v.high - v.low) === Math.sign(d[2] - d[0]) && (v.mid - v.low) * (v.high - v.mid) > 0, `${s.id}: ${r}`);
    assert.ok(v.why && v.source);
  }
});
test('plain wording', () => {
  for (const s of stories) {
    const words = [s.title, s.text, s.fairness, ...s.happened].join(' ');
    assert.doesNotMatch(words, /—|\bwrong\b|statistical|standard deviation|regression|randomi[sz]ed|\bp ?</i, s.id);
  }
});
test('reported sizes follow from the counts in the sources', () => {
  const pct = (a, b) => 100 * a / b, near = (x, y, d = 0.06) => assert.ok(Math.abs(x - y) < d, `${x} v ${y}`);
  near(by.wellness.seen.yes_percent, pct(170, 1848)); near(by.wellness.seen.base_percent, pct(48, 1452));
  near(by.semmelweis.seen.yes_percent, 100 - pct(45, 3556)); near(by.semmelweis.seen.base_percent, 100 - pct(459, 4010));
  near(by.streptomycin.seen.yes_percent, pct(51, 55)); near(by.streptomycin.seen.base_percent, pct(37, 52));
  near(by.camden.seen.yes_percent, 100 - 62.34); near(by.florida.seen.sd, 7.7 / 22.31, 0.001);
});
for (const { id } of stories) test(`engine still gives the recorded counts: ${id}`, async () => {
  const s = { ...settings(id), strengths: settings(id).strengths }, recorded = read(`../docs/sources/settings-${id}.md`).split('## Output, unedited')[1].split('\n## ')[0];
  const now = table(await runCase(s), s.effect).split('\n').filter(l => l.startsWith('| ') && !l.startsWith('| Rival') && !l.includes('| blocked |'));   // rows the page now rules out were simulated in the record
  for (const line of now) assert.ok(recorded.includes(line), `changed: ${line}`);
});
test('extra counts quoted in the notes', () => {
  const at = (id, rival, strength, min, over = {}) => stand({ ...by[id].study_by_hand, rival, ...over }, { strength, min }).count;
  assert.deepEqual([0.45, 0.48, 0.5, 0.55].map(k => at('wellness', 'selection', k, 0.059)), [74, 173, 275, 601]);
  assert.deepEqual([0.48, 0.5].map(k => at('wellness', 'selection', k, 0.059, { yes_percent: 3.31 })), [308, 432]);
  assert.deepEqual([0.8, 0.75, 0.7, 0.65].map(k => at('camden', 'regression_to_mean', k, 0.377)), [2, 208, 952, 1000]);
  const half = (r, lo, hi) => { const a = at('semmelweis', r, lo, 0.1018), b = at('semmelweis', r, hi, 0.1018); assert.ok(a < 500 && b > 500, `${r}: ${a}, ${b}`); };
  half('confounding', 0.53, 0.55); half('selection', 1.1, 1.2);
});
