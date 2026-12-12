"""Flag skin frames that drifted back to the default hobo's look.

Usage: python3 -I tools/skin_drift.py <skins_dir> <hero_frames_dir> skin...
Compares each frame's colour histogram with the skin's own idle/walk frames and
with the default hero's frame of the same pose; prints frames closer to the hero.
"""
import json, os, sys
import numpy as np
from PIL import Image

SK, HERO = sys.argv[1], sys.argv[2]

def hist(im):
    a = np.array(im.convert('RGBA')).reshape(-1, 4)
    a = a[a[:, 3] > 128][:, :3] // 43  # 6 levels per channel
    h = np.bincount(a[:, 0] * 36 + a[:, 1] * 6 + a[:, 2], minlength=216).astype(float)
    return h / max(h.sum(), 1)

for skin in sys.argv[3:]:
    meta = json.load(open(os.path.join(SK, skin + '.json'))); at = Image.open(os.path.join(SK, skin + '.png'))
    crop = lambda n: at.crop((meta['frames'][n][0], meta['frames'][n][1], meta['frames'][n][0] + meta['frames'][n][2], meta['frames'][n][1] + meta['frames'][n][3]))
    base = np.mean([hist(crop(n)) for n in meta['frames'] if n.startswith(('idle', 'walk'))], axis=0)
    bad = {}
    for n in meta['frames']:
        hp = os.path.join(HERO, 'hero_' + n + '.png')
        if not os.path.exists(hp):
            continue
        h = hist(crop(n)); ds = np.abs(h - base).sum(); dh = np.abs(h - hist(Image.open(hp))).sum()
        if dh < ds:
            group = n.split('_')[0] if '_' in n else 'base'
            bad.setdefault(group, []).append(n)
    print(skin, {g: len(v) for g, v in bad.items()}, sum(len(v) for v in bad.values()))
