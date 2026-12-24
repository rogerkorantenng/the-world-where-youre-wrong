// The quiet stadium behind the How it works page.
import { createStadium } from './arena.js';
import './later.js';
import { h } from './dom.js';
const s = createStadium(document.getElementById('stands'), { reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches });
s.one({}); s.dim(.45); new ResizeObserver(() => s.resize()).observe(document.getElementById('ground'));

// One section at a time, with the list of them down the left.
const how = document.querySelector('.how'), parts = [...how.querySelectorAll('.part')];
if (parts.length) {
parts.forEach(p => { p.name = 'how'; });
const tabs = parts.map(p => h('button', { type: 'button', onclick: () => { p.open = true; mark(); p.scrollTop = 0; } }, p.querySelector('h2').textContent));
const mark = () => tabs.forEach((b, i) => b.setAttribute('aria-current', String(parts[i].open)));
parts[0].before(h('nav.toc', { 'aria-label': 'Sections' }, tabs)); how.classList.add('tabs'); mark();
parts.forEach(p => p.addEventListener('toggle', mark));
}
