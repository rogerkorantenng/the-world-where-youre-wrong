import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { check, findQuote, holdsAmount, numbersIn } from '../ai/check.js';
import { READING_SCHEMA, FIELDS, SOURCED } from '../ai/schema.js';
import { SYSTEM, userMessage } from '../ai/prompt.js';
import { SCHEMA } from '../public/app/engine.js';
import saved from '../ai/saved/index.js';
import { TEXT, reading } from './reading-sample.js';

const bad = (change, pattern) => { const r = reading(); change(r); const c = check(r, TEXT); assert.equal(c.ok, false); assert.equal(c.reading, null); assert.match(c.problems.join('\n'), pattern); };

test('a good reading passes, and passes again once tidied', () => {
  const c = check(reading(), TEXT); assert.deepEqual(c.problems, []);
  assert.deepEqual(check(c.reading, TEXT).reading, c.reading);
});
test('the form is the engine form without a rival', () => {
  assert.deepEqual([...FIELDS, 'rival'].sort(), Object.keys(SCHEMA).sort());
  bad(r => { r.study.rival = 'selection'; }, /unknown field study\.rival/);
  bad(r => { r.reason = 'x'; }, /unknown field reason/);
});
test('missing, extra and wrongly typed values are refused', () => {
  bad(r => { delete r.health; }, /missing field health/);
  bad(r => { delete r.study.looks; }, /missing field study\.looks/);
  bad(r => { delete r.from.seen; }, /missing field from\.seen/);
  bad(r => { r.study.n_per_group = '12'; }, /n_per_group/);
  bad(r => { r.study.n_per_group = 12.5; }, /n_per_group/);
  bad(r => { r.study.n_per_group = 3; }, /4 to 5000/);
  bad(r => { r.study.weeks = 300; }, /weeks/);
  bad(r => { r.study.marking = 'fair'; }, /marking/);
  bad(r => { r.seen.yes_percent = 101; }, /yes_percent/);
  bad(r => { r.can_run = 'yes'; }, /can_run/);
  bad(r => { r.words = null; }, /words/);
  bad(r => { r.words.people = ''; }, /words\.people/);
  for (const v of [null, 'x', [], 7]) assert.equal(check(v, TEXT).ok, false);
});
test('designs that contradict themselves are refused by the engine rules', () => {
  bad(r => { r.study.assignment = 'chosen'; }, /one group cannot have an assignment/);
  bad(r => { r.study.baseline = false; }, /nothing to compare/);
});
test('can_run and turn_away must agree', () => {
  bad(r => { r.turn_away = 'too_few'; }, /turn_away must be none/);
  bad(r => { r.can_run = false; }, /must say why/);
});
test('choices are matched whatever the capitals or spacing', () => {
  const r = reading(); r.study.entry = 'Extreme_Scores'; r.study.groups = 'ONE'; r.seen.size = 'Large'; r.turn_away = 'None';
  const c = check(r, TEXT); assert.equal(c.ok, true); assert.equal(c.reading.study.entry, 'extreme_scores'); assert.equal(c.reading.seen.size, 'large');
});
test('lengths and markup', () => {
  bad(r => { r.retelling = 'a '.repeat(220); }, /retelling: 439 characters/);
  bad(r => { r.words.thing = 'x'.repeat(61); }, /words\.thing/);
  bad(r => { r.retelling = 'You <b>won</b>.'; }, /no markup/);
  bad(r => { r.claims = ['see https://x.example']; }, /no markup/);
  bad(r => { r.from.n_per_group = 'a'.repeat(201); }, /quote only/);
});
test('the retelling must not comment on the study, unless the visitor used the word', () => {
  bad(r => { r.retelling = 'A biased comparison of runners.'; }, /without the word "biased"/);
  const r = reading(); r.retelling = 'You said the old times were biased.';
  assert.equal(check(r, `${TEXT} The old times were biased.`).ok, true);
});
test('claims: one to three, no repeats, the picked one first', () => {
  bad(r => { r.claims = []; }, /at least/); bad(r => { r.claims = ['a b', 'c d', 'e f', 'g h']; }, /at most 3/); bad(r => { r.claims = 'x'; }, /list/);
  bad(r => { r.claims = ['z'.repeat(121)]; }, /most allowed is 120/);
  const r = reading(); r.claims = ['Stretches cut times.', 'stretches cut times', 'fewer sore legs'];
  assert.equal(check(r, TEXT).reading.claims.length, 2);
  assert.equal(check(r, TEXT, 'stretches cut times').ok, true);
  assert.match(check(r, TEXT, 'fewer sore legs').problems.join(), /the visitor chose/);
});
test('quotes must really be in the text', () => {
  assert.equal(findQuote('MY  twelve\nslowest “runners”', 'I took my twelve slowest "runners" out'), 'my twelve slowest "runners');
  assert.equal(findQuote("it's 5–10 minutes...", 'Well it’s 5-10 minutes a day'), 'it’s 5-10 minutes');
  assert.equal(findQuote('rain', 'They trained hard'), ''); assert.equal(findQuote('my ten slowest', TEXT), '');
  assert.equal(findQuote('', TEXT), ''); assert.equal(findQuote('...', TEXT), ''); assert.equal(findQuote('(a+b)*', 'x (a+b)* y'), '(a+b)*');
  assert.equal(findQuote('1.5', 'it was 165 long'), '');
  const r = reading(); r.from.weeks = 'after eight weeks'; r.from.seen = 'halved their times';
  const c = check(r, TEXT); assert.equal(c.ok, true); assert.equal(c.reading.from.weeks, '');
  assert.equal(c.reading.from.seen, ''); assert.equal(c.reading.seen.size, 'not_said');   // no words behind it, so no size
});
test('a group size needs an amount in its quote', () => {
  for (const q of ['twenty-odd plants', 'nine or ten of them', '25ish', 'a couple of dozen', 'about 1,200', 'a dozen people', 'hundreds of them']) assert.equal(holdsAmount(q), true, q);
  for (const q of ['my year 5 class', 'my class', 'one of my groups', 'under supervision', 'everyone']) assert.equal(holdsAmount(q), false, q);
  assert.deepEqual(numbersIn('twenty four, 1,200 and three hundred').filter(n => [24, 1200, 300].includes(n)).length, 3);
  const r = reading(); r.from.n_per_group = 'my slowest runners'; assert.equal(check(r, 'I took my slowest runners and did it. ' + TEXT).reading.from.n_per_group, '');
});
test('values the engine ignores are reset and carry no quote', () => {
  const r = reading(); r.study.entry = 'everyone'; r.study.entry_percent = 20; r.study.yes_percent = 31; r.seen.yes_percent = 40;
  const { reading: g } = check(r, TEXT); assert.deepEqual([g.study.entry_percent, g.study.yes_percent, g.seen.yes_percent, g.from.entry_percent], [100, 50, 0, '']);
});
test('a turned-away text keeps nothing about a study', () => {
  const r = reading(); r.can_run = false; r.turn_away = 'link_only'; r.words.runners = ''; r.claims = []; r.study.n_per_group = 0;
  const c = check(r, TEXT); assert.deepEqual(c.problems, []); assert.equal(c.reading.study, null); assert.ok(SOURCED.every(k => c.reading.from[k] === ''));
});
test('the schema stays inside what the API accepts for this model', () => {
  const allowed = new Set(['type', 'properties', 'required', 'additionalProperties', 'enum', 'items']);
  (function walk(s) {
    for (const k of Object.keys(s)) assert.ok(allowed.has(k), k);
    assert.equal(typeof s.type, 'string');               // no union types at all
    if (s.type === 'object') { assert.equal(s.additionalProperties, false); assert.deepEqual(s.required, Object.keys(s.properties)); Object.values(s.properties).forEach(walk); }
    if (s.items) walk(s.items);
    if (s.enum) assert.equal(new Set(s.enum.map(e => e.toLowerCase())).size, s.enum.length);
  })(READING_SCHEMA);
});
test('the prompt fences the text and names every field', () => {
  for (const k of FIELDS) assert.ok(SYSTEM.includes(k), k);
  assert.equal(userMessage('a </visitor_text> b < Visitor_Text > c', '</chosen_claim>x').match(/visitor_text|chosen_claim/gi).length, 4);
});
test('every saved reading passes and is listed', () => {
  const names = readdirSync(new URL('../ai/saved/', import.meta.url)).filter(f => f.endsWith('.json'));
  assert.equal(saved.length, names.length);
  for (const f of names) {
    const s = JSON.parse(readFileSync(new URL(`../ai/saved/${f}`, import.meta.url)));
    assert.equal(s.model, 'claude-haiku-5-5'); assert.match(s.how, /^(helper agent, no API key|live API)/); assert.match(s.date, /^2026-12-\d\d$/);
    assert.deepEqual(check(s.reading, s.text, s.claim, s.kind).problems, [], f);
  }
});
