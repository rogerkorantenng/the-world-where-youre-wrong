// The quiet stadium behind the How it works page.
import { createStadium } from './arena.js';
import './later.js';
const s = createStadium(document.getElementById('stands'), { reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches });
s.one({}); s.dim(.72); new ResizeObserver(() => s.resize()).observe(document.getElementById('ground'));
