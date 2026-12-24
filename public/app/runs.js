// Remembers every run, so each is done once. The true stories arrive with their runs already done (see scripts/ready.js).
export const keyOf = (study, opt) => JSON.stringify([study, opt].map(o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== -Infinity).sort(([a], [b]) => a < b ? -1 : 1))));

const b64 = u8 => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s); };
const un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
export function pack({ noTest, count, up, size }) {
  const bits = new Uint8Array(Math.ceil(up.length / 8)), z = new Int16Array(size.length);
  up.forEach((v, i) => { if (v) bits[i >> 3] |= 1 << (i & 7); }); size.forEach((v, i) => { z[i] = Math.round(v * 1000); });
  return noTest ? { noTest } : { count, up: b64(bits), size: b64(new Uint8Array(z.buffer)) };
}
export function unpack(p, n = 1000) {
  if (p.noTest) return { noTest: true, count: 0, up: new Uint8Array(n), size: new Float32Array(n) };
  const bits = un64(p.up), z = new Int16Array(un64(p.size).buffer);
  return { noTest: false, count: p.count, up: Uint8Array.from({ length: n }, (_, i) => bits[i >> 3] >> (i & 7) & 1), size: Float32Array.from(z, v => v / 1000) };
}
