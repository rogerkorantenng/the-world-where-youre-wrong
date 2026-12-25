// The kind of headline the page would give a study, with no size said, at the settings it starts from.
import { stand } from '../../public/app/sim.js';
import { lineup, survives, seeing, verdict, jobsFor, alone } from '../../public/app/lineup.js';
export async function headlineOf(study, effect = 0.5) {
  const o = { effect }, L = await lineup(study, o), r = L.rows[0];
  if (L.together && L.together.status !== 'cannot' && alone(L.rows)) return 'together';
  if (survives(L) && !L.missing) L.works = await seeing(study, o);
  const j = jobsFor(study, L.first, o), luck = { ...study, rival: 'confounding' }, [n, w] = j ? [stand(j.study, j.mid), stand(j.study, j.works)] : [stand(luck, { seed: 1, strength: 0 }), stand(luck, { seed: 1, strength: 0, effect })];
  const kind = verdict(L, { n: n.count, w: w.count, lo: r.lo ?? n.count, hi: r.hi ?? n.count, noTest: n.noTest }, w.count);
  return kind === 'unfair' ? `unfair: ${L.missing}` : kind;
}
