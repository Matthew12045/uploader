// ---------- paint.js : hand-painted sky plates, cel cumulus, paper/gouache texture ----------
const SKYPAL = {
  gold: {
    stops: [[0, '#16306f'], [.28, '#2f5aa8'], [.52, '#6e9fd6'], [.7, '#c9c6d8'], [.82, '#ffd6a4'], [.92, '#ffb274'], [1, '#ff9a62']],
    sun: [.3, .86, '#fff2c4'], glow: '#ffbf80',
    cloud: { light: '#ffe4b8', base: '#f6b9a2', shade: '#a487b8', deep: '#55579a' }, Ld: [-.8, .5], cirrus: '#ffd9b8'
  },
  dread: {
    stops: [[0, '#070f22'], [.3, '#0f2a45'], [.55, '#1b4a62'], [.74, '#3a6f7c'], [.86, '#c98a5e'], [.93, '#f08d54'], [1, '#d4623a']],
    sun: [.5, .9, '#ffb070'], glow: '#ff9a55',
    cloud: { light: '#f59a62', base: '#46708b', shade: '#243f63', deep: '#0f1c38' }, Ld: [-.35, .8], cirrus: '#79b4c0'
  },
  white: {
    stops: [[0, '#d9ecff'], [.3, '#fff6dc'], [.55, '#ffeab8'], [.75, '#ffe0a0'], [.9, '#ffd08a'], [1, '#ffc27a']],
    sun: [.5, .55, '#ffffff'], glow: '#fff3c8',
    cloud: { light: '#ffffff', base: '#fff3d6', shade: '#ffd9a8', deep: '#f2b88a' }, Ld: [0, 1], cirrus: '#ffffff'
  },
  dawn: {
    stops: [[0, '#4c6cb8'], [.3, '#7f93d2'], [.52, '#cfa4d6'], [.7, '#ffb8b4'], [.84, '#ffd6a8'], [.94, '#ffe8b0'], [1, '#fff1c4']],
    sun: [.62, .88, '#fff6d0'], glow: '#ffe0a0',
    cloud: { light: '#fff6d8', base: '#ffcbb8', shade: '#c995bc', deep: '#7d70ac' }, Ld: [.7, .65], cirrus: '#ffe9d8'
  },
  hush: { // the quiet after: deep twilight, pearl clouds
    stops: [[0, '#141f55'], [.3, '#2c3c80'], [.55, '#5d5aa0'], [.75, '#a888b8'], [.9, '#f0c4b8'], [1, '#ffe2bc']],
    sun: [.5, .75, '#fff4d8'], glow: '#ffd8b0',
    cloud: { light: '#fff0d8', base: '#dcb4cc', shade: '#7c6cac', deep: '#3a407c' }, Ld: [.2, .9], cirrus: '#e8d8f0'
  },
};

const SKY_W = 2560, SKY_H = 2200, SKY_HZ = 1850;
const _skyCache = {};

