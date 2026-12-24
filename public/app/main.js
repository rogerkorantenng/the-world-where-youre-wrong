// The page: one state object, one render function per step, and the two stands underneath.
import { h } from './dom.js';
import { createStadium } from './stadium.js';
import { createPool } from './pool.js';
import { applies } from './engine.js';
import * as S from './sim.js';
import { lineup, survives, byChance } from './lineup.js';
import { judge, judgeChange, CUT } from './verdict.js';
import { rankQuestions } from './question.js';
import * as T from './words.js';
import { ROWS, BLANK, settle } from './form.js';
import { COPY } from './copy.js';
import { dialView, range } from './dialview.js';
import { keyOf, unpack } from './runs.js';

const $ = id => document.getElementById(id), { num, cap } = T;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stadium = createStadium($('stands'), { reducedMotion: still });
const pool = createPool(), memory = new Map();
let stories = [], st = null, turn = 0, seats = null;

// ---------- running studies in the background, each one only once ----------
function run(study, opt, rank = 1) {
  const key = keyOf(study, opt);
  if (!memory.has(key)) {
    const p = pool.run(study, opt, { rank }); memory.set(key, p); p.catch(() => memory.delete(key));
    if (memory.size > 1500) memory.delete(memory.keys().next().value);
  }
  return memory.get(key);
}
// A true story comes with what the AI read and the runs for its first few screens. If they don't arrive, they are run here.
const kits = new Map();
const kit = id => kits.get(id) ?? kits.set(id, (async () => {
  try { const k = await (await fetch(`data/ready/${id}.json`)).json(); for (const [key, r] of Object.entries(k.runs)) memory.set(key, Promise.resolve(unpack(r))); return k; } catch { return {}; }
})()).get(id);

// ---------- the case being looked at ----------
function openCase(c) {
  const seen = S.seenSize(c.study, c.seen);
  st = { step: 'open', change: {}, dials: {}, effect: seen?.sd ?? S.SIZE.medium, rel: 0.8, rival: null, ...c, size: seen };
  if (seen?.sd) st.effectName = 'seen'; else st.effectName = 'medium';
  return st;
}
const fromStory = x => openCase({
  id: x.id, story: { ...x, ...COPY[x.id] }, own: false, tag: x.tag, words: COPY[x.id].words, retelling: COPY[x.id].retelling,
  study: strip(x.study_by_hand), seen: x.seen, strengths: x.strengths, ruledOut: x.ruled_out ?? {}, health: x.reading?.health,
});
const strip = ({ rival, ...s }) => s;
const changed = () => st.step === 'change';
const touched = () => changed() && JSON.stringify(S.applyChange(st.study, st.change)) !== JSON.stringify(st.study);
const now = () => changed() ? S.applyChange(st.study, st.change) : st.study;
const minNow = () => touched() ? undefined : st.size?.min;                 // a changed study is a plan for the next one: any clear improvement counts
const relOpt = () => st.study.baseline && st.rel !== 0.8 ? st.rel : undefined;
const opts = () => ({ strengths: st.strengths, min: minNow(), effect: st.effect, rel: relOpt() });
async function lines(study = now()) {
  const l = await lineup(study, opts(), run), rows = l.rows.map(r => st.ruledOut[r.rival] ? { rival: r.rival, status: 'blocked', why: st.ruledOut[r.rival] } : r);
  rows.sort((a, b) => (a.status === 'blocked') - (b.status === 'blocked'));
  const live = rows.filter(r => r.status === 'can' || r.status === 'might');
  return { rows, live, first: rows[0].rival, sure: live.length > 0 && live.slice(1).every(r => live[0].lo > r.hi) };
}
const dialOf = (rival, study = now()) => S.dial({ ...study, rival }, st.strengths?.[rival]);
async function pair(rival, study = now(), d = st.dials[rival], rank = 0, min = minNow()) {
  const s = { ...study, rival };
  if (applies(s) || byChance(study, rival)) { const o = { strength: 0, min, seed: 1, rel: relOpt() }; const t = { ...study, rival: 'confounding' }; return Promise.all([run(t, o, rank), run(t, { ...o, effect: st.effect }, rank)]); }
  const D = dialOf(rival, study), o = { min, rel: relOpt(), seed: 1, strength: D ? D.toStrength(d ?? D.mid) : 0 };
  return Promise.all([run(s, o, rank), run(s, { ...o, effect: st.effect }, rank)]);
}

