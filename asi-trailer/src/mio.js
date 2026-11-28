// ---------- mio.js : MIO character rig (back view, face, extreme eye close-up, jar, hands) ----------
const INK = '#0e1020';
const MIO = {
  skin: { base: '#ffe1cd', shade: '#f2a99c', hi: '#fff3ea' },
  hair: { base: '#1e2c4e', shade: '#0e1731', hi: '#5d8ad0' },
  coat: { base: '#f27a40', shade: '#b8432d', hi: '#ffbd72' },
  coatIn: { base: '#fff0d8', shade: '#e0b99e', hi: '#ffffff' },
  sock: { base: '#263a60', shade: '#141f3f', hi: '#4a6aa0' },
  boot: { base: '#58383c', shade: '#2c1a20', hi: '#8c6068' },
  rib: { base: '#fdf6ec', shade: '#d6c0bc', hi: '#ffffff' },
};

// character layer (so tint / rim / glow only affect Mio, not the background)
let LAYER = null;
function ensureLayer(w, h) {
  if (!LAYER || LAYER.canvas.width !== w || LAYER.canvas.height !== h) LAYER = mkCtx(w, h);
  return LAYER;
}
function charLayer(ctx, fn, post, blurPx) {
  const m = ctx.getTransform(), w = ctx.canvas.width, h = ctx.canvas.height, L = ensureLayer(w, h);
  L.setTransform(1, 0, 0, 1, 0, 0); L.globalCompositeOperation = 'source-over'; L.globalAlpha = 1; L.clearRect(0, 0, w, h);
  L.setTransform(m); fn(L);
  L.setTransform(1, 0, 0, 1, 0, 0);
  if (post) post(L, w, h);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); if (blurPx) ctx.filter = `blur(${blurPx}px)`; ctx.drawImage(L.canvas, 0, 0); ctx.restore();
}
// tint a layer's pixels (cool shade / silhouette)
function layerTint(color, a) { return (L, w, h) => { L.globalCompositeOperation = 'source-atop'; L.fillStyle = rgb(color, a); L.fillRect(0, 0, w, h); L.globalCompositeOperation = 'source-over'; }; }
// rim light: shift layer toward light, keep only the sliver outside the original
function layerRim(color, dx, dy, a = 1) {
  return (L, w, h) => {
    const t = tmpCtx('rim', w, h); t.clearRect(0, 0, w, h); t.drawImage(L.canvas, 0, 0);
    t.globalCompositeOperation = 'source-in'; t.fillStyle = rgb(color, a); t.fillRect(0, 0, w, h);
    t.globalCompositeOperation = 'destination-out'; t.drawImage(L.canvas, dx, dy);
    L.globalCompositeOperation = 'source-atop'; L.drawImage(t.canvas, 0, 0); L.globalCompositeOperation = 'source-over';
  };
}

// ---------- Jar of fireflies ----------
function drawJar(ctx, x, y, s, t, o = {}) {
  // (x,y) = top-centre of the lid ring; jar height ~ 11s, width 7.5s
  const w = 7.5 * s, h = 10 * s, lw = Math.max(1.2, s * .28), open = o.open ?? 0;
  ctx.save(); ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot);
  // cord
  if (o.cord !== false) strokePts(ctx, [[0, -s * 1.5], [0, 0]], lw * .9, INK);
  // body
  const body = catmull([[-w / 2, 1.5 * s], [w / 2, 1.5 * s], [w / 2 + .3 * s, 4 * s], [w / 2, 9 * s], [w / 2 - 1.2 * s, 11.2 * s], [-w / 2 + 1.2 * s, 11.2 * s], [-w / 2, 9 * s], [-w / 2 - .3 * s, 4 * s]], true, 6);
  ctx.beginPath(); polyPath(ctx, body, true); ctx.fillStyle = 'rgba(80,120,160,0.32)'; ctx.fill();
  // fireflies inside
  const n = o.n ?? 8, lit = o.lit ?? 1;
  ctx.save(); ctx.beginPath(); polyPath(ctx, body, true); ctx.clip();
  const bg = ctx.createRadialGradient(0, 6.5 * s, 0, 0, 6.5 * s, 7 * s);
  bg.addColorStop(0, `rgba(220,255,120,${.2 * lit})`); bg.addColorStop(1, 'rgba(220,255,120,0)');
  ctx.fillStyle = bg; ctx.fillRect(-w, 0, w * 2, h * 1.4);
  for (let i = 0; i < n; i++) {
    const r = hash1(i * 17 + 3), ph = r * 20, fx = Math.sin(t * (.9 + r) + ph) * 2.6 * s, fy = 6.5 * s + Math.cos(t * (.7 + r * .6) + ph * 1.3) * 3.2 * s;
    const bl = Math.pow(.5 + .5 * Math.sin(t * (2.2 + r * 2) + ph), 2) * lit;
    glow(ctx, fx, fy, s * (1.5 + 1.6 * bl), '#d6ff63', .3 + .5 * bl);
    disc(ctx, fx, fy, s * .32, `rgba(255,255,225,${.4 + .6 * bl})`);
  }
  ctx.restore();
  // glass highlights
  ctx.lineCap = 'round';
  strokePts(ctx, [[-w / 2 + .9 * s, 3 * s], [-w / 2 + .9 * s, 8 * s]], Math.max(1, s * .45), 'rgba(255,255,255,.85)');
  strokePts(ctx, [[w / 2 - 1 * s, 3.5 * s], [w / 2 - 1 * s, 4.6 * s]], Math.max(1, s * .35), 'rgba(255,255,255,.7)');
  // outline
  inkOutline(ctx, body, () => lw * .7, INK);
  // lid
  const lidLift = open * 8 * s, lidRot = open * -.6;
  ctx.save(); ctx.translate(0, -lidLift); ctx.rotate(lidRot);
  const lid = [[-w / 2 - .4 * s, 1.5 * s], [w / 2 + .4 * s, 1.5 * s], [w / 2 + .4 * s, -.4 * s], [-w / 2 - .4 * s, -.4 * s]];
  celShape(ctx, lid, { base: '#d9b25a', shade: '#8a6a2a', hi: '#fff0b0' }, { L: [-.5, -.8], s: s * .6, h: s * .22, line: { w: lw, color: INK } });
  ctx.restore();
  ctx.restore();
}

