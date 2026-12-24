// Cloudflare Worker: static files come from public/ (see wrangler.toml), /api/* comes here.
import { DurableObject } from 'cloudflare:workers';
import { handle } from './handler.js';
import { step } from './limits.js';

// One object for the whole site, so its counts are exact. It holds hashed addresses and numbers, wiped daily.
export class Limiter extends DurableObject {
  async take(key) {
    const now = Date.now(), store = this.ctx.storage;
    const r = step(await store.get(`a:${key}`), await store.get('site'), now);
    if (r.code) return { code: r.code, retry: r.retry };
    await store.put({ [`a:${key}`]: r.a, site: r.s });
    if (await store.getAlarm() === null) await store.setAlarm((r.s.day + 1) * 86_400_000);
    return { code: null };
  }
  async alarm() { await this.ctx.storage.deleteAll(); }
}

async function hashed(address) { // the day is mixed in, so the same address looks different tomorrow
  const bytes = new TextEncoder().encode(`${Math.floor(Date.now() / 86_400_000)}|${address}`);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
}

export default {
  async fetch(request, env) {
    const LIMITER = { take: async address => env.LIMITS.get(env.LIMITS.idFromName('site')).take(await hashed(address)) };
    return handle(request, { ANTHROPIC_API_KEY: env.ANTHROPIC_API_KEY, READER: env.READER, LIMITER, ADDRESS: request.headers.get('cf-connecting-ip') ?? 'unknown' });
  },
};
