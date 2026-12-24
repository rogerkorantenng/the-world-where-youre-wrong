// Every case in data/trials.json, in the order the rule found them. Hits and misses are drawn the same way.
import { h } from './dom.js';
import { num } from './words.js';
const box = document.getElementById('trials'), a = x => h('a', { href: x.url, target: '_blank', rel: 'noopener' }, x.cite);
const lower = t => t[0].toLowerCase() + t.slice(1);
try {
  const d = await (await fetch('data/trials.json')).json(), told = d.list.filter(x => !x.tells), fell = told.filter(x => !x.held).length;
  box.append(
    h('p.big', `We took ${d.of} real studies that tried something on one group and saw an improvement. Each was later tested fairly, with chance deciding who got it. We ran the first study in our stands, then looked at what the fair test found.`),
    h('p.big', `The improvement held up in ${d.held} of ${d.of}. Our stands said the first study couldn’t tell in ${told.length}, and in ${fell} of those it didn’t hold up. Our answer matched the fair test in ${d.hits} of ${d.of}.`),
    h('p', 'A fixed search picked the studies and we wrote the rules down before running any of them. All of them are here.'),
    h('ol', d.list.map(x => h('li', { id: x.id },
      h('div', h('h2', x.say), h('p', `${num(x.n)} ${x.people}, measured before and after. `, a(x.first))),
      h('div', h('h3', x.tells ? 'Our stands: this could tell you' : 'Our stands: this couldn’t tell you'), h('p', h('b', num(x.nothing)), ' of 1,000 saw a change this big where it does nothing, and ', h('b', num(x.works)), ' where it works.')),
      h('div', h('h3', x.held ? 'The fair test: it held up' : 'The fair test: it didn’t hold up'), h('p', `${num(x.trial.n)} people, against ${lower(x.trial.control)}. ${x.trial.found} `, a(x.trial))),
      h('p.match', x.hit ? 'Our answer matched.' : 'Our answer didn’t match.')))));
} catch { box.append(h('p.big', 'The cases didn’t load. Please refresh to try again.')); }