// ---------- BACK VIEW (full body) ----------
// o: x,y feet, s px/unit (height 100u), t time (twos), wind 0..1, wd wind dir (+1 right), walk phase (null=stand), jar (bool), L light, flip
function drawMioBack(ctx, o) {
  const s = o.s, tt = o.t || 0, w = o.wind ?? .3, wd = o.wd ?? 1, fx = o.flip ? -1 : 1, lw = Math.max(1.1, s * .26) * (o.lwK ?? 1);
  const L = o.L || [-.6, -.7], Lo = { L, s: s * 2.2, h: s * .9, line: { w: lw, color: INK, k: .9 } };
  const T = p => [o.x + p[0] * s * fx, o.y + p[1] * s];
  const poly = (pts, seg = 6) => catmull(pts.map(T), true, seg);
  const wph = o.walk == null ? null : o.walk;
  const bob = wph == null ? 0 : Math.abs(Math.sin(wph * TAU)) * -.9;
  const sway = wph == null ? 0 : Math.sin(wph * TAU) * .9;
  const flutter = (a, k, sp, ph = 0) => Math.sin(tt * sp + k + ph) * a * Math.max(w, .4);
  ctx.save();
  // ---- sash tails (behind) ----
  for (const side of [-1, 1]) {
    const pts = [], pts2 = [];
    const Ls = 42 + (side > 0 ? 7 : 0);
    for (let j = 0; j <= 9; j++) {
      const q = j / 9;
      const px = Math.sin(q * 4.2 + side) * 3.4 * (.5 + w) + side * (5.5 + q * 3.5 * (1 - w * .6)) + wd * (q * q * Ls * .7 * (.2 + .8 * w)) + flutter(6.5 * q, -q * 5.2, 9, side) + flutter(2.4 * q, -q * 11, 13, side * 2) + sway * .3;
      const py = -52 + bob + q * Ls * (.95 - .5 * w) + flutter(1.8 * q, -q * 4, 7, side);
      pts.push(T([px, py]));
    }
    taper(ctx, catmull(pts, false, 4), s * 6.6, INK, { a: .08, b: .12, w0: .5, w1: .55 });
    taper(ctx, catmull(pts, false, 4), s * 5.2, MIO.rib.base, { a: .08, b: .12, w0: .5, w1: .5 });
    // cel shade strip on one edge
    const sh = pts.map((p, i) => [p[0] + (i * .3 - 1) * s * .5 * wd, p[1] + s * .5]);
    taper(ctx, catmull(sh, false, 4), s * 1.4, MIO.rib.shade, { a: .2, b: .4, w0: .3, w1: 0 });
  }
  // ---- legs ----
  const legs = [-1, 1];
  for (const side of legs) {
    const ph = wph == null ? 0 : mod(wph + (side > 0 ? .5 : 0), 1);
    const lift = wph == null ? 0 : Math.max(0, Math.sin(ph * TAU)) * 4.2, fwd = wph == null ? 0 : Math.cos(ph * TAU) * 2.0;
    const cx = side * 4.6 + sway * .4;
    const thigh = poly([[cx - 4.3, -45 + bob], [cx + 4.3, -45 + bob], [cx + 3.1, -33], [cx + 2.6 + fwd * .1, -12 - lift], [cx - 2.6 + fwd * .1, -12 - lift], [cx - 3.2, -33]], 5);
    celShape(ctx, thigh, MIO.skin, { ...Lo, line: { w: lw, color: INK } });
    const sock = poly([[cx - 4.0, -35 + bob * .5], [cx + 4.0, -35 + bob * .5], [cx + 3.0, -26], [cx + 2.6 + fwd * .1, -11 - lift], [cx - 2.6 + fwd * .1, -11 - lift], [cx - 3.1, -26]], 5);
    celShape(ctx, sock, MIO.sock, { ...Lo, line: { w: lw, color: INK } });
    const boot = poly([[cx - 3.6 + fwd * .1, -12.5 - lift], [cx + 3.6 + fwd * .1, -12.5 - lift], [cx + 4.2, -6 - lift * .7], [cx + 4.6, -lift * .3], [cx - 4.6, -lift * .3], [cx - 4.2, -6 - lift * .7]], 5);
    celShape(ctx, boot, MIO.boot, { ...Lo, line: { w: lw, color: INK } });
    // sole
    taper(ctx, [T([cx - 4.8, -lift * .3 + .2]), T([cx + 4.8, -lift * .3 + .2])], s * 1.3, INK, { a: .1, b: .1, w0: .8, w1: .8 });
  }
  // ---- back arm (right of viewer) ----
  const armSw = wph == null ? flutter(.8, 0, 3.1) : Math.sin(wph * TAU) * 2.2;
  const armR = poly([[11.5, -80 + bob], [15.5, -76 + bob], [17.5, -62 + bob], [18.5 + armSw * .4, -50], [14.2 + armSw * .4, -49], [13, -62 + bob], [10.5, -74 + bob]], 5);
  celShape(ctx, armR, MIO.coat, { ...Lo, line: { w: lw, color: INK } });
  celShape(ctx, poly([[14.0 + armSw * .4, -50.5], [18.8 + armSw * .4, -51.5], [18.6 + armSw * .4, -47.2], [14.3 + armSw * .4, -46.8]], 4), MIO.coatIn, { ...Lo, s: s * .8, line: { w: lw, color: INK } });
  // ---- coat body ----
  const hemW = (k) => flutter(.9, k, 8) + (wph == null ? 0 : Math.sin(wph * TAU + k) * .7);
  const hemL = -17.5 - hemW(0) * wd * .3, hemR = 17.5 + hemW(1) * wd * .5 + w * wd * 1.8;
  const coat = poly([[-4.6, -85 + bob], [-12.5, -81 + bob], [-14.2, -70 + bob], [-13, -58 + bob], [hemL + sway * .3, -43.5 + hemW(2) * .4], [-8, -41.5 + hemW(3) * .6], [0, -42.4 + hemW(4) * .5], [8, -41.6 + hemW(5) * .6], [hemR + sway * .3, -43.5 + hemW(6) * .4], [13, -58 + bob], [14.2, -70 + bob], [12.5, -81 + bob], [4.6, -85 + bob]], 5);
  celShape(ctx, coat, MIO.coat, { ...Lo, after: (c) => {
    // back seam + yoke lines
    strokePts(c, [T([0, -82 + bob]), T([.2, -62 + bob]), T([0, -42])], Math.max(1, lw * .6), 'rgba(110,30,20,.55)');
    taper(c, [T([-12, -64 + bob]), T([-6, -62 + bob]), T([0, -62.4 + bob]), T([6, -62 + bob]), T([12, -64 + bob])], s * .8, 'rgba(110,30,20,.45)', { a: .1, b: .1, w0: .5, w1: .5 });
    // hem trim (cream)
    taper(c, [T([hemL + .6, -45.5]), T([-8, -43.8 + hemW(3) * .5]), T([0, -44.6]), T([8, -43.8 + hemW(5) * .5]), T([hemR - .6, -45.5])], s * 1.6, 'rgba(255,240,216,.95)', { a: .06, b: .06, w0: 1, w1: 1 });
  } });
  // ---- front arm (left of viewer) holding jar ----
  const aSw = wph == null ? flutter(.7, 1, 3.7) : -Math.sin(wph * TAU) * 2.0;
  const armL = poly([[-11.5, -80 + bob], [-15.8, -76 + bob], [-17.6, -62 + bob], [-17.2 + aSw * .3, -50], [-12.6 + aSw * .3, -49.5], [-12.8, -62 + bob], [-10.5, -74 + bob]], 5);
  celShape(ctx, armL, MIO.coat, { ...Lo, line: { w: lw, color: INK } });
  celShape(ctx, poly([[-17.6 + aSw * .3, -50.6], [-12.4 + aSw * .3, -50], [-12.4 + aSw * .3, -46.3], [-17.4 + aSw * .3, -46.7]], 4), MIO.coatIn, { ...Lo, s: s * .8, line: { w: lw, color: INK } });
  if (o.jar !== false) {
    const jp = T([-15 + aSw * .3, -46.2]);
    const swing = (wph == null ? Math.sin(tt * 2.1) * .06 : Math.sin(wph * TAU + 1) * .18) - w * wd * .1;
    drawJar(ctx, jp[0], jp[1], s * .72 * fx, tt, { rot: swing * fx, lit: o.jarLit ?? 1, open: o.jarOpen ?? 0, n: 7 });
  }
  // ---- hood bundle ----
  celShape(ctx, poly([[-7.5, -86 + bob], [7.5, -86 + bob], [8.8, -80 + bob], [0, -76.6 + bob], [-8.8, -80 + bob]], 5), MIO.coat, { ...Lo, line: { w: lw, color: INK } });
  // ---- neck ----
  celShape(ctx, poly([[-3.2, -88 + bob], [3.2, -88 + bob], [3.4, -83 + bob], [-3.4, -83 + bob]], 4), MIO.skin, { ...Lo, s: s * 1.6, line: { w: lw * .8, color: INK } });
  // ---- ponytail ----
  const hb = [-6.6, -95.2 + bob];
  const tail = [];
  const tl = 27;
  for (let j = 0; j <= 7; j++) {
    const q = j / 7;
    tail.push(T([hb[0] - 3.2 * Math.sin(q * 3) * (1 - w * .6) + wd * (q * q * 24 * w) + flutter(2.6 * q, -q * 5, 8.5), hb[1] + q * tl * (1 - .45 * w) + flutter(1.2 * q, -q * 3, 6)]));
  }
  const tcen = catmull(tail, false, 4);
  taper(ctx, tcen, s * 8.4, INK, { a: .1, b: .55, w0: .5, w1: 0 });
  taper(ctx, tcen, s * 7.1, MIO.hair.base, { a: .1, b: .55, w0: .5, w1: 0 });
  taper(ctx, tcen.map((p, i) => [p[0] + s * 1.0 * wd, p[1]]), s * 2.2, MIO.hair.shade, { a: .2, b: .5, w0: .8, w1: 0 });
  taper(ctx, tcen.slice(0, Math.floor(tcen.length * .55)).map(p => [p[0] - s * 1.3 * wd, p[1]]), s * 1.4, MIO.hair.hi, { a: .1, b: .5, w0: .4, w1: 0 });
  // ---- head (back of head hair) ----
  const HK = 1.13, HT = p => [p[0] * HK, -94.5 + (p[1] + 94.5) * HK + bob];
  const head = poly([[-9.2, -94], [-8.4, -100.5], [-4, -104], [4, -104], [8.4, -100.5], [9.2, -94], [8.6, -88.6], [5.4, -85.4], [0, -84.8], [-5.4, -85.4], [-8.6, -88.6]].map(HT).map(p => [p[0], p[1] - bob]), 6);
  celShape(ctx, head, MIO.hair, { ...Lo, s: s * 2.8, h: s * 1.1, line: { w: lw, color: INK } });
  // bob locks at the nape (pointed)
  for (const [x0, tx, ty] of [[-7.4, -7.9, -81.4], [-3.6, -4.2, -80.4], [.2, .3, -80], [4, 4.6, -80.6], [7.6, 8.4, -82]]) {
    const pa = HT([x0 - 2.0, -87]), pb = HT([x0 + 2.0, -87]), pt = HT([tx, ty + flutter(.35, x0, 8)]);
    const lock = catmull([T(pa), T([lerp(pa[0], pt[0], .5) - .6, lerp(pa[1], pt[1], .5)]), T(pt), T([lerp(pb[0], pt[0], .5) + .6, lerp(pb[1], pt[1], .5)]), T(pb)], true, 4);
    celShape(ctx, lock, MIO.hair, { ...Lo, s: s * 1.2, line: { w: lw * .9, color: INK } });
  }
  // angel-ring highlight band
  taper(ctx, catmull([T(HT([-6.4, -96.2])), T(HT([-2.4, -99.4])), T(HT([2.6, -99.6])), T(HT([6.6, -96.6]))], false, 6), s * 2.2, 'rgba(125,165,230,.9)', { a: .3, b: .3, w0: .1, w1: .1 });
  taper(ctx, catmull([T(HT([-5.2, -92.6])), T(HT([-1.4, -94.6])), T(HT([3, -94.6]))], false, 6), s * .8, 'rgba(125,165,230,.55)', { a: .3, b: .4, w0: .1, w1: .1 });
  // ribbon + bow
  const rb = T([hb[0] * 1.13 + .2, -94.5 + (hb[1] + 94.5 - bob) * 1.13 + bob]);
  celShape(ctx, [[rb[0] - s * 1.8, rb[1] - s * 1.5], [rb[0] + s * 1.5, rb[1] - s * 1.6], [rb[0] + s * 1.7, rb[1] + s * 1.6], [rb[0] - s * 1.6, rb[1] + s * 1.5]], MIO.rib, { ...Lo, s: s * .8, line: { w: lw * .9, color: INK } });
  for (const sd of [-1, 1]) {
    const bp = [rb, [rb[0] + sd * s * 3.6, rb[1] - s * 2.6 + flutter(.4 * s, sd, 9)], [rb[0] + sd * s * 5.4 + wd * s * w * 1.2, rb[1] + s * .4], [rb[0] + sd * s * 3, rb[1] + s * 2.2], rb];
    celShape(ctx, catmull(bp, true, 5), MIO.rib, { ...Lo, s: s * .9, line: { w: lw * .8, color: INK } });
  }
  ctx.restore();
}

