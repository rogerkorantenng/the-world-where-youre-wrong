// First results that later met a fair trial. Every case in data/cases.json is shown, in its own order, hits and misses drawn the same way.
import { h } from './dom.js';
import { num, RIVALS } from './words.js';
import { unpack } from './runs.js';

let data = null;
const shown = new Set();                                                        // cases whose fair trial has been opened on this visit
export function loadCases() {
  return data ??= fetch('data/cases.json').then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    for (const c of d.list) { c.runs = c.stands.up.map(p => unpack(p)); const i = c.runs[0].up.indexOf(1); c.you = i >= 0 ? i : Math.max(0, c.runs[1].up.indexOf(1)); }
    return d.list.length ? d : null;
  }).catch(() => (data = null));
}
const held = c => c.trial.result === 'held_up', told = c => c.said === 'could_tell';
const SAID = c => told(c) ? 'It could tell you' : 'It couldn’t tell you', FOUND = c => held(c) ? 'It held up' : 'It didn’t hold up', MATCH = c => c.matched ? 'Our answer matched' : 'Our answer didn’t match';
const card = up => h(`i.card${up ? '.up' : ''}`, { 'aria-hidden': 'true' });                  // the same yellow card: up when the fair trial saw the improvement too
const source = s => h('a', { href: s.url, target: '_blank', rel: 'noopener' }, s.cite);
const lower = t => /^([A-Z][a-z]|A )/.test(t) ? t[0].toLowerCase() + t.slice(1) : t;

export function casesBoard(d, open) {
  if (!d) return [h('div.lead', h('h1', 'The cases didn’t load.'), h('p.big', 'Please refresh to try again.'))];
  return [h('div.table',
    h('h1', `${num(d.held)} of ${num(d.list.length)} held up.`),
    h('p.big', 'Each of these looked like it worked. Later, a fair trial let chance decide who got it. Our stands only saw the first study.'),
    h('div.head', { 'aria-hidden': 'true' }, h('span', 'What they tried'), h('span', 'The first study'), h('span', 'The fair trial'), h('span', 'Our answer')),
    h('ol', d.list.map(c => h('li', h('button', { type: 'button', onclick: () => open(c.id) },
      h('b.what', c.title), h('span.said', SAID(c)), h('span.found', card(held(c)), FOUND(c)), h('span.match', c.matched ? 'Matched' : 'Didn’t match'))))),
    h('p.rule', h('b', `Our answer matched in ${num(d.matched)} of ${num(d.list.length)}.`), ' We match when our stands said the first study could tell you and the improvement held up, or said it couldn’t and it didn’t. “Couldn’t tell” doesn’t mean “doesn’t work”.'),
    d.out?.length ? h('p.rule', `We screened ${num(d.screened)} fair trials. `, h('a', { href: 'how.html' }, 'Why the others were left out')) : null)];
}

export function caseScreen(c, { at, of, next, all, say }) {
  const early = h('li.early', h('p.when', h('b', c.early.year), 'The first study'), h('p.big', c.early.found), h('p.who', `${num(c.early.n)} ${c.people}. `, source(c.early)));
  const line = h('ol.time', early), acts = h('div.acts');
  const wait = h('li.wait', h('p.when', h('b', c.trial.year), 'The fair trial'), h('p.result', '?'));
  const trial = quick => {
    shown.add(c.id);
    wait.remove(); line.append(h(`li.trial${quick ? '' : '.now'}`, h('p.when', h('b', c.trial.year), 'The fair trial'), h('p.result', { tabIndex: -1 }, card(held(c)), FOUND(c)), h('p.big', c.trial.found), h('p.who', `${num(c.trial.n)} ${c.trial.people ?? c.people}, against ${lower(c.trial.against)}. `, source(c.trial)), h('p.match', `${MATCH(c)}.`)));
    acts.replaceChildren(h('button', { type: 'button', onclick: next }, 'Next case'), h('button.quiet', { type: 'button', onclick: all }, `All ${num(of)} cases`));
    if (!quick) { const r = line.querySelector('.result'); r.focus({ preventScroll: true }); r.parentNode.scrollIntoView({ block: matchMedia('(max-width:900px),(max-aspect-ratio:1/1)').matches ? 'start' : 'nearest' }); say(`${FOUND(c)}. ${c.trial.found} ${MATCH(c)}.`); }
  };
  acts.append(h('button', { type: 'button', onclick: () => trial(false) }, 'Show the fair trial'), h('button.quiet', { type: 'button', onclick: all }, `All ${num(of)} cases`));
  line.append(wait); if (shown.has(c.id)) trial(true);
  return [
    h('div.lead', h('h1', told(c) ? 'This first study could tell you.' : 'This first study couldn’t tell you.'), h('p.notsay', told(c) ? 'The two stands look different enough.' : 'That doesn’t mean it doesn’t work.'), acts),
    h('div.side', h('p.step', h('b', at + 1), ` of ${of}`), h('h2', c.title), line, RIVALS[c.stands.rival] ? h('details', h('summary', 'What else could have done it?'), h('p', `In the left stand it does nothing, but ${RIVALS[c.stands.rival].name[0].toLowerCase()}${RIVALS[c.stands.rival].name.slice(1)}.`)) : null)];
}
