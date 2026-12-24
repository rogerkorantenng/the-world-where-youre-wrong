// Light limits on model calls. One pure rule, used by the in-memory store here and the Durable Object in worker.js.
export const LIMITS = { address10min: 10, addressDay: 40, siteDay: 1000 };
const TEN = 600_000, DAY = 86_400_000;

// a, s: the stored counts for this address and the whole site (or undefined). Returns the verdict and the new counts.
export function step(a, s, now, max = LIMITS) {
  const ten = Math.floor(now / TEN), day = Math.floor(now / DAY);
  const A = { ten, day, inTen: a?.ten === ten ? a.inTen : 0, inDay: a?.day === day ? a.inDay : 0 };
  const S = { day, inDay: s?.day === day ? s.inDay : 0 };
  if (S.inDay >= max.siteDay) return { code: 'site_limit', retry: Math.ceil(((day + 1) * DAY - now) / 1000) };
  if (A.inDay >= max.addressDay) return { code: 'slow_down', retry: Math.ceil(((day + 1) * DAY - now) / 1000) };
  if (A.inTen >= max.address10min) return { code: 'slow_down', retry: Math.ceil(((ten + 1) * TEN - now) / 1000) };
  A.inTen++; A.inDay++; S.inDay++;
  return { code: null, a: A, s: S };
}

export function memoryLimiter({ max = LIMITS, now = Date.now } = {}) {
  const seen = new Map(); let site;
  return {
    async take(address) {
      const t = now(), r = step(seen.get(address), site, t, max);
      if (r.code) return r;
      if (seen.size > 5000) for (const [k, v] of seen) if (v.day !== r.a.day) seen.delete(k);
      seen.set(address, r.a); site = r.s; return r;
    },
  };
}
