// Runs the settings written in docs/sources/settings-<id>.md through every rival explanation the design allows.
// node test/stories-run.js <id> [--append]     Without an id it does nothing, so `node --test` can load it safely.
import { readFileSync, appendFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { validate } from '../public/app/engine.js';
import { seenSize } from '../public/app/sim.js';
import { lineup } from '../public/app/lineup.js';

const file = id => new URL(`../docs/sources/settings-${id}.md`, import.meta.url);
export const settings = id => JSON.parse(readFileSync(file(id), 'utf8').match(/```json\n([\s\S]*?)\n```/)[1]);
export async function runCase({ study, seen, strengths, effect, seed }) {
  const bad = validate(study); if (bad.length) throw new Error(bad.join('; '));
  const size = seenSize(study, seen);
  return { size, ...await lineup(study, { min: size?.min, strengths, effect: effect ?? size.sd, seed }) };
}
export function table({ size, rows }, effect) {
  const l = [`Reported size a card must reach: ${size ? `${size.min.toFixed(3)} (${study_unit(size)})` : 'none given, so any clear improvement counts'}. True effect in the works world: ${(effect ?? size.sd).toFixed(3)} SD.`, '',
    '| Rival explanation | Nothing-world, weakest | middle | strongest | Works-world, middle | Status |', '|---|---|---|---|---|---|'];
  for (const r of rows) l.push(r.blocked ? `| ${r.rival} | cannot happen in this design | | | | blocked |` : `| ${r.rival} | ${r.lo} | ${r.mid} | ${r.hi} | ${r.works} | ${r.status} |`);
  return l.join('\n');
}
const study_unit = z => (z.min === z.sd ? 'SD' : z.sd ? `share of people; ${z.sd.toFixed(3)} SD` : 'share of people');

const id = process.argv[1]?.endsWith('stories-run.js') && process.argv[2];
if (id) {
  const s = settings(id), out = table(await runCase(s), s.effect);
  const hash = execSync('git log -1 --format=%h -- public/app/engine.js public/app/sim.js public/app/lineup.js public/app/verdict.js', { cwd: new URL('..', import.meta.url) }).toString().trim();
  const text = `\n## Output, unedited\nRun ${new Date().toISOString().slice(0, 16)}Z, engine code at commit ${hash}, 1,000 runs per cell, seed ${s.seed}.\n\n${out}\n`;
  console.log(text); if (process.argv.includes('--append')) appendFileSync(file(id), text);
}
