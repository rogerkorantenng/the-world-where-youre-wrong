// One reading from the live model: ask, check, and ask once more if the check fails.
import Anthropic from '@anthropic-ai/sdk';
import { MODEL, SYSTEM, userMessage, repairMessage } from '../ai/prompt.js';
import { PAPER_SYSTEM } from '../ai/paper.js';
import { TELL_SYSTEM } from '../ai/tell.js';
import { READING_SCHEMA, PAPER_SCHEMA, TELL_SCHEMA } from '../ai/schema.js';
import { check, checkName } from '../ai/check.js';

export class ReaderError extends Error { constructor(code) { super(code); this.code = code; } }

export const makeClient = apiKey => new Anthropic({ apiKey, authToken: null, timeout: 20_000, maxRetries: 1 });

const TELL = { story: [SYSTEM, READING_SCHEMA], paper: [PAPER_SYSTEM, PAPER_SCHEMA], tell: [TELL_SYSTEM, TELL_SCHEMA] };
async function ask(client, messages, signal, kind) {
  const [system, schema] = TELL[kind];
  const reply = await client.messages.create({
    model: MODEL, max_tokens: 6000, system, messages,
    output_config: { effort: 'medium', format: { type: 'json_schema', schema } },
  }, { signal });
  if (reply.stop_reason === 'refusal') throw new ReaderError('reader_refused');
  if (reply.stop_reason === 'max_tokens') throw new ReaderError('reader_cut_off');
  if (reply.stop_reason !== 'end_turn') throw new ReaderError('reader_error');
  return reply.content;
}

// Which checks refused an answer, by name only.
const note = (attempt, problems) => console.error(`reader: answer ${attempt} refused by`, [...new Set(problems.map(checkName))].join(', '));

function examine(content, text, claim, kind) {
  const answer = content.filter(b => b.type === 'text').map(b => b.text).join('');
  let raw; try { raw = JSON.parse(answer); } catch { return { ok: false, reading: null, problems: ['the answer was not valid JSON'] }; }
  return check(raw, text, claim, kind);
}

export async function read(client, text, { claim, kind = 'story', totalMs = 45_000 } = {}) {
  const signal = AbortSignal.timeout(totalMs);           // covers both attempts and the SDK's own retry
  try {
    const messages = [{ role: 'user', content: userMessage(text, claim) }];
    const first = await ask(client, messages, signal, kind);
    let result = examine(first, text, claim, kind);
    if (!result.ok) {
      note(1, result.problems);
      messages.push({ role: 'assistant', content: first }, { role: 'user', content: repairMessage(result.problems) });
      result = examine(await ask(client, messages, signal, kind), text, claim, kind);
    }
    if (!result.ok) { note(2, result.problems); throw new ReaderError('reader_confused'); }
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
