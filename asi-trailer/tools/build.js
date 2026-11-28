#!/usr/bin/env node
// Concatenate src/*.js into one self-contained index.html and dump timeline.json for the audio synth.
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..');
const order = ['util', 'ink', 'font', 'paint', 'fx', 'mio', 'mind', 'timeline', 'scenes', 'shots', 'shots2', 'shots3', 'main'];
let js = '';
for (const f of order) {
  const p = path.join(root, 'src', f + '.js');
  if (!fs.existsSync(p)) continue;
  js += `\n// ===== ${f}.js =====\n` + fs.readFileSync(p, 'utf8') + '\n';
}
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>ASI — Hotaru (code-made anime trailer)</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>html,body{margin:0;background:#000;height:100%}canvas{display:block;width:100vw;height:56.25vw;max-height:100vh;max-width:177.78vh;margin:auto;position:absolute;inset:0}</style>
</head><body><canvas id="c" width="1920" height="1080"></canvas>
<script>
${js}
</script></body></html>`;
fs.writeFileSync(path.join(root, 'index.html'), html);
// timeline export
const tp = path.join(root, 'src', 'timeline.js');
if (fs.existsSync(tp)) {
  const sb = {}; vm.createContext(sb);
  vm.runInContext(fs.readFileSync(tp, 'utf8') + '\n;this.__TL = TIMELINE;', sb);
  fs.writeFileSync(path.join(root, 'tools', 'timeline.json'), JSON.stringify(sb.__TL, null, 1));
}
console.log('built index.html', (html.length / 1024).toFixed(0) + ' KB');
