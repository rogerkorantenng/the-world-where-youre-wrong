// The two stands. Left: "It does nothing". Right: "It works". 1,000 people in each,
// one seat per run. Seat N in both stands is the same person with the same luck.
//
//   const s = createStadium(canvas, { reducedMotion });
//   s.one({ tag })                             one large figure, empty stands behind
//   s.crowd({ stands, you, tag }, how)         'fill' | 'wave' | 'none' -> Promise, resolves when still
//   s.skip()  s.hit(x, y)  s.mark({stand, seat} | null)  s.resize()  s.destroy()
//   s.move({stand, seat}, dx, dy)              the seat next door, for arrow keys
//   s.seek(ms)                                 freeze a running animation at ms (screenshots only)
//
// Seats are numbered from the middle of a stand outwards, so low run numbers sit in the middle.
// Yellow means one thing only: this person says it worked.

const N = 1000;
const INK = '#10273a', STAND = '#27506b', WALL = '#1f4259', RAIL = '#4c7a96', SEAT = '#4c7a96';
const YELLOW = '#ffcb1f', EDGE = '#b98700', FADED = '#8fb3c9', FADED_EDGE = '#5f8aa5';
const COAT = ['#143650', '#1b4562', '#215273', '#2b5f80', '#3a4a72', '#4a3f66'];
const SKIN = ['#f0c9a4', '#c98f63', '#8a5637', '#5b3724', '#e0ad80'];
const HAIR = ['#2a1a14', '#5b3a22', '#1b1b22', '#9a6b35', '#c9c4bd'];
const BERRY = '#a3304f', BERRY_CLOSE = '#7b2f45';
const YOU_LOOK = { skin: SKIN[1], hair: HAIR[0] };
const HEAD_FONT = px => `800 semi-condensed ${px}px Anybody, sans-serif`;
const TAG_FONT = px => `800 ${px}px Schibsted, sans-serif`;

// Timing, in milliseconds.
const PULL = 900, FILL = 1150, SIT = 200, RISE = 320, WAVE = 1400, WAVE_CARD = 380;
const LEFT_AT = PULL - 80, RIGHT_AT = LEFT_AT + FILL + 60;

const FRAMES = 10, TILTS = 5;            // sprite steps: card height, card angle
const BODY = { l: -12.5, t: -28, w: 25, h: 70 };
const ARMS = { l: -17, t: -50, w: 34, h: 54 };

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const inOut = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const out = t => 1 - (1 - t) ** 3;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => { a = rgb(a); b = rgb(b); return `rgb(${a.map((v, i) => Math.round(lerp(v, b[i], t)))})`; };

function random(seed) {
  return () => {
    seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 2 ** 32;
  };
}

// Looks are drawn once per seat number and shared by both stands. They never depend on a result.
const PEOPLE = (() => {
  const r = random(7);
  return Array.from({ length: N }, () => ({
    coat: r() * 6 | 0, skin: r() * 5 | 0, hair: r() * 5 | 0,
    tilt: r() * TILTS | 0, dx: (r() - .5) * 2.4, dy: r() - .5,
  }));
})();
const tiltOf = i => (i / (TILTS - 1) - .5) * .15;

function box(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, [r].flat().map(v => Math.max(0, v))); }

function newCanvas(w, h) {
  const k = document.createElement('canvas');
  k.width = Math.max(1, Math.ceil(w)); k.height = Math.max(1, Math.ceil(h));
  return k;
}

/* Card and arms at height h (0 = lap, 1 = raised), in figure units. 28 units = one seat wide. */
function cardShape(h, big) {
  const w = lerp(14, big ? 34 : 23.5, h), ht = lerp(8, big ? 25 : 17.5, h);
  return { w, ht, y: lerp(-3, big ? -39.5 : -36.5, h), hx: lerp(6, 10.5, h), hy: lerp(-3, -29, h) };
}

