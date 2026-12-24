import test from 'node:test';
import assert from 'node:assert/strict';
import Anthropic from '@anthropic-ai/sdk';
import { handle, CODES } from '../server/handler.js';
import { read, makeClient } from '../server/reader.js';
import { memoryLimiter, step } from '../server/limits.js';
import { server } from '../server/node.js';
import saved from '../ai/saved/index.js';
import { TEXT, reading } from './reading-sample.js';

console.error = () => {};
const HOST = 'http://world.test';
const post = (body, headers = {}) => new Request(`${HOST}/api/describe`, { method: 'POST', headers: { origin: HOST, 'content-type': 'application/json', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) });
const reply = (r, stop_reason = 'end_turn') => ({ stop_reason, content: [{ type: 'thinking', thinking: '', signature: 's' }, ...(r === null ? [] : [{ type: 'text', text: typeof r === 'string' ? r : JSON.stringify(r) }])] });
// A stand-in for the SDK client: each call takes the next reply, or throws it if it is an error.
function stub(...replies) {
  const calls = []; return { calls, messages: { create: async (params, options) => { calls.push(structuredClone(params)); assert.ok(options.signal); const r = replies[calls.length - 1]; if (r instanceof Error) throw r; return r; } } };
}
const ask = async (env, body = { text: TEXT }, headers) => { const r = await handle(post(body, headers), { LIMITER: memoryLimiter(), ADDRESS: 'a', ...env }); return { status: r.status, headers: r.headers, ...(await r.json()) }; };
const wrong = () => { const r = reading(); r.study.n_per_group = 2; return r; };

