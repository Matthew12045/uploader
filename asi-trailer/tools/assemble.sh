#!/usr/bin/env bash
# Assemble deliverables from rendered segments + synthesised soundtrack.
# usage: tools/assemble.sh <segdir> <soundtrack.wav> <outdir>
set -euo pipefail
SEG=$1; WAV=$2; OUT=$3
cd "$(dirname "$0")/.."
ffmpeg -y -v error -f concat -safe 0 -i "$SEG/concat.txt" -c copy "$SEG/video_only.mp4"
# main: copy the crf16 video stream, AAC 320k, faststart, exact 80.000 s
ffmpeg -y -v error -i "$SEG/video_only.mp4" -i "$WAV" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 320k -ar 48000 -t 80.000 \
  -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -movflags +faststart "$OUT/asi_trailer.mp4"
# X copy: ~8 Mbit/s two-pass
ffmpeg -y -v error -i "$OUT/asi_trailer.mp4" -c:v libx264 -preset slow -b:v 8M -maxrate 9.5M -bufsize 16M -pass 1 -passlogfile "$SEG/x2p" -an -f null /dev/null
ffmpeg -y -v error -i "$OUT/asi_trailer.mp4" -c:v libx264 -preset slow -b:v 8M -maxrate 9.5M -bufsize 16M -pass 2 -passlogfile "$SEG/x2p" \
  -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -c:a aac -b:a 192k -movflags +faststart "$OUT/asi_trailer_x.mp4"
# contact sheet: one frame every 2 s (40 frames, 8x5), labelled
mkdir -p "$SEG/cs"; rm -f "$SEG/cs"/*.png
ffmpeg -y -v error -i "$OUT/asi_trailer.mp4" -vf "select=not(mod(n\,48)),scale=480:270" -vsync vfr "$SEG/cs/cs_%02d.png"
python3 - "$SEG/cs" "$OUT/contact_sheet.png" <<'PY'
import sys, glob
from PIL import Image, ImageDraw
files = sorted(glob.glob(sys.argv[1] + '/cs_*.png'))[:40]
cols, tw, th = 8, 480, 270
rows = (len(files) + cols - 1) // cols
sh = Image.new('RGB', (cols * tw, rows * th)); d = ImageDraw.Draw(sh)
for i, f in enumerate(files):
    x, y = (i % cols) * tw, (i // cols) * th; sh.paste(Image.open(f).convert('RGB'), (x, y))
    d.rectangle([x + 6, y + 6, x + 84, y + 28], fill=(0, 0, 0)); d.text((x + 12, y + 11), f'{i * 2:>2d}.0 s', fill=(255, 255, 255))
sh.save(sys.argv[2]); print('contact sheet', sh.size)
PY
ls -la "$OUT"
