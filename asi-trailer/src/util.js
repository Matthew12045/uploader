// ---------- util.js : math, noise, colour, easing (all deterministic) ----------
const W = 1920, H = 1080, FPS = 24;
const TAU = Math.PI * 2;

function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
// integer hash -> [0,1)
function hash1(n) {
  n = (n | 0) ^ 0x9E3779B9; n = Math.imul(n ^ n >>> 16, 0x85EBCA6B); n = Math.imul(n ^ n >>> 13, 0xC2B2AE35); n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}
function hash2(x, y) { return hash1((x | 0) * 73856093 ^ (y | 0) * 19349663); }
function hash3(x, y, z) { return hash1((x | 0) * 73856093 ^ (y | 0) * 19349663 ^ (z | 0) * 83492791); }

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const inv = (a, b, v) => clamp((v - a) / (b - a));
const remap = (v, a, b, c, d) => lerp(c, d, inv(a, b, v));
const sstep = (a, b, v) => { const t = inv(a, b, v); return t * t * (3 - 2 * t); };
const sm5 = (a, b, v) => { const t = inv(a, b, v); return t * t * t * (t * (t * 6 - 15) + 10); };
const eIn = t => t * t * t;
const eOut = t => 1 - Math.pow(1 - clamp(t), 3);
const eOut4 = t => 1 - Math.pow(1 - clamp(t), 4);
const eInOut = t => { t = clamp(t); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const eBack = t => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const eElastic = t => { t = clamp(t); if (t === 0 || t === 1) return t; return Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (TAU / 3)) + 1; };
const mod = (a, n) => ((a % n) + n) % n;

function vnoise1(x) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f);
  return lerp(hash1(i), hash1(i + 1), u) * 2 - 1;
}
function vnoise2(x, y) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy), c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uy);
}
function fbm2(x, y, oct = 4) {
  let s = 0, a = .5, f = 1;
  for (let i = 0; i < oct; i++) { s += a * vnoise2(x * f, y * f); f *= 2.03; a *= .5; }
  return s;
}

// ---- colour ----
function hex(c) {
  if (Array.isArray(c)) return c;
  c = c.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)];
}
function mixc(a, b, t) {
  a = hex(a); b = hex(b);
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}
function rgb(c, a = 1) {
  c = hex(c);
  return a >= 1 ? `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})` : `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
}
function mixs(a, b, t, al = 1) { return rgb(mixc(a, b, t), al); }
function scaleC(c, k) { c = hex(c); return [clamp(c[0] * k, 0, 255), clamp(c[1] * k, 0, 255), clamp(c[2] * k, 0, 255)]; }

// ---- canvas helpers ----
function mkCanvas(w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}
function mkCtx(w, h, readback = false) {
  const c = mkCanvas(w, h); const x = c.getContext('2d', readback ? { willReadFrequently: true } : undefined);
  x.canvas = c; return x;
}

// ---- vec ----
const v2 = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
  mul: (a, k) => [a[0] * k, a[1] * k],
  len: a => Math.hypot(a[0], a[1]),
  norm: a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; },
  rot: (a, r) => { const c = Math.cos(r), s = Math.sin(r); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; },
  mix: (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)],
};
