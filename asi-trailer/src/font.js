// ---------- font.js : stroke-built letterforms (no font files). Cap height = 1, y down ----------
const FONT = (() => {
  const d2r = Math.PI / 180;
  const A = (cx, cy, rx, ry, a0, a1, n = 14) => { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * d2r; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; };
  const SP = (pts, seg = 6) => catmull(pts, false, seg);
  const cat = (...parts) => { const o = []; for (const p of parts) for (const q of p) o.push(q); return o; };
  const G = {};
  G.A = { w: .72, s: [[[0, 1], [.36, 0], [.72, 1]], [[.13, .64], [.59, .64]]] };
  G.B = { w: .64, s: [[[0, 0], [0, 1]], cat([[0, 0], [.34, 0]], A(.34, .25, .25, .25, -90, 90), [[0, .5]]), cat([[0, .5], [.38, .5]], A(.38, .75, .26, .25, -90, 90), [[0, 1]])] };
  G.C = { w: .7, s: [A(.4, .5, .4, .5, -42, -318, 22)] };
  G.D = { w: .7, s: [[[0, 0], [0, 1]], cat([[0, 0], [.28, 0]], A(.28, .5, .42, .5, -90, 90, 16), [[0, 1]])] };
  G.E = { w: .58, s: [[[.58, 0], [0, 0], [0, 1], [.58, 1]], [[0, .5], [.48, .5]]] };
  G.F = { w: .56, s: [[[.58, 0], [0, 0], [0, 1]], [[0, .5], [.47, .5]]] };
  G.G = { w: .74, s: [cat(A(.4, .5, .4, .5, -42, -325, 22), [[.78, .62], [.78, .55], [.46, .55]])] };
  G.H = { w: .66, s: [[[0, 0], [0, 1]], [[.66, 0], [.66, 1]], [[0, .5], [.66, .5]]] };
  G.I = { w: .14, s: [[[.07, 0], [.07, 1]]] };
  G.J = { w: .5, s: [cat([[.5, 0], [.5, .7]], A(.27, .7, .23, .3, 0, 150, 8))] };
  G.K = { w: .64, s: [[[0, 0], [0, 1]], [[.62, 0], [.02, .58]], [[.2, .44], [.66, 1]]] };
  G.L = { w: .54, s: [[[0, 0], [0, 1], [.54, 1]]] };
  G.M = { w: .86, s: [[[0, 1], [0, 0], [.43, .66], [.86, 0], [.86, 1]]] };
  G.N = { w: .68, s: [[[0, 1], [0, 0], [.68, 1], [.68, 0]]] };
  G.O = { w: .8, s: [A(.4, .5, .4, .5, 0, 360, 30)] };
  G.P = { w: .62, s: [[[0, 1], [0, 0]], cat([[0, 0], [.34, 0]], A(.34, .27, .27, .27, -90, 90), [[0, .54]])] };
  G.Q = { w: .8, s: [A(.4, .5, .4, .5, 0, 360, 30), [[.5, .72], [.82, 1.06]]] };
  G.R = { w: .66, s: [[[0, 1], [0, 0]], cat([[0, 0], [.36, 0]], A(.36, .27, .27, .27, -90, 90), [[0, .54]]), [[.3, .54], [.68, 1]]] };
  G.S = { w: .62, s: [SP([[.62, .16], [.48, .03], [.28, 0], [.08, .1], [.02, .27], [.14, .42], [.34, .5], [.55, .6], [.62, .76], [.5, .94], [.3, 1], [.08, .95], [0, .82]])] };
  G.T = { w: .7, s: [[[0, 0], [.7, 0]], [[.35, 0], [.35, 1]]] };
  G.U = { w: .66, s: [cat([[0, 0]], A(.33, .68, .33, .32, 180, 0, 14), [[.66, 0]])] };
  G.V = { w: .72, s: [[[0, 0], [.36, 1], [.72, 0]]] };
  G.W = { w: 1.0, s: [[[0, 0], [.22, 1], [.5, .3], [.78, 1], [1, 0]]] };
  G.X = { w: .68, s: [[[0, 0], [.68, 1]], [[.68, 0], [0, 1]]] };
  G.Y = { w: .72, s: [[[0, 0], [.36, .5], [.72, 0]], [[.36, .5], [.36, 1]]] };
  G.Z = { w: .66, s: [[[0, 0], [.66, 0], [0, 1], [.66, 1]]] };
  G['0'] = { w: .64, s: [A(.32, .5, .32, .5, 0, 360, 26)] };
  G['1'] = { w: .42, s: [[[0, .22], [.28, 0], [.28, 1]]] };
  G['2'] = { w: .62, s: [cat(SP([[.02, .22], [.12, .05], [.32, 0], [.52, .08], [.6, .26], [.5, .44], [.3, .62], [.02, 1]]), [[.62, 1]])] };
  G['3'] = { w: .6, s: [SP([[.02, .12], [.2, 0], [.44, .02], [.56, .2], [.46, .4], [.24, .47]]), SP([[.24, .47], [.5, .55], [.6, .76], [.48, .95], [.24, 1], [.02, .9]])] };
  G['4'] = { w: .68, s: [[[.5, 1], [.5, 0], [0, .7], [.68, .7]]] };
  G['5'] = { w: .6, s: [cat([[.56, 0], [.08, 0], [.04, .46]], SP([[.04, .46], [.26, .4], [.5, .46], [.6, .66], [.54, .88], [.3, 1], [.04, .92]]))] };
  G['6'] = { w: .6, s: [SP([[.54, .06], [.3, 0], [.1, .2], [.03, .55], [.1, .88], [.3, 1], [.52, .9], [.58, .68], [.46, .5], [.26, .5], [.08, .62]])] };
  G['7'] = { w: .62, s: [[[0, 0], [.62, 0], [.24, 1]]] };
  G['8'] = { w: .6, s: [A(.3, .25, .25, .25, 0, 360, 22), A(.3, .74, .3, .27, 0, 360, 24)] };
  G['9'] = { w: .6, s: [SP([[.06, .94], [.3, 1], [.5, .8], [.57, .45], [.5, .12], [.3, 0], [.08, .1], [.02, .32], [.14, .5], [.34, .5], [.52, .38]])] };
  G['.'] = { w: .16, s: [[[.08, .97], [.08, 1]]] };
  G[','] = { w: .16, s: [[[.1, .94], [.06, 1.12]]] };
  G[':'] = { w: .16, s: [[[.08, .3], [.08, .33]], [[.08, .87], [.08, .9]]] };
  G['-'] = { w: .4, s: [[[0, .55], [.4, .55]]] };
  G['—'] = { w: .9, s: [[[0, .55], [.9, .55]]] };
  G['?'] = { w: .56, s: [cat(SP([[.02, .22], [.12, .05], [.3, 0], [.5, .08], [.56, .26], [.46, .44], [.28, .56], [.28, .68]]), []), [[.28, .95], [.28, .98]]] };
  G['!'] = { w: .14, s: [[[.07, 0], [.07, .68]], [[.07, .96], [.07, .99]]] };
  G["'"] = { w: .14, s: [[[.07, 0], [.05, .22]]] };
  G['/'] = { w: .5, s: [[[.5, -.04], [0, 1.04]]] };
  G['('] = { w: .26, s: [A(.5, .5, .35, .62, 130, 230, 8).map(p => [p[0] - .2, p[1]])] };
  G[')'] = { w: .26, s: [A(-.24, .5, .35, .62, -50, 50, 8).map(p => [p[0] + .24, p[1]])] };
  G['…'] = { w: .6, s: [[[.04, .97], [.04, 1]], [[.3, .97], [.3, 1]], [[.56, .97], [.56, 1]]] };
  G['+'] = { w: .5, s: [[[.25, .25], [.25, .8]], [[0, .52], [.5, .52]]] };
  G['%'] = { w: .8, s: [[[.72, 0], [.08, 1]], A(.16, .2, .12, .14, 0, 360, 10), A(.64, .8, .12, .14, 0, 360, 10)] };
  G['#'] = { w: .7, s: [[[.22, .1], [.14, .9]], [[.52, .1], [.44, .9]], [[.04, .35], [.64, .35]], [[.0, .65], [.6, .65]]] };
  G['<'] = { w: .4, s: [[[.4, .1], [0, .5], [.4, .9]]] };
  G['>'] = { w: .4, s: [[[0, .1], [.4, .5], [0, .9]]] };
  G['|'] = { w: .1, s: [[[.05, -.05], [.05, 1.05]]] };
  G['_'] = { w: .6, s: [[[0, 1.1], [.6, 1.1]]] };
  G['='] = { w: .5, s: [[[0, .4], [.5, .4]], [[0, .66], [.5, .66]]] };
  G['['] = { w: .2, s: [[[.2, -.05], [0, -.05], [0, 1.05], [.2, 1.05]]] };
  G[']'] = { w: .2, s: [[[0, -.05], [.2, -.05], [.2, 1.05], [0, 1.05]]] };
  G[' '] = { w: .36, s: [] };
  // pre-measure stroke lengths
  for (const k in G) { let tot = 0; for (const st of G[k].s) { const L = cumLen(st); tot += L[L.length - 1]; } G[k].len = tot; }
  return G;
})();

