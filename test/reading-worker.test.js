// The Worker under Node, with Cloudflare's module and storage replaced by small stand-ins. Not a test of Cloudflare itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { TEXT } from './reading-sample.js';

const FAKE = 'data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }';
registerHooks({ resolve: (name, context, next) => name === 'cloudflare:workers' ? { url: FAKE, shortCircuit: true } : next(name, context) });
const { default: worker, Limiter } = await import('../server/worker.js');

function storage() {
  const m = new Map(); let alarm = null;
  return { m, get: async k => m.get(k), put: async o => { for (const [k, v] of Object.entries(o)) m.set(k, v); }, getAlarm: async () => alarm, setAlarm: async t => { alarm = t; }, deleteAll: async () => m.clear() };
}
test('the limiter object counts, refuses, and wipes itself', async () => {
  const s = storage(), l = new Limiter({ storage: s }, {});
  for (let i = 0; i < 10; i++) assert.equal((await l.take('x')).code, null);
  const r = await l.take('x'); assert.equal(r.code, 'slow_down'); assert.ok(r.retry > 0 && r.retry <= 600);
  assert.equal(s.m.get('site').inDay, 10); assert.ok(await s.getAlarm() > Date.now());
  await l.alarm(); assert.equal(s.m.size, 0);
});
test('the Worker hands requests to the handler and hides the address from the limiter', async () => {
  const keys = [], env = { ANTHROPIC_API_KEY: 'not-a-key', LIMITS: { idFromName: n => n, get: () => ({ take: async k => { keys.push(k); return { code: 'site_limit', retry: 5 }; } }) } };
  assert.deepEqual(await (await worker.fetch(new Request('https://w.test/api/status'), env)).json(), { live: true });
  const r = await worker.fetch(new Request('https://w.test/api/describe', { method: 'POST', headers: { origin: 'https://w.test', 'cf-connecting-ip': '203.0.113.9' }, body: JSON.stringify({ text: TEXT }) }), env);
  assert.deepEqual([r.status, (await r.json()).code, r.headers.get('retry-after')], [429, 'site_limit', '5']);
  assert.match(keys[0], /^[0-9a-f]{24}$/);
});
