// Scores both arms from the files in eval/. node eval/score.mjs  ->  eval/scores.json and a table. Rules: PASSMARKS.md.
import fs from 'node:fs';
import { check } from '../ai/check.js';
import { validate, rng } from '../public/app/engine.js';
import { rankQuestions } from '../public/app/question.js';

const at = f => new URL(f, import.meta.url), read = f => JSON.parse(fs.readFileSync(at(f), 'utf8'));
const stories = read('stories.json'), gold = Object.fromEntries(read('gold.json').map(g => [g.id, g]));
const outputs = arm => { // a retry file, if there is one, replaces the first answer
  const all = {};
  for (const f of fs.readdirSync(at('out/')).filter(f => f.startsWith(arm + '_')).sort((a, b) => a.includes('retry') - b.includes('retry')))
    Object.assign(all, read('out/' + f));
  return all;
};
const FIELDS = ['groups', 'assignment', 'n_per_group', 'entry', 'entry_percent', 'baseline', 'outcome', 'yes_percent', 'marking', 'weeks', 'population', 'dropout_percent', 'outcomes_tested', 'looks', 'classes_per_group', 'seen'];
const NUMERIC = new Set(['n_per_group', 'entry_percent', 'yes_percent', 'weeks', 'dropout_percent', 'outcomes_tested', 'looks', 'classes_per_group']);
const ORDER = ['compare', 'assignment', 'n', 'marking', 'entry', 'baseline', 'seen', 'dropout', 'weeks', 'outcomes', 'looks'];
const Q_OF = { groups: 'compare', assignment: 'assignment', n_per_group: 'n', entry: 'entry', entry_percent: 'entry', baseline: 'baseline', marking: 'marking', dropout_percent: 'dropout', outcomes_tested: 'outcomes', looks: 'looks', weeks: 'weeks', seen: 'seen' };
const DEFAULTS = [
  { groups: 'one', assignment: 'none', n_per_group: 30, entry: 'everyone', entry_percent: 100, baseline: true, outcome: 'score', yes_percent: 50, marking: 'objective', weeks: 12, population: 'adult', dropout_percent: 0, outcomes_tested: 1, looks: 1, classes_per_group: 0 },
  { groups: 'one', assignment: 'none', n_per_group: 100, entry: 'extreme_scores', entry_percent: 25, baseline: true, outcome: 'score', yes_percent: 50, marking: 'judged_not_blind', weeks: 26, population: 'adult', dropout_percent: 20, outcomes_tested: 1, looks: 1, classes_per_group: 0 },
];
const accepts = (field, g, v) => NUMERIC.has(field) || typeof g[0] === 'number' ? v >= g[0] && v <= g[1] : g.includes(v);

// ---------- one arm's answer, in one shape ----------
function ours(raw, text) {
  if (!raw) return { failed: 'no answer' };
  const r = check(raw, text); if (!r.ok) return { failed: r.problems.join('; ') };
  if (!r.reading.can_run) return { can_run: false, why: r.reading.turn_away };
  const { study, seen, from, claims } = r.reading;
  return { can_run: true, study, seen, claims, unsaid: Object.keys(from).filter(k => from[k] === '') };
}
function plain(raw) {
  if (!raw || typeof raw !== 'object') return { failed: 'no answer' };
  if (!raw.can_run) return { can_run: false, why: raw.turn_away };
  return { can_run: true, study: raw.study, seen: raw.seen, claims: raw.claims ?? [], unsaid: raw.not_stated ?? [], question: raw.question, question_field: raw.question_field };
}

// ---------- the gold as a study the engine can run ----------
const mid = g => typeof g[0] === 'number' ? Math.round((g[0] + g[1]) / 2) : g[0];
function goldStudy(g, base) {
  const s = { ...base };
  for (const f of FIELDS) if (f !== 'seen' && Array.isArray(g.fields[f])) s[f] = mid(g.fields[f]);
  if (s.groups !== 'one' && s.assignment === 'none') s.assignment = 'chosen';
  if (s.entry === 'everyone') s.entry_percent = 100; else if (s.entry_percent === 100) s.entry_percent = 25;
  s.yes_percent = Math.max(2, s.yes_percent); s.outcomes_tested = Math.max(1, s.outcomes_tested);
  const v = g.fields.seen, seen = Array.isArray(v) ? (typeof v[0] === 'number' ? { yes_percent: mid(v) } : { size: v[0] }) : undefined;
  const open = FIELDS.filter(f => !Array.isArray(g.fields[f]) && !(f === 'assignment' && s.groups === 'everyone_else') && !(f === 'baseline' && s.groups === 'one'));
  const bad = validate({ ...s, rival: 'maturation' }); if (bad.length) throw new Error(`${g.id}: ${bad}`);
  return { s, seen, open };
}
function mapQuestion(field, ids) {
  const id = Q_OF[field];
  if (id === 'assignment' && !ids.includes('assignment') && ids.includes('compare')) return 'compare';
  if (id === 'compare' && !ids.includes('compare') && ids.includes('assignment')) return 'assignment';
  return id;
}

