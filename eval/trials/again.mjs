// node eval/trials/again.mjs     The same 23 cases with the headline rule the page uses now. They had been seen before, so this isn't a fresh test.
import { readFileSync } from 'node:fs';

const {stand,seenSize,dial}=await import('../../public/app/sim.js'),L=await import('../../public/app/lineup.js');const old=JSON.parse(readFileSync(new URL('out.json', import.meta.url))).cases;let hits=0;
for(const c of JSON.parse(readFileSync(new URL('cases.json', import.meta.url)))){const s={groups:'one',assignment:'none',baseline:true,looks:1,classes_per_group:0,...c.settings},z=seenSize(s,c.seen),l=await L.lineup(s,{min:z.min,effect:z.sd}),r=l.rows[0],b=r.status==='blocked',q=old.find(x=>x.id===c.id);
const j=b?{study:{...s,rival:'confounding'},works:{strength:0,seed:1,effect:z.sd}}:L.jobsFor(s,r.rival,{effect:z.sd});const sees=stand(j.study,j.works).count;if(L.survives(l)&&!l.missing)l.works=await L.seeing(s,{effect:z.sd});const k=L.verdict(l,{n:q.nothing,w:q.works,lo:q.lo,hi:q.hi,noTest:r.noTest},sees),tells=['survives','leans'].includes(k);if(tells===c.trial_result.held_up)hits++;if(k!==q.kind)console.log('CHANGED',c.id,q.kind,'->',k,q.nothing+' v '+q.works,'together',l.together&&[l.together.lo,l.together.mid,l.together.hi].join('/'),'held up',c.trial_result.held_up)}
console.log('hits',hits,'of',old.length,'old',old.filter(x=>x.hit).length)
