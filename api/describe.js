// Vercel function: the same handler the local server uses. The address comes from Vercel, never from the caller.
import { handle } from '../server/handler.js';

export default {
  fetch: request => handle(request, { ANTHROPIC_API_KEY: process.env.ANTHROPIC_API_KEY, READER: process.env.READER, ADDRESS: request.headers.get('x-real-ip') ?? 'unknown' }),
};
