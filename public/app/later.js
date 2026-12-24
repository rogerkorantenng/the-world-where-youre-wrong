// The stage for every screen after the coin: how bright the stadium is, the menu on a phone, and the board of true stories.
import { h } from './dom.js';
import { num } from './words.js';

const BOARD = ['truth', 'ask', 'cases'], onBoard = cls => BOARD.includes(cls.split(' ')[0]) || /\bhand\b/.test(cls);
let pitch = '';                                                                 // the last view of the stands, for the way back
export const leave = () => { location.hash = pitch || '#florida'; };
export function stage(cls, stadium) {
  const late = !/\bscene\b/.test(cls), board = late && onBoard(cls), w = document.getElementById('words'), b = document.body.classList;
  b.toggle('late', late); b.toggle('onscreen', board);
  if (board) w.prepend(h('button.leave', { type: 'button', onclick: leave }, 'Back to the stands')); else if (!/\b(busy|check)\b/.test(cls) && !/^#(own|paper|cases)$|\/(truth|draft|check)$|^#cases\//.test(location.hash)) pitch = location.hash || '#florida';
  stadium.dim(board ? .45 : 0); w.scrollTop = 0;
}
addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('onscreen') && !e.defaultPrevented && !document.querySelector('dialog[open]')) leave(); });

// Two little stands, lit up to the real count. Only for stories already seen, so the list never gives an ending away.
function mini(c) {
  return h('span.mini', { 'aria-hidden': 'true' }, [0, 1].map(i => h('span', h('i', { style: `width:${c[i] / 10}%` }), h('b', num(c[i])))));
}
export function fixtures(d, { stories, played, now, pick }) {
  const close = h('button.textlink', { type: 'button', onclick: () => d.close() }, 'Back to the stands');
  d.replaceChildren(h('div.bill', h('h2', { id: 'stories-h' }, 'True stories'), close), h('ul', stories.map(x => h('li',
    h(`button${x.id === now ? '.on' : ''}`, { type: 'button', 'aria-current': x.id === now ? 'true' : null, onclick: () => { d.close(); pick(x.id); } },
      h('span.tag', x.tag), h('span.told', x.told), played.has(x.id) ? mini(played.get(x.id)) : h('span.go', { 'aria-hidden': 'true' }), h('span.sr', played.has(x.id) ? ` Seen: ${played.get(x.id).map(num).join(' and ')} of 1,000.` : ''))))));
  d.onclick = e => { if (e.target === d) d.close(); };
  d.showModal();
}
