// ---------- mind.js : the ASI. Armillary ring lattice (3D -> 2D), mechanical aperture, small firefly form ----------
const MIND_PAL = {
  day:   { base: '#fff6dc', hi: '#ffffff', shade: '#f0c27a', deep: '#b8803c', ink: '#1a1d4a', back: '#c9a56e', fringeA: '#7ee8ff', fringeB: '#ff8bd8', glow: '#ffe7a8' },
  dusk:  { base: '#ffeecb', hi: '#ffffff', shade: '#e8b06c', deep: '#a86a3a', ink: '#16183e', back: '#b08a5e', fringeA: '#7ee8ff', fringeB: '#ff8bd8', glow: '#ffd890' },
  night: { base: '#e8f4ff', hi: '#ffffff', shade: '#8fb9e8', deep: '#4a6ea8', ink: '#0a0e2a', back: '#5e7fb0', fringeA: '#7ee8ff', fringeB: '#ff8bd8', glow: '#bfe4ff' },
};

// ring parameters are fixed by index (deterministic). Families: halos (face-on mandala), gimbals (thick), meridians, latitudes, core
const MIND_RINGS = (() => {
  const r = mulberry32(4242), a = [];
  const add = (o) => a.push(Object.assign({ th: 0, ph: 0, rr: 1, d: 0, bw: .01, pass: 1, bright: false, w1: 0, w2: 0, A: 0, p: r() * TAU, ticks: 72, bead: false, delay: 0 }, o));
  // face-on halos behind everything
  [1.18, 1.34, 1.5, 1.72, 1.95, 2.3].forEach((rr, i) => add({ kind: 'halo', th: .0 + (i % 2) * .05, ph: r() * TAU, rr, bw: [.006, .016, .004, .02, .004, .01][i], d: -.35 - i * .05, pass: 0, bright: true, w2: (i % 2 ? -1 : 1) * (.05 + .03 * i), ticks: [120, 90, 160, 60, 200, 80][i], bead: i % 2 === 0, delay: .02 + i * .03 }));
  // tilted orbits (extend beyond the sphere)
  [[1.26, 1.05, .5, .7], [1.5, .95, 2.2, -.5], [1.7, 1.2, 4.0, .4]].forEach(([rr, th, ph, w], i) => add({ kind: 'orbit', th, ph, rr, bw: .005, w1: .25, A: .35, w2: w * .25, ticks: 144, bead: true, delay: .1 + i * .04 }));
  // thick gimbals
  [1.0, .86, .74, .62, .5].forEach((rr, i) => add({ kind: 'gimbal', th: .5 + i * .35, ph: i * 1.3, rr, bw: .022 - i * .002, w1: .22 + i * .07, A: .65, w2: (i % 2 ? -1 : 1) * (.08 + .02 * i), ticks: 96 - i * 8, bead: i % 2 === 1, delay: .12 + i * .03 }));
  // meridians (thin sphere lines)
  for (let i = 0; i < 14; i++) add({ kind: 'mer', th: i * Math.PI / 14, ph: Math.PI / 2, rr: .93, bw: .0035, ticks: 0, delay: .28 + i * .012 });
  // latitudes
  [-.8, -.55, -.28, 0, .28, .55, .8].forEach((lat, i) => add({ kind: 'lat', th: Math.PI / 2, ph: 0, rr: .93 * Math.cos(lat), d: .93 * Math.sin(lat), bw: .004 + (i === 3 ? .004 : 0), ticks: 0, delay: .34 + i * .015 }));
  // core
  [.26, .33, .4].forEach((rr, i) => add({ kind: 'core', th: .4 + i * .5, ph: i * 2, rr, bw: .012, w1: 1.4 + i * .5, A: .9, w2: 1.2 + i * .7, ticks: 36, bead: true, delay: .05 + i * .02 }));
  return a;
})();