// ---------- FACE (front, head & shoulders). Units: face centre (0,0), ~86u tall. ----------
// o: x,y,s, t (twos), expr {eo (eye open 0..1), smile (-1..1), brow (-1..1), look [lx,ly], blush, tear}, wind, tilt, L, refl (fn(ctx,cx,cy,r) draws iris reflection), shock
function drawMioFace(ctx, o) {
  const s = o.s, tt = o.t || 0, ex = o.expr || {}, eo = ex.eo ?? 1, sm = ex.smile ?? 0, br = ex.brow ?? 0, lk = ex.look || [0, 0], w = o.wind ?? .2;
  const lw = Math.max(1.2, s * .3), L = o.L || [-.55, -.8], Lo = { L, s: s * 3.2, h: s * 1.3, line: { w: lw, color: INK, k: .9 } };
  const tilt = o.tilt || 0;
  ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(tilt); if (o.flip) ctx.scale(-1, 1);
  const T = p => [p[0] * s, p[1] * s];
  const poly = (pts, seg = 6) => catmull(pts.map(T), true, seg);
  const sw = (k, sp = 5) => Math.sin(tt * sp + k) * w;
  // --- back hair mass ---
  const backHair = poly([[-47, -8], [-49, -30], [-40, -52], [-22, -63], [0, -66], [22, -63], [40, -52], [49, -30], [47, -8], [51, 22 + sw(1) * 2], [49, 52 + sw(2) * 3], [30, 58], [0, 60], [-30, 58], [-50, 52 + sw(3) * 3], [-51, 22 + sw(4) * 2]], 6);
  celShape(ctx, backHair, MIO.hair, { ...Lo, s: s * 4 });
  // --- shoulders / coat ---
  const coat = poly([[-70, 120], [-66, 82], [-48, 62], [-26, 52], [-12, 50], [0, 56], [12, 50], [26, 52], [48, 62], [66, 82], [70, 120]], 5);
  celShape(ctx, coat, MIO.coat, { ...Lo });
  // collar (cream lining) V
  celShape(ctx, poly([[-24, 52], [-10, 49], [0, 57], [10, 49], [24, 52], [18, 66], [0, 80], [-18, 66]], 5), MIO.coatIn, { ...Lo, s: s * 1.6 });
  // neck
  const neck = poly([[-11, 28], [11, 28], [12, 46], [0, 58], [-12, 46]], 5);
  celShape(ctx, neck, MIO.skin, { ...Lo, s: s * 2, after: (c) => { c.fillStyle = 'rgba(214,120,110,.55)'; c.beginPath(); polyPath(c, poly([[-13, 26], [13, 26], [13, 40], [0, 44], [-13, 40]], 4), true); c.fill(); } });
  // --- face ---
  const faceP = [[0, -44], [18, -42], [33, -32], [38, -14], [37, 6], [32, 20], [22, 32], [10, 40], [0, 42], [-10, 40], [-22, 32], [-32, 20], [-37, 6], [-38, -14], [-33, -32], [-18, -42]];
  const face = poly(faceP, 6);
  // bangs (defined first so they can cast shadow)
  const lockPts = (r0, r1, tip, bend) => {
    const m0 = [lerp(r0[0], tip[0], .55) - bend, lerp(r0[1], tip[1], .55)], m1 = [lerp(r1[0], tip[0], .55) - bend * .6, lerp(r1[1], tip[1], .55)];
    return poly([r0, m0, tip, m1, r1, [lerp(r0[0], r1[0], .5), (r0[1] + r1[1]) / 2 - 8]], 5);
  };
  const bangs = [
    [[-40, -34], [-27, -44], [-37, -8 + sw(0) * .6], -2],
    [[-30, -44], [-14, -46], [-23, -9 + sw(1) * .6], -3],
    [[-16, -46], [-2, -46], [-9, -12 + sw(2) * .6], -2],
    [[-4, -46], [10, -45], [6, -11 + sw(3) * .6], 1],
    [[8, -45], [24, -44], [24, -7 + sw(4) * .6], 3],
    [[22, -44], [40, -33], [38, -3 + sw(5) * .6], 3],
  ].map(b => lockPts(b[0], b[1], b[2], b[3]));
  celShape(ctx, face, MIO.skin, { ...Lo, s: s * 5, h: 0, line: { w: lw * .9, color: INK, k: .6 }, after: (c) => {
    // hair shadow on forehead
    c.fillStyle = 'rgba(214,120,110,.6)';
    for (const b of bangs) { c.beginPath(); polyPath(c, shiftPts(b, s * 1.5, s * 5), true); c.fill(); }
    // blush
    const bl = (ex.blush ?? .5);
    for (const sd of [-1, 1]) { c.fillStyle = `rgba(255,120,130,${.38 * bl})`; c.beginPath(); c.ellipse(sd * 25 * s, 16 * s, 8 * s, 4 * s, 0, 0, TAU); c.fill(); c.fillStyle = `rgba(255,160,160,${.35 * bl})`; c.beginPath(); c.ellipse(sd * 25 * s - sd * 1 * s, 15 * s, 5 * s, 2.2 * s, 0, 0, TAU); c.fill(); }
  } });
  // --- eyes ---
  const iris = (sd) => {
    const cx = sd * 18, cy = 3;
    // almond geometry (outer corner at |x|=31, inner at 6)
    const oc = [cx + sd * 13, cy - 1], ic = [cx - sd * 12, cy - .5];
    const top = (k) => lerp(cy, k, eo);
    const up = [[oc[0], oc[1]], [cx + sd * 9, top(cy - 8.6)], [cx, top(cy - 11.6)], [cx - sd * 8, top(cy - 9)], [ic[0], ic[1]]];
    const lo = [[ic[0], ic[1]], [cx - sd * 7, top(cy + 7.5) + (1 - eo) * 0], [cx, cy + 9.5 - (1 - eo) * 4], [cx + sd * 8, cy + 8 - (1 - eo) * 3], [oc[0], oc[1]]];
    const eye = poly(up.concat(lo.slice(1, 4)), 6);
    ctx.save(); ctx.beginPath(); polyPath(ctx, eye, true); ctx.fillStyle = '#fffaf4'; ctx.fill(); ctx.clip();
    // sclera shadow under lid
    ctx.fillStyle = 'rgba(160,140,180,.5)'; ctx.beginPath(); ctx.rect((cx - 16) * s, (cy - 14) * s, 32 * s, (6 + (cy - top(cy - 9)) * -0 + 2 * eo) * s); ctx.fill();
    // iris
    const ix = (cx + lk[0] * 3.4) * s, iy = (cy + .6 + lk[1] * 2.4) * s, rx = 7.6 * s * (ex.irisK ?? 1), ry = 9.4 * s * (ex.irisK ?? 1);
    const g = ctx.createLinearGradient(0, iy - ry, 0, iy + ry);
    g.addColorStop(0, '#0f1c3e'); g.addColorStop(.45, '#27648c'); g.addColorStop(1, '#79e0d4');
    ctx.beginPath(); ctx.ellipse(ix, iy, rx, ry, 0, 0, TAU); ctx.fillStyle = g; ctx.fill();
    if (o.refl) { ctx.save(); ctx.beginPath(); ctx.ellipse(ix, iy, rx, ry, 0, 0, TAU); ctx.clip(); ctx.globalAlpha = .32; o.refl(ctx, ix, iy, rx, sd); ctx.restore(); }
    // radial streaks
    ctx.strokeStyle = 'rgba(10,25,60,.35)'; ctx.lineWidth = Math.max(.6, s * .25);
    for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * rx * .35, iy + Math.sin(a) * ry * .35); ctx.lineTo(ix + Math.cos(a) * rx * .95, iy + Math.sin(a) * ry * .95); ctx.stroke(); }
    // pupil
    const pk = ex.pupil ?? 1;
    ctx.beginPath(); ctx.ellipse(ix, iy + .3 * s, 3.1 * s * pk, 4.2 * s * pk, 0, 0, TAU); ctx.fillStyle = '#050a1c'; ctx.fill();
    // lid shadow on iris
    ctx.fillStyle = 'rgba(8,14,40,.42)'; ctx.beginPath(); ctx.ellipse(ix, iy - ry * .62, rx * 1.1, ry * .5, 0, 0, TAU); ctx.fill();
    // highlights
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ix - 2.7 * s, iy - 3.6 * s, 2.9 * s, 2.5 * s, -.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(ix + 3.2 * s, iy + 4.1 * s, 1.35 * s, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(ix + 1 * s, iy + 6.4 * s, 4 * s, 1.1 * s, 0, 0, TAU); ctx.fill();
    ctx.restore();
    // lash line (thick tapered) + flick
    const lash = catmull(up.map(T), false, 6);
    taper(ctx, lash.slice().reverse(), s * 3.0, INK, { a: .2, b: .55, w0: .9, w1: .15 });
    taper(ctx, catmull([T(oc), T([oc[0] + sd * 4, oc[1] - 2.2 * eo]), T([oc[0] + sd * 7, oc[1] - 3.8 * eo])], false, 5), s * 1.6, INK, { a: .1, b: .4, w0: .7, w1: 0 });
    taper(ctx, catmull([T([oc[0] - sd * 2.5, oc[1] - 2.6 * eo]), T([oc[0] + sd * 1.4, oc[1] - 5.8 * eo]), T([oc[0] + sd * 4.4, oc[1] - 6.8 * eo])], false, 5), s * 1.2, INK, { a: .1, b: .4, w0: .7, w1: 0 });
    // lower lid hint
    taper(ctx, catmull(lo.slice(1, 4).map(T), false, 6), s * .9, 'rgba(60,40,70,.8)', { a: .3, b: .4, w0: .1, w1: .1 });
    // double-lid crease
    taper(ctx, catmull([T([cx - sd * 9, top(cy - 13.2)]), T([cx, top(cy - 15)]), T([cx + sd * 9, top(cy - 12)])], false, 6), s * .8, 'rgba(110,60,70,.65)', { a: .3, b: .3, w0: .1, w1: .1 });
    // tear
    if (ex.tear) { const tp = ex.tear; ctx.fillStyle = 'rgba(190,235,255,.9)'; ctx.beginPath(); ctx.ellipse((cx + sd * 4) * s, (cy + 9 + tp * 14) * s, 1.6 * s, 2.6 * s, 0, 0, TAU); ctx.fill(); }
  };
  iris(-1); iris(1);
  // brows
  for (const sd of [-1, 1]) {
    const by = -18 - br * 3 + (sd > 0 ? (ex.browR ?? 0) : 0);
    taper(ctx, catmull([T([sd * 31, by + 1.6 + br * 1.2]), T([sd * 20, by - 1.8 - br * 1.4]), T([sd * 9, by + .6 - br * 2.8])], false, 6), s * 1.9, MIO.hair.base, { a: .25, b: .55, w0: .5, w1: .1 });
  }
  // nose
  taper(ctx, [T([-.8, 14]), T([-1.8, 18.4]), T([.6, 19.2])], s * .9, 'rgba(190,100,100,.8)', { a: .3, b: .3, w0: .2, w1: .2 });
  // mouth
  const my = 29, mw = 6.5 + sm * 2.2;
  if (sm > .55) {
    const m = catmull([T([-mw, my - .6]), T([-mw * .5, my + 2.8]), T([0, my + 4.4 + sm]), T([mw * .5, my + 2.8]), T([mw, my - .6])], true, 6);
    ctx.beginPath(); polyPath(ctx, m, true); ctx.fillStyle = '#7a2438'; ctx.fill();
    ctx.save(); ctx.clip(); ctx.fillStyle = '#ff8896'; ctx.beginPath(); ctx.ellipse(0, (my + 5.2 + sm) * s, mw * .5 * s, 2 * s, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(-mw * s, (my - 1) * s, mw * 2 * s, 1.5 * s); ctx.restore();
    strokePts(ctx, m, Math.max(1, s * .7), INK, true);
  } else {
    taper(ctx, catmull([T([-mw, my - .4 + sm * -1.6]), T([-mw * .4, my + .8 + sm * 1.4]), T([mw * .4, my + .8 + sm * 1.4]), T([mw, my - .4 + sm * -1.6])], false, 6), s * 1.5, '#a8434f', { a: .2, b: .2, w0: .3, w1: .3 });
  }
  // --- bangs on top ---
  bangs.forEach((b, i) => {
    celShape(ctx, b, MIO.hair, { ...Lo, s: s * 2.6, h: s * 1.1, line: { w: lw * .9, color: INK } });
  });
  // fringe cap (top of head, covers hairline)
  celShape(ctx, poly([[-42, -30], [-36, -50], [-18, -62], [0, -65], [18, -62], [36, -50], [42, -30], [36, -40], [20, -46], [0, -47], [-20, -46], [-36, -40]], 5), MIO.hair, { ...Lo, s: s * 3, h: s * 1.2, line: { w: lw, color: INK } });
  // angel-ring highlights
  taper(ctx, catmull([T([-30, -48]), T([-14, -57]), T([4, -59]), T([22, -55]), T([34, -46])], false, 6), s * 3.4, 'rgba(130,170,235,.85)', { a: .3, b: .3, w0: .05, w1: .05 });
  taper(ctx, catmull([T([-20, -38]), T([-9, -42]), T([2, -41])], false, 6), s * 1.3, 'rgba(130,170,235,.6)', { a: .3, b: .4, w0: .05, w1: .05 });
  // side locks
  for (const sd of [-1, 1]) {
    const pts = catmull([T([sd * 38, -34]), T([sd * 44, -10]), T([sd * 43, 14 + sw(sd) * 2]), T([sd * 40, 38 + sw(sd + 1) * 3])], false, 6);
    taper(ctx, pts, s * 11, INK, { a: .08, b: .65, w0: .5, w1: 0 });
    taper(ctx, pts, s * 9.4, MIO.hair.base, { a: .08, b: .65, w0: .5, w1: 0 });
    taper(ctx, pts.map(p => [p[0] + sd * s * 2, p[1]]), s * 2.6, MIO.hair.shade, { a: .1, b: .6, w0: .5, w1: 0 });
  }
  // ahoge
  taper(ctx, catmull([T([2, -64]), T([6, -74 + sw(7) * 3]), T([2, -82 + sw(8) * 4]), T([9, -90 + sw(9) * 5])], false, 6), s * 3.6, INK, { a: .1, b: .7, w0: .7, w1: 0 });
  taper(ctx, catmull([T([2, -64]), T([6, -74 + sw(7) * 3]), T([2, -82 + sw(8) * 4]), T([9, -90 + sw(9) * 5])], false, 6), s * 2.4, MIO.hair.base, { a: .1, b: .7, w0: .7, w1: 0 });
  // ribbon at side (viewer's left)
  const rr = T([-43, -22]);
  for (const sd of [-1, 1]) celShape(ctx, catmull([rr, [rr[0] + sd * s * 8, rr[1] - s * 6], [rr[0] + sd * s * 13, rr[1] + s * 1], [rr[0] + sd * s * 8, rr[1] + s * 7], rr], true, 5), MIO.rib, { ...Lo, s: s * 1.6, line: { w: lw * .9, color: INK } });
  celShape(ctx, [[rr[0] - s * 3, rr[1] - s * 3.4], [rr[0] + s * 3, rr[1] - s * 3.4], [rr[0] + s * 3, rr[1] + s * 3.4], [rr[0] - s * 3, rr[1] + s * 3.4]], MIO.rib, { ...Lo, s: s * 1, line: { w: lw * .9, color: INK } });
  ctx.restore();
}

