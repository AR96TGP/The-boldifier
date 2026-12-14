"""Slice the 2x3 animation sheets and UI sheets into game assets.

Usage: python3 -I tools/slice_anims.py <raw_dir> <out_dir>

Animation sheets: 6 frames in 2 rows x 3 columns. Each sheet is scaled so the
median "body height" of its reference frames hits a target, which keeps the
character the same size across sheets. Body height ignores thin protrusions
(raised pipes, fists) by only counting rows with real body width.
Writes <out_dir>/anims.json (frame size + anchor) and <out_dir>/ui.json.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage

RAW, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

# sheet: (frame names, target body height, reference frame indices or None = all)
SHEETS = {
    'hero_idle':      (['hero_idle0', 'hero_idle1', 'hero_idle2', 'hero_idle3', 'hero_idle4', 'hero_idle5'], 108, None),
    'hero_walk':      (['hero_walk0', 'hero_walk1', 'hero_walk2', 'hero_walk3', 'hero_walk4', 'hero_walk5'], 107, None),
    'hero_punch':     (['hero_jab0', 'hero_jab1', 'hero_cross0', 'hero_cross1', 'hero_upper0', 'hero_upper1'], 100, [0, 1, 2, 3]),
    'hero_kickthrow': (['hero_kick0', 'hero_kick1', 'hero_kick2', 'hero_throw0', 'hero_throw1', 'hero_throw2'], 102, [3, 4, 5]),
    'hero_blockhurt': (['hero_block0', 'hero_block1', 'hero_hurt0', 'hero_hurt1', 'hero_fall', 'hero_ko'], 88, [0, 1, 3]),
    'hero_spin':      (['hero_spin0', 'hero_spin1', 'hero_spin2', 'hero_spin3', 'hero_spin4', 'hero_spin5'], 104, None),
    'pipe_move':      (['hero_pipe_idle0', 'hero_pipe_idle1', 'hero_pipe_walk0', 'hero_pipe_walk1', 'hero_pipe_walk2', 'hero_pipe_walk3'], 107, None),
    'pipe_atk':       (['hero_pipe_atk0', 'hero_pipe_atk1', 'hero_pipe_atk2', 'hero_pipe_atk3', 'hero_pipe_atk4', 'hero_pipe_atk5'], 100, [4, 5]),
    'machete_move':   (['hero_machete_idle0', 'hero_machete_idle1', 'hero_machete_walk0', 'hero_machete_walk1', 'hero_machete_walk2', 'hero_machete_walk3'], 107, None),
    'machete_atk':    (['hero_machete_atk0', 'hero_machete_atk1', 'hero_machete_atk2', 'hero_machete_atk3', 'hero_machete_atk4', 'hero_machete_atk5'], 103, None),
    'shotgun_move':   (['hero_shotgun_idle0', 'hero_shotgun_idle1', 'hero_shotgun_walk0', 'hero_shotgun_walk1', 'hero_shotgun_walk2', 'hero_shotgun_walk3'], 107, None),
    'shotgun_atk':    (['hero_shotgun_atk0', 'hero_shotgun_atk1', 'hero_shotgun_atk2', 'hero_shotgun_atk3', 'hero_shotgun_atk4', 'hero_shotgun_atk5'], 105, None),
    'gorilla_idlewalk': (['gorilla_idle0', 'gorilla_idle1', 'gorilla_idle2', 'gorilla_walk0', 'gorilla_walk1', 'gorilla_walk2'], 124, None),
    'gorilla_walkatk':  (['gorilla_walk3', 'gorilla_walk4', 'gorilla_walk5', 'gorilla_atk0', 'gorilla_atk1', 'gorilla_atk2'], 122, [0, 1, 2]),
    'gorilla_dmg':      (['gorilla_hurt0', 'gorilla_hurt1', 'gorilla_fly0', 'gorilla_fly1', 'gorilla_dead', 'gorilla_getup'], 118, [0]),
    'boss_a':         (['boss_idle0', 'boss_idle1', 'boss_walk0', 'boss_walk1', 'boss_walk2', 'boss_walk3'], 168, None),
    'boss_b':         (['boss_atk0', 'boss_atk1', 'boss_atk2', 'boss_charge', 'boss_hurt', 'boss_dead'], 164, [1, 2, 3]),
    'monkey_run':     (['monkey_run0', 'monkey_run1', 'monkey_run2', 'monkey_run3', 'monkey_run4', 'monkey_run5'], 50, None),
    'monkey_leap':    (['monkey_crouch', 'monkey_leap0', 'monkey_leap1', 'monkey_tumble', 'monkey_dazed', 'monkey_panic'], 54, [0, 4, 5]),
}
# frames whose detached pieces (a lid in flight, flying teeth) are dropped
MAIN_ONLY = {'hero_throw0', 'hero_throw1', 'hero_hurt0', 'hero_fall', 'boss_hurt'}
# frames anchored on their box centre instead of their feet
NO_FEET = {'hero_fall', 'hero_ko', 'gorilla_fly0', 'gorilla_fly1', 'gorilla_dead', 'monkey_leap0', 'monkey_leap1', 'monkey_tumble', 'boss_dead'}


def alpha_mask(im):
    return np.array(im.getchannel('A')) > 100


def spans(profile, min_gap):
    """Runs of non-empty entries separated by gaps of at least min_gap."""
    out, start, gap = [], None, 0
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


def grid_cells(im, rows, cols):
    """Split by empty bands; fall back to equal cells if the count is off."""
    m = alpha_mask(im)
    H, W = m.shape
    rs = [r for r in spans(m.sum(1) > 0, 8) if r[1] - r[0] > H * 0.08]
    if len(rs) != rows:
        rs = [(int(H * i / rows), int(H * (i + 1) / rows)) for i in range(rows)]
    cells = []
    for r0, r1 in rs:
        cs = [c for c in spans(m[r0:r1].sum(0) > 0, 8) if c[1] - c[0] > W * 0.03]
        if len(cs) != cols:
            cs = [(int(W * i / cols), int(W * (i + 1) / cols)) for i in range(cols)]
        cells += [(c0, r0, c1, r1) for c0, c1 in cs]
    return cells


def clean(crop, main_only):
    """Drop specks; optionally drop pieces not touching the main body."""
    a = np.array(crop)
    m = a[:, :, 3] > 100
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    if n == 0:
        return crop
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    big = int(np.argmax(sizes)) + 1
    keep = np.zeros(n + 1, bool)
    if main_only:
        keep[big] = True
    else:
        keep[1:] = sizes >= max(40, sizes.max() * 0.01)
    a[~keep[lab]] = 0
    return Image.fromarray(a)


def body_height(im):
    m = alpha_mask(im)
    rows = m.sum(1)
    if rows.max() == 0:
        return im.height
    thr = np.median(rows[rows > 0]) * 0.35
    ys = np.where(rows >= thr)[0]
    return ys[-1] - ys[0] + 1


def finish(f):
    r, g, b, a = f.split()
    f = Image.merge('RGBA', (r, g, b, a.point(lambda v: 255 if v > 110 else 0)))
    return f.crop(f.getbbox())


manifest = {}
for sheet, (names, target, ref) in SHEETS.items():
    im = Image.open(os.path.join(RAW, sheet + '.png')).convert('RGBA')
    crops = []
    for name, box in zip(names, grid_cells(im, 2, 3)):
        c = clean(im.crop(box), name in MAIN_ONLY)
        crops.append(c.crop(c.getbbox()))
    refs = [crops[i] for i in (ref if ref is not None else range(len(crops)))]
    scale = target / float(np.median([body_height(c) for c in refs]))
    for name, c in zip(names, crops):
        f = finish(c.resize((max(1, round(c.width * scale)), max(1, round(c.height * scale))), Image.BOX))
        w, h = f.size
        ax = w / 2
        if name not in NO_FEET:
            m = alpha_mask(f)
            rows = max(2, h // 12)
            xs = np.where(m[h - rows:].any(0))[0]
            if len(xs):
                ax = (xs.min() + xs.max()) / 2
        f.save(os.path.join(OUT, name + '.png'))
        manifest[name] = {'w': w, 'h': h, 'ax': round(float(ax), 1)}
    print(f'{sheet}: scale {scale:.3f}')

# ---------------------------------------------------------------- UI
ui = {}
def save_ui(name, img, width):
    img = img.crop(img.getbbox())
    h = round(img.height * width / img.width)
    img = img.resize((width, h), Image.LANCZOS)
    img.save(os.path.join(OUT, name + '.png'))
    ui[name] = {'w': width, 'h': h}
    return img

im = Image.open(os.path.join(RAW, 'ui_buttons.png')).convert('RGBA')
for name, box in zip(['btn_punch', 'btn_kick', 'btn_lid', 'btn_block', 'btn_rage', 'btn_pause'], grid_cells(im, 2, 3)):
    save_ui(name, clean(im.crop(box), True), 160)


def components(path):
    im = Image.open(os.path.join(RAW, path)).convert('RGBA')
    m = alpha_mask(im)
    lab, n = ndimage.label(m, structure=np.ones((3, 3)))
    objs = ndimage.find_objects(lab)
    sizes = ndimage.sum(m, lab, range(1, n + 1))
    order = np.argsort(-sizes)
    out = []
    for i in order[:6]:
        sl = objs[i]
        if sizes[i] < sizes.max() * 0.05:
            continue
        a = np.array(im)[sl].copy()
        a[lab[sl] != i + 1] = 0
        out.append(((sl[1].start, sl[0].start), Image.fromarray(a)))
    return out

# HUD sheet: portrait (squarish), bar frame (wide, upper), bottle (wide, lower)
parts = components('ui_hud.png')
square = min(parts, key=lambda p: abs(p[1].width / p[1].height - 1))
wide = sorted([p for p in parts if p is not square][:2], key=lambda p: p[0][1])
save_ui('hud_portrait', square[1], 128)
bar = save_ui('hud_bar', wide[0][1], 480)
save_ui('hud_bottle', wide[1][1], 480)
# hollow interior of the bar frame, as fractions, for the CSS fill
m = alpha_mask(bar)
mid = m[m.shape[0] // 2]
xs = np.where(~mid)[0]
xs = xs[(xs > 10) & (xs < m.shape[1] - 10)]
col = m[:, (xs.min() + xs.max()) // 2]
ys = np.where(~col)[0]
ys = ys[(ys > 2) & (ys < m.shape[0] - 2)]
ui['hud_bar']['inner'] = [round(xs.min() / m.shape[1], 4), round(ys.min() / m.shape[0], 4), round((xs.max() + 1) / m.shape[1], 4), round((ys.max() + 1) / m.shape[0], 4)]

parts = sorted(components('ui_plates.png'), key=lambda p: p[0][0])
save_ui('plate_red', parts[0][1], 360)
save_ui('plate_dark', parts[1][1], 360)
save_ui('cap', parts[2][1], 64)
save_ui('panel', Image.open(os.path.join(RAW, 'ui_panel.png')).convert('RGBA'), 640)
save_ui('card', Image.open(os.path.join(RAW, 'ui_card.png')).convert('RGBA'), 320)

json.dump(manifest, open(os.path.join(OUT, 'anims.json'), 'w'), indent=0)
json.dump(ui, open(os.path.join(OUT, 'ui.json'), 'w'), indent=1)
print(len(manifest), 'frames;', json.dumps(ui))

# ---------------------------------------------------------------- third batch: weapons, shop, Neon Subway
RAW3 = sys.argv[3] if len(sys.argv) > 3 else None
if RAW3:
    more = {
        'nailbat_move':  (['hero_nailbat_idle0', 'hero_nailbat_idle1', 'hero_nailbat_walk0', 'hero_nailbat_walk1', 'hero_nailbat_walk2', 'hero_nailbat_walk3'], 107, None),
        'nailbat_atk':   (['hero_nailbat_atk0', 'hero_nailbat_atk1', 'hero_nailbat_atk2', 'hero_nailbat_atk3', 'hero_nailbat_atk4', 'hero_nailbat_atk5'], 101, None),
        'chainsaw_move': (['hero_chainsaw_idle0', 'hero_chainsaw_idle1', 'hero_chainsaw_walk0', 'hero_chainsaw_walk1', 'hero_chainsaw_walk2', 'hero_chainsaw_walk3'], 107, None),
        'chainsaw_atk':  (['hero_chainsaw_atk0', 'hero_chainsaw_atk1', 'hero_chainsaw_atk2', 'hero_chainsaw_atk3', 'hero_chainsaw_atk4', 'hero_chainsaw_atk5'], 92, None),
    }
    for sheet, (names, target, ref) in more.items():
        im = Image.open(os.path.join(RAW3, sheet + '.png')).convert('RGBA')
        crops = []
        for name, box in zip(names, grid_cells(im, 2, 3)):
            c = clean(im.crop(box), False)
            crops.append(c.crop(c.getbbox()))
        scale = target / float(np.median([body_height(c) for c in crops]))
        for name, c in zip(names, crops):
            f = finish(c.resize((max(1, round(c.width * scale)), max(1, round(c.height * scale))), Image.BOX))
            w, h = f.size
            m = alpha_mask(f); xs = np.where(m[h - max(2, h // 12):].any(0))[0]
            ax = (xs.min() + xs.max()) / 2 if len(xs) else w / 2
            f.save(os.path.join(OUT, name + '.png'))
            manifest[name] = {'w': w, 'h': h, 'ax': round(float(ax), 1)}
        print(f'{sheet}: scale {scale:.3f}')

    # pickup icons, one row
    im = Image.open(os.path.join(RAW3, 'items2.png')).convert('RGBA')
    m = alpha_mask(im)
    cols = [c for c in spans(m.sum(0) > 0, 12) if c[1] - c[0] > 20]
    widths = {'brick': 30, 'molotov': 18, 'nailbat': 46, 'chainsaw': 48, 'ammo': 28, 'fists': 26}
    for name, (c0, c1) in zip(widths, cols):
        c = clean(im.crop((c0, 0, c1, im.height)), True); c = c.crop(c.getbbox())
        sc = widths[name] / c.width
        f = finish(c.resize((widths[name], max(1, round(c.height * sc))), Image.BOX))
        f.save(os.path.join(OUT, 'items_' + name + '.png'))
        manifest['items_' + name] = {'w': f.width, 'h': f.height, 'ax': f.width / 2}
        # a crisp large copy for menus and the weapon button
        big = c.copy(); big.thumbnail((128, 128), Image.LANCZOS); big.save(os.path.join(OUT, 'icon_' + name + '.png'))

    # big icons for the first-batch items too (lid, pipe, machete, shotgun, beer, burger)
    old = Image.open(os.path.join(os.path.dirname(RAW3.rstrip('/')), 'raw', 'items.png')).convert('RGBA')
    m = alpha_mask(old)
    cols = [c for c in spans(m.sum(0) > 0, 12) if c[1] - c[0] > 20]
    for name, (c0, c1) in zip(['lid', 'pipe', 'machete', 'shotgun', 'beer', 'burger'], cols):
        c = clean(old.crop((c0, 0, c1, old.height)), True); c = c.crop(c.getbbox())
        c.thumbnail((128, 128), Image.LANCZOS); c.save(os.path.join(OUT, 'icon_' + name + '.png'))
    im = Image.open(os.path.join(RAW3, 'ui_shop.png')).convert('RGBA')
    for name, box, wdt in zip(['btn_blank', 'lock', 'tag', 'star', 'crate', 'capstack'], grid_cells(im, 2, 3), [160, 72, 96, 72, 200, 72]):
        save_ui(name, clean(im.crop(box), True), wdt)
    kp = Image.open(os.path.join(RAW3, 'keeper.png')).convert('RGBA'); kp = kp.crop(kp.getbbox())
    kp.thumbnail((400, 400), Image.LANCZOS); kp.save(os.path.join(OUT, 'keeper.png')); ui['keeper'] = {'w': kp.width, 'h': kp.height}
    sb = Image.open(os.path.join(RAW3, 'shop_bg.png')).convert('RGB')
    sb.save(os.path.join(OUT, 'shop_bg.jpg'), quality=86)
    bg = Image.open(os.path.join(RAW3, 'bg_subway.png')).convert('RGB')
    bg.resize((round(bg.width * 280 / bg.height), 280), Image.BOX).save(os.path.join(OUT, 'bg_subway.png'))
    fl = Image.open(os.path.join(RAW3, 'floor_subway.png')).convert('RGB')
    fl.resize((round(fl.width * 120 / fl.height), 120), Image.BOX).save(os.path.join(OUT, 'floor_subway.png'))
    json.dump(manifest, open(os.path.join(OUT, 'anims.json'), 'w'), indent=0)
    json.dump(ui, open(os.path.join(OUT, 'ui.json'), 'w'), indent=1)
    print(len(manifest), 'frames after third batch')

# ---------------------------------------------------------------- fourth batch: Neon Subway and jungle enemies
RAW4 = sys.argv[4] if len(sys.argv) > 4 else None
if RAW4:
    def unwhite(im):
        """Remove a solid white backdrop that touches the border (keeps whites inside sprites)."""
        a = np.array(im); rgb = a[:, :, :3].astype(int)
        cand = ((rgb.min(2) > 200) & (a[:, :, 3] > 0)) | (a[:, :, 3] < 60)
        lab, n = ndimage.label(cand)
        edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
        a[np.isin(lab, list(edge))] = 0
        return Image.fromarray(a)
    enemy = {
        'punk_a': (['punk_idle0', 'punk_idle1', 'punk_walk0', 'punk_walk1', 'punk_walk2', 'punk_walk3'], 114, None),
        'punk_b': (['punk_atk0', 'punk_atk1', 'punk_atk2', 'punk_hurt', 'punk_fly', 'punk_dead'], 112, [0, 2]),
        'mime_a': (['mime_idle0', 'mime_idle1', 'mime_walk0', 'mime_walk1', 'mime_walk2', 'mime_walk3'], 116, None),
        'mime_b': (['mime_block', 'mime_atk0', 'mime_atk1', 'mime_hurt', 'mime_fly', 'mime_dead'], 112, [0, 1, 2]),
        'toucan_a': (['toucan_idle0', 'toucan_idle1', 'toucan_walk0', 'toucan_walk1', 'toucan_walk2', 'toucan_walk3'], 100, None),
        'toucan_b': (['toucan_aim', 'toucan_shoot', 'toucan_reload', 'toucan_hurt', 'toucan_fly', 'toucan_dead'], 98, [0, 2]),
        'roach_a': (['roach_idle0', 'roach_idle1', 'roach_walk0', 'roach_walk1', 'roach_walk2', 'roach_walk3'], 176, None),
        'roach_b': (['roach_atk0', 'roach_atk1', 'roach_atk2', 'roach_charge', 'roach_hurt', 'roach_dead'], 160, [1, 2]),
    }
    lying = {'punk_fly', 'punk_dead', 'mime_fly', 'mime_dead', 'toucan_fly', 'toucan_dead', 'roach_dead'}
    # round 2: the lab and the castle (art/raw7)
    RAW7 = sys.argv[5] if len(sys.argv) > 5 else None
    if RAW7:
        A = lambda k: [f'{k}_idle0', f'{k}_idle1', f'{k}_walk0', f'{k}_walk1', f'{k}_walk2', f'{k}_walk3']
        MELEE = lambda k: [f'{k}_atk0', f'{k}_atk1', f'{k}_atk2', f'{k}_hurt', f'{k}_fly', f'{k}_dead']
        SNIPE = lambda k: [f'{k}_aim', f'{k}_shoot', f'{k}_reload', f'{k}_hurt', f'{k}_fly', f'{k}_dead']
        BOSS = lambda k: [f'{k}_atk0', f'{k}_atk1', f'{k}_atk2', f'{k}_charge', f'{k}_hurt', f'{k}_dead']
        for k, src, h, kind in [('secbot', 'secbot', 120, MELEE), ('intern', 'intern', 108, SNIPE), ('clone', 'clone', 106, MELEE),
                                ('noggin', 'noggin', 178, BOSS), ('skel', 'skel', 112, MELEE), ('witch', 'witch', 110, SNIPE),
                                ('butler', 'butler', 118, MELEE), ('baron', 'baron', 186, BOSS)]:
            enemy[(RAW7, src + '_a')] = (A(k), h, None)
            enemy[(RAW7, src + '_b')] = (kind(k), h - 4, [1, 2] if kind is BOSS else [0, 2] if kind is SNIPE else [0, 1, 2])
            lying.update({f'{k}_fly', f'{k}_dead'})
    for sheet, (names, target, ref) in enemy.items():
        src_dir, sheet = sheet if isinstance(sheet, tuple) else (RAW4, sheet)
        im = Image.open(os.path.join(src_dir, sheet + '.png')).convert('RGBA')
        if sheet == 'toucan_b':
            im = unwhite(im)
        crops = []
        for name, box in zip(names, grid_cells(im, 2, 3)):
            c = clean(im.crop(box), name in ('mime_hurt',) and False)
            crops.append(c.crop(c.getbbox()))
        refs = [crops[i] for i in (ref if ref is not None else range(len(crops)))]
        scale = target / float(np.median([body_height(c) for c in refs]))
        for name, c in zip(names, crops):
            f = finish(c.resize((max(1, round(c.width * scale)), max(1, round(c.height * scale))), Image.BOX))
            w, h = f.size; ax = w / 2
            if name not in lying:
                xs = np.where(alpha_mask(f)[h - max(2, h // 12):].any(0))[0]
                if len(xs): ax = (xs.min() + xs.max()) / 2
            f.save(os.path.join(OUT, name + '.png'))
            manifest[name] = {'w': w, 'h': h, 'ax': round(float(ax), 1)}
        print(f'{sheet}: scale {scale:.3f}')
    json.dump(manifest, open(os.path.join(OUT, 'anims.json'), 'w'), indent=0)
    print(len(manifest), 'frames after enemies')
