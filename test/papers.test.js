import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { check } from '../ai/check.js';
import saved from '../ai/saved/index.js';

const load = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const shown = load('../public/data/papers.json'), all = load('../eval/papers/papers.json');
test('every paper on the page has its saved reading, a licence that allows it, and is turned away only where we say so', () => {
  for (const p of shown) {
    const src = all.find(x => x.id === p.id), s = saved.find(x => x.kind === 'paper' && x.text === p.text), r = check(s.reading, p.text, undefined, 'paper').reading;
    assert.equal(src.text, p.text); assert.equal(src.licence, 'CC BY 4.0'); assert.equal(p.url, `https://doi.org/${src.doi}`); assert.equal(r.can_run, !p.away, p.id);
    if (r.can_run) { assert.equal(r.found, 'as_claimed'); for (const q of Object.values(r.from)) assert.ok(p.text.includes(q), q); }
  }
});
test('a paper that found nothing keeps that, and a finding with no words behind it is dropped', () => {
  const p = shown.find(x => !x.away), raw = structuredClone(saved.find(x => x.text === p.text).reading);
  assert.equal(check({ ...raw, found: 'no_difference' }, p.text, undefined, 'paper').reading.found, 'no_difference');
  assert.equal(check({ ...raw, from: { ...raw.from, found: 'words that are not there' } }, p.text, undefined, 'paper').reading.found, 'not_said');
  assert.equal(check({ ...raw, found: 'maybe' }, p.text, undefined, 'paper').ok, false);
});
test('the size of a change is left for the visitor, even when the paper prints averages', () => {
  const p = saved.find(x => x.kind === 'paper' && x.reading.can_run), raw = structuredClone(p.reading), line = 'The scores were 14.0 (SD 4.0) with the course and 12.0 (SD 4.0) without.';
  raw.seen = { size: 'huge', yes_percent: 0 }; raw.from.seen = line; raw.study.outcome = 'score';
  const r = check(raw, `${p.text}\n${line}`, undefined, 'paper').reading; assert.deepEqual(r.seen, { size: 'not_said', yes_percent: 0 }); assert.equal(r.from.seen, '');
});
