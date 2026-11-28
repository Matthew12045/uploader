// ---------- scenes.js : environments (cliff/bay, rail crossing, hill road, TV) ----------
const GPAL = {
  gold:  { seaTop: '#ffd2a0', seaMid: '#8c86bc', seaBot: '#2a3d82', hill1: '#9a8cbc', hill2: '#6a6aa6', land: '#3c3f7c', roof: '#2e3166', cliff: '#1b2550', rim: '#ffa66a', blade: '#2d3a6c', glint: '#fff0c0', win: .0 },
  dread: { seaTop: '#f08d54', seaMid: '#2d6272', seaBot: '#0b1a2e', hill1: '#2f566a', hill2: '#1a3550', land: '#102238', roof: '#0c1a2c', cliff: '#070e1c', rim: '#f59a62', blade: '#10203a', glint: '#ffc890', win: .5 },
  white: { seaTop: '#fffbe8', seaMid: '#ffe7b8', seaBot: '#e8b880', hill1: '#ffe3b0', hill2: '#f3c890', land: '#d6a070', roof: '#c08a60', cliff: '#7a4f48', rim: '#ffffff', blade: '#8a5a50', glint: '#ffffff', win: .0 },
  dawn:  { seaTop: '#ffe6b0', seaMid: '#d7a4c6', seaBot: '#5c6eb4', hill1: '#c9a6d4', hill2: '#9484c0', land: '#5a5496', roof: '#463f80', cliff: '#252c60', rim: '#ffd8a0', blade: '#323a74', glint: '#fff6d0', win: .7 },
  hush:  { seaTop: '#fff0d0', seaMid: '#cdb8d8', seaBot: '#6a78b8', hill1: '#c8bcd8', hill2: '#9a94c4', land: '#6a6aa4', roof: '#555390', cliff: '#2d3468', rim: '#fff0cc', blade: '#38407a', glint: '#ffffff', win: .6 },
};
const GROUND_W = 2560, GROUND_H = 1000, GROUND_TOP = SKY_HZ - 36; // plate y=0 maps to sky y GROUND_TOP
const _gCache = {};
// town houses (plate coords), deterministic. land top / bottom contours
const landTop = x => 58 - 52 * Math.pow(Math.max(0, 1 - x / 1500), 1.5) + (x / 1500) * 46;
const landBot = x => 300 - 170 * Math.pow(clamp(x / 1500), 1.15);
const TOWN = (() => {
  const r = mulberry32(777), a = [];
  for (let i = 0; i < 170; i++) {
    const x = 60 + r() * 1380, yt = landTop(x) + 26, yb = landBot(x) - 6;
    if (yb < yt + 8) continue;
    const row = r(), y = lerp(yt, yb, row), sc = .45 + (y / 300) * 1.5;
    const w = (24 + r() * 38) * sc, h = (22 + r() * 28) * sc;
    a.push({ x, y, w, h, roof: r() < .6, wins: Math.floor(1 + r() * 3), sc, id: i });
  }
  a.sort((p, q) => p.y - q.y); return a;
})();
function groundPlate(name) {
  if (_gCache[name]) return _gCache[name];
  const P = GPAL[name], c = mkCtx(GROUND_W, GROUND_H), rnd = mulberry32(31 + name.length);
  // sea
  const g = c.createLinearGradient(0, 36, 0, GROUND_H);
  g.addColorStop(0, P.seaTop); g.addColorStop(.12, P.seaMid); g.addColorStop(1, P.seaBot);
  c.fillStyle = g; c.fillRect(0, 36, GROUND_W, GROUND_H);
  // far hills along horizon
  for (const [col, amp, base, fr, off] of [[P.hill1, 38, 40, .0036, 0], [P.hill2, 56, 62, .0028, 7]]) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, 90);
    for (let x = 0; x <= GROUND_W; x += 12) { const edge = Math.pow(Math.abs(x / GROUND_W - .5) * 2, 1.6); c.lineTo(x, base - amp * (fbm2(x * fr + off, off, 3)) * (.3 + edge * 1.4) - edge * 22 + 10); }
    c.lineTo(GROUND_W, 90); c.closePath(); c.fill();
  }
  // gentle wave lines on sea (hand-painted dashes)
  for (let i = 0; i < 520; i++) {
    const y = 90 + Math.pow(rnd(), 1.6) * 880, x = rnd() * GROUND_W, len = 20 + rnd() * 100 * (1 + y / 400), th = 1 + y / 220;
    c.strokeStyle = rnd() < .5 ? rgb(P.seaTop, .25) : rgb(P.seaBot, .25); c.lineWidth = th; c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y + (rnd() - .5) * 2); c.stroke();
  }
  // headland + town land (left) and lighthouse headland (right)
  c.fillStyle = P.land; c.beginPath(); c.moveTo(0, landTop(0));
  for (let x = 0; x <= 1500; x += 20) c.lineTo(x, landTop(x) - 8 * fbm2(x * .012, 3, 3));
  for (let x = 1500; x >= 0; x -= 20) c.lineTo(x, landBot(x) + 8 * fbm2(x * .01, 8, 2));
  c.closePath(); c.fill();
  c.beginPath(); c.moveTo(1840, 160);
  c.bezierCurveTo(1960, 130, 2060, 60, 2180, 46); c.bezierCurveTo(2300, 38, 2440, 54, GROUND_W, 34);
  c.lineTo(GROUND_W, 190); c.bezierCurveTo(2300, 200, 2000, 190, 1840, 160); c.closePath(); c.fill();
  // houses
  for (const h of TOWN) {
    const x = h.x, y = h.y;
    c.fillStyle = mixs(P.land, P.roof, .35 + .4 * hash1(h.id)); c.fillRect(x, y - h.h, h.w, h.h);
    if (h.roof) { c.fillStyle = P.roof; c.beginPath(); c.moveTo(x - h.w * .08, y - h.h); c.lineTo(x + h.w / 2, y - h.h - h.w * .32); c.lineTo(x + h.w * 1.08, y - h.h); c.closePath(); c.fill(); }
  }
  // lighthouse tower (right)
  const lx = 2210, ly = 36;
  c.fillStyle = '#f4efe6'; c.beginPath(); c.moveTo(lx - 22, ly + 112); c.lineTo(lx - 12, ly - 66); c.lineTo(lx + 12, ly - 66); c.lineTo(lx + 22, ly + 112); c.closePath(); c.fill();
  c.fillStyle = '#d54a40'; c.beginPath(); c.moveTo(lx - 17.5, ly + 12); c.lineTo(lx - 14.5, ly - 22); c.lineTo(lx + 14.5, ly - 22); c.lineTo(lx + 17.5, ly + 12); c.closePath(); c.fill();
  c.fillStyle = '#2a2d52'; c.fillRect(lx - 16, ly - 84, 32, 20); c.fillStyle = '#d54a40'; c.beginPath(); c.moveTo(lx - 20, ly - 84); c.lineTo(lx, ly - 106); c.lineTo(lx + 20, ly - 84); c.closePath(); c.fill();
  c.fillStyle = 'rgba(40,40,90,.35)'; c.beginPath(); c.moveTo(lx + 4, ly + 112); c.lineTo(lx + 22, ly + 112); c.lineTo(lx + 12, ly - 66); c.lineTo(lx + 4, ly - 66); c.closePath(); c.fill();
  paintTexture(c, GROUND_W, GROUND_H, rnd, .12);
  return _gCache[name] = { cv: c.canvas, pal: P };
}
const LIGHTHOUSE = [2210, GROUND_TOP + 36 - 76]; // beam origin in sky coords

