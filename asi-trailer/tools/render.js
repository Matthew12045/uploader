#!/usr/bin/env node
// Frame-exact capture: headless Chromium -> raw RGBA -> ffmpeg (H.264 crf16, bt709). Parallel workers, one segment each.
// usage: node tools/render.js <outdir> [--workers 4] [--from 0] [--to 1920] [--crf 16] [--scale 1]
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const outdir = process.argv[2]; fs.mkdirSync(outdir, { recursive: true });
const workers = +arg('workers', 4), crf = arg('crf', '16'), preset = arg('preset', 'medium');
const FPS = 24, W = 1920, H = 1080;
const html = 'file://' + path.resolve(__dirname, '..', 'index.html');

async function worker(id, f0, f1) {
  const browser = await chromium.launch({ args: ['--disable-gpu', '--no-sandbox', '--force-color-profile=srgb', '--disable-lcd-text'] });
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  page.on('pageerror', e => console.error(`[w${id}] pageerror`, e.message));
  page.on('console', m => { const t = m.text(); if (t.startsWith('ERR')) console.error(`[w${id}]`, t); });
  await page.goto(html);
  const seg = path.join(outdir, `seg_${String(id).padStart(2, '0')}.mp4`);
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p',
    '-c:v', 'libx264', '-preset', preset, '-crf', crf, '-g', '48', '-keyint_min', '48', '-sc_threshold', '0', '-threads', '2',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-an', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
  const t0 = Date.now();
  for (let fr = f0; fr < f1; fr++) {
    const b64 = await page.evaluate(fr => {
      window.renderAt(fr / 24);
      const d = ctx.getImageData(0, 0, 1920, 1080).data;
      let s = ''; const CH = 0x8000;
      for (let j = 0; j < d.length; j += CH) s += String.fromCharCode.apply(null, d.subarray(j, j + CH));
      return btoa(s);
    }, fr);
    const buf = Buffer.from(b64, 'base64');
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
    if ((fr - f0) % 48 === 0) console.log(`[w${id}] frame ${fr} (${f0}-${f1}) ${(((Date.now() - t0) / 1000) / (fr - f0 + 1)).toFixed(2)} s/frame`);
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r));
  await browser.close();
  return seg;
}
(async () => {
  const from = +arg('from', 0), to = +arg('to', 1920), total = to - from;
  // interleave in 48-frame blocks so heavy and light shots are balanced across workers; each worker writes ONE segment file per block
  const blocks = []; for (let f = from; f < to; f += 48) blocks.push([f, Math.min(to, f + 48)]);
  const queue = blocks.slice(); const segs = [];
  const t0 = Date.now();
  await Promise.all(Array.from({ length: workers }, async (_, w) => {
    const browser = await chromium.launch({ args: ['--disable-gpu', '--no-sandbox', '--force-color-profile=srgb', '--disable-lcd-text'] });
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    page.on('pageerror', e => console.error(`[w${w}] pageerror`, e.message));
    page.on('console', m => { const t = m.text(); if (t.startsWith('ERR')) console.error(`[w${w}]`, t); });
    await page.goto(html);
    while (queue.length) {
      const blk = queue.shift(); if (!blk) break;
      const [f0, f1] = blk, seg = path.join(outdir, `seg_${String(f0).padStart(5, '0')}.mp4`); segs.push(seg);
      const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
        '-vf', 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=accurate_rnd+full_chroma_int,format=yuv420p',
        '-c:v', 'libx264', '-preset', preset, '-crf', crf, '-g', '48', '-keyint_min', '48', '-sc_threshold', '0', '-threads', '1',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-an', seg], { stdio: ['pipe', 'inherit', 'inherit'] });
      for (let fr = f0; fr < f1; fr++) {
        const b64 = await page.evaluate(fr => {
          window.renderAt(fr / 24);
          const d = ctx.getImageData(0, 0, 1920, 1080).data;
          let s = ''; const CH = 0x8000;
          for (let j = 0; j < d.length; j += CH) s += String.fromCharCode.apply(null, d.subarray(j, j + CH));
          return btoa(s);
        }, fr);
        if (!ff.stdin.write(Buffer.from(b64, 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
      }
      ff.stdin.end(); await new Promise(r => ff.on('close', r));
      console.log(`[w${w}] done ${f0}-${f1}  elapsed ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    await browser.close();
  }));
  segs.sort();
  fs.writeFileSync(path.join(outdir, 'concat.txt'), segs.map(s => `file '${s}'`).join('\n') + '\n');
  console.log(`rendered ${total} frames in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
})();
