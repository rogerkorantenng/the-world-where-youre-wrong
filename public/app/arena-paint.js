// Pictures drawn once in code and handed to the graphics card: the people, the scoreboards, the coin's faces, the name tag.
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const face = px => `900 ${px}px "Big Shoulders", Impact, sans-serif`;

// 8 body shapes across; bottom row arms down, top row arms up. Red holds the coat's shading, green the skin's, blue the hair or hat's.
export function peopleAtlas() {
  const w = 128, h = 192, k = canvas(w * 8, h * 2), c = k.getContext('2d');
  const shade = (ch, top, low, y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1), v = x => { const n = Math.round(x * 255); return ch === 'r' ? `rgb(${n},0,0)` : ch === 'g' ? `rgb(0,${n},0)` : `rgb(0,0,${n})`; }; g.addColorStop(0, v(top)); g.addColorStop(1, v(low)); return g; };
  for (let up = 0; up < 2; up++) for (let i = 0; i < 8; i++) {
    c.save(); c.beginPath(); c.rect(i * w, up ? 0 : h, w, h); c.clip(); c.translate(i * w + 64, (up ? 0 : h) + h);
    const broad = [22, 26, 20, 25, 23, 28, 21, 24][i], lean = [0, 2, -2, 1, -3, 0, 3, -1][i], neck = -101 + [0, -4, 5, 0, 3, -5, 2, -1][i], hx = lean;
    c.save(); c.filter = 'blur(7px)'; c.fillStyle = 'rgba(0,0,0,.8)'; c.beginPath(); c.ellipse(5, -48, broad + 9, 54, 0, 0, 7); c.ellipse(4 + hx, neck - 13, 19, 21, 0, 0, 7); c.fill(); c.restore();
    c.lineCap = c.lineJoin = 'round';
    c.fillStyle = shade('r', .3, .12, -46, 0); c.beginPath(); c.roundRect(-broad * .72, -52, broad * 1.44, 60, 6); c.fill();                    // legs, in shadow
    const arm = (sx, ex, ey, x, y) => { c.strokeStyle = shade('r', .95, .42, Math.min(ey, y), neck + 40); c.lineWidth = 12.5; c.beginPath(); c.moveTo(sx, neck + 16); c.quadraticCurveTo(ex, ey, x, y); c.stroke(); c.fillStyle = shade('g', 1, .7, y - 7, y + 6); c.beginPath(); c.arc(x, y, 6.2, 0, 7); c.fill(); };
    if (!up) { const a = [[1, -52], [.6, -60], [1, -50], [.25, -64], [1, -54], [.3, -66], [.8, -52], [1, -50]][i]; arm(-broad + 4, -broad - 7, neck + 38, -(broad + 1) * a[0], a[1]); arm(broad - 4, broad + 7, neck + 38, (broad + 1) * a[0], a[1]); }
    // torso with rounded shoulders, lit from above
    c.fillStyle = shade('r', 1, .3, neck + 2, -36); c.beginPath(); c.moveTo(-9 + hx, neck); c.bezierCurveTo(-broad, neck + 5, -broad - 3, neck + 12, -broad - 1, neck + 32); c.lineTo(-broad + 2, -40); c.quadraticCurveTo(0, -34, broad - 2, -40); c.lineTo(broad + 1, neck + 32); c.bezierCurveTo(broad + 3, neck + 12, broad, neck + 5, 9 + hx, neck); c.fill();
    if (i % 3 === 0) { c.strokeStyle = 'rgba(90,0,0,.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx, neck + 6); c.lineTo(0, -42); c.stroke(); }  // zip
    const hy = neck - 14, r = 12.6;
    if (i === 2 || i === 6) { c.fillStyle = shade('b', .95, .4, hy - 16, hy + 26); c.beginPath(); c.ellipse(hx, hy + 4, 15.5, i === 2 ? 23 : 18, 0, 0, 7); c.fill(); }                // longer hair
    if (i === 4) { c.fillStyle = shade('r', 1, .35, hy - 18, hy + 18); c.beginPath(); c.ellipse(hx, hy + 1, 17, 19, 0, 0, 7); c.fill(); }                                       // hood
    c.fillStyle = shade('g', 1, .5, hy - 8, hy + 16); c.beginPath(); c.ellipse(hx, hy + 1, r * .88, r * 1.1, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,70,0,.55)'; c.beginPath(); c.ellipse(hx - 4.4, hy + 1, 2, 1.5, 0, 0, 7); c.ellipse(hx + 4.4, hy + 1, 2, 1.5, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(hx, hy + 8, up ? 3.4 : 2.6, up ? 2.4 : .9, 0, 0, 7); c.fill();
    c.fillStyle = shade('b', 1, .5, hy - 16, hy);
    c.beginPath();
    if (i === 1 || i === 5) { c.ellipse(hx, hy - 4, 13.6, 13, 0, Math.PI, 0); c.lineTo(hx + 14, hy); c.lineTo(hx - 14, hy); c.fill(); if (i === 5) { c.beginPath(); c.arc(hx, hy - 18, 4.5, 0, 7); c.fill(); } }                                                          // woolly hat
    else if (i === 7) { c.ellipse(hx, hy - 3, 13.2, 12, 0, Math.PI, 0); c.fill(); c.beginPath(); c.roundRect(hx - 4, hy - 5, 21, 4, 2); c.fill(); }                                // cap
    else if (i !== 4) { c.ellipse(hx, hy - 3, 12.6, 12.4, 0, Math.PI * .98, Math.PI * 2.02); c.quadraticCurveTo(hx + 4, hy - 8, hx - 12, hy - 3); c.fill(); }
    if (i === 0 || i === 5) { c.fillStyle = shade('b', 1, .6, neck - 2, neck + 8); c.beginPath(); c.roundRect(hx - 14, neck - 3, 28, 9, 4); c.fill(); c.beginPath(); c.roundRect(hx + 3, neck, 8, 32, 3); c.fill(); }                                    // scarf
    if (up) { arm(-broad + 2, -broad - 11, neck - 6, -22, -162); arm(broad - 2, broad + 11, neck - 6, 22, -162); }
    c.restore();
  }
  return k;
}

