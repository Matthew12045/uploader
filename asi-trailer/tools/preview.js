#!/usr/bin/env node
// usage: node tools/preview.js <outdir> <scale> t1 t2 ...   (times in seconds)  or  --eval file.js
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const [outdir, scaleS, ...rest] = process.argv.slice(2);
  fs.mkdirSync(outdir, { recursive: true });
  const b = await chromium.launch({ args: ['--disable-gpu', '--no-sandbox', '--force-color-profile=srgb'] });
  const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
  p.on('console', m => console.log('[page]', m.text()));
  p.on('pageerror', e => console.log('[pageerror]', e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  await p.evaluate(s => window.setScale && window.setScale(s), parseFloat(scaleS));
  if (rest[0] === '--eval') {
    const code = fs.readFileSync(rest[1], 'utf8');
    const url = await p.evaluate(code);
    if (typeof url === 'string' && url.startsWith('data:')) fs.writeFileSync(path.join(outdir, rest[2] || 'eval.png'), Buffer.from(url.split(',')[1], 'base64'));
    else console.log(url);
  } else {
    for (const t of rest) {
      const t0 = Date.now();
      const url = await p.evaluate(t => { window.renderAt(t); return document.getElementById('c').toDataURL('image/png'); }, parseFloat(t));
      fs.writeFileSync(path.join(outdir, `f_${parseFloat(t).toFixed(2).padStart(6, '0')}.png`), Buffer.from(url.split(',')[1], 'base64'));
      console.log('t=' + t, (Date.now() - t0) + 'ms');
    }
  }
  await b.close();
})();