// ---------- drawing ----------
const say = t => { $('live').textContent = t; };
function put(cls, ...kids) {
  const w = $('words'); w.className = cls; w.replaceChildren(...kids.flat(9).filter(Boolean));
  document.body.dataset.step = cls.split(' ')[0];
}
const focusTitle = () => { const t = document.querySelector('#words h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } if (scrollY > 0) scrollTo({ top: 0, behavior: 'instant' }); };
function stands([a, b], how, was) {
  if (st.you == null) { const i = a.up.indexOf(1), j = b.up.indexOf(1); st.you = i >= 0 ? i : Math.max(0, j); }
  seats = [a, b]; $('seat').hidden = true;
  const who = T.cap(st.words.runners);
  $('stands').setAttribute('aria-label', `Two stands of 1,000. Where it does nothing, ${num(a.count)} hold up a yellow card saying it worked. Where it works, ${num(b.count)} do. ${who} can be looked at one by one with the arrow keys.`);
  return stadium.crowd({ stands: [{ label: 'It does nothing', up: a.up, was: was?.[0].up }, { label: 'It works', up: b.up, was: was?.[1].up }], you: st.you, tag: st.tag }, how);
}
const counts = (a, b, kept) => h('p.counts',
  'Where it does nothing, ', h('b', num(a.count)), ` of 1,000 ${st.words.runners} still ${kept ? 'saw a change this big' : 'saw a clear improvement'}. Where it works, `, h('b', num(b.count)), ' did.');
const NOT_SAY = () => h('p.notsay', 'This can’t tell you whether it worked. It tells you whether this result could.');
const btn = (label, onclick, cls = '') => h(`button${cls}`, { type: 'button', onclick }, label);
const go = (step, extra = {}) => { Object.assign(st, extra, { step }); return STEPS[step](); };

const STEPS = {
  // 1. A true story, already loaded
  open() {
    const t = ++turn, c = st, facts = h('div.side.facts'); stadium.one({ tag: st.tag }); seats = null;
    $('stands').setAttribute('aria-label', 'One person holds up a yellow card that says It worked, in front of two empty stands.');
    put('open', h('div.lead', h('h1', st.retelling), h('p.big', `So did it work? We build two worlds: one where it does nothing, and one where it works. Then 1,000 ${st.words.runners} run the same study in each.`),
      h('div.acts', btn('Run it in both worlds', () => go('worlds', { fresh: true })), btn('Try your own story', () => go('ask'), '.quiet'))), facts);
    kit(c.id).then(k => { if (t !== turn) return; if (k.reading) facts.replaceChildren(...factList(c, k.reading)); return lines().then(l => pair(l.first)); }).catch(() => {});   // get ready while they read
  },

  // 2. The two worlds, one explanation at a time
  async worlds() {
    const t = ++turn, fresh = st.fresh; st.fresh = false;
    if (fresh || !st.rows) {
      put('worlds busy', h('div.lead', h('h1', 'Building both worlds…'), h('p.big', 'Same people, same luck. Only one thing differs: whether it works.')), h('div.side'));
      focusTitle();
    }
    if (st.raised) { st.dials[st.raised.rival] = st.raised.d; st.raised = null; }
    if (!st.own) await kit(st.id);
    const L = await lines(); if (t !== turn) return;
    st.rows = L.rows; if (!st.rival || !L.rows.some(r => r.rival === st.rival && r.status !== 'blocked')) st.rival = L.first;
    const D = dialOf(st.rival); st.dials[st.rival] ??= D?.mid;
    const [res, any] = await Promise.all([pair(st.rival), st.size ? pair(st.rival, st.study, st.dials[st.rival], 0, -Infinity) : null]); if (t !== turn) return;
    st.sees = any?.[1].count;                                                    // how many see any clear improvement, whatever its size
    if (fresh) { await stands(res, 'fill'); if (t !== turn) return; } else stands(res, 'wave');
    drawWorlds(L, res); if (fresh) focusTitle(); say(document.querySelector('#words h1').textContent + ' ' + document.querySelector('.counts').textContent);
  },

  // 3. Every explanation side by side
  async all() {
    const t = ++turn, L = await lines(); if (t !== turn) return;
    const group = (title, rows) => rows.length ? h('section', h('h2', title), h('ul.bars', rows.map(r => bar(r)))) : null;
    const off = L.rows.filter(r => r.status === 'blocked'), by = s => L.rows.filter(r => s.includes(r.status));
    put('all', h('div.lead', h('h1', L.live.length ? `${L.live.length === 1 ? 'One explanation' : `${cap(small(L.live.length))} explanations`} could have done this without it.` : 'None of the ones we simulate does it.'),
      h('p.big', 'We tried all nine explanations our simulator knows. Each one this design allows was run from its weakest believable setting to its strongest.'),
      L.live.length > 1 && !L.sure ? h('p', 'Their ranges overlap, so we can’t say which is strongest. That depends on things nobody measured.') : null,
      h('div.acts', btn('Change the study', () => go('change')), btn('Back to the worlds', () => go('worlds'), '.quiet'))),
    h('div.side.wide', group('Could do it at any believable strength', by(['can', 'no_test'])), group('Could do it, if strong enough', by(['might'])), group('Couldn’t, even at its strongest', by(['cannot'])),
      off.length ? h('details.why', h('summary', `Ruled out by how the study was done (${off.length})`), h('ul.off', off.map(r => h('li', h('b', T.RIVALS[r.rival].name), ' ', r.why ?? T.blockedWhy(r.rival, st.study))))) : null));
    focusTitle();
  },

  // 4. Change the study and watch which explanations fall
  async change() {
    const t = ++turn, study = now(), entering = document.body.dataset.step !== 'change';
    const base = await lines(st.study); if (t !== turn) return;
    if (!st.rival || base.rows.find(r => r.rival === st.rival)?.status === 'blocked') st.rival = base.first;
    // An explanation that fools almost nobody at the middle setting is turned up first, so the change has something to beat.
    const row = base.rows.find(r => r.rival === st.rival), D = dialOf(st.rival, st.study);
    if (!touched() && !st.raised && D && (st.dials[st.rival] ?? D.mid) === D.mid && row.mid <= CUT.survives && row.hi > CUT.survives) { st.raised = { rival: st.rival, d: D.mid }; st.dials[st.rival] = D.high; }
    const d = st.dials[st.rival], [L, res, first] = await Promise.all([lines(study), pair(st.rival, study, d), pair(st.rival, st.study, d)]); if (t !== turn) return;
    drawChange(base, L, res, first); if (entering) focusTitle();
    await stands(res, 'wave', seats ?? first); if (t === turn) say(document.querySelector('#words h1').textContent + ' ' + document.querySelector('.counts')?.textContent);
  },

  // 5. What better evidence found
  truth() {
    turn++; const x = st.story;
    put('truth', h('div.lead', h('h1', x.truth_title ?? 'What really happened'), x.happened.map(p => h('p.big', p)), h('p', x.fairness),
      h('div.acts', btn('Now try your own story', () => go('ask')), btn('Another true story', openStories, '.quiet'))),
    h('div.side', x.rebuild ? rebuilt(x.rebuild) : null, h('h2', 'Where this comes from'), h('ul.src', x.sources.map(s => h('li', h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.label), h('q', s.quote), s.read === 'abstract' ? h('span', ' (summary only)') : null)))));
    focusTitle();
  },

  ask(note) {
    turn++; const c = { tag: 'You' }; stadium.one(c); seats = null;
    const box = h('textarea', { id: 'story', rows: 5, maxLength: 2500, value: ask.text, 'aria-describedby': 'help trouble', placeholder: 'We moved our Monday meeting to standing up. Twenty-odd of us. After a month or so people said they felt less tired…' });
    const trouble = h('p.trouble', { id: 'trouble', role: 'alert' });
    const send = h('button', { type: 'submit' }, 'Read my story');
    box.addEventListener('input', () => { ask.text = box.value; });
    put('ask', h('form.lead', { onsubmit: e => { e.preventDefault(); read(box, trouble, send); } }, h('h1', 'Tell us about something you tried that worked.'),
      h('label', { htmlFor: 'story' }, 'What did you do, and what happened?'), box,
      h('p.help', { id: 'help' }, 'Messy is fine. Leave out people’s names. Claude Haiku reads it to fill in a form, and you check every line.'), trouble,
      h('div.acts', send, btn('Fill in the form myself', () => { reading = structuredClone(BLANK); check(true); }, '.quiet'))));
    if (note) { trouble.textContent = note; }
    focusTitle();
  },
};
// What the AI read out of the story, with the words each fact came from. Where we changed one, it says so.
function factList(c, r) {
  const S0 = c.study, say = (row, s) => row.pick ? row.pick.find(([v]) => v === String(s[row.key]))?.[1] : `${num(s[row.key])}`;
  const want = ['groups', 'n_per_group', 'entry', 'baseline', 'marking'].map(k => ROWS.find(x => x.key === k)).filter(x => (!x.show || x.show(S0)));
  return [h('h2', 'What Claude got from the story'), h('dl', want.map(row => {
    const same = String(S0[row.key]) === String(r.study[row.key]), from = r.from[row.key];
    return h('div', h('dt', row.q(c.words, S0)), h('dd', h('b', say(row, S0)), same ? (from ? h('q', from) : null) : h('span', `Claude read “${say(row, r.study)}”. We corrected it from the report.`)));
  })), h('details.why', h('summary', 'Read the whole story'), h('p', c.story.text))];
}
// Our world set beside the figure the real report worked out. Counted live from the stand, not typed in.
function rebuilt({ rival, scale, text }) {
  const p = h('p.rebuilt'); lines().then(() => pair(rival, st.study, undefined)).then(([a]) => { p.textContent = text((a.size.reduce((x, y) => x + y, 0) / a.size.length * scale).toFixed(1)); }, () => {});
  return h('div', h('h2', 'How close was our world?'), p);
}
const small = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? n;

function bar(r) {
  const name = T.RIVALS[r.rival].name, lo = Math.min(r.lo, r.mid, r.hi) / 10, hi = Math.max(r.lo, r.mid, r.hi) / 10;
  return h('li', h('button.bar', { type: 'button', onclick: () => go('worlds', { rival: r.rival }) }, h('span.nm', name), h('span.rg', r.noTest ? 'no fair test' : `${range(r)} fooled`),
    h('span.ln', { 'aria-hidden': 'true' }, h('i', { style: `left:${lo}%;width:${Math.max(.8, hi - lo)}%` }), h('u', { style: `left:${r.mid / 10}%` }))));
}

function drawWorlds(L, res) {
  const s = st.study, rival = st.rival, row = L.rows.find(r => r.rival === rival), D = dialOf(rival), kept = Boolean(st.size);
  const none = survives(L.rows), at = L.live.findIndex(r => r.rival === rival), title = h('h1'), cnt = h('div');
  const paint = ([a, b]) => {
    let kind = judge({ n: a.count, w: b.count, lo: row.lo, hi: row.hi, noTest: a.noTest });
    if (kind === 'misses' && st.sees >= CUT.misses) kind = 'survives';             // a bar set at the true size is missed half the time by luck alone
    if (kind === 'survives' && !none) kind = 'this_fails';
    title.textContent = T.headline(kind, { n: a.count, w: b.count, own: st.own });
    cnt.replaceChildren(counts(a, b, kept));
  };
  paint(res);
  let last = 0;
  const move = async (d, how) => { const id = ++last; st.dials[rival] = d; const r = await pair(rival, s, d); if (id !== last || st.step !== 'worlds') return; paint(r); stands(r, how); if (how === 'wave') say(title.textContent); };
  const next = L.live.length > 1 ? L.live[(at + 1) % L.live.length] : null;
  const max = Math.max(...L.rows.filter(r => r.hi != null).map(r => Math.max(r.lo, r.mid, r.hi)));
  put('worlds', h('div.lead', title, cnt,
    none ? h('p', `None of the explanations we simulate gives more than ${num(max)} of 1,000 a result like this, even at its strongest. There may be others we can’t simulate.${st.sees > res[1].count ? ` Where it works, luck leaves some just short of a change this big. ${num(st.sees)} saw a clear improvement of some size.` : ''}`)
      : row.lo === row.hi ? null : h('p', `The first number depends on ${T.RIVALS[rival].hinge}, and nobody knows that for sure. At the least we find believable it is ${num(Math.min(row.lo, row.hi))}. At the most it is ${num(Math.max(row.lo, row.hi))}. Slide it and see.`),
    h('div.acts', btn('Change the study', () => go('change')), btn('See all nine explanations', () => go('all'), '.quiet'), st.own ? null : btn('What really happened', () => go('truth'), '.quiet')), NOT_SAY(),
    st.health ? h('p.notsay', 'Don’t start or stop any treatment because of this.') : null),
  h('div.side',
    h('h2', T.RIVALS[rival].name), h('p', st.story?.reasons?.[rival] ?? T.RIVALS[rival].reason(st.words, s)),
    D ? dialView({ study: { ...s, rival }, dial: D, value: st.dials[rival] ?? D.mid, source: st.strengths?.[rival]?.why, count: async (d, w) => (await pair(rival, s, d, 5))[w === 'works' ? 1 : 0].count, onmove: d => move(d, 'none'), onset: d => move(d, 'none') }) : null,
    next ? h('p.next', L.sure && at === 0 ? 'This is the strongest one here. ' : at === 0 ? 'We start with this one, but its range overlaps with others, so it may not be the strongest. ' : '', btn(`Next: ${lower(T.RIVALS[next.rival].name)}`, () => go('worlds', { rival: next.rival }), '.link')) : null,
    assumed()));
}
const lower = s => s[0].toLowerCase() + s.slice(1);

function assumed() {
  const sizes = [...(st.size?.sd ? [['seen', 'As much as the result showed', st.size.sd]] : []), ...['small', 'medium', 'large'].map(k => [k, `${T.sizeWords[k]}: ${T.sizeSays(k)}`, S.SIZE[k]])];
  const sel = (label, list, value, on) => h('label.pick', label, h('select', { onchange: e => on(e.target.value) }, list.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t))));
  return h('details.why', h('summary', 'What else we assumed'),
    sel('Where it works, how much does it help?', sizes, st.effectName, v => { const z = sizes.find(x => x[0] === v); Object.assign(st, { effectName: v, effect: z[2] }); go(st.step); }),
    st.study.baseline && st.study.outcome === 'score' ? sel('How steady is the measure from one time to the next?', [[0.6, 'It jumps about'], [0.8, 'Fairly steady'], [0.9, 'Very steady']], st.rel, v => { st.rel = +v; go(st.step); }) : null,
    h('p', st.size ? 'A card goes up when the improvement is clear and at least as big as the one that was seen.' : 'A card goes up when the improvement is too clear to put down to luck, by the usual test.'));
}

