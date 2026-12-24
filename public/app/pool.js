// A small pool of background workers, so the page never freezes while people run their studies.
export function createPool(size = Math.max(2, Math.min(8, (navigator.hardwareConcurrency || 4) - 1))) {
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
  // rank: lower runs first. stale(): return true if nobody wants the answer any more.
  return { run: (study, opt, { rank = 0, stale = () => false } = {}) => new Promise((yes, no) => { waiting.push({ study, opt, rank, stale, yes, no }); pump(); }) };
}
