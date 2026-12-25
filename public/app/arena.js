// The stadium at night. Two stands of 1,000 people, one person per run. Seat N in both stands is run N.
// Same contract as the first stadium: one, crowd, skip, hit, mark, move, resize, seek, destroy.
// crowd(data, how): 'fill' (lights on, cards up), 'wave' (cards change), 'toss' (the coin, then the wave), 'none'.
// Yellow means one thing only: this run said it worked. The coin is silver for that reason.
import { MESH, CROWD, GLOW, PIC, COIN, SKY, program } from './arena-shaders.js';
import { peopleAtlas, boardPainter, tagPicture, coinPicture } from './arena-paint.js';

const N = 1000, TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function random(seed) {
  return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 2 ** 32; };
}
const PEOPLE = (() => { const r = random(7); return Array.from({ length: N }, () => [r(), r(), r(), r(), r(), r()]); })();

// Timing, in milliseconds
const LIGHTS = 1100, FILL_AT = 900, FILL = 1700, RISE = 420;
const WAVE = 1100, FALL = 950;
const UP_AT = 60, LAND = 1450, SETTLE = 1950, TOSS_WAVE = 1450, TOSS_SPREAD = 1300;

export function createStadium(canvas, { reducedMotion = false } = {}) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' });
  if (!gl) return plain(canvas);
  let W = 0, H = 0, dpr = 1, quality = 1, L = null, scene = null, marked = null, raf = 0, dead = false, settle = null;
  let startedAt = 0, lit = reducedMotion ? 1 : 0, slow = 0, last = 0, look = 0, lookTo = 0, lost = false, coinIn = 0, shade = 0, shadeTo = 0, beat = 0, hover = 0, hoverTo = 0, lean = false, after = 0, born = 0, still = 0;
  const shown = [new Float32Array(N), new Float32Array(N)];
  let P, T, coinMesh, boards, tagTex, tagText = null;

  function setup() {
    P = { mesh: program(gl, ...MESH), crowd: program(gl, ...CROWD), glow: program(gl, ...GLOW), pic: program(gl, ...PIC), coin: program(gl, ...COIN), sky: program(gl, ...SKY) };
    T = { people: texture(peopleAtlas(), true), coin: texture(coinPicture(), true), quad: vao([[new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), [2]]]) };
    boards = null; tagText = null; coinMesh = disc();
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.clearColor(.012, .03, .05, 1);
  }
  function texture(pic, mip, old) {
    const t = old ?? gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip) gl.generateMipmap(gl.TEXTURE_2D);
    return t;
  }
  // lists: [data, sizes, divisor]; attributes are numbered in order
  function vao(lists) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v); let at = 0; const bufs = [];
    for (const [data, sizes, div = 0] of lists) {
      const b = gl.createBuffer(); bufs.push(b); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
      const stride = sizes.reduce((a, c) => a + c) * 4; let off = 0;
      for (const s of sizes) { gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, s, gl.FLOAT, false, stride, off); gl.vertexAttribDivisor(at, div); off += s * 4; at++; }
    }
    gl.bindVertexArray(null); return { v, bufs };
  }
  function drop(o) { if (!o) return; o.bufs.forEach(b => gl.deleteBuffer(b)); gl.deleteVertexArray(o.v); }

  function disc() {                                        // position, normal, face uv; face 0 = heads, 1 = tails, 2 = edge
    const d = [], S = 72, th = .075, rim = .95, p = (r, a, y, n, f) => d.push(r * Math.cos(a), y, r * Math.sin(a), ...n, .5 + .5 * r * Math.cos(a), .5 + .5 * r * Math.sin(a) * (f ? 1 : -1), f);
    for (let i = 0; i < S; i++) {
      const a = i / S * TAU, b = (i + 1) / S * TAU, na = [Math.cos(a), 0, Math.sin(a)], nb = [Math.cos(b), 0, Math.sin(b)];
      for (const f of [0, 1]) {
        const y = f ? -th : th, n = [0, f ? -1 : 1, 0], t = (q, w) => [q[0] * w, (f ? -1 : 1) * (1 - w * .4), q[2] * w], o = f ? [a, b, na, nb] : [b, a, nb, na];
        p(0, 0, y, n, f); p(rim, o[0], y, n, f); p(rim, o[1], y, n, f);
        const y2 = y * .7; const A = o[0], B = o[1], nA = t(o[2], .8), nB = t(o[3], .8);
        p(rim, A, y, nA, f); p(1, A, y2, nA, f); p(1, B, y2, nB, f); p(rim, A, y, nA, f); p(1, B, y2, nB, f); p(rim, B, y, nB, f);
      }
      const e = th * .7; p(1, b, e, nb, 2); p(1, b, -e, nb, 2); p(1, a, -e, na, 2); p(1, b, e, nb, 2); p(1, a, -e, na, 2); p(1, a, e, na, 2);
    }
    return { ...vao([[new Float32Array(d), [3, 3, 3]]]), n: d.length / 9 };
  }

  /* ---------- layout: a real bowl, fitted to the window ---------- */
  // A little larger than the window, for clean edges. A slow machine gets fewer pixels, never fewer people.
  function sharpen() { const d = devicePixelRatio || 1; dpr = Math.max(1, Math.min(2, d) * .8, clamp(d, 1.25, W > 1500 ? 1.6 : 2) * quality); canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
  function layout() {
    W = canvas.clientWidth; H = canvas.clientHeight; if (W < 80 || H < 140) { L = null; return; }
    sharpen();
    const tall = W / H < .85, zc = 8, R0 = 44, deg = Math.PI / 180;
    const wide = tall ? 25 * deg : clamp(26 * W / H, 30, 44) * deg, gap = tall ? 0 : 3.1 * deg;
    const f = (W / 2 - (tall ? 5 : 10)) / (R0 * Math.sin(wide) / (R0 * Math.cos(wide) - zc));
    const hor = H * (tall ? .56 : .585), top = tall ? 54 : 66;
    const wall = tall ? H * .698 : H * .748, hc = (wall - hor) * (R0 - .6 - zc) / f;
    const spots = tall ? [{ a: -wide, b: wide, R: R0 + 13, front: .362, back: .172, rows: 22, dR: .42 }, { a: -wide, b: wide, R: R0, front: .672, back: .468, rows: 22, dR: .5 }]
      : [{ a: -wide, b: -gap, R: R0, front: .718, back: .372, rows: 23, dR: .82 }, { a: gap, b: wide, R: R0, front: .718, back: .372, rows: 23, dR: .82 }];
    const yAt = (px, depth) => hc + (hor - px) * depth / f, r = random(3);
    const stands = spots.map((q, si) => {
      const mid = (q.a + q.b) / 2, dep = R => R * Math.cos(tall ? 0 : mid) - zc, Rb = q.R + (q.rows - 1) * q.dR;
      const yF = yAt(q.front * H, dep(q.R)), yB = yAt(q.back * H, dep(Rb)), rise = (yB - yF) / (q.rows - 1);
      const aisles = tall ? [.27, .73] : [.31, .69], span = q.b - q.a, aw = tall ? 1.15 : 1.1;
      const lens = Array.from({ length: q.rows }, (_, i) => span * (q.R + i * q.dR) - aw * aisles.length), sum = lens.reduce((a, b) => a + b);
      const ALL = N + 56, want = lens.map(l => l / sum * ALL), cnt = want.map(Math.floor); let left = ALL - cnt.reduce((a, b) => a + b);
      want.map((w, i) => [w - cnt[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach(([, i]) => cnt[i]++);
      const seats = [];
      for (let row = 0; row < q.rows; row++) for (let i = 0; i < cnt[row]; i++) {
        const R = q.R + row * q.dR, s = (i + .5) / cnt[row], over = aisles.filter(a => s > a).length, th = q.a + (s * lens[row] + over * aw) / R;
        seats.push({ row, i, th, R, x: R * Math.sin(th), y: yF + row * rise, z: zc - R * Math.cos(th), u: s, v: row / (q.rows - 1) });
      }
      const S = rise * .92 + .1, cw = sum / ALL, empty = [];
      while (empty.length < ALL - N) empty.push(...seats.splice(r() ** .7 * seats.length | 0, 1));   // 56 empty places a stand; the 1,000 people are the 1,000 runs
      const px = p => { const d = -p.z; return [W / 2 + f * p.x / d, hor - f * (p.y - hc) / d]; };
      seats.forEach(p => { [p.px, p.py] = px(p); p.k = f / -p.z; });
      const cx = seats.reduce((a, p) => a + p.px, 0) / N, cy = seats.reduce((a, p) => a + p.py, 0) / N;
      const order = [...seats].sort((a, b) => ((a.px - cx) ** 2 + ((a.py - cy) * 1.5) ** 2) - ((b.px - cx) ** 2 + ((b.py - cy) * 1.5) ** 2)); order.forEach((p, n) => { p.seat = n; });
      return { ...q, seats, order, empty, yF, yB, rise, S, cw, Rb, mid, cx, si, aisles, aw, lens };
    });
    // How brightly the floodlights fall on a point of a stand: pools of light, with darker corners between them.
    const light = (st, u, v) => { let l = .62; for (const [a, b, g] of [[.2, .45, .5], [.52, .7, .62], [.82, .35, .5], [.55, .1, .4]]) l += g * Math.exp(-(((u - a) / .24) ** 2 + ((v - b) / .42) ** 2)); return l * lerp(1, .8, v) * (1 - .22 * smooth(.8, 1, Math.abs(u - .5) * 2)); };
    if (L) { drop(L.crowd); drop(L.mesh); }
    L = { tall, f, hor, hc, zc, stands, light, top };
    build(yAt); crowdBuffer(); if (boards) boards.key = '';
  }

  function build(yAt) {                                     // concrete, roof, wall, pitch: position, uv, kind, light
    const d = [], { stands, zc, hc, f, hor, tall, light } = L, lamps = [], beams = [];
    const quad = (a, b, c, e, uv, kind, l) => { const v = [[a, uv[0], l[0]], [b, uv[1], l[1]], [c, uv[2], l[2]], [e, uv[3], l[3]]]; for (const i of [0, 1, 2, 2, 1, 3]) d.push(...v[i][0], ...v[i][1], kind, v[i][2]); };
    const at = (th, R, y) => [R * Math.sin(th), y, zc - R * Math.cos(th)];
    const strip = (st, R1, y1, R2, y2, kind, l1, l2, from = st.a, to = st.b, v1 = 0, v2 = 1) => { const S = 36; for (let i = 0; i < S; i++) { const a = lerp(from, to, i / S), b = lerp(from, to, (i + 1) / S), ua = i / S, ub = (i + 1) / S; quad(at(a, R1, y1), at(b, R1, y1), at(a, R2, y2), at(b, R2, y2), [[ua, v1], [ub, v1], [ua, v2], [ub, v2]], kind, [l1(ua), l1(ub), l2(ua), l2(ub)]); } };
    // pitch
    quad([-90, 0, -100], [90, 0, -100], [-90, 0, -4], [90, 0, -4], [[-90, -100], [90, -100], [-90, -4], [90, -4]], 0, [1, 1, 1, 1]);
    if (!tall) { const z = -96, y = p => yAt(p * H, 96); quad([-.35, 0, z], [.35, 0, z], [-.25, y(.31), z], [.25, y(.31), z], [[0, 0], [1, 0], [0, 1], [1, 1]], 4, [1, 1, 1, 1]); lamps.push([0, y(.3), z, 2.1, 2]); }
    for (const st of stands) {
      const out = tall ? .16 : .3, A = tall ? st.a - out : st.si ? st.a : st.a - out, B = tall ? st.b + out : st.si ? st.b + out : st.b, D = st.Rb + st.dR;
      const u = (k, v) => x => { const th = lerp(A, B, x), q = (th - st.a) / (st.b - st.a); return light(st, clamp(q, -.4, 1.4), v) * k; };
      // roof: underside with ribs, then its lit front edge
      const mid = tall ? 0 : st.mid, dep = R => R * Math.cos(mid) - zc, upper = !tall || st.si === 0;
      const yTop = st.yB + st.rise * (tall ? 2.2 : 2.4), Rr = tall ? st.Rb - 5 : st.R + 5, yr = yAt(tall ? L.top + 2 : L.top + 34, dep(Rr));
      if (upper) {
        strip(st, D, st.yB + st.rise * .2, D + .3, yTop, 2, u(.28, 1), u(.1, 1), A, B);
        strip(st, D + .3, yTop, Rr, yr, 3, () => .35, () => 1, A, B);
        strip(st, Rr, yr, Rr - .1, yr + (tall ? .55 : .62), 4, () => 1, () => 1, A, B);
        const n = 4;
        for (let i = 0; i < n; i++) { if (tall && (!i || i === 3)) continue; const th = lerp(st.a, st.b, tall ? (i + .5) / n : st.si ? .06 + i * .17 : .94 - i * .17), p = at(th, Rr - .2, yr + (tall ? .2 : .1)); lamps.push([...p, tall ? 1.05 : 1.15, st.si]); beams.push([p, st, tall ? (i + .5) / n : st.si ? .06 + i * .17 : .94 - i * .17]); }
      } else strip(st, D, st.yB, D + .2, st.yB + st.rise * 5, 2, u(.22, 1), u(.05, 1), A, B);
      for (let row = st.rows - 1; row >= 0; row--) {        // terrace steps, back to front
        const R = st.R + row * st.dR, y = st.yF + row * st.rise, v = row / (st.rows - 1);
        strip(st, R - st.dR * .5, y - st.rise, R - st.dR * .5, y, 1, u(.5, v), u(.62, v), A, B, row, row + .82);
        strip(st, R - st.dR * .5, y, R + st.dR * .5, y, 1, u(1.05, v), u(.7, v), A, B, row + .86, row + .98);
      }
      if (!tall) {                                          // stairs, a stepped wall and a rail where the stand ends
        const g = st.si ? 1 : -1, e0 = (st.si ? st.a : -st.b), e1 = .0305, e2 = .0225, span = (a, b) => g > 0 ? [a, b] : [-b, -a];
        for (let row = st.rows - 1; row >= 0; row--) {
          const R = st.R + row * st.dR, y = st.yF + row * st.rise, v = row / (st.rows - 1), k = lerp(1.05, .6, v), [a, b] = span(e2, e1), [c, f1] = span(e1, e0);
          for (const h of [0, .5]) quad(at(c, R, y + (h - 1) * st.rise), at(f1, R, y + (h - 1) * st.rise), at(c, R, y + (h - .5) * st.rise), at(f1, R, y + (h - .5) * st.rise), [[0, 0], [1, 0], [0, .99], [1, .99]], 1, [k * .8, k * .8, k, k]);
          quad(at(a, R - .1, y - st.rise * 1.2), at(b, R - .1, y - st.rise * 1.2), at(a, R - .1, y + st.rise * .95), at(b, R - .1, y + st.rise * .95), [[0, 0], [1, 0], [0, 1], [1, 1]], 7, [k * .55, k * .55, k, k]);
          const R2 = R + st.dR, y2 = y + st.rise, t = (g > 0 ? 1 : -1) * (e1 + .0015), w = (g > 0 ? 1 : -1) * .0016;
          if (row < st.rows - 1) quad(at(t, R, y + st.rise * 1.45), at(t + w, R, y + st.rise * 1.45), at(t, R2, y2 + st.rise * 1.45), at(t + w, R2, y2 + st.rise * 1.45), [[0, 0], [1, 0], [0, 1], [1, 1]], 6, [1, 1, 1, 1]);
          if (row % 3 === 0) quad(at(t, R, y), at(t + w * .7, R, y), at(t, R, y + st.rise * 1.45), at(t + w * .7, R, y + st.rise * 1.45), [[0, 0], [1, 0], [0, 1], [1, 1]], 6, [1, 1, 1, 1]);
        }
        if (st.si) { const z = zc - st.R + .4, x = .0232 * st.R, top = st.yF + st.rise * 2.6; quad([-x, 0, z], [x, 0, z], [-x, top, z], [x, top, z], [[-1, 0], [1, 0], [-1, 1], [1, 1]], 8, [1, 1, 1, 1]); }
      }
      const base = tall && !st.si ? st.yF - st.rise * 4.4 : 0, Rw = st.R - st.dR * .9; // the wall in front of the first row
      strip(st, Rw, base, Rw, st.yF + st.rise * .28, 5, u(.5, 0), u(.9, 0), A, B);
      strip(st, Rw - .02, st.yF + st.rise * .28, Rw - .02, st.yF + st.rise * .42, 6, () => 1, () => 1, A, B);
    }
    L.mesh = { ...vao([[new Float32Array(d), [3, 2, 1, 1]]]), n: d.length / 7 }; L.lamps = lamps; L.beams = beams;
    // scoreboards, given in pixels at the depth where they hang
    const box = tall ? [[8, L.top + 4, W - 16, H * .06], [8, H * .378, W - 16, H * .06]] : stands.map(st => { const w = clamp(W * .305, 300, 590), h = w * .315; return [st.cx - w / 2, L.top + H * .085, w, h]; });
    L.boards = box.map(([x, y, w, h], i) => { const z = tall ? (i ? 44 : 38) : 38, k = z / f; return { x, y, w, h, z, p: [(x - W / 2) * k, hc + (hor - y - h) * k, -z], s: [w * k, h * k] }; });
    // the coin's spot on the grass
    const spot = tall ? [.84, .775] : [.5, .865], cz = hc * f / (spot[1] * H - hor); L.coin = { x: (spot[0] - .5) * W * cz / f, z: cz, r: (tall ? 38 : clamp(W * .05, 50, 92)) * cz / f };
  }

  /* ---------- the crowd ---------- */
  const F = 18;                                             // floats per person or card
  function crowdBuffer() {
    const list = []; let n = 0;
    for (const st of L.stands) for (let row = st.rows - 1; row >= 0; row--) for (const kind of [0, 1]) for (const p of st.seats) if (p.row === row) list.push([st, p, kind]);
    for (const st of L.stands) for (const p of st.empty) list.push([st, p, 2]);
    const rank = ([st, p, kind]) => (st.si * 100 + st.rows - p.row) * 10 + (kind === 2 ? -1 : kind); list.sort((a, b) => rank(a) - rank(b));
    const d = new Float32Array(list.length * F), where = [new Int32Array(N * 2), new Int32Array(N * 2)];
    for (const [st, p, kind] of list) {
      const q = PEOPLE[p.seat ?? p.i], o = n * F, jx = kind === 2 ? 0 : (q[0] - .5) * st.cw * .2, big = kind === 2 ? 1 : lerp(.86, 1.12, q[1]);
      d.set([p.x + jx * Math.cos(p.th), p.y - st.rise * .04, p.z + (q[2] - .5) * .1, st.S * big, kind === 1 ? st.cw * (Math.cos(p.th) + p.x * Math.sin(p.th) / -p.z) : st.cw, kind, q[0], q[3], q[4], q[5], L.light(st, p.u, p.v), p.v, 0, 0, 0, 0, st.si, p.seat ?? -1], o);
      if (kind < 2) where[st.si][p.seat * 2 + kind] = n; n++;
    }
    L.data = d; L.where = where; L.count = n;
    L.crowd = vao([[new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), [2]], [d, [3, 3, 4, 2, 4, 2], 1]]);
    if (scene) states();
  }
  function states() {                                       // from, to, when and whether it is the marked person, for every seat
    for (const i of [0, 1]) for (let s = 0; s < N; s++) for (const kind of [0, 1]) {
      const o = L.where[i][s * 2 + kind] * F + 12, a = scene.kind === 'crowd', solo = !a && i === 0 && s === scene.you;
      L.data[o] = a ? scene.from[i][s] : +solo; L.data[o + 1] = a ? +!!scene.data.stands[i].up[s] : +solo; L.data[o + 2] = a ? delay(i, s) : 0; L.data[o + 3] = solo || (a && s === scene.data.you) ? 1 : 0;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, L.crowd.bufs[1]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, L.data);
  }
  function delay(i, s) {
    const p = L.stands[i].order[s], q = PEOPLE[s][2];
    if (scene.how === 'fill') return FILL_AT + FILL * (.12 * q + .88 * (L.tall ? Math.abs(p.u - .5) * 1.2 + p.v * .4 : i ? p.u * .8 + p.v * .2 : (1 - p.u) * .8 + p.v * .2));
    // out from where the coin landed
    const w = L.tall ? clamp(Math.hypot(p.u - .8, (1 - p.v) * .2 + (p.v) * .8) / 1.15, 0, 1) : (i ? p.u : 1 - p.u) * .85 + p.v * .15;
    return scene.how === 'toss' ? TOSS_WAVE + TOSS_SPREAD * (.94 * w + .06 * q) : WAVE * (.9 * w + .1 * q);
  }
  const dur = (a, b) => b > a ? RISE : FALL;
  const cardAt = (i, s, t) => { const a = scene.from[i][s], b = +!!scene.data.stands[i].up[s]; return a === b ? b : lerp(a, b, clamp((t - delay(i, s)) / dur(a, b), 0, 1)); };
  const length = () => scene.how === 'fill' ? FILL_AT + FILL + RISE + 80 : scene.how === 'toss' ? TOSS_WAVE + TOSS_SPREAD + FALL + 80 : WAVE + FALL + 80;
  function tally(i) {                                       // the scoreboard counts the cards that are up right now
    if (scene?.kind !== 'crowd') return null; let c = 0;
    for (let s = 0; s < N; s++) { const a = scene.from[i][s], b = scene.data.stands[i].up[s] ? 1 : 0; c += a === b ? b : scene.at >= delay(i, s) + (b ? RISE * .6 : 140) ? b : a; }
    return c;
  }

  /* ---------- the coin ---------- */
  function coinState(t) {                                   // where it is, how it is turned
    const c = L.coin, rest = { x: c.x, y: c.r * .06, z: c.z, a: .5 + (reducedMotion ? 0 : .07 * Math.sin(performance.now() / 760)), tilt: 0, lift: hover * .05 }; rest.y += hover * c.r * .22; rest.y += Math.sin(.5) * c.r * .92;
    if (scene?.how !== 'toss' || !scene.moving || t < UP_AT) return rest;
    const topY = L.hc + (L.hor - H * (L.tall ? .5 : .3)) * (c.z * .66) / L.f;
    if (t < LAND) { const k = (t - UP_AT) / (LAND - UP_AT), h = 4 * k * (1 - k), slow = k + .055 * Math.sin(TAU * k); return { x: lerp(c.x, c.x * .3, h), y: rest.y + topY * h, z: c.z * (1 - .34 * h), a: .5 + slow * TAU * 6, tilt: .22 * h, lift: h }; }
    const k = clamp((t - LAND) / (SETTLE - LAND), 0, 1), b = Math.abs(Math.sin(k * Math.PI * 2)) * (1 - k) ** 1.6;
    return { ...rest, y: rest.y + b * c.r * 1.1, a: .5 + Math.sin(k * 26) * .22 * (1 - k) ** 2, lift: b * .06 };
  }

  /* ---------- one frame ---------- */
  const use = (p, cam) => { gl.useProgram(p.id); gl.uniform4f(p.u.uView, 2 * L.f * cam.zoom / W, 2 * L.f * cam.zoom / H, 1 - 2 * L.hor / H, cam.zoom); gl.uniform4f(p.u.uCam, cam.x, L.hc + cam.y, 0, cam.cy); gl.uniform2f(p.u.uRes, W, H); };
  const over = () => gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA), add = () => gl.blendFunc(gl.ONE, gl.ONE);

  function frame(now) {
    if (!L || lost) return; const t = scene?.at ?? 0, toss = scene?.kind === 'crowd' && scene.how === 'toss' && scene.moving, time = reducedMotion ? 3 : now / 1000;
    const k = toss ? smooth(UP_AT - 200, UP_AT + 500, t) * (1 - smooth(LAND - 100, LAND + 500, t)) : 0, dim = (1 - .32 * k) * (1 - .72 * shade);
    const push = toss ? smooth(0, 1100, t) * (1 - smooth(LAND + 700, length(), t)) : 0;
    const hit2 = toss ? t - LAND : -1, dust = hit2 > 0 && hit2 < 420 ? hit2 / 420 : 0; after = scene?.how === 'toss' ? (scene.moving ? smooth(TOSS_WAVE + 500, length(), t) : 1) : 0;
    const cam = { x: look * .8, y: hit2 > 0 && hit2 < 160 ? -.09 * Math.sin(hit2 / 160 * Math.PI) : 0, zoom: 1 + .035 * push, cy: -.1 }, coin = coinState(t);
    const dark = scene?.kind !== 'crowd', on = i => { if (dark) return .5; const a = lit * LIGHTS * 1.25 - i * 150; return a < 0 ? 0 : a < 70 ? .8 : a < 130 ? .25 : smooth(130, 330, a) * .8 + .2; };
    const power = dark ? .8 : lerp(.2, 1, [0, 1, 2, 3].reduce((s, i) => s + on(i), 0) / 4) * dim;
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);

    use(P.sky, cam); gl.uniform2f(P.sky.u.uSky, power, time); gl.bindVertexArray(T.quad.v); over(); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    use(P.mesh, cam); gl.uniform4f(P.mesh.u.uLight, power, time, coin.lift, k); gl.uniform4f(P.mesh.u.uCoin, coin.x, coin.y, -coin.z, L.coin.r); gl.uniform1f(P.mesh.u.uIn, coinIn); gl.uniform2f(P.mesh.u.uDust, L.coin.r * (1.05 + dust * 1.5), dust ? (1 - dust) ** 1.5 : 0); gl.uniform1f(P.mesh.u.uTall, L.tall ? 1 : 0);
    gl.bindVertexArray(L.mesh.v); gl.drawArrays(gl.TRIANGLES, 0, L.mesh.n);

    // people and cards, back row first; then the falling cards over everyone
    const p = P.crowd; use(p, cam); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.people);
    gl.uniform4f(p.u.uTime, t, time, power, scene?.moving ? 1 : 0); gl.uniform2f(p.u.uDur, RISE, FALL); gl.uniform1f(p.u.uAfter, after); const star = scene?.kind === 'one' && scene.you >= 0 ? { stand: 0, seat: scene.you } : marked; gl.uniform3f(p.u.uMark, star?.stand ?? -1, star?.seat ?? -1, star === marked ? (L.tall ? 2.3 : 1.9) : L.tall ? 2.7 : 2.3);
    gl.bindVertexArray(L.crowd.v); gl.uniform1i(p.u.uPass, 0); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.count);
    if (scene?.moving && scene.how !== 'fill') { gl.uniform1i(p.u.uPass, 1); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.count); }

    drawBeams(cam, on, dim, time); drawBoards(cam, power); drawGlow(cam, power, on, dim, time, dark);
    if (star) { gl.useProgram(p.id); over(); gl.bindTexture(gl.TEXTURE_2D, T.people); gl.bindVertexArray(L.crowd.v); gl.uniform1i(p.u.uPass, 2); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, L.count); }
    if (coinIn > 0) drawCoin(cam, coin, power); drawTags(cam, t);
  }

  function drawBoards(cam, power) {
    beat++;                                                 // while counting, the boards are repainted in turn
    const names = scene?.kind === 'crowd' ? scene.data.stands.map(s => s.label) : ['It does nothing', 'It works'];
    boards ??= [0, 1].map(() => ({ paint: boardPainter(), tex: null, key: '' }));
    use(P.pic, cam); gl.uniform1f(P.pic.u.uAlpha, 1); gl.bindVertexArray(T.quad.v); over();
    L.boards.forEach((b, i) => {
      const n = tally(i), key = `${names[i]}|${n}|${b.w | 0}|${b.h | 0}`, m = boards[i];
      if (m.key !== key && (!scene?.moving || !m.key || beat % 2 === i)) { m.tex = texture(m.paint(names[i], n, scene?.kind !== 'crowd', b.w, b.h, Math.max(2, dpr * 1.5), L.tall), true, m.tex); m.key = key; }
      gl.bindTexture(gl.TEXTURE_2D, m.tex); gl.uniform4f(P.pic.u.uPos, ...b.p, 0); gl.uniform2f(P.pic.u.uSize, ...b.s); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
  function drawTags(cam, t) {
    const solo = scene?.kind === 'one', you = solo ? scene.you : scene?.data?.you, text = solo ? scene.tag : scene?.data?.tag;
    if (!(you >= 0) || !text) return;
    if (tagText !== text) { tagText = text; const pic = tagPicture(tagText); T.tag = texture(pic, true, T.tag); T.tagUnder = texture(tagPicture(tagText, true), true, T.tagUnder); T.tagShape = pic.width / pic.height; }
    use(P.pic, cam); const since = scene.moving ? 0 : performance.now() - (scene.done || 0), fade = solo || reducedMotion ? 1 : scene.moving ? (scene.how === 'fill' ? smooth(FILL_AT, FILL_AT + 500, t) : 0) : (scene.how === 'fill' ? 1 : smooth(0, 300, since)) * (1 - smooth(2600, 3300, since)); if (!fade) return;
    gl.uniform1f(P.pic.u.uAlpha, fade); gl.bindTexture(gl.TEXTURE_2D, T.tag); gl.bindVertexArray(T.quad.v); over();
    L.stands.forEach((st, i) => {
      if (solo && i) return;
      const p = st.order[you], h = (L.tall ? 23 : solo ? 32 : 25) / p.k, above = p.y + st.S * (solo ? (L.tall ? 5 : 4.3) : 1.15 + .72 * cardAt(i, you, t)), b = L.boards[i];
      const topPx = L.hor - p.k * (above + h - L.hc), px = p.px, half = h * T.tagShape * p.k / 2, under = topPx < b.y + b.h && px + half > b.x && px - half < b.x + b.w, y = under ? p.y - h : above;   // never over the scoreboard
      gl.bindTexture(gl.TEXTURE_2D, under ? T.tagUnder : T.tag);
      gl.uniform4f(P.pic.u.uPos, p.x - h * T.tagShape / 2, y, p.z, 0); gl.uniform2f(P.pic.u.uSize, h * T.tagShape, h); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }
  const drawBeams = (cam, on, dim, time) => drawGlow(cam, 1, on, dim, time, false, true);
  function drawGlow(cam, power, on, dim, time, dark, beams) {
    const g = P.glow; use(g, cam); add(); gl.bindVertexArray(T.quad.v);
    const put = (kind, p, q, w, a, col) => { gl.uniform1f(g.u.uKind, kind); gl.uniform3f(g.u.uA, ...p); gl.uniform3f(g.u.uB, ...q); gl.uniform2f(g.u.uW, ...w); gl.uniform4f(g.u.uCol, ...col, a); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
    if (beams && scene?.kind === 'one' && scene.you >= 0) { const st = L.stands[0], p = st.order[scene.you], l = L.lamps[L.tall ? 0 : 2]; born ||= performance.now(); const sweep = reducedMotion ? 0 : (1 - smooth(0, 900, performance.now() - born)) * -9; put(4, l, [p.x + sweep, p.y - st.S * .4, p.z], [.3, st.S * (L.tall ? 2.4 : 3)], .55, [.8, .9, 1]); }
    if (beams && lean) return;
    if (beams) { L.beams.forEach(([p, st, u], i) => {                    // shafts of light in the haze
      const s = st.order.length ? L.stands[L.tall ? i % 2 : st.si] : st, th = lerp(s.a, s.b, clamp(1 - u + (i % 3 - 1) * .16, .08, .92)), R = s.R + 2;
      put(1, p, [R * Math.sin(th), s.yF + s.rise * 3, L.zc - R * Math.cos(th)], [.5, L.tall ? 5 : 8.5], .15 * on(i % 4) * dim * (1 + .12 * Math.sin(time * .5 + i * 2)), [.62, .8, 1]);
    }); return; }
    L.lamps.forEach(([x, y, z, s], i) => { const a = on(i % 4) * lerp(.75, 1, dim); put(2, [x, y, z], [0, 0, 0], [s * 1.5, s * .8], a, [1, 1, 1]); put(0, [x, y, z], [0, 0, 0], lean ? [s * 4, s * 4] : [s * 7, s * 7], .42 * a, [.6, .8, 1]); put(3, [x, y, z], [0, 0, 0], [s * 13, s * .5], .22 * a, [.6, .82, 1]); });
    if (dark && scene?.you >= 0) { const st = L.stands[0], p = st.order[scene.you], l = L.lamps[L.tall ? 0 : 2], w = st.S * (L.tall ? 2.4 : 3); put(0, [p.x, p.y + st.S, p.z], [0, 0, 0], [w * 6, w * 3.6], .3, [.75, .86, 1]); put(0, [p.x, p.y + st.S * 1.5, p.z], [0, 0, 0], [st.S * 9, st.S * 7], .16, [1, .72, .2]); put(0, l, [0, 0, 0], [8, 8], .55, [.8, .9, 1]); }
    if (scene?.kind === 'crowd') L.stands.forEach((st, i) => { const c = tally(i) / N, m = st.order[0]; put(0, [m.x, m.y, m.z], [0, 0, 0], [(L.tall ? 26 : 27), 13], .1 * c * power, [1, .72, .2]); });
  }
  function drawCoin(cam, c, power) {
    const p = P.coin; use(p, cam); over(); const pop = 1 - (1 - coinIn) ** 3; gl.uniform4f(p.u.uCoin, c.x, c.y + (1 - pop) * 3, -c.z, L.coin.r * Math.max(.02, pop)); gl.uniform4f(p.u.uTurn, c.a, c.tilt, power, c.lift); gl.uniform1f(p.u.uFace, scene?.how === "toss" && (!scene.moving || scene.at > LAND || c.a > Math.PI) ? 0 : 2); const done = scene?.how === 'toss' && scene.at > LAND ? smooth(LAND, LAND + 900, scene.at) : 0;
    gl.bindTexture(gl.TEXTURE_2D, T.coin); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.bindVertexArray(coinMesh.v);
    if (c.lift > .06) for (const [d, a] of [[-.34, .22], [-.17, .4], [.17, .3]]) { gl.uniform2f(p.u.uShow, a, 1); gl.uniform4f(p.u.uTurn, c.a + d, c.tilt, power, c.lift); gl.drawArrays(gl.TRIANGLES, 0, coinMesh.n); }   // the turn, smeared
    gl.uniform2f(p.u.uShow, c.lift > .06 ? .8 : 1, 1 - .34 * done); gl.uniform4f(p.u.uTurn, c.a, c.tilt, power, c.lift); gl.drawArrays(gl.TRIANGLES, 0, coinMesh.n); gl.disable(gl.CULL_FACE);
    const glint = Math.pow(Math.abs(Math.cos(c.a - .55)), 40) * c.lift; if (glint > .02) { const g = P.glow; use(g, cam); add(); gl.bindVertexArray(T.quad.v); for (const [kind, w, a] of [[0, [L.coin.r * 3.4, L.coin.r * 3.4], .5], [3, [L.coin.r * 6, L.coin.r * .16], .9]]) { gl.uniform1f(g.u.uKind, kind); gl.uniform3f(g.u.uA, c.x + L.coin.r * .2, c.y + L.coin.r * .3, -c.z); gl.uniform2f(g.u.uW, ...w); gl.uniform4f(g.u.uCol, .85, .94, 1, a * glint); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
  }

  /* ---------- the clock ---------- */
  function tick(now) {
    raf = 0; if (dead) return; const dt = Math.min(60, now - (last || now)); last = now;
    if (scene?.frozen) return frame(now);
    if (lit < 1) lit = Math.min(1, lit + dt / LIGHTS);
    shade = reducedMotion ? shadeTo : shade + (shadeTo - shade) * Math.min(1, dt / 220);
    hover += (hoverTo - hover) * Math.min(1, dt / 90);
    look += (lookTo - look) * Math.min(1, dt / 260);
    const want = scene?.kind === 'crowd' && scene.data.coin && !(scene.how === 'fill' && scene.moving) ? 1 : 0; coinIn = reducedMotion ? want : clamp(coinIn + (want ? dt : -dt) / 500, 0, 1);
    if (scene?.moving) { startedAt ||= now; scene.at = now - startedAt; if (scene.how === 'toss' && scene.at >= TOSS_WAVE + TOSS_SPREAD + 380) { const d = settle; settle = null; d?.(); } if (scene.at >= length()) finish(); }
    if (dt > 30) slow++; else if (slow > 0) slow -= .5;
    if (slow > 40 && !lean) { slow = 0; lean = true; } else if (slow > 60 && quality > .85) { slow = 0; quality = .8; sharpen(); }   // haze goes first; never below one pixel per pixel
    const quiet = !scene?.moving && lit === 1 && Math.abs(lookTo - look) < .01 && Math.abs(hoverTo - hover) < .02 && (coinIn === 0 || coinIn === 1);
    if (reducedMotion || !quiet || still++ % 2 === 0) frame(now);            // at rest, half the frames are plenty
    if (!reducedMotion && !document.hidden) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && !dead) { last = 0; raf = requestAnimationFrame(tick); } };
  function finish() {
    if (scene?.kind === 'crowd' && scene.moving) { scene.at = length(); scene.moving = false; scene.done = performance.now(); for (const i of [0, 1]) for (let s = 0; s < N; s++) shown[i][s] = scene.data.stands[i].up[s] ? 1 : 0; }
    startedAt = 0; if (scene?.kind === 'crowd') lit = 1; const d = settle; settle = null; d?.(); wake();
  }

  /* ---------- for the page ---------- */
  function one({ tag = '', you = -1 } = {}) { const d = settle; settle = null; marked = null; startedAt = 0; scene = { kind: 'one', at: 0, tag, you }; if (!L) layout(); if (L) states(); d?.(); wake(); }
  function crowd(data, how = 'none') {
    if (!L) layout();
    const running = scene?.kind === 'crowd' && scene.moving, from = [0, 1].map(i => Float32Array.from({ length: N }, (_, s) => how === 'fill' ? 0 : running && L ? Math.round(cardAt(i, s, scene.at)) : scene?.kind === 'crowd' ? shown[i][s] : data.stands[i].was?.[s] ?? data.stands[i].up[s]));
    const d = settle; settle = null; d?.(); startedAt = 0; if (how !== 'wave') marked = null; if (how === 'fill' && !reducedMotion) lit = 0;
    scene = { kind: 'crowd', data, how, from, at: 0, moving: true };
    if (reducedMotion || document.hidden || !L || how === 'none') { finish(); if (L) states(); return Promise.resolve(); }
    states(); return new Promise(ok => { settle = ok; wake(); });
  }
  function hit(x, y) {
    if (!L || scene?.kind !== 'crowd') return null; let best = null, bd = 900;
    L.stands.forEach((st, stand) => st.order.forEach((p, seat) => { const d = (x - p.px) ** 2 + (y - p.py + st.S * p.k * (.75 + .3 * shown[stand][seat])) ** 2; if (d < bd) { bd = d; best = { stand, seat }; } }));
    return best;
  }
  function mark(m) { marked = m && L?.stands[m.stand]?.order[m.seat] ? { stand: m.stand, seat: m.seat } : null; wake(); }
  function move({ stand, seat }, dx, dy) {
    const p = L.stands[stand].order[seat]; let best = null, bd = Infinity;
    L.stands.forEach((st, si) => st.order.forEach((q, n) => {
      if (si === stand && n === seat) return; const X = (q.px - p.px) * (dx || 1), Y = (q.py - p.py) * (dy || 1);
      const d = dx ? (X > 1 && Math.abs(Y) < 14 ? X + Math.abs(Y) * 6 : Infinity) : (Y > 3 ? Y * 2 + Math.abs(X) * 3 : Infinity); if (d < bd) { bd = d; best = { stand: si, seat: n }; }
    }));
    return best ?? { stand, seat };
  }
  const coinHit = (x, y) => { if (!L || coinIn < .5 || scene?.moving) { hoverTo = 0; return false; } const c = L.coin, k = L.f / c.z, X = W / 2 + c.x * k, Y = L.hor + L.hc * k; const on = Math.abs(x - X) < c.r * k * 1.05 && y < Y + 24 && y > Y - c.r * k * 1.5; hoverTo = +on; return on; };
  // Where the coin lies in the window, so that the page can put a real button on it.
  const coinBox = () => { if (!L || L.tall) return null; const c = coinState(0), k = L.f / c.z, r = L.coin.r * k; return { x: W / 2 + c.x * k, y: L.hor + (L.hc - c.y) * k, r }; };
  function resize() { if (dead || (L && canvas.clientWidth === W && canvas.clientHeight === H)) return; layout(); wake(); }
  function seek(ms) { lit = 1; if (scene?.moving) { scene.at = Math.min(ms, length() - 1); scene.frozen = true; frame(performance.now()); } }
  const onHide = () => { if (document.hidden) finish(); else wake(); }, onPoint = e => { if (e.pointerType === 'mouse') lookTo = (e.clientX / innerWidth - .5) * 2; };
  document.addEventListener('visibilitychange', onHide); addEventListener('pointermove', onPoint, { passive: true });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; canvas.style.visibility = 'hidden'; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; canvas.style.visibility = ''; L = null; setup(); layout(); wake(); });
  setup();
  Promise.all(['900 80px "Big Shoulders"', '700 20px Archivo'].map(f => document.fonts.load(f))).catch(() => {}).then(() => { if (dead) return; if (boards) boards.forEach(b => { b.key = ''; }); T.coin = texture(coinPicture(), true, T.coin); tagText = null; wake(); });
  function destroy() { dead = true; cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', onHide); removeEventListener('pointermove', onPoint); settle?.(); }
  return { one, crowd, skip: () => { if (scene?.moving) finish(); }, hit, mark, move, resize, destroy, seek, coinHit, coinBox, nudge: v => { hoverTo = v; wake(); }, dim: v => { shadeTo = clamp(v, 0, 1); wake(); }, stats: () => ({ quality, dpr, W, H }) };
}

// No WebGL: the page still works in words, and the canvas shows the two counts.
function plain(canvas) {
  const c = canvas.getContext('2d'); let data = null;
  const draw = () => { canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight; if (!data || !c) return; const w = canvas.width / 2; c.textAlign = 'center'; data.stands.forEach((s, i) => { c.fillStyle = '#fff'; c.font = '800 24px Schibsted, sans-serif'; c.fillText(s.label, w * (i + .5), canvas.height * .35); c.font = '900 72px Anybody, sans-serif'; c.fillText(s.up.reduce((a, b) => a + b, 0).toLocaleString('en-GB'), w * (i + .5), canvas.height * .35 + 80); }); };
  return { one() { data = null; draw(); }, crowd(d) { data = d; draw(); return Promise.resolve(); }, skip() {}, hit: () => null, mark() {}, move: p => p, resize: draw, seek() {}, destroy() {}, coinHit: () => false, coinBox: () => null, nudge() {}, dim() {}, stats: () => null };
}