function drawChange(base, L, [a, b], [a0, b0]) {
  const s = st.study, c = st.change, planned = touched(), row = L.rows.find(r => r.rival === st.rival);
  const kind = judgeChange({ n0: a0.count, w0: b0.count, n: a.count, w: b.count, hi: row.hi ?? a.count, noTest: a.noTest || row.noTest, touched: planned });
  const onlyBigger = planned && a.count > CUT.survives && JSON.stringify({ ...now(), n_per_group: 0 }) === JSON.stringify({ ...s, n_per_group: 0 });
  const set = patch => { st.change = { ...st.change, ...patch }; go('change'); };
  if (!planned) st.listed = base.live.map(r => r.rival);
  const standing = L.live, was = st.listed ?? base.live.map(r => r.rival), out = was.filter(r => !standing.some(x => x.rival === r)), came = standing.filter(r => !was.includes(r.rival));
  const radios = (name, legend, list, value, on) => h('fieldset', h('legend', legend), h('div.opts', list.map(([v, t]) => h('label.opt', h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => on(v) }), h('span', t)))));
  const how = S.compareOptions(s).map(k => [k, k === 'as_is' ? T.COMPARE.as_is[s.groups] : T.COMPARE[k]]), ns = S.sizeOptions(s);
  const key = document.activeElement?.closest('#words') ? [document.activeElement.name, document.activeElement.value] : null;
  const item = (r, cls, note) => h(`li${cls}`, h('button', { type: 'button', 'aria-pressed': String(r === st.rival), onclick: () => go('change', { rival: r }) }, T.RIVALS[r].name), h('span', note));
  put('change', h('div.lead', h('h1', T.changeHeadline(onlyBigger ? 'bigger' : kind)),
    a.noTest ? null : counts(a, b, !planned && Boolean(st.size)),
    !planned ? h('p', st.raised ? `We turned this explanation up to the most we find believable, so your change has something to beat.` : 'It still does nothing in the first world and still works in the second. Only the study changes.')
      : a.noTest ? null : h('p', st.size ? `This is a plan for the next study, so a card now means any clear improvement, big or small. By that test the study they ran would fool ${num(a0.count)}.` : `Before the change it was ${num(a0.count)} and ${num(b0.count)}.`),
    h('div.acts', st.own ? null : btn('What really happened', () => go('truth')), planned && !standing.length && b.count >= CUT.sees ? copyPlan() : null, btn('Back to the result', () => go('worlds'), '.quiet')), NOT_SAY()),
  h('div.side',
    how.length ? radios('compare', 'Compare them with', how, c.compare ?? 'as_is', v => set({ compare: v })) : null,
    ns.length > 1 ? radios('n', now().groups === 'one' ? `How many ${st.words.people}` : `How many ${st.words.people} in each group`, ns.map(n => [String(n), num(n)]), String(c.n ?? s.n_per_group), v => set({ n: +v })) : null,
    S.switchOptions(s).map(k => h('label.sw', h('input', { type: 'checkbox', role: 'switch', name: k, checked: Boolean(c[k]), onchange: e => set({ [k]: e.target.checked }) }), h('span', T.SWITCH[k])))),
  h('div.side.stand', h('h2', { 'aria-live': 'polite' }, standing.length ? `Still standing: ${standing.length}` : 'None of the ones we simulate still stands'),
    h('ul.who', standing.filter(r => !came.includes(r)).map(r => item(r.rival, '', r.noTest ? 'no fair test' : `${range(r)} fooled`)), came.map(r => item(r.rival, '.new', `new: ${range(r)} fooled`)), out.map(r => item(r, '.out', 'knocked out')))));
  if (key) document.querySelector(`#words [name="${key[0]}"][value="${key[1]}"]`)?.focus({ preventScroll: true });
}
function copyPlan() {
  const s = now(), c = st.change, n = num(s.n_per_group), text = [`Test ${n} ${st.words.people}${s.groups === 'one' ? '' : ' in each group'}.`,
    c.compare && c.compare !== 'as_is' ? `Compare them with: ${T.COMPARE[c.compare].toLowerCase()}.` : '', ...S.switchOptions(st.study).filter(k => c[k]).map(k => T.SWITCH[k] + '.')].filter(Boolean).join(' ');
  return btn('Copy this plan', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.replaceWith(h('p.plan', text)); } });
}

