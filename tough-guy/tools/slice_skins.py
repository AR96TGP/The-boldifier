"""Slice the 12-frame (3 rows x 4 columns) skin sheets into one texture atlas per skin.

Usage: python3 -I tools/slice_skins.py <raw_dir> <out_dir> [skin ...]

Raw sheets are <raw_dir>/<skin>_<group>.png for the groups below. Frame names
match the default hero's (idle0, jab1, pipe_atk3, ...), so the game can swap a
skin in by changing the sprite prefix. Writes <out_dir>/<skin>.png (atlas),
<skin>.json ({name: [x, y, w, h, ax]}) and <skin>_preview.png (idle0).
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

HERO = os.environ.get('HERO_DIR', '')  # default hero frames, for per-pose sizing and drift checks
RAW, OUT = sys.argv[1], sys.argv[2]
SKINS = sys.argv[3:] or ['santa', 'foil', 'luchador', 'mascot', 'suit', 'astro', 'gold']
os.makedirs(OUT, exist_ok=True)

W = lambda w: [f'{w}_idle0', f'{w}_idle1', f'{w}_walk0', f'{w}_walk1', f'{w}_walk2', f'{w}_walk3'] + [f'{w}_atk{i}' for i in range(6)]
GROUPS = {  # group: (frame names in reading order, target body height, reference frame indices)
    'base1': ([f'idle{i}' for i in range(6)] + [f'walk{i}' for i in range(6)], 107, list(range(12))),
    'base2': (['jab0', 'jab1', 'cross0', 'cross1', 'upper0', 'upper1', 'kick0', 'kick1', 'kick2', 'throw0', 'throw1', 'throw2'], 100, [0, 1, 2, 3, 9, 10, 11]),
    'base3': (['block0', 'block1', 'hurt0', 'hurt1', 'fall', 'ko'] + [f'spin{i}' for i in range(6)], 104, list(range(6, 12))),
    'pipe': (W('pipe'), 107, list(range(6))),
    'machete': (W('machete'), 107, list(range(6))),
    'shotgun': (W('shotgun'), 107, list(range(6))),
    'nailbat': (W('nailbat'), 107, list(range(6))),
    'chainsaw': (W('chainsaw'), 107, list(range(6))),
}
MAIN_ONLY = {'throw0', 'throw1', 'hurt0', 'fall'}
NO_FEET = {'fall', 'ko'}


def mask_of(im):
    return np.array(im.getchannel('A')) > 100


def spans(profile, min_gap):
    out, start, gap, end = [], None, 0, 0
    for i, v in enumerate(list(profile) + [0] * (min_gap + 1)):
        if v:
            if start is None:
                start = i
            gap, end = 0, i
        elif start is not None:
            gap += 1
            if gap >= min_gap:
                out.append((start, end + 1)); start = None
    return out


def cells(im, rows=3, cols=4):
    """Frames in reading order. Tolerates an extra frame (drops the smallest)."""
    m = mask_of(im); H, Wd = m.shape
    rs = [r for r in spans(m.sum(1) > 0, 6) if r[1] - r[0] > H * 0.08]
    if len(rs) != rows:
        rs = [(int(H * i / rows), int(H * (i + 1) / rows)) for i in range(rows)]
    boxes = []
    for r0, r1 in rs:
        for c0, c1 in spans(m[r0:r1].sum(0) > 0, 6):
            if c1 - c0 > Wd * 0.025:
                boxes.append((c0, r0, c1, r1, int(m[r0:r1, c0:c1].sum())))
    n = rows * cols
    if len(boxes) > n:  # drop the smallest extras, keep reading order
        keep = sorted(sorted(range(len(boxes)), key=lambda i: -boxes[i][4])[:n])
        boxes = [boxes[i] for i in keep]
    if len(boxes) < n:  # frames touching: fall back to an even grid
        boxes = [(int(Wd * c / cols), int(H * r / rows), int(Wd * (c + 1) / cols), int(H * (r + 1) / rows), 0) for r in range(rows) for c in range(cols)]
    return [b[:4] for b in boxes]


def clean(crop, main_only):
    a = np.array(crop); m = a[:, :, 3] > 100
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    if n == 0:
        return crop
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    keep = np.zeros(n + 1, bool)
    if main_only:
        keep[int(np.argmax(sizes)) + 1] = True
    else:
        keep[1:] = sizes >= max(40, sizes.max() * 0.01)
    a[~keep[lab]] = 0
    return Image.fromarray(a)


def body_height(im):
    rows = mask_of(im).sum(1)
    if rows.max() == 0:
        return im.height
    ys = np.where(rows >= np.median(rows[rows > 0]) * 0.35)[0]
    return ys[-1] - ys[0] + 1


def finish(f):
    r, g, b, a = f.split()
    f = Image.merge('RGBA', (r, g, b, a.point(lambda v: 255 if v > 110 else 0)))
    return f.crop(f.getbbox())


def hist(im):
    a = np.array(im.convert('RGBA')).reshape(-1, 4)
    a = a[a[:, 3] > 128][:, :3] // 43
    h = np.bincount(a[:, 0] * 36 + a[:, 1] * 6 + a[:, 2], minlength=216).astype(float)
    return h / max(h.sum(), 1)


def pack(frames, width=1024, pad=2):
    """Shelf-pack frames (tallest first). Returns atlas image and placements."""
    order = sorted(frames, key=lambda k: -frames[k][0].height)
    x = y = shelf = 0; place = {}
    for k in order:
        im = frames[k][0]
        if x + im.width + pad > width:
            x, y, shelf = 0, y + shelf + pad, 0
        place[k] = (x, y); x += im.width + pad; shelf = max(shelf, im.height)
    H = y + shelf
    H = 1 << (H - 1).bit_length()  # power of two keeps every GPU happy
    atlas = Image.new('RGBA', (width, H), (0, 0, 0, 0))
    for k, (px, py) in place.items():
        atlas.paste(frames[k][0], (px, py))
    return atlas, place


for skin in SKINS:
    frames, missing = {}, []
    for group, (names, target, ref) in GROUPS.items():
        path = os.path.join(RAW, f'{skin}_{group}.png')
        if not os.path.exists(path):
            missing.append(group); continue
        im = Image.open(path).convert('RGBA')
        crops = []
        for name, box in zip(names, cells(im)):
            c = clean(im.crop(box), name in MAIN_ONLY)
            crops.append(c.crop(c.getbbox()) if c.getbbox() else c)
        scale = target / float(np.median([body_height(crops[i]) for i in ref]))
        # size each pose like the default hero's same pose (the model draws some frames smaller)
        hero_bh = {n: body_height(Image.open(os.path.join(HERO, 'hero_' + n + '.png')).convert('RGBA')) for n in names if HERO and os.path.exists(os.path.join(HERO, 'hero_' + n + '.png'))}
        if hero_bh:
            ratios = [hero_bh[n] / body_height(c) for n, c in zip(names, crops) if n in hero_bh and n not in NO_FEET]
            scale = float(np.median(ratios)) if ratios else scale
        for name, c in zip(names, crops):
            sc = scale
            if name in hero_bh and name not in NO_FEET:
                sc = float(np.clip(hero_bh[name] / body_height(c), scale * 0.8, scale * 1.25))
            f = finish(c.resize((max(1, round(c.width * sc)), max(1, round(c.height * sc))), Image.BOX))
            w, h = f.size; ax = w / 2
            if name not in NO_FEET:
                xs = np.where(mask_of(f)[h - max(2, h // 12):].any(0))[0]
                if len(xs):
                    ax = (xs.min() + xs.max()) / 2
            frames[name] = (f, round(float(ax), 1))
    if not frames:
        print(skin, 'no sheets yet'); continue
    # frames that still look like the default hobo get swapped for the nearest good frame of the same move
    replaced = []
    if HERO:
        base = np.mean([hist(frames[n][0]) for n in frames if n.startswith(('idle', 'walk'))], axis=0)
        drifted = set()
        for n in frames:
            hp = os.path.join(HERO, 'hero_' + n + '.png')
            if os.path.exists(hp) and not n.startswith(('idle', 'walk')):
                h = hist(frames[n][0])
                if np.abs(h - hist(Image.open(hp))).sum() < np.abs(h - base).sum() * 0.85:
                    drifted.add(n)
        for n in sorted(drifted):
            stem = n.rstrip('0123456789'); num = int(n[len(stem):] or 0)
            sibs = sorted([k for k in frames if k.rstrip('0123456789') == stem and k not in drifted], key=lambda k: abs(int(k[len(stem):] or 0) - num))
            if sibs:
                frames[n] = frames[sibs[0]]; replaced.append(n)
    atlas, place = pack(frames)
    atlas.save(os.path.join(OUT, skin + '.png'), optimize=True)
    meta = {k: [place[k][0], place[k][1], frames[k][0].width, frames[k][0].height, frames[k][1]] for k in frames}
    json.dump({'w': atlas.width, 'h': atlas.height, 'frames': meta}, open(os.path.join(OUT, skin + '.json'), 'w'))
    if 'idle0' in frames:
        frames['idle0'][0].save(os.path.join(OUT, skin + '_preview.png'))
    print(f'{skin}: {len(frames)} frames, atlas {atlas.width}x{atlas.height}' + (f', missing {missing}' if missing else '') + (f', patched {len(replaced)}: {replaced}' if replaced else ''))
