// One reading from the live model: ask, check, and ask once more if the check fails.
import Anthropic from '@anthropic-ai/sdk';
import { MODEL, SYSTEM, userMessage, repairMessage } from '../ai/prompt.js';
import { READING_SCHEMA } from '../ai/schema.js';
import { check } from '../ai/check.js';

export class ReaderError extends Error { constructor(code) { super(code); this.code = code; } }

export const makeClient = apiKey => new Anthropic({ apiKey, authToken: null, timeout: 20_000, maxRetries: 1 });

async function ask(client, messages, signal) {
  const reply = await client.messages.create({
    model: MODEL, max_tokens: 6000, system: SYSTEM, messages,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema: READING_SCHEMA } },
  }, { signal });
  if (reply.stop_reason === 'refusal') throw new ReaderError('reader_refused');
  if (reply.stop_reason === 'max_tokens') throw new ReaderError('reader_cut_off');
  if (reply.stop_reason !== 'end_turn') throw new ReaderError('reader_error');
  return reply.content;
}

function examine(content, text, claim) {
  const answer = content.filter(b => b.type === 'text').map(b => b.text).join('');
  let raw; try { raw = JSON.parse(answer); } catch { return { ok: false, reading: null, problems: ['the answer was not valid JSON'] }; }
  return check(raw, text, claim);
}

export async function read(client, text, { claim, totalMs = 45_000 } = {}) {
  const signal = AbortSignal.timeout(totalMs);           // covers both attempts and the SDK's own retry
  try {
    const messages = [{ role: 'user', content: userMessage(text, claim) }];
    const first = await ask(client, messages, signal);
    let result = examine(first, text, claim);
    if (!result.ok) {
      messages.push({ role: 'assistant', content: first }, { role: 'user', content: repairMessage(result.problems) });
      result = examine(await ask(client, messages, signal), text, claim);
    }
    if (!result.ok) throw new ReaderError('reader_confused');
    return result.reading;
  } catch (e) { throw new ReaderError(codeFor(e)); }
}

// Most specific first: the timeout and connection classes are themselves APIErrors.
export function codeFor(e) {
  if (e instanceof ReaderError) return e.code;
  if (e instanceof Anthropic.APIUserAbortError || e instanceof Anthropic.APIConnectionTimeoutError) return 'reader_slow';
  if (e instanceof Anthropic.APIConnectionError) return 'reader_unreachable';
  if (e instanceof Anthropic.RateLimitError) return 'reader_busy';
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError || e.status === 402) return 'reader_unavailable';
  if (e instanceof Anthropic.InternalServerError) return 'reader_busy';
  return 'reader_error';
}