function ringPts(R, ring, t, open, bwK, spinK, gy, gp) {
  const k = clamp((open - ring.delay) / .4);
  if (k <= 0) return null;
  const e = eOut4(k);
  const rr = R * ring.rr * e, bw = R * ring.bw * bwK * (.4 + .6 * e), d = R * ring.d * e;
  const th = ring.th + Math.sin(t * ring.w1 * spinK + ring.p) * ring.A;
  const ph = ring.ph + t * ring.w2 * spinK;
  const ct = Math.cos(th), st = Math.sin(th), cp = Math.cos(ph), sp = Math.sin(ph);
  const cy = Math.cos(gy), sy = Math.sin(gy), cq = Math.cos(gp), sq = Math.sin(gp);
  const n = Math.max(56, Math.min(128, (rr / 5) | 0)), D = R * 3.4;
  const o = [], i2 = [];
  for (let j = 0; j <= n; j++) {
    const a = j / n * TAU, c = Math.cos(a), s = Math.sin(a);
    const proj = (rad) => {
      const x = rad * c, y = rad * s;
      // local (x,y,d) -> Rx(th) -> Rz(ph) -> global yaw/pitch
      const y1 = y * ct - d * st, z1 = y * st + d * ct;
      const X = x * cp - y1 * sp, Y = x * sp + y1 * cp;
      const X2 = X * cy + z1 * sy, Z2 = -X * sy + z1 * cy;
      const Y3 = Y * cq - Z2 * sq, Z3 = Y * sq + Z2 * cq, f = D / (D - Z3);
      return [X2 * f, Y3 * f, Z3];
    };
    o.push(proj(rr + bw)); i2.push(proj(Math.max(0, rr - bw)));
  }
  return { o, i: i2, rr, bw, n, e };
}

