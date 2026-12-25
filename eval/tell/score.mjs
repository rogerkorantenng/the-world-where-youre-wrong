// node eval/tell/score.mjs A        Scores out-A.json against the key in A.json by PASSMARKS.md. A true under `from` means Claude showed the person's own words for that fact.
import { readFileSync } from 'node:fs';
import { settle, BLANK } from '../../public/app/form.js';
import { headlineOf } from './headline.mjs';
const [set, keyFile = `eval/tell/${set}.json`, outFile = `eval/tell/out-${set}.json`] = process.argv.slice(2);
const key = JSON.parse(readFileSync(keyFile, 'utf8')), out = JSON.parse(readFileSync(outFile, 'utf8'));
const fits = (ok, v) => Array.isArray(ok) ? ok.map(String).includes(String(v)) : v >= ok.min && v <= ok.max;
const ASKED = ['n_per_group', 'groups', 'assignment', 'entry', 'marking'], n = { can: 0, kept: 0, shown: 0, right: 0, said: 0, got: 0, rivals: 0, rivalOk: 0, same: 0, cant: 0, away: 0, invented: 0, unsaid: 0 };
const one = ok => Array.isArray(ok) ? ok[0] : Math.round((ok.min + ok.max) / 2), pct = (a, b) => `${a} of ${b} (${b ? (100 * a / b).toFixed(1) : '-'}%)`;
for (const t of key) {
  const r = out[t.id]?.reading, say = [];
  if (!t.runnable) { n.cant++; if (r && !r.can_run) n.away++; else say.push(`KEPT, should be turned away (${t.why_not})`); }
  else {
    n.can++;
    if (!r?.can_run) say.push(`${r ? `TURNED AWAY: ${r.turn_away}` : `NO READING: ${out[t.id]?.error}`}`);
    else n.kept++;
    const F = { ...t.fields, found: { said: t.found !== 'not_said', ok: [t.found] } };
    for (const [k, f] of Object.entries(F)) {
      if (f === 'skip' || f == null) continue;
      if (f.said) n.said++; else n.unsaid++;
      if (!r?.can_run) continue;
      const quoted = Boolean(r.from[k]), good = f.said && fits(f.ok, k === 'found' ? r.found : r.study[k]);
      if (f.said && quoted) { n.shown++; if (good) { n.right++; n.got++; } else say.push(`${k} ${k === 'found' ? r.found : r.study[k]}, key ${JSON.stringify(f.ok)}`); }
      if (!f.said && quoted) { n.shown++; n.invented++; say.push(`${k} shown as said, key: not said`); }
    }
    if (r?.can_run) {
      if (r.rival) { n.rivals++; if (t.rivals.includes(r.rival.name)) n.rivalOk++; else say.push(`other explanation ${r.rival.name}, key ${t.rivals}`); } else say.push('no other explanation shown');
      const truth = {}; for (const [k, f] of Object.entries(t.fields)) if (f !== 'skip' && f?.said && k in BLANK.study) truth[k] = fits(f.ok, r.study[k]) ? r.study[k] : one(f.ok) === 'true' ? true : one(f.ok) === 'false' ? false : one(f.ok);
      const base = k => k in truth ? truth[k] : t.fields[k] === 'skip' ? r.study[k] : BLANK.study[k];
      const real = settle(Object.fromEntries(Object.keys(BLANK.study).map(k => [k, base(k)]))), draft = settle(Object.fromEntries(Object.keys(BLANK.study).map(k => [k, ASKED.includes(k) && !r.from[k] ? base(k) : r.study[k]])));
      const [a, b] = await Promise.all([headlineOf(real), headlineOf(draft)]); if (a === b) n.same++; else say.push(`headline ${b}, key ${a}`);
    }
  }
  console.log(t.id, say.length ? say.join(' | ') : 'right');
}
console.log(`
a. Read, not turned away: ${pct(n.kept, n.can)}, mark 85%
b. Facts shown with their words that are right: ${pct(n.right, n.shown)}, mark 90%  (${n.invented} of the wrong ones were never said)
c. Facts they said, read right with their words: ${pct(n.got, n.said)}, mark 70%
d. Other explanations on the key's list: ${pct(n.rivalOk, n.rivals)}, mark 80%; shown for ${pct(n.rivals, n.kept)}, mark 70%
e. Same headline: ${pct(n.same, n.kept)}, mark 80%
f. Turned away when it should be: ${pct(n.away, n.cant)}, mark 75%`);
