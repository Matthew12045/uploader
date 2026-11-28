// ---------- fx.js : anime grammar + post (all pure functions of time) ----------
const _tmp = {};
function tmpCtx(name, w, h) {
  let c = _tmp[name];
  if (!c || c.canvas.width !== w || c.canvas.height !== h) c = _tmp[name] = mkCtx(w, h);
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.filter = 'none';
  return c;
}

// camera shake on ones. returns [dx, dy, rot]
function shakeAt(fr, amp, seed = 0, rotK = .0006) {
  if (!amp) return [0, 0, 0];
  return [(hash1(fr * 3 + seed) - .5) * 2 * amp, (hash1(fr * 3 + 1 + seed) - .5) * 2 * amp, (hash1(fr * 3 + 2 + seed) - .5) * 2 * amp * rotK];
}

// radial focus lines. changes every `hold` frames (anime "on twos")
function speedRadial(ctx, cx, cy, fr, o = {}) {
  const n = o.n ?? 90, hold = o.hold ?? 2, seed = Math.floor(fr / hold) * 131 + (o.seed || 0), diag = Math.hypot(W, H);
  const r0 = (o.r0 ?? .28) * diag, col = o.color || 'rgba(255,255,255,0.85)', wmax = o.w ?? 9;
  ctx.save(); ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const a = hash1(seed + i * 7) * TAU, rin = r0 * (1 + hash1(seed + i * 11) * .9), rout = diag * (.7 + .4 * hash1(seed + i * 13));
    const w = wmax * (.25 + hash1(seed + i * 17));
    const ca = Math.cos(a), sa = Math.sin(a), nx = -sa, ny = ca;
    ctx.beginPath(); ctx.moveTo(cx + ca * rin, cy + sa * rin);
    ctx.lineTo(cx + ca * rout + nx * w, cy + sa * rout + ny * w); ctx.lineTo(cx + ca * rout - nx * w, cy + sa * rout - ny * w); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
// parallel streaks
function speedParallel(ctx, ang, fr, o = {}) {
  const n = o.n ?? 40, hold = o.hold ?? 1, seed = Math.floor(fr / hold) * 97 + (o.seed || 0), col = o.color || 'rgba(255,255,255,0.5)';
  const diag = Math.hypot(W, H);
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(ang); ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const y = (hash1(seed + i * 5) - .5) * diag, len = diag * (.2 + .6 * hash1(seed + i * 9)), x = (hash1(seed + i * 3) - .5) * diag * 1.2, th = (o.w ?? 3) * (.3 + hash1(seed + i * 19));
    ctx.beginPath(); ctx.moveTo(x - len / 2, y); ctx.lineTo(x + len / 2, y - th); ctx.lineTo(x + len / 2, y + th); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

// drifting motes / fireflies. rect=[x0,y0,x1,y1]
function motes(ctx, t, o = {}) {
  const n = o.n ?? 60, r = o.rect || [0, 0, W, H], seed = o.seed || 1, col = o.color || '#e8ff8a', size = o.size ?? 3, vy = o.vy ?? -10, vx = o.vx ?? 6;
  const gk = o.glowK ?? 1, bl = o.blink ?? 1.2, wob = o.wob ?? 40, par = o.par || [0, 0];
  const w = r[2] - r[0], h = r[3] - r[1];
  for (let i = 0; i < n; i++) {
    const a = hash1(seed * 1000 + i * 3), b = hash1(seed * 1000 + i * 3 + 1), c = hash1(seed * 1000 + i * 3 + 2);
    const sp = .4 + c;
    let x = r[0] + mod(a * w + t * vx * sp + Math.sin(t * (.5 + c) + i) * wob, w + 100) - 50;
    let y = r[1] + mod(b * h + t * vy * sp + Math.cos(t * (.4 + a) + i) * wob * .6, h + 100) - 50;
    x += par[0]; y += par[1];
    const bk = o.steady ? 1 : Math.pow(.5 + .5 * Math.sin(t * bl * (1.5 + c * 2) + i * 5), 2);
    const sz = size * (.5 + c);
    glow(ctx, x, y, sz * 5 * gk, col, .55 * bk * (o.alpha ?? 1));
    disc(ctx, x, y, sz * .5, `rgba(255,255,235,${(.4 + .6 * bk) * (o.alpha ?? 1)})`);
  }
}
// birds (V silhouettes), flock bursting from (x,y)
function birds(ctx, t, o = {}) {
  const n = o.n ?? 24, col = o.color || '#1b1d3a', seed = o.seed || 7;
  ctx.save(); ctx.strokeStyle = col; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const a = hash1(seed + i * 3), b = hash1(seed + i * 3 + 1), c = hash1(seed + i * 3 + 2);
    const ang = (o.dir ?? -1.2) + (a - .5) * (o.spread ?? 1.6), sp = (o.speed ?? 380) * (.5 + c * .8);
    const tt = Math.max(0, t - b * (o.stagger ?? .4));
    const x = o.x + Math.cos(ang) * sp * tt, y = o.y + Math.sin(ang) * sp * tt - 20 * tt * tt * 0;
    const sz = (o.size ?? 26) * (.5 + c) * (1 + tt * .35), fl = Math.sin(t * 14 + i * 3) * .55;
    ctx.lineWidth = Math.max(1.2, sz * .12);
    ctx.beginPath(); ctx.moveTo(x - sz, y - sz * (.2 + fl * .5)); ctx.quadraticCurveTo(x - sz * .4, y - sz * (.35 + fl * .3), x, y); ctx.quadraticCurveTo(x + sz * .4, y - sz * (.35 - fl * .3), x + sz, y - sz * (.2 - fl * .5)); ctx.stroke();
  }
  ctx.restore();
}

function lensFlare(ctx, x, y, k = 1, o = {}) {
  const col = o.color || '#fff0c8';
  glow(ctx, x, y, 420 * k, col, .75);
  glow(ctx, x, y, 140 * k, '#ffffff', .9);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  // anamorphic streak
  const g = ctx.createLinearGradient(x - 900 * k, 0, x + 900 * k, 0);
  g.addColorStop(0, 'rgba(255,230,180,0)'); g.addColorStop(.5, `rgba(255,240,210,${.9 * (o.streak ?? 1)})`); g.addColorStop(1, 'rgba(255,230,180,0)');
  ctx.fillStyle = g; ctx.fillRect(x - 900 * k, y - 3 * k, 1800 * k, 6 * k);
  const g2 = ctx.createLinearGradient(x - 500 * k, 0, x + 500 * k, 0);
  g2.addColorStop(0, 'rgba(120,200,255,0)'); g2.addColorStop(.5, `rgba(140,210,255,${.5 * (o.streak ?? 1)})`); g2.addColorStop(1, 'rgba(120,200,255,0)');
  ctx.fillStyle = g2; ctx.fillRect(x - 500 * k, y - 10 * k, 1000 * k, 20 * k);
  // ghosts toward centre
  const dx = W / 2 - x, dy = H / 2 - y;
  for (const [f, r, c, a] of [[.35, 38, '#ffd27a', .35], [.7, 70, '#7ad8ff', .25], [1.2, 28, '#ff9ad2', .3], [1.6, 90, '#ffe9a8', .18]]) {
    const px = x + dx * f, py = y + dy * f; const gg = ctx.createRadialGradient(px, py, r * .6 * k, px, py, r * k);
    gg.addColorStop(0, rgb(c, 0)); gg.addColorStop(.8, rgb(c, a * (o.ghost ?? 1))); gg.addColorStop(1, rgb(c, 0)); ctx.fillStyle = gg; ctx.fillRect(px - r * k, py - r * k, r * 2 * k, r * 2 * k);
  }
  ctx.restore();
}

// impact frame: threshold the current canvas to ink-on-paper (or inverted)
function impactFrame(ctx, o = {}) {
  const w = ctx.canvas.width, h = ctx.canvas.height, t = tmpCtx('imp', w, h);
  t.drawImage(ctx.canvas, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = `grayscale(1) brightness(${o.level ?? .9}) contrast(${o.contrast ?? 60})${o.invert ? ' invert(1)' : ''}`;
  ctx.drawImage(t.canvas, 0, 0); ctx.filter = 'none';
  if (o.tint) { ctx.globalCompositeOperation = o.invert ? 'screen' : 'multiply'; ctx.fillStyle = o.tint; ctx.fillRect(0, 0, w, h); }
  ctx.restore();
}

function bloom(ctx, k = .3, o = {}) {
  const w = ctx.canvas.width, h = ctx.canvas.height, sw = Math.max(8, w >> 2), sh = Math.max(8, h >> 2), a = tmpCtx('bloom', sw, sh);
  a.filter = `brightness(${o.b ?? .8}) contrast(${o.c ?? 1.7}) blur(${o.blur ?? 5}px) saturate(1.2)`;
  a.drawImage(ctx.canvas, 0, 0, sw, sh); a.filter = 'none';
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = k;
  ctx.imageSmoothingEnabled = true; ctx.drawImage(a.canvas, 0, 0, sw, sh, 0, 0, w, h);
  ctx.restore();
}
function vignette(ctx, k = .5, tint = '0,0,20') {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  const g = ctx.createRadialGradient(w / 2, h / 2, h * .38, w / 2, h / 2, h * 1.0);
  g.addColorStop(0, `rgba(${tint},0)`); g.addColorStop(1, `rgba(${tint},${k})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); ctx.restore();
}
function filmGrain(ctx, fr, k = .06) {
  const w = ctx.canvas.width, h = ctx.canvas.height, tiles = grainTiles(), tile = tiles[fr % 4];
  const ox = Math.floor(hash1(fr * 5) * 512), oy = Math.floor(hash1(fr * 5 + 1) * 512);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = k * .62;
  const pat = ctx.createPattern(tile, 'repeat'); ctx.translate(-ox, -oy); ctx.fillStyle = pat; ctx.fillRect(0, 0, w + 512, h + 512);
  ctx.restore();
}
// chromatic split of whole frame (use sparingly)
function chroma(ctx, px) {
  if (px < .5) return;
  const w = ctx.canvas.width, h = ctx.canvas.height, t = tmpCtx('chr', w, h);
  t.drawImage(ctx.canvas, 0, 0);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.globalCompositeOperation = 'lighter'; // black base, then re-add the three shifted channels
  const ch = (col, dx) => {
    const c2 = tmpCtx('chr2', w, h); c2.drawImage(t.canvas, 0, 0); c2.globalCompositeOperation = 'multiply'; c2.fillStyle = col; c2.fillRect(0, 0, w, h);
    ctx.drawImage(c2.canvas, dx, 0);
  };
  ch('#ff0000', -px); ch('#00ff00', 0); ch('#0000ff', px);
  ctx.restore();
}
function letterbox(ctx, k) { // k = bar height in px (logical)
  if (k <= 0) return; ctx.save(); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, k); ctx.fillRect(0, H - k, W, k); ctx.restore();
}

// ---- the seam: a tear of light in the sky ----
function seamPoly(x, yTop, yBot, wmax, t, jag = 1) {
  const n = 40, L = [], R = [];
  for (let i = 0; i <= n; i++) {
    const q = i / n, y = lerp(yTop, yBot, q), env = Math.pow(Math.sin(q * Math.PI), jag > 1.5 ? .3 : .7);
    const j = (vnoise1(q * 9 + 3.1) * .5 + vnoise1(q * 23 + 7) * .25) * wmax * .6 * jag;
    const wL = wmax * env * (.5 + .5 * Math.abs(vnoise1(q * 6 + 11))) , wR = wmax * env * (.5 + .5 * Math.abs(vnoise1(q * 6 + 21)));
    L.push([x + j - wL, y]); R.push([x + j + wR, y]);
  }
  return L.concat(R.reverse());
}
function drawSeam(ctx, x, yTop, yBot, o = {}) {
  const wmax = o.w ?? 40, t = o.t || 0, gk = o.glowK ?? 1, pal = MIND_PAL.day;
  const poly = seamPoly(x, yTop, yBot, wmax, t, o.jag ?? 1);
  // glow around
  glow(ctx, x, (yTop + yBot) / 2, Math.max(260, (yBot - yTop) * .55) * gk, pal.glow, .5 * gk);
  // rays
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < (o.rays ?? 26); i++) {
    const a = hash1(i * 7 + 1), y = lerp(yTop, yBot, a), dir = i % 2 ? 1 : -1, len = (180 + 900 * hash1(i * 3 + 2)) * gk, th = 3 + 16 * hash1(i * 5);
    const g = ctx.createLinearGradient(x, 0, x + dir * len, 0); g.addColorStop(0, 'rgba(255,240,200,.35)'); g.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y - th * .3); ctx.lineTo(x + dir * len, y - th * 3 * (hash1(i) - .3)); ctx.lineTo(x + dir * len, y + th); ctx.lineTo(x, y + th * .3); ctx.fill();
  }
  ctx.restore();
  // dark ink edge (cracked paper look)
  ctx.save();
  ctx.beginPath(); polyPath(ctx, poly, true); ctx.lineWidth = Math.max(2, wmax * .25 + 2); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.stroke();
  if (o.void) { const cy = (yTop + yBot) / 2, g0 = ctx.createRadialGradient(x, cy, 10, x, cy, Math.max(600, wmax * 5)); g0.addColorStop(0, '#fff4cd'); g0.addColorStop(.3, '#e8a05a'); g0.addColorStop(.7, '#2a2a6a'); g0.addColorStop(1, '#0a0c24'); ctx.fillStyle = g0; } else ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.save(); ctx.clip();
  if (o.inside) o.inside(ctx);
  const gg = ctx.createLinearGradient(x - wmax, 0, x + wmax, 0); gg.addColorStop(0, 'rgba(255,214,140,.9)'); gg.addColorStop(.5, 'rgba(255,255,255,1)'); gg.addColorStop(1, 'rgba(255,214,150,.9)');
  ctx.globalAlpha = o.void ? 0 : (o.innerA ?? .55); ctx.fillStyle = gg; ctx.fillRect(x - wmax * 2, yTop, wmax * 4, yBot - yTop);
  ctx.restore(); ctx.restore();
  // hairline cracks off the main seam
  ctx.save(); ctx.strokeStyle = INK; ctx.lineCap = 'round';
  for (let i = 0; i < (o.cracks ?? 10); i++) {
    const q = hash1(i * 13 + 5), y0 = lerp(yTop, yBot, q), dir = i % 2 ? 1 : -1, len = (40 + 220 * hash1(i * 19 + 3)) * (o.crackK ?? 1);
    const pts = [[x + dir * wmax * .6, y0]]; let px = x + dir * wmax * .6, py = y0;
    for (let k = 0; k < 4; k++) { px += dir * len / 4 * (.5 + hash1(i * 31 + k)); py += (hash1(i * 37 + k) - .5) * len * .5; pts.push([px, py]); }
    taper(ctx, pts, 3.5, INK, { a: .05, b: .8, w0: 1, w1: 0 });
  }
  ctx.restore();
}

// sky shards: draws `drawFn` inside N radial triangles pushed outward by k px
function skyShards(ctx, cx, cy, k, drawFn, o = {}) {
  const n = o.n ?? 22, diag = Math.hypot(W, H) * 1.2, rot = o.rot ?? 0;
  for (let i = 0; i < n; i++) {
    const a0 = rot + i / n * TAU, a1 = rot + (i + 1) / n * TAU, am = (a0 + a1) / 2;
    const rr = (hash1(i * 7 + 2) - .3) * k, ang = (hash1(i * 5 + 1) - .5) * k * .0016;
    ctx.save();
    ctx.translate(cx + Math.cos(am) * rr, cy + Math.sin(am) * rr); ctx.rotate(ang);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a0) * diag, Math.sin(a0) * diag); ctx.lineTo(Math.cos(a1) * diag, Math.sin(a1) * diag); ctx.closePath(); ctx.clip();
    ctx.translate(-cx, -cy); drawFn(ctx);
    ctx.restore();
    // ink edge on shard
    if (k > 4) { ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(am) * rr, cy + Math.sin(am) * rr); ctx.lineTo(cx + Math.cos(a0) * diag * .2 + Math.cos(am) * rr, cy + Math.sin(a0) * diag * .2 + Math.sin(am) * rr); ctx.stroke(); ctx.restore(); }
  }
}

// ---- HUD (thin sci-fi anime UI in stroke font) ----
function hudCorners(ctx, m = 60, len = 40, col = 'rgba(210,240,255,.8)', lw = 2) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
  for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { ctx.moveTo(x + sx * len, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * len); }
  ctx.stroke(); ctx.restore();
}
function hudLabel(ctx, str, x, y, size, o = {}) {
  drawText(ctx, str, x, y, size, { w: o.w ?? .09, color: o.color || 'rgba(215,240,255,.92)', track: .22, align: o.align, progress: o.progress, glow: o.glow ? { color: o.glow, r: 8 } : null, alpha: o.alpha });
}