// Draw the lattice. o: {x,y,R,t,open,pal,k (line weight scale),alpha,spinK,rings,fringe,yaw,pitch,core}
function drawMind(ctx, o) {
  const pal = MIND_PAL[o.pal || 'day'], R = o.R, t = o.t, open = o.open ?? 1, kk = o.k ?? 1, spinK = o.spinK ?? 1, bwK = o.bw ?? 1;
  const gy = (o.yaw ?? 0) + t * .09, gp = o.pitch ?? .32;
  const fam = o.fam || { halo: 1, orbit: 1, gimbal: 1, mer: 1, lat: 1, core: 1 };
  ctx.save();
  ctx.translate(o.x, o.y); if (o.rot) ctx.rotate(o.rot);
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  const list = [];
  for (const rg of MIND_RINGS) { if (!fam[rg.kind]) continue; const rp = ringPts(R, rg, t, open, bwK, spinK, gy, gp); if (rp) list.push([rg, rp]); }
  const runs = (rp, mode) => { // mode 0 back (z<0), 1 front, 2 all
    const out = []; let cur = null;
    for (let j = 0; j <= rp.n; j++) {
      const z = rp.o[j][2], ok = mode === 2 ? true : mode === 1 ? z >= 0 : z < 0;
      if (ok) { if (!cur) cur = []; cur.push(j); } else if (cur) { out.push(cur); cur = null; }
    }
    if (cur) out.push(cur);
    return out;
  };
  const band = (rg, rp, idxs, front) => {
    const a = idxs[0], b = idxs[idxs.length - 1]; if (b - a < 1) return;
    const lit = front || rg.bright;
    const thin = rp.bw < R * .006;
    ctx.beginPath();
    ctx.moveTo(rp.o[a][0], rp.o[a][1]); for (let j = a + 1; j <= b; j++) ctx.lineTo(rp.o[j][0], rp.o[j][1]);
    for (let j = b; j >= a; j--) ctx.lineTo(rp.i[j][0], rp.i[j][1]); ctx.closePath();
    ctx.fillStyle = lit ? pal.base : rgb(mixc(pal.back, pal.deep, .3)); ctx.fill();
    if (!thin) {
      ctx.beginPath(); ctx.moveTo(rp.i[a][0], rp.i[a][1]);
      for (let j = a + 1; j <= b; j++) ctx.lineTo(rp.i[j][0], rp.i[j][1]);
      for (let j = b; j >= a; j--) ctx.lineTo((rp.o[j][0] + rp.i[j][0]) / 2, (rp.o[j][1] + rp.i[j][1]) / 2);
      ctx.closePath(); ctx.fillStyle = lit ? pal.shade : pal.deep; ctx.fill();
    }
    const lw = Math.max(.8, R * .0015 * kk * (front ? 1.25 : .8));
    ctx.lineWidth = lw; ctx.strokeStyle = pal.ink; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.globalAlpha *= thin ? .75 : .9;
    ctx.beginPath(); ctx.moveTo(rp.o[a][0], rp.o[a][1]); for (let j = a + 1; j <= b; j++) ctx.lineTo(rp.o[j][0], rp.o[j][1]); ctx.stroke();
    if (!thin) { ctx.beginPath(); ctx.moveTo(rp.i[a][0], rp.i[a][1]); for (let j = a + 1; j <= b; j++) ctx.lineTo(rp.i[j][0], rp.i[j][1]); ctx.stroke(); }
    ctx.globalAlpha /= thin ? .75 : .9;
    if (lit && !thin) { // highlight sliver
      ctx.lineWidth = Math.max(.7, lw * .7); ctx.strokeStyle = pal.hi; ctx.beginPath(); let on = false;
      for (let j = a; j <= b; j++) {
        const upper = rp.o[j][1] < rp.i[j][1];
        if (upper) { const px = lerp(rp.o[j][0], rp.i[j][0], .2), py = lerp(rp.o[j][1], rp.i[j][1], .2); if (!on) { ctx.moveTo(px, py); on = true; } else ctx.lineTo(px, py); } else on = false;
      }
      ctx.stroke();
    }
    // graduations: marks ACROSS the band (no spines)
    if (rg.ticks && rp.e > .85 && !thin) {
      const step = Math.max(1, Math.round(rp.n / rg.ticks));
      ctx.lineWidth = Math.max(.6, lw * .5); ctx.strokeStyle = pal.ink; ctx.globalAlpha *= .8; ctx.beginPath();
      for (let j = a; j <= b; j += step) {
        const q0 = rp.o[j], q1 = rp.i[j], long = j % (step * 4) === 0, f = long ? 0 : .35;
        ctx.moveTo(lerp(q1[0], q0[0], f), lerp(q1[1], q0[1], f)); ctx.lineTo(q0[0], q0[1]);
      }
      ctx.stroke(); ctx.globalAlpha /= .8;
    }
  };
  // pass 0: halos always behind
  for (const [rg, rp] of list) if (rg.pass === 0) for (const r of runs(rp, 2)) band(rg, rp, r, true);
  // pass 1: back halves
  for (const [rg, rp] of list) if (rg.pass === 1) for (const r of runs(rp, 0)) band(rg, rp, r, false);
  if (o.core) o.core(ctx);
  for (const [rg, rp] of list) if (rg.pass === 1) for (const r of runs(rp, 1)) band(rg, rp, r, true);
  // beads
  for (const [rg, rp] of list) {
    if (rg.bead && rp.e > .9) {
      const j = Math.floor(mod(t * (.12 + Math.abs(rg.w2) * .5 + rg.rr * .02) + rg.p, 1) * rp.n);
      const q = rp.o[j], z = q[2] >= 0 || rg.pass === 0, br = R * .011 * kk * (z ? 1.3 : .8);
      disc(ctx, q[0], q[1], br + Math.max(.8, R * .0016), pal.ink); disc(ctx, q[0], q[1], br, z ? pal.hi : pal.back);
      if (z) glow(ctx, q[0], q[1], R * .06, pal.glow, .55);
    }
  }
  if (o.fringe) { // prismatic fringe: offset ghosts of the front edge
    ctx.globalCompositeOperation = 'lighter'; ctx.lineWidth = Math.max(1, R * .002);
    let ci = 0;
    for (const [rg, rp] of list) {
      if (rg.kind !== 'gimbal' && rg.kind !== 'halo') continue; ci++;
      for (const r of runs(rp, 2)) {
        const a = r[0], b = r[r.length - 1]; if (b - a < 2) continue;
        for (const [col, off] of [[pal.fringeA, 2.4], [pal.fringeB, -2.4]]) {
          ctx.strokeStyle = rgb(col, .45 * o.fringe); ctx.beginPath();
          ctx.moveTo(rp.o[a][0] + off, rp.o[a][1]); for (let j = a + 1; j <= b; j++) ctx.lineTo(rp.o[j][0] + off, rp.o[j][1]); ctx.stroke();
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// Mechanical aperture: ap 0..1 opening, gaze [-1..1,-1..1] shifts the opening
function drawAperture(ctx, x, y, r, o = {}) {
  const pal = MIND_PAL[o.pal || 'day'], ap = o.ap ?? .5, gz = o.gaze || [0, 0], n = o.blades || 9;
  const kk = o.k ?? 1, rot = o.rot ?? 0, t = o.t ?? 0;
  ctx.save(); ctx.translate(x, y);
  glow(ctx, 0, 0, r * 2.4, pal.glow, .55 * (o.glowK ?? 1));
  // outer ring housing
  const hw = r * .085;
  ctx.beginPath(); ctx.arc(0, 0, r + hw, 0, TAU); ctx.arc(0, 0, r, 0, TAU, true); ctx.fillStyle = pal.base; ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r + hw * .5, 0, TAU); ctx.arc(0, 0, r, 0, TAU, true); ctx.fillStyle = pal.shade; ctx.fill();
  const lwI = Math.max(1, r * .012 * kk);
  strokePts(ctx, ellipsePts(0, 0, r + hw, r + hw, 0, 64), lwI, pal.ink, true); strokePts(ctx, ellipsePts(0, 0, r, r, 0, 64), lwI * .8, pal.ink, true);
  // iris disc under blades (bright)
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fillStyle = pal.shade; ctx.fill();
  // opening (white-hot)
  const pr = r * ap, ox = gz[0] * r * .22, oy = gz[1] * r * .22;
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip();
  const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, Math.max(1, pr * 1.1));
  g.addColorStop(0, '#ffffff'); g.addColorStop(.6, '#fffbe6'); g.addColorStop(1, rgb(pal.glow, .9));
  ctx.fillStyle = g; ctx.fillRect(-r, -r, r * 2, r * 2);
  // blades
  for (let k = 0; k < n; k++) {
    const a0 = rot + k / n * TAU, da = TAU / n * 1.25, tw = (1 - ap) * 1.15 + .25;
    const p1 = [Math.cos(a0) * r * 1.08, Math.sin(a0) * r * 1.08], p2 = [Math.cos(a0 + da) * r * 1.08, Math.sin(a0 + da) * r * 1.08];
    const p3 = [ox + Math.cos(a0 + da * .5 + tw) * pr, oy + Math.sin(a0 + da * .5 + tw) * pr];
    const p4 = [ox + Math.cos(a0 + tw * .55) * pr * .9, oy + Math.sin(a0 + tw * .55) * pr * .9];
    ctx.beginPath(); ctx.moveTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.lineTo(p3[0], p3[1]); ctx.lineTo(p4[0], p4[1]); ctx.closePath();
    ctx.fillStyle = k % 2 ? pal.base : mixs(pal.base, pal.shade, .35); ctx.fill();
    ctx.lineWidth = lwI * .8; ctx.strokeStyle = pal.ink; ctx.lineJoin = 'round'; ctx.stroke();
    // sheen
    ctx.lineWidth = lwI * .6; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.moveTo(lerp(p1[0], p4[0], .15), lerp(p1[1], p4[1], .15)); ctx.lineTo(lerp(p1[0], p4[0], .6), lerp(p1[1], p4[1], .6)); ctx.stroke();
  }
  ctx.restore();
  glow(ctx, ox, oy, pr * 2.2 + r * .1, '#ffffff', .8);
  ctx.restore();
}

// Hotaru: firefly-sized mind. s = radius in px of the glow bead
function drawHotaru(ctx, x, y, s, t, o = {}) {
  const pal = MIND_PAL.day, beat = Math.pow(.5 + .5 * Math.sin(t * Math.PI * 2 * 1.0), 3), pul = 1 + beat * .25 * (o.pulse ?? 1);
  const a = o.alpha ?? 1;
  ctx.save(); ctx.translate(x, y); ctx.globalAlpha *= a;
  if (o.over) { // normal-composite halo so it reads on pale backdrops
    const g = ctx.createRadialGradient(0, 0, s * .5, 0, 0, s * 6.5 * pul); g.addColorStop(0, 'rgba(190,255,80,.85)'); g.addColorStop(.35, 'rgba(210,255,120,.45)'); g.addColorStop(1, 'rgba(210,255,120,0)');
    ctx.fillStyle = g; ctx.fillRect(-s * 7, -s * 7, s * 14, s * 14);
  }
  glow(ctx, 0, 0, s * 9 * pul, '#d8ff7a', .55 * (o.glowK ?? 1));
  glow(ctx, 0, 0, s * 4 * pul, '#fff7b0', .85 * (o.glowK ?? 1));
  // three orbiting micro-rings
  for (let i = 0; i < 3; i++) {
    const rr = s * (2.2 + i * .9), th = .5 + i * .6 + Math.sin(t * .8 + i) * .4, ph = t * (.7 + i * .3) + i * 2.1;
    const rot = ph, pts = ellipsePts(0, 0, rr, rr * Math.abs(Math.cos(th)), rot, 40);
    strokePts(ctx, pts, Math.max(1.5, s * .3), pal.ink, true);
    strokePts(ctx, pts, Math.max(.8, s * .15), '#fffbe0', true);
    const bj = t * (1.1 + i * .4) + i; const bx = Math.cos(bj) * rr, by = Math.sin(bj) * rr * Math.abs(Math.cos(th));
    const c = Math.cos(rot), sn = Math.sin(rot); disc(ctx, bx * c - by * sn, bx * sn + by * c, s * .22, '#fff');
  }
  // bead
  disc(ctx, 0, 0, s * 1.15 * pul, pal.ink); disc(ctx, 0, 0, s * 1.0 * pul, '#fffbd0'); disc(ctx, -s * .18, -s * .2, s * .55 * pul, '#fff');
  ctx.restore();
}
