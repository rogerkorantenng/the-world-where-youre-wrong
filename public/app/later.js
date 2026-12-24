// The stage for every screen after the coin: how bright the stadium is, the menu on a phone, and the board of true stories.
import { h } from './dom.js';
import { num } from './words.js';

const DIM = { truth: .72, ask: .72, all: 0, check: 0 };
export function stage(cls, stadium) {
  const step = cls.split(' ')[0], late = !/\bscene\b/.test(cls); document.body.classList.toggle('late', late);
  document.body.classList.remove('menu'); document.querySelector('.menu-btn')?.setAttribute('aria-expanded', 'false');
  stadium.dim(late ? /\bhand\b/.test(cls) ? .35 : DIM[step] ?? 0 : 0); document.getElementById('words').scrollTop = 0;
}

// On a narrow screen the four links sit behind one button.
const top = document.querySelector('.top'), nav = top?.querySelector('nav');
if (nav && !top.querySelector('.menu-btn')) {
  nav.id = 'nav'; const b = h('button.menu-btn', { type: 'button', 'aria-expanded': 'false', 'aria-controls': 'nav', onclick: () => b.setAttribute('aria-expanded', String(document.body.classList.toggle('menu'))) }, 'Menu');
  nav.before(b); nav.addEventListener('click', () => { document.body.classList.remove('menu'); b.setAttribute('aria-expanded', 'false'); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu')) { document.body.classList.remove('menu'); b.setAttribute('aria-expanded', 'false'); b.focus(); } });
}

// Two little stands: lit up to the real count once you have seen it, dark until then.
function mini(c) {
  return h('span.mini', { 'aria-hidden': 'true' }, [0, 1].map(i => h('span', h('i', c ? { style: `width:${c[i] / 10}%` } : {}), h('b', c ? num(c[i]) : ''))));
}
export function fixtures(d, { stories, played, now, pick }) {
  const close = h('button.shut', { type: 'button', onclick: () => d.close() }, 'Close');
  d.replaceChildren(h('div.bill', h('h2', { id: 'stories-h' }, 'True stories'), close), h('ul', stories.map(x => h('li',
    h(`button${x.id === now ? '.on' : ''}`, { type: 'button', 'aria-current': x.id === now ? 'true' : null, onclick: () => { d.close(); pick(x.id); } },
      h('span.tag', x.tag), h('span.told', x.told), mini(played.get(x.id)), h('span.sr', played.has(x.id) ? ` Seen: ${played.get(x.id).map(num).join(' and ')} of 1,000.` : ''))))));
  d.onclick = e => { if (e.target === d) d.close(); };
  d.showModal();
}