// ---------- score ----------
const answers = { OURS: outputs('ours'), PLAIN: outputs('plain') }, rows = [];
const only = stories.filter(x => answers.OURS[x.id] && answers.PLAIN[x.id]);
for (const { id, text } of only) {
  const g = gold[id], arms = { OURS: ours(answers.OURS[id], text), PLAIN: plain(answers.PLAIN[id]) }, row = { id, can_run: g.can_run, arms: {} };
  if (!g.can_run) { for (const [k, a] of Object.entries(arms)) row.arms[k] = { away: a.can_run === false, why: a.why, right: a.why === g.turn_away, failed: a.failed }; rows.push(row); continue; }
  const ranks = [];
  for (const d of DEFAULTS) { const { s, seen, open } = goldStudy(g, d); ranks.push(await rankQuestions(s, open, { seen })); }
  row.best = ranks[0][0]; row.ranks = ranks.map(r => r.map(q => [q.id, q.cards]));
  const share = id => ranks.map(r => r[0]?.cards > 0 ? (r.find(q => q.id === id)?.cards ?? 0) / r[0].cards : null);
  for (const [k, a] of Object.entries(arms)) {
    const o = row.arms[k] = { away: a.can_run === false, why: a.why, failed: a.failed, a: [0, 0], value: [0, 0], said: [0, 0], b: [0, 0], wrong: [], invented: [] };
    for (const f of FIELDS) {
      const v = g.fields[f]; if (v === 'skip') continue;
      const said = a.can_run && !a.unsaid.includes(f);
      if (v === 'unstated') { o.b[1]++; if (a.can_run && !said) o.b[0]++; else if (a.can_run) o.invented.push(f); continue; }
      const got = !a.can_run ? undefined : f === 'seen' ? (typeof v[0] === 'number' ? a.seen?.yes_percent : a.seen?.size) : a.study?.[f], ok = a.can_run && accepts(f, v, got);
      o.a[1]++; o.value[1]++; o.said[1]++; if (said) o.said[0]++; if (ok) o.value[0]++; if (ok && said) o.a[0]++; else if (a.can_run) o.wrong.push(`${f}=${got}${said ? '' : ' (marked unstated)'}`);
    }
    if (a.can_run) {
      o.claims = a.claims.length;
      const left = [...a.claims]; // each gold claim needs a claim of its own
      o.both = g.claims.every(p => { const i = left.findIndex(c => new RegExp(p, 'i').test(c)); if (i < 0) return false; left.splice(i, 1); return true; });
      if (k === 'OURS') { const q = await rankQuestions(a.study, a.unsaid, { seen: a.seen }); o.asked = q[0]?.id; }
      else {
        o.asked = mapQuestion(a.question_field, row.ranks[0].map(q => q[0])); o.field = a.question_field; o.question = a.question;
        const s = { ...a.study }; if (s.entry === 'everyone') s.entry_percent = 100; if (s.outcome === 'score') s.yes_percent = 50;
        const bad = validate({ ...s, rival: 'maturation' }); o.formBad = bad;
        const q = bad.length ? [] : await rankQuestions(s, a.unsaid, { seen: a.seen });
        row.arms['PLAIN FORM + ENGINE'] = { asked: q[0]?.id, c: share(q[0]?.id) };
      }
    }
    o.c = share(o.asked);
  }
  row.arms['PLAIN FORM + ENGINE'] ??= { c: share(undefined) };
  row.arms['FIXED LIST'] = { asked: ORDER.find(q => row.ranks[0].some(x => x[0] === q)) }; row.arms['FIXED LIST'].c = share(row.arms['FIXED LIST'].asked);
  row.arms['ALWAYS HOW MANY'] = { asked: 'n', c: share('n') };
  row.arms.RANDOM = { c: ranks.map(r => r[0]?.cards > 0 ? r.reduce((s, q) => s + q.cards / r[0].cards, 0) / r.length : null) };
  rows.push(row);
}