function paintCumulus(ctx, cx, cy, s, rnd, cl, Ld, o = {}) {
  const n = o.n || 13, flat = o.flat ?? 1, blobs = [];
  // main body: a dome of overlapping puffs, bigger in the middle
  for (let i = 0; i < n; i++) {
    const u = (i / (n - 1)) * 2 - 1;
    const dome = Math.pow(Math.max(0, Math.cos(u * 1.25)), 1.0);
    const r = s * (.2 + .26 * rnd()) * (.55 + .6 * dome);
    const bx = cx + u * s * 1.05 + (rnd() - .5) * s * .12;
    const by = cy - r * (.55 + .5 * rnd()) * flat - dome * s * .25 * rnd() * flat;
    blobs.push([bx, by, r]);
  }
  const top = Math.floor(n * .8);
  for (let i = 0; i < top; i++) { // towers
    const u = (rnd() * 2 - 1) * .75, dome = Math.max(0, Math.cos(u * 1.25));
    const r = s * (.14 + .22 * rnd()) * (.5 + .7 * dome);
    blobs.push([cx + u * s * .85, cy - s * (.3 + .55 * rnd()) * dome * flat - r * .6, r]);
  }
  blobs.sort((a, b) => (a[1] - a[2] * .3) - (b[1] - b[2] * .3)); // top puffs first, lower puffs overlap them
  const sq = .78 + .12 * flat;
  for (const b of blobs) {
    const dx = (b[0] - cx) / s, dy = (b[1] - cy) / s;
    const nl = Math.hypot(dx, dy) || 1;
    let f = ((dx / nl) * Ld[0] + (dy / nl) * Ld[1]) * .5 + .5; // how much this puff faces the light
    f = clamp(f * 1.05 + (dy < -.3 ? .0 : 0), 0, 1);
    const r = b[2];
    const drawE = (col, ox, oy) => { ctx.beginPath(); ctx.ellipse(b[0] + ox, b[1] + oy, r, r * sq, 0, 0, TAU); ctx.fillStyle = col; ctx.fill(); };
    ctx.save(); ctx.beginPath(); ctx.ellipse(b[0], b[1], r, r * sq, 0, 0, TAU); ctx.clip();
    drawE(f < .35 ? cl.deep : cl.shade, 0, 0);
    drawE(f < .35 ? cl.shade : cl.base, Ld[0] * r * .34, Ld[1] * r * .34 * sq);
    if (f > .45) drawE(cl.light, Ld[0] * r * .78, Ld[1] * r * .78 * sq);
    ctx.restore();
  }
}

function skyPlate(name) {
  if (_skyCache[name]) return _skyCache[name];
  const pal = SKYPAL[name], cx = mkCtx(SKY_W, SKY_H), w = SKY_W, h = SKY_H, rnd = mulberry32(name.split('').reduce((a, c) => a * 31 + c.charCodeAt(0), 7));
  const g = cx.createLinearGradient(0, 0, 0, SKY_HZ + 160);
  for (const [p, c] of pal.stops) g.addColorStop(clamp(p, 0, 1), c);
  cx.fillStyle = g; cx.fillRect(0, 0, w, h);
  // sun / horizon glow
  const sx = pal.sun[0] * w, sy = SKY_HZ - (1 - (pal.sun[1])) * 900;
  glow(cx, sx, sy, 1400, pal.glow, .55, 'screen');
  glow(cx, sx, sy, 520, pal.sun[2], .9, 'screen');
  // cirrus streaks high up
  cx.save();
  for (let i = 0; i < 30; i++) {
    const y = 120 + rnd() * 900, x = rnd() * w, len = 300 + rnd() * 900, th = 4 + rnd() * 12;
    const pts = [[x, y], [x + len * .5, y - len * .06 * (rnd() - .3)], [x + len, y + len * .03]];
    taper(cx, catmull(pts, false, 10), th, rgb(pal.cirrus, .12 + rnd() * .2), { a: .35, b: .5, w0: .05 });
  }
  cx.restore();
  // clouds: far -> near
  const bands = [
    { y0: 1640, y1: 1820, n: 22, s0: 50, s1: 110, flat: .45, tone: .0 },
    { y0: 1380, y1: 1700, n: 14, s0: 110, s1: 200, flat: .75, tone: .35 },
    { y0: 900, y1: 1500, n: 9, s0: 200, s1: 340, flat: 1, tone: .7 },
    { y0: 500, y1: 1100, n: 5, s0: 280, s1: 440, flat: 1, tone: 1 },
  ];
  for (const b of bands) {
    for (let i = 0; i < b.n; i++) {
      const s = lerp(b.s0, b.s1, rnd()), x = (i + rnd() * .9) / b.n * (w + 400) - 200, y = lerp(b.y0, b.y1, rnd());
      // atmospheric perspective: far clouds mix toward horizon glow colour
      const hz = 1 - b.tone;
      const cl = {
        light: mixs(pal.cloud.light, pal.glow, hz * .35), base: mixs(pal.cloud.base, pal.stops[4][1], hz * .45),
        shade: mixs(pal.cloud.shade, pal.stops[3][1], hz * .55), deep: mixs(pal.cloud.deep, pal.stops[3][1], hz * .6)
      };
      paintCumulus(cx, x, y, s, rnd, cl, pal.Ld, { n: 10 + (rnd() * 6 | 0), flat: b.flat });
    }
  }
  // soft horizon haze over the far band
  const hg = cx.createLinearGradient(0, SKY_HZ - 260, 0, SKY_HZ + 60);
  hg.addColorStop(0, rgb(pal.stops[4][1], 0)); hg.addColorStop(1, rgb(pal.stops[5][1], .55));
  cx.fillStyle = hg; cx.fillRect(0, SKY_HZ - 260, w, 400);
  paintTexture(cx, w, h, rnd, 1);
  return _skyCache[name] = { cv: cx.canvas, hz: SKY_HZ, w, h, pal };
}