// A scoreboard: steel case, name in lit letters, count in bulbs.
export function boardPainter() {
  const k = canvas(2, 2), c = k.getContext('2d');
  return (name, n, waiting, w, h, res, tall) => {
    const W = Math.round(w * res), H = Math.round(h * res); if (k.width !== W || k.height !== H) { k.width = W; k.height = H; }
    c.setTransform(res, 0, 0, res, 0, 0); c.clearRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a5b69'); g.addColorStop(.06, '#25323d'); g.addColorStop(1, '#0f171e'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, w, h, tall ? 4 : 6); c.fill();
    const pad = tall ? 4 : 9, title = tall ? 0 : h * .25, lx = tall ? w * .5 : pad, ly = tall ? pad : title + 2, lw = w - lx - pad, lh = h - ly - pad;
    c.fillStyle = '#04080b'; c.fillRect(lx, ly, lw, lh); if (tall) c.fillRect(pad, pad, lx - pad * 1.6, h - pad * 2);
    // the name
    const text = name.toUpperCase(), max = tall ? lx - pad * 5 : w * .8; let px = tall ? h * .4 : title * .66; c.font = face(px); const tw = c.measureText(text).width; if (tw > max) { px *= max / tw; c.font = face(px); }
    c.textBaseline = 'middle'; c.textAlign = tall ? 'left' : 'center'; c.shadowColor = 'rgba(190,225,255,.75)'; c.shadowBlur = 9 * res; c.fillStyle = '#f4faff'; c.fillText(text, tall ? pad * 2.6 : w / 2, tall ? h / 2 + 1 : title * .55); c.shadowBlur = 0;
    // the count, drawn at full size and crossed by the fine gaps between the lamps
    const pitch = tall ? 3 : Math.max(3.4, h / 38), num = n == null ? '' : n.toLocaleString('en-GB');
    c.fillStyle = '#17242e'; for (let y = ly + pitch / 2; y < ly + lh; y += pitch) for (let x = lx + pitch / 2; x < lx + lw; x += pitch) c.fillRect(x - pitch * .2, y - pitch * .2, pitch * .4, pitch * .4);
    c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const fp = lh * 1.06, mx = lx + lw / 2, my = ly + lh / 2 + fp * .388; c.font = face(fp);
    const big = waiting ? '?' : num, of = 'of 1,000', small = `600 ${tall ? 12 : Math.max(15, h * .135)}px Archivo, sans-serif`, nw = c.measureText(big).width; c.font = small; const ow = c.measureText(of).width, gap = tall ? 7 : 14, x0 = mx - (nw + gap + ow) / 2 + ow * (tall ? .12 : .26);
    c.textAlign = 'left'; c.fillStyle = waiting ? '#7f97a8' : '#c9d8e4'; c.fillText(of, x0 + nw + gap, my - (tall ? 1 : 3)); c.font = face(fp);
    c.shadowColor = 'rgba(200,228,255,.7)'; c.shadowBlur = waiting ? 0 : 12 * res; c.fillStyle = waiting ? '#4d6677' : '#fbfdff'; c.fillText(big, x0, my); c.shadowBlur = 0;
    if (!num && !waiting) return k;
    c.fillStyle = 'rgba(6,12,18,.34)'; const g2 = pitch * .2; for (let y = ly; y < ly + lh; y += pitch) c.fillRect(lx, y, lw, g2); for (let x = lx; x < lx + lw; x += pitch) c.fillRect(x, ly, g2, lh);
    return k;
  };
}