test('a live reading', async () => {
  const CLIENT = stub(reply(reading())), r = await ask({ CLIENT });
  assert.equal(r.status, 200); assert.equal(r.source, 'live'); assert.equal(r.reading.study.n_per_group, 12);
  const [p] = CLIENT.calls;
  assert.equal(p.model, 'claude-haiku-5-5'); assert.equal(p.max_tokens, 6000); assert.equal(p.output_config.effort, 'medium'); assert.equal(p.output_config.format.type, 'json_schema');
  for (const k of ['thinking', 'temperature', 'top_p', 'top_k']) assert.ok(!(k in p), k);
});
test('one repair, with the problems sent back, then a clean failure', async () => {
  const good = stub(reply(wrong()), reply(reading())); assert.equal((await ask({ CLIENT: good })).ok, true);
  const m = good.calls[1].messages; assert.deepEqual(m.map(x => x.role), ['user', 'assistant', 'user']);
  assert.equal(m[1].content[0].type, 'thinking'); assert.match(m[2].content, /n_per_group: whole number/);
  const never = stub(reply(wrong()), reply('not json')), r = await ask({ CLIENT: never });
  assert.deepEqual([r.status, r.code, never.calls.length], [502, 'reader_confused', 2]);
});
test('the picked claim reaches the model and must come back first', async () => {
  const other = { ...reading(), claims: ['fewer sore legs', 'hill sprints cut 5k times'] }, CLIENT = stub(reply(reading()), reply(other));
  const r = await ask({ CLIENT }, { text: TEXT, claim: 'fewer sore legs' });
  assert.equal(r.ok, true); assert.equal(r.reading.claims[0], 'fewer sore legs'); assert.match(CLIENT.calls[0].messages[0].content, /<chosen_claim>fewer sore legs</);
  for (const claim of [7, null, {}, 'x'.repeat(121)]) assert.equal((await ask({ CLIENT }, { text: TEXT, claim })).code, 'bad_request');
});
test('every way the model call can fail has its own code', async () => {
  const api = status => Anthropic.APIError.generate(status, { type: 'error', error: { type: 'x', message: TEXT } }, undefined, new Headers());
  for (const [outcome, code] of [
    [reply(null, 'refusal'), 'reader_refused'], [reply('{"can', 'max_tokens'), 'reader_cut_off'], [reply(reading(), 'pause_turn'), 'reader_error'],
    [new Anthropic.APIConnectionTimeoutError(), 'reader_slow'], [new Anthropic.APIUserAbortError(), 'reader_slow'], [new Anthropic.APIConnectionError({ message: 'x' }), 'reader_unreachable'],
    [api(429), 'reader_busy'], [api(500), 'reader_busy'], [api(529), 'reader_busy'], [api(401), 'reader_unavailable'], [api(402), 'reader_unavailable'], [api(403), 'reader_unavailable'],
    [api(400), 'reader_error'], [api(404), 'reader_error'], [new TypeError('surprise'), 'reader_error'],
  ]) { const r = await ask({ CLIENT: stub(outcome) }); assert.equal(r.code, code); assert.ok(r.status >= 400); assert.ok(CODES.includes(code)); assert.deepEqual(Object.keys(r).sort(), ['code', 'headers', 'ok', 'status']); }
  const cut = await ask({ CLIENT: stub(reply(wrong()), reply(null, 'max_tokens')) }); assert.equal(cut.code, 'reader_cut_off');
});
test('the real SDK is given our time limit, one retry, and the whole call is capped', async () => {
  const c = makeClient('not-a-key'); assert.equal(c.timeout, 20000); assert.equal(c.maxRetries, 1);
  const stuck = new Anthropic({ apiKey: 'not-a-key', maxRetries: 0, fetch: (_, { signal }) => new Promise((_, no) => signal.addEventListener('abort', () => no(signal.reason))) });
  const alive = setTimeout(() => {}, 3000); await assert.rejects(read(stuck, TEXT, { totalMs: 50 }), { code: 'reader_slow' }); clearTimeout(alive);
});
test('through the real SDK, with only the network replaced', async () => {
  const sent = [], answers = [[429, { type: 'error', error: { type: 'rate_limit_error', message: 'x' } }], [200, { id: 'm', type: 'message', role: 'assistant', model: 'claude-haiku-5-5', ...reply(reading()), stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }]];
  const CLIENT = new Anthropic({ apiKey: 'not-a-key', authToken: null, maxRetries: 1, fetch: async (url, init) => {
    sent.push({ url: String(url), body: JSON.parse(init.body) }); const [status, body] = answers[sent.length - 1];
    return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'retry-after-ms': '1' } });
  } });
  const r = await ask({ CLIENT }); assert.equal(r.ok, true); assert.equal(sent.length, 2);
  assert.match(sent[0].url, /\/v1\/messages$/); assert.ok(sent[0].body.output_config.format.schema.properties.claims);
});
test('requests that never reach the model', async () => {
  const CLIENT = stub(), code = async (body, headers) => (await ask({ CLIENT }, body, headers)).code;
  assert.equal(await code('{'), 'bad_request'); assert.equal(await code('null'), 'bad_request'); assert.equal(await code({ text: 5 }), 'bad_request');
  assert.equal(await code({ text: `  ${'a'.repeat(19)}   ` }), 'too_short'); assert.equal(await code({ text: 'a'.repeat(2501) }), 'too_long');
  assert.equal(await code({ text: TEXT }, { 'content-length': '50000' }), 'too_long');
  assert.equal(await code({ text: TEXT }, { origin: 'https://elsewhere.test' }), 'wrong_origin'); assert.equal(await code({ text: TEXT }, { origin: 'null' }), 'wrong_origin');
  assert.equal(await code({ text: TEXT }, { 'sec-fetch-site': 'cross-site' }), 'wrong_origin');
  const none = post({ text: TEXT }); none.headers.delete('origin'); assert.equal((await handle(none, { CLIENT })).status, 403);
  assert.equal((await handle(new Request(`${HOST}/api/describe`))).status, 405); assert.equal((await handle(new Request(`${HOST}/api/other`))).status, 404);
  assert.equal(CLIENT.calls.length, 0);
});
test('status says whether the live reader is on', async () => {
  const live = async env => (await (await handle(new Request(`${HOST}/api/status`), env)).json()).live;
  assert.equal(await live({}), false); assert.equal(await live({ ANTHROPIC_API_KEY: 'x' }), true); assert.equal(await live({ ANTHROPIC_API_KEY: 'x', READER: 'saved' }), false);
});
test('saved mode answers only the same text', async () => {
  const SAVED = [{ text: TEXT, model: 'claude-haiku-5-5', date: '2026-12-24', reading: reading() }];
  const r = await ask({ SAVED }, { text: `\n ${TEXT.toUpperCase().replaceAll(' ', '  ')} ` }); assert.deepEqual([r.ok, r.source, r.date], [true, 'saved', '2026-12-24']);
  assert.equal((await ask({ SAVED }, { text: `${TEXT} Twice.` })).code, 'reader_off');
  assert.equal((await ask({ SAVED }, { text: TEXT, claim: 'hill sprints cut 5k times' })).ok, true); assert.equal((await ask({ SAVED }, { text: TEXT, claim: 'something else' })).code, 'reader_off');
  const CLIENT = stub(); assert.equal((await ask({ SAVED, CLIENT, READER: 'saved' })).source, 'saved'); assert.equal(CLIENT.calls.length, 0);
  for (const s of saved) assert.equal((await ask({}, { text: s.text, claim: s.claim, kind: s.kind })).ok, true);
  const p = saved.find(s => s.kind === 'paper'); assert.equal((await ask({}, { text: p.text.slice(0, 2400), kind: 'paper' })).code, 'reader_off');
  assert.equal((await ask({}, { text: p.text })).code, 'too_long'); assert.equal((await ask({}, { text: TEXT, kind: 'poem' })).code, 'bad_request');
});
test('limits per address, per day and for the whole site', async () => {
  let t = 1_800_000_000_000; const l = memoryLimiter({ max: { address10min: 2, addressDay: 3, siteDay: 5 }, now: () => t }), take = async a => (await l.take(a)).code;
  assert.deepEqual([await take('a'), await take('a'), await take('a'), await take('b')], [null, null, 'slow_down', null]);
  t += 600_000; assert.deepEqual([await take('a'), await take('a')], [null, 'slow_down']);
  assert.deepEqual([await take('c'), await take('d')], [null, 'site_limit']);
  t += 86_400_000; assert.equal(await take('a'), null);
  assert.ok(step(undefined, { day: Math.floor(t / 864e5), inDay: 9 }, t, { siteDay: 5 }).retry > 0);
  const LIMITER = memoryLimiter({ max: { address10min: 1, addressDay: 9, siteDay: 9 } });
  assert.equal((await ask({ LIMITER, CLIENT: stub(reply(reading())) })).ok, true);
  const r = await ask({ LIMITER, CLIENT: stub() }); assert.deepEqual([r.status, r.code], [429, 'slow_down']); assert.ok(Number(r.headers.get('retry-after')) > 0);
});
test('the visitor text is never logged', async () => {
  const lines = [], keep = console.error; console.error = (...a) => lines.push(a.join(' '));
  await ask({ CLIENT: stub(Anthropic.APIError.generate(400, { error: { message: TEXT } }, TEXT, new Headers())) }); console.error = keep;
  assert.deepEqual(lines, ['describe failed: reader_error']);
});
test('the local server serves public/ and nothing else', async () => {
  await new Promise(go => server.listen(0, '127.0.0.1', go)); const at = `http://127.0.0.1:${server.address().port}`;
  try {
    const js = await fetch(`${at}/app/engine.js`); assert.equal(js.status, 200); assert.match(js.headers.get('content-type'), /javascript/); await js.text();
    for (const p of ['/..%2fpackage.json', '/%2e%2e/server/node.js', '/none.html', '/..%2fpublic-x']) { const r = await fetch(at + p); assert.equal(r.status, 404, p); await r.text(); }
    const big = await fetch(`${at}/api/describe`, { method: 'POST', headers: { origin: at }, body: JSON.stringify({ text: 'a'.repeat(300_000) }) }); assert.equal((await big.json()).code, 'too_long');
  } finally { server.closeAllConnections(); await new Promise(go => server.close(go)); }
});
