// node --env-file=<key file> ai/examples.mjs        One live reading for each ready example, kept word for word in ai/saved/. Then: node ai/tools.js index
import { readFileSync, writeFileSync } from 'node:fs';
import { makeClient, read } from '../server/reader.js';
import { MODEL } from './prompt.js';
const at = f => new URL(f, import.meta.url), client = makeClient(process.env.ANTHROPIC_API_KEY), only = process.argv.slice(2);
for (const { id, text } of JSON.parse(readFileSync(at('examples.json'), 'utf8')).filter(x => !only.length || only.includes(x.id))) {
  const began = Date.now(), make = client.messages.create.bind(client.messages); let raw;
  const spy = { messages: { create: async (...a) => { const r = await make(...a); raw = r; return r; } } };
  const reading = await read(spy, text, { kind: 'tell' });
  writeFileSync(at(`saved/${id}.json`), `${JSON.stringify({ kind: 'tell', text, model: MODEL, how: 'live API', date: new Date().toISOString().slice(0, 10), reading: JSON.parse(raw.content.filter(b => b.type === 'text').map(b => b.text).join('')) }, null, 1)}\n`);
  console.log(id, (Date.now() - began) / 1000, 's', JSON.stringify(reading, null, 1));
}
