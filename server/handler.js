// The whole server, as one function of a web Request. Runs unchanged under Node and as a Cloudflare Worker.
// env.ANTHROPIC_API_KEY  the only place a key is read from. Without it the reader answers from saved readings.
// env.READER=saved       forces saved readings even when a key is present (the off switch).
// env.LIMITER            { take(address) }; env.ADDRESS: the caller's address, set by the host, never by the caller.
// env.CLIENT, env.SAVED  replaced only in tests.
// Visitors' text is never logged or stored.
import { check } from '../ai/check.js';
import { MODEL } from '../ai/prompt.js';
import { findSaved } from '../ai/saved.js';
import { memoryLimiter } from './limits.js';
import { read, makeClient, ReaderError } from './reader.js';

export const MIN = 20, MAX = 2500, MAX_PAPER = 12_000;   // characters: a story, or the abstract and methods of a paper
const MAX_CLAIM = 120, MAX_BYTES = 40_000;
const STATUS = {
  bad_request: 400, too_short: 400, too_long: 413, wrong_origin: 403, not_found: 404, wrong_method: 405,
  slow_down: 429, site_limit: 429, reader_off: 503, reader_refused: 422, reader_cut_off: 502, reader_confused: 502,
  reader_busy: 503, reader_slow: 504, reader_unreachable: 502, reader_unavailable: 503, reader_error: 502,
};
export const CODES = Object.keys(STATUS);
const fallbackLimiter = memoryLimiter();

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers },
});
const fail = (code, headers) => json({ ok: false, code }, STATUS[code], headers);
const isLive = env => env.READER !== 'saved' && Boolean(env.CLIENT || env.ANTHROPIC_API_KEY);

function sameOrigin(request) {
  if ((request.headers.get('sec-fetch-site') ?? 'same-origin') !== 'same-origin') return false;
  try { return new URL(request.headers.get('origin')).host === new URL(request.url).host; } catch { return false; }
}

export async function handle(request, env = {}) {
  const { pathname } = new URL(request.url);
  if (pathname === '/api/status') return request.method === 'GET' ? json({ live: isLive(env) }) : fail('wrong_method', { allow: 'GET' });
  if (pathname !== '/api/describe') return fail('not_found');
  if (request.method !== 'POST') return fail('wrong_method', { allow: 'POST' });
  if (!sameOrigin(request)) return fail('wrong_origin');
  if (Number(request.headers.get('content-length')) > MAX_BYTES) return fail('too_long');

  let text, claim, kind;
  try { ({ text, claim, kind = 'story' } = await request.json()); } catch { return fail('bad_request'); }
  if (typeof text !== 'string' || !['string', 'undefined'].includes(typeof claim) || claim?.length > MAX_CLAIM || !['story', 'paper', 'tell'].includes(kind)) return fail('bad_request');
  text = text.trim(); claim = claim?.trim() || undefined;  // claim: which of the claims in the text to read
  if (text.length < MIN) return fail('too_short');
  if (text.length > (kind === 'paper' ? MAX_PAPER : MAX)) return fail('too_long');

  // The papers listed on the page have been read already, by the same model. They open at once, live or not. Stories are only answered this way when the live reader is off.
  const live = isLive(env), saved = (!live || kind !== 'story') && findSaved(text, claim, env.SAVED, kind), result = saved && check(saved.reading, saved.text, saved.claim, kind);
  if (result?.ok) return json({ ok: true, source: 'saved', model: saved.model, date: saved.date, reading: result.reading });
  if (!live) return fail('reader_off');
  try {
    const turn = await (env.LIMITER ?? fallbackLimiter).take(env.ADDRESS ?? 'unknown');
    if (turn.code) return fail(turn.code, { 'retry-after': String(turn.retry) });
    const reading = await read(env.CLIENT ?? makeClient(env.ANTHROPIC_API_KEY), text, { claim, kind });
    return json({ ok: true, source: 'live', model: MODEL, reading });
  } catch (e) {
    const code = e instanceof ReaderError ? e.code : 'reader_error';
    console.error('describe failed:', code);             // the code only: error messages can quote the text
    return fail(code);
  }
}
