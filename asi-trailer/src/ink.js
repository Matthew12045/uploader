// ---------- ink.js : splines, tapered ink strokes, cel-shaded shapes ----------

function catmull(pts, closed = false, seg = 8) {
  const n = pts.length, out = [];
  const get = i => closed ? pts[mod(i, n)] : pts[clamp(i, 0, n - 1)];
  const cnt = closed ? n : n - 1;
  for (let i = 0; i < cnt; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let k = 0; k < seg; k++) {
      const t = k / seg, t2 = t * t, t3 = t2 * t;
      out.push([
        .5 * ((2 * p1[0]) + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        .5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3)]);
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}
function bezier(p0, p1, p2, p3, n = 14) {
  const o = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t;
    o.push([u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
            u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]);
  }
  return o;
}
function ellipsePts(cx, cy, rx, ry, rot = 0, n = 48, a0 = 0, a1 = TAU) {
  const o = [], c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i <= n; i++) {
    const a = lerp(a0, a1, i / n), x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    o.push([cx + x * c - y * s, cy + x * s + y * c]);
  }
  return o;
}
function xform(pts, f) { return pts.map(f); }
function shiftPts(pts, dx, dy) { return pts.map(p => [p[0] + dx, p[1] + dy]); }
function polyPath(ctx, pts, closed = false) {
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  if (closed) ctx.closePath();
}
function bounds(pts) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (const p of pts) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
  return [x0, y0, x1, y1];
}
function cumLen(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return L;
}
function normals(pts, closed = false) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = closed ? pts[mod(i - 1, n)] : pts[Math.max(0, i - 1)];
    const b = closed ? pts[mod(i + 1, n)] : pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    out.push([ty, -tx]);
  }
  return out;
}

// Open tapered stroke: width profile rises from w0*wMax at start to wMax and falls to w1*wMax at end
function taper(ctx, pts, wMax, color, o = {}) {
  const a = o.a ?? .25, b = o.b ?? .45, w0 = o.w0 ?? .12, w1 = o.w1 ?? 0;
  const n = pts.length; if (n < 2) return;
  const L = cumLen(pts), tot = L[n - 1] || 1, N = normals(pts, false);
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    const s = L[i] / tot;
    let e;
    if (s < a) e = lerp(w0, 1, sstep(0, a, s)); else if (s > 1 - b) e = lerp(1, w1, sstep(1 - b, 1, s)); else e = 1;
    const hw = wMax * e * .5;
    left.push([pts[i][0] + N[i][0] * hw, pts[i][1] + N[i][1] * hw]);
    right.push([pts[i][0] - N[i][0] * hw, pts[i][1] - N[i][1] * hw]);
  }
  ctx.beginPath();
  polyPath(ctx, left); for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  if (o.cap) { ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], wMax * w0 * .5, 0, TAU); ctx.fill(); }
}
// stroke with arbitrary half-width function of s in [0,1]
function varStroke(ctx, pts, wfn, color) {
  const n = pts.length, L = cumLen(pts), tot = L[n - 1] || 1, N = normals(pts, false);
  const left = [], right = [];
  for (let i = 0; i < n; i++) {
    const hw = Math.max(0, wfn(L[i] / tot, i)) * .5;
    left.push([pts[i][0] + N[i][0] * hw, pts[i][1] + N[i][1] * hw]);
    right.push([pts[i][0] - N[i][0] * hw, pts[i][1] - N[i][1] * hw]);
  }
  ctx.beginPath(); polyPath(ctx, left); for (let i = n - 1; i >= 0; i--) ctx.lineTo(right[i][0], right[i][1]);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
}
function strokePts(ctx, pts, w, color, closed = false, cap = 'round') {
  ctx.beginPath(); polyPath(ctx, pts, closed);
  ctx.lineWidth = w; ctx.strokeStyle = color; ctx.lineCap = cap; ctx.lineJoin = 'round'; ctx.stroke();
}

// Closed outline with weight varying around the contour. wfn(i, normal, point) -> width
function inkOutline(ctx, pts, wfn, color) {
  const n = pts.length, N = normals(pts, true);
  // determine outward orientation
  let cx = 0, cy = 0; for (const p of pts) { cx += p[0]; cy += p[1]; } cx /= n; cy /= n;
  let vote = 0; for (let i = 0; i < n; i++) vote += N[i][0] * (pts[i][0] - cx) + N[i][1] * (pts[i][1] - cy);
  const sg = vote >= 0 ? 1 : -1;
  const outer = [];
  for (let i = 0; i < n; i++) {
    const w = wfn(i, [N[i][0] * sg, N[i][1] * sg], pts[i]);
    outer.push([pts[i][0] + N[i][0] * sg * w, pts[i][1] + N[i][1] * sg * w]);
  }
  ctx.beginPath(); polyPath(ctx, outer, true); polyPath(ctx, pts.slice().reverse(), true);
  ctx.fillStyle = color; ctx.fill('nonzero');
}

// Cel-shaded closed shape. pts = polygon; c = {base, shade, hi?}; o: { L:[dx,dy] light dir (unit, points TOWARD light), s: shade depth px, h: highlight px, line: {w, color, k}}
function celShape(ctx, pts, c, o = {}) {
  const Ld = o.L || [.6, -.8], s = o.s ?? 6, h = o.h ?? 0;
  const bb = bounds(pts), pad = 4;
  ctx.save();
  ctx.beginPath(); polyPath(ctx, pts, true); ctx.clip();
  ctx.fillStyle = c.shade || c.base; ctx.fillRect(bb[0] - pad, bb[1] - pad, bb[2] - bb[0] + pad * 2, bb[3] - bb[1] + pad * 2);
  if (c.hi && h > 0) {
    ctx.fillStyle = c.hi;
    ctx.beginPath(); polyPath(ctx, shiftPts(pts, Ld[0] * s, Ld[1] * s), true); ctx.fill();
    ctx.fillStyle = c.base;
    ctx.beginPath(); polyPath(ctx, shiftPts(pts, Ld[0] * (s - h), Ld[1] * (s - h)), true); ctx.fill();
  } else {
    ctx.fillStyle = c.base;
    ctx.beginPath(); polyPath(ctx, shiftPts(pts, Ld[0] * s, Ld[1] * s), true); ctx.fill();
  }
  if (o.after) o.after(ctx);
  ctx.restore();
  if (o.line) {
    const ln = o.line, k = ln.k ?? .8;
    inkOutline(ctx, pts, (i, nrm) => {
      // thicker on the shadow side (opposite to light), thin on lit side
      const d = -(nrm[0] * Ld[0] + nrm[1] * Ld[1]);
      return ln.w * (.45 + k * clamp(d * .5 + .5, 0, 1) * 1.1);
    }, ln.color || '#0e1020');
  }
}

// glow helpers
function glow(ctx, x, y, r, color, a = 1, op = 'lighter') {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  const c = hex(color);
  g.addColorStop(0, `rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a})`);
  g.addColorStop(.35, `rgba(${c[0]|0},${c[1]|0},${c[2]|0},${a * .35})`);
  g.addColorStop(1, `rgba(${c[0]|0},${c[1]|0},${c[2]|0},0)`);
  const prev = ctx.globalCompositeOperation; ctx.globalCompositeOperation = op;
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.globalCompositeOperation = prev;
}
function disc(ctx, x, y, r, color) { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fillStyle = color; ctx.fill(); }
