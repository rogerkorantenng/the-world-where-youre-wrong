// The page: one state object, one render function per step, and the two stands underneath.
import { h } from './dom.js';
import { createStadium } from './arena.js';
import { createPool } from './pool.js';
import { applies, TOGETHER } from './engine.js';
import * as S from './sim.js';
import { lineup, survives, seeing, alone as noneAlone, verdict, togetherJobs, missing, cancelled } from './lineup.js';
import { smallest, enough } from './smallest.js';
import { judgeChange, CUT } from './verdict.js';
import { QUESTIONS } from './question.js';
import * as T from './words.js';
import { ROWS, BLANK, settle, needsClasses } from './form.js';
import { COPY } from './copy.js';
import { dialView, range } from './dialview.js';
import { keyOf, unpack } from './runs.js';
import { verdictLine, nextStep, planSteps } from './plain.js';
import { stage, fixtures } from './later.js';

const $ = id => document.getElementById(id), { num, cap } = T;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stadium = createStadium($('stands'), { reducedMotion: still });
const pool = createPool(), memory = new Map();
const work = { asked: 0, done: 0 };
let stories = [], papers = null, examples = null, st = null, turn = 0, seats = null;

// ---------- running studies in the background, each one only once ----------
function run(study, opt, rank = 1) {
  const key = keyOf(study, opt);
  if (!memory.has(key)) {
    const c = st, p = pool.run(study, opt, { rank: rank - turn * 10, stale: () => c !== st, asked: n => { work.asked += n; }, done: () => { work.done++; if (work.done === work.asked) work.asked = work.done = 0; } }); memory.set(key, p);      // a case nobody is looking at any more is dropped
    p.catch(() => memory.delete(key));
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
const changed = () => st.step === 'change' || st.step === 'toss';
const touched = () => changed() && JSON.stringify(S.applyChange(st.study, st.change)) !== JSON.stringify(st.study);
const now = () => changed() ? S.applyChange(st.study, st.change) : st.study;
const minNow = () => touched() ? undefined : st.size?.min;                 // a changed study is a plan for the next one: any clear improvement counts
const ANY = -Infinity;                                                     // a card for any clear improvement, whatever its size
const relOpt = () => st.study.baseline && st.rel !== 0.8 ? st.rel : undefined;
const opts = min => ({ strengths: st.strengths, min, effect: st.effect, rel: relOpt() });
async function lines(study = now(), min = minNow()) {
  if (!st.own) await kit(st.id);
  const l = await lineup(study, opts(min), run), rows = l.rows.map(r => st.ruledOut[r.rival] ? { rival: r.rival, status: 'blocked', why: st.ruledOut[r.rival] } : r.unheld ? { ...r, why: 'Our simulator can’t run this one when people were picked this way and the result is yes or no.' } : r);
  rows.sort((a, b) => (a.status === 'blocked') - (b.status === 'blocked'));
  const live = rows.filter(r => r.status === 'can' || r.status === 'might');
  const works = survives(l) && !l.missing ? await seeing(study, opts(), run) : undefined;
  return { rows, live, together: l.together, missing: l.missing, works, first: rows[0].rival, sure: live.length > 0 && live.slice(1).every(r => live[0].lo > r.hi) };
}
// No single explanation does it, but all of them at once do.
const onlyTogether = L => Boolean(L.together && L.together.status !== 'cannot' && noneAlone(L.rows));
const dialOf = (rival, study = now()) => S.dial({ ...study, rival }, st.strengths?.[rival]);
async function pair(rival, study = now(), d = st.dials[rival], rank = 0, min = minNow()) {
  const s = { ...study, rival };
  if (applies(s) || cancelled(study, rival)) { const o = { strength: 0, min, seed: 1, rel: relOpt() }; const t = { ...study, rival: 'confounding' }; return Promise.all([run(t, o, rank), run(t, { ...o, effect: st.effect }, rank)]); }
  const D = dialOf(rival, study), o = { min, rel: relOpt(), seed: 1, strength: D ? D.toStrength(d ?? D.mid) : 0 };
  return Promise.all([run(s, o, rank), run(s, { ...o, effect: st.effect }, rank)]);
}

// ---------- drawing ----------
const say = t => { $('live').textContent = t; };
function put(cls, ...kids) {
  const w = $('words'); if (w.contains(document.activeElement) && document.activeElement.matches('input,select,textarea')) document.activeElement.blur();
  w.className = cls; w.replaceChildren(...kids.flat(9).filter(Boolean));
  document.body.dataset.step = cls.split(' ')[0]; $('cap').textContent = ''; stage(cls, stadium);
  for (const n of ['paper', 'own']) if (st && address().split('/')[0] === n) $(`nav-${n}`).setAttribute('aria-current', 'page'); else $(`nav-${n}`).removeAttribute('aria-current');
}
const focusTitle = () => { const t = document.querySelector('#words h1'); if (t) { t.tabIndex = -1; t.focus({ preventScroll: true }); } if (scrollY > 0) scrollTo({ top: 0, behavior: 'instant' }); };
function stands([a, b], how, was) {
  if (st.you == null) { const i = a.up.indexOf(1), j = b.up.indexOf(1); st.you = i >= 0 ? i : Math.max(0, j); }
  seats = [a, b]; $('seat').hidden = true; if (!st.own && !touched() && !played.has(st.id)) played.set(st.id, [a.count, b.count]);
  const who = T.cap(st.words.runners);
  $('stands').setAttribute('aria-label', `Two stands of 1,000. Where it does nothing, ${num(a.count)} hold up a yellow card saying it worked. Where it works, ${num(b.count)} do. ${who} can be looked at one by one with the arrow keys.`);
  return stadium.crowd({ stands: [{ label: 'It does nothing', up: a.up, was: was?.[0].up }, { label: 'It works', up: b.up, was: was?.[1].up }], you: st.you, tag: st.tag, coin: st.step === 'toss' || (Boolean(st.coin) && ['run', 'result'].includes(st.step)) }, how);
}
const counts = (a, b, kept, row) => { const saw = kept ? 'a change this big' : 'a clear improvement', why = row && T.RIVALS[row.rival] ? `If ${lower(T.RIVALS[row.rival].name)}, ` : '';
  return h('p.counts', why || 'Even where it does nothing, ', h('b', row ? range(row) : num(a.count)), ` of 1,000 ${why ? 'would see' : 'saw'} ${saw}${why ? ' even if it does nothing' : ''}. Where it works, `, h('b', num(b.count)), ` ${why ? 'would' : 'did'}.`); };
function spread(row, works) {                                                    // the two ends of the range, under the slider
  return h('table.spread', h('thead', h('tr', h('td'), h('th', { scope: 'col' }, 'It does nothing'), h('th', { scope: 'col' }, 'It works'))),
    h('tbody', [['Weakest', row.lo, works[0]], ['Strongest', row.hi, works[2]]].map(([t, n, w]) => h('tr', h('th', { scope: 'row' }, t), h('td', num(n)), h('td', num(w))))));
}
const now2 = ([n, w], which, kept) => [h('div.now', h('p', h('b', num(n)), ' where it does nothing'), h('p', h('b', num(w)), ' where it works')),
  h('p.cap', `Of 1,000 ${st.words.runners}, how many saw ${kept ? 'a change this big' : 'a clear improvement'}${which ? `, ${which}` : ''}.`)];
const mine = () => Boolean(st.own && !st.paper), FIND = 'Find the smallest change that would tell', back = () => go(st.base ?? 'worlds');
const NOT_SAY = () => h('p.notsay', 'This can’t tell you whether it worked. It tells you whether this result could.');
const btn = (label, onclick, cls = '') => h(`button${cls}`, { type: 'button', onclick }, label);
const address = () => ({ tell: 'own', heard: 'own/check', ask: 'own/form', papers: 'paper', check: reading?.kind === 'paper' ? 'paper/check' : 'own/form' })[st.step] ?? `${st.id}${st.step === 'open' ? '' : `/${st.step}`}`;
const go = (step, extra = {}, quiet) => {
  Object.assign(st, extra, { step }); if (!quiet && location.hash.slice(1) !== address()) history.pushState(null, '', `#${address()}`);
  return STEPS[step]();
};
// Says so when something takes longer than a blink.
async function wait(p) { const t = setTimeout(() => document.body.classList.add('busy'), 250); try { return await p; } finally { clearTimeout(t); document.body.classList.remove('busy'); } }
const keepFocus = id => { const el = id && $(id); if (el) el.focus({ preventScroll: true }); else if (document.activeElement === document.body || !document.activeElement) { const t = document.querySelector('#words h1'); t.tabIndex = -1; t.focus({ preventScroll: true }); } };

// The first pair of stands for a true story, whether the middle setting alone tells the story, and whether a coin has anything to beat.
const first = c => c.first ??= firstPair(c).catch(e => { c.first = null; throw e; });
async function firstPair(c) {
  if (!c.own) await kit(c.id); const min = c.size?.min ?? ANY, L = await lines(c.study, min); c.rows = L.rows; c.rival ??= L.first; const res = await pair(L.first, c.study, dialOf(L.first, c.study)?.mid, 0, min);
  return { rows: L.rows, res, fill: !(L.rows[0].status === 'might' && res[0].count < 100), coin: res[0].count >= 100 && !c.study.assignment.startsWith('random') };
}
// On a wide window the coin itself is the button; on a phone the same button stands below it.
function tossButton() {
  const b = h('button.toss', { type: 'button', onclick: () => go('toss', { change: { compare: 'random' } }) }, h('span', 'Toss a coin for who gets it'));
  for (const [e, v] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) b.addEventListener(e, () => stadium.nudge(v));
  return b;
}
function placeCoin() { const b = document.querySelector('.toss'), at = b && stadium.coinBox(); if (!b) return; b.classList.toggle('on-coin', Boolean(at)); if (at) for (const [k, v] of Object.entries(at)) b.style.setProperty(`--${k}`, `${v}px`); }
// An explanation that fools almost nobody at the middle setting is turned up first, so a change has something to beat.
async function raise() {
  const c = st, { rows } = await first(c), row = rows.find(r => r.rival === c.rival), D = c === st && dialOf(c.rival, c.study);
  if (D && !c.raised && (c.dials[c.rival] ?? D.mid) === D.mid && row.mid <= CUT.survives && row.hi > CUT.survives) { c.raised = { rival: c.rival, d: D.mid }; c.dials[c.rival] = D.high; }
}
const STEPS = {
  // 1. A true story, already loaded
  open() {
    turn++; const c = st; seats = null; st.change = {};
    $('stands').setAttribute('aria-label', `A dark stadium. One person, ${st.tag}, stands in a spotlight holding up a yellow card that says it worked.`);
    const run = btn('Run it in both worlds', async e => { const b = e.currentTarget; b.disabled = true; const t = turn; const r = await first(c).catch(() => null); if (t !== turn) return; go(r?.fill ? 'run' : 'result', { fresh: true }); });
    const cut = st.retelling.lastIndexOf('. ', st.retelling.length - 3) + 1;
    put(`open scene${st.retelling.length - cut > 20 ? ' long' : ''}`, h('div.lead', h('p.told', st.retelling.slice(0, cut)), h('h1', `${st.retelling.slice(cut).trim()} Did it work?`)), h('div.acts', run, h('button.mine', { type: 'button', onclick: () => go('tell') }, 'Tell us what you tried', h('small', 'My own study'))));
    stadium.one({ tag: st.tag, you: 0 });
    first(c).then(({ res }) => { if (st !== c || st.step !== 'open') return; const i = res[0].up.indexOf(1); st.you ??= i >= 0 ? i : Math.max(0, res[1].up.indexOf(1)); stadium.one({ tag: st.tag, you: st.you }); }).catch(() => {});
  },
  // The floodlights come on and both stands answer
  async run() {
    const t = ++turn, { res, coin } = await first(st); if (t !== turn) return; st.coin = coin; st.change = {};
    put('run scene', h('div.lead', h('h1', res[0].count < 50 ? `Only ${num(res[0].count)} looked like a success when nothing had worked.` : `${num(res[0].count)} still looked like a success. Nothing had worked.`)),
      h('div.acts', coin ? tossButton() : null, btn('What this result means', () => go('worlds'), coin ? '.second' : '')));
    placeCoin(); focusTitle(); await stands(res, 'fill'); if (t === turn) { document.body.classList.add('ran'); say(`Where it does nothing, ${num(res[0].count)} of 1,000 still saw ${st.size ? 'a change this big' : 'a clear improvement'}. Where it works, ${num(res[1].count)} did.`); }
  },
  // The coin goes up, and the cards that only luck was holding come down
  async toss() {
    const t = ++turn; st.change = { compare: 'random' }; const f = await first(st); if (t !== turn) return;
    if (!f.coin) { st.step = 'change'; st.change = st.study.assignment.startsWith('random') ? {} : st.change; history.replaceState(null, '', `#${address()}`); return STEPS.change(); }        // nothing here for a coin to beat, so show the full screen
    const study = now(), d = st.dials[st.rival], [res, before] = await Promise.all([pair(st.rival, study, d), pair(st.rival, st.study, d, 0, st.size?.min ?? ANY)]); if (t !== turn) return;
    const [a, b] = res, was = before[0].count, box = h('div.lead', { hidden: true }, h('h1', a.count < was ? `Toss a coin, and ${num(was)} falls to ${num(a.count)}.` : T.changeHeadline('same')), h('p.sub', `A card now means any clear improvement, big or small. ${mine() && b.count < CUT.sees ? `Where it works, only ${num(b.count)} see one. That’s not enough yet.` : `Where it works, ${num(b.count)} still see one.`}`)),
      acts = h('div.acts', { hidden: true }, mine() ? btn('Get my plan', () => go('smallest')) : st.own ? btn(FIND, () => go('smallest')) : btn('What really happened', () => go('truth')), btn('Change something else', () => go('change'), '.second'));
    put('toss scene', box, acts); st.coin = f.coin; await stands(res, 'toss', before); if (t !== turn) return;
    document.body.classList.add('ran'); box.hidden = acts.hidden = false; focusTitle(); say(box.textContent);
  },

  // The answer in one sentence, and one thing to do about it. Everything behind it is one press away.
  async result() {
    const t = ++turn, fresh = st.fresh; st.fresh = false; st.base = 'result'; st.change = {};
    if (fresh || !st.rows) { put('result scene busy', h('div.lead', h('p.told', 'Same people, same luck. Only one thing differs: whether it works.'), h('h1', 'Building both worlds…'), h('div.long', { hidden: true }, h('p.sub'))), h('div.acts', btn('Stop', () => { turn++; if (st.own) backToForm(); else show(st.id); }, '.second'))); focusTitle(); showLong(t); }
    const L = await lines(); if (t !== turn) return; st.rows = L.rows;
    const at = async rival => {
      const row = L.rows.find(r => r.rival === rival), out = row.status === 'blocked', mid = out ? undefined : dialOf(rival)?.mid, [res, any] = await Promise.all([pair(rival, st.study, mid), st.size ? pair(rival, st.study, mid, 0, ANY) : null]), n = res[0].count;
      return { rival, res, kind: verdict(L, { n, w: res[1].count, lo: out ? n : row.lo, hi: out ? n : row.hi, noTest: res[0].noTest }, any?.[1].count) };
    };
    const mix = onlyTogether(L), g = st.guess; let lost = false, v = mix ? { kind: 'together', rival: L.first, res: (await mixed(L)).res } : await at(L.first);
    // Claude's idea is the one shown when it leads to the very same verdict as the strongest one the code found. Otherwise the strongest is shown.
    if (!mix && g && g.name !== L.first && L.live.some(r => r.rival === g.name)) { const own = await at(g.name); if (own.kind === v.kind) v = own; else lost = own.res[0].count < v.res[0].count; }
    const f = await first(st); if (t !== turn) return;
    st.rival = v.rival; delete st.dials[v.rival];
    const open = !['survives', 'unfair', 'misses', 'no_test', 'together', 'mixed'].includes(v.kind), shown = g && g.name === v.rival && open, step = nextStep(st.study, { ...v, missing: L.missing }), coin = step.to === 'toss' && f.coin; st.coin = coin;
    const why = shown ? g.say : v.kind === 'survives' ? 'There may be other ways that we can’t test.' : mix ? `Here it’s ${T.names(L.together.names)}.` : lost && open ? `“${T.RIVALS[v.rival].name}” does this more often than Claude’s guess, so we used that one.` : open ? st.story?.reasons?.[v.rival] ?? T.RIVALS[v.rival].reason(st.words, st.study) : null;
    put('result scene', h('div.lead', h('h1', verdictLine(v.kind, { missing: L.missing, hinge: T.RIVALS[v.rival].hinge, people: st.words.people, study: st.study })), h('p.sub', why, why ? ' ' : '', h('span.not', 'This can’t tell you whether it worked.')), st.health ? h('p.sub', 'Don’t start or stop any treatment because of this.') : null),
      h('div.acts', coin ? tossButton() : step.to === 'done' && !st.own ? btn('What really happened', () => go('truth')) : step.change ? btn(step.label, () => go('change', { change: step.change })) : btn(mine() ? 'Get my plan' : FIND, () => go('smallest')), btn('See why', () => go('worlds'), '.second')));
    placeCoin(); focusTitle(); await stands(v.res, fresh ? 'fill' : 'wave'); if (t === turn) { document.body.classList.add('ran'); say(`${document.querySelector('#words h1').textContent} ${num(v.res[0].count)} of 1,000 where it does nothing, ${num(v.res[1].count)} where it works.`); }
  },

  // 2. The two worlds, one explanation at a time
  async worlds() {
    const t = ++turn, fresh = st.fresh; st.fresh = false;
    if (fresh || !st.rows) {
      put('worlds busy', h('div.lead', h('h1', 'Building both worlds…'), h('p.big', 'Same people, same luck. Only one thing differs: whether it works.'), h('div.long', { hidden: true }, h('p'), btn('Stop', () => { turn++; if (st.own) backToForm(); else show(st.id); }, '.quiet'))), h('div.side'));
      focusTitle(); showLong(t);
    }
    if (st.raised) { st.dials[st.raised.rival] = st.raised.d; st.raised = null; }
    const L = await lines(); if (t !== turn) return;
    if (onlyTogether(L) && st.mixed !== false) return together(L, fresh, t);
    st.rows = L.rows; if (!st.rival || !L.rows.some(r => r.rival === st.rival && r.status !== 'blocked')) st.rival = L.first;
    const D = dialOf(st.rival); st.dials[st.rival] ??= D?.mid;
    const [res, any] = await Promise.all([pair(st.rival), st.size ? pair(st.rival, st.study, st.dials[st.rival], 0, -Infinity) : null]); if (t !== turn) return;
    const D0 = dialOf(st.rival), blocked = L.rows.find(r => r.rival === st.rival).status === 'blocked';
    if (D0 && !blocked) { const ends = await Promise.all([D0.low, D0.high].map(d => pair(st.rival, st.study, d))); if (t !== turn) return; st.works = [ends[0][1].count, res[1].count, ends[1][1].count]; } else st.works = null;
    st.sees = any?.[1].count;                                                    // how many see any clear improvement, whatever its size
    if (fresh) { await stands(res, 'fill'); if (t !== turn) return; } else stands(res, 'wave');
    drawWorlds(L, res); if (fresh) focusTitle(); say(document.querySelector('#words h1').textContent + ' ' + document.querySelector('.now, .counts').textContent);
  },

  // 3. Every explanation side by side
  async all() {
    const t = ++turn, L = await lines(); if (t !== turn) return;
    const mix = onlyTogether(L), group = (title, rows) => rows.length ? h('section', h('h2', title), h('ul.bars', rows.map(r => bar(r)))) : null;
    const off = L.rows.filter(r => r.status === 'blocked'), by = s => L.rows.filter(r => s.includes(r.status));
    put('all', h('div.lead', h('h1', L.live.length ? `${L.live.length === 1 ? 'One explanation' : `${cap(small(L.live.length))} explanations`} could have done this without it.` : mix ? 'No single explanation does this alone. Together, they can.' : 'None of the ones we simulate does it.'),
      h('div.acts', btn('Change the study', () => go('change')), btn('Back to the worlds', () => go('worlds'), '.quiet'))),
    h('div.side.wide',
      h('p.big', 'We tried all nine explanations our simulator knows. Each one this design allows was run from its weakest believable setting to its strongest.'),
      !L.live.length && !mix && L.missing ? h('p', T.unfair(L.missing, st.words.people).why) : null, L.works < CUT.sees ? h('p', T.weak(L.works)) : null,
      mix ? h('section', h('h2', `${cap(T.allOf(L.together.names.length))} at once`), h('ul.bars', bar({ ...L.together, rival: TOGETHER }))) : null,
      L.live.length > 1 && !L.sure ? h('p', 'Their ranges overlap, so we can’t say which is strongest. That depends on things nobody measured.') : null,
      group('Could do it at any believable strength', by(['can', 'no_test'])), group('Could do it, if strong enough', by(['might'])), group('Too weak, even at its strongest', by(['cannot'])),
      off.length ? h('details.why', h('summary', `Not in play for this study (${off.length})`), h('ul.off', off.map(r => h('li', h('b', T.RIVALS[r.rival].name), ' ', r.why ?? T.blockedWhy(r.rival, st.study))))) : null));
    focusTitle(); if (!seats) { st.rows ??= L.rows; st.rival ??= L.first; const r = await pair(st.rival); if (t === turn) stands(r, 'none'); }
  },

  // 4. Change the study and watch which explanations fall
  async change() {
    const t = ++turn, study = now(), entering = document.body.dataset.step !== 'change';
    const base = await lines(st.study); if (t !== turn) return;
    if (!st.rival || (base.live.length && !base.live.some(r => r.rival === st.rival))) st.rival = base.first;
    await raise(); if (t !== turn) return;
    const d = st.dials[st.rival], list = lines(study), [res, first] = await wait(Promise.all([pair(st.rival, study, d), pair(st.rival, st.study, d)])); if (t !== turn) return;
    const L = await Promise.race([list, new Promise(ok => setTimeout(ok, 400))]); if (t !== turn) return;
    if (!L) { drawChange(base, null, res, first); stands(res, 'wave', seats ?? first); if (entering) focusTitle(); const late = await list; if (t !== turn) return; drawChange(base, late, res, first); say(document.querySelector('#words h1').textContent + ' ' + document.querySelector('.counts')?.textContent); return; }
    drawChange(base, L, res, first); if (entering) focusTitle();
    await stands(res, 'wave', seats ?? first); if (t === turn) say(document.querySelector('#words h1').textContent + ' ' + document.querySelector('.counts')?.textContent);
  },

  // 5. The least demanding change that pulls the two worlds apart
  async smallest() {
    const t = ++turn, c = st, began = performance.now(), usual = !st.own && st.rel === 0.8 && st.effectName === (st.size?.sd ? 'seen' : 'medium');
    put('smallest busy', h('div.lead', h('h1', 'Looking for the smallest change…'), h('p.big', 'Easiest first. We stop at the first one that pulls the two worlds apart.'), h('p.trying', { 'aria-live': 'polite' }), h('div.acts', btn('Stop', () => go('change'), '.quiet'))));
    focusTitle();
    let r = usual ? await savedSmallest(st.id) : null; if (t !== turn) return;
    // Slow searches show themselves: the stands fill with the first 200 runs of each change as it is tried.
    r ??= await smallest(st.study, { effect: st.effect, min: st.size?.min, strengths: st.strengths, rel: relOpt() }, (s, o) => run(s, o, 0), { stop: () => t !== turn || c !== st, onstep(p, q, i, of) {
      if (t !== turn || performance.now() - began < 1200 || !q.stands) return;
      document.querySelector('.trying').textContent = `Change ${i} of ${of}: ${p.ids.length ? T.doing(p.ids, st.words.people) : 'the study as it was'}.`;
      stands(q.stands.map(x => ({ ...x, up: Uint8Array.from({ length: 1000 }, (_, k) => x.up[k] ?? 0) })), 'none'); seats = null; $('cap').textContent = 'The first 200 runs of each';
    } }).catch(e => { if (e.name !== 'AbortError') console.error(e); return null; });
    if (t !== turn) return;
    if (!r) return put('smallest', h('div.lead', h('h1', 'That search didn’t finish.'), h('div.acts', btn('Try again', () => go('smallest')), btn('Change the study yourself', () => go('change'), '.quiet'))));
    if (mine() && r.best && r.answer === null) { const more = await enough(st.study, { effect: st.effect, strengths: st.strengths, rel: relOpt() }, (s, o) => run(s, o, 0), () => t !== turn); if (t !== turn) return; if (more) r = { ...r, best: more, more: true }; }
    // The stands show the same run as the coin toss and the change screen: the explanation being looked at. The search itself had to beat them all.
    if (r.best && !r.sized) { if (!st.rival) await first(st); await raise(); const res = await pair(st.rival, r.best.study, st.dials[st.rival], 0, ANY); if (t !== turn) return; r = { ...r, best: { ...r.best, stands: res } }; }
    drawSmallest(r); if (r.best) stands(r.best.stands, 'wave', seats); focusTitle(); say(document.querySelector('#words').innerText);
  },

  // 6. What better evidence found
  truth() {
    turn++; const x = st.story;
    const both = h('p.both', { 'aria-hidden': 'true' }), light = ([a, b]) => both.replaceChildren(h('span', 'It does nothing ', h('b', num(a.count))), h('span', 'It works ', h('b', num(b.count))));
    put('truth', h('div.lead', both, h('h1', x.truth_title ?? 'What really happened'), x.happened.map(p => h('p.big', p)), h('p.fair', x.fairness),
      h('div.acts', btn('Tell us what you tried', () => go('tell')), btn('Another true story', openStories, '.quiet'))),
    h('div.side', h('h2', 'Where this comes from'), h('ul.src', x.sources.map(s => h('li', h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.label), h('details.why', h('summary', `Their words${s.read === 'abstract' ? ' (summary only)' : ''}`), h('q', s.quote))))), x.rebuild ? rebuilt(x.rebuild) : null));
    if (seats) light(seats); else { const t = turn; first(st).then(({ res }) => { if (t === turn) { stands(res, 'none'); light(res); } }, () => {}); }
    focusTitle();
  },

  // 7. The visitor's own study: a short form, or a draft of it by Claude
  ask() { reading = docs.own ??= blank(); return check(); },
  // A sentence or two, read by Claude. Three ready ones open at once.
  async tell() {
    turn++; alone();
    const box = h('textarea', { id: 'story', rows: 4, maxLength: 2500, value: words.tell, 'aria-describedby': 'help trouble', placeholder: 'I tried… and then…', oninput: e => { words.tell = e.target.value; } });
    const trouble = h('p.trouble', { id: 'trouble', role: 'alert', tabIndex: -1 }), send = h('button', { type: 'submit' }, 'Test it'), side = h('div.side.told');
    put('ask tell', h('form.lead', { onsubmit: e => { e.preventDefault(); read('tell', box, trouble, send); } }, h('h1', 'What did you try?'),
      h('label', { htmlFor: 'story' }, 'One or two sentences. What did you do, and what happened?'), box, h('p.help', { id: 'help' }, 'Claude reads it. Leave out people’s names.'), trouble, h('div.acts', send)), side);
    focusTitle(); examples ??= await fetch('data/examples.json').then(r => r.ok ? r.json() : null).catch(() => null);
    side.replaceChildren(...(examples ? [h('h2', 'Or try one of these'), h('ul', examples.map(x => h('li', h('button', { type: 'button', onclick: () => { box.value = words.tell = x.text; read('tell', box, trouble, send); } }, h('b', x.name), h('span', x.text)))))] : []), btn('Fill in a form instead', () => go('ask'), '.link'));
  },
  // What Claude read, to be put right before anything runs. Whatever nobody said is asked first, one short question at a time.
  heard() {
    const r = docs.tell; if (!r) return go('tell', {}, true); turn++; const first = document.body.dataset.step !== 'check'; r.study = settle(r.study);
    const { study: s, words: w } = r, isDone = k => r.done.includes(k), said = k => r.from[k === 'seen_yes' ? 'seen' : k] || '';
    const val = k => k === 'found' ? r.found : k === 'seen' ? r.seen.size : k === 'seen_yes' ? r.seen.yes_percent : s[k], redo = id => { STEPS.heard(); (id && $(id) || document.querySelector('#words h1')).focus({ preventScroll: true }); };
    const set = (k, v) => { r.done.push(k); if (k === 'found') r.found = v; else if (k === 'seen') r.seen.size = v; else if (k === 'seen_yes') r.seen.yes_percent = v; else r.study[k] = v === 'true' ? true : v === 'false' ? false : v; };
    const text = h('blockquote.said'), marked = marks(r.text, [...new Set(Object.values(r.from).filter(Boolean))], r.rival?.because); text.append(...marked);
    const Q = r.found ? TELL_ASKS.map(id => QUESTIONS.find(x => x.id === id)).find(q => q.asks.every(k => !said(k) && !isDone(k)) && (!q.only || q.only(s))) : { id: 'found' };
    if (Q) {
      const A = Q.id === 'found' ? { q: () => 'What happened in the end?', a: Object.values(T.FOUND.own) } : T.ASK[Q.id], pick = i => { if (Q.id === 'found') set('found', Object.keys(T.FOUND.own)[i]); else { const f = Q.answers[i]; Object.assign(r.study, f); r.done.push(...Q.asks, ...Object.keys(f)); } STEPS.heard(); focusTitle(); };
      put('check hand quick', h('div.lead', h('p.step', 'One quick question'), h('h1', { id: 'q' }, A.q(w, s)), h('div.answers', { role: 'group', 'aria-labelledby': 'q' }, A.a.map((a, i) => h('button', { type: 'button', onclick: () => pick(i) }, a)))),
        h('div.side', h('h2', 'What you told us'), text, btn('Change my words', () => go('tell'), '.link')));
      if (first) alone(); return focusTitle();
    }
    const found = { key: 'found', q: () => 'What happened?', pick: Object.entries(T.FOUND.own) }, all = [found, ...ROWS].filter(x => !x.show || x.show(s)), main = x => ['found', 'groups', 'assignment', 'n_per_group', 'entry', 'marking'].includes(x.key) || (x.key === 'classes_per_group' && needsClasses(s)) || Boolean(said(x.key));
    const row = x => { const k = x.key, id = `f-${k}`, on = v => { set(k, v); redo(id); };
      return h('div.row', h('label', { htmlFor: id }, x.q(w, s)), x.pick ? h('select', { id, onchange: e => on(e.target.value) }, x.pick.map(([v, l]) => h('option', { value: v, selected: String(val(k)) === v }, l))) : h('input', { id, type: 'number', min: x.min, max: x.max, value: val(k), inputMode: 'numeric', onchange: e => { if (e.target.value !== '') on(Math.round(Math.min(x.max, Math.max(x.min, +e.target.value || x.min)))); } }),
        h('p.from', isDone(k) ? 'You told us.' : said(k) ? ['You said ', h('q', said(k))] : 'We assumed this.')); };
    const g = r.rival && !applies({ ...s, rival: r.rival.name }) && !cancelled(s, r.rival.name) ? r.rival : null, stop = noRun(r), rest = all.filter(x => !main(x));
    put('check hand heard', h('div.lead', h('h1', 'Did we get this right?'), text,
      stop ? h('p.trouble', { role: 'alert' }, T.NOT_WORKED.parts(stop)) : g ? h('div.other', h('p', 'Claude’s guess at what else could explain it'), h('h2', T.RIVALS[g.name].name), h('p.big', g.say)) : null,
      h('div.acts', stop ? btn('Try something else', () => { words.tell = ''; go('tell'); }) : btn('Yes, run it in both worlds', () => { caseOf(r); st.guess = g; go('result', { fresh: true }); }), btn('Change my words', () => go('tell'), '.quiet'))),
    h('div.side', h('h2', 'What Claude read'), h('div.rows', all.filter(main).map(row)), h('details.why', { open: Boolean(r.openRest), ontoggle: e => { r.openRest = e.currentTarget.open; } }, h('summary', 'What we assumed'), h('div.rows', rest.map(row)))));
    if (first) { alone(); focusTitle(); }
  },
  // 8. A published study, read by Claude
  async papers() {
    turn++; alone();
    const box = h('textarea', { id: 'story', rows: 7, maxLength: 12000, value: words.paper, 'aria-describedby': 'help trouble', placeholder: 'Title, abstract and methods section…', oninput: e => { words.paper = e.target.value; } });
    const trouble = h('p.trouble', { id: 'trouble', role: 'alert', tabIndex: -1 }), send = h('button', { type: 'submit' }, 'Read this study'), side = h('div.side.told');
    const open = x => { box.value = words.paper = x.text; words.cite = x; read('paper', box, trouble, send); };
    const list = xs => h('ul', xs.map(x => h('li', h('button', { type: 'button', onclick: () => open(x) }, h('b', x.say), h('span', x.cite)))));
    put('ask', h('form.lead', { onsubmit: e => { e.preventDefault(); if (words.cite?.text !== box.value) words.cite = null; read('paper', box, trouble, send); } }, h('h1', 'Read a published study.'),
      h('label', { htmlFor: 'story' }, 'Paste the title, abstract and methods'), box,
      h('p.help', { id: 'help' }, 'Claude Haiku copies the design into a form and shows the paper’s own words beside each answer it finds.'), trouble,
      h('div.acts', send)), side);
    focusTitle();
    papers ??= await fetch('data/papers.json').then(r => r.ok ? r.json() : null).catch(() => null);
    if (papers) side.replaceChildren(h('h2', 'Or open one of these'), list(papers.filter(x => !x.away)), h('h2.not', 'And two it has to turn away'), list(papers.filter(x => x.away)));
  },
  check() { return check(); },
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
  return h('details.why', h('summary', 'How close was our world?'), p);
}
// After two seconds, say how far along we are and offer a way out.
function showLong(t) {
  const tick = () => {
    const box = document.querySelector('.long'); if (t !== turn || !box || !work.asked) return;
    box.hidden = false; box.firstChild.textContent = `This is a big study, so it takes a while. ${Math.round(100 * work.done / work.asked)}% done.`; setTimeout(tick, 500);
  };
  setTimeout(tick, 2000);
}
const small = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? n;

function bar(r) {
  const mix = r.rival === TOGETHER, name = mix ? `${cap(small(r.names.length))} explanations together` : T.RIVALS[r.rival].name, lo = Math.min(r.lo, r.mid, r.hi) / 10, hi = Math.max(r.lo, r.mid, r.hi) / 10;
  return h('li', h('button.bar', { type: 'button', onclick: () => go('worlds', mix ? { mixed: true } : { rival: r.rival, mixed: false }) }, h('span.nm', name), h('span.rg', r.noTest ? 'no fair test' : `${range(r)} fooled`),
    h('span.ln', { 'aria-hidden': 'true' }, h('i', { style: `left:${lo}%;width:${hi > 0 ? Math.max(.8, hi - lo) : 0}%` }), h('u', { style: `left:${r.mid / 10}%` }))));
}

function drawWorlds(L, res) {
  const s = st.study, rival = st.rival, found = L.rows.find(r => r.rival === rival), out = found.status === 'blocked', row = out ? { ...found, lo: res[0].count, mid: res[0].count, hi: res[0].count } : found, D = out ? null : dialOf(rival), kept = Boolean(st.size), note = h('p'), short = h('p');
  const none = survives(L), at = L.live.findIndex(r => r.rival === rival), title = h('h1'), cnt = h('div.cnt'), ends = h('div'), plain = h('p.big.plainly');
  const paint = ([a, b]) => {
    let kind = verdict(L, { n: a.count, w: b.count, lo: row.lo, hi: row.hi, noTest: a.noTest }, st.sees);
    if (kind === 'together') kind = 'this_fails';                                 // they asked to see this one by itself
    title.textContent = kind === 'unfair' ? T.unfair(L.missing, st.words.people, s).title : T.headline(kind, { n: a.count, w: b.count, own: st.own && !st.paper, hinge: T.RIVALS[rival].hinge, many: small(L.together?.names.length) });
    plain.textContent = kind === 'unfair' ? '' : verdictLine(kind, { hinge: T.RIVALS[rival].hinge });
    short.textContent = !none && kept && b.count < 700 && st.sees >= b.count + 200 ? `Where it works, luck leaves many just short of a change this big. ${num(st.sees)} saw a clear improvement of some size.` : '';
    const d = st.dials[rival], middle = D && Math.abs(d - D.mid) < 1e-9, pairs = row.lo !== row.hi && st.works;
    cnt.replaceChildren(...(D ? now2([a.count, b.count], !middle ? 'at your setting' : st.strengths?.[rival] ? 'as measured' : 'at our middle guess', kept) : [counts(a, b, kept, out && st.own ? null : row)])); ends.replaceChildren(...(pairs ? [spread(row, st.works)] : []));
    note.textContent = kind === 'mixed' ? `With ${T.allOf(L.together.names.length)} at once, each at its strongest, ${num(L.together.hi)} of 1,000 are fooled: ${T.names(L.together.names)}.` : '';
  };
  paint(res);
  let last = 0;
  const move = async (d, how) => { const id = ++last; st.dials[rival] = d; const r = await wait(pair(rival, s, d)); if (id !== last || st.step !== 'worlds') return; paint(r); stands(r, how); if (how === 'wave') say(title.textContent); };
  const next = L.live.length > 1 ? L.live[(at + 1) % L.live.length] : null;
  const max = Math.max(...L.rows.filter(r => r.hi != null).map(r => Math.max(r.lo, r.mid, r.hi)));
  const why = none ? h('p', out ? `Every explanation we simulate is ruled out by how this study was done. The ${num(res[0].count)} are just luck. There may be other explanations we can’t simulate.${st.sees > res[1].count ? ` Where it works, luck leaves some just short of a change this big. ${num(st.sees)} saw a clear improvement of some size.` : ''}` : `None of the explanations we simulate gives more than ${num(max)} of 1,000 a result like this, even at its strongest.${L.together ? ` ${cap(T.allOf(L.together.names.length))} at once, at their strongest, fool ${num(L.together.hi)}.` : ''} There may be others we can’t simulate.${st.sees > res[1].count ? ` Where it works, luck leaves some just short of a change this big. ${num(st.sees)} saw a clear improvement of some size.` : ''}`) : [note, short];
  const more = () => h('div.more', onlyTogether(L) ? btn('Back to all of them together', () => go('worlds', { mixed: true }), '.link') : null, btn('See all nine explanations', () => go('all'), '.link'), st.own ? btn('Back to the form', () => backToForm(), '.link') : btn('What really happened', () => go('truth'), '.link'));
  put('worlds', h('div.lead', title, none && L.missing ? h('p', T.unfair(L.missing, st.words.people).why) : null, none && L.works < CUT.sees ? h('p', T.weak(L.works)) : null, plain, NOT_SAY(), st.health ? h('p.notsay', 'Don’t start or stop any treatment because of this.') : null,
    h('div.acts', btn('Find the smallest change that would tell', () => go('smallest')), btn('Change the study', () => go('change'), '.quiet'))),
  out ? h('div.side', cnt, why, h('h2', 'Why none of them works here'), h('ul.off', L.rows.map(r => h('li', h('b', T.RIVALS[r.rival].name), ' ', r.why ?? T.blockedWhy(r.rival, s)))), assumed(), more()) : h('div.side',
    h('h2', T.RIVALS[rival].name), h('p', st.story?.reasons?.[rival] ?? T.RIVALS[rival].reason(st.words, s)), cnt,
    D ? dialView({ study: { ...s, rival }, dial: D, value: st.dials[rival] ?? D.mid, source: st.strengths?.[rival]?.why, count: async (d, w) => (await pair(rival, s, d, 5))[w === 'works' ? 1 : 0].count, onmove: d => move(d, 'none'), onset: d => move(d, 'none') }) : null, ends, why,
    h('details.why.rest', { open: Boolean(st.restOpen), ontoggle: e => { if (e.target === e.currentTarget) st.restOpen = e.currentTarget.open; } }, h('summary', 'More about this'), next ? h('p.next', L.sure && at === 0 ? 'This is the strongest one here. ' : at === 0 ? 'We start with this one, but its range overlaps with others, so it may not be the strongest. ' : '', btn(`Next: ${lower(T.RIVALS[next.rival].name)}`, () => go('worlds', { rival: next.rival }), '.link')) : null, assumed(), more())));
  keepFocus(st.refocus); st.refocus = null;
}
// The range goes beside the big number, so one setting is never read as the answer.
const withRange = (r, kids) => { kids[0].firstChild.append(h('span.rg', `${r}, weakest to strongest`)); return kids; };
async function mixed() {
  const J = togetherJobs(st.study, opts(minNow())), all = await Promise.all(['lo', 'mid', 'hi'].map(k => Promise.all([run(J.study, J[k], 0), run(J.study, { ...J[k], effect: st.effect }, 0)])));
  const k = [1, 2, 0].find(i => all[i][0].count > CUT.survives) ?? 1; return { all, k, res: all[k], names: J.names };
}
// No single explanation does it. All of them at once do, so that is the run in the stands.
async function together(L, fresh, t) {
  const { all, k, res, names } = await mixed(L); if (t !== turn) return;
  const many = small(names.length), kept = Boolean(st.size);
  st.rows = L.rows; if (!st.rival || !L.rows.some(r => r.rival === st.rival && r.status !== 'blocked')) st.rival = L.first; st.works = null;
  if (fresh) { await stands(res, 'fill'); if (t !== turn) return; } else stands(res, 'wave');
  const top = Math.max(...L.rows.filter(r => r.hi != null).map(r => Math.max(r.lo, r.mid, r.hi)));
  put('worlds', h('div.lead', h('h1', T.headline('together', { many })), NOT_SAY(), st.health ? h('p.notsay', 'Don’t start or stop any treatment because of this.') : null,
    h('div.acts', btn('Find the smallest change that would tell', () => go('smallest')), btn('Change the study', () => go('change'), '.quiet'))),
  h('div.side', h('h2', `${cap(T.allOf(names.length))} at once`), h('p', 'Each one adds a little. The little bits add up.'), h('div.cnt', withRange(range(L.together), now2(res.map(x => x.count), ['with each at its weakest', 'with each at our middle guess', 'with each at its strongest'][k], kept))),
    h('ul.off.names', names.map(r => h('li', btn(T.RIVALS[r].name, () => go('worlds', { rival: r, mixed: false }), '.link')))),
    h('table.spread', h('thead', h('tr', h('td'), h('th', { scope: 'col' }, 'It does nothing'), h('th', { scope: 'col' }, 'It works'))),
      h('tbody', ['Each at its weakest', 'Each at our middle guess', 'Each at its strongest'].map((x, i) => h('tr', h('th', { scope: 'row' }, x), all[i].map(r => h('td', num(r.count))))))),
    h('p', `Run alone, none of them fools more than ${num(top)} of 1,000, even at its strongest.`),
    assumed(), h('div.more', btn('See all nine explanations', () => go('all'), '.link'), st.own ? btn('Back to the form', () => backToForm(), '.link') : btn('What really happened', () => go('truth'), '.link'))));
  keepFocus(st.refocus); st.refocus = null; if (fresh) focusTitle(); say(document.querySelector('#words h1').textContent + ' ' + document.querySelector('.now').textContent);
}
const lower = s => s[0].toLowerCase() + s.slice(1);

function assumed() {
  const sizes = [...(st.size?.sd ? [['seen', 'As much as the result showed', st.size.sd]] : []), ...['small', 'medium', 'large'].map(k => [k, `${T.sizeWords[k]}: ${T.sizeSays(k)}`, S.SIZE[k]])];
  const sel = (id, label, list, value, on) => h('label.pick', label, h('select', { id, onchange: e => { st.refocus = id; on(e.target.value); } }, list.map(([v, t]) => h('option', { value: v, selected: String(v) === String(value) }, t))));
  return h('details.why', { open: Boolean(st.assumedOpen), ontoggle: e => { st.assumedOpen = e.currentTarget.open; } }, h('summary', 'What else we assumed'),
    sel('as-effect', 'Where it works, how much does it help?', sizes, st.effectName, v => { const z = sizes.find(x => x[0] === v); Object.assign(st, { effectName: v, effect: z[2] }); go(st.step); }),
    st.study.baseline && st.study.outcome === 'score' && st.rival !== 'regression_to_mean' ? sel('as-rel', 'How steady is the measure from one time to the next?', [[0.6, 'It jumps about'], [0.8, 'Fairly steady'], [0.9, 'Very steady']], st.rel, v => { st.rel = +v; go(st.step); }) : null,
    h('p', st.size ? 'A card goes up when the improvement is clear and at least as big as the one that was seen.' : 'A card goes up when the improvement is too clear to put down to luck, by the usual test.'));
}

function drawChange(base, L, [a, b], [a0, b0]) {
  const waiting = !L; L ??= { rows: base.rows, live: [] };
  const s = st.study, c = st.change, planned = touched(), row = L.rows.find(r => r.rival === st.rival);
  const kind = judgeChange({ n0: a0.count, w0: b0.count, n: a.count, w: b.count, hi: row.hi ?? a.count, noTest: a.noTest || row.noTest, touched: planned });
  const onlyBigger = planned && a.count > CUT.survives && JSON.stringify({ ...now(), n_per_group: 0 }) === JSON.stringify({ ...s, n_per_group: 0 });
  const set = patch => { st.change = { ...st.change, ...patch }; go('change'); };
  if (!planned) st.listed = base.live.map(r => r.rival);
  const mix = !waiting && onlyTogether(L), lacks = !waiting && !mix && !L.live.length && !L.rows.some(r => r.noTest) && L.missing, standing = L.live, was = st.listed ?? base.live.map(r => r.rival), out = was.filter(r => !standing.some(x => x.rival === r)), came = standing.filter(r => !was.includes(r.rival));
  const radios = (name, legend, list, value, on) => h('fieldset', h('legend', legend), h('div.opts', list.map(([v, t]) => h('label.opt', h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => on(v) }), h('span', t)))));
  const how = S.compareOptions(s).map(k => [k, k === 'as_is' ? T.COMPARE.as_is[s.groups] : T.COMPARE[k]]), ns = S.sizeOptions(s);
  const key = document.activeElement?.closest('#words') ? [document.activeElement.name, document.activeElement.value] : null;
  const item = (r, cls, note) => h(`li${cls}`, h('button', { type: 'button', 'aria-pressed': String(r === st.rival), onclick: () => go('change', { rival: r }) }, T.RIVALS[r].name), h('span', note));
  const stand = waiting ? h('div.stand', h('h2', 'Trying the other explanations…')) : h('div.stand', h('h2', { 'aria-live': 'polite' }, standing.length ? `Still standing: ${standing.length}` : mix ? `None alone. ${cap(T.allOf(L.together.names.length))} together: ${range(L.together)} fooled` : 'None of the ones we simulate still stands'),
    h('ul.who', standing.filter(r => !came.includes(r)).map(r => item(r.rival, '', r.noTest ? 'no fair test' : `${range(r)} fooled`)), came.map(r => item(r.rival, '.new', `new: ${range(r)} fooled`)), out.map(r => item(r, '.out', 'knocked out'))), lacks ? h('p', T.unfair(lacks, st.words.people).why) : null, !waiting && L.works < CUT.sees ? h('p', T.weak(L.works)) : null);
  put('change', h('div.lead', h('h1', waiting ? 'Running the new study…' : planned && lacks && kind === 'tells' ? T.unfair(lacks, st.words.people, now()).title : T.changeHeadline(onlyBigger ? 'bigger' : kind === 'tells' && mix ? 'mixed_left' : kind === 'tells' && L.works < CUT.sees ? 'safe_but_misses' : kind === 'tells' && !base.live.length && survives(base) && !base.missing && !(base.works < CUT.sees) ? 'still_sound' : kind)),
    !planned ? h('p', st.raised ? `We turned this explanation up to the most we find believable, so your change has something to beat.` : 'It still does nothing in the first world and still works in the second. Only the study changes.')
      : a.noTest ? null : h('p', st.size ? `This is a plan for the next study, so a card now means any clear improvement, big or small. By that test the study they ran would fool ${num(a0.count)}.` : `Before the change it was ${num(a0.count)} and ${num(b0.count)}.`),
    !planned && mix ? h('p', `These counts test “${T.RIVALS[st.rival].name}” alone.`) : null,
    planned && standing.length && !row.noTest && row.status !== 'can' && row.status !== 'might' ? h('p.big', `${cap(small(standing.length))} other${standing.length > 1 ? 's' : ''} still could.`) : null,
    planned && !waiting && !a.noTest ? h('p', row.status === 'blocked' ? `“${T.RIVALS[st.rival].name}” can’t happen in this study, so these are luck alone.` : `These counts test “${T.RIVALS[st.rival].name}”. The others have their own.`) : null,
    h('div.acts', btn(mine() ? 'Get my plan' : FIND, () => go('smallest')), btn('Back to the result', back, '.quiet'))),
  h('div.side',
    how.length ? radios('compare', 'Compare them with', how, c.compare ?? 'as_is', v => set({ compare: v })) : null,
    ns.length > 1 ? radios('n', now().groups === 'one' ? `How many ${st.words.people}` : `How many ${st.words.people} in each group`, ns.map(n => [String(n), num(n)]), String(c.n ?? s.n_per_group), v => set({ n: +v })) : null,
    S.classOptions(s).length > 1 ? radios('classes', 'How many classes or teams in each group', S.classOptions(s).map(k => [String(k), `${num(k)} (${num(S.applyChange(s, { classes: k }).n_per_group)} ${st.words.people})`]), String(c.classes ?? s.classes_per_group), v => set({ classes: +v })) : null,
    S.switchOptions(s).map(k => h('label.sw', h('input', { type: 'checkbox', role: 'switch', name: k, checked: Boolean(c[k]), onchange: e => set({ [k]: e.target.checked }) }), h('span', T.SWITCH[k]))),
    stand,
    a.noTest ? null : counts(a, b, !planned && Boolean(st.size)),
    NOT_SAY(), h('div.more', planned && !standing.length && !mix && !L.missing && !(L.works < CUT.sees) && b.count >= CUT.sees ? copyPlan() : null, st.own ? null : btn('What really happened', () => go('truth'), '.link'))));
  $('cap').textContent = waiting || a.noTest ? '' : `${num(a.count)} fooled, ${num(b.count)} right`;
  if (key) document.querySelector(`#words [name="${key[0]}"][value="${key[1]}"]`)?.focus({ preventScroll: true });
}
const savedSmallest = async id => { try { const r = (await (await fetch('data/smallest.json')).json())[id]; return r.best ? { ...r, best: { ...r.best, stands: r.best.stands.map(x => unpack(x)) } } : r; } catch { return null; } };
function drawSmallest({ answer, best, tried, of, log, sized, more }) {
  const people = st.words.people, acts = [btn('Change the study yourself', () => go('change')), btn('Back to the result', back, '.quiet')];
  if (!best) return put('smallest', h('div.lead', h('h1', 'We can’t search this one.'), h('p.big', 'Our simulator can’t run every explanation when people were picked this way and the result is yes or no.'), h('div.acts', acts)));
  const none = answer === null, same = answer?.length === 0, s = best.study, each = `${num(s.n_per_group)} ${people}${s.groups === 'one' ? '' : ' in each group'}`;
  const line = x => h('li', h('b', x.ids.length ? cap(T.doing(x.ids, people)) : 'The study as it was'), ' ', h('span', x.full ? `${num(x.full[0])} of 1,000 fooled, ${num(x.full[1])} right` : `${num(x.quick[0] / 5)} of the first 200 fooled, ${num(x.quick[1] / 5)} right${x.unfair ? T.STILL[missing(st.study)] ?? ', but still not a fair comparison' : ''}`));
  const before = log.filter(x => x.quick[0] !== null && x.ids.join() !== best.ids.join());
  if (mine() && (same || best.ids.length)) {
    const steps = planSteps(s, st.words), title = more ? `This would tell: ${T.doing(best.ids, people)}.` : none ? `The best we found: ${T.doing(best.ids, people)}.` : same ? 'Run it again, the same way.' : `The smallest change: ${T.doing(answer, people)}.`;
    put('smallest plan', h('div.lead', h('h1', title), none && !more ? h('p', 'It’s fairer, but still not enough to settle it.') : null, h('div.acts', btn('Copy my plan', e => copyText(e.currentTarget, `A fairer test of ${st.words.thing || 'what I tried'}\n\n${steps.map((x, i) => `${i + 1}. ${x}`).join('\n')}`)), btn('Try another', () => { words.tell = ''; go('tell'); }, '.quiet'))),
      h('div.side', h('h2', `A fairer test of ${st.words.thing || 'what you tried'}`), h('ol.steps', steps.map(x => h('li', x))),
        h('p', `Run like this, ${num(best.stands[0].count)} of 1,000 would still be fooled if it does nothing. If it helps by a ${T.sizeWords[st.effectName]?.toLowerCase() ?? 'similar'} amount, ${num(best.stands[1].count)} would see it.`),
        h('details.why', h('summary', 'How we chose'), h('p', `${more ? `None of the ${of} changes and pairs of changes was enough, so we put the fair ones together and added people until it passed` : none ? `We tried all ${of} changes and pairs of changes` : tried === 1 ? 'We tried the study as it was, and it passed' : `We tried ${tried} of ${of} changes, easiest first, and stopped at the first that passes`}. To pass, no explanation we simulate may fool more than ${CUT.survives} of 1,000, even at its strongest, and at least ${CUT.sees} must be right where it works. The worst we saw was ${num(best.nothing)} fooled and ${num(best.works)} right. The order of effort is our own judgement.`), before.length ? h('ul.off', before.map(line)) : null), btn('Change it yourself', () => go('change'), '.link')));
    $('cap').textContent = `${num(best.stands[0].count)} fooled, ${num(best.stands[1].count)} right`; return;
  }
  put('smallest', h('div.lead', h('h1', none ? 'One or two changes wouldn’t be enough.' : same ? 'Nothing needs changing.' : `The smallest change: ${T.doing(answer, people)}.`),
    none ? h('p.big', best.ids.length ? `The best we found was to ${T.doing(best.ids, people)}.` : 'None of them did better than the study as it was.') : null,
    best.stands[0].count === best.nothing && best.stands[1].count === best.works ? null : h('p', `Every explanation we simulate has to pass, not just this one. The worst we saw ${best.rival === TOGETHER ? 'was with all of them at once:' : 'from any of them was'} ${num(best.nothing)} fooled and ${num(best.works)} right.`),
    h('div.acts', acts)),
  h('div.side', now2(best.stands.map(x => x.count), '', sized), h('p', `That’s with ${each}. Where it works, we let it help ${st.effectName === 'seen' ? 'as much as the result showed' : `by a ${T.sizeWords[st.effectName].toLowerCase()} amount`}. A card means ${sized ? `a clear change at least as big as the one that was seen, as on the first screen. ${num(best.sees)} saw a clear improvement of some size` : 'any clear improvement'}.`), !sized && st.own && st.size ? h('p', 'The first screen counted only changes as big as the one that was seen. This one plans the next study, so any clear improvement counts.') : null, h('h2', 'How we chose'), h('p', `We tried ${none ? `all ${of} changes and pairs of changes` : tried === 1 ? 'the study as it was, and it passed' : `${tried} of ${of}, easiest first, and stopped at the first that passes`}. To pass, no explanation we simulate may fool more than ${CUT.survives} of 1,000, even at its strongest${togetherJobs(best.study) ? ', nor may all of them at once' : ''}, and at least ${CUT.sees} must ${sized ? 'see a clear improvement of some size' : 'be right'} where it works. ${st.own && missing(st.study) ? T.ALSO[missing(st.study)] ?? 'It also has to be a fair comparison: chance decides who gets it, and no side rests on a single class or team. ' : ''}The order of effort is our own judgement.`),
    before.length ? h('details.why', { open: true }, h('summary', none ? 'What else we tried' : 'What wasn’t enough'), h('ul.off', before.map(line))) : null, NOT_SAY()));
  $('cap').textContent = `${num(best.stands[0].count)} fooled, ${num(best.stands[1].count)} right`;
}
async function copyText(b, text) { try { await navigator.clipboard.writeText(text); b.textContent = 'Copied'; } catch { b.replaceWith(h('p.plan', text)); } }
function copyPlan() {
  const s = now(), c = st.change, n = num(s.n_per_group), text = [`Test ${n} ${st.words.people}${s.groups === 'one' ? '' : ' in each group'}.`,
    c.compare && c.compare !== 'as_is' ? `Compare them with: ${T.COMPARE[c.compare].toLowerCase()}.` : '', c.classes > 1 ? `Have ${c.classes} classes or teams on each side.` : '', ...S.switchOptions(st.study).filter(k => c[k]).map(k => T.SWITCH[k] + '.')].filter(Boolean).join(' ');
  return btn('Copy this plan', e => copyText(e.currentTarget, text), '.link');
}

