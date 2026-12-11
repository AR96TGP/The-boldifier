"""Slice generated sprite sheets into pixel-art frames plus a manifest.

Usage: python3 -I tools/slice.py <raw_dir> <out_dir>
Each sheet is split on empty columns; frames are scaled so the sheet's
reference frame reaches the target height, then alpha is made binary.
"""
import json, sys, os
from PIL import Image

RAW, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

# sheet name -> (frame names in order, target height of frame 0, feet-anchored?)
SHEETS = {
    'hero_a':    (['idle', 'walk1', 'walk2', 'walk3'], 112),
    'hero_b':    (['punch', 'kick', 'block', 'throw'], 108),
    'hero_c':    (['shotgun', 'swing', 'hurt', 'spin'], 108),
    'gorilla_a': (['idle', 'walk1', 'walk2', 'slash'], 128),
    'gorilla_b': (['hurt', 'fly', 'dead'], 120),
    'monkey':    (['run1', 'run2', 'leap', 'dazed'], 52),
    'items':     (['lid', 'pipe', 'machete', 'shotgun', 'beer', 'burger'], None),
}
ITEM_W = {'lid': 34, 'pipe': 26, 'machete': 34, 'shotgun': 44, 'beer': 18, 'burger': 26}
NO_FEET = {'fly', 'dead', 'leap'}
# frames normalised to their sheet's target height individually (walk cycles)
PER_FRAME = {'hero_a', 'gorilla_a:idle', 'gorilla_a:walk1', 'gorilla_a:walk2'}

def segments(im):
    a = im.getchannel('A').point(lambda v: 255 if v > 100 else 0)
    w, h = im.size
    px = a.load()
    cols = [sum(1 for y in range(0, h, 2) if px[x, y]) for x in range(w)]
    segs, start, gap = [], None, 0
    for x, c in enumerate(cols + [0] * 20):
        if c:
            if start is None: start = x
            gap = 0; end = x
        elif start is not None:
            gap += 1
            if gap >= 14:
                segs.append((start, end + 1)); start = None
    mass = [sum(cols[s:e]) for s, e in segs]
    big = max(mass)
    return [s for s, m in zip(segs, mass) if m > big * 0.06], [m for m in mass if m > big * 0.06]

manifest = {}
for sheet, (names, target) in SHEETS.items():
    im = Image.open(os.path.join(RAW, sheet + '.png')).convert('RGBA')
    segs, mass = segments(im)
    if len(segs) > len(names):  # drop the smallest extras (e.g. a thrown lid)
        keep = sorted(range(len(segs)), key=lambda i: -mass[i])[:len(names)]
        segs = [segs[i] for i in sorted(keep)]
    print(sheet, len(segs), 'segments for', len(names), 'frames')
    crops = [im.crop((s, 0, e, im.height)) for s, e in segs[:len(names)]]
    crops = [c.crop(c.getbbox()) for c in crops]
    scale = target / crops[0].height if target else None
    for name, c in zip(names, crops):
        sc = scale or ITEM_W[name] / c.width
        if sheet in PER_FRAME or f'{sheet}:{name}' in PER_FRAME:
            sc = target / c.height
        w, h = max(1, round(c.width * sc)), max(1, round(c.height * sc))
        f = c.resize((w, h), Image.BOX)
        r, g, b, a = f.split()
        f = Image.merge('RGBA', (r, g, b, a.point(lambda v: 255 if v > 110 else 0)))
        f = f.crop(f.getbbox())
        w, h = f.size
        # anchor x: centre of the feet (bottom rows) unless pose is airborne / lying
        ax = w / 2
        if name not in NO_FEET and sheet != 'items':
            px = f.load(); rows = max(2, h // 12); xs = []
            for y in range(h - rows, h):
                xs += [x for x in range(w) if px[x, y][3]]
            if xs: ax = (min(xs) + max(xs)) / 2
        key = f'{sheet.split("_")[0]}_{name}'
        f.save(os.path.join(OUT, key + '.png'))
        manifest[key] = {'w': w, 'h': h, 'ax': round(ax, 1)}

# backgrounds
bg = Image.open(os.path.join(RAW, 'bg.png')).convert('RGB')
bg.resize((round(bg.width * 280 / bg.height), 280), Image.BOX).save(os.path.join(OUT, 'bg_jungle.png'))
fl = Image.open(os.path.join(RAW, 'floor.png')).convert('RGB')
fl.resize((round(fl.width * 120 / fl.height), 120), Image.BOX).save(os.path.join(OUT, 'floor_jungle.png'))
lg = Image.open(os.path.join(RAW, 'logo.png')).convert('RGBA')
lg = lg.crop(lg.getbbox()); lg.thumbnail((520, 520), Image.LANCZOS); lg.save(os.path.join(OUT, 'logo.png'))
json.dump(manifest, open(os.path.join(OUT, 'sprites.json'), 'w'), indent=1)
print(json.dumps(manifest))
