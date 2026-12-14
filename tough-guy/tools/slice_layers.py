"""Cut the round-1 art: parallax strips, scenery props, ambient critters, the train,
the rectangular control buttons, the fork door icons and the story panels.

usage: python3 -I tools/slice_layers.py art/raw6 game/assets2

Writes game/assets2/world.json: {name: [w, h, kind]} for every strip, prop and fx sprite
(kind: strip | ground | torch | low | hang | fx). Sizes match game.js (GROUND = 128, VH = 400).
"""
import json
import os
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

GROUND, VH = 128, 400
SKY_H = VH - GROUND + 8
SRC, OUT = sys.argv[1], sys.argv[2]
SRC2 = sys.argv[3] if len(sys.argv) > 3 else None  # round 2 art (art/raw7)
meta = {}


def load(name):
    p = os.path.join(SRC, name + '.png')
    if not os.path.exists(p) and SRC2:
        p = os.path.join(SRC2, name + '.png')
    return Image.open(p).convert('RGBA')


def binarize(im):
    a = np.array(im)
    a[:, :, 3] = np.where(a[:, :, 3] > 120, 255, 0)
    return Image.fromarray(a)


def save(im, name, kind):
    im.save(os.path.join(OUT, name + '.png'))
    meta[name] = [im.width, im.height, kind]


def sky(name):
    im = load(name).convert('RGB')
    im = im.crop((4, 0, im.width - 4, im.height))
    w = round(im.width * SKY_H / im.height)
    out = im.resize((w, SKY_H), Image.LANCZOS)
    out.save(os.path.join(OUT, name + '.png'))
    meta[name] = [w, SKY_H, 'strip']


def band(name, h):
    """A transparent strip: keep the full width, crop to its content vertically."""
    im = load(name)
    a = np.array(im)[:, :, 3] > 120
    rows = np.nonzero(a.mean(axis=1) > 0.004)[0]
    im = im.crop((4, rows[0], im.width - 4, rows[-1] + 1))
    w = round(im.width * h / im.height)
    save(binarize(im.resize((w, h), Image.LANCZOS)), name, 'strip')


def parts(im, min_frac=0.02, grow=6):
    """Isolated sprites on a sheet, as bounding boxes, in reading order. Tiny bits (labels) dropped."""
    a = np.array(im)[:, :, 3] > 120
    lab, n = ndimage.label(ndimage.binary_dilation(a, iterations=grow))
    boxes = []
    for i, sl in enumerate(ndimage.find_objects(lab)):
        area = (a[sl] & (lab[sl] == i + 1)).sum()
        boxes.append((area, sl, i + 1))
    big = max(b[0] for b in boxes)
    keep = [b for b in boxes if b[0] > big * min_frac]
    hs = [sl[0].stop - sl[0].start for _, sl, _ in keep]
    row_h = np.median(hs)
    keep.sort(key=lambda b: (round(((b[1][0].start + b[1][0].stop) / 2) / row_h / 1.2), b[1][1].start))
    out = []
    for _, sl, lbl in keep:
        crop = np.array(im)[sl].copy()
        crop[:, :, 3] = np.where((lab[sl] == lbl) & (crop[:, :, 3] > 120), 255, 0)
        out.append(Image.fromarray(crop))
    return out


def props(world, kinds, heights):
    for i, (p, kind, h) in enumerate(zip(parts(load(world + '_props')), kinds, heights)):
        w = round(p.width * h / p.height)
        save(binarize(p.resize((w, h), Image.LANCZOS)), f'{world}_p{i}', kind)