const run = rows.filter(r => r.can_run), sum = a => a.reduce((x, y) => x + y, 0);
const pooled = (k, m) => rs => { const d = sum(rs.map(r => r.arms[k][m][1])); return d ? sum(rs.map(r => r.arms[k][m][0])) / d : NaN; };
const big = (r, i) => r.ranks[i][0]?.[1] >= 100; // the page asks nothing when fewer than 100 cards are at stake
const mean = (k, i, big1) => rs => { const v = rs.filter(r => !big1 || big(r, i)).map(r => r.arms[k].c[i]).filter(x => x !== null); return v.length ? sum(v) / v.length : NaN; };
function diff(f, g) { // paired bootstrap over stories
  const R = rng(1), d = [];
  for (let b = 0; b < 10000; b++) { const s = run.map(() => run[Math.floor(R.u() * run.length)]); d.push(f(s) - g(s)); }
  d.sort((a, b) => a - b); return { diff: f(run) - g(run), low: d[249], high: d[9749] };
}
const pts = x => (100 * x).toFixed(1), show = d => `${pts(d.diff)} (${pts(d.low)} to ${pts(d.high)})`, out = {}, table = [];
for (const [m, name] of [['a', '(a) stated fields read correctly'], ['value', '    value right, mark ignored'], ['said', '    marked as said (added later)'], ['b', '(b) unstated fields left unstated']]) {
  const d = diff(pooled('OURS', m), pooled('PLAIN', m)); out[m] = { ours: pooled('OURS', m)(run), plain: pooled('PLAIN', m)(run), ...d };
  table.push([name, pts(out[m].ours), pts(out[m].plain), show(d)]);
}
for (const [i, b, key, name] of [[0, false, 'c', '(c) question: share of best card change'], [0, true, 'c_big', '    only stories with 100+ cards at stake'], [1, false, 'c_second_defaults', '    all stories, second set of defaults']]) {
  const d = diff(mean('OURS', i, b), mean('PLAIN', i, b)); out[key] = { ours: mean('OURS', i, b)(run), plain: mean('PLAIN', i, b)(run), ...d };
  table.push([name, pts(out[key].ours), pts(out[key].plain), show(d)]);
  for (const k of ['PLAIN FORM + ENGINE', 'FIXED LIST', 'ALWAYS HOW MANY', 'RANDOM']) { const e = diff(mean('OURS', i, b), mean(k, i, b)); out[key][k] = { value: mean(k, i, b)(run), ours_minus: e }; table.push([`      yardstick: ${k}`, '', pts(out[key][k].value), show(e)]); }
}
const away = rows.filter(r => !r.can_run), two = run.filter(r => gold[r.id].claims.length > 1), one = run.filter(r => gold[r.id].claims.length === 1);
const n = (rs, f) => k => `${rs.filter(r => f(r.arms[k])).length}/${rs.length}`;
for (const [name, f] of [['(d) turned away, as it should be', n(away, a => a.away)], ['    with the same reason as the gold', n(away, a => a.right)], ['    wrongly turned away', n(run, a => a.away)], ['    answer unusable', n(rows, a => a.failed)], ['(e) both claims listed (stories with 2+)', n(two, a => a.both)], ['    2+ claims given to a one-claim story', n(one, a => a.claims > 1)]]) { out[name.trim()] = { ours: f('OURS'), plain: f('PLAIN') }; table.push([name, f('OURS'), f('PLAIN'), '']); }
// Added after batch 1 was seen, so not a pass mark: only the stories that neither arm turned away.
const kept = run.filter(r => !['OURS', 'PLAIN'].some(k => r.arms[k].away || r.arms[k].failed));
out.kept_by_both = { stories: kept.length };
for (const [m, f] of [['a', k => pooled(k, 'a')], ['b', k => pooled(k, 'b')], ['c', k => mean(k, 0)]]) {
  out.kept_by_both[m] = { ours: f('OURS')(kept), plain: f('PLAIN')(kept) };
  table.push([`(${m}) on the ${kept.length} stories both arms kept`, pts(f('OURS')(kept)), pts(f('PLAIN')(kept)), 'added later']);
}
console.log(`${rows.length} of ${stories.length} stories scored: ${run.length} runnable, ${away.length} to turn away\n`);
console.log(['', 'OURS', 'PLAIN / other', 'OURS minus it, 95%'].map((x, i) => x.padEnd(i ? 15 : 46)).join('')); for (const t of table) console.log(t.map((x, i) => x.padEnd(i ? 15 : 46)).join(''));
fs.writeFileSync(at('scores.json'), JSON.stringify({ summary: out, rows }, null, 1));
