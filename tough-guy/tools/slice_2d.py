"""Cut the flat side-view level art and the shopkeeper's idle frames.

usage: python3 -I tools/slice_2d.py art/raw5 game/assets2

- ground_<world>.png: side-on ground strips. The walking line is found as the top of the solid
  ground face; the strip is scaled so the line sits GROUND px above the bottom with GO px of
  grass/lip above it (these match game.js).
- bg2_<world>.png: back layers, scaled to BG_H px tall.
- keeper_idle.png: 3x2 sheet of the rat's idle loop, aligned on the feet, saved as keeper0..5.
"""
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

GROUND, GO, VH = 128, 14, 400
BG_H = VH - GROUND + 8
SRC, OUT = sys.argv[1], sys.argv[2]
PICK = {'jungle': 'ground_jungle_a', 'subway': 'ground_subway_b'}
SRC2 = sys.argv[3] if len(sys.argv) > 3 else None  # round 2: lab + castle grounds
if SRC2:
    PICK.update({'lab': 'ground_lab_a', 'castle': 'ground_castle_a'})


def ground(world):
    src = SRC2 if world in ('lab', 'castle') else SRC
    im = Image.open(os.path.join(src, PICK[world] + '.png')).convert('RGBA')
    a = np.array(im)[:, :, 3] > 128
    a = a[:, 10:-10]
    cover = a.mean(axis=1)
    top = int(np.argmax(cover > 0.02))          # tips of grass / litter
    solid = int(np.argmax(cover > 0.97))        # top of the solid ground face
    bottom = len(cover) - int(np.argmax(cover[::-1] > 0.97))
    # stand a little into the lip of the walking surface, like classic side-view games
    line = solid + int((bottom - solid) * 0.045)
    scale = GROUND / (bottom - line)
    crop_top = max(top, int(line - GO / scale))
    box = (10, crop_top, im.width - 10, bottom)
    strip = im.crop(box)
    h = GROUND + GO
    w = round(strip.width * h / strip.height)
    strip = strip.resize((w, h), Image.LANCZOS)
    arr = np.array(strip)
    arr[:, :, 3] = np.where(arr[:, :, 3] > 110, 255, 0)
    Image.fromarray(arr).save(os.path.join(OUT, f'ground_{world}.png'))
    print(f'ground_{world}: {w}x{h}, line at src row {line} (solid {solid}, top {top})')


def back(world):
    im = Image.open(os.path.join(SRC, f'bg2_{world}.png')).convert('RGB')
    im = im.crop((6, 0, im.width - 6, im.height))
    w = round(im.width * BG_H / im.height)
    im.resize((w, BG_H), Image.LANCZOS).save(os.path.join(OUT, f'bg2_{world}.png'))
    print(f'bg2_{world}: {w}x{BG_H}')


def keeper():
    im = Image.open(os.path.join(SRC, 'keeper_idle_b.png')).convert('RGBA')
    a = np.array(im)[:, :, 3] > 128
    a = ndimage.binary_opening(a, iterations=1)
    lab, n = ndimage.label(a)
    sizes = ndimage.sum(a, lab, range(1, n + 1))
    W, H = im.size
    cells = []
    for r in range(2):
        for c in range(3):
            x0, x1, y0, y1 = c * W // 3, (c + 1) * W // 3, r * H // 2, (r + 1) * H // 2
            sub = lab[y0:y1, x0:x1]
            ids = [i for i in np.unique(sub) if i and sizes[i - 1] > 60]
            mask = np.isin(sub, ids)
            ys, xs = np.nonzero(mask)
            feet = mask[ys.max() - int((ys.max() - ys.min()) * 0.25):ys.max() + 1]
            fx = np.nonzero(feet)[1]
            cells.append(dict(box=(x0, y0, x1, y1), mask=mask, y0=ys.min(), y1=ys.max(), cx=np.median(fx)))
    hmax = max(c['y1'] - c['y0'] for c in cells)
    left = max(c['cx'] - np.nonzero(c['mask'])[1].min() for c in cells)
    right = max(np.nonzero(c['mask'])[1].max() - c['cx'] for c in cells)
    cw, ch = int(left + right + 8), int(hmax + 8)
    scale = 400 / ch
    for i, c in enumerate(cells):
        x0, y0, x1, y1 = c['box']
        src = np.array(im.crop(c['box']))
        src[:, :, 3] = np.where(c['mask'], src[:, :, 3], 0)
        canvas = Image.new('RGBA', (cw, ch))
        ox = int(left + 4 - c['cx'])
        oy = int(ch - 4 - c['y1'])
        canvas.alpha_composite(Image.fromarray(src), (ox, oy))
        out = canvas.resize((round(cw * scale), 400), Image.LANCZOS)
        arr = np.array(out)
        arr[:, :, 3] = np.where(arr[:, :, 3] > 110, 255, 0)
        Image.fromarray(arr).save(os.path.join(OUT, f'keeper{i}.png'))
    print(f'keeper0..5: {round(cw * scale)}x400')


for wld in ('jungle', 'subway'):
    ground(wld)
for wld in ('lab', 'castle') if SRC2 else ():
    ground(wld)
keeper()
