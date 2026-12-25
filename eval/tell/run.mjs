// node --env-file=<key file> eval/tell/run.mjs A        One live reading for each text in A.json or B.json. Writes out-A.json. Refuses to run a set twice. The posts themselves are not in this folder, so give a file with each `id` and `text` as the second argument.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { makeClient, read } from '../../server/reader.js';
const [set, from = `eval/tell/${set}.json`, to = `eval/tell/out-${set}.json`] = process.argv.slice(2);
if (existsSync(to)) throw new Error(`${to} is there already: a set is run once`);
const texts = JSON.parse(readFileSync(from, 'utf8')), client = makeClient(process.env.ANTHROPIC_API_KEY), make = client.messages.create.bind(client.messages), used = { in: 0, out: 0, calls: 0 };
client.messages.create = async (...a) => { const r = await make(...a); used.in += r.usage.input_tokens; used.out += r.usage.output_tokens; used.calls++; return r; };
if (texts.some(t => !t.text)) throw new Error('No texts here, only links to them. Collect them first, then give your file as the second argument.');
const out = {}; let next = 0;
const worker = async () => { while (next < texts.length) { const t = texts[next++], began = Date.now(); try { out[t.id] = { reading: await read(client, t.text, { kind: 'tell' }) }; } catch (e) { out[t.id] = { error: e.code ?? 'error' }; } out[t.id].seconds = (Date.now() - began) / 1000; writeFileSync(to, JSON.stringify(out, null, 1)); } };
await Promise.all([1, 2, 3, 4].map(worker));
const s = Object.values(out).map(x => x.seconds).sort((a, b) => a - b);
console.log(`${texts.length} texts, ${used.calls} calls, ${used.in} tokens in, ${used.out} out. Half took ${s[s.length >> 1]} s or less, the slowest ${s.at(-1)} s.`);
