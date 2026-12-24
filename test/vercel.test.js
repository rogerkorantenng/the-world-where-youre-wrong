// The two Vercel functions, called the way Vercel calls them, with no key.
import test from 'node:test';
import assert from 'node:assert/strict';
import saved from '../ai/saved/index.js';

delete process.env.ANTHROPIC_API_KEY; delete process.env.READER;
const { default: describe } = await import('../api/describe.js'), { default: status } = await import('../api/status.js');
const site = 'https://example.test', post = body => new Request(`${site}/api/describe`, { method: 'POST', headers: { origin: site, 'content-type': 'application/json', 'x-real-ip': '203.0.113.7' }, body: JSON.stringify(body) });
test('status says the live reader is off', async () => {
  const r = await status.fetch(new Request(`${site}/api/status`)); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { live: false });
});
test('describe answers saved papers and stories, and refuses new text politely', async () => {
  for (const s of [saved.find(x => x.kind === 'paper'), saved.find(x => !x.kind && !x.claim)]) { const r = await (await describe.fetch(post({ text: s.text, kind: s.kind }))).json(); assert.deepEqual([r.ok, r.source], [true, 'saved']); }
  const r = await describe.fetch(post({ text: 'We tried something new and it went rather well.' })); assert.deepEqual([r.status, (await r.json()).code], [503, 'reader_off']);
  assert.equal((await describe.fetch(new Request(`${site}/api/describe`))).status, 405);
});