// foreground cliff + grass, drawn in screen space (parallax by px)
const _fgCache = {};
function cliffPlate(name) {
  if (_fgCache[name]) return _fgCache[name];
  const P = GPAL[name], c = mkCtx(2700, 700), r = mulberry32(5);
  const top = []; for (let x = 0; x <= 2700; x += 30) top.push([x, 150 + 50 * Math.sin(x * .0021 + 1) + 70 * fbm2(x * .004, 5, 3) + Math.pow(Math.max(0, (x - 1700) / 1000), 2) * 230 - Math.max(0, 1 - x / 500) * 80]);
  c.beginPath(); c.moveTo(0, 700); for (const p of top) c.lineTo(p[0], p[1]); c.lineTo(2700, 700); c.closePath();
  const g = c.createLinearGradient(0, 100, 0, 700); g.addColorStop(0, P.cliff); g.addColorStop(1, rgb(scaleC(P.cliff, .6)));
  c.fillStyle = g; c.fill();
  // rim light along the top edge
  c.save(); c.beginPath(); for (let i = 0; i < top.length; i++) i ? c.lineTo(top[i][0], top[i][1] + 2) : c.moveTo(top[i][0], top[i][1] + 2);
  c.lineWidth = 5; c.strokeStyle = rgb(P.rim, .85); c.stroke(); c.restore();
  paintTexture(c, 2700, 700, r, .3);
  return _fgCache[name] = { cv: c.canvas, top, pal: P };
}
function cliffY(plate, x) { // y of cliff top at plate x
  const t = plate.top, i = clamp(Math.floor(x / 30), 0, t.length - 2), f = (x - t[i][0]) / 30; return lerp(t[i][1], t[i + 1][1], clamp(f));
}
function drawGrass(ctx, plate, ox, oy, t, o = {}) {
  const P = plate.pal, n = o.n ?? 320, wind = o.wind ?? .5, x0 = o.x0 ?? 0, x1 = o.x1 ?? 2700;
  for (let i = 0; i < n; i++) {
    const x = x0 + hash1(i * 3 + 1) * (x1 - x0), base = cliffY(plate, x) + 6, h = (40 + 130 * hash1(i * 3 + 2)) * (o.hK ?? 1), lean = (hash1(i * 5 + 3) - .5) * 40;
    const sw = Math.sin(t * 2.2 + x * .01 + i) * wind * 22 + wind * 30;
    const bx = ox + x, by = oy + base;
    const pts = catmull([[bx, by], [bx + lean * .3 + sw * .25, by - h * .5], [bx + lean + sw, by - h]], false, 5);
    taper(ctx, pts, 5 + 4 * hash1(i * 7), i % 7 === 0 ? rgb(P.rim, .9) : P.blade, { a: .05, b: .85, w0: 1, w1: 0 });
  }
}

