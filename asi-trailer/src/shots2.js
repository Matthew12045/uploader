// ---------- shots2.js : ACT 2 (build) ----------
function mioPost(kind) {
  return (L, w, h) => {
    if (kind === 'dread') { layerTint('#0f1a3c', .42)(L, w, h); layerRim('#ffb070', -3 * S, -3 * S, .95)(L, w, h); }
    else if (kind === 'white') { layerTint('#ffcf90', .18)(L, w, h); }
    else if (kind === 'sil') { layerTint('#0a0e26', .78)(L, w, h); layerRim('#ffd9a0', -3 * S, -3 * S, 1)(L, w, h); }
  };
}
const SEAM_X = 1500;
function mindInSeam(open, R = 700, y = 1250) { return (c, S2) => { const p = S2(SEAM_X, y); drawMind(c, { x: p[0], y: p[1], R, t: 3 + (c.__t || 0), open, pal: 'day', k: 1.6 }); }; }
function flakes(ctx, T, x, y0, y1, k, n = 18, S2f) {
  for (let i = 0; i < n; i++) {
    const a = hash1(i * 7 + 1), b = hash1(i * 7 + 2), c = hash1(i * 7 + 3), side = i % 2 ? 1 : -1;
    const lt = clamp(T.t * .8 + a * .3), px = x + side * (20 + 700 * eOut(lt) * (.3 + b)), py = lerp(y0, y1, a) - 200 * lt * (b - .5) + 60 * lt * lt;
    const sz = 14 + 52 * c, rot = lt * (3 + 6 * b) * side + i;
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.globalAlpha = clamp(1.4 - lt * 1.2);
    ctx.beginPath(); ctx.moveTo(-sz, sz * .4); ctx.lineTo(sz * .2, -sz); ctx.lineTo(sz, sz * .6); ctx.closePath();
    ctx.fillStyle = i % 3 ? '#3d6482' : '#1b2f52'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.stroke(); ctx.restore();
  }
}

SHOT.b1_climb = (ctx, T) => {
  const up = eInOut(T.u) * 300, cam = { x: 1280, y: 1780 - up, z: 1 + .05 * T.u };
  bayShot(ctx, T, {
    sky: 'gold', g: 'gold', cam, windows: .5, windowFn: () => 1, shake: 2.5,
    fg: { ox: -260 - 230 * T.t, oy: 880 + up, wind: .8 }, mio: { x: W * .46, s: 6.2, wind: .75, wd: 1, walk: mod(T.t2 * 1.5, 1), L: [-.7, -.6] },
    sky_fx: (c, S2) => { const p = S2(1500, 900); drawSeam(c, p[0], p[1] - 400, p[1] + 300, { w: 5, rays: 6, glowK: .6, cracks: 3, t: T.t }); }
  });
  speedParallel(ctx, -.12, T.fr, { n: 14, w: 2.5, color: 'rgba(255,255,255,.22)' });
  motes(ctx, T.t, { n: 30, size: 2.4, color: '#f4ffa0', rect: [0, 0, W, H], vy: -10, vx: 20, seed: 6 });
  T.post = { bloom: .3, grain: .06, vig: .45 };
};

