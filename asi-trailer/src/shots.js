// ---------- shots.js (part 1) : helpers, HOOK, ACT 1 ----------
const SHOT = {};
const COL = { ink: '#0e1020', orange: '#ff6a3c', gold: '#ffd36a', cream: '#fff3dc', cyan: '#bfe8ff' };

// kinetic slam text; lt = seconds since appear
function slam(ctx, str, x, y, size, lt, o = {}) {
  if (lt < 0) return;
  const k = 1 + (1 - eOut4(lt / .13)) * (o.over ?? 1.0), a = clamp(lt / .03);
  const sh = lt < .32 ? (1 - lt / .32) * (o.shake ?? 12) : 0, fr = Math.floor(lt * 24);
  ctx.save(); ctx.globalAlpha *= a;
  ctx.translate(x + (hash1(fr * 7 + 1) - .5) * 2 * sh, y + (hash1(fr * 7 + 2) - .5) * 2 * sh); ctx.scale(k, k);
  if (lt < .08) { // smear ghosts
    for (let i = 3; i >= 1; i--) { ctx.save(); ctx.translate(-i * 26 * (o.smearDir ?? 1), 0); ctx.globalAlpha *= .13; drawText(ctx, str, 0, 0, size, { align: o.align || 'center', w: .15, color: '#fff', slant: o.slant ?? .12, track: .1 }); ctx.restore(); }
  }
  drawText(ctx, str, 0, 0, size, {
    align: o.align || 'center', w: o.w ?? .15, color: o.color || '#fff', outline: { w: .05, color: COL.ink },
    extrude: { n: o.extN ?? 9, dx: .5, dy: .8, color: o.ext || COL.orange }, slant: o.slant ?? .12, track: o.track ?? .1, progress: o.progress ?? 1, glow: o.glow
  });
  ctx.restore();
}
// elegant thin text
function thinText(ctx, str, x, y, size, lt, o = {}) {
  if (lt < 0) return;
  const p = clamp(lt / (o.dur ?? .6));
  drawText(ctx, str, x, y, size, { align: o.align || 'center', w: o.w ?? .07, color: o.color || '#fff', track: o.track ?? .3, progress: eOut(p), glow: o.glow ? { color: o.glow, r: o.gr ?? 14 } : null, alpha: (o.alpha ?? 1) * clamp(lt / .1) });
}
function bokeh(ctx, t, cols, o = {}) {
  const n = o.n ?? 26, seed = o.seed || 3;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = hash1(seed * 50 + i * 3), b = hash1(seed * 50 + i * 3 + 1), c = hash1(seed * 50 + i * 3 + 2);
    const x = mod(a * (W + 300) + t * (o.vx ?? 14) * (.4 + c), W + 300) - 150, y = mod(b * (H + 300) + t * (o.vy ?? -8) * (.4 + c), H + 300) - 150, r = 40 + c * 150;
    const col = cols[i % cols.length], g = ctx.createRadialGradient(x, y, r * .6, x, y, r);
    g.addColorStop(0, rgb(col, 0)); g.addColorStop(.75, rgb(col, (o.a ?? .2) * (.5 + c * .5))); g.addColorStop(1, rgb(col, 0));
    ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
}
// seam reflection in an eye/iris
function reflSeam(k, skyN = 'gold') {
  return (c, x, y, r) => {
    const P = skyPlate(skyN); c.drawImage(P.cv, 1200, 1200, 900, 600, x - r * 1.6, y - r * 1.2, r * 3.2, r * 2.4);
    const g = c.createLinearGradient(x - r * .25 * k - 2, 0, x + r * .25 * k + 2, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(x - r * .3 * k - 2, y - r * 1.2, r * .6 * k + 4, r * 2.4);
    c.globalCompositeOperation = 'lighter'; glow(c, x, y - r * .2, r * 1.4 * k, '#fff0c0', .5 * k); c.globalCompositeOperation = 'source-over';
  };
}
function mindRefl(skyN, o = {}) {
  return (c, x, y, r) => {
    const P = skyPlate(skyN); c.drawImage(P.cv, 1100, 1100, 900, 600, x - r * 1.6, y - r * 1.2, r * 3.2, r * 2.4);
    drawMind(c, { x, y: y - r * .1, R: r * 1.1, t: o.t || 0, open: 1, pal: 'day', k: 3, rings: 40 });
    c.globalCompositeOperation = 'lighter'; glow(c, x, y, r * 1.2, '#fff0c0', .5); c.globalCompositeOperation = 'source-over';
  };
}
function skinBG(ctx, a = '#ffe4d2', b = '#f3a99c') { const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
function withCam(ctx, z, cx = W / 2, cy = H / 2, rot = 0, dx = 0, dy = 0) { ctx.translate(W / 2 + dx, H / 2 + dy); if (rot) ctx.rotate(rot); ctx.scale(z, z); ctx.translate(-cx, -cy); }
function darken(ctx, a, col = '0,0,20') { ctx.fillStyle = `rgba(${col},${a})`; ctx.fillRect(0, 0, W, H); }
function warmWash(ctx, a, col = '#ffb070') { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(0, 0, W, H); ctx.restore(); }

// a bay-world shot composer
function bayShot(ctx, T, c) {
  const sk = skyPlate(c.sky), cam = c.cam;
  ctx.save();
  const sh = shakeAt(T.fr, c.shake || 0, c.shakeSeed || 0);
  ctx.translate(sh[0], sh[1]);
  const info = drawBayWorld(ctx, c.sky, c.g || c.sky, cam, T, { windows: c.windows, windowFn: c.windowFn, beam: c.beam, glitter: c.glitter });
  const S2 = (x, y) => skyToScreen(sk, cam, x, y);
  if (c.sky_fx) c.sky_fx(ctx, S2, info);
  if (c.mind) { const m = c.mind, p = S2(m.x, m.y); drawMind(ctx, { ...m, x: p[0], y: p[1], R: m.R * (cam.z ?? 1), t: m.t ?? T.t }); }
  if (c.seam) { const s = c.seam, p = S2(s.x, s.y0), q = S2(s.x, s.y1); drawSeam(ctx, p[0], p[1], q[1], { ...s, t: T.t, w: s.w * (cam.z ?? 1), inside: s.inside ? (cc) => s.inside(cc, S2) : null }); }
  let feet = null;
  if (c.fg) {
    const f = c.fg, pl = drawCliffFG(ctx, c.g || c.sky, f.ox, f.oy, T.t, { wind: f.wind ?? .5, n: f.n ?? 300, hK: f.hK ?? 1, grass: false });
    if (c.mio) {
      const m = c.mio; feet = f.oy + cliffY(pl, m.x - f.ox) + 6;
      charLayer(ctx, L => drawMioBack(L, { x: m.x, y: feet, s: m.s, t: T.t2, wind: m.wind ?? f.wind ?? .4, wd: m.wd ?? 1, walk: m.walk, jar: m.jar, jarLit: m.jarLit, jarOpen: m.jarOpen, L: m.L, flip: m.flip }), m.post);
    }
    drawGrass(ctx, pl, f.ox, f.oy, T.t, { wind: f.wind ?? .5, n: f.n ?? 300, hK: f.hK ?? 1 });
  }
  if (c.over) c.over(ctx, S2, info, feet);
  ctx.restore();
  return { S2, info, feet };
}

// ======================= HOOK =======================
SHOT.h1_seam = (ctx, T) => {
  const lf = T.lf, open = eOut(lf / 11);
  if (lf < 2) { // frame 0-1: stark ink frame (also the loop point: black + hairline of white)
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    const w = lf === 0 ? 5 : 16;
    ctx.fillStyle = '#fff';
    const poly = seamPoly(W / 2, -60, H * .86, w, 0, .6); ctx.beginPath(); polyPath(ctx, poly, true); ctx.fill();
    glow(ctx, W / 2, H * .4, 360, '#fff', .35);
    if (lf === 1) speedRadial(ctx, W / 2, H * .42, T.fr, { n: 70, r0: .2, w: 8, color: 'rgba(255,255,255,.9)' });
    T.post = { bloom: .25, grain: .05, vig: .4 };
    return;
  }
  const z = 1.0 + .012 * lf;
  const cam = { x: 1500, y: 1330, z };
  bayShot(ctx, T, {
    sky: 'gold', g: 'gold', cam, shake: 16 * (1 - lf / 18), windows: 0, beam: false,
    seam: { x: 1500, y0: 500, y1: 2100, w: lerp(8, 78, open) * 1.2, rays: 34, glowK: .9 + open * .35, cracks: 14, crackK: 1.4, jag: 2, void: true, inside: (c, S2) => { const p = S2(1500, 1250); drawMind(c, { x: p[0], y: p[1] - 80, R: 640, t: T.t * 2, open: .7 + .3 * open, pal: 'day', k: 1.6 }); } },
    fg: { ox: -400, oy: 800 + (lf * 1.2), wind: .9 }, mio: { x: 650, s: 2.8, wind: .9, wd: 1 },
    over: (c) => { if (lf < 9) speedRadial(c, W / 2, H * .42, T.fr, { n: 60, r0: .3, w: 7, color: 'rgba(255,255,255,.55)' }); }
  });
  darken(ctx, .3 * (1 - open) + .22);
  T.post = { bloom: .25, grain: .05, vig: .45, chroma: lf < 6 ? 3 : 0 };
};

SHOT.h2_eye = (ctx, T) => {
  skinBG(ctx);
  const op = lerp(.5, 1, eOut(T.lf / 5)), z = 1 + .22 * T.u;
  ctx.save(); withCam(ctx, z); const sh = shakeAt(T.fr, 6);
  drawEyeXCU(ctx, { x: W / 2 + sh[0], y: H / 2 + 20 + sh[1], w: 1280, open: op, look: [.25, -.25], pupil: lerp(1.3, .55, eOut(T.u * 1.6)), refl: reflSeam(lerp(.4, 1, T.u)) });
  ctx.restore();
  if (T.lf > 7) speedRadial(ctx, W / 2, H / 2, T.fr, { n: 50, r0: .35, w: 6, color: 'rgba(255,255,255,.6)' });
  T.post = { bloom: .22, grain: .05, vig: .4 };
};

SHOT.h3_title1 = (ctx, T) => {
  const lf = 17, z = 1.2 + .1 * T.u;
  bayShot(ctx, T, {
    sky: 'gold', g: 'gold', cam: { x: 1500, y: 1330, z }, windows: 0, beam: false, shake: 6,
    seam: { x: 1500, y0: 500, y1: 2100, w: 90 * (1 + .1 * T.u), rays: 34, glowK: 1.7, cracks: 14, jag: 2, void: true, inside: (c, S2) => { const p = S2(1500, 1250); drawMind(c, { x: p[0], y: p[1] - 80, R: 720, t: T.t * 2 + .5, open: 1, pal: 'day', k: 1.6 }); } },
    fg: { ox: -400, oy: 880, wind: .9 }, mio: { x: 650, s: 3.2, wind: .9, wd: 1 }
  });
  darken(ctx, .3);
  slam(ctx, 'IT WAKES', W * .5, 500, 250, T.t, { ext: COL.orange });
  slam(ctx, 'AT DAWN.', W * .5, 720, 170, T.t - .375, { ext: '#ff3a58', color: COL.cream });
  T.post = { bloom: .35, grain: .05, vig: .5 };
};

// ======================= ACT 1 =======================
SHOT.a1_town = (ctx, T) => {
  const z = 1.0 + .05 * T.u;
  const r = bayShot(ctx, T, {
    sky: 'gold', g: 'gold', cam: { x: 1180 + 40 * T.u, y: 1775, z }, windows: .3, windowFn: () => .8, shake: 0,
    seam: { x: 1760, y0: 780, y1: 1200, w: 3.2, rays: 4, glowK: .5, cracks: 2, innerA: .8 },
    fg: { ox: -260, oy: 770, wind: .5 }, mio: { x: 560, s: 3.0, wind: .5, wd: 1 },
    sky_fx: (c, S2) => { const p = S2(900, 1500); birds(c, T.t * .5 + 2, { x: p[0], y: p[1], n: 12, dir: -.3, spread: .5, speed: 90, size: 16, color: 'rgba(40,30,80,.8)', stagger: 1 }); }
  });
  motes(ctx, T.t, { n: 26, size: 2.5, color: '#fff2b0', rect: [0, H * .55, W, H], vy: -6, vx: 4, wob: 30, seed: 4 });
  lensFlare(ctx, W * .3 - 100, r.info.hzScreen - 60, .55, { streak: .6, ghost: .6 });
  hudLabel(ctx, 'HOLLOW COAST', 92, 128, 34, { progress: T.t / .8 });
  hudLabel(ctx, 'JUNE 6 — 05:41', 92, 176, 22, { progress: (T.t - .3) / .8, color: 'rgba(255,214,160,.9)' });
  hudCorners(ctx, 56, 34);
  T.post = { bloom: .3, grain: .06, vig: .35 };
};

SHOT.a2_crossing = (ctx, T) => {
  drawCrossing(ctx, 'gold', T, { dx: lerp(-40, 50, T.u), bar: eOut(T.t / .6), skyDx: lerp(-60, 60, T.u) });
  ctx.save(); // handheld breath
  motes(ctx, T.t, { n: 20, size: 2, color: '#fff2b0', rect: [0, H * .5, W, H], vy: -4, vx: 5, seed: 8 });
  ctx.restore();
  lensFlare(ctx, W * .78, H * .5, .5, { streak: .5 });
  hudLabel(ctx, 'T - 18:00', W - 92, 128, 30, { align: 'right', progress: T.t / .5 });
  T.post = { bloom: .3, grain: .06, vig: .4 };
};

SHOT.a3_tv = (ctx, T) => {
  const sh = shakeAt(T.fr, 2.2, 5), z = 1.04 + .08 * T.u;
  ctx.save(); withCam(ctx, z, W / 2, H / 2, 0, sh[0], sh[1]);
  drawTV(ctx, T, { remain: 1079 - T.t * 2, dx: 0 });
  ctx.restore();
  darken(ctx, .08);
  T.post = { bloom: .45, grain: .08, vig: .5, chroma: (T.lf % 11 === 0) ? 3 : 0 };
};

SHOT.a4_card1 = (ctx, T) => {
  drawSky(ctx, 'dread', { x: 1280 + 60 * T.u, y: 1250, z: 1.0 + .12 * T.u });
  darken(ctx, .25, '4,8,30');
  // faint emblem of the mind behind the type
  drawMind(ctx, { x: W / 2, y: H / 2 + 20, R: 560, t: T.t * 2, open: 1, pal: 'night', k: 1.3, alpha: .2 });
  if (T.t < 1.0) {
    slam(ctx, 'THEY BUILT', W * .5, 450, 200, T.t, { ext: COL.orange });
    slam(ctx, 'A MIND.', W * .5, 700, 280, T.t - .5, { ext: '#ff3a58', color: COL.cream });
  } else {
    thinText(ctx, 'SMARTER THAN', W / 2, 470, 120, T.t - 1.0, { dur: .5, glow: '#9fd8ff' });
    thinText(ctx, 'ALL OF US.', W / 2, 640, 170, T.t - 1.35, { dur: .55, w: .09, glow: '#9fd8ff' });
  }
  T.post = { bloom: .35, grain: .06, vig: .55 };
};

// cars streaming away on the opposite lane
function carsLane(ctx, T, vpx, vpy, o = {}) {
  for (let i = 0; i < (o.n ?? 4); i++) {
    const q = mod(T.t * .33 + i / (o.n ?? 4), 1), k = Math.pow(q, 2.6), x = vpx - 40 - 1100 * k * (o.side ?? 1), y = vpy + 14 + k * (H - vpy) * 1.05, w = 6 + 190 * k;
    const dir = o.dir ?? 1;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (const sx of [-1, 1]) { const px = x + sx * w * .36, col = dir > 0 ? '#fff3c4' : '#ff4a3a'; glow(ctx, px, y - w * .15, w * .55, col, .75); disc(ctx, px, y - w * .15, Math.max(1.2, w * .06), '#fff'); }
    ctx.restore();
    ctx.fillStyle = 'rgba(14,16,40,.85)'; ctx.fillRect(x - w * .5, y - w * .42, w, w * .34);
  }
}
SHOT.a5_walk = (ctx, T) => {
  const cam = drawRoad(ctx, 'gold', T, { vpx: W * .5, vpy: H * .46 + 10 * Math.sin(T.t * 1.2), speed: .9 });
  carsLane(ctx, T, cam.vpx, cam.vpy, { n: 5, side: 1, dir: 1 });
  const ph = mod(T.t2 * 1.5, 1);
  charLayer(ctx, L => drawMioBack(L, { x: W * .5 + 70, y: H * .955, s: 4.6, t: T.t2, wind: .45, wd: 1, walk: ph }));
  motes(ctx, T.t, { n: 34, size: 2.6, color: '#f4ffa0', rect: [0, H * .3, W, H], vy: -8, vx: 6, seed: 5 });
  lensFlare(ctx, cam.vpx + 160, cam.vpy - 20, .75, { streak: .8 });
  T.post = { bloom: .34, grain: .06, vig: .4 };
};

SHOT.a6_jar = (ctx, T) => {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#2a3a7a'); g.addColorStop(.55, '#8a78b0'); g.addColorStop(1, '#ffb680'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  bokeh(ctx, T.t, ['#ffd9a0', '#ff9ab0', '#9ab8ff'], { n: 30, a: .3, seed: 2 });
  const z = 1 + .12 * T.u, sw = Math.sin(T.t * 1.7) * .05;
  ctx.save(); withCam(ctx, z, W / 2, H / 2);
  // sleeve cuff
  celShape(ctx, catmull([[W / 2 - 150, -40], [W / 2 + 150, -40], [W / 2 + 130, 150], [W / 2 - 130, 150]], true, 5), MIO.coat, { L: [-.5, -.8], s: 14, h: 5, line: { w: 4, color: INK } });
  celShape(ctx, [[W / 2 - 130, 135], [W / 2 + 130, 135], [W / 2 + 134, 185], [W / 2 - 134, 185]], MIO.coatIn, { L: [-.5, -.8], s: 8, line: { w: 4, color: INK } });
  strokePts(ctx, [[W / 2, 185], [W / 2, 250]], 5, INK);
  drawJar(ctx, W / 2, 250, 44, T.t2, { rot: sw, cord: false, n: 12 });
  ctx.restore();
  motes(ctx, T.t, { n: 22, size: 3, color: '#e8ff7a', rect: [0, 0, W, H], vy: -14, vx: 4, seed: 11, glowK: 1.0 });
  T.post = { bloom: .22, grain: .06, vig: .55 };
};

SHOT.a7_convoy = (ctx, T) => {
  const r = bayShot(ctx, T, {
    sky: 'gold', g: 'gold', cam: { x: 1250 - 40 * T.u, y: 1775, z: 1.0 + .03 * T.u }, windows: .5, windowFn: h => clamp(T.t * 1.3 - hash1(h.id) * .6), beam: true,
    fg: { ox: -300 + 20 * T.u, oy: 800, wind: .5 }, mio: { x: 470, s: 3.8, wind: .5, wd: 1 },
    over: (c, S2, info) => { // convoy of tail lights along the shore road
      for (let i = 0; i < 14; i++) {
        const q = mod(T.t * .18 + i * .071, 1), x = lerp(W * .96, W * .12, q), y = info.hzScreen + 48 + 20 * Math.sin(q * 3.1) + 26 * q;
        c.save(); c.globalCompositeOperation = 'lighter'; for (const dx of [-5, 5]) { glow(c, x + dx, y, 16, '#ff3b2a', .9); disc(c, x + dx, y, 1.8, '#ffd0c0'); } c.restore();
      }
    }
  });
  lensFlare(ctx, W * .32, r.info.hzScreen - 40, .5, { streak: .5 });
  T.post = { bloom: .32, grain: .06, vig: .4 };
};

SHOT.a8_card2 = (ctx, T) => {
  drawSky(ctx, 'gold', { x: 1100 + 80 * T.u, y: 1450, z: 1.45 });
  darken(ctx, .42, '10,6,40');
  if (T.t < 1.0) {
    slam(ctx, 'THE WORLD', W * .5, 450, 210, T.t, { ext: COL.orange });
    slam(ctx, 'HID.', W * .5, 740, 300, T.t - .45, { ext: '#8a4af0', color: COL.cream, smearDir: -1 });
  } else {
    slam(ctx, "SHE DIDN'T.", W * .5, 620, 230, T.t - 1.0, { ext: '#ff3a58', color: '#fff', over: 1.4, shake: 22 });
  }
  T.post = { bloom: .34, grain: .06, vig: .55 };
};

SHOT.a9_face = (ctx, T) => {
  const g = ctx.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#3a4a8a'); g.addColorStop(.6, '#c38fae'); g.addColorStop(1, '#ffc088'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  bokeh(ctx, T.t, ['#ffd9a0', '#ff9ab0', '#9ab8ff'], { n: 24, a: .25, seed: 9 });
  const blink = T.t > .9 && T.t < 1.1 ? (T.t < 1.0 ? .15 : .55) : 1;
  const z = 1 + .1 * T.u;
  ctx.save(); withCam(ctx, z, W / 2, H * .62);
  charLayer(ctx, L => drawMioFace(L, { x: W / 2 + 70, y: H * .56, s: 9.4, t: T.t2, wind: .45, expr: { eo: blink, smile: .1, brow: .1, look: [.5, -.5], blush: .6 }, refl: reflSeam(.35 + .4 * T.u) }));
  ctx.restore();
  warmWash(ctx, .12 + .12 * T.u, '#ff9a60');
  T.post = { bloom: .36, grain: .06, vig: .55 };
};
