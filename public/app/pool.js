import { parts, join } from './sim.js';
// A small pool of background workers, so the page never freezes while people run their studies.
export function createPool(size = Math.max(2, Math.min(12, (navigator.hardwareConcurrency || 4) - 1))) {
  const url = new URL('./worker.js', import.meta.url), idle = [], waiting = [], busy = new Map();
  let next = 1;
  const spawn = () => {
    const w = new Worker(url, { type: 'module' });
    w.onmessage = ({ data }) => { const job = busy.get(w); busy.delete(w); idle.push(w); pump(); if (job) data.error ? job.no(new Error(data.error)) : job.yes(data.r); };
    w.onerror = e => { const job = busy.get(w); busy.delete(w); w.terminate(); job?.no(new Error(e.message || 'worker failed')); idle.push(spawn()); pump(); };
    return w;
  };
  for (let i = 0; i < size; i++) idle.push(spawn());
  const pump = () => {
    while (idle.length && waiting.length) {
      waiting.sort((a, b) => a.rank - b.rank);
      const job = waiting.shift(); if (job.stale()) { job.no(new DOMException('stale', 'AbortError')); continue; }
      const w = idle.pop(); busy.set(w, job); w.postMessage({ id: next++, study: job.study, opt: job.opt });
    }
  };
  const one = (study, opt, { rank = 0, stale = () => false, done } = {}) => new Promise((yes, no) => { waiting.push({ study, opt, rank, stale, yes, no }); pump(); }).finally(done);
  // rank: lower runs first. stale(): return true if nobody wants the answer any more.
  // asked(n), done(): how many pieces of work were added and finished, for the progress line.
  return { run: (study, opt, how = {}) => { const p = parts(study, opt) ?? [opt]; how.asked?.(p.length); return Promise.all(p.map(o => one(study, o, how))).then(b => p.length > 1 ? join(b) : b[0]); } };
}