SHOT.b2_lighthouse = (ctx, T) => {
  drawSky(ctx, 'dread', { x: 1100 + 520 * T.t, y: 1330, z: 1.2 });
  darken(ctx, .12, '4,8,30');
  // tower (big, right)
  const bx = W * .66, top = 210, bot = H + 80, tw0 = 260, tw1 = 140;
  ctx.save();
  ctx.fillStyle = '#e9e4da'; ctx.beginPath(); ctx.moveTo(bx - tw0, bot); ctx.lineTo(bx - tw1, top); ctx.lineTo(bx + tw1, top); ctx.lineTo(bx + tw0, bot); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9423a'; for (const [a, b] of [[.3, .46], [.62, .78]]) { const y0 = lerp(top, bot, a), y1 = lerp(top, bot, b), wa = lerp(tw1, tw0, a), wb = lerp(tw1, tw0, b); ctx.beginPath(); ctx.moveTo(bx - wa, y0); ctx.lineTo(bx + wa, y0); ctx.lineTo(bx + wb, y1); ctx.lineTo(bx - wb, y1); ctx.closePath(); ctx.fill(); }
  ctx.fillStyle = 'rgba(20,24,70,.4)'; ctx.beginPath(); ctx.moveTo(bx + 20, bot); ctx.lineTo(bx + tw0, bot); ctx.lineTo(bx + tw1, top); ctx.lineTo(bx + 20, top); ctx.closePath(); ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = INK; ctx.stroke();
  // lantern room
  ctx.fillStyle = '#222650'; ctx.fillRect(bx - 170, top - 20, 340, 34); ctx.strokeRect(bx - 170, top - 20, 340, 34);
  ctx.fillStyle = '#ffeab0'; ctx.fillRect(bx - 110, top - 140, 220, 120); ctx.strokeRect(bx - 110, top - 140, 220, 120);
  ctx.fillStyle = '#c9423a'; ctx.beginPath(); ctx.moveTo(bx - 140, top - 140); ctx.lineTo(bx, top - 230); ctx.lineTo(bx + 140, top - 140); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  // beam sweeping
  const ang = T.t * 3.2, cx = bx, cy = top - 80;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const dir of [0, Math.PI]) { const a = dir + Math.sin(ang) * .12; const L = 1500; const g = ctx.createLinearGradient(cx, cy, cx + Math.cos(a) * L, cy); g.addColorStop(0, 'rgba(255,240,190,.8)'); g.addColorStop(1, 'rgba(255,240,190,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(cx, cy - 8); ctx.lineTo(cx + Math.cos(a) * L, cy - 150 * Math.abs(Math.cos(ang))); ctx.lineTo(cx + Math.cos(a) * L, cy + 150 * Math.abs(Math.cos(ang))); ctx.lineTo(cx, cy + 8); ctx.fill(); }
  ctx.restore(); glow(ctx, cx, cy, 380, '#fff0b0', .85);
  speedParallel(ctx, 0, T.fr, { n: 40, w: 3, color: 'rgba(200,230,255,.35)' });
  T.post = { bloom: .38, grain: .06, vig: .55, chroma: 0 };
};

SHOT.b3_birds = (ctx, T) => {
  drawSky(ctx, 'dread', { x: 1500, y: 1050 + 40 * T.u, z: 1.15 });
  darken(ctx, .12, '4,8,30');
  const sp = skyToScreen(skyPlate('dread'), { x: 1500, y: 1050, z: 1.15 }, 1500, 700);
  drawSeam(ctx, sp[0], -60, H + 60, { w: 26, rays: 14, glowK: .9, cracks: 6, t: T.t, inside: (c) => { drawMind(c, { x: sp[0], y: sp[1] + 100, R: 520, t: 2 + T.t, open: .3, pal: 'day', k: 1.6 }); } });
  // power lines, vibrating
  ctx.strokeStyle = 'rgba(8,10,30,.95)'; ctx.lineWidth = 3.2;
  for (let i = 0; i < 4; i++) { const y = 760 + i * 70; ctx.beginPath(); ctx.moveTo(-40, y - 60); ctx.quadraticCurveTo(W / 2, y + 160 + Math.sin(T.t * 40 + i) * 3 * (1 - T.u), W + 40, y - 80); ctx.stroke(); }
  birds(ctx, T.t, { x: W * .45, y: H * .8, n: 38, dir: -1.35, spread: 1.7, speed: 620, size: 40, color: '#0c0e24', stagger: .3 });
  T.post = { bloom: .3, grain: .06, vig: .5 };
};

SHOT.b4_summit = (ctx, T) => {
  const cam = { x: 1330 + 30 * T.u, y: 1760 - 70 * T.u, z: 1 + .08 * T.u };
  bayShot(ctx, T, {
    sky: 'dread', g: 'dread', cam, windows: .6, windowFn: () => 1, shake: 1.5,
    seam: { x: SEAM_X, y0: 560, y1: 1800, w: 24, rays: 26, glowK: 1.1, cracks: 12, inside: mindInSeam(.25 + .2 * T.u, 720) },
    fg: { ox: -300, oy: 830 + 70 * T.u, wind: 1 }, mio: { x: 640, s: 5.6, wind: .9, wd: 1, post: mioPost('dread'), L: [.7, -.6] },
  });
  speedParallel(ctx, -.06, T.fr, { n: 20, w: 2.5, color: 'rgba(210,235,255,.25)' });
  hudLabel(ctx, 'T - 60', 92, 128, 32, { progress: T.t / .4 }); hudCorners(ctx, 56, 34);
  T.post = { bloom: .3, grain: .06, vig: .55 };
};

SHOT.b5_eye = (ctx, T) => {
  skinBG(ctx, '#e8c8c0', '#a8788a');
  const z = 1 + .26 * eInOut(T.u);
  ctx.save(); withCam(ctx, z); const sh = shakeAt(T.fr, 3, 9);
  drawEyeXCU(ctx, { x: W / 2 + sh[0], y: H / 2 + 24 + sh[1], w: 1300, open: .96 + .04 * Math.sin(T.t * 3), look: [.35, -.55], pupil: lerp(1, .7, T.u), refl: mindRefl('dread', { t: T.t }) });
  ctx.restore();
  warmWash(ctx, .08 + .1 * T.u, '#ff9a60'); darken(ctx, .25, '20,10,40');
  T.post = { bloom: .3, grain: .06, vig: .6 };
};

SHOT.b6_sea = (ctx, T) => {
  const cam = { x: 1300, y: 1560, z: 1.05 };
  const r = bayShot(ctx, T, {
    sky: 'dread', g: 'dread', cam, windows: .6, windowFn: () => 1, shake: 2.5, glitter: true,
    seam: { x: SEAM_X - 100, y0: 500, y1: 1600, w: 30, rays: 18, glowK: 1.0, cracks: 8, inside: mindInSeam(.4, 640, 1180) },
    over: (c, S2, info) => { // concentric ripples on the water
      const hz = info.hzScreen, cx = W * .5, cy = hz + 300;
      c.save(); c.lineWidth = 3;
      for (let i = 0; i < 7; i++) { const k = mod(T.t * .8 + i / 7, 1), rx = 80 + k * 900, ry = rx * .16; c.strokeStyle = `rgba(210,240,255,${.7 * (1 - k)})`; c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, TAU); c.stroke(); }
      c.restore();
    }
  });
  birds(ctx, T.t, { x: W * .3, y: H * .6, n: 14, dir: -1.1, spread: 1.0, speed: 280, size: 24, color: '#0c0e24', stagger: .6 });
  T.post = { bloom: .3, grain: .06, vig: .55 };
};

