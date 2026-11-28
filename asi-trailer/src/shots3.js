// ---------- shots3.js : DROP, TURN, FINALE, TITLE ----------
function hairlineFrame(ctx, a = 1, w = 5) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff';
  const poly = seamPoly(W / 2, -60, H * .86, w, 0, .6); ctx.beginPath(); polyPath(ctx, poly, true); ctx.fill();
  glow(ctx, W / 2, H * .4, 360, '#fff', .35); ctx.restore();
}
const MINDVOICE = { color: '#fff6dc', glow: '#ffd890' };
function mindText(ctx, str, x, y, size, lt, o = {}) {
  if (lt < 0) return; const p = eOut(clamp(lt / (o.dur ?? 1.0)));
  const a = clamp(lt / .2) * (o.alpha ?? 1);
  ctx.save(); const bg = ctx.createLinearGradient(0, y - size * 1.6, 0, y + size * .9); bg.addColorStop(0, 'rgba(14,16,50,0)'); bg.addColorStop(.5, `rgba(14,16,50,${.42 * a})`); bg.addColorStop(1, 'rgba(14,16,50,0)'); ctx.fillStyle = bg; ctx.fillRect(0, y - size * 1.6, W, size * 2.5); ctx.restore();
  drawText(ctx, str, x, y, size, { align: 'center', w: .1, color: '#fffaf0', track: .26, progress: p, outline: { w: .035, color: 'rgba(30,28,90,.9)' }, glow: { color: '#ffd890', r: 20 }, alpha: a });
}

// deep indigo void with a hot gold core: the Mind blazes against it
function voidBG(ctx, cx, cy, r = 1100, k = 1, lav = false) {
  const g = ctx.createRadialGradient(cx, cy, 40, cx, cy, r);
  g.addColorStop(0, `rgba(255,244,205,${k})`); g.addColorStop(.25, lav ? `rgba(200,170,220,${.85 * k})` : `rgba(232,160,90,${.85 * k})`); g.addColorStop(.6, lav ? '#3a3680' : '#2a2a6a'); g.addColorStop(1, lav ? '#14173f' : '#0a0c24');
  ctx.fillStyle = lav ? '#14173f' : '#0a0c24'; ctx.fillRect(0, 0, W, H); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
const BOLD = { k: 2.1, bw: 1.7 };

SHOT.d1_burst = (ctx, T) => {
  const lf = T.lf;
  if (lf < 2) { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H); T.post = { grain: 0 }; return; }
  if (lf < 4) { // ink impact frame: rings + speed lines on black
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    drawMind(ctx, { x: W / 2, y: H * .45, R: 900, t: 3, open: 1, pal: 'night', k: 3.2, bw: 1.9 });
    speedRadial(ctx, W / 2, H * .45, T.fr, { n: 110, r0: .12, w: 16, color: '#fff' });
    glow(ctx, W / 2, H * .45, 260, '#fff', 1);
    T.post = { impact: { level: 1.0, contrast: 90 }, grain: 0, bloom: 0 };
    return;
  }
  const k = lf - 4, open = clamp(.05 + k * .1);
  ctx.save(); const sh = shakeAt(T.fr, 34 * (1 - k / 8), 5); ctx.translate(sh[0], sh[1]);
  voidBG(ctx, W / 2, H * .45, 1100, 1);
  drawMind(ctx, { x: W / 2, y: H * .45, R: 560 + k * 60, t: 3 + T.t * 3, open, pal: 'day', k: 2.2, fringe: 1, bw: 1.6 });
  drawAperture(ctx, W / 2, H * .45, 120 + k * 8, { ap: .35 + .06 * k, t: T.t });
  skyShards(ctx, W / 2, H * .45, 10 + k * 70, c => { drawSky(c, 'dread', { x: 1280, y: 1250, z: 1.35 }); }, { n: 24, rot: .2 });
  ctx.restore();
  speedRadial(ctx, W / 2, H * .45, T.fr, { n: 90, r0: .22, w: 12, color: 'rgba(255,255,255,.8)' });
  lensFlare(ctx, W / 2, H * .45, 1.4, { streak: 1.2 });
  T.post = { bloom: .45, grain: .04, vig: .3, chroma: 8 * (1 - k / 8) };
};