// gouache / paper texture: soft dabs + dry-brush streaks + fine tooth
function paintTexture(cx, w, h, rnd, k = 1) {
  cx.save();
  for (let i = 0; i < 900 * k; i++) {
    const x = rnd() * w, y = rnd() * h, r = 14 + rnd() * 60, dark = rnd() < .5;
    cx.fillStyle = dark ? 'rgba(20,10,40,0.02)' : 'rgba(255,240,220,0.025)';
    cx.save(); cx.translate(x, y); cx.rotate(-.25 + (rnd() - .5) * .3); cx.scale(3 + rnd() * 4, 1);
    cx.beginPath(); cx.arc(0, 0, r, 0, TAU); cx.fill(); cx.restore();
  }
  for (let i = 0; i < 520 * k; i++) { // dry-brush streaks
    const x = rnd() * w, y = rnd() * h, l = 80 + rnd() * 260;
    cx.strokeStyle = rnd() < .5 ? 'rgba(255,245,230,0.03)' : 'rgba(30,20,60,0.025)';
    cx.lineWidth = .8 + rnd() * 2.2; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + l, y - l * .05); cx.stroke();
  }
  cx.restore();
  // fine tooth
  const tile = _noiseTile();
  cx.save(); cx.globalCompositeOperation = 'soft-light'; cx.globalAlpha = .5;
  const pat = cx.createPattern(tile, 'repeat'); cx.fillStyle = pat; cx.fillRect(0, 0, w, h); cx.restore();
}
let _nt = null;
function _noiseTile() {
  if (_nt) return _nt;
  const c = mkCtx(256, 256, true), id = c.createImageData(256, 256), r = mulberry32(99);
  for (let i = 0; i < 256 * 256; i++) { const v = 128 + (r() - .5) * 120 + (r() - .5) * 60; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
  c.putImageData(id, 0, 0); return _nt = c.canvas;
}

// draw a sky plate onto the main ctx. cam: {x,y} = plate coordinate shown at screen centre; z = zoom
function drawSky(ctx, name, cam = {}, o = {}) {
  const P = skyPlate(name), z = cam.z ?? 1;
  const cxp = cam.x ?? P.w / 2, cyp = cam.y ?? (P.hz - 300);
  ctx.save();
  ctx.translate(W / 2, H / 2); if (cam.rot) ctx.rotate(cam.rot); ctx.scale(z, z); ctx.translate(-cxp, -cyp);
  ctx.drawImage(P.cv, 0, 0);
  ctx.restore();
  return { hzScreen: (P.hz - cyp) * z + H / 2, P };
}
// plate point -> screen
function skyToScreen(P, cam, x, y) { const z = cam.z ?? 1; return [(x - (cam.x ?? P.w / 2)) * z + W / 2, (y - (cam.y ?? (P.hz - 300))) * z + H / 2]; }

// film grain
let _grain = null;
function grainTiles() {
  if (_grain) return _grain;
  _grain = [];
  for (let k = 0; k < 4; k++) {
    const c = mkCtx(512, 512, true), id = c.createImageData(512, 512), r = mulberry32(1234 + k * 77);
    for (let i = 0; i < 512 * 512; i++) { const v = 128 + (r() + r() + r() - 1.5) * 90; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = 255; }
    c.putImageData(id, 0, 0); _grain.push(c.canvas);
  }
  return _grain;
}