// With `under`, the tag hangs below the person and points up.
export function tagPicture(text, under) {
  const px = 44, m = canvas(4, 4).getContext('2d'); m.font = `800 ${px}px Archivo, sans-serif`; const w = m.measureText(text).width + 40, h = 84, k = canvas(w + 12, h), c = k.getContext('2d');
  const top = under ? 21 : 5, base = under ? 22 : 62, tip = under ? 4 : 80;
  c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 8; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(6, top, w, 58, 5); c.fill(); c.beginPath(); c.moveTo(w / 2 - 9, base); c.lineTo(w / 2 + 21, base); c.lineTo(w / 2 + 6, tip); c.fill();
  c.shadowBlur = 0; c.fillStyle = '#0c1c28'; c.font = `800 ${px}px Archivo, sans-serif`; c.textAlign = 'center'; c.fillText(text, w / 2 + 6, top + 44); return k;
}

// Height map of the coin's faces, side by side: heads, tails, and heads before the toss. Lighter stands higher.
export function coinPicture() {
  const S = 512, k = canvas(S * 3, S), c = k.getContext('2d'); c.fillStyle = '#606060'; c.fillRect(0, 0, S * 3, S);
  [['GETS', 'IT'], ['GOES', 'WITHOUT'], ['TOSS']].forEach((t, i) => {
    c.save(); c.translate(S * i + S / 2, S / 2); c.strokeStyle = '#e8e8e8'; c.lineWidth = 20; c.beginPath(); c.arc(0, 0, S * .455, 0, 7); c.stroke();
    c.fillStyle = '#d8d8d8'; for (let a = 0; a < 60; a++) { c.save(); c.rotate(a / 60 * Math.PI * 2); c.beginPath(); c.arc(0, -S * .405, 4.6, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; t.forEach((x, j) => { let px = 168; c.font = face(px); const w = c.measureText(x).width; px = Math.min(168, px * 330 / w); c.font = face(px); c.fillText(x, 0, t.length < 2 ? 8 : j ? 76 : -66); }); c.restore();
  });
  const o = canvas(S * 3, S), d = o.getContext('2d'); d.filter = 'blur(2.2px)'; d.drawImage(k, 0, 0); return o;
}