SHOT.b7_tear = (ctx, T) => {
  const open = eOut(T.u), cam = { x: 1400, y: 1380, z: 1.12 };
  bayShot(ctx, T, {
    sky: 'dread', g: 'dread', cam, windows: .6, windowFn: () => 1, shake: 2 + 4 * T.u,
    seam: { x: SEAM_X, y0: 100, y1: 2100, w: lerp(46, 210, open), rays: 40, glowK: 1.2 + open * .5, cracks: 16, crackK: 1.8, jag: 2, void: true, inside: mindInSeam(.6 + .3 * T.u, 1000, 1150) },
    over: (c, S2) => { const p = S2(SEAM_X, 900); flakes(c, T, p[0], 0, H * .9, 1, 22); }
  });
  speedRadial(ctx, W / 2, H * .45, T.fr, { n: 30, r0: .45, w: 5, color: 'rgba(255,255,255,.35)' });
  T.post = { bloom: .36, grain: .06, vig: .5 };
};

SHOT.b8_rings = (ctx, T) => {
  const cam = { x: 1400, y: 1660 - 190 * eInOut(T.u), z: 1.0 };
  bayShot(ctx, T, {
    sky: 'dread', g: 'dread', cam, windows: .6, windowFn: () => 1, shake: 3,
    mind: { x: SEAM_X - 50, y: 1180, R: 760, open: .25 + .5 * eInOut(T.u), pal: 'day', k: 1.5, fringe: .8, t: T.t * 1.4 + 3 },
    fg: { ox: -320, oy: 860 + 190 * eInOut(T.u), wind: 1 }, mio: { x: 560, s: 4.6, wind: .9, wd: 1, post: mioPost('sil') },
  });
  hudLabel(ctx, 'T - 30', 92, 128, 32, { progress: T.t / .4 }); hudCorners(ctx, 56, 34);
  T.post = { bloom: .32, grain: .06, vig: .5 };
};