def fit(p, w, h):
    s = min(w / p.width, h / p.height)
    q = p.resize((max(1, round(p.width * s)), max(1, round(p.height * s))), Image.LANCZOS)
    c = Image.new('RGBA', (w, h))
    c.alpha_composite(q, ((w - q.width) // 2, h - q.height))
    return binarize(c)


def critters():
    ps = parts(load('critters'), grow=3)
    assert len(ps) == 12, len(ps)
    for i in range(4):
        save(fit(ps[i], 30, 20), f'fx_bat{i}', 'fx')
        save(fit(ps[4 + i], 34, 18), f'fx_rat{i}', 'fx')
        f = ps[8 + i]
        f = f.crop((0, 0, f.width, int(f.height * 0.62)))  # just the fire, not the stick
        save(fit(f, 22, 30), f'fx_flame{i}', 'fx')


def train():
    p = parts(load('train'), grow=8)
    p = max(p, key=lambda q: q.width)
    h = 96
    save(binarize(p.resize((round(p.width * h / p.height), h), Image.LANCZOS)), 'fx_train', 'fx')


def buttons():
    ps = parts(load('buttons_b'), grow=2)
    assert len(ps) == 6, len(ps)
    for p, n in zip(ps, ['punch', 'kick', 'block', 'jump', 'rage', 'blank']):
        p.resize((186, 150), Image.LANCZOS).save(os.path.join(OUT, f'rb_{n}.png'))


def doors():
    ps = parts(load('doors'), grow=4)
    assert len(ps) == 5, len(ps)
    for p, n in zip(ps, ['fight', 'elite', 'shop', 'stash', 'event']):
        h = 128
        p.resize((round(p.width * h / p.height), h), Image.LANCZOS).save(os.path.join(OUT, f'door_{n}.png'))


def critters2():
    ps = parts(load('critters2'), grow=16)
    assert len(ps) == 12, len(ps)
    for i in range(4):
        save(fit(ps[i], 38, 24), f'fx_drone{i}', 'fx')
        save(fit(ps[4 + i], 28, 30), f'fx_ghost{i}', 'fx')
        save(fit(ps[8 + i], 34, 34), f'fx_spark{i}', 'fx')


def icon():
    im = load('icon').convert('RGB')
    gout = os.path.join(OUT, '..')
    for size, name in [(180, 'apple-touch-icon.png'), (192, 'icon-192.png'), (512, 'icon-512.png')]:
        im.resize((size, size), Image.LANCZOS).save(os.path.join(gout, name))


def story():
    for i in range(1, 10):
        if i > 5 and not SRC2:
            break
        im = load(f'story_{i}').convert('RGB')
        w = 1024
        im.resize((w, round(im.height * w / im.width)), Image.LANCZOS).save(os.path.join(OUT, f'story_{i}.jpg'), quality=84)


sky('jungle_sky')
sky('subway_sky')
band('jungle_far', 150)
band('jungle_mid', 214)
band('subway_far', 54)
band('subway_mid', SKY_H)
props('jungle', ['ground', 'ground', 'ground', 'ground', 'torch', 'ground', 'low', 'low', 'low', 'hang'],
      [230, 210, 120, 150, 110, 150, 70, 50, 55, 150])
props('subway', ['ground', 'ground', 'ground', 'ground', 'ground', 'low', 'ground', 'low', 'hang', 'hang'],
      [140, 72, 62, 130, 115, 50, 72, 45, 50, 90])
critters()
train()
if SRC2:
    sky('lab_sky')
    sky('castle_sky')
    band('lab_far', 165)
    band('lab_mid', SKY_H)
    band('castle_far', 160)
    band('castle_mid', 220)
    props('lab', ['ground', 'zap', 'ground', 'ground', 'ground', 'low', 'ground', 'low', 'hang', 'hang'],
          [100, 150, 118, 140, 66, 55, 100, 38, 120, 110])
    props('castle', ['ground', 'ground', 'ground', 'ground', 'candle', 'low', 'low', 'low', 'hang', 'hang'],
          [220, 140, 120, 130, 130, 70, 42, 60, 110, 120])
    critters2()
    icon()
buttons()
doors()
story()
json.dump(meta, open(os.path.join(OUT, 'world.json'), 'w'), indent=0)
for k, v in meta.items():
    print(k, v)