function textWidth(str, size, track = .16) {
  let w = 0;
  for (const ch of str.toUpperCase()) { const g = FONT[ch] || FONT['?']; w += g.w + track; }
  return (w - track) * size;
}
function textLen(str) { let l = 0; for (const ch of str.toUpperCase()) { const g = FONT[ch] || FONT['?']; l += g.len; } return l; }

// Draw stroked text. (x,y) = baseline anchor. o: w (stroke width/size), color, outline {w, color}, extrude {n, dx, dy, color},
// align, track, slant, progress (0..1 drawn), alpha, glow {color, r}, tapered (bool)
function drawText(ctx, str, x, y, size, o = {}) {
  str = str.toUpperCase();
  const track = o.track ?? .16, sw = (o.w ?? .11) * size, slant = o.slant ?? 0, prog = o.progress ?? 1;
  const tw = textWidth(str, size, track);
  let ox = x; if (o.align === 'center') ox = x - tw / 2; else if (o.align === 'right') ox = x - tw;
  // collect strokes
  const strokes = []; let cx = ox, acc = 0;
  const total = textLen(str) * size || 1;
  for (const ch of str) {
    const g = FONT[ch] || FONT['?'];
    for (const st of g.s) {
      const pts = st.map(p => [cx + p[0] * size + (1 - p[1]) * slant * size, y - size + p[1] * size]);
      strokes.push(pts);
    }
    cx += (g.w + track) * size;
  }
  const lim = prog * total; let drawn = 0;
  const parts = [];
  for (const pts of strokes) {
    const L = cumLen(pts), sl = L[L.length - 1];
    if (drawn >= lim) break;
    let use = pts;
    if (drawn + sl > lim) {
      const need = lim - drawn; use = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        if (L[i] <= need) use.push(pts[i]);
        else { const t = (need - L[i - 1]) / (L[i] - L[i - 1] || 1); use.push([lerp(pts[i - 1][0], pts[i][0], t), lerp(pts[i - 1][1], pts[i][1], t)]); break; }
      }
    }
    // dots (zero-length strokes) need a nonzero extent
    if (use.length === 2 && Math.hypot(use[1][0] - use[0][0], use[1][1] - use[0][1]) < .5) use = [[use[0][0], use[0][1]], [use[0][0] + .01, use[0][1] + .01]];
    parts.push(use); drawn += sl;
  }
  ctx.save();
  if (o.alpha != null) ctx.globalAlpha *= o.alpha;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const pass = (lw, col, dx = 0, dy = 0) => {
    ctx.beginPath();
    for (const pts of parts) { ctx.moveTo(pts[0][0] + dx, pts[0][1] + dy); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + dx, pts[i][1] + dy); }
    ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke();
  };
  if (o.glow) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = o.glow.color; ctx.shadowBlur = o.glow.r; pass(sw, o.glow.color); ctx.restore(); }
  if (o.extrude) {
    const e0 = o.extrude, st = size * .0068, e = { n: e0.n, dx: e0.dx * st * 1.6, dy: e0.dy * st * 1.6, color: e0.color }, ow = o.outline ? o.outline.w * size * 2 : 0;
    if (o.outline) for (let i = e.n; i >= 0; i -= Math.max(1, Math.floor(e.n / 6))) pass(sw + ow, o.outline.color, e.dx * i, e.dy * i);
    for (let i = e.n; i >= 1; i--) pass(sw, e.color, e.dx * i, e.dy * i);
    if (o.outline) pass(sw + ow * .55, o.outline.color);
  } else if (o.outline) pass(sw + o.outline.w * size * 2, o.outline.color);
  pass(sw, o.color || '#fff');
  ctx.restore();
  return tw;
}