/* One person drawn in full: the large figure, and anyone being looked at closely. */
function figure(c, x, y, s, o) {
  const pass = halo => {
    const paint = (col, stroke) => {
      if (halo) { c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = (stroke || 0) + halo; c.lineJoin = 'round'; c.stroke(); if (!stroke) c.fill(); }
      else if (stroke) { c.strokeStyle = col; c.lineWidth = stroke; c.stroke(); }
      else { c.fillStyle = col; c.fill(); }
    };
    const h = o.h;
    c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
    box(c, -11, -14, 22, o.foot, o.foot > 50 ? [9, 9, 0, 0] : [9, 9, 4, 4]); paint(o.coat);
    c.beginPath(); c.arc(0, -20, 6.6, 0, 7); paint(o.hair);
    c.beginPath(); c.arc(0, -18.6, 5.6, 0, 7); paint(o.skin);
    if (!halo) {
      c.fillStyle = c.strokeStyle = o.hair === HAIR[4] ? HAIR[0] : o.skin === SKIN[3] ? '#1c0f0a' : o.hair;
      c.beginPath(); c.arc(-2.1, -19, .6, 0, 7); c.arc(2.1, -19, .6, 0, 7); c.fill();
      c.lineWidth = .6; c.beginPath();
      if (h > .5) c.arc(0, -17.6, 2.3, .35, 2.8); else { c.moveTo(-1.6, -15.9); c.lineTo(1.6, -15.9); }
      c.stroke();
    }
    if (h > 0 || o.lap) {
      const k = cardShape(h, true);
      if (h > .04) {
        c.beginPath(); c.moveTo(-9, -9); c.lineTo(-k.hx, k.hy - 1); c.moveTo(9, -9); c.lineTo(k.hx, k.hy - 1); paint(o.coat, 5);
      }
      c.save(); c.rotate(o.tilt * (2 - h));
      box(c, -k.w / 2, k.y - k.ht / 2, k.w, k.ht, .6); paint(mix(FADED, YELLOW, clamp(h * 5 - .4, 0, 1)));
      if (!halo && h > .6 && s > .9) {
        c.globalAlpha = clamp((h - .6) * 4, 0, 1) * clamp((s - .9) * 3, 0, 1);
        c.fillStyle = INK; c.textAlign = 'center'; c.font = '800 100px Anybody, sans-serif';
        const q = 27 / c.measureText('worked').width;
        c.scale(q, q); c.fillText('It', 0, (k.y - 2.9) / q); c.fillText('worked', 0, (k.y + 4.9) / q);
        c.globalAlpha = 1;
      }
      c.restore();
      for (const a of [-1, 1]) { c.beginPath(); c.arc(a * k.hx, k.hy, h > .04 ? 2.6 : 1.6, 0, 7); paint(o.skin); }
    }
    c.restore();
  };
  if (o.halo) pass(o.halo / s * 2);
  pass(0);
}

/* White tag with a small pointer. (x, y) is the tip. It is kept inside the canvas. */
function drawTag(c, text, x, y, px, W) {
  if (!text) return;
  c.font = TAG_FONT(px); c.textAlign = 'center';
  const w = c.measureText(text).width + px * 1.1, h = px * 1.5, p = px * .38;
  const cx = clamp(x, w / 2 + 3, W - w / 2 - 3), b = Math.max(y - p, h + 2);
  c.fillStyle = '#fff';
  c.beginPath(); c.roundRect(cx - w / 2, b - h, w, h, 2);
  c.moveTo(x - p, b - .5); c.lineTo(x + p, b - .5); c.lineTo(x, b + p); c.closePath(); c.fill();
  c.fillStyle = INK; c.fillText(text, cx, b - h * .28);
}

