"""Pack a character's separate frames (game/assets2/<prefix>_*.png) into one atlas.

usage: python3 -I tools/pack_atlas.py game secbot clone intern ...

Writes game/atlas/<prefix>.png and .json ({w, h, frames: {name: [x, y, w, h, ax]}}), the same
format as the skins, then removes the separate frames and their anims.json entries.
Run it again after tools/slice_anims.py regenerates the frames.
"""
import json
import os
import sys

from PIL import Image

GAME = sys.argv[1]
A2 = os.path.join(GAME, 'assets2')
OUT = os.path.join(GAME, 'atlas')
os.makedirs(OUT, exist_ok=True)
anims = json.load(open(os.path.join(A2, 'anims.json')))
for prefix in sys.argv[2:]:
    names = sorted(n for n in anims if n.startswith(prefix + '_'))
    if not names:
        print(prefix, 'no frames (already packed?)')
        continue
    ims = {n: Image.open(os.path.join(A2, n + '.png')).convert('RGBA') for n in names}
    W = 1024
    x = y = rowh = 0
    pos = {}
    for n in sorted(names, key=lambda n: -ims[n].height):
        im = ims[n]
        if x + im.width > W:
            x, y, rowh = 0, y + rowh + 2, 0
        pos[n] = (x, y)
        x += im.width + 2
        rowh = max(rowh, im.height)
    H = 1
    while H < y + rowh:
        H *= 2
    sheet = Image.new('RGBA', (W, H))
    frames = {}
    for n, (px, py) in pos.items():
        sheet.alpha_composite(ims[n], (px, py))
        frames[n[len(prefix) + 1:]] = [px, py, ims[n].width, ims[n].height, anims[n]['ax']]
    sheet.save(os.path.join(OUT, prefix + '.png'), optimize=True)
    json.dump({'w': W, 'h': H, 'frames': frames}, open(os.path.join(OUT, prefix + '.json'), 'w'))
    for n in names:
        os.remove(os.path.join(A2, n + '.png'))
        del anims[n]
    print(f'{prefix}: {len(names)} frames -> {W}x{H}')
json.dump(anims, open(os.path.join(A2, 'anims.json'), 'w'), indent=0)
