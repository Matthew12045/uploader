#!/usr/bin/env python3
"""Contact sheet: python3 tools/sheet.py out.png cols thumbw frame1.png frame2.png ..."""
import sys
from PIL import Image, ImageDraw
out, cols, tw = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
files = sys.argv[4:]
ims = [Image.open(f).convert('RGB') for f in files]
th = int(tw * ims[0].height / ims[0].width)
rows = (len(ims) + cols - 1) // cols
sheet = Image.new('RGB', (cols * tw, rows * th), (0, 0, 0))
d = ImageDraw.Draw(sheet)
for i, (f, im) in enumerate(zip(files, ims)):
    x, y = (i % cols) * tw, (i // cols) * th
    sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, y))
    lab = f.split('f_')[-1].replace('.png', '')
    d.rectangle([x + 4, y + 4, x + 70, y + 22], fill=(0, 0, 0)); d.text((x + 8, y + 7), lab + 's', fill=(255, 255, 255))
sheet.save(out)