export function createStadium(canvas, { reducedMotion = false } = {}) {
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, L = null;     // L: layout for the current size
  let scene = null;                        // { kind:'one', tag } | { kind:'crowd', data, how, ... }
  let marked = null, raf = 0, startedAt = 0, settle = null, still = null, dead = false;
  // What is on show now, per stand: card height, lowered card, person seated.
  const shown = [0, 1].map(() => ({ h: new Float32Array(N), lap: new Uint8Array(N) }));

  /* ---------- layout ---------- */

  function grid(b, cols) {                 // fit cols x rows into box b
    const rows = N / cols, phone = W <= 700;
    const pad = phone ? 4 : 10, pw = (b.w - pad * 2) / (cols + .5);
    const dip = phone ? 5 : 16, wall = phone ? 4 : 10;
    const font = phone ? clamp(H * .052, 18, 24) : clamp(H * .056, 24, 40), cloth = font * 1.55;
    let s = pw / 25.8, py = 0, first = 0;
    const last = () => b.y + b.h - wall - 9 * s;
    for (let i = 0; i < 12; i++) {
      first = b.y + 6 + cloth + 3 + 50 * s + dip * .45;
      py = (last() - first) / (rows - 1);
      s = lerp(s, Math.min(pw / 25.8, py / 19), .7);
    }
    py = Math.min(py, 31 * s); first = last() - py * (rows - 1);
    const loose = clamp((py / s - 17) * .62, 2.5, 8);  // roomier rows can sit less evenly
    return { ...b, cols, rows, loose, pad, pw, py, s, first, dip, wall, font, cloth, clothY: first - 50 * s - dip * .45 - 3 - cloth };
  }

  function layout() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (W < 80 || H < 140) { L = null; return; }           // too small to draw, for example while the page is changing
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    const phone = W <= 700, gap = phone ? 8 : clamp(W * .036, 30, 64);
    const boxes = phone
      ? [{ x: 0, y: 0, w: W, h: (H - gap) / 2 }, { x: 0, y: (H + gap) / 2, w: W, h: (H - gap) / 2 }]
      : [{ x: 0, y: 0, w: (W - gap) / 2, h: H }, { x: (W + gap) / 2, y: 0, w: (W - gap) / 2, h: H }];
    const cols = [25, 40, 50].map(k => [grid(boxes[0], k), k])
      .reduce((a, b) => b[0].s > a[0].s * 1.04 || (b[0].s > a[0].s * .96 && b[0].py / b[0].s > a[0].py / a[0].s) ? b : a)[1];
    const stands = boxes.map(b => grid(b, cols)), g = stands[0], rows = g.rows;

    // Number the seats from the middle outwards.
    const slots = Array.from({ length: N }, (_, i) => {
      const R = i / cols | 0, C = i % cols;
      const u = (C + (R % 2) * .5 - (cols - .5) / 2) * g.pw, v = (R - (rows - 1) / 2) * g.py * (g.w / g.h) * 1.05;
      return [i, u * u + v * v];
    }).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const slotOf = new Uint16Array(N), seatAt = new Uint16Array(N);
    slots.forEach(([slot], seat) => { slotOf[seat] = slot; seatAt[slot] = seat; });

    for (const st of stands) {
      st.X = new Float32Array(N); st.Y = new Float32Array(N); st.across = new Float32Array(N);
      for (let seat = 0; seat < N; seat++) {
        const R = slotOf[seat] / cols | 0, C = slotOf[seat] % cols;
        const x = st.x + st.pad + st.pw * (C + .5 + (R % 2) * .5), u = ((x - st.x) / st.w - .5) * 2;
        st.X[seat] = x; st.Y[seat] = st.first + R * st.py - u * u * st.dip; st.across[seat] = (u + 1) / 2;
      }
    }
    const roomTop = phone ? 36 : 46;
    const S = Math.min((H - roomTop) / 58, phone ? W / 42 : W * .4 / 34, 13);
    L = {
      phone, stands, slotOf, seatAt, cols, rows, s: g.s,
      tagPx: phone ? 12 : clamp(g.s * 24, 14, 18), bigTagPx: phone ? 17 : 21,
      big: { x: W * (phone ? .5 : .76), y: H - 4 * S, s: S },
      drop: H * (phone ? .16 : .34), zoom: phone ? 1.12 : 1.2,
    };
    L.base = newCanvas(W * dpr, H * dpr);
    const c = L.base.getContext('2d'); c.scale(dpr, dpr); drawBase(c);
    L.sprites = sprites(g.s * dpr);
    still = null;
  }

  const skyline = (st, x) => { const u = ((x - st.x) / st.w - .5) * 2; return st.first - 25 * st.s - u * u * st.dip; };

  function bowl(c, st, y, bottom) {        // closed shape whose top edge dips in the middle
    c.beginPath(); c.moveTo(st.x, y - st.dip);
    c.quadraticCurveTo(st.x + st.w / 2, y + st.dip, st.x + st.w, y - st.dip);
    c.lineTo(st.x + st.w, bottom); c.lineTo(st.x, bottom); c.fill();
  }

  function drawBase(c) {                   // both stands with every seat empty
    for (const st of L.stands) {
      c.fillStyle = STAND; bowl(c, st, st.first - 25 * st.s, st.y + st.h);
      c.fillStyle = SEAT;
      for (let i = 0; i < N; i++) { box(c, st.X[i] - 8.5 * st.s, st.Y[i] - 11 * st.s, 17 * st.s, 10.5 * st.s, [3 * st.s, 3 * st.s, 0, 0]); c.fill(); }
    }
    drawWalls(c);
  }

  function drawWalls(c) {
    for (const st of L.stands) {
      const y = st.y + st.h - st.wall;
      c.fillStyle = RAIL; bowl(c, st, y - (L.phone ? 1 : 2), st.y + st.h);
      c.fillStyle = WALL; bowl(c, st, y, st.y + st.h);
    }
  }

  function drawBanners(c, labels, open) {  // cloth strung between two poles behind the back row
    if (open <= 0) return;
    L.stands.forEach((st, i) => {
      const text = labels[i] || '', mid = st.x + st.w / 2;
      let px = st.font; c.font = HEAD_FONT(px);
      let tw = c.measureText(text).width; const max = st.w - st.font * 2.4;
      if (tw > max) { px *= max / tw; c.font = HEAD_FONT(px); tw = max; }
      const w = tw + st.font * 1.5, l = mid - w / 2, r = mid + w / 2, t = st.clothY, sag = st.font * .1;
      const pole = L.phone ? 2.5 : 4;
      c.fillStyle = INK;
      for (const x of [l, r]) { box(c, x - pole / 2, t - (L.phone ? 1 : 3), pole, skyline(st, x) + 3 - t, pole / 2); c.fill(); }
      c.save(); c.translate(0, t); c.scale(1, open);
      c.fillStyle = '#fff'; c.beginPath(); c.moveTo(l, 0); c.quadraticCurveTo(mid, sag * 2, r, 0);
      c.lineTo(r, st.cloth - sag); c.quadraticCurveTo(mid, st.cloth + sag, l, st.cloth - sag); c.fill();
      c.fillStyle = INK; c.textAlign = 'center'; c.fillText(text, mid, st.cloth / 2 + sag * .5 + px * .35);
      c.restore();
    });
  }

  /* ---------- sprites ---------- */

  function sprites(k) {                    // k: device pixels per figure unit
    const bw = Math.ceil(BODY.w * k) + 2, bh = Math.ceil(BODY.h * k) + 2;
    const aw = Math.ceil(ARMS.w * k) + 2, ah = Math.ceil(ARMS.h * k) + 2;
    const looks = COAT.length * SKIN.length * HAIR.length, bCols = 38;
    const dress = COAT.length * SKIN.length, aRows = (dress + 1) * TILTS, wrap = 4;
    // Everything goes on one sheet: a graphics card can then draw the whole crowd in one go.
    const top = Math.ceil((looks + 1) / bCols) * bh;
    const sheet = newCanvas(Math.max(bCols * bw, (FRAMES + 1) * wrap * aw), top + Math.ceil((aRows + TILTS) / wrap) * ah);
    const c = sheet.getContext('2d');
    for (let i = 0; i <= looks; i++) {
      const you = i === looks;
      c.setTransform(k, 0, 0, k, (i % bCols) * bw + 1 - BODY.l * k, (i / bCols | 0) * bh + 1 - BODY.t * k);
      c.fillStyle = you ? BERRY : COAT[i / 25 | 0]; box(c, -11, -14, 22, BODY.t + BODY.h + 14, [9, 9, 0, 0]); c.fill();
      c.fillStyle = you ? YOU_LOOK.hair : HAIR[i % 5]; c.beginPath(); c.arc(0, -20, 6.6, 0, 7); c.fill();
      c.fillStyle = you ? YOU_LOOK.skin : SKIN[(i / 5 | 0) % 5]; c.beginPath(); c.arc(0, -18.6, 5.6, 0, 7); c.fill();
    }
    // One row per coat, skin and angle; one column per card height. The last rows are your coat,
    // then a lowered card on its own.
    const edge = Math.max(.9, .8 * dpr / k);
    for (let row = 0; row < aRows + TILTS; row++) for (let f = 0; f <= FRAMES; f++) {
      const lapOnly = row >= aRows;
      if (lapOnly && f) break;
      const h = f / FRAMES, look = row / TILTS | 0, tilt = tiltOf(row % TILTS), you = look === dress, q = cardShape(h);
      c.setTransform(k, 0, 0, k, (row % wrap * (FRAMES + 1) + f) * aw + 1 - ARMS.l * k, top + (row / wrap | 0) * ah + 1 - ARMS.t * k);
      c.lineCap = 'round';
      if (!lapOnly && f) {
        c.strokeStyle = you ? BERRY : COAT[look / 5 | 0]; c.lineWidth = 5;
        c.beginPath(); c.moveTo(-9, -9); c.lineTo(-q.hx, q.hy - 1); c.moveTo(9, -9); c.lineTo(q.hx, q.hy - 1); c.stroke();
      }
      c.save(); c.rotate(tilt * (2 - h));
      const up = clamp(h * 5 - .4, 0, 1);
      c.fillStyle = mix(FADED, YELLOW, up); c.strokeStyle = mix(FADED_EDGE, EDGE, up); c.lineWidth = edge;
      box(c, -q.w / 2, q.y - q.ht / 2, q.w, q.ht, .8); c.fill(); if (f) c.stroke();
      c.restore();
      if (!lapOnly && f) { c.fillStyle = you ? YOU_LOOK.skin : SKIN[look % 5]; for (const a of [-1, 1]) { c.beginPath(); c.arc(a * q.hx, q.hy, 2.4, 0, 7); c.fill(); } }
    }
    return { k, sheet, top, bw, bh, bCols, looks, aw, ah, aRows, dress, wrap };
  }

  // Draw one seated person from sprites. ctx must be in device pixels. grow: 0..1 while sitting down.
  function person(c, st, seat, you, h, lap, grow, cut) {
    const p = PEOPLE[seat], q = L.sprites, k = q.k;
    const X = Math.round((st.X[seat] + (you ? 0 : p.dx * st.s)) * dpr), Y = Math.round((st.Y[seat] + (you ? 0 : p.dy * st.loose * st.s)) * dpr);
    const i = you ? q.looks : p.coat * 25 + p.skin * 5 + p.hair;
    const ox = Math.round(BODY.l * k) - 1, oy = Math.round(BODY.t * k) - 1;
    const room = cut || Math.round((st.y + st.h) * dpr) - Y - oy, bh = Math.max(1, Math.min(q.bh, room));
    const sx = (i % q.bCols) * q.bw, sy = (i / q.bCols | 0) * q.bh;
    if (grow < 1) {
      const g = .45 + .55 * grow;
      c.drawImage(q.sheet, sx, sy, q.bw, bh, X + ox * g, Y + oy * g, q.bw * g, bh * (cut ? g : 1));
      return;
    }
    c.drawImage(q.sheet, sx, sy, q.bw, bh, X + ox, Y + oy, q.bw, bh);
    const f = Math.round(h * FRAMES);
    if (!f && !lap) return;
    const row = f ? (you ? q.dress : p.coat * 5 + p.skin) * TILTS + p.tilt : q.aRows + p.tilt;
    c.drawImage(q.sheet, (row % q.wrap * (FRAMES + 1) + f) * q.aw, q.top + (row / q.wrap | 0) * q.ah, q.aw, q.ah,
      X + Math.round(ARMS.l * k) - 1, Y + Math.round(ARMS.t * k) - 1, q.aw, q.ah);
  }

  /* ---------- frames ---------- */

  const toDevice = c => c.setTransform(1, 0, 0, 1, 0, 0);
  const toCss = c => c.setTransform(dpr, 0, 0, dpr, 0, 0);

  function drawStands(c, back) {           // back: 1 = close up, 0 = pulled right back
    toDevice(c);
    if (back <= 0) { c.drawImage(L.base, 0, 0); return; }
    const z = lerp(1, L.zoom, back), y = L.drop * back;
    if (back === 1) {                      // at rest: draw it sharp
      c.setTransform(dpr * z, 0, 0, dpr * z, (W - W * z) / 2 * dpr, y * dpr); drawBase(c);
    } else c.drawImage(L.base, (W - W * z) / 2 * dpr, y * dpr, W * z * dpr, H * z * dpr);
  }

  function drawOne() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawStands(ctx, 1); toCss(ctx);
    const b = L.big;
    figure(ctx, b.x, b.y, b.s, { ...YOU_LOOK, coat: BERRY_CLOSE, h: 1, tilt: -.05, foot: 74 });
    drawTag(ctx, scene.tag, b.x, b.y - 53.5 * b.s, L.bigTagPx, W);
  }

  const you = () => scene.data.you;
  const labels = () => scene.data.stands.map(s => s.label);

  function crowdTag(c, i, h) {
    const st = L.stands[i], y = you();
    if (!(y >= 0 && y < N)) return;
    drawTag(c, scene.data.tag, st.X[y], st.Y[y] - lerp(28, 47, h) * st.s, L.tagPx, W);
  }

  // Everyone, back row first. at(i, seat) fills P with that person's state, or P.grow = 0 for an empty seat.
  const P = { h: 0, lap: 0, grow: 1 };
  function drawPeople(c, i, at) {
    toDevice(c);
    const st = L.stands[i], me = you();
    // Coats stop where the next row's heads begin, so the edge of a filling crowd sits in its seats.
    const hem = Math.round((st.py / st.s - 5 - BODY.t) * L.sprites.k), front = N - L.cols;
    for (let slot = 0; slot < N; slot++) {
      const seat = L.seatAt[slot];
      if (seat === me) continue;
      at(i, seat);
      if (P.grow > 0) person(c, st, seat, false, P.h, P.lap, P.grow, slot < front ? hem : 0);
    }
    if (me >= 0 && me < N) {               // you, last, so that neither coat nor card is covered
      at(i, me);
      if (P.grow > 0) person(c, st, me, true, P.h, P.lap, P.grow, Math.round(((P.h > .5 ? 8 : 18) - BODY.t) * L.sprites.k));
    }
  }

  const rest = (i, seat) => { P.h = shown[i].h[seat]; P.lap = shown[i].lap[seat]; P.grow = 1; };

  function drawStill() {
    if (!still) {
      still = newCanvas(canvas.width, canvas.height);
      const c = still.getContext('2d');
      paintCrowd(c, rest, 1);
    }
    toDevice(ctx); ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(still, 0, 0);
    drawMark();
  }

  function paintCrowd(c, at, open) {
    toCss(c); drawBanners(c, labels(), open);
    toDevice(c); c.drawImage(L.base, 0, 0);
    drawPeople(c, 0, at); drawPeople(c, 1, at);
    toCss(c); drawWalls(c);
    for (const i of [0, 1]) { at(i, you()); if (P.grow >= 1) crowdTag(c, i, P.h); }
  }

  function drawMark() {
    if (!marked || !L || scene?.kind !== 'crowd') return;
    const { stand, seat } = marked, st = L.stands[stand], p = PEOPLE[seat], me = seat === you();
    const h = shown[stand].h[seat], lap = shown[stand].lap[seat];
    const m = Math.max(st.s * 2.4, L.phone ? 1.5 : 1.9);
    const top = (h > .5 ? 54 : 28) * m + (me ? L.tagPx * 2 : 0);
    const x = clamp(st.X[seat], 20 * m, W - 20 * m);
    const y = clamp(st.Y[seat] + 18.6 * (m - st.s), top + 3, H - 15 * m);
    toCss(ctx);
    figure(ctx, x, y, m, {
      coat: me ? BERRY : COAT[p.coat], skin: me ? YOU_LOOK.skin : SKIN[p.skin], hair: me ? YOU_LOOK.hair : HAIR[p.hair],
      tilt: tiltOf(p.tilt), h, lap, foot: 28, halo: L.phone ? 2 : 2.5,
    });
    if (me) drawTag(ctx, scene.data.tag, x, y - (h > .5 ? 53 : 28) * m, L.tagPx, W);
  }

  function fillFrame(t) {
    const { data } = scene, me = data.you, k = clamp(t / PULL, 0, 1), e = inOut(k), landed = k >= 1;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const at = (i, seat) => {
      const mine = seat === me && i === 0;
      const t0 = mine ? PULL - SIT : (i ? RIGHT_AT : LEFT_AT) + FILL * Math.sqrt(seat / N);
      P.grow = mine ? +landed : out(clamp((t - t0) / SIT, 0, 1));
      P.lap = 0;
      P.h = data.stands[i].up[seat] ? mine ? 1 : inOut(clamp((t - t0 - SIT * .7) / RISE, 0, 1)) : 0;
    };
    const open = out(clamp((t - PULL * .75) / 350, 0, 1));
    if (!landed) {
      // Size changes by a steady ratio, and position follows size, as it would for a camera.
      const a = L.big, st = L.stands[0], b = { x: st.X[me] ?? W / 2, y: st.Y[me] ?? H / 2, s: st.s };
      const s = a.s * (b.s / a.s) ** e, q = (a.s - s) / (a.s - b.s);
      const h = data.stands[0].up[me] ? 1 : 1 - clamp((k - .55) / .4, 0, 1);
      toCss(ctx); if (open > 0) drawBanners(ctx, labels(), open);
      drawStands(ctx, 1 - e);
      if (t > LEFT_AT) drawPeople(ctx, 0, at);
      toCss(ctx);
      const x = lerp(a.x, b.x, q), y = lerp(a.y, b.y, q);
      figure(ctx, x, y, s, { ...YOU_LOOK, coat: mix(BERRY_CLOSE, BERRY, e), h, tilt: lerp(-.05, tiltOf(PEOPLE[me]?.tilt ?? 2), e), foot: lerp(74, 22, q) });
      drawTag(ctx, data.tag, x, y - lerp(lerp(28, 53.5, h), lerp(28, 47, h), e) * s, lerp(L.bigTagPx, L.tagPx, e), W);
    } else paintCrowd(ctx, at, open);
  }

  function waveFrame(t) {
    const { data, from } = scene;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    paintCrowd(ctx, (i, seat) => {
      const k = clamp((t - L.stands[i].across[seat] * (WAVE - WAVE_CARD)) / WAVE_CARD, 0, 1), a = from[i].h[seat], b = +!!data.stands[i].up[seat];
      P.grow = 1; P.h = lerp(a, b, inOut(k)); P.lap = k < .5 && a < .5 ? from[i].lap[seat] : lapOf(i, seat);
    }, 1);
    drawMark();
  }

  const lapOf = (i, seat) => { const s = scene.data.stands[i]; return +(!s.up[seat] && !!s.was?.[seat]); };
  const length = () => scene.how === 'fill' ? RIGHT_AT + FILL + SIT * .7 + RISE : WAVE;
  const frame = t => (scene.how === 'fill' ? fillFrame : waveFrame)(t);

  function tick(now) {
    raf = 0;
    if (!startedAt) startedAt = now;
    const t = now - startedAt;
    if (t >= length()) return finish();
    scene.at = t;
    if (L) frame(t);
    raf = requestAnimationFrame(tick);
  }

  function halt() {                        // stop any animation and release whoever is waiting on it
    if (raf) cancelAnimationFrame(raf);
    raf = 0; startedAt = 0;
    const done = settle; settle = null; done?.();
  }

  function finish() {                      // jump to, or arrive at, the final drawing
    if (scene?.kind === 'crowd') {
      for (const i of [0, 1]) for (let n = 0; n < N; n++) { shown[i].h[n] = scene.data.stands[i].up[n] ? 1 : 0; shown[i].lap[n] = lapOf(i, n); }
      scene.moving = false; still = null;
      if (L) drawStill();
    }
    halt();
  }

  function redraw() {
    if (dead || !scene) return;
    if (!L) layout();
    if (!L) return;
    if (scene.kind === 'one') drawOne();
    else if (scene.moving) frame(scene.at || 0);
    else drawStill();
  }

  /* ---------- public ---------- */

  function one({ tag = '' } = {}) {
    halt(); marked = null;
    scene = { kind: 'one', tag };
    redraw();
  }

  function crowd(data, how = 'none') {
    const before = scene;
    // A change that arrives mid-wave carries on from where the cards are now.
    let from = null;
    if (how === 'wave') {
      from = [0, 1].map(i => ({ h: new Float32Array(N), lap: new Uint8Array(N) }));
      const running = before?.kind === 'crowd' && before.moving && before.how === 'wave' && L;
      for (const i of [0, 1]) for (let n = 0; n < N; n++) {
        if (running) {
          const k = clamp(((before.at || 0) - L.stands[i].across[n] * (WAVE - WAVE_CARD)) / WAVE_CARD, 0, 1);
          from[i].h[n] = lerp(before.from[i].h[n], before.data.stands[i].up[n] ? 1 : 0, inOut(k)); from[i].lap[n] = lapOf(i, n);
        } else if (before?.kind === 'crowd' && !before.moving) { from[i].h[n] = shown[i].h[n]; from[i].lap[n] = shown[i].lap[n]; }
        else { const s = data.stands[i], w = s.was || (before?.kind === 'crowd' ? before.data.stands[i].up : null); from[i].h[n] = w?.[n] ? 1 : 0; }
      }
    }
    halt();
    if (how !== 'wave') marked = null;
    scene = { kind: 'crowd', data, how, from, at: 0, moving: true };
    if (!L) layout();
    if (reducedMotion || document.hidden || !L || (how !== 'fill' && how !== 'wave')) { finish(); return Promise.resolve(); }
    return new Promise(resolve => { settle = resolve; frame(0); raf = requestAnimationFrame(tick); });
  }

  function skip() { if (scene?.moving) finish(); }

  function hit(x, y) {
    if (!L || scene?.kind !== 'crowd') return null;
    let best = null, bd = Infinity;
    L.stands.forEach((st, stand) => {
      const slack = 24;
      if (x < st.x - slack || x > st.x + st.w + slack || y < st.first - 50 * st.s - slack || y > st.y + st.h + slack) return;
      for (let seat = 0; seat < N; seat++) {
        const dx = x - st.X[seat], face = y - st.Y[seat] + 16 * st.s;
        let d = dx * dx + face * face;
        if (shown[stand].h[seat] > .5) { const card = face + 20.5 * st.s; d = Math.min(d, dx * dx + card * card); }
        if (d < bd) { bd = d; best = { stand, seat }; }
      }
    });
    return best;
  }

  function mark(target) {
    const next = target && target.seat >= 0 && target.seat < N && L?.stands[target.stand] ? { stand: target.stand, seat: target.seat } : null;
    if (next?.seat === marked?.seat && next?.stand === marked?.stand) return;
    marked = next;
    if (L && scene?.kind === 'crowd' && !scene.moving) drawStill();
  }

  function move({ stand, seat }, dx, dy) {
    if (!L) return { stand, seat };
    const slot = L.slotOf[seat];
    let C = slot % L.cols + dx, R = (slot / L.cols | 0) + dy;
    if (L.phone) {
      if (R < 0 && stand === 1) { stand = 0; R = L.rows - 1; } else if (R >= L.rows && stand === 0) { stand = 1; R = 0; }
    } else if (C < 0 && stand === 1) { stand = 0; C = L.cols - 1; } else if (C >= L.cols && stand === 0) { stand = 1; C = 0; }
    return { stand, seat: L.seatAt[clamp(R, 0, L.rows - 1) * L.cols + clamp(C, 0, L.cols - 1)] };
  }

  function resize() {
    if (dead) return;
    if (L && canvas.clientWidth === W && canvas.clientHeight === H && Math.min(window.devicePixelRatio || 1, 3) === dpr) return;
    layout(); redraw();
  }

  function seek(ms) {
    if (!scene?.moving || !L) return;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    if (ms >= length()) finish(); else { scene.at = ms; frame(ms); }
  }

  const onHide = () => { if (document.hidden) skip(); };
  document.addEventListener('visibilitychange', onHide);
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  Promise.all([HEAD_FONT(20), '800 20px Anybody', TAG_FONT(20)].map(f => document.fonts.load(f)))
    .catch(() => {}).then(() => { still = null; if (!scene?.moving) redraw(); });

  function destroy() {
    halt(); dead = true; watcher.disconnect();
    document.removeEventListener('visibilitychange', onHide);
    scene = marked = still = L = null;
  }

  return { one, crowd, skip, hit, mark, move, resize, destroy, seek };
}
