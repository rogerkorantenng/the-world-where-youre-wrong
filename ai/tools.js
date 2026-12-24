// Making the saved readings without an API key. Usage, from the project folder:
//   node ai/tools.js prompts <dir>    one file per text, holding exactly what the API would be sent
//   node ai/tools.js check <dir>      check <dir>/<id>.out.json; on failure write <id>.repair.txt with the server's repair message
//   node ai/tools.js save <dir>       copy every passing answer, unchanged, to ai/saved/<id>.json
//   node ai/tools.js index            rebuild ai/saved/index.js
// A second answer after a repair is read from <id>.out2.json.
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MODEL, SYSTEM, userMessage, repairMessage } from './prompt.js';
import { READING_SCHEMA } from './schema.js';
import { check } from './check.js';

const here = fileURLToPath(new URL('.', import.meta.url)), stories = join(here, '../public/data/stories.json');
const load = f => JSON.parse(readFileSync(f, 'utf8'));
const texts = [...load(join(here, 'texts.json')), ...(existsSync(stories) ? load(stories).filter(s => s.text).map(s => ({ id: s.id, text: s.text })) : [])];
const [command, dir] = process.argv.slice(2);

function answer({ id, text, claim }) {
  let last = null;
  for (const [n, name] of [[1, `${id}.out.json`], [2, `${id}.out2.json`]]) {
    if (!existsSync(join(dir, name))) continue;
    let raw; try { raw = load(join(dir, name)); } catch { last = { n, ok: false, problems: ['the answer was not valid JSON'] }; continue; }
    last = { n, raw, ...check(raw, text, claim) }; if (last.ok) break;
  }
  return last;
}
function index() {
  const files = readdirSync(join(here, 'saved')).filter(f => f.endsWith('.json')).sort();
  writeFileSync(join(here, 'saved/index.js'), `// Made by \`node ai/tools.js index\`. Lists every saved reading so the Worker can bundle them.\n${files.map((f, i) => `import s${i} from './${f}' with { type: 'json' };`).join('\n')}\nexport default [${files.map((_, i) => `s${i}`).join(', ')}];\n`);
  console.log(`${files.length} saved readings`);
}

if (command === 'prompts') {
  mkdirSync(dir, { recursive: true });
  for (const { id, text, claim } of texts) writeFileSync(join(dir, `${id}.txt`), `=== SYSTEM ===\n${SYSTEM}\n\n=== YOUR ANSWER ===\nOne JSON object that follows this JSON schema, and nothing else:\n${JSON.stringify(READING_SCHEMA)}\n\n=== USER ===\n${userMessage(text, claim)}\n`);
  console.log(texts.map(t => t.id).join(' '));
} else if (command === 'check') {
  for (const t of texts) {
    const a = answer(t); if (!a) { console.log(`--    ${t.id}: no answer yet`); continue; }
    console.log(`${a.ok ? 'ok  ' : 'FAIL'}  ${t.id} (try ${a.n})${a.ok ? '' : `\n      ${a.problems.join('\n      ')}`}`);
    if (!a.ok && a.n === 1) writeFileSync(join(dir, `${t.id}.repair.txt`), repairMessage(a.problems));
  }
} else if (command === 'save') {
  for (const t of texts) {
    const a = answer(t); if (!a?.ok) continue;
    writeFileSync(join(here, 'saved', `${t.id}.json`), `${JSON.stringify({ text: t.text, ...(t.claim && { claim: t.claim }), model: MODEL, how: 'helper agent, no API key', date: new Date().toISOString().slice(0, 10), tries: a.n, reading: a.raw }, null, 1)}\n`);
  }
  index();
} else if (command === 'index') index();
else console.log('prompts <dir> | check <dir> | save <dir> | index');