// full cliff-and-bay world. cam={x,y,z,rot} on the sky plate; fg: {ox, oy} screen offset for the foreground cliff (null = none)
function drawBayWorld(ctx, skyName, gName, cam, T, o = {}) {
  const sky = skyPlate(skyName), gp = groundPlate(gName), z = cam.z ?? 1, cx = cam.x ?? sky.w / 2, cy = cam.y ?? (sky.hz - 300);
  ctx.save();
  ctx.translate(W / 2, H / 2); if (cam.rot) ctx.rotate(cam.rot); ctx.scale(z, z); ctx.translate(-cx, -cy);
  ctx.drawImage(sky.cv, 0, 0);
  ctx.drawImage(gp.cv, 0, GROUND_TOP);
  // sun glitter path + animated sparkles on sea
  const sx = sky.pal.sun[0] * sky.w;
  if (o.glitter !== false) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 90; i++) {
      const q = hash1(i * 3 + 1), y = GROUND_TOP + 50 + Math.pow(q, 1.7) * 700, spread = 40 + (y - GROUND_TOP) * .28;
      const x = sx + (hash1(i * 3 + 2) - .5) * 2 * spread;
      const bl = Math.pow(.5 + .5 * Math.sin(T.t * (2 + hash1(i) * 4) + i * 7), 3);
      const len = 6 + (y - GROUND_TOP) * .06 * (1 + hash1(i * 9));
      ctx.fillStyle = rgb(gp.pal.glint, .55 * bl); ctx.fillRect(x - len / 2, y, len, 1.8 + (y - GROUND_TOP) * .004);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // town window lights
  const wl = o.windows ?? gp.pal.win;
  if (wl > 0) {
    ctx.globalCompositeOperation = 'lighter';
    for (const h of TOWN) {
      if (hash1(h.id * 13 + 5) > wl) continue;
      const on = o.windowFn ? o.windowFn(h) : 1; if (on <= 0) continue;
      for (let k = 0; k < h.wins; k++) { const wx = h.x + h.w * (.15 + .7 * (k + .5) / h.wins) - 2 * h.sc, wy = GROUND_TOP + h.y - h.h * .55; ctx.fillStyle = `rgba(255,214,120,${.85 * on})`; ctx.fillRect(wx, wy, 4 * h.sc, 5 * h.sc); }
      glow(ctx, h.x + h.w / 2, GROUND_TOP + h.y - h.h * .5, 16 * h.sc, '#ffcf70', .25 * on);
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  // lighthouse beam
  if (o.beam !== false) {
    const ang = T.t * 1.1, bx = LIGHTHOUSE[0], by = LIGHTHOUSE[1];
    const f = Math.cos(ang); // beam sweeps; visible when pointing toward viewer-ish
    ctx.globalCompositeOperation = 'lighter';
    for (const dir of [-1, 1]) {
      const L = 900 * (.35 + .65 * Math.abs(f)), a = dir * Math.sin(ang) * .0 + (dir > 0 ? .03 : Math.PI - .03);
      const g = ctx.createLinearGradient(bx, by, bx + Math.cos(a) * L * Math.sign(f || 1) , by);
      g.addColorStop(0, `rgba(255,244,200,${.5 * Math.abs(f)})`); g.addColorStop(1, 'rgba(255,244,200,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(bx, by - 3); ctx.lineTo(bx + Math.cos(a) * L, by - 40 * Math.abs(f)); ctx.lineTo(bx + Math.cos(a) * L, by + 40 * Math.abs(f)); ctx.lineTo(bx, by + 3); ctx.fill();
    }
    glow(ctx, bx, by, 60 + 50 * Math.abs(f), '#fff4c0', .8);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  return { hzScreen: (sky.hz - cy) * z + H / 2 };
}
function drawCliffFG(ctx, gName, ox, oy, t, o = {}) {
  const pl = cliffPlate(gName);
  ctx.drawImage(pl.cv, ox, oy);
  if (o.grass !== false) drawGrass(ctx, pl, ox, oy, t, { wind: o.wind ?? .5, n: o.n ?? 320, hK: o.hK ?? 1 });
  return pl;
}

// ---------- hill road (viewed from behind, vanishing point up the hill) ----------
function drawRoad(ctx, skyName, T, o = {}) {
  const vpx = o.vpx ?? W * .5, vpy = o.vpy ?? H * .46, z = o.z ?? 1, t = T.t, sky = skyPlate(skyName);
  // sky
  const cam = { x: sky.w / 2 + (o.skyDx ?? 0), y: sky.hz - 280 - (o.skyDy ?? 0), z: o.skyZ ?? 1 };
  drawSky(ctx, skyName, cam);
  const hz = vpy;
  // distant hills + sea band
  const P = GPAL[o.g || skyName] || GPAL.gold;
  ctx.fillStyle = P.hill1; ctx.beginPath(); ctx.moveTo(0, hz + 30); for (let x = 0; x <= W; x += 24) ctx.lineTo(x, hz - 40 * fbm2(x * .004 + 2, 1, 3) + 8); ctx.lineTo(W, hz + 40); ctx.lineTo(0, hz + 40); ctx.fill();
  const sg = ctx.createLinearGradient(0, hz, 0, hz + 160); sg.addColorStop(0, P.seaTop); sg.addColorStop(1, P.seaMid); ctx.fillStyle = sg; ctx.fillRect(0, hz + 10, W, 170);
  // hillside (left/right grassy banks) + road
  const bank = (dir) => { // dir -1 left, +1 right
    ctx.fillStyle = P.land; ctx.beginPath(); ctx.moveTo(vpx, hz + 10); ctx.lineTo(vpx + dir * W * 1.4, H * 1.05 + 400); ctx.lineTo(vpx + dir * W * 1.4, hz - 200); ctx.lineTo(vpx + dir * 90, hz - 20); ctx.closePath(); ctx.fill();
  };
  bank(-1); bank(1);
  const roadW = 1.0, rl = [vpx - 22, hz + 12], rr = [vpx + 22, hz + 12];
  const rg = ctx.createLinearGradient(0, hz, 0, H); rg.addColorStop(0, mixs(P.land, P.seaMid, .3)); rg.addColorStop(1, mixs(P.land, '#101428', .5));
  ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(rl[0], rl[1]); ctx.lineTo(rr[0], rr[1]); ctx.lineTo(vpx + 1300 * roadW, H + 40); ctx.lineTo(vpx - 1300 * roadW, H + 40); ctx.closePath(); ctx.fill();
  // road edge lines & dashed centre (scrolling)
  const dash = (q) => { const k = Math.pow(q, 2.2); return [vpx + (o.curve ?? 0) * k * 400, hz + 12 + k * (H - hz)]; };
  ctx.fillStyle = 'rgba(255,240,210,.85)';
  const sp = o.speed ?? .8;
  for (let i = 0; i < 14; i++) {
    const q0 = mod(i / 14 - t * sp * .14, 1), q1 = q0 + .045; if (q1 > 1.05) continue;
    const a = dash(q0), b = dash(Math.min(q1, 1.1)), w0 = 1 + 36 * Math.pow(q0, 2.2), w1 = 1 + 36 * Math.pow(Math.min(q1, 1.1), 2.2);
    ctx.beginPath(); ctx.moveTo(a[0] - w0 / 2, a[1]); ctx.lineTo(a[0] + w0 / 2, a[1]); ctx.lineTo(b[0] + w1 / 2, b[1]); ctx.lineTo(b[0] - w1 / 2, b[1]); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,240,210,.55)'; ctx.lineWidth = 3;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(vpx + s * 20, hz + 12); ctx.lineTo(vpx + s * 1150, H + 40); ctx.stroke(); }
  // guardrail posts + utility poles streaming past on the right/left
  for (let i = 0; i < 9; i++) {
    const q = mod(i / 9 - t * sp * .12, 1), k = Math.pow(q, 2.4), y = hz + 12 + k * (H - hz) * 1.05, x = vpx + 1230 * k * 1.0, sc = .04 + k * 1.3;
    for (const sd of [-1, 1]) {
      const px = vpx + sd * (22 + 1250 * k), pw = 5 + 26 * k;
      ctx.fillStyle = P.roof; ctx.fillRect(px - pw / 2, y - 360 * k * 1.1 - 8, pw, 360 * k * 1.1 + 8);
      if (i % 3 === 0) { ctx.fillStyle = P.roof; ctx.fillRect(px - 60 * k - pw, y - 360 * k * 1.1 - 8, 120 * k + pw * 2, 9 * k + 2); }
    }
  }
  // wires
  ctx.strokeStyle = rgb(P.roof, .8); ctx.lineWidth = 1.6;
  for (const yo of [-20, 14]) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(vpx + sd * 40, hz - 60 + yo); ctx.quadraticCurveTo(vpx + sd * 700, hz + 40 + yo * 5, vpx + sd * 1500, hz - 360 + yo * 12 - 30); ctx.stroke(); }
  return { vpx, vpy: hz };
}

// ---------- rail crossing ----------
function drawCrossing(ctx, skyName, T, o = {}) {
  const t = T.t, sky = skyPlate(skyName), P = GPAL[o.g || skyName], hz = o.hz ?? H * .56, dx = o.dx ?? 0, z = o.z ?? 1;
  drawSky(ctx, skyName, { x: sky.w / 2 + (o.skyDx ?? 0), y: sky.hz - 220 + (hz - H * .56) * -1, z: 1 });
  // rooftops band
  ctx.fillStyle = P.hill2; ctx.fillRect(0, hz - 4, W, H);
  ctx.fillStyle = P.land;
  let x = -40; const r = mulberry32(12);
  while (x < W + 100) { const w = 60 + r() * 120, h = 40 + r() * 110; ctx.fillRect(x, hz - h, w, h + 4); if (r() < .7) { ctx.beginPath(); ctx.moveTo(x - 6, hz - h); ctx.lineTo(x + w / 2, hz - h - 22 - r() * 24); ctx.lineTo(x + w + 6, hz - h); ctx.fill(); } x += w + r() * 14; }
  // ground (asphalt) & rails to a vanishing point
  const vp = [W * .46 + dx, hz + 6];
  const gg = ctx.createLinearGradient(0, hz, 0, H); gg.addColorStop(0, mixs(P.seaMid, P.land, .5)); gg.addColorStop(1, mixs(P.land, '#0b0e1f', .6));
  ctx.fillStyle = gg; ctx.fillRect(0, hz + 4, W, H);
  ctx.strokeStyle = 'rgba(40,40,70,.9)'; ctx.lineWidth = 2;
  for (const off of [-1, 1]) { ctx.lineWidth = 9; ctx.strokeStyle = '#242a50'; ctx.beginPath(); ctx.moveTo(vp[0] + off * 4, vp[1]); ctx.lineTo(vp[0] + off * 760, H + 40); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = rgb(P.rim, .65); ctx.beginPath(); ctx.moveTo(vp[0] + off * 4 - 1, vp[1]); ctx.lineTo(vp[0] + off * 760 - 3, H + 40); ctx.stroke(); }
  ctx.fillStyle = 'rgba(30,30,60,.6)';
  for (let i = 1; i < 16; i++) { const k = Math.pow(i / 16, 2.1), y = vp[1] + k * (H - vp[1]), w = 14 + k * 1650; ctx.fillRect(vp[0] - w / 2, y, w, 2 + k * 13); }
  // poles + wires
  const pole = (px, base, hgt, w) => { ctx.fillStyle = '#1a1f40'; ctx.fillRect(px - w / 2, base - hgt, w, hgt); ctx.fillRect(px - w * 4, base - hgt + 6, w * 8, w * .5); ctx.fillRect(px - w * 3.2, base - hgt + 26, w * 6.4, w * .4); };
  const polesX = [[W * .08, hz + 240, 760, 20], [W * .86, hz + 190, 600, 16], [W * .27, hz + 40, 190, 7], [W * .66, hz + 36, 170, 6]];
  for (const [px, b, h, w] of polesX) pole(px + dx * .3, b, h, w);
  ctx.strokeStyle = 'rgba(20,24,56,.9)'; ctx.lineWidth = 2.2;
  const wire = (a, b, sag) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + sag + Math.sin(t * 1.3 + a[0]) * 2.5, b[0], b[1]); ctx.stroke(); };
  for (const dy of [0, 26]) { wire([W * .08 + dx * .3 - 80, hz - 520 + dy], [W * .86 + dx * .3 - 64, hz - 410 + dy], 90); wire([W * .86 + dx * .3 - 64, hz - 410 + dy], [W * 1.3, hz - 300 + dy], 70); wire([-200, hz - 600 + dy], [W * .08 + dx * .3 - 80, hz - 520 + dy], 70); }
  // crossing signal (left, foreground) + barrier
  const sx = W * .2 + dx * .5, sy = hz + 300, sh = 640;
  ctx.fillStyle = '#d8d6dc'; ctx.fillRect(sx - 9, sy - sh, 18, sh);
  ctx.fillStyle = '#17183a'; ctx.fillRect(sx - 110, sy - sh + 40, 220, 14);
  ctx.save(); ctx.translate(sx, sy - sh + 120); ctx.fillStyle = '#17183a'; ctx.fillRect(-14, -34, 28, 20);
  // X sign
  ctx.fillStyle = '#f2f0f4'; ctx.save(); ctx.rotate(Math.PI / 4); ctx.fillRect(-120, -10, 240, 20); ctx.rotate(-Math.PI / 2); ctx.fillRect(-120, -10, 240, 20); ctx.restore(); ctx.restore();
  const on = o.bell === false ? -1 : (Math.floor(t * 2.0 * 2) % 2); // alternates (kan-kan)
  for (const [i, lx] of [[0, sx - 70], [1, sx + 70]]) {
    const lit = on === i, ly = sy - sh + 92;
    ctx.fillStyle = '#17183a'; ctx.beginPath(); ctx.arc(lx, ly, 32, 0, TAU); ctx.fill();
    ctx.fillStyle = lit ? '#ff3a30' : '#55181c'; ctx.beginPath(); ctx.arc(lx, ly, 25, 0, TAU); ctx.fill();
    if (lit) { glow(ctx, lx, ly, 230, '#ff3a30', .85); disc(ctx, lx - 8, ly - 8, 7, 'rgba(255,255,255,.7)'); }
  }
  // barrier arm
  const bar = o.bar ?? 1, ang = lerp(-1.25, -.02, bar);
  ctx.save(); ctx.translate(sx + 8, sy - 150); ctx.rotate(ang);
  const L = 1500; ctx.fillStyle = '#f4f1ea'; ctx.fillRect(0, -14, L, 28);
  ctx.fillStyle = '#e03b34'; for (let i = 0; i < 12; i++) ctx.fillRect(L * .1 + i * L * .075, -14, L * .0375, 28);
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.strokeRect(0, -14, L, 28); ctx.restore();
  // ground haze
  const hg = ctx.createLinearGradient(0, hz - 60, 0, hz + 80); hg.addColorStop(0, rgb(P.seaTop, 0)); hg.addColorStop(.5, rgb(P.seaTop, .45)); hg.addColorStop(1, rgb(P.seaTop, 0)); ctx.fillStyle = hg; ctx.fillRect(0, hz - 60, W, 140);
  return { vp };
}

// ---------- TV in a shop window ----------
function drawTV(ctx, T, o = {}) {
  const t = T.t, P = GPAL.dread;
  // dim shop wall
  const bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#12183a'); bg.addColorStop(1, '#0a0d24'); ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  // shutter slats
  ctx.fillStyle = 'rgba(255,255,255,.03)'; for (let y = 0; y < H; y += 22) ctx.fillRect(0, y, W, 3);
  const cx = W / 2 + (o.dx ?? 0), cy = H / 2 - 10, w = 1180, h = 760;
  // TV body
  ctx.fillStyle = '#242a54'; ctx.beginPath(); ctx.roundRect(cx - w / 2 - 36, cy - h / 2 - 36, w + 72, h + 90, 46); ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  // screen
  ctx.save(); ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, 30); ctx.clip();
  ctx.fillStyle = '#060a1c'; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  const sg = ctx.createRadialGradient(cx, cy, 80, cx, cy, 700); sg.addColorStop(0, 'rgba(255,60,60,.28)'); sg.addColorStop(1, 'rgba(255,60,60,0)'); ctx.fillStyle = sg; ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  // warning band
  const flash = (Math.floor(t * 2) % 2) ? 1 : .55;
  ctx.fillStyle = `rgba(230,40,40,${.9 * flash})`; ctx.fillRect(cx - w / 2, cy - h / 2 + 50, w, 90);
  drawText(ctx, 'EVERYONE INDOORS', cx, cy - h / 2 + 124, 54, { w: .1, color: '#fff', align: 'center', track: .2 });
  // countdown digits
  const rem = o.remain ?? 1080 - t * 60, mm = Math.max(0, Math.floor(rem / 60)), ss = Math.max(0, Math.floor(rem % 60));
  const str = '00:' + String(mm).padStart(2, '0') + ':' + String(ss).padStart(2, '0');
  drawText(ctx, str, cx, cy + 120, 230, { w: .1, color: '#fff7e0', align: 'center', track: .12, glow: { color: '#ff8a6a', r: 26 } });
  drawText(ctx, 'ASCENSION IN', cx, cy - 128, 40, { w: .09, color: 'rgba(255,200,190,.9)', align: 'center', track: .4 });
  // ticker
  ctx.fillStyle = 'rgba(255,255,255,.1)'; ctx.fillRect(cx - w / 2, cy + h / 2 - 90, w, 60);
  const tick = 'ALL CITIZENS MOVE TO SHELTER ///  DO NOT LOOK AT THE SKY ///  ALL CITIZENS MOVE TO SHELTER ///  ';
  drawText(ctx, tick + tick, cx - w / 2 - mod(t * 160, 1400), cy + h / 2 - 48, 34, { w: .09, color: 'rgba(255,255,255,.85)', track: .2 });
  // scanlines + glare
  ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let y = cy - h / 2; y < cy + h / 2; y += 6) ctx.fillRect(cx - w / 2, y, w, 2);
  const gl = ctx.createLinearGradient(cx - w / 2, cy - h / 2, cx, cy); gl.addColorStop(0, 'rgba(255,255,255,.16)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = gl; ctx.beginPath(); ctx.moveTo(cx - w / 2, cy - h / 2); ctx.lineTo(cx + 140, cy - h / 2); ctx.lineTo(cx - w / 2, cy + 300); ctx.fill();
  ctx.restore();
  glow(ctx, cx, cy, 900, '#ff4a4a', .12);
}
