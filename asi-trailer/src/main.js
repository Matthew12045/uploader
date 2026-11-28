// ---------- main.js : frame dispatcher. renderAt(t) is a pure function of t ----------
const cvs = document.getElementById('c');
const ctx = cvs.getContext('2d', { willReadFrequently: true });
let S = 1;
window.setScale = s => { S = s; cvs.width = Math.round(W * s); cvs.height = Math.round(H * s); };
window.DURATION = TIMELINE.duration;
const NFR = Math.round(TIMELINE.duration * FPS);
const SHOTLIST = TIMELINE.shots.map(([id, t0], i, a) => ({ id, f0: Math.round(t0 * FPS), f1: Math.round((i + 1 < a.length ? a[i + 1][1] : TIMELINE.duration) * FPS) }));
function shotAtFrame(fr) { for (let i = SHOTLIST.length - 1; i >= 0; i--) if (fr >= SHOTLIST[i].f0) return SHOTLIST[i]; return SHOTLIST[0]; }

function countdownOverlay(ctx, g) {
  const c0 = TIMELINE.countdown.from, n0 = TIMELINE.countdown.n;
  if (g < c0 || g >= c0 + n0 + .2) return;
  const k = Math.min(n0, Math.floor(g - c0) + 1), num = n0 - k + 1, lt = g - c0 - (k - 1);
  const pop = 1 + (1 - eOut4(lt / .18)) * .55, cx = W - 250, cy = 250, R = 130;
  ctx.save();
  ctx.translate(cx, cy);
  // ring timer
  ctx.lineCap = 'round'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(190,232,255,.35)'; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
  ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(215,245,255,.95)'; ctx.beginPath(); ctx.arc(0, 0, R, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(1 - lt)); ctx.stroke();
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; ctx.strokeStyle = 'rgba(190,232,255,.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (R + 14), Math.sin(a) * (R + 14)); ctx.lineTo(Math.cos(a) * (R + (i % 5 ? 20 : 30)), Math.sin(a) * (R + (i % 5 ? 20 : 30))); ctx.stroke(); }
  ctx.scale(pop, pop);
  drawText(ctx, String(num), 0, 66, 190, { align: 'center', w: .08, color: '#f2fbff', track: .1, glow: { color: '#7ad0ff', r: 24 }, outline: { w: .02, color: 'rgba(10,20,50,.6)' } });
  ctx.restore();
  hudLabel(ctx, 'ASCENSION', cx, cy + 190, 22, { align: 'center' });
}

window.renderAt = function (time) {
  const fr = clamp(Math.floor(time * FPS + 1e-6), 0, NFR - 1);
  const sh = shotAtFrame(fr), lf = fr - sh.f0, dur = sh.f1 - sh.f0;
  const T = { fr, lf, dur: dur / FPS, t: lf / FPS, t2: Math.floor(lf / 2) * 2 / FPS, u: dur > 1 ? lf / (dur - 1) : 0, g: fr / FPS, id: sh.id, post: {} };
  ctx.setTransform(S, 0, 0, S, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.save();
  try { SHOT[sh.id](ctx, T); } catch (e) { ctx.restore(); ctx.save(); ctx.setTransform(S, 0, 0, S, 0, 0); ctx.fillStyle = '#400'; ctx.fillRect(0, 0, W, H); drawText(ctx, 'RENDER ERROR ' + sh.id, 40, 90, 40, { w: .08, color: '#fff' }); console.log('ERR ' + sh.id + ' ' + e.stack); }
  ctx.restore();
  ctx.setTransform(S, 0, 0, S, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.filter = 'none';
  if (!T.post.noCountdown) countdownOverlay(ctx, T.g);
  const P = T.post;
  if (P.impact) impactFrame(ctx, P.impact);
  if (P.desat) { const t = tmpCtx('ds', cvs.width, cvs.height); t.drawImage(cvs, 0, 0); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.filter = `saturate(${1 - P.desat})`; ctx.drawImage(t.canvas, 0, 0); ctx.filter = 'none'; ctx.restore(); }
  if (P.chroma) chroma(ctx, P.chroma * S);
  if (P.bloom) bloom(ctx, P.bloom);
  if (P.vig) vignette(ctx, P.vig, P.vigCol || '0,0,20');
  if (P.grain !== 0) filmGrain(ctx, fr, P.grain ?? .05);
  if (P.flash) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = `rgba(255,255,255,${P.flash})`; ctx.fillRect(0, 0, cvs.width, cvs.height); ctx.restore(); }
  if (P.lb) letterbox(ctx, P.lb);
  if (P.fade) { ctx.save(); ctx.fillStyle = `rgba(0,0,0,${P.fade})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
};
