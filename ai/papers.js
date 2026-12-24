// Reading the papers in eval/papers/papers.json without an API key. Usage, from the project folder:
//   node ai/papers.js prompts <dir>   one file per paper, holding exactly what the API would be sent
//   node ai/papers.js check <dir>     check <dir>/<id>.out.json (or .out2.json after one repair, as the server allows)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { PAPER_SYSTEM, paperMessage, repairMessage } from './paper.js';
import { PAPER_SCHEMA } from './schema.js';
import { check } from './check.js';
const load = f => JSON.parse(readFileSync(f, 'utf8')), papers = load(new URL('../eval/papers/papers.json', import.meta.url)), [cmd, dir] = process.argv.slice(2);
if (cmd === 'prompts') {
  mkdirSync(dir, { recursive: true });
  for (const p of papers) writeFileSync(join(dir, `${p.id}.txt`), `=== SYSTEM ===\n${PAPER_SYSTEM}\n\n=== YOUR ANSWER ===\nOne JSON object that follows this JSON schema, and nothing else:\n${JSON.stringify(PAPER_SCHEMA)}\n\n=== USER ===\n${paperMessage(p.text)}\n`);
  console.log(papers.length, 'prompts, longest text', Math.max(...papers.map(p => p.text.length)));
} else for (const p of papers) {
  for (const n of [1, 2]) {
    const f = join(dir, `${p.id}.out${n === 1 ? '' : 2}.json`); if (!existsSync(f)) { if (n === 1) console.log('--  ', p.id); continue; }
    let r; try { r = check(load(f), p.text, undefined, 'paper'); } catch { r = { ok: false, problems: ['the answer was not valid JSON'] }; }
    console.log(r.ok ? 'ok  ' : 'FAIL', p.id, n === 2 ? 'second try' : '', r.ok ? (r.reading.can_run ? r.reading.retelling : r.reading.turn_away) : r.problems.join('; '));
    if (r.ok) break; if (n === 1) writeFileSync(join(dir, `${p.id}.repair.txt`), repairMessage(r.problems));
  }
}