// ---------- the visitor's own story ----------
let reading = null;
const docs = {}, words = { own: '', tell: '', paper: '', cite: null };
const blank = () => ({ ...structuredClone(BLANK), kind: 'hand', done: [], found: null });
const alone = () => { stadium.one({ tag: 'You' }); seats = null; $('seat').hidden = true; $('stands').setAttribute('aria-label', 'You, holding up a yellow card that says It worked, in front of two empty stands.'); };

// Reading takes 10 to 20 seconds. Says what is happening, counts the seconds and can be stopped. It never guesses how far along it is.
function waiting(paper, text) {
  const from = Date.now(), clock = h('p.sub'), tick = () => { const s = Math.round((Date.now() - from) / 1000); clock.textContent = s < 25 ? `${s} second${s === 1 ? '' : 's'}. It usually takes ${paper ? '10 to 20' : 'under 10'}.` : `${s} seconds. This one is taking longer than usual.`; };
  alone(); tick();
  put('reading scene busy', h('div.lead', h('p.told', paper ? 'Looking for how many people there were, who they were compared with, and who judged the result.' : `“${text.length > 150 ? `${text.slice(0, 150).replace(/\s+\S*$/, '')}…` : text}”`), h('h1', paper ? 'Claude is reading the study.' : 'Claude is looking for what else could explain it.'), clock),
    h('div.acts', btn('Stop', () => { turn++; clearInterval(id); go(paper ? 'papers' : 'tell', {}, true); }, '.second')));
  const id = setInterval(tick, 1000); focusTitle(); return id;
}
async function read(doc, box, trouble, send, claim) {
  const text = box.value.trim(), t = claim ? turn : ++turn, paper = doc === 'paper', stop = (...x) => { trouble.replaceChildren(...x); trouble.focus?.(); trouble.scrollIntoView?.({ block: 'nearest' }); };
  if (text.length < (paper ? 200 : 20)) { trouble.textContent = paper ? T.TROUBLE.empty_paper : T.TROUBLE.empty; box.focus(); return; }
  const was = send.textContent; send.disabled = box.readOnly = true; send.textContent = 'Reading…'; trouble.textContent = '';
  let slow = null; const hold = setTimeout(() => { slow = waiting(paper, text); }, 300);                         // a saved reading is back before this
  let r; try { r = await (await fetch('/api/describe', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text, claim, kind: paper ? 'paper' : 'tell' }) })).json(); } catch { r = { code: 'offline' }; }
  clearTimeout(hold); clearInterval(slow); if (t !== turn) return;
  send.disabled = box.readOnly = false; send.textContent = was;
  if (slow && !(r.ok && r.reading.can_run)) { await STEPS[paper ? 'papers' : 'tell'](); trouble = $('trouble'); }      // back to their text, with the reason
  if (!r.ok) { stop(claim ? 'We can’t read that one right now. You can change the form by hand.' : ({ too_short: T.TROUBLE.empty, too_long: T.TROUBLE.long, slow_down: T.TROUBLE.busy, site_limit: T.TROUBLE.busy, reader_busy: T.TROUBLE.busy })[r.code] ?? (paper ? T.TROUBLE.off_paper : T.TROUBLE.off)); return; }
  if (!r.reading.can_run) { const [a, b] = (paper ? T.PAPER_AWAY : T.AWAY)[r.reading.turn_away] ?? T.AWAY.other; stop(h('b', a), ' ', b); return; }
  const got = docs[doc] = { ...r.reading, text, kind: doc, done: [], found: r.reading.found === 'not_said' ? null : r.reading.found, cite: paper ? words.cite : null };
  if (paper) reading = got; go(paper ? 'check' : 'heard');
}
// Lines that must be answered or ticked one by one. The first is always how many there were.
const CORE = ['found', 'n_per_group', 'groups', 'assignment', 'marking', 'entry', 'entry_percent', 'outcome', 'yes_percent', 'seen_yes', 'baseline'];
const ORDER = [...CORE, 'seen', 'dropout_percent', 'weeks', 'outcomes_tested', 'looks', 'population', 'classes_per_group'];
const ASK_ORDER = ['n', 'compare', 'assignment', 'classes', 'marking', 'entry', 'baseline', 'seen', 'dropout', 'weeks', 'outcomes', 'looks'];
const TELL_ASKS = ['compare', 'assignment', 'classes', 'n', 'entry', 'marking'];
const wrongWay = ({ study: s, seen }) => s.outcome === 'yes_no' && seen.yes_percent > 0 && seen.yes_percent <= s.yes_percent;
// Why this study can't be run, or null. The page only tests results that looked good.
const noRun = r => r.found === 'no_difference' ? T.NOT_WORKED.no_difference : r.found === 'opposite' || wrongWay(r) ? T.NOT_WORKED.opposite : null;
// The study in the form, as a case the stands can run. Keeps the same person marked as you.
function caseOf(r) {
  const s = r.study, paper = r.kind === 'paper', id = paper ? 'paper' : 'own', seen = s.outcome === 'yes_no' ? (r.seen.yes_percent ? { yes_percent: r.seen.yes_percent } : null) : r.seen, clean = x => x.trim().replace(/^(the|a|an|my|our) /i, '');
  openCase({ id, own: true, paper, tag: paper ? 'The study' : 'You', words: { ...r.words, thing: r.words.thing.replace(/^an? /i, 'the '), people: clean(r.words.people) || 'people', outcome: /^(how|whether|what|if)\b/i.test(r.words.outcome) ? 'result' : clean(r.words.outcome) || 'result', runners: paper ? 'research teams' : 'people' }, retelling: r.retelling, study: { ...s }, seen, ruledOut: {}, health: r.health, you: st?.id === id ? st.you : undefined });
}
const backToForm = () => { const p = st.paper; if (!p && st.guess !== undefined) return go('heard'); reading = docs[p ? 'paper' : 'own'] ?? reading; return go(p ? (reading ? 'check' : 'papers') : 'ask'); };

