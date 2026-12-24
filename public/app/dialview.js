// The slider for the assumption behind a rival, with the card counts drawn along its track.
import { h, svg } from './dom.js';
import { ticks } from './sim.js';
import { RIVALS, sourceOf, num } from './words.js';

// `count(d, world)` returns a promise of a card count. onmove(d) runs while dragging, onset(d) when released.
export function dialView({ study, dial, value, source, count, onmove, onset }) {
  const R = RIVALS[study.rival], W = 400, H = 84, x = d => (d - dial.min) / (dial.max - dial.min) * W, y = n => H - 4 - n / 1000 * (H - 10);
  const area = svg('path', { class: 'fooled' }), top = svg('path', { class: 'works' }), here = svg('line', { class: 'here', y1: 0, y2: H });
  const art = svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
    svg('rect', { class: 'band', x: x(dial.low), width: x(dial.high) - x(dial.low), y: 0, height: H }), area, top, here);
  const say = h('p.say', { id: 'dial-say' });
  const input = h('input', { type: 'range', id: 'dial', min: dial.min, max: dial.max, step: (dial.max - dial.min) / 200, value, 'aria-describedby': 'dial-say' });
  const show = d => { say.textContent = R.say(d) + (d < dial.low - 1e-6 || d > dial.high + 1e-6 ? ' That is outside the range we find believable.' : ''); input.setAttribute('aria-valuetext', R.say(d)); here.setAttribute('x1', x(d)); here.setAttribute('x2', x(d)); };
  input.addEventListener('input', () => { show(+input.value); onmove(+input.value); });
  input.addEventListener('change', () => onset(+input.value));
  show(value);
  const t = ticks(dial), pts = [[], []];
  const line = p => p.map(([a, b], i) => `${i ? 'L' : 'M'}${a.toFixed(1)} ${b.toFixed(1)}`).join('');
  Promise.all(t.map(async d => { const [n, w] = await Promise.all([count(d, 'nothing'), count(d, 'works')]); pts[0].push([x(d), y(n)]); pts[1].push([x(d), y(w)]); }))
    .then(() => { pts.forEach(p => p.sort((a, b) => a[0] - b[0])); area.setAttribute('d', line(pts[0]) + `L${W} ${H}L0 ${H}Z`); top.setAttribute('d', line(pts[1])); art.classList.add('ready'); }, () => {});
  return h('div.dial',
    h('label', { htmlFor: 'dial' }, R.ask), say,
    h('div.track', art, input), h('div.ends', h('span', R.ends[0]), h('span.mid', 'Shaded: what we find believable'), h('span', R.ends[1])),
    h('details.why', h('summary', 'Where this range comes from'), h('p', source ?? sourceOf(study)),
      h('p', 'The yellow shape is how many are fooled where it does nothing. The dark line is how many see it where it works.')));
}
export const range = r => r.lo === r.hi ? num(r.mid) : `${num(Math.min(r.lo, r.mid, r.hi))} to ${num(Math.max(r.lo, r.mid, r.hi))}`;