// --- montage inserts (0.5 s each) ---
SHOT.b9a_jar = (ctx, T) => {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#101a3c'); g.addColorStop(1, '#3a2a58'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sh = shakeAt(T.fr, 8, 3);
  ctx.save(); ctx.translate(sh[0], sh[1]); withCam(ctx, 1.2 + .15 * T.u);
  drawJar(ctx, W / 2, 140, 62, T.t2, { rot: Math.sin(T.t * 30) * .03, cord: false, n: 14, lit: .6 + .6 * Math.sin(T.t * 20) ** 2 });
  ctx.restore();
  speedRadial(ctx, W / 2, H / 2, T.fr, { n: 40, r0: .4, w: 5, color: 'rgba(255,255,255,.25)' });
  T.post = { bloom: .3, grain: .06, vig: .6 };
};
SHOT.b9b_signal = (ctx, T) => {
  ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, W, H);
  const on = Math.floor(T.t * 8) % 2, sh = shakeAt(T.fr, 5, 4);
  ctx.save(); ctx.translate(sh[0], sh[1]);
  ctx.fillStyle = '#15163a'; ctx.fillRect(W / 2 - 520, H / 2 - 190, 1040, 380); ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.strokeRect(W / 2 - 520, H / 2 - 190, 1040, 380);
  for (const [i, lx] of [[0, W / 2 - 260], [1, W / 2 + 260]]) {
    const lit = on === i; ctx.fillStyle = lit ? '#ff3a30' : '#4a1418'; ctx.beginPath(); ctx.arc(lx, H / 2, 150, 0, TAU); ctx.fill(); ctx.stroke();
    if (lit) { glow(ctx, lx, H / 2, 700, '#ff3a30', .9); disc(ctx, lx - 40, H / 2 - 40, 34, 'rgba(255,255,255,.75)'); }
  }
  ctx.restore();
  T.post = { bloom: .4, grain: .06, vig: .6 };
};
SHOT.b9c_tv = (ctx, T) => {
  const sh = shakeAt(T.fr, 5, 6); ctx.save(); withCam(ctx, 1.25, W / 2, H / 2, 0, sh[0], sh[1]);
  drawTV(ctx, T, { remain: 10 - T.t * 2 }); ctx.restore();
  T.post = { bloom: .45, grain: .08, vig: .55, chroma: 4 };
};
SHOT.b9d_birds = (ctx, T) => {
  drawSky(ctx, 'dread', { x: 1500, y: 950, z: 1.3 }); darken(ctx, .2, '4,8,30');
  birds(ctx, T.t + .3, { x: W * .5, y: H * .9, n: 46, dir: -1.57, spread: 1.4, speed: 900, size: 46, color: '#0c0e24', stagger: .1 });
  speedParallel(ctx, Math.PI / 2, T.fr, { n: 30, w: 3, color: 'rgba(255,255,255,.2)' });
  T.post = { bloom: .3, grain: .06, vig: .55 };
};
SHOT.b9e_step = (ctx, T) => {
  drawSky(ctx, 'dread', { x: 1300, y: 1560, z: 1.6 }); darken(ctx, .25, '4,8,30');
  const gy = H * .72, k = eOut4(T.t / .15), sh = shakeAt(T.fr, 14 * (1 - T.u), 9);
  ctx.save(); ctx.translate(sh[0], sh[1]);
  ctx.fillStyle = '#0b1226'; ctx.fillRect(-20, gy, W + 40, H);
  drawGrass(ctx, cliffPlate('dread'), -300, gy - 170, T.t, { wind: 1, n: 260, hK: 1.4 });
  // boot slamming down (side view, toe right) with smear ghosts while falling
  const bootAt = (cx, by, alpha) => charLayer(ctx, L => {
    const s = 26, P = pts => pts.map(p => [cx + p[0] * s, by + p[1] * s]);
    L.globalAlpha = alpha;
    celShape(L, catmull(P([[-3.4, -30], [3.3, -30], [3.7, -9], [4.2, -6.4], [8.2, -5.2], [10.6, -3.6], [11.4, -1.2], [10.8, .2], [-4.2, .2], [-4.9, -1.4], [-3.9, -9]]), true, 5), MIO.boot, { L: [-.5, -.8], s: 22, h: 8, line: { w: 7, color: INK } });
    celShape(L, P([[-3.5, -30], [3.4, -30], [3.5, -17], [-3.7, -17]]), MIO.sock, { L: [-.5, -.8], s: 16, line: { w: 7, color: INK } });
    L.fillStyle = INK; L.fillRect(cx - 4.9 * s, by - 1.5 * s, 16.4 * s, 1.7 * s);             // sole
    for (let i = 0; i < 4; i++) taper(L, [[cx + (4.2 + i * 1.2) * s, by - (6.2 - i * .3) * s], [cx + (4.9 + i * 1.2) * s, by - (4.7 - i * .2) * s]], 6, 'rgba(255,225,200,.8)', { a: .1, b: .1, w0: 1, w1: 1 });
    L.globalAlpha = 1;
  }, mioPost('dread'));
  if (T.t < .2) for (let i = 4; i >= 1; i--) bootAt(W / 2 - 180, gy - (1 - Math.min(1, k + i * .12)) * 560 + 20, .16);
  bootAt(W / 2 - 180, gy - (1 - k) * 560 + 20, 1);
  ctx.restore();
  if (T.t > .1) { const q = clamp((T.t - .1) / .4); ctx.strokeStyle = `rgba(230,240,255,${.8 * (1 - q)})`; ctx.lineWidth = 6 * (1 - q) + 1; ctx.beginPath(); ctx.ellipse(W / 2 - 100, gy + 10, 80 + 700 * q, 18 + 90 * q, 0, 0, TAU); ctx.stroke(); }
  motes(ctx, T.t, { n: 30, size: 3, color: '#e6e0d0', rect: [0, gy - 200, W, gy + 80], vy: -60, vx: 0, steady: true, seed: 3, glowK: .3 });
  T.post = { bloom: .25, grain: .06, vig: .6 };
};