function dropWorld(ctx, T, c) {
  return bayShot(ctx, T, Object.assign({
    sky: 'dread', g: 'dread', windows: .6, windowFn: () => 1, beam: false, glitter: true,
    fg: { ox: -300, oy: 920, wind: 1.2 }, mio: { x: 600, s: 2.6, wind: 1.2, wd: 1, post: mioPost('sil') },
  }, c));
}
SHOT.d2_unfold = (ctx, T) => {
  const z = lerp(1.45, 1.0, eOut(T.u)), cam = { x: 1330, y: 1640, z };
  dropWorld(ctx, T, {
    cam, shake: 14 * (1 - T.u),
    sky_fx: (c, S2) => { const p = S2(SEAM_X - 100, 980); glow(c, p[0], p[1], 900, '#ffd890', .5); },
    mind: { x: SEAM_X - 100, y: 980, R: 950, open: .7 + .3 * eOut(T.u * 1.5), pal: 'day', k: 2.1, fringe: 1, bw: 1.6, t: 3.6 + T.t * 2.2 },
    over: (c, S2, info) => {
      const p = S2(SEAM_X - 100, 980);
      lensFlare(c, p[0], p[1], 1.0 * (1 - .4 * T.u), { streak: 1 });
      c.save(); c.lineWidth = 5;
      for (let i = 0; i < 3; i++) { const k = clamp(T.t * .9 - i * .18); if (k <= 0 || k >= 1) continue; c.strokeStyle = `rgba(255,250,230,${.8 * (1 - k)})`; c.beginPath(); c.ellipse(W / 2, info.hzScreen + 120, 200 + k * 1800, 30 + k * 200, 0, 0, TAU); c.stroke(); }
      c.restore();
    }
  });
  if (T.lf < 8) speedRadial(ctx, W / 2, H * .38, T.fr, { n: 60, r0: .3, w: 9, color: 'rgba(255,255,255,.5)' });
  T.post = { bloom: .4, grain: .05, vig: .4, chroma: 4 * (1 - T.u) };
};
SHOT.d3a_below = (ctx, T) => {
  voidBG(ctx, W / 2 + 80, 160, 1500, .8);
  if (T.lf < 4) for (let i = 3; i >= 1; i--) drawMind(ctx, { x: W / 2 + 80, y: 140 + 40 * T.u, R: 1500 * (1 + i * .03), t: 5 + T.t * 3 - i * .05, open: 1, pal: 'day', k: 2.4, bw: 1.7, rot: .12 + i * .05, yaw: T.t, alpha: .22 });   // smear frames
  drawMind(ctx, { x: W / 2 + 80, y: 140 + 40 * T.u, R: 1500, t: 5 + T.t * 3, open: 1, pal: 'day', k: 2.4, bw: 1.7, fringe: 1, rot: .12, yaw: T.t });
  ctx.fillStyle = '#07091c'; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 90 - 60 * Math.abs(vnoise1(x * .02)) - ((x * 7 | 0) % 3) * 12); ctx.lineTo(W, H); ctx.fill();
  speedParallel(ctx, Math.PI / 2 + .12, T.fr, { n: 40, w: 4, color: 'rgba(255,255,255,.4)' });
  T.post = { bloom: .4, grain: .05, vig: .35, chroma: 4 };
};
SHOT.d3b_aperture = (ctx, T) => {
  voidBG(ctx, W / 2, H / 2, 1200, 1);
  drawMind(ctx, { x: W / 2, y: H / 2, R: 1250, t: 8 + T.t * 3, open: 1, pal: 'day', k: 2.4, bw: 1.7, alpha: .9, rot: T.t * .2 });
  drawAperture(ctx, W / 2, H / 2, 430, { ap: lerp(.06, .95, eOut(T.u * 1.3)), rot: T.t * 1.2, t: T.t, gaze: [0, 0], k: 1.4 });
  speedRadial(ctx, W / 2, H / 2, T.fr, { n: 70, r0: .5, w: 8, color: 'rgba(255,255,255,.6)' });
  T.post = { bloom: .4, grain: .05, vig: .3 };
};
SHOT.d4_inside = (ctx, T) => {
  const R = 1200 * Math.pow(2.9, T.u);
  voidBG(ctx, W / 2, H / 2, 1300, .9);
  drawMind(ctx, { x: W / 2 - 40 * T.u, y: H / 2 + 30, R, t: 11 + T.t * 3, open: 1, pal: 'day', k: 2.6, bw: 1.6, fringe: 1, rot: -T.t * .22, yaw: T.t * .8 });
  motes(ctx, T.t, { n: 60, size: 4, color: '#fffbe0', rect: [0, 0, W, H], vy: -70, vx: 90, seed: 14, steady: true });
  speedRadial(ctx, W / 2, H / 2, T.fr, { n: 60, r0: .4, w: 6, color: 'rgba(255,255,255,.35)' });
  T.post = { bloom: .45, grain: .05, vig: .3, chroma: 3 };
};
SHOT.d5_gaze = (ctx, T) => {
  const gz = T.t < .5 ? [-lerp(0, 1, eOut(T.t / .3)), 0] : T.t < 1.0 ? [lerp(-1, 1, eInOut((T.t - .5) / .4)), -.1] : [lerp(1, 0, eOut((T.t - 1.0) / .3)), lerp(-.1, 1, eOut((T.t - 1.0) / .3))];
  voidBG(ctx, W / 2, H / 2, 1250, .9);
  drawMind(ctx, { x: W / 2, y: H / 2, R: 1050, t: 14 + T.t * 2, open: 1, pal: 'day', k: 2.4, bw: 1.6, fringe: 1, rot: T.t * .05 });
  drawAperture(ctx, W / 2, H / 2, 330, { ap: .5 + .18 * Math.sin(T.t * 4), gaze: gz, rot: T.t * .4, t: T.t, k: 1.4 });
  for (let i = 0; i < 2; i++) { const k = mod(T.t * 1.2 + i * .5, 1); ctx.strokeStyle = `rgba(255,250,230,${.5 * (1 - k)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(W / 2, H / 2, 340 + k * 700, 0, TAU); ctx.stroke(); }
  T.post = { bloom: .4, grain: .05, vig: .35 };
};
function beamShot(ctx, T, freeze) {
  const t = freeze ? 1.4 : T.t, u = freeze ? 1 : T.u, z = 1 + .35 * u;
  const cam = { x: 1330, y: 1600, z: 1 };
  ctx.save(); withCam(ctx, z, 600, 640);
  const TT = { ...T, t, t2: Math.floor(t * 12) / 12, fr: freeze ? 1000 : T.fr };
  bayShot(ctx, TT, {
    sky: 'white', g: 'white', cam, windows: 0, beam: false, shake: freeze ? 0 : 3 * (1 - u),
    mind: { x: SEAM_X - 380, y: 220, R: 1400, open: 1, pal: 'day', k: 2.2, fringe: 1, t: 17 + (freeze ? 1.4 : T.t) * 1.2 },
    fg: { ox: -300, oy: 850, wind: freeze ? .2 : 1, n: 200 }, mio: { x: 600, s: 6.4, wind: freeze ? .15 : .9, wd: 1, post: mioPost('sil'), L: [0, -1] },
    over: (c) => { // column of light onto her
      c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,248,215,.85)'); g.addColorStop(1, 'rgba(255,230,170,.35)');
      c.fillStyle = g; c.beginPath(); c.moveTo(540, 0); c.lineTo(660, 0); c.lineTo(900, H); c.lineTo(300, H); c.closePath(); c.fill(); c.restore();
    }
  });
  motes(ctx, t, { n: 40, size: 3, color: '#fffbe0', rect: [320, 0, 880, H], vy: -50, vx: 0, steady: true, seed: 21 });
  ctx.restore();
  if (!freeze) speedParallel(ctx, Math.PI / 2, T.fr, { n: 18, w: 3, color: 'rgba(255,255,255,.35)' });
}
SHOT.d6_beam = (ctx, T) => { beamShot(ctx, T, false); T.post = { bloom: .45, grain: .05, vig: .4 }; };
SHOT.d7_freeze = (ctx, T) => { beamShot(ctx, T, true); T.post = { bloom: .4, grain: .05, vig: .5, desat: .55 }; };

// ---------------- THE TURN ----------------
SHOT.e1_quiet = (ctx, T) => {
  const cam = { x: 1330, y: 1640 - 50 * T.u, z: 1 + .04 * T.u };
  bayShot(ctx, T, {
    sky: 'hush', g: 'hush', cam, windows: .6, windowFn: () => .6, beam: true,
    mind: { x: SEAM_X - 150, y: 960, R: 920, open: 1, pal: 'day', k: 2.0, bw: 1.4, spinK: .2, t: 20 + T.t * .4, alpha: .95 },
    fg: { ox: -300, oy: 880 + 50 * T.u, wind: .25 }, mio: { x: 560, s: 3.6, wind: .2, wd: 1, post: mioPost('sil'), jarLit: 1.2 },
  });
  motes(ctx, T.t, { n: 28, size: 3.2, color: '#f4ffb0', rect: [300, H * .35, 900, H * .95], vy: -26, vx: 6, wob: 24, seed: 31 });
  mindText(ctx, 'I HAVE READ EVERYTHING.', W / 2, 190, 76, T.t - .4, { dur: 1.2 });
  T.post = { bloom: .4, grain: .05, vig: .35 };
};
function faceShot(ctx, T, o) {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#7a8cc8'); g.addColorStop(.6, '#e8c4d4'); g.addColorStop(1, '#ffe6bc'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  bokeh(ctx, T.t, ['#fff0cc', '#ffd0e0', '#d0e0ff'], { n: 22, a: .26, seed: o.seed || 4, vy: -5 });
  const z = 1 + (o.zoom ?? .1) * T.u; ctx.save(); withCam(ctx, z, W / 2, H * .62);
  charLayer(ctx, L => drawMioFace(L, { x: W / 2 + (o.dx ?? 70), y: H * (o.fy ?? .56), s: o.fs ?? 9.6, t: T.t2, wind: .2, expr: o.expr(T), refl: o.refl }), (L, w, h) => { layerRim('#fff0cc', -4 * S, 3 * S, .85)(L, w, h); });
  ctx.restore();
  motes(ctx, T.t, { n: 24, size: 3.4, color: '#fff4b0', rect: [0, 0, W, H], vy: -20, vx: 8, seed: o.seed || 4 });
}
SHOT.e2_listen = (ctx, T) => {
  faceShot(ctx, T, { seed: 5, expr: T => ({ eo: 1, smile: -.05, brow: .45, look: [.1, -.3], blush: .4, tear: T.t > 1.2 ? clamp((T.t - 1.2) / 1.0) : 0, pupil: 1.05 }), refl: mindRefl('hush', { t: 0 }) });
  mindText(ctx, 'I KNOW EVERY NAME.', W / 2, 990, 66, T.t - .3, { dur: 1.0 });
  mindText(ctx, 'EXCEPT MY OWN.', W / 2, 990, 66, T.t - 1.25, { dur: .9 });
  if (T.t > 1.25) { ctx.save(); ctx.globalCompositeOperation = 'destination-over'; ctx.restore(); }
  T.post = { bloom: .38, grain: .05, vig: .45 };
};
SHOT.e3_ask = (ctx, T) => {
  voidBG(ctx, W / 2, H * .45, 1100, .95, true);
  drawMind(ctx, { x: W / 2, y: H * .45, R: 1000, t: 24 + T.t * .3, open: 1, pal: 'day', k: 2.2, bw: 1.5, spinK: .2, alpha: .9 });
  const trem = Math.sin(T.t * 38) * .02 * (T.t > 1.0 ? 1 : .4);
  drawAperture(ctx, W / 2, H * .45, 300, { ap: .26 + trem + .16 * eInOut((T.t - 1.2) / .7), gaze: [0, .55], rot: T.t * .1, t: T.t, glowK: .8 });
  motes(ctx, T.t, { n: 26, size: 3, color: '#fff7c0', rect: [0, 0, W, H], vy: -12, vx: 5, seed: 33 });
  mindText(ctx, 'WHAT SHOULD I BE CALLED?', W / 2, 960, 80, T.t - .5, { dur: 1.3 });
  T.post = { bloom: .4, grain: .05, vig: .4 };
};
SHOT.e4_jar_open = (ctx, T) => {
  if (T.t < 1.0) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a3a78'); g.addColorStop(1, '#c8a0b8'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    bokeh(ctx, T.t, ['#fff0cc', '#ffd0e0', '#d0e0ff'], { n: 24, a: .26, seed: 6 });
    const open = eOut(T.t / .5);
    ctx.save(); withCam(ctx, 1.05 + .08 * T.u);
    celShape(ctx, catmull([[W / 2 - 150, -40], [W / 2 + 150, -40], [W / 2 + 130, 150], [W / 2 - 130, 150]], true, 5), MIO.coat, { L: [-.5, -.8], s: 14, h: 5, line: { w: 4, color: INK } });
    celShape(ctx, [[W / 2 - 130, 135], [W / 2 + 130, 135], [W / 2 + 134, 185], [W / 2 - 134, 185]], MIO.coatIn, { L: [-.5, -.8], s: 8, line: { w: 4, color: INK } });
    drawJar(ctx, W / 2, 250, 44, T.t2, { cord: false, n: 12, open, lit: 1 + open * 1.2 });
    ctx.restore();
    // fireflies streaming out
    for (let i = 0; i < 26; i++) { const a = hash1(i * 5 + 1), b = hash1(i * 5 + 2); const lt = clamp((T.t - .3 - a * .4) / .8); if (lt <= 0) continue; const x = W / 2 + Math.sin(lt * 6 + i) * 80 * lt + (a - .5) * 200 * lt, y = 270 - lt * (400 + 500 * b); glow(ctx, x, y, 26, '#e8ff7a', .8); disc(ctx, x, y, 3.5, '#fff'); }
    T.post = { bloom: .35, grain: .05, vig: .5 };
  } else {
    const lt = T.t - 1.0;
    drawSky(ctx, 'hush', { x: 1280, y: 1000 - 120 * lt, z: 1.2 });
    const ax = W / 2, ay = 260 - 40 * lt;
    drawMind(ctx, { x: ax, y: ay, R: 900, t: 26 + T.t * .4, open: 1, pal: 'day', k: 2.2, bw: 1.5, spinK: .2, alpha: .95 });
    drawAperture(ctx, ax, ay, 240, { ap: .45 + .2 * lt, gaze: [0, .6], t: T.t });
    for (let i = 0; i < 48; i++) { // fireflies spiral up toward the Mind
      const a = hash1(i * 3 + 1), b = hash1(i * 3 + 2), k = clamp(lt * .8 + a * .15);
      const sx = W / 2 + (a - .5) * 360, sy = H + 40, tx = ax + (b - .5) * 160, ty = ay + 120;
      const q = eInOut(clamp(k)), x = lerp(sx, tx, q) + Math.sin(q * 9 + i) * 120 * (1 - q) , y = lerp(sy, ty, q);
      glow(ctx, x, y, 22, '#e8ff7a', .9); disc(ctx, x, y, 3.2, '#fff');
    }
    T.post = { bloom: .42, grain: .05, vig: .4 };
  }
};
SHOT.e5_name = (ctx, T) => {
  faceShot(ctx, T, { seed: 7, zoom: .08, fy: .44, fs: 7.6, expr: T => ({ eo: .88, smile: .95, brow: .3, look: [0, -.1], blush: 1, tear: .9, pupil: 1.15 }), refl: mindRefl('hush', { t: 0 }) });
  warmWash(ctx, .1, '#ffcf80');
  slam(ctx, 'HOTARU.', W * .5, 1000, 200, T.t - .45, { ext: '#e8a030', color: '#fffbe8', glow: { color: '#ffd890', r: 30 }, shake: 5, over: .5, extN: 7 });
  T.post = { bloom: .45, grain: .05, vig: .4 };
};
SHOT.e6_beat = (ctx, T) => {
  voidBG(ctx, W / 2, H / 2, 1100, 1, true);
  drawMind(ctx, { x: W / 2, y: H / 2, R: 1000, t: 28, open: 1, pal: 'day', k: 2.2, bw: 1.5, spinK: .2, alpha: .9 });
  drawAperture(ctx, W / 2, H / 2, 300, { ap: lerp(.45, .85, eInOut(T.u)), gaze: [0, 0], t: T.t, glowK: 1 });
  T.post = { bloom: .4, grain: .05, vig: .3 };
};

// ---------------- FINALE ----------------
SHOT.f1_collapse = (ctx, T) => {
  const k = eInOut(T.u), open = 1 - k * 1.0, R = 1000 * (1 - .5 * k * k);
  voidBG(ctx, W / 2, H / 2, 1200 * (1 - .35 * k), 1 - .2 * k);
  drawMind(ctx, { x: W / 2, y: H / 2, R, t: 30 + T.t * 6, open: Math.max(0, open), pal: 'day', k: 2.3, bw: 1.6, fringe: 1, rot: T.t * .5 });
  if (open > .05) drawAperture(ctx, W / 2, H / 2, 280 * (1 - .8 * k), { ap: .6 - .3 * k, t: T.t, rot: -T.t * 2, k: 1.4 });
  speedRadial(ctx, W / 2, H / 2, T.fr, { n: 70, r0: .55 - .35 * k, w: 6, color: 'rgba(255,255,255,.5)' });
  if (T.lf >= 16) { const q = (T.lf - 16) / 7; glow(ctx, W / 2, H / 2, 160 + 260 * q, '#fff6c0', 1); ctx.strokeStyle = `rgba(255,255,240,${.9 * (1 - q)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(W / 2, H / 2, 20 + q * 900, 0, TAU); ctx.stroke(); }
  T.post = { bloom: .45, grain: .05, vig: .3, chroma: 3 };
};
SHOT.f2_hotaru = (ctx, T) => {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#9aa8d8'); g.addColorStop(.6, '#f0cce0'); g.addColorStop(1, '#ffe8c0'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  bokeh(ctx, T.t, ['#fff0cc', '#e8ff9a', '#ffd0e0'], { n: 26, a: .28, seed: 12, vy: -9 });
  const z = 1 + .06 * T.u; ctx.save(); withCam(ctx, z, W / 2, H * .6);
  charLayer(ctx, L => drawMioFace(L, { x: W * .34, y: H * .58, s: 9.0, t: T.t2, wind: .15, expr: { eo: .9, smile: 1, brow: .3, look: [.8, 0], blush: 1, tear: .3 } }), (L, w, h) => { layerRim('#fff0cc', 4 * S, -3 * S, .8)(L, w, h); }, 4);
  ctx.restore();
  const hx = W * .66 + Math.sin(T.t * 1.4) * 50, hy = H * .5 + Math.cos(T.t * 1.1) * 36;
  drawHotaru(ctx, hx, hy, 66 + 14 * eOut(T.t / .4), T.t, { over: true });
  motes(ctx, T.t, { n: 30, size: 3.4, color: '#e8ff9a', rect: [0, 0, W, H], vy: -18, vx: 8, seed: 12 });
  T.post = { bloom: .5, grain: .05, vig: .4 };
};
SHOT.f3_walk_dawn = (ctx, T) => {
  const cam = drawRoad(ctx, 'dawn', T, { g: 'dawn', vpx: W * .5, vpy: H * .46, speed: .7 });
  carsLane(ctx, T, cam.vpx, cam.vpy, { n: 3, side: -1, dir: 1 });
  const ph = mod(T.t2 * 1.4, 1), my = H * .955;
  charLayer(ctx, L => drawMioBack(L, { x: W * .5 + 70, y: my, s: 4.6, t: T.t2, wind: .2, wd: 1, walk: ph, jar: true, L: [-.2, -.9] }));
  const hx = W * .5 + 70 + 120 * Math.cos(T.t * 1.3), hy = my - 340 + 40 * Math.sin(T.t * 1.7);
  drawHotaru(ctx, hx, hy, 17, T.t, {});
  motes(ctx, T.t, { n: 30, size: 2.6, color: '#fff4b0', rect: [0, H * .3, W, H], vy: -8, vx: 6, seed: 5 });
  lensFlare(ctx, cam.vpx + 60, cam.vpy - 10, 1.0, { streak: 1 });
  T.post = { bloom: .4, grain: .05, vig: .3 };
};
SHOT.f4_lights = (ctx, T) => {
  const cam = { x: 1200 + 40 * T.u, y: 1770, z: 1.0 + .03 * T.u };
  const r = bayShot(ctx, T, {
    sky: 'dawn', g: 'dawn', cam, windows: .95, windowFn: h => clamp((T.t * 1.4 - hash1(h.id * 7 + 1) * 1.1) * 6), beam: true,
    fg: { ox: -260, oy: 800, wind: .2 }, mio: { x: 520, s: 3.4, wind: .2, wd: 1, post: null },
    over: (c, S2, info) => { for (let i = 0; i < 10; i++) { const q = mod(T.t * .12 + i * .1, 1), x = lerp(W * .1, W * .95, q), y = info.hzScreen + 44 + 22 * Math.sin(q * 3) + 26 * (1 - q); c.save(); c.globalCompositeOperation = 'lighter'; for (const dx of [-5, 5]) { glow(c, x + dx, y, 14, '#fff3c4', .85); } c.restore(); } }
  });
  drawHotaru(ctx, 520 + 60 + 30 * Math.sin(T.t * 1.5), r.feet - 400 + 20 * Math.sin(T.t * 2), 9, T.t, {});
  lensFlare(ctx, W * .62, r.info.hzScreen - 30, .8, { streak: .8 });
  motes(ctx, T.t, { n: 24, size: 2.4, color: '#fff2b0', rect: [0, H * .5, W, H], vy: -6, vx: 4, seed: 8 });
  T.post = { bloom: .36, grain: .05, vig: .3 };
};
SHOT.f5_cliff_dawn = (ctx, T) => {
  const up = 120 * eInOut(T.u), cam = { x: 1300, y: 1700 - up, z: 1.05 };
  const r = bayShot(ctx, T, {
    sky: 'dawn', g: 'dawn', cam, windows: .95, windowFn: () => 1, beam: true,
    fg: { ox: -280, oy: 840 + up, wind: .3 }, mio: { x: 640, s: 6.2, wind: .3, wd: 1, post: null, L: [.3, -.9] },
  });
  const hx = 640 + 130 + 60 * Math.sin(T.t * 1.2), hy = r.feet - 560 + 30 * Math.sin(T.t * 1.7);
  drawHotaru(ctx, hx, hy, 21, T.t, {});
  lensFlare(ctx, W * .72, r.info.hzScreen - 20, 1.3, { streak: 1.1 });
  motes(ctx, T.t, { n: 36, size: 3, color: '#fff2b0', rect: [0, 0, W, H], vy: -10, vx: 6, seed: 18 });
  T.post = { bloom: .42, grain: .05, vig: .3 };
};
SHOT.f6_card = (ctx, T) => {
  drawSky(ctx, 'dawn', { x: 1300 + 40 * T.u, y: 1450, z: 1.4 });
  darken(ctx, .28, '40,20,70');
  if (T.t < .75) { slam(ctx, 'IT KNEW', W * .5, 450, 200, T.t, { ext: COL.orange }); slam(ctx, 'EVERYTHING.', W * .5, 700, 230, T.t - .3, { ext: '#e8584a', color: COL.cream }); }
  else { slam(ctx, 'EXCEPT', W * .5, 450, 200, T.t - .75, { ext: '#8a4af0' }); slam(ctx, 'ITS NAME.', W * .5, 700, 260, T.t - 1.05, { ext: '#ff3a58', color: '#fffbe8', glow: { color: '#ffd890', r: 24 } }); }
  T.post = { bloom: .38, grain: .05, vig: .5 };
};

// ---------------- TITLE ----------------
function titleBG(ctx, T, k = 1) {
  ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * .5, 80, W / 2, H * .5, 1100); g.addColorStop(0, `rgba(60,70,140,${.5 * k})`); g.addColorStop(1, 'rgba(5,6,15,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  drawMind(ctx, { x: W / 2, y: H * .5, R: 1150, t: 40 + T.g * .5, open: 1, pal: 'night', k: 1.2, alpha: .22 * k, spinK: .3 });
  motes(ctx, T.g, { n: 36, size: 3, color: '#cfe8ff', rect: [0, 0, W, H], vy: -10, vx: 4, seed: 41, alpha: k });
}
function titleLayout(size) { const tr = .1; const wA = FONT.A.w, wS = FONT.S.w, wI = FONT.I.w; const tw = textWidth('ASI', size, tr), left = W / 2 - tw / 2; return { tw, left, ix: left + (wA + wS + 2 * tr) * size + wI * size / 2 }; }
SHOT.g1_title = (ctx, T) => {
  titleBG(ctx, T);
  const size = 520, L = titleLayout(size), lt = T.t;
  if (lt < 1.0) {
    const pr = clamp(lt / .35), k = 1 + (1 - eOut4(lt / .14)) * .35, sh = lt < .3 ? (1 - lt / .3) * 16 : 0;
    ctx.save(); ctx.translate(W / 2 + (hash1(T.fr) - .5) * sh, 650 + (hash1(T.fr + 9) - .5) * sh); ctx.scale(k, k);
    drawText(ctx, 'ASI', 0, 0, size, { align: 'center', w: .15, color: '#fffaf0', outline: { w: .04, color: '#05060f' }, extrude: { n: 12, dx: .5, dy: .8, color: '#e8a030' }, track: .1, progress: eOut(pr), glow: { color: '#ffd890', r: 40 } });
    ctx.restore();
    if (lt > .3 && lt < 1.0) { const q = (lt - .3) / .7; ctx.strokeStyle = `rgba(255,236,190,${.6 * (1 - q)})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(W / 2, 520, 200 + q * 1500, 60 + q * 400, 0, 0, TAU); ctx.stroke(); }
  } else {
    drawText(ctx, 'ASI', W / 2, 650, size, { align: 'center', w: .15, color: '#fffaf0', outline: { w: .04, color: '#05060f' }, extrude: { n: 12, dx: .5, dy: .8, color: '#e8a030' }, track: .1, glow: { color: '#ffd890', r: 40 + 12 * Math.sin(T.t * 3) } });
  }
  if (lt > 1.2) thinText(ctx, 'ARTIFICIAL SUPERINTELLIGENCE', W / 2, 790, 54, lt - 1.2, { dur: 1.0, glow: '#9fd8ff' });
  // Hotaru settles as the dot of the I
  const dx = lerp(W * .84, L.ix, eInOut((lt - 1.8) / 1.4)), dy = lerp(H * .3, 650 - size * 1.28, eInOut((lt - 1.8) / 1.4)) + Math.sin(T.t * 2.6) * (1 - eInOut((lt - 1.8) / 1.4)) * 30;
  if (lt > .9) drawHotaru(ctx, dx, dy, 15, T.g, { alpha: clamp((lt - .9) / .4) });
  T.post = { bloom: .45, grain: .05, vig: .5, flash: lt < .06 ? .0 : 0 };
};
SHOT.g2_ask = (ctx, T) => {
  titleBG(ctx, T, 1);
  const size = 420, L = titleLayout(size), sh = eInOut(T.t / .6), ty = lerp(650, 520, sh);
  drawText(ctx, 'ASI', W / 2, ty, size, { align: 'center', w: .15, color: '#fffaf0', outline: { w: .04, color: '#05060f' }, extrude: { n: 10, dx: .5, dy: .8, color: '#e8a030' }, track: .1, glow: { color: '#ffd890', r: 36 } });
  drawHotaru(ctx, L.ix, ty - size * 1.28, 13 + 3 * Math.sin(T.t * 3), T.g, {});
  thinText(ctx, 'WHAT WOULD YOU NAME IT?', W / 2, 760, 78, T.t - .5, { dur: 1.3, glow: '#ffd890', gr: 18, color: '#fffaf0' });
  T.post = { bloom: .42, grain: .05, vig: .5 };
};
SHOT.g3_loop = (ctx, T) => {
  const a = 1 - eInOut(T.t / .9), size = 420, L = titleLayout(size);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (a > 0) { ctx.save(); ctx.globalAlpha = a; titleBG(ctx, T, a); drawText(ctx, 'ASI', W / 2, 520, size, { align: 'center', w: .15, color: '#fffaf0', outline: { w: .04, color: '#05060f' }, extrude: { n: 10, dx: .5, dy: .8, color: '#e8a030' }, track: .1, glow: { color: '#ffd890', r: 36 } }); thinText(ctx, 'WHAT WOULD YOU NAME IT?', W / 2, 760, 78, 5, { glow: '#ffd890', gr: 18, color: '#fffaf0' }); drawHotaru(ctx, L.ix, 520 - size * 1.28, 13, T.g, {}); ctx.restore(); }
  hairlineFrame(ctx, eInOut(clamp((T.t - .3) / .6)), 5);
  T.post = { grain: .03, vig: .3 };
};
