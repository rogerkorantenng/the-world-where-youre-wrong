// node --env-file=<key file> eval/papers2/run.mjs <new|old> [folder of the code to test]     One live reading a paper. Refuses to run twice.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const [name, code = '.'] = process.argv.slice(2), dir = `eval/papers2/${name}`; if (existsSync(dir)) throw new Error(`${dir} is there already: a set is run once`);
const { makeClient, read } = await import(pathToFileURL(resolve(code, 'server/reader.js'))), papers = JSON.parse(readFileSync('eval/papers2/papers.json', 'utf8')), used = { in: 0, out: 0, calls: 0 }; mkdirSync(dir);
let next = 0; const worker = async () => { while (next < papers.length) { const p = papers[next++], c = makeClient(process.env.ANTHROPIC_API_KEY), make = c.messages.create.bind(c.messages); let last;
  c.messages.create = async (...a) => { const r = await make(...a); last = r; used.in += r.usage.input_tokens; used.out += r.usage.output_tokens; used.calls++; return r; };
  try { await read(c, p.text, { kind: 'paper' }); writeFileSync(`${dir}/${p.id}.json`, last.content.filter(b => b.type === 'text').map(b => b.text).join('')); } catch (e) { console.log(p.id, e.code ?? 'error'); } } };
await Promise.all([1, 2, 3, 4].map(worker)); console.log(name, used);