SHOT.b10_pose = (ctx, T) => {
  const z = 1 + .14 * T.u, cam = { x: 1330, y: 1530 - 40 * T.u, z };
  bayShot(ctx, T, {
    sky: 'dread', g: 'dread', cam, windows: .6, windowFn: () => 1, shake: 2.2,
    mind: { x: SEAM_X - 40, y: 1010, R: 860, open: .8, pal: 'day', k: 1.5, fringe: .8, t: T.t * 1.2 + 6 },
    fg: { ox: -280, oy: 830, wind: 1 }, mio: { x: 560, s: 7.6, wind: 1, wd: 1, post: mioPost('dread'), L: [.7, -.6] },
  });
  speedParallel(ctx, -.08, T.fr, { n: 24, w: 3, color: 'rgba(210,235,255,.25)' });
  T.post = { bloom: .3, grain: .06, vig: .55 };
};

// --- pre-drop ---
SHOT.c1_over_town = (ctx, T) => {
  const cam = { x: 1200 + 60 * T.u, y: 1740, z: 1.0 };
  bayShot(ctx, T, {
    sky: 'dread', g: 'dread', cam, windows: .7, windowFn: h => (hash1(h.id * 3 + Math.floor(T.t * 12)) > .15 ? 1 : 0), shake: 3,
    mind: { x: SEAM_X - 200, y: 1050, R: 900, open: .8 + .2 * T.u, pal: 'day', k: 1.5, fringe: .8, t: T.t * 1.4 + 8 },
    over: (c, S2, info) => { // ring shadows sweeping the sea & town
      c.save(); c.globalCompositeOperation = 'multiply';
      for (let i = 0; i < 5; i++) { const x = mod(i * 520 + T.t * 220, 2800) - 400; const g = c.createLinearGradient(x, 0, x + 160, 0); g.addColorStop(0, 'rgba(10,20,60,0)'); g.addColorStop(.5, 'rgba(10,20,60,.55)'); g.addColorStop(1, 'rgba(10,20,60,0)'); c.fillStyle = g; c.fillRect(x, info.hzScreen - 20, 160, H); }
      c.restore();
    }
  });
  T.post = { bloom: .34, grain: .06, vig: .55 };
};
SHOT.c2_face_light = (ctx, T) => {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c1a38'); g.addColorStop(1, '#2d4a78'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const z = 1 + .14 * T.u; ctx.save(); withCam(ctx, z, W / 2, H * .62);
  charLayer(ctx, L => drawMioFace(L, { x: W / 2 + 70, y: H * .56, s: 9.6, t: T.t2, wind: 1, expr: { eo: 1, smile: -.2, brow: -.35, look: [.3, -.6], blush: .3, pupil: .8 }, refl: mindRefl('dread', { t: T.t }) }), (L, w, h) => { layerRim('#ffd9a0', -4 * S, 4 * S, .9)(L, w, h); });
  ctx.restore();
  // rising light from below
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; const lg = ctx.createLinearGradient(0, H, 0, H * .2); lg.addColorStop(0, `rgba(255,210,140,${.5 * T.u + .2})`); lg.addColorStop(1, 'rgba(255,210,140,0)'); ctx.fillStyle = lg; ctx.fillRect(0, 0, W, H); ctx.restore();
  speedParallel(ctx, -.5, T.fr, { n: 16, w: 3, color: 'rgba(255,255,255,.18)' });
  T.post = { bloom: .34, grain: .06, vig: .55, chroma: T.lf < 3 ? 3 : 0 };
};
SHOT.c3_jar_dim = (ctx, T) => {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a1230'); g.addColorStop(1, '#1d2a56'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const lit = T.lf < 17 ? lerp(1, .08, eOut(T.lf / 16)) : 1.6;
  ctx.save(); withCam(ctx, 1.1 + .08 * T.u); drawJar(ctx, W / 2, 130, 56, T.t2, { cord: false, n: 12, lit, rot: Math.sin(T.t * 6) * .01 }); ctx.restore();
  if (T.lf >= 17) warmWash(ctx, .15, '#e8ff7a');
  T.post = { bloom: .28 + (T.lf >= 17 ? .25 : 0), grain: .06, vig: .6 };
};
SHOT.c4_vortex = (ctx, T) => {
  drawSky(ctx, 'dread', { x: 1280, y: 1050, z: 1.5 + .35 * T.u, rot: T.t * .55 });
  darken(ctx, .1, '4,8,30');
  drawMind(ctx, { x: W / 2, y: H / 2, R: 640 + 120 * T.u, t: T.t * 2 + 4, open: .85, pal: 'day', k: 1.5, fringe: .8, alpha: .9, rot: -T.t * .4 });
  speedRadial(ctx, W / 2, H / 2, T.fr, { n: 70, r0: .32, w: 6, color: 'rgba(255,255,255,.4)' });
  T.post = { bloom: .34, grain: .06, vig: .55, chroma: 2 };
};
SHOT.c5_pushin = (ctx, T) => {
  const z = Math.pow(3.2, eIn(T.u) * .9 + T.u * .3) * 1.0, cam = { x: 1330, y: 1500, z: 1 + .02 * T.u };
  ctx.save(); withCam(ctx, z, 560, 520);
  bayShot(ctx, T, {
    sky: 'dread', g: 'dread', cam, windows: .6, windowFn: () => 1, shake: 0,
    mind: { x: SEAM_X - 40, y: 1010, R: 860, open: 1, pal: 'day', k: 1.5, fringe: .8, t: T.t * 1.2 + 9 },
    fg: { ox: -280, oy: 830, wind: 1 }, mio: { x: 560, s: 7.6, wind: 1, wd: 1, post: mioPost('dread'), L: [.7, -.6] },
  });
  ctx.restore();
  speedRadial(ctx, 560 * 0 + W * .3, H * .35, T.fr, { n: 60, r0: .3 - .1 * T.u, w: 6 + 6 * T.u, color: 'rgba(255,255,255,.4)' });
  warmWash(ctx, .35 * T.u, '#fff0c0');
  const sh = shakeAt(T.fr, 9 * T.u, 2); ctx.save(); ctx.setTransform(1, 0, 0, 1, sh[0] * S, sh[1] * S); ctx.restore();
  T.post = { bloom: .4, grain: .06, vig: .5, chroma: 3 * T.u };
};
SHOT.c6_black = (ctx, T) => {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  const a = .35 + .65 * eOut(T.u * 1.2);
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#fff'; ctx.fillRect(W / 2 - 1.5, H * .22, 3, H * .56); ctx.restore();
  glow(ctx, W / 2, H / 2, 200 * a, '#fff', .25 * a);
  T.post = { grain: .04, vig: .3, noCountdown: false };
};