// ---------- the visitor's own story ----------
const ask = { text: '' };
let reading = null;
async function read(box, trouble, send, claim) {
  const text = box.value.trim(), t = ++turn;
  if (text.length < 20) { trouble.textContent = T.TROUBLE.empty; box.focus(); return; }
  send.disabled = true; send.textContent = 'Reading…'; trouble.textContent = '';
  let r; try { r = await (await fetch('/api/describe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(claim ? { text, claim } : { text }) })).json(); } catch { r = { code: 'offline' }; }
  if (t !== turn) return;
  send.disabled = false; send.textContent = 'Read my story';
  if (!r.ok) { trouble.textContent = ({ too_short: T.TROUBLE.empty, too_long: T.TROUBLE.long, slow_down: T.TROUBLE.busy, site_limit: T.TROUBLE.busy, reader_busy: T.TROUBLE.busy })[r.code] ?? T.TROUBLE.off; return; }
  if (!r.reading.can_run) { const [a, b] = T.AWAY[r.reading.turn_away] ?? T.AWAY.other; trouble.replaceChildren(h('b', a), ' ', b); box.focus(); return; }
  reading = r.reading; reading.source = r.source; check(false);
}
const unsaid = () => ROWS.filter(r => (!r.show || r.show(reading.study)) && !['seen_yes', 'entry_percent'].includes(r.key)).filter(r => !reading.from[r.key] && !reading.done?.includes(r.key)).map(r => r.key);
async function check(byHand) {
  const t = ++turn; reading.study = settle(reading.study); const { study: s, words: w } = reading, set = (k, v) => {
    (reading.done ??= []).push(k);
    if (k === 'seen') reading.seen.size = v; else if (k === 'seen_yes') reading.seen.yes_percent = v; else reading.study[k] = v === 'true' ? true : v === 'false' ? false : v;
    const id = `f-${k}`; check(byHand).then(() => {}); $(id)?.focus({ preventScroll: true });
  };
  const val = k => k === 'seen' ? reading.seen.size : k === 'seen_yes' ? reading.seen.yes_percent : s[k];
  const rows = ROWS.filter(r => !r.show || r.show(s)).map(r => {
    const from = reading.from[r.key === 'seen_yes' ? 'seen' : r.key], done = reading.done?.includes(r.key), id = `f-${r.key}`;
    const ctl = r.pick ? h('select', { id, onchange: e => set(r.key, e.target.value) }, r.pick.map(([v, l]) => h('option', { value: v, selected: String(val(r.key)) === v }, l)))
      : h('input', { id, type: 'number', min: r.min, max: r.max, value: val(r.key), inputMode: 'numeric', onchange: e => set(r.key, Math.round(Math.min(r.max, Math.max(r.min, +e.target.value || r.min)))) });
    return h(`div.row${from || done || byHand ? '' : '.gap'}`, h('label', { htmlFor: id }, r.q(w, s)), ctl, h('p.from', done ? 'You set this.' : from ? ['You said ', h('q', from)] : byHand ? '' : 'You didn’t say. This is our guess.'));
  });
  const word = (k, label) => h('label.pick', label, h('input', { value: w[k], maxLength: 40, onchange: e => { w[k] = e.target.value.trim().toLowerCase() || BLANK.words[k]; } }));
  const other = (reading.claims ?? []).slice(1), slot = h('div.one');
  put('check', h('div.lead', h('h1', byHand ? 'Fill in your study.' : 'Is this your study?'), reading.retelling ? h('p.big', reading.retelling) : null,
    other.length ? h('div.claims', h('p', 'You told us more than one thing. We can run one at a time:'), other.map(c => btn(c, () => reread(c), '.quiet'))) : null,
    slot, h('div.acts', btn('Run it in both worlds', start), btn('Back to my story', () => go('ask'), '.quiet'))),
  h('div.side.rows', byHand ? h('div.row', word('people', 'Who or what did you try it on?'), word('outcome', 'What did you measure?')) : null, rows));
  if (!byHand && !reading.asked) {
    const seen = reading.seen, qs = await rankQuestions(s, unsaid(), { seen, run: (a, b) => run(a, b, 3) }).catch(() => []); if (t !== turn) return;
    const q = qs[0]; if (!q || q.cards < 100) { slot.append(h('p', 'Nothing you left out would change much. Check the list, then run it.')); return; }
    const A = T.ASK[q.id], all = QUESTION_ANSWERS(q);
    slot.append(h('fieldset', h('legend', 'One question matters most: ', h('b', A.q(w, s))), h('p', `We tried every answer. This one moves more cards than anything else you left out.`), h('div.opts', all.map(([i, a]) => btn(A.a[i], () => {
      const { _seen, ...f } = a; Object.assign(reading.study, f); if (_seen) Object.assign(reading.seen, _seen); (reading.done ??= []).push(...q.asks, ...Object.keys(f)); reading.asked = true; check(false); $('words').querySelector('.acts button')?.focus();
    }, '.quiet')))));
  }
}
const QUESTION_ANSWERS = q => q.answers.map(a => [q.index?.(a) ?? q.answers.indexOf(a), a]);
async function reread(claim) { const f = { value: ask.text }, tr = h('p.trouble', { role: 'alert' }), b = h('button'); document.querySelector('.claims')?.append(tr); await read({ ...f, focus() {} }, tr, b, claim); }
function start() {
  const w = reading.words; w.runners = 'people';
  const s = reading.study, seen = s.outcome === 'yes_no' ? (reading.seen.yes_percent ? { yes_percent: reading.seen.yes_percent } : null) : reading.seen;
  openCase({ id: 'own', own: true, tag: 'You', words: w, retelling: reading.retelling, study: { ...s }, seen, ruledOut: {}, health: reading.health });
  go('worlds', { fresh: true }); $('ground').scrollIntoView?.({ block: 'nearest' });
}

// ---------- true stories ----------
function openStories() {
  const d = $('stories');
  d.replaceChildren(h('h2', { id: 'stories-h' }, 'True stories'), h('ul', stories.map(x => h('li', h('button', { type: 'button', onclick: () => { d.close(); location.hash = x.id; show(x.id); } }, x.title)))), btn('Close', () => d.close(), '.quiet'));
  d.showModal();
}
function show(id) { const x = stories.find(s => s.id === id) ?? stories[0]; fromStory(x); go('open'); }

// ---------- looking closer at one seat ----------
function look(p) {
  if (!p || !seats) { stadium.mark(null); $('seat').hidden = true; return; }
  stadium.mark(p); const r = seats[p.stand], sz = r.size[p.seat], yes = st.study.outcome === 'yes_no';
  const moved = yes ? `${Math.abs(sz * 100).toFixed(0)} more in 100 got the ${sz < 0 ? 'bad' : 'good'} result` : Math.abs(sz) < 0.02 ? 'no real change' : sz > 0 ? `a rise big enough to pass ${S.beats(sz)} in 100` : `a fall to below ${100 - S.beats(sz)} in 100`;
  $('seat').textContent = `Run ${p.seat + 1}, where it ${p.stand ? 'works' : 'does nothing'}: ${moved}. ${r.up[p.seat] ? 'Card up.' : 'Card down.'}`; $('seat').hidden = false; look.at = p;
}
const cv = $('stands'), at = e => { const b = cv.getBoundingClientRect(); return stadium.hit(e.clientX - b.left, e.clientY - b.top); };
let queued = false;
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || queued) return; queued = true; requestAnimationFrame(() => { queued = false; look(at(e)); }); });
cv.addEventListener('pointerleave', () => { if (document.activeElement !== cv) look(null); });
cv.addEventListener('click', e => { stadium.skip(); look(at(e)); });
cv.addEventListener('blur', () => look(null));
const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
cv.addEventListener('keydown', e => {
  if (e.key === 'Escape') { look(null); return; }
  if (e.key === 'Enter' && seats) { look(look.at ?? { stand: 0, seat: st.you ?? 0 }); say($('seat').textContent); }
  if (STEP[e.key] && seats) { e.preventDefault(); look(stadium.move(look.at ?? { stand: 0, seat: st.you ?? 0 }, ...STEP[e.key])); say($('seat').textContent); }
});
addEventListener('keydown', e => { if (e.key !== 'Tab') stadium.skip(); });
new ResizeObserver(() => stadium.resize()).observe($('ground'));
addEventListener('hashchange', () => { if (location.hash === '#own') go('ask'); else show(location.hash.slice(1)); });
$('nav-stories').onclick = openStories; $('nav-own').onclick = () => { if (location.hash !== '#own') location.hash = 'own'; else go('ask'); };

document.fonts?.ready.then(() => stadium.resize());
try {
  const all = await (await fetch('data/stories.json')).json();
  stories = Object.keys(COPY).map(id => all.find(x => x.id === id)).filter(Boolean);        // Florida opens
  document.querySelector('.name').href = `#${stories[0].id}`;
  show(location.hash.slice(1)); if (location.hash === '#own') go('ask');
} catch (e) { console.error(e); put('open', h('div.lead', h('h1', 'The page didn’t load fully.'), h('p.big', 'Please refresh to try again.'))); }