// ---------- EXTREME EYE CLOSE-UP ----------
// o: x,y,w (eye width px), open 0..1, look [lx,ly], pupil (0.4..1.4), refl(ctx,cx,cy,r), tear, flip, t, L
function drawEyeXCU(ctx, o) {
  const W2 = o.w, u = W2 / 100, eo = o.open ?? 1, lk = o.look || [0, 0], pk = o.pupil ?? 1;
  const lw = Math.max(2, u * 1.5);
  ctx.save(); ctx.translate(o.x, o.y); if (o.flip) ctx.scale(-1, 1);
  const T = p => [p[0] * u, p[1] * u];
  // skin backdrop is provided by caller. Eye geometry in units, width 100 (x -50..50)
  const upY = (x, k) => { // upper lid curve (k=open scale)
    const q = x / 50; return lerp(0, -30 * (1 - q * q * .9) * (1 - .15 * q), eo) - 2 * q * q + (x > 0 ? 0 : 0);
  };
  const up = [], lo = [];
  for (let i = 0; i <= 24; i++) {
    const x = -50 + i * 100 / 24, q = x / 50;
    up.push(T([x, -4 + lerp(0, -34 * (1 - Math.pow(Math.abs(q), 2.2)), eo) + (q > .6 ? (q - .6) * 10 : 0) - (q < -.55 ? (q + .55) * -8 : 0)]));
    lo.push(T([x, -4 + 22 * (1 - Math.pow(Math.abs(q), 2.0)) * lerp(.35, 1, eo)]));
  }
  const shape = up.concat(lo.slice().reverse());
  // brow ridge shadow above (cel)
  ctx.save();
  ctx.fillStyle = 'rgba(214,120,110,.28)'; ctx.beginPath(); ctx.moveTo(-62 * u, -20 * u); ctx.quadraticCurveTo(0, -72 * u, 62 * u, -22 * u); ctx.lineTo(62 * u, -4 * u); ctx.lineTo(-62 * u, -4 * u); ctx.fill();
  ctx.beginPath(); polyPath(ctx, shape, true); ctx.fillStyle = '#fffaf4'; ctx.fill(); ctx.clip();
  // eyeball shading (sphere)
  const sg = ctx.createRadialGradient(0, -8 * u, 4 * u, 0, 0, 60 * u); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(150,120,170,.55)');
  ctx.fillStyle = sg; ctx.fillRect(-60 * u, -50 * u, 120 * u, 100 * u);
  // iris
  const ix = lk[0] * 12 * u, iy = -3 * u + lk[1] * 7 * u, r = 28 * u;
  const g = ctx.createLinearGradient(0, iy - r, 0, iy + r); g.addColorStop(0, '#0d1838'); g.addColorStop(.42, '#24608a'); g.addColorStop(1, '#8aeadb');
  ctx.beginPath(); ctx.ellipse(ix, iy, r * .9, r, 0, 0, TAU); ctx.fillStyle = g; ctx.fill();
  if (o.refl) { ctx.save(); ctx.beginPath(); ctx.ellipse(ix, iy, r * .9, r, 0, 0, TAU); ctx.clip(); ctx.globalAlpha = .75; o.refl(ctx, ix, iy, r); ctx.restore(); }
  // limbal ring + radial streaks
  ctx.lineWidth = Math.max(1, u * .55); ctx.strokeStyle = 'rgba(8,20,50,.45)';
  for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, rr0 = r * (.3 + .2 * hash1(k)), rr1 = r * (.78 + .2 * hash1(k + 50)); ctx.beginPath(); ctx.moveTo(ix + Math.cos(a) * rr0 * .9, iy + Math.sin(a) * rr0); ctx.lineTo(ix + Math.cos(a) * rr1 * .9, iy + Math.sin(a) * rr1); ctx.stroke(); }
  ctx.beginPath(); ctx.ellipse(ix, iy, r * .9, r, 0, 0, TAU); ctx.lineWidth = Math.max(2, u * 2.2); ctx.strokeStyle = 'rgba(6,12,36,.85)'; ctx.stroke();
  // pupil
  ctx.beginPath(); ctx.ellipse(ix, iy + u, 10.5 * u * pk, 12.5 * u * pk, 0, 0, TAU); ctx.fillStyle = '#04081a'; ctx.fill();
  // inner bright crescent
  ctx.fillStyle = 'rgba(180,255,240,.35)'; ctx.beginPath(); ctx.ellipse(ix, iy + r * .58, r * .62, r * .3, 0, 0, TAU); ctx.fill();
  // lid shadow
  ctx.fillStyle = 'rgba(8,14,40,.45)'; ctx.beginPath(); ctx.ellipse(ix, iy - r * .75, r * 1.2, r * .55, 0, 0, TAU); ctx.fill();
  // highlights
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(ix - 10 * u, iy - 12 * u, 9 * u, 7.5 * u, -.3, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(ix + 11 * u, iy + 14 * u, 4 * u, 0, TAU); ctx.fill();
  ctx.restore();
  // lash line
  taper(ctx, up, u * 8.5, INK, { a: .16, b: .5, w0: .5, w1: .1 });
  for (const [x0, y0, dx, dy, th] of [[38, -8, 22, -9, 4.4], [30, -18, 18, -17, 3.6], [18, -26, 10, -22, 3], [44, -2, 24, -2, 3.2]]) {
    taper(ctx, catmull([T([x0, y0 * eo - 4]), T([x0 + dx * .5, (y0 + dy * .5) * (.4 + .6 * eo) - 4]), T([x0 + dx, (y0 + dy) * (.4 + .6 * eo) - 4])], false, 5), u * th, INK, { a: .1, b: .4, w0: .8, w1: 0 });
  }
  // lower lid
  taper(ctx, lo.slice(3, 22), u * 2, 'rgba(70,40,70,.8)', { a: .3, b: .4, w0: .1, w1: .1 });
  // crease
  taper(ctx, catmull([T([-40, -34 * eo - 12]), T([-10, -50 * eo - 8]), T([30, -46 * eo - 8]), T([52, -26 * eo - 4])], false, 6), u * 2.2, 'rgba(120,60,70,.6)', { a: .3, b: .3, w0: .1, w1: .1 });
  // brow
  taper(ctx, catmull([T([-52, -64]), T([-20, -86]), T([20, -88]), T([58, -72])], false, 8), u * 9, MIO.hair.base, { a: .25, b: .55, w0: .4, w1: .05 });
  if (o.tear) { const tp = o.tear; ctx.fillStyle = 'rgba(200,240,255,.85)'; ctx.beginPath(); ctx.ellipse(-30 * u, (8 + tp * 30) * u, 4.5 * u, 7 * u, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.ellipse(-31.5 * u, (6 + tp * 30) * u, 1.5 * u, 2.5 * u, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}
