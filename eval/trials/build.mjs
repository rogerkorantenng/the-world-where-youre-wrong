// node eval/trials/build.mjs     Copies every case in out.json, hits and misses alike, to public/data/trials.json for the page.
import { readFileSync, writeFileSync } from 'node:fs';
const load = f => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')), cases = new Map(load('cases.json').map(c => [c.id, c])), out = load('out.json');
const link = x => x.pmcid ? `https://pmc.ncbi.nlm.nih.gov/articles/${x.pmcid}/` : x.doi ? `https://doi.org/${x.doi}` : `https://pubmed.ncbi.nlm.nih.gov/${x.pmid}/`;
const list = out.cases.map(o => { const c = cases.get(o.id); return { id: o.id, say: c.say, people: c.people, n: c.settings.n_per_group, tells: o.tells, held: o.held_up, hit: o.hit, nothing: o.nothing, works: o.works, lo: o.lo, hi: o.hi, rival: o.rival, blocked: o.blocked,
  first: { cite: c.first.cite, url: link(c.first) }, trial: { cite: c.trial.cite, url: link(c.trial), n: c.trial_result.n_total, control: c.trial_result.control, found: c.trial_result.found } }; });
writeFileSync(new URL('../../public/data/trials.json', import.meta.url), JSON.stringify({ hits: out.hits, of: out.of, held: list.filter(x => x.held).length, tells: list.filter(x => x.tells).length, list }));
console.log(list.length, 'cases written');
