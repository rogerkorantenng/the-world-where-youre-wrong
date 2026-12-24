// Pictures drawn once in code and handed to the graphics card: the people, the scoreboards, the coin's faces, the name tag.
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const anybody = (px, wide = 'semi-expanded') => `900 ${wide} ${px}px Anybody, Impact, sans-serif`;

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
  const k = canvas(2, 2), c = k.getContext('2d'), small = canvas(2, 2), s = small.getContext('2d', { willReadFrequently: true }), lit = canvas(2, 2), l = lit.getContext('2d');
  let mask = null, size = '';
  return (name, n, w, h, res, tall) => {
    const W = Math.round(w * res), H = Math.round(h * res); if (k.width !== W || k.height !== H) { k.width = W; k.height = H; }
    c.setTransform(res, 0, 0, res, 0, 0); c.clearRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#4a5b69'); g.addColorStop(.06, '#25323d'); g.addColorStop(1, '#0f171e'); c.fillStyle = g; c.beginPath(); c.roundRect(0, 0, w, h, tall ? 4 : 6); c.fill();
    const pad = tall ? 4 : 9, title = tall ? 0 : h * .25, lx = tall ? w * .56 : pad, ly = tall ? pad : title + 2, lw = w - lx - pad, lh = h - ly - pad;
    c.fillStyle = '#04080b'; c.fillRect(lx, ly, lw, lh); if (tall) c.fillRect(pad, pad, lx - pad * 1.6, h - pad * 2);
    // the name
    const text = name.toUpperCase(), max = tall ? lx - pad * 5 : w * .8; let px = tall ? h * .42 : title * .62; c.font = anybody(px); const tw = c.measureText(text).width; if (tw > max) { px *= max / tw; c.font = anybody(px); }
    c.textBaseline = 'middle'; c.textAlign = tall ? 'left' : 'center'; c.shadowColor = 'rgba(190,225,255,.75)'; c.shadowBlur = 9 * res; c.fillStyle = '#f4faff'; c.fillText(text, tall ? pad * 2.6 : w / 2, tall ? h / 2 + 1 : title * .55); c.shadowBlur = 0;
    // the bulbs
    const pitch = tall ? 2.3 : Math.max(2.6, h / 48), cols = Math.floor(lw / pitch), rows = Math.floor(lh / pitch), P = Math.max(2, Math.round(pitch * res)), LW = cols * P, LH = rows * P;
    if (size !== `${cols}x${rows}x${P}`) {
      size = `${cols}x${rows}x${P}`; small.width = cols; small.height = rows; lit.width = LW; lit.height = LH;
      const dot = canvas(P, P), d = dot.getContext('2d'); d.fillStyle = '#fff'; d.beginPath(); d.arc(P / 2, P / 2, P * .45, 0, 7); d.fill(); mask = canvas(LW, LH); const m = mask.getContext('2d'); m.fillStyle = m.createPattern(dot, 'repeat'); m.fillRect(0, 0, LW, LH);
    }
    s.clearRect(0, 0, cols, rows); s.fillStyle = '#fff'; s.textAlign = 'center'; s.textBaseline = 'alphabetic';
    const num = n == null ? '– – –' : n.toLocaleString('en-GB'); let fp = rows * 1.16; s.font = anybody(fp, 'expanded'); const nw = s.measureText('1,000').width; if (nw > cols * .93) fp *= cols * .93 / nw; s.font = anybody(fp, 'expanded'); s.fillText(num, cols / 2, rows / 2 + fp * .355);
    const im = s.getImageData(0, 0, cols, rows); for (let i = 3; i < im.data.length; i += 4) { const on = im.data[i] > 105; im.data[i] = 255; im.data[i - 3] = on ? 250 : 22; im.data[i - 2] = on ? 253 : 33; im.data[i - 1] = on ? 255 : 42; } s.putImageData(im, 0, 0);
    l.globalCompositeOperation = 'source-over'; l.imageSmoothingEnabled = false; l.clearRect(0, 0, LW, LH); l.drawImage(small, 0, 0, LW, LH); l.globalCompositeOperation = 'destination-in'; l.drawImage(mask, 0, 0);
    const ox = lx + (lw - LW / res) / 2, oy = ly + (lh - LH / res) / 2; c.drawImage(lit, ox, oy, LW / res, LH / res);
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = .38; c.filter = `blur(${5 * res}px)`; c.drawImage(lit, ox, oy, LW / res, LH / res); c.filter = 'none'; c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    return k;
  };
}

export function tagPicture(text) {
  const px = 44, m = canvas(4, 4).getContext('2d'); m.font = `800 ${px}px Schibsted, sans-serif`; const w = m.measureText(text).width + 40, h = 84, k = canvas(w + 12, h), c = k.getContext('2d');
  c.shadowColor = 'rgba(0,0,0,.7)'; c.shadowBlur = 8; c.fillStyle = '#fff'; c.beginPath(); c.roundRect(6, 5, w, 58, 5); c.moveTo(w / 2 - 9, 62); c.lineTo(w / 2 + 21, 62); c.lineTo(w / 2 + 6, 80); c.fill();
  c.shadowBlur = 0; c.fillStyle = '#0c1c28'; c.font = `800 ${px}px Schibsted, sans-serif`; c.textAlign = 'center'; c.fillText(text, w / 2 + 6, 49); return k;
}

// Height map of the coin's two faces, side by side. Lighter stands higher.
export function coinPicture() {
  const S = 512, k = canvas(S * 2, S), c = k.getContext('2d'); c.fillStyle = '#606060'; c.fillRect(0, 0, S * 2, S);
  [['GETS', 'IT'], ['GOES', 'WITHOUT']].forEach((t, i) => {
    c.save(); c.translate(S * i + S / 2, S / 2); c.strokeStyle = '#e8e8e8'; c.lineWidth = 20; c.beginPath(); c.arc(0, 0, S * .455, 0, 7); c.stroke();
    c.fillStyle = '#d8d8d8'; for (let a = 0; a < 60; a++) { c.save(); c.rotate(a / 60 * Math.PI * 2); c.beginPath(); c.arc(0, -S * .405, 4.6, 0, 7); c.fill(); c.restore(); }
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; t.forEach((x, j) => { let px = 150; c.font = anybody(px, 'normal'); const w = c.measureText(x).width; px = Math.min(150, px * 340 / w); c.font = anybody(px, 'normal'); c.fillText(x, 0, j ? 70 : -58); }); c.restore();
  });
  const o = canvas(S * 2, S), d = o.getContext('2d'); d.filter = 'blur(2.2px)'; d.drawImage(k, 0, 0); return o;
}
