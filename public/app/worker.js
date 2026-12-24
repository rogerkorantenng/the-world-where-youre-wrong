import { stand } from './sim.js';
onmessage = ({ data: { id, study, opt } }) => {
  try { const r = stand(study, opt); postMessage({ id, r }, [r.up.buffer, r.size.buffer]); }
  catch (e) { postMessage({ id, error: String(e && e.message || e) }); }
};
