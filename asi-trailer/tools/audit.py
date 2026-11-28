#!/usr/bin/env python3
"""Delivery audit: luma pops, flashes/second (impact frames counted), loudness/true-peak/clipping, decode errors, duration match.
usage: python3 tools/audit.py <mp4> [<wav>]"""
import sys, subprocess, re, json
import numpy as np
mp4 = sys.argv[1]; wav = sys.argv[2] if len(sys.argv) > 2 else None
W, H = 160, 90
# ---- decode to small gray frames for luma analysis
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-vf', f'scale={W}:{H}:flags=area,format=gray', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
n = len(raw) // (W * H); fr = np.frombuffer(raw[:n * W * H], np.uint8).reshape(n, W, H * 0 + H * 0 + W * 0 + H, W) if False else np.frombuffer(raw[:n * W * H], np.uint8).reshape(n, H, W).astype(float) / 255
Y = fr.mean((1, 2))                       # mean luma per frame
d = np.diff(Y)                            # frame-to-frame change
print(f'frames: {n}  duration {n/24:.3f}s   mean luma {Y.mean():.3f}  min {Y.min():.3f} max {Y.max():.3f}')
# ---- luma pops: large single-frame change that is NOT at a cut (cuts are intended); list biggest jumps with whether they coincide with a shot boundary
tl = json.load(open(__file__.replace('audit.py', 'timeline.json')))
cuts = sorted({round(t * 24) for _, t in tl['shots']})
big = [(i + 1, d[i]) for i in range(len(d)) if abs(d[i]) > .12]
unint = [(f, v) for f, v in big if not any(abs(f - c) <= 1 for c in cuts)]
print(f'frame-to-frame |dY|>0.12: {len(big)} total, {len(unint)} not at a cut')
for f, v in unint: print(f'   frame {f} (t={f/24:.2f}s) dY={v:+.3f}')
print('largest 8 jumps:', [(f, f'{f/24:.2f}s', round(v, 3)) for f, v in sorted(big, key=lambda x: -abs(x[1]))[:8]])
# ---- flashes (conservative): collect every significant luminance transition (>= 10% change of full scale within 2 frames, GROUPED when
# consecutive frames keep moving the same way); a flash = a pair of ADJACENT opposing transitions <= 1 s apart (overlapping pairs all count,
# so up/down/up = 2 flashes). Impact frames are in the picture, so they are counted automatically.
thr = .10
trans = []; k = 0
while k < n - 2:
    ch = Y[k + 2] - Y[k]
    if abs(ch) >= thr:
        sg = np.sign(ch); j = k + 2
        while j + 1 < n and np.sign(Y[j + 1] - Y[j]) == sg and abs(Y[j + 1] - Y[j]) > .02: j += 1
        trans.append((k + 1, sg, Y[j] - Y[k])); k = j
    else: k += 1
flashes = [trans[i][0] for i in range(len(trans) - 1) if trans[i][1] != trans[i + 1][1] and trans[i + 1][0] - trans[i][0] <= 24]
fl = np.array(flashes)
worst = 0; worst_t = 0
for f in range(0, n):
    c = int(((fl >= f) & (fl < f + 24)).sum())
    if c > worst: worst, worst_t = c, f / 24
print(f'significant transitions: {len(trans)}  flashes (adjacent opposing pairs): {len(fl)} at', [round(float(f) / 24, 2) for f in fl])
print(f'MAX flashes in any 1-second window: {worst} (window starting {worst_t:.2f}s)  [limit 3]')
# ---- audio
if wav:
    r = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', wav, '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); tp = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)[-1]); lra = float(re.findall(r'LRA:\s+([\d.]+) LU', r)[-1])
    print(f'audio {wav}: integrated {I} LUFS, true peak {tp} dBTP, LRA {lra} LU')
# audio of the mp4 itself
r = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', mp4, '-vn', '-filter_complex', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
if 'LUFS' in r:
    I = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]); tp = float(re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r)[-1]); print(f'mp4 audio (decoded AAC): integrated {I} LUFS, true peak {tp} dBTP')
    # clipping: count samples at full scale
    pcm = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-vn', '-f', 's16le', '-ac', '2', '-ar', '48000', '-'], capture_output=True).stdout
    a = np.frombuffer(pcm, np.int16); print(f'AAC decode: peak sample {np.abs(a).max()/32768:.4f} FS, samples >= 0.999 FS: {(np.abs(a) >= 32700).sum()}')
# ---- decode + durations
e = subprocess.run(['ffmpeg', '-v', 'error', '-i', mp4, '-f', 'null', '-'], capture_output=True, text=True).stderr.strip()
print('full decode (ffmpeg -v error):', 'CLEAN' if not e else e[:500])
pr = json.loads(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,codec_name,duration,nb_frames,width,height,r_frame_rate,pix_fmt,bit_rate', '-of', 'json', mp4], capture_output=True, text=True).stdout)
for s in pr['streams']: print(' ', s)
v = [s for s in pr['streams'] if s['codec_type'] == 'video'][0]; a_ = [s for s in pr['streams'] if s['codec_type'] == 'audio']
if a_: print(f"video {float(v['duration']):.3f}s vs audio {float(a_[0]['duration']):.3f}s  (diff {abs(float(v['duration'])-float(a_[0]['duration']))*1000:.1f} ms)")