async function check() {
  const t = ++turn, r = reading, paper = r.kind === 'paper', draft = r.kind === 'draft', first = document.body.dataset.step !== 'check' || check.last !== r; check.last = r; if (needsClasses(r.study) && r.study.classes_per_group < 1) r.done = r.done.filter(k => k !== 'classes_per_group'); if (paper && needsClasses(r.study) && !r.from.classes_per_group && !r.done.includes('classes_per_group')) r.study.classes_per_group = 1; r.study = settle(r.study);
  const { study: s, words: w } = r, isDone = k => r.done.includes(k), said = k => r.from[k === 'seen_yes' ? 'seen' : k] || '';
  const again = id => setTimeout(() => { if (reading !== r || document.body.dataset.step !== 'check') return; const at = document.activeElement?.id; check(); $(at && at !== 'words' && $(at) ? at : id)?.focus({ preventScroll: true }); });
  const set = (k, v) => {
    r.done.push(k); if (must(k)) r.rest = false;
    if (k === 'found') r.found = v; else if (k === 'seen') r.seen.size = v; else if (k === 'seen_yes') r.seen.yes_percent = v; else r.study[k] = v === 'true' ? true : v === 'false' ? false : v;
    again(`f-${k}`);
  };
  const val = k => k === 'found' ? r.found : k === 'seen' ? r.seen.size : k === 'seen_yes' ? r.seen.yes_percent : s[k];
  const FOUND = { key: 'found', q: () => paper ? 'What did they find?' : 'What did you see?', pick: Object.entries(paper ? T.FOUND.paper : T.FOUND.own) };
  const must = k => CORE.includes(k) || (k === 'classes_per_group' && needsClasses(s)), place = k => k === 'classes_per_group' && needsClasses(s) ? CORE.indexOf('assignment') + .5 : ORDER.indexOf(k);
  const shown = [FOUND, ...ROWS.map(x => x.key === 'classes_per_group' && needsClasses(s) ? { ...x, min: 1 } : x)].filter(x => !x.show || x.show(s)).sort((a, b) => place(a.key) - place(b.key));
  const single = x => must(x.key) || Boolean(said(x.key));                             // confirmed on its own, not with the rest
  const open = x => !paper && single(x) && !isDone(x.key);
  const row = x => {
    const k = x.key, from = said(k), id = `f-${k}`, empty = k === 'found' ? !r.found : (!paper ? must(k) : k === 'classes_per_group' && needsClasses(s)) && !from && !isDone(k);
    const ctl = x.pick ? h('select', { id, onchange: e => { if (e.target.value) set(k, e.target.value); } }, empty ? h('option', { value: '', selected: true }, 'Choose…') : null, x.pick.map(([v, l]) => h('option', { value: v, selected: !empty && String(val(k)) === v }, l)))
      : h('input', { id, type: 'number', min: x.min, max: x.max, value: empty ? '' : val(k), inputMode: 'numeric', onchange: e => { if (e.target.value !== '') set(k, Math.round(Math.min(x.max, Math.max(x.min, +e.target.value || x.min)))); } });
    const quote = from ? [paper ? 'The paper says ' : 'You said ', h('q', from)] : '';
    const note = paper ? (isDone(k) ? 'You set this.' : quote || (k === 'seen' || k === 'seen_yes' ? 'No size found, so any clear improvement counts.' : 'Claude found no words for this, so it’s a guess.')) : quote;
    const tick = draft && from ? h('label.tick', h('input', { type: 'checkbox', id: `t-${k}`, checked: isDone(k), onchange: e => { if (e.target.checked) r.done.push(k); else r.done = r.done.filter(y => y !== k); left(); } }), 'That’s right') : null;
    return h(`div.row${paper && !from && !isDone(k) ? '.gap' : ''}`, h('label', { htmlFor: id }, x.q(w, s)), ctl, h('p.from', note), tick);
  };
  const word = (k, label) => h('div.row', h('label', { htmlFor: `w-${k}` }, label), h('input', { type: 'text', id: `w-${k}`, value: draft || isDone(`w-${k}`) ? w[k] : '', placeholder: k === 'people' ? 'tomato plants, year 9s, customers' : 'height, test marks, orders', maxLength: 40, onchange: e => { w[k] = e.target.value.trim() || BLANK.words[k]; r.done.push(`w-${k}`); again(`w-${k}`); } }));
  const slot = h('div.one'), cnt = h('div.sofar'), trouble = h('p.trouble', { role: 'alert' }), togo = h('p.togo', { 'aria-live': 'polite' });
  const left = () => { const n = shown.filter(open).length + (r.rest ? 0 : 1); togo.textContent = paper || noRun(r) ? '' : n ? `${n} ${n === 1 ? 'line' : 'lines'} to go.` : 'All set.'; };
  const start = () => {
    if (noRun(r)) { (document.querySelector('#words .trouble') ?? trouble).replaceChildren(...T.NOT_WORKED.parts(noRun(r))); return; }
    if (paper) { if (!r.found) { trouble.textContent = 'First pick what they found. We can only test a result that looked good.'; $('f-found').focus(); return; } if (needsClasses(s) && !said('classes_per_group') && !isDone('classes_per_group')) { trouble.textContent = 'First say how many classes or teams were in each group. If the paper doesn’t say, put 1.'; $('f-classes_per_group').focus(); return; } if (!st.rows) caseOf(r); go('result'); return; }
    const miss = shown.filter(open)[0];
    if (miss) { r.at = miss.key; check(); focusTitle(); return; }
    if (!r.rest) { document.querySelector('.trouble').textContent = 'Look over these lines, then tick the box.'; $('t-rest').focus(); return; }
    caseOf(r); go('result', { fresh: true });
  };
  if (!paper) return wizard({ r, s, w, draft, shown, must, single, open, said, isDone, val, again, start, row, first });
  const other = draft ? (r.claims ?? []).slice(1) : [], top = shown.filter(single), rest = shown.filter(x => !single(x)), gaps = top.filter(x => !said(x.key)), drafted = top.filter(x => said(x.key));
  put(`check${paper ? '' : ' hand'}`, h('div.lead',
    h('h1', paper ? 'Is this the study?' : draft ? 'Check Claude’s draft.' : 'What did you try?'),
    h('p.big', paper ? r.retelling : draft ? 'Claude filled in what it could from your words. It can be wrong, so tick each line or change it.' : 'Answer a few questions and we’ll run your study 1,000 times in a world where it does nothing, and 1,000 times in a world where it works.'),
    trouble, togo, h('div.acts', btn(paper ? 'See what this means' : 'Run it in both worlds', start),
      paper ? btn('Read another study', () => go('papers'), '.quiet') : btn('Tell us in your own words', () => go('tell'), '.quiet'),
      paper ? null : btn('Clear the form', () => { docs.own = null; go('ask'); }, '.quiet')),
    r.cite ? h('p.cite', h('a', { href: r.cite.url, target: '_blank', rel: 'noopener' }, r.cite.cite), ' CC BY 4.0, shortened.') : null,
    other.length ? h('div.claims', h('p', 'You told us more than one thing. We can run one at a time:'), other.map(c => btn(c, () => reread(c), '.quiet'))) : null),
  paper ? h('div.side', slot, cnt, h('h2', 'What Claude found in the paper'), h('div.rows', shown.filter(x => said(x.key)).map(row)), h('h2.not', 'What it found no words for'), h('div.rows', shown.filter(x => !said(x.key)).map(row)))
    : h('div.side', h('div.rows', word('people', 'Who or what did you try it on?'), word('outcome', 'What did you measure?'), gaps.map(row)), draft ? [h('h2.not', 'What Claude took from your words'), h('div.rows', drafted.map(row))] : null,
      h('h2.not', 'We’ve assumed the rest'), h('div.rows', rest.map(row)), h('label.tick', h('input', { type: 'checkbox', id: 't-rest', checked: Boolean(r.rest), onchange: e => { r.rest = e.target.checked; left(); } }), 'I’ve looked at these and they’re right')));
  if (first) focusTitle(); left();
  if (noRun(r)) trouble.replaceChildren(...T.NOT_WORKED.parts(noRun(r)));
  if (!paper) return;

  // The stands show the study as it now reads, and move with every answer.
  caseOf(r); st.step = 'check';
  if (noRun(r) || !r.found) { stadium.one({ tag: 'The study' }); seats = null; if (!r.found) trouble.textContent = 'Pick what they found, and the stands will fill.'; return; }
  const L = await wait(lines()).catch(() => null); if (t !== turn || !L) return; st.rows = L.rows; st.rival = L.first;
  const res = await pair(st.rival); if (t !== turn) return;
  cnt.replaceChildren(counts(...res, Boolean(st.size), L.rows[0].status === 'blocked' ? null : L.rows[0]), ...(onlyTogether(L) ? [h('p', `No single explanation does this alone. With ${T.allOf(L.together.names.length)} at once, ${range(L.together)} of 1,000 are fooled.`)] : [])); stands(res, first ? 'fill' : 'wave');
  const q = ASK_ORDER.map(id => QUESTIONS.find(x => x.id === id)).find(q => q.asks.every(k => !said(k) && !isDone(k)) && (!q.only || q.only(s)) && (q.id !== 'seen' || s.outcome === 'score'));
  if (!q) { slot.append(h('p', 'Change any line you like and watch the stands.')); return; }
  const A = T.ASK[q.id];
  slot.append(h('fieldset', h('legend', h('b', A.q(w, s).replace(/\byou\b/g, 'they'))), h('p', 'Claude found no words for this in the paper. Pick an answer and watch the stands.'), h('div.opts', q.answers.map((a, i) => btn(A.a[i], () => {
    const { _seen, ...f } = a; Object.assign(r.study, f); if (_seen) Object.assign(r.seen, _seen); r.done.push(...q.asks, ...Object.keys(f)); check(); document.querySelector('#words .one button, #words .acts button')?.focus({ preventScroll: true });
  }, '.quiet')))));
}
// Your study on the big screen: one question, big answers, and what you have said so far beside it.
function wizard({ r, s, w, draft, shown, must, single, open, said, isDone, val, again, start, row, first }) {
  const names = [['people', 'Who or what did you try it on?', 'tomato plants, year 9s, customers'], ['outcome', 'What did you measure?', 'height, test marks, orders']].map(([k, q, hint]) => ({ key: `w-${k}`, word: k, q: () => q, hint }));
  const steps = [...names, ...shown.filter(single), { key: 'rest', q: () => 'We’ve assumed the rest. Is it right?' }];
  if (r.after) { r.at = steps[steps.findIndex(x => x.key === r.after) + 1]?.key; r.after = null; }
  const i = Math.max(0, steps.findIndex(x => x.key === r.at)), x = steps[i], k = x.key, from = said(k), rest = k === 'rest', trouble = h('p.trouble', { role: 'alert' });
  const blankOne = x.word ? !(draft || isDone(k)) : k === 'found' ? !r.found : must(k) && !from && !isDone(k);
  const jump = key => { r.at = key; check(); focusTitle(); };
  const put_ = v => {                                                            // keep this answer and go on to the next question
    if (x.word) w[x.word] = v.trim() || BLANK.words[x.word]; else if (k === 'found') r.found = v; else if (k === 'seen') r.seen.size = v; else if (k === 'seen_yes') r.seen.yes_percent = v; else r.study[k] = v === 'true' ? true : v === 'false' ? false : v;
    if (!isDone(k)) r.done.push(k); if (must(k)) r.rest = false; r.after = k; if (noRun(r)) r.after = null, r.at = k; check(); focusTitle();
  };
  const field = x.pick || rest ? null : h('input.answer', { id: `f-${k}`, type: x.word ? 'text' : 'number', min: x.min, max: x.max, maxLength: x.word ? 40 : undefined, inputMode: x.word ? 'text' : 'numeric', placeholder: x.hint ?? '', value: blankOne ? '' : x.word ? w[x.word] : val(k), 'aria-labelledby': 'q', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); next(); } } });
  const next = () => {
    if (rest) return start();
    if (x.pick) { if (blankOne) { trouble.textContent = 'Pick one to go on.'; return; } return put_(String(val(k))); }
    if (x.word) return put_(field.value);
    if (field.value === '') { trouble.textContent = 'Type a number to go on.'; field.focus(); return; }
    put_(Math.round(Math.min(x.max, Math.max(x.min, +field.value || x.min))));
  };
  const answers = x.pick ? h('div.answers', { role: 'group', 'aria-labelledby': 'q' }, x.pick.map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(!blankOne && String(val(k)) === v), onclick: () => put_(v) }, l))) : null;
  const show = y => y.word ? w[y.word] : y.pick ? y.pick.find(([v]) => v === String(val(y.key)))?.[1] : num(val(y.key));
  const past = steps.filter((y, n) => !y.key.startsWith('rest') && isDone(y.key) && n !== i), others = draft && i === 0 ? (r.claims ?? []).slice(1) : [];
  if (noRun(r)) trouble.replaceChildren(...T.NOT_WORKED.parts(noRun(r)));
  const lamps = h('ol.lamps', { 'aria-hidden': 'true' }, steps.map((y, n) => h(`li${n === i ? '.at' : isDone(y.key) ? '.lit' : ''}`)));
  const tick = h('label.tick', h('input', { type: 'checkbox', id: 't-rest', checked: Boolean(r.rest), onchange: e => { r.rest = e.target.checked; } }), 'I’ve looked at these and they’re right');
  put(`check hand${rest ? ' rest' : ''}`, h('div.lead', h('p.step', { 'aria-label': `Question ${i + 1} of ${steps.length}` }, h('b', num(i + 1)), ` of ${steps.length}`), h('h1', { id: 'q' }, x.q(w, s)),
    from ? h('p.from', 'You said ', h('q', from)) : null, answers, field, rest ? [h('div.rows', shown.filter(y => !single(y)).map(row)), tick] : null, trouble,
    others.length ? h('div.claims', h('p', 'You told us more than one thing. We can run one at a time:'), others.map(c => btn(c, () => reread(c), '.quiet'))) : null,
    h('div.acts', btn(rest ? 'Run it in both worlds' : from && !isDone(k) ? 'That’s right' : 'Next', next), i ? btn('Back', () => jump(steps[i - 1].key), '.quiet') : btn('Tell us in your own words', () => go('tell'), '.quiet')), lamps),
  h('div.side', past.length ? [h('h2', 'So far'), h('dl.past', past.map(y => h('div', h('dt', y.q(w, s)), h('dd', h('button', { type: 'button', onclick: () => jump(y.key), 'aria-label': `Change: ${show(y)}` }, show(y)))))), btn('Clear the form', () => { docs.own = null; go('ask'); }, '.link')]
    : h('p.big', draft ? 'Claude filled in what it could from your words. It can be wrong, so check each answer.' : 'Answer a few questions and we’ll run your study 1,000 times in a world where it does nothing, and 1,000 times in a world where it works.'),
    st?.id === 'own' && st.rows ? h('section.small', h('h2', 'The smallest change that would tell'), btn('Find it', () => go('smallest'), '.quiet')) : null));
  if (first) { focusTitle(); alone(); }
}
// The visitor's own text with the words Claude used underlined, and the ones behind its guess underlined twice.
function marks(text, quotes, main) {
  const on = new Uint8Array(text.length), put_ = (q, v) => { const i = q ? text.toLowerCase().indexOf(q.toLowerCase()) : -1; if (i >= 0) on.fill(v, i, i + q.length); };
  quotes.forEach(q => put_(q, 1)); put_(main, 2); const out = [];
  for (let i = 0; i < text.length;) { let j = i; while (j < text.length && on[j] === on[i]) j++; out.push(on[i] ? h(`mark${on[i] === 2 ? '.key' : ''}`, text.slice(i, j)) : text.slice(i, j)); i = j; }
  return out;
}
async function reread(claim) { const tr = h('p.trouble', { role: 'alert' }), b = h('button'); document.querySelector('.claims')?.append(tr); await read('own', { value: words.own, focus() {} }, tr, b, claim); }

// ---------- true stories ----------
const next = id => { if (st?.id === id && st.step === 'open') return; history.pushState(null, '', `#${id}`); show(id); };
const played = new Map();                                                      // counts already seen on this visit, for the little stands beside each story
function openStories() { fixtures($('stories'), { stories: stories.map(x => ({ id: x.id, tag: x.tag, title: x.title, told: COPY[x.id].retelling })), played, now: st?.own ? null : st?.id, pick: next }); }
function show(id) { const x = stories.find(s => s.id === id) ?? stories[0]; fromStory(x); go('open', {}, true); }
// Follows the address bar: #florida, #florida/change, #own, #own/draft, #paper, #paper/check
function route() {
  const [id, step = 'open'] = location.hash.slice(1).split('/'), later = ['run', 'result', 'toss', 'worlds', 'all', 'change', 'smallest'].includes(step);
  if (id === 'own' || id === 'paper') {
    if (later && st.id === id && st.rows) return go(step, {}, true);
    if (id === 'own') return go(step === 'form' ? 'ask' : step === 'check' && docs.tell ? 'heard' : 'tell', {}, true);
    if (step === 'check' && docs.paper) { reading = docs.paper; return go('check', {}, true); }
    return go('papers', {}, true);
  }
  if (st?.id !== id || !st.rows) show(id);
  if (st.id === id && (later || step === 'truth')) go(step, {}, true); else if (st.step !== 'open') go('open', {}, true);
}

// ---------- looking closer at one seat ----------
function look(p) {
  if (!p || !seats) { stadium.mark(null); $('seat').hidden = true; return; }
  stadium.mark(p); const r = seats[p.stand], sz = r.size[p.seat], yes = st.study.outcome === 'yes_no';
  const moved = yes ? `${Math.abs(sz * 100).toFixed(0)} more in 100 got the ${sz < 0 ? 'bad' : 'good'} result` : Math.abs(sz) < 0.02 ? 'no real change' : sz > 0 ? `a rise big enough to pass ${S.beats(sz)} in 100` : `a fall to below ${100 - S.beats(sz)} in 100`;
  $('seat').textContent = `Run ${p.seat + 1}, where it ${p.stand ? 'works' : 'does nothing'}: ${moved}. ${r.up[p.seat] ? 'Card up.' : 'Card down.'}`; $('seat').hidden = false; look.at = p;
}
const coinUp = () => ['run', 'result'].includes(st?.step) && Boolean(document.querySelector('.toss'));
const cv = $('stands'), at = e => { const b = cv.getBoundingClientRect(); return stadium.hit(e.clientX - b.left, e.clientY - b.top); };
let queued = false;
cv.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse' || queued) return; cv.style.cursor = coinUp() && stadium.coinHit(e.offsetX, e.offsetY) ? 'pointer' : ''; queued = true; requestAnimationFrame(() => { queued = false; look(at(e)); }); });
cv.addEventListener('pointerleave', () => { if (document.activeElement !== cv) look(null); });
cv.addEventListener('click', e => { const b = cv.getBoundingClientRect(); if (coinUp() && stadium.coinHit(e.clientX - b.left, e.clientY - b.top)) { go('toss', { change: { compare: 'random' } }); return; } stadium.skip(); look(at(e)); });
cv.addEventListener('blur', () => look(null));
const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
cv.addEventListener('keydown', e => {
  if (e.key === 'Escape') { look(null); return; }
  if (e.key === 'Enter' && seats) { look(look.at ?? { stand: 0, seat: st.you ?? 0 }); say($('seat').textContent); }
  if (STEP[e.key] && seats) { e.preventDefault(); look(stadium.move(look.at ?? { stand: 0, seat: st.you ?? 0 }, ...STEP[e.key])); say($('seat').textContent); }
});
addEventListener('keydown', e => { if (e.key !== 'Tab') stadium.skip(); });
new ResizeObserver(() => { stadium.resize(); placeCoin(); }).observe($('ground'));
addEventListener('hashchange', route);
$('nav-stories').onclick = openStories; $('nav-menu').onclick = () => $('menu').showModal();
$('menu').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b && e.target !== $('menu')) return; $('menu').close(); if (b?.dataset.go) $(b.dataset.go).click(); }); $('nav-own').onclick = () => go('tell'); $('nav-paper').onclick = () => go('papers');
document.querySelector('.name').addEventListener('click', e => { e.preventDefault(); next(stories[0].id); });

document.fonts?.ready.then(() => stadium.resize());
try {
  const all = await (await fetch('data/stories.json')).json();
  stories = Object.keys(COPY).map(id => all.find(x => x.id === id)).filter(Boolean);        // Florida opens
  document.querySelector('.name').href = `#${stories[0].id}`;
  show(location.hash.slice(1).split('/')[0]); if (/\/|^#(own|paper)$/.test(location.hash)) route();
} catch (e) { console.error(e); put('open', h('div.lead', h('h1', 'The page didn’t load fully.'), h('p.big', 'Please refresh to try again.'))); }
