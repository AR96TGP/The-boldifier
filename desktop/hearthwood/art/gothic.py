# The kingdom: teaches the clay kit gothic, before any building is made. Everything that uses the kit follows.
# python gothic.py [part parts] [name,name]   writes models/royal/*.glb, homes.json and recipes.json
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit; from kit import *
PAL.update(gwall='#A2A6AB', gwall2='#AFB2B6', gwall3='#93989F', pale='#EBE1CE', pale2='#D9CDB7', pale3='#C7BCA8', shiner='#D8574E', shineb='#4F83D6', shineg='#57A878', shiney='#F2B53C', crest='#2F5FB3', goldc='#F0B93C', slab1='#D5D3D0', slab2='#C6C5C5', slab3='#E0DDD8', bluesail='#5F88C2', oakb='#8A5A3A', oakb2='#754A2E')
SWAP = {'cream': 'gwall', 'plaster': 'gwall', 'timber': 'pale', 'timber2': 'pale2', 'cobble': 'slab1', 'cobble2': 'slab2', 'path': 'slab1', 'path2': 'slab2', 'path3': 'slab3', 'darkwood': 'pale2'}
plain = [0]; put0 = kit.put
def put(me, m, *a, **k):
    o = put0(me, m if plain[0] else SWAP.get(m, m), *a, **k)
    if not plain[0] and len(me.polygons) <= 8 and not o.modifiers: [setattr(q, 'use_smooth', False) for q in me.polygons] # cut stone, not soft clay
    return o
kit.put = put; STEEP = 1.32
def raw(f): # barrels, crates, boats and people stay what they are
    def g(*a, **k):
        plain[0] += 1
        try: return f(*a, **k)
        finally: plain[0] -= 1
    return g
def lancet(w, h, n=4): # the outline of a pointed arch: two arcs that meet
    w2 = w / 2; rise = min(w * .95, h * .62); s = h - rise; r = (rise * rise + w2 * w2) / (2 * w2) if rise > w2 else w2; R_ = max(r, w2); cx = w2 - R_; top_ = math.atan2(rise, -cx) if R_ > w2 else math.pi / 2; p = [(-w2, 0), (w2, 0)]
    for i in range(n + 1): a = top_ * i / n; p.append((cx + R_ * math.cos(a), s + R_ * math.sin(a)))
    for i in range(n - 1, -1, -1): a = top_ * i / n; p.append((-(cx + R_ * math.cos(a)), s + R_ * math.sin(a)))
    return p
def arch(c, w, h, d, m, face='y', bevel=.02):
    pts = lancet(w, h); k = len(pts); v = [(x, -d / 2, z) for x, z in pts] + [(x, d / 2, z) for x, z in pts]; f = [tuple(range(k)), tuple(reversed(range(k, 2 * k)))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]
    o = put(mesh(v, f), m, c, (0, 0, math.pi / 2 if face == 'x' else 0), 0); [setattr(q, 'use_smooth', False) for q in o.data.polygons]; return o
def gem(at, r, m, face='y'): # a small pane of coloured glass, standing on its tip
    o = put(mesh([(-r * .62, 0, 0), (0, 0, -r), (r * .62, 0, 0), (0, 0, r)], [(0, 1, 2, 3)]), m, at, (0, 0, math.pi / 2 if face == 'x' else 0)); return o
GEMS = ('shiner', 'shineb', 'shineg', 'shiney')
def panes(q, w, h, d, face): # q(depth, height) and a step to the side
    for i, (dx, z) in enumerate(((-.25, .24), (.25, .24), (-.25, .52), (.25, .52), (0, .78))): gem(q(d, h * z, dx * w), min(w * .21, h * .11), GEMS[(i * 3 + int(h * 100)) % 4], face)
def door(c, w, h, face='y'):
    out = -1 if face == 'y' else 1; q = lambda a, z=0, s=0: (c[0] + s, c[1] + out * a, c[2] + z) if face == 'y' else (c[0] + out * a, c[1] + s, c[2] + z); h *= 1.16
    arch(q(0), w + .11, h + .08, .07, 'pale', face); arch(q(.022), w, h, .06, 'door', face); [box(q(.056, h * t), (w * .8, .012, .018) if face == 'y' else (.012, w * .8, .018), 'gold2', 0) for t in (.25, .55)]; ball(q(.066, h * .42, w * .26), .017, 'gold', sub=1)
def window(c, w, h, face='y', box_=True):
    out = 1 if face == 'x' else -1; face = face[0]; w, h = w * .86, h * 1.34; q = lambda a, z=0, s=0: (c[0] + s, c[1] + out * a, c[2] - .03 + z) if face == 'y' else (c[0] + out * a, c[1] + s, c[2] - .03 + z)
    arch(q(0, -.025), w + .075, h + .07, .06, 'pale', face); arch(q(.022), w, h, .045, 'glow', face); panes(q, w, h, .0465, face); box(q(.046, h * .42), (.014, .014, h * .84) if face == 'y' else (.014, .014, h * .84), 'pale', 0)
    if box_: box(q(.06, -.035), (w + .1, .085, .045) if face == 'y' else (.085, w + .1, .045), 'pale2', .0); [ball(q(.075, .0, i * w * .36), .03, ('rose', 'white', 'pumpkin')[i + 1], sub=1) for i in (-1, 0, 1)]
def chimney(c, h=.34, w=.15): box((c[0], c[1], c[2] + h / 2), (w, w, h), 'gwall', .0); box((c[0], c[1], c[2] + h), (w + .05, w + .05, .05), 'pale', .0); box((c[0], c[1], c[2] + h * .35), (w + .025, w + .025, .03), 'pale2', 0); cyl((c[0], c[1], c[2] + h + .06), .045, .08, 'gwall3', bevel=0, n=8)
def footing(cx, cy, w, d, h=.11):
    for ax, n, L, D in (('x', max(2, round(w / .3)), w, d), ('y', max(2, round(d / .3)), d, w)):
        for s in (-1, 1):
            for i in range(n): p = -L / 2 + L / n * (i + .5); c = (cx + p, cy + s * D / 2, h / 2) if ax == 'x' else (cx + s * D / 2, cy + p, h / 2); q = L / n * .985; box(c, (q, .12, h) if ax == 'x' else (.12, q, h), kit.R.choice(['pale3', 'pale2']), .0)
def timber(cx, cy, w, d, z0, h, lean=True): # no beams any more: pale corner stones and a thin course on top
    m = max(3, round(h / .1))
    for sx in (-1, 1):
        for sy in (-1, 1): quoin(cx + sx * w / 2, cy + sy * d / 2, z0, h, m)
    for sy in (-1, 1): box((cx, cy + sy * d / 2, z0 + h - .02), (w + .05, .055, .03), 'gwall2', 0)
    for sx in (-1, 1): box((cx + sx * w / 2, cy, z0 + h - .02), (.055, d + .05, .03), 'gwall2', 0)
EDGE, BUTT, RIDGE = ['pale'], [True], [None]; ROUND = [False] # imperial.py changes these
def quoin(x, y, z0, h, m, t=.10): [box((x, y, z0 + h / m * (i + .5)), (t - .02 * (i % 2),) * 2 + (h / m * .97,), ('pale', 'pale2')[i % 2], 0) for i in range(m)]
def finial(x, y, z, s=1.0): cyl((x, y, z + .05 * s), .016 * s, .12 * s, 'gold', r2=.004, bevel=0, n=6); ball((x, y, z), .026 * s, 'gold', sub=1)
def pinnacle(x, y, z, kind, h=.12, r=.055): # a small spire on a corner
    box((x, y, z + h / 2), (r * 1.7, r * 1.7, h), 'pale', 0); cyl((x, y, z + h + r * 2.1), r * 1.32, r * 4.2, kind, r2=.004, bevel=0, n=8); finial(x, y, z + h + r * 4.2, .8)
prism0 = kit.prism
def prism(c, w, d, h, m, bevel=.02): return prism0(c, w, d, h * STEEP, m, 0)
def coping(place, half, rise, ov, a, x, run): # the pale edge that stands above the roof at a gable
    for g in (-1, 1): beam_(place, (x, g * (half + ov) / 2, (rise - ov * math.tan(a)) / 2 + .055), (.075, run + .05, .10), 'pale', (-g * a, 0, 0))
def beam_(place, c, s, m, rot): return kit.box(c, s, m, 0, rot)
def rose(e, z, sg, r, face='x'): # a round window high in the gable
    f = (0, math.pi / 2, 0) if face == 'x' else (math.pi / 2, 0, 0); at = lambda d: (e + sg * d, 0, z); cyl(at(.0), r + .028, .05, 'pale', bevel=0, n=12, rot=f); cyl(at(.012), r, .05, 'glow', bevel=0, n=12, rot=f)
    for i in range(4): b = i * math.pi / 2 + .78; gem((e + sg * .0385, math.cos(b) * r * .5, z + math.sin(b) * r * .5), r * .34, GEMS[i], face)
def roof(c, L, W, rise, kind, over=.1, th=.09, cols=None):
    rise *= STEEP; a = math.atan2(rise, W / 2); ov = min(over, .07); run = (W / 2 + ov) / math.cos(a); LL = L + ov * 1.2; k = cols or max(3, round(LL / .17)); rows = max(3, round(run / .13)); tw, tl = LL / k, run / rows; C = Vector(c)
    for s in (-1, 1):
        ang = a if s < 0 else -a; mid = Vector((0, s * (W / 2 + ov) / 2, rise - (W / 2 + ov) / 2 * math.tan(a))); nrm = Vector((0, s * math.sin(a), math.cos(a))); kit.box(C + mid + nrm * .012, (LL - .04, run - .02, .045), kind + '2', 0, (ang, 0, 0))
        for r in range(rows):
            u = -run / 2 + tl * (r + .5); d = Vector((0, s * math.cos(a), -math.sin(a))) * u
            for j in range(k + (r % 2)):
                x = -LL / 2 + tw * (j + (.5 if r % 2 == 0 else 0)); w = tw * .985
                if r % 2 and j in (0, k): w = tw * .5; x += tw * .25 * (1 if j == 0 else -1)
                shingle(C + mid + Vector((x, 0, 0)) + d + nrm * .045, (w, tl * 1.3, .04), kind + kit.R.choice(['', '', '2', '3']), (ang + (.09 if s < 0 else -.09), 0, 0))
        for e in (-1, 1): kit.box(C + Vector((e * (LL / 2 + .01), 0, 0)) + mid + nrm * .05, (.05, run + .02, .075), EDGE[0], 0, (ang, 0, 0))
    kit.box(C + Vector((0, 0, rise + .06)), (LL, .07, .07), RIDGE[0] or kind + '2', 0)
    for e in (-1, 1): finial(c[0] + e * (LL / 2), c[1], c[2] + rise + .13)
def shingle(c, s, m, rot): # flat and thin, like slate
    x, y, z = s[0] / 2, s[1] / 2, s[2] / 2; v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x + .008, -y + .008, z), (x - .008, -y + .008, z), (x - .008, y - .008, z), (-x + .008, y - .008, z)]; return put(mesh(v, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), m, c, rot)
def lantern(x, y): cyl((x, y, .025), .045, .05, 'pale2', bevel=0, n=8); cyl((x, y, .24), .017, .42, 'pale', bevel=0, n=8); box((x, y, .47), (.075, .075, .09), 'glow', 0, taper=1.25); cyl((x, y, .55), .075, .07, 'gwall3', r2=.012, bevel=0, n=4, rot=(0, 0, math.pi / 4)); finial(x, y, .585, .6)
def well(): # the same water under a little gothic roof
    for z, n in ((.07, 8), (.19, 8)): [box((math.cos(a) * .2, math.sin(a) * .2, z), (.09, .165, .125), kit.R.choice(['gwall', 'gwall2', 'gwall3']), 0, (0, 0, a)) for a in [2 * math.pi * (i + (z > .1) * .5) / n for i in range(n)]]
    cyl((0, 0, .262), .25, .03, 'pale', bevel=0, n=8); cyl((0, 0, .27), .17, .03, 'water', bevel=0, n=16); [box((s * .21, 0, .42), (.05, .06, .34), 'pale', 0) for s in (-1, 1)]; cyl((0, 0, .50), .022, .42, 'pale2', rot=(0, math.pi / 2, 0), bevel=0, n=8); cyl((0, 0, .38), .05, .08, 'oakb', r2=.058, bevel=0, n=10); roof((0, 0, .58), .4, .32, .17, 'blue', .05, .05, 4)
def windmill(): # slim, white edges, a needle on top and blue sails
    cyl((0, 0, .62), .35, 1.06, 'gwall', r2=.235, bevel=0, n=20); cyl((0, 0, .08), .40, .16, 'pale3', bevel=0, n=20); [cyl((0, 0, z), r, .045, 'pale', bevel=0, n=20) for z, r in ((.56, .325), (1.14, .262))]
    for i in range(6): # buttresses
        a = i * math.pi / 3 + math.pi / 6; box((math.cos(a) * .43, math.sin(a) * .43, .2), (.13, .075, .4), 'pale2', 0, (0, 0, a), .72); cyl((math.cos(a) * .44, math.sin(a) * .44, .45), .042, .13, 'pale', r2=.004, bevel=0, n=6)
    cyl((0, 0, 1.40), .345, .50, 'red', r2=.03, bevel=0, n=20); cyl((0, 0, 1.2), .36, .05, 'red2', bevel=0, n=20); finial(0, 0, 1.67, 1.4); door((0, -.345, .1), .17, .29); window((.26, -.16, .62), .11, .16, 'x', False); window((-.30, .0, .62), .11, .16, 'x-', False)
    c = Vector((.3, 0, 1.0)); cyl(c - Vector((.03, 0, 0)), .04, .22, 'oakb', rot=(0, math.pi / 2, 0), bevel=0, n=8); ball(c + Vector((.1, 0, 0)), .05, 'gold', sub=2)
    box((-.42, -.32, .09), (.17, .14, .18), 'white', .06); box((-.27, -.42, .08), (.16, .13, .16), 'white', .06, (0, 0, .4))
for n_ in ('arch', 'door', 'window', 'chimney', 'footing', 'timber', 'prism', 'roof', 'lantern', 'well', 'windmill'): setattr(kit, n_, globals()[n_])
import buildings; from buildings import *
def fence(x0, y0, x1, y1, h=.2): # a low stone railing
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, round(L / .42)); a = math.atan2(y1 - y0, x1 - x0); at = lambda t: (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t)
    for i in range(n + 1): x, y = at(i / n); box((x, y, h * .56), (.06, .06, h * 1.12), 'pale', 0); cyl((x, y, h * 1.12 + .03), .038, .06, 'pale2', r2=.004, bevel=0, n=4, rot=(0, 0, math.pi / 4))
    for z, t in ((h * .92, .04), (h * .12, .035)): box(((x0 + x1) / 2, (y0 + y1) / 2, z), (L, .045, t), 'pale', 0, (0, 0, a))
    m = max(1, round(L / .085)); [cyl((*at((i + .5) / m), h * .5), .012, h * .72, 'pale2', bevel=0, n=4) for i in range(m)]
def cloth(y, z, w=.085, h=.24, k=0): # a gold banner with a blue crest, flat on a wall
    beam((0, y - .035, z), (w * 2 + .04, .016, .016), 'gold2', e=.003); put(mesh([(-w, y - .04, z), (w, y - .04, z), (w, y - .04, z - h), (0, y - .04, z - h * .80), (-w, y - .04, z - h)], [(0, 4, 3), (0, 3, 1), (1, 3, 2)]), 'goldc'); s = w * .52; put(mesh([(-s, y - .047, z - h * .22), (s, y - .047, z - h * .22), (s, y - .047, z - h * .44), (0, y - .047, z - h * .62), (-s, y - .047, z - h * .44)], [(0, 4, 3, 2, 1)]), 'crest'); ball((0, y - .049, z - h * .37), s * .36, 'white', (1, .3, 1), sub=1)
def flag(x, y, z, m='thatch', h=.26): cyl((x, y, z + h / 2), .011, h, 'gold2', bevel=0, n=6); put(mesh([(x, y, z + h - .01), (x + .17, y, z + h - .055), (x, y, z + h - .10)], [(0, 1, 2)]), 'crest' if m != 'gold' else 'goldc')
def bridge(): # runs along x: a stone arch, broad and low, with a railing
    n = 10; up = lambda t: .055 + .085 * math.sin(math.pi * t); [box((-.5 + (i + .5) / n, 0, up((i + .5) / n)), (1.0 / n * 1.02, .70, .06), ('slab1', 'slab3', 'slab2')[i % 3], 0) for i in range(n)]
    for s in (-1, 1): [(box((-.5 + (i + .5) / n, s * .335, up((i + .5) / n) - .07), (1.0 / n * 1.02, .07, .14), 'pale3', 0), box((-.5 + (i + .5) / n, s * .335, up((i + .5) / n) + .215), (1.0 / n * 1.04, .055, .04), 'pale', 0), cyl((-.5 + (i + .5) / n, s * .335, up((i + .5) / n) + .11), .014, .18, 'pale2', bevel=0, n=5)) for i in range(n)]; [(box((x, s * .335, .16), (.085, .085, .32), 'pale', 0), ball((x, s * .335, .345), .04, 'gold', sub=1)) for x in (-.46, .46)]; box((0, s * .3, -.15), (.16, .1, .3), 'pale3', 0, taper=.9)
def sails(): # round (0, 0, 0)
    ball((.0, 0, 0), .05, 'gold', sub=2)
    for k in range(4):
        a = .45 + k * math.pi / 2; d = Vector((0, math.cos(a), math.sin(a))); s = Vector((0, -math.sin(a), math.cos(a))); box(d * .38, (.03, .74, .032), 'pale', 0, (a, 0, 0)); box(Vector((-.006, 0, 0)) + d * .45 + s * .085, (.016, .54, .15), 'bluesail', 0, (a, 0, 0)); [box(Vector((.008, 0, 0)) + d * q + s * .085, (.016, .016, .16), 'pale', 0, (a, 0, 0)) for q in (.2, .36, .52, .70)]; box(Vector((.008, 0, 0)) + d * .45 + s * .16, (.016, .54, .016), 'pale', 0, (a, 0, 0))
for n_ in ('barrel', 'crate', 'logs', 'planks', 'table', 'sack', 'villager', 'awning', 'cab', 'pumpk', 'carrots'): setattr(buildings, n_, raw(getattr(buildings, n_)))
for n_ in ('fence', 'flag', 'bridge', 'sails'): setattr(buildings, n_, globals()[n_])
buildings.SHAPES['bridge'] = bridge; buildings.SHAPES['sails'] = sails; from buildings import *
import homes; from homes import *
STY = {'kind': 'roof'}
def slab(w, h, y, z, m, d=.05, n=5):
    p = lancet(w, h); k = len(p); v = [(x, y - d, z + q) for x, q in p] + [(x, y, z + q) for x, q in p]; o = put(mesh(v, [tuple(range(k))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]), m); [setattr(q, 'use_smooth', False) for q in o.data.polygons]; return o
def hwindow(c, w, h, face='y', box_=True): # for walls that look to the front
    x, y, z = c; w, h = w * .88, h * 1.36; z -= .035; n = len(CUR); slab(w + .075, h + .07, y + .02, z - .025, 'pale', .05); slab(w, h, y + .012, z, 'glow', .052); panes(lambda d, q, s=0: (s, y - d, z + q), w, h, .0415, 'y'); beam((0, y - .043, z + h * .42), (.014, .014, h * .84), 'pale', e=.003)
    if box_: beam((0, y - .065, z - .035), (w + .1, .08, .045), 'pale2'); [ball((i * w * .36, y - .078, z + .004), .032, ('rose', 'white', 'pumpkin')[i + 1], sub=1) for i in (-1, 0, 1)]
    for o in CUR[n:]: o.location = Vector(o.location) + Vector((x, 0, 0))
def wall(c, k, l, S, H, r, door_, trim):
    w = out(l); z0 = FOOT if l == 1 else top(l - 1); h = H0 if l == 1 else H1; a, b = reach(c, k, -1, S, w), reach(c, k, 1, S, w); n0 = len(CUR); y = -w; mid, L = (b - a) / 2, a + b
    ca, cb = .02 * (a == w), .02 * (b == w); box((mid + (ca - cb) / 2, y + .03, z0 + h / 2), (L - ca - cb, .06, h), 'gwall', .0)
    for i in range(3): X, Z = r.uniform(-a + .1, b - .1), z0 + r.uniform(.05, h - .08); put(mesh([(X - .06, y - .003, Z), (X + .06, y - .003, Z), (X + .06, y - .003, Z + .05), (X - .06, y - .003, Z + .05)], [(0, 1, 2, 3)]), r.choice(['gwall2', 'gwall3'])) # single stones, a little lighter or darker
    box((mid, y + .012, z0 + h - .018), (L + (.02 if a == w or b == w else 0), .055, .03), 'gwall2', 0) # a thin course between the stories
    for s, e in ((-1, a), (1, b)):
        if e == w and s > 0: quoin(s * w, y, z0, h, 5, .105) # corner stones, long and short
        if e == w and l == 1 and BUTT[0]: box((s * (w - .03), y - .05, .15), (.085, .09, .30), 'pale2', 0, taper=.6) # a buttress
    if l == 1: m = max(2, round(L / .32)); [tile((-a + L / m * (i + .5), y, FOOT / 2), (L / m * .985, .125, FOOT), r.choice(['pale3', 'pale2']), (0, 0, 0)) for i in range(m)]
    roofed = H.get(add(c, D[k]), 0) >= 1; u = r.random()
    if roofed:
        if H[add(c, D[k])] < l - 1: hwindow((0, y, z0 + .13), .12, .16, 'y', False)
    elif door_:
        door((0, y, FOOT - .01), .19, .33); [box((0, y - .075 - i * .06, .075 - i * .04), (.30 + i * .05, .09, .05), 'pale2', 0) for i in range(2)]; beam((.21, y - .07, .47), (.014, .1, .014), 'hair3', e=.002); box((.21, y - .115, .41), (.05, .05, .07), 'glow', 0); cyl((.21, y - .115, .465), .045, .04, 'gwall3', r2=.006, bevel=0, n=4); [ball((-.22 + dx, y - .08, .05), .05, m_) for dx, m_ in ((0, 'leafg'), (-.07, 'ivy2'))]; ball((-.22, y - .11, .1), .025, 'rose')
    elif l == 1 and u < .22: hwindow((0, y, z0 + .13), .15, .18); homes.ivy(y, .06, .42, .29 * r.choice((-1, 1)), r)
    elif l == 1 and u < .45: hwindow((-.10, y, z0 + .13), .14, .18); n1 = len(CUR); cloth(y, z0 + .40); [setattr(o, 'location', Vector(o.location) + Vector((.19, 0, 0))) for o in CUR[n1:]]
    elif l > 1 and u < .32: [hwindow((s * .15, y, z0 + .10), .12, .17, 'y', True) for s in (-1, 1)]
    elif l > 1 and u < .52: # a stone balcony
        slab(.20, .36, y + .02, z0 + .05, 'pale', .055); slab(.14, .31, y + .012, z0 + .05, 'glow', .056); panes(lambda d, q, s=0: (s, y - d, z0 + .05 + q), .14, .31, .046, 'y'); box((0, y - .085, z0 + .035), (.40, .18, .04), 'pale2', 0); box((0, y - .085, z0 - .02), (.26, .13, .07), 'pale3', 0, taper=1.0); box((0, y - .165, z0 + .175), (.41, .035, .035), 'pale', 0); [cyl((-.18 + i * .06, y - .165, z0 + .11), .012, .12, 'pale', bevel=0, n=5) for i in range(7)]; [box((s * .19, y - .09, z0 + .175), (.03, .16, .035), 'pale', 0) for s in (-1, 1)]; [ball((-.12 + i * .08, y - .172, z0 + .2), .03, ('rose', 'white', 'pumpkin', 'lilac')[i], sub=1) for i in range(4)]
    elif l > 1 and u < .74: hwindow((0, y, z0 + .10), .14, .19); [(lambda n1: (cloth(y, z0 + h - .08), [setattr(o, 'location', Vector(o.location) + Vector((s * .245, 0, 0))) for o in CUR[n1:]]))(len(CUR)) for s in (-1, 1)]
    else: hwindow((0, y, z0 + .11), .16, .20)
    turn(n0, c[0], c[1], 0, k * math.pi / 2)
class GWing(homes.Wing):
    def __init__(s, axis, mid, lo, hi, half, rise, openlo=True, openhi=True): homes_init(s, axis, mid, lo, hi, half, rise * STEEP, openlo, openhi)
    def build(s, z, others, high, kind, wh):
        n0 = len(CUR); a = math.atan2(s.rise, s.half); ov, ol = .065, .03; run = (s.half + ov) / math.cos(a); lo, hi = s.lo - (ol if s.openlo else 0), s.hi + (ol if s.openhi else 0); LL, mu = hi - lo, (hi + lo) / 2
        inside = lambda x, y: any(abs(x - c[0]) < .5 - .06 and abs(y - c[1]) < .5 - .06 for c in high)
        prism0(((s.lo + s.hi) / 2, 0, 0), 2 * s.half, s.hi - s.lo, s.rise * .985, 'gwall', 0); rows, k = max(3, round(run / .135)), max(2, round(LL / .165)); tw, tl = LL / k, run / rows
        for g in (-1, 1):
            q = lambda e, t: (0, g * (s.half + ov - e * math.cos(a)) + g * t * math.sin(a), -ov * math.tan(a) + e * math.sin(a) + t * math.cos(a)); rx = -g * a; p = q(run / 2, .010); box((mu, p[1], p[2]), (LL - .02, run, .04), kind + '4', .0, (rx, 0, 0))
            for i in range(rows):
                e = tl * (i + .5)
                for j in range(k + i % 2):
                    u = lo + tw * (j + (.5 if i % 2 == 0 else 0)); w = tw * .985
                    if i % 2 and j in (0, k): w = tw * .5; u += tw * .25 * (1 if j == 0 else -1)
                    p = q(e, .042); X, Y = s.world(u, p[1]); mine = s.at(X, Y, .2)
                    if any(o.at(X, Y) > mine + .035 and not (mine < .01 and o.rise < s.rise) for o in others) or inside(X, Y): continue
                    shingle((u, p[1], p[2]), (w, tl * 1.3, .04), kind + kit.R.choice(['', '', '2', '3']), (rx + g * .09, 0, 0))
        for e, op, sg in ((s.lo, s.openlo, -1), (s.hi, s.openhi, 1)):
            if not op: continue
            x = e + sg * ol
            for g in (-1, 1): p = (g * (s.half + ov) / 2 + g * .035 * math.sin(a), (s.rise - ov * math.tan(a)) / 2 + .035 * math.cos(a)); box((x, p[0], p[1]), (.058, run + .02, .075), EDGE[0], 0, (-g * a, 0, 0))
            finial(x, 0, s.rise + .12, 1.25 if s.half > .3 else .9)
            if s.half > .3: rose(e + sg * .005, s.rise * .34, sg, .065); [pinnacle(x - sg * .02, g * (s.half + .02), -.06, kind) for g in (-1, 1)]
            elif s.rise > .2: n1 = len(CUR); hwindow((0, 0, s.rise * .14), .10, .15, 'y', False); turn(n1, e, 0, 0, sg * math.pi / 2)
        box((mu, 0, s.rise + .055), (LL - .02, .06, .06), RIDGE[0] or kind + '2', 0); turn(n0, *(s.world(0, 0)), z, 0 if s.axis == 'x' else math.pi / 2)
homes_init = homes.Wing.__init__
def pyramid(c, z, half, rise, kind): # the spire of a tower, with a small one on every corner
    n0 = len(CUR); rise = rise * 1.75; ov = .03; a = math.atan2(rise, half + ov); run = (half + ov) / math.cos(a); rows = max(4, round(run / .14)); tl = run / rows; cyl((0, 0, rise / 2 - .01), (half + ov) * 1.40, rise + .02, kind + '4', r2=.006, bevel=0, n=4, rot=(0, 0, math.pi / 4))
    for k in range(4):
        n1 = len(CUR)
        for i in range(rows):
            e = tl * (i + .5); d = half + ov - e * math.cos(a); W = 2 * d; m = max(1, round(W / .15)); [shingle((-W / 2 + W / m * (j + .5), -d - .03 * math.sin(a), e * math.sin(a) + .03 * math.cos(a)), (W / m * .985, tl * 1.25, .035), kind + kit.R.choice(['', '', '2', '3']), (a - .08, 0, 0)) for j in range(m)]
        turn(n1, 0, 0, 0, k * math.pi / 2); pinnacle((half + .01) * (1 if k in (0, 1) else -1), (half + .01) * (1 if k in (1, 2) else -1), -.10, kind, .15, .05)
    finial(0, 0, rise + .02, 1.6); turn(n0, c[0], c[1], z, 0)
def turret(x, y, z, h, kind, r=.115): # a round one that grows out of a corner
    cyl((x, y, z - .10), .03, .2, 'pale2', r2=r, bevel=0, n=10); cyl((x, y, z + h / 2), r, h, 'gwall', bevel=0, n=10); [cyl((x, y, q), r + .016, .04, 'pale', bevel=0, n=10) for q in (z + .01, z + h)]; cyl((x, y, z + h + .22), r + .04, .42, kind, r2=.006, bevel=0, n=10); finial(x, y, z + h + .43, 1.3)
    for a in (-.6, -1.57 - .97, .5): n = len(CUR); slab(.05, .16, 0, 0, 'pale', .012); slab(.032, .135, 0, .01, 'glow', .018); turn(n, x + math.cos(a) * r, y + math.sin(a) * r, z + h * .35, a + math.pi / 2)
def home(shape, n, kind='roof', turns=0, green=False, seed=1):
    S, H, da, front = home0(shape, n, kind, turns, green, seed); a = heart(S)
    if n >= 2: # turrets on the outer corners of the main house
        done = 0
        for dx, dy in ((1, -1), (-1, -1), (1, 1), (-1, 1)):
            if done == (1 if len(S) < 3 else 2) + (n > 3): break
            if (a[0] + dx, a[1]) in S or (a[0], a[1] + dy) in S or (a[0] + dx, a[1] + dy) in S: continue
            l = min(H[a], 3); w = out(l); turret(a[0] + dx * (w + .02), a[1] + dy * (w + .02), top(l) - .42, .50, kind); done += 1
    return S, H, da, front
home0 = homes.home; homes.slab = slab; homes.window = hwindow; homes.wall = wall; homes.Wing = GWing; homes.pyramid = pyramid; homes.home = home; homes.shutters = lambda *a: None
from homes import *
def also(f, **m): # the same building, with a few other colours
    def g(*a, **k):
        old = {q: SWAP.get(q) for q in m}; SWAP.update(m)
        try: return f(*a, **k)
        finally: [SWAP.__setitem__(q, v) if v else SWAP.pop(q) for q, v in old.items()]
    return g
cyl_ = kit.cyl
def mcyl(c, r, h, m, r2=None, bevel=.02, n=20, rot=(0, 0, 0)): # the round walls and the cap of a mill
    if r > .3 and r2 is not None and r2 < .1: o = cyl_((c[0], c[1], c[2] + h * .22), r * .98, h * 1.45, m, r2=.02, bevel=0, n=20); finial(c[0], c[1], c[2] + h * .95, 1.5); return o
    if h > 1 and m == 'cream':
        for i in range(6): a = i * math.pi / 3 + math.pi / 6; box((c[0] + math.cos(a) * (r + .055), c[1] + math.sin(a) * (r + .055), .2), (.13, .075, .4), 'pale2', 0, (0, 0, a), .72); cyl_((c[0] + math.cos(a) * (r + .06), c[1] + math.sin(a) * (r + .06), .45), .042, .13, 'pale', r2=.004, bevel=0, n=6)
    return cyl_(c, r, h, m, r2, 0 if r > .2 else bevel, n, rot)
def mill(mod, name):
    f = getattr(mod, name)
    def g(): old = mod.cyl; mod.cyl = mcyl; f(); mod.cyl = old
    return g
ERA = ['royal']
def out_(k, end=''): return os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models', ERA[0], k + end + '.glb')
def save(name, path):
    bpy.context.view_layer.update(); o = join(name); n = sum(len(p.vertices) - 2 for p in o.data.polygons); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True); bpy.data.objects.remove(o); return n
def all_homes(names, info):
    tot = {}
    for q, k in enumerate(homes.SHAPES):
        for n in (1, 2, 3, 4, 0):
            name = f'home_{k}_{n}' if n else f'home_{k}_garden'
            if (not n and not gardens(homes.SHAPES[k])) or not names(name): continue
            begin(); shift.m = 0; SMOKE.clear()
            if n: S, H, da, front = home(k, n, 'roof', 0, False, q + 3); info[f'{k}_{n}'] = dict(cells=S, heights=[H[c] for c in S], smoke=[list(p) for p in SMOKE], door=[*da, front])
            else: homes.garden(homes.SHAPES[k], gardens(homes.SHAPES[k]), B(q)); info[f'{k}_garden'] = dict(cells=gardens(homes.SHAPES[k]))
            tot[name] = save(name, out_(name))
    return tot
# ---- everything else: the other files take the taught kit as it is, only a few things are said again
import recipes; ROYAL = dict(recipes.RECIPES)
for n_ in ('longtable', 'pie', 'bread_sign', 'mug_sign', 'fish_sign'): setattr(recipes, n_, raw(getattr(recipes, n_)))
def slabs(x0, x1, y0, y1, n, m, seed, holes=()): # paving, cut straight
    r = B(seed); n, m = max(1, round(n * .75)), max(1, round(m * .75)); dx, dy = (x1 - x0) / n, (y1 - y0) / m
    for i in range(n):
        for j in range(m):
            x, y = x0 + dx * (i + .5), y0 + dy * (j + .5)
            if not any(abs(x - a) < b and abs(y - c) < d for a, b, c, d in holes): tile((x, y, .012), (dx * .955, dy * .955, .035), r.choice(['slab1', 'slab2', 'slab3']), (0, 0, 0))
recipes.slabs = slabs; ROYAL['millbakery'] = (mill(recipes, 'millbakery'), 2, 2); from recipes import *; import river
def banner(x, y, z, k=0, m='royal', h=.34): n = len(CUR); cloth(0, 0, .085, h); turn(n, x, y, z, k * math.pi / 2)
for n_ in ('rowboat', 'lilies', 'reeds', 'board', 'folk', 'boat_own', 'boat_river'): setattr(river, n_, raw(getattr(river, n_)))
river.banner = banner; ROYAL.update(river.RECIPES); from river import *; import friends
for n_ in ('hive', 'anvil', 'beds', 'shroom', 'leaves', 'boulder', 'bough', 'gnome', 'cat'): setattr(friends, n_, raw(getattr(friends, n_)))
ROYAL.update({k: v for k, v in friends.FRIENDS.items() if k[:2] != 'd_'}); friends.banner = banner; from friends import *
def palace(): # 3 x 2: the city hall has become a palace. Two wings, a gate with a great rose window, and the tallest spire of all
    block({(0, 1): 3, (1, 1): 3, (2, 1): 3, (0, 0): 2, (2, 0): 2}, 'royal', 13, [], 'sh_yellow'); slabs(.52, 1.48, -.46, .56, 6, 6, 4); X = 1.0
    for x in (0, 2): turret(x - .43 if x == 0 else x + .43, -.43, 1.02, .62, 'royal', .15); turret(x + .41 if x == 0 else x - .41, -.43, 1.10, .40, 'royal', .10); [cloth_at(x + d, -.45, 1.24, .28) for d in (-.26, .26)]
    [turret(x, 1.42, 1.75, .55, 'royal', .13) for x in (-.42, 2.42)]
    # the gate in the middle, higher than everything beside it
    box((X, .50, .95), (.78, .30, 1.70), 'gwall', 0); [[box((X + s * .39, .36, .19 * i + .2), (.12 - .02 * (i % 2), .12 - .02 * (i % 2), .185), ('pale', 'pale2')[i % 2], 0) for i in range(9)] for s in (-1, 1)]; [pinnacle(X + s * .39, .36, 1.80, 'royal', .24, .075) for s in (-1, 1)]
    prism0((X, .50, 1.80), .78, .30, .62, 'gwall', 0) if False else put(mesh([(X - .39, .35, 1.8), (X + .39, .35, 1.8), (X, .35, 2.46), (X - .39, .65, 1.8), (X + .39, .65, 1.8), (X, .65, 2.46)], [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2), (3, 0, 2, 5)]), 'gwall'); [box((X + s * .205, .34, 2.15), (.075, .09, .80), 'pale', 0, (0, -s * .533, 0)) for s in (-1, 1)]; finial(X, .34, 2.52, 1.8)
    n = len(CUR); slab(.44, .74, .02, 0, 'pale', .08); slab(.33, .64, .0, 0, 'oakb', .075); [box((s * .085, -.08, .27), (.012, .012, .50), 'gold2', 0) for s in (-1, 0, 1)]; [box((0, -.081, z), (.30, .012, .02), 'gold2', 0) for z in (.14, .38)]; turn(n, X, .35, .07, 0); [box((X, .24 - i * .09, .05 - i * .018), (.62 + i * .1, .12, .05), 'pale2', 0) for i in range(3)]
    n = len(CUR); cyl((0, -.0, 0), .27, .06, 'pale', rot=(math.pi / 2, 0, 0), bevel=0, n=20); cyl((0, -.014, 0), .225, .06, 'glow', rot=(math.pi / 2, 0, 0), bevel=0, n=20); [gem((math.cos(a) * .13, -.047, math.sin(a) * .13), .062, GEMS[i % 4]) for i, a in enumerate([j * math.pi / 4 for j in range(8)])]; gem((0, -.047, 0), .06, 'shiner'); [box((math.cos(a) * .115, -.046, math.sin(a) * .115), (.012, .012, .21), 'pale', 0, (0, -a + math.pi / 2, 0)) for a in [j * math.pi / 4 + math.pi / 8 for j in range(8)]]; turn(n, X, .345, 1.36, 0); cloth_at(X - .27, .345, 1.02, .34); cloth_at(X + .27, .345, 1.02, .34); rose_y(X, .345, 2.05, .08)
    tower(X, 1.02, 1.95, 1.30, .54); [turret(X + a * .30, 1.02 + b * .30, 2.72, .42, 'royal', .085) for a in (-1, 1) for b in (-1, 1)]; flag(X, 1.02, 4.32, 'gold', .30)
    cyl((X, -.10, .06), .22, .12, 'pale', bevel=0, n=8); cyl((X, -.10, .125), .17, .02, 'water', bevel=0, n=16); cyl((X, -.10, .2), .03, .2, 'pale2', bevel=0, n=8); cyl((X, -.10, .30), .09, .03, 'pale', bevel=0, n=8); finial(X, -.10, .34, 1.2); lantern(.60, -.38); lantern(1.40, -.38); [ball((X + s * .40, .16, .09), .085, 'leafg', sub=2) for s in (-1, 1)]
def cloth_at(x, y, z, h=.3): n = len(CUR); cloth(0, 0, .09, h); turn(n, x, y, z, 0)
def rose_y(x, y, z, r): cyl((x, y, z), r + .028, .05, 'pale', bevel=0, n=12, rot=(math.pi / 2, 0, 0)); cyl((x, y - .012, z), r, .05, 'glow', bevel=0, n=12, rot=(math.pi / 2, 0, 0)); [gem((x + math.cos(b) * r * .5, y - .039, z + math.sin(b) * r * .5), r * .34, GEMS[i]) for i, b in enumerate([j * math.pi / 2 + .78 for j in range(4)])]
friends.turret = turret; ROYAL['goldenmill_1'] = (mill(friends, 'goldenmill'), 3, 2); ROYAL['barn_1'] = (also(friends.barn, red='gwall', red2='gwall', red4='gwall2', white='pale'), 2, 2); wm = buildings.SHAPES['windmill_1']
def windmill_(): old = buildings.cyl; buildings.cyl = mcyl; wm(); buildings.cyl = old
buildings.SHAPES['windmill_1'] = windmill_; buildings.SHAPES['market_1'] = also(buildings.SHAPES['market_1'], stone3='slab3'); ROYAL['hall_4'] = (palace, 3, 2); PLAIN = ('boat_own', 'boat_river', 'folk_0', 'folk_1', 'folk_2', 'folk_3', 'folk_4', 'folk_5', 'folk_6', 'camp', 'camp_1', 'elder_1', 'elder_2', 'elder_3', 'moonfountain_1', 'moonfountain_2', 'moonfountain_3', 'startower_1', 'startower_2', 'startower_3')
def lamp(): # along the main streets
    cyl((0, 0, .03), .065, .06, 'pale2', bevel=0, n=8); cyl((0, 0, .30), .022, .52, 'pale', bevel=0, n=8); cyl((0, 0, .16), .034, .03, 'pale2', bevel=0, n=8); box((0, 0, .62), (.09, .09, .12), 'glow', 0, taper=1.25); [box((a * .052, b * .052, .62), (.012, .012, .13), 'pale', 0) for a in (-1, 1) for b in (-1, 1)]; cyl((0, 0, .73), .095, .10, 'gwall3', r2=.012, bevel=0, n=4, rot=(0, 0, math.pi / 4)); finial(0, 0, .785, .8)
buildings.SHAPES['d_lamp'] = lamp
def others(names, info): # what is counted from its first square, and what stands round (0, 0)
    tot = {}
    for k, q in ROYAL.items():
        if not isinstance(q, tuple): continue
        f, w, d = q
        name = k if k[-2:-1] == '_' else k + '_1'
        if k in PLAIN or not names(name): continue
        begin(); shift.m = 0; kit.R.seed(5); homes.SMOKE.clear(); f(); recipes.centre(w, d); info[k] = dict(smoke=[list(q) for q in homes.SMOKE]); tot[name] = save(name, out_(name))
    for i, (k, f) in enumerate(buildings.SHAPES.items()):
        if k.startswith('villager') or not names(k): continue
        kit.R.seed(i + 3); begin(); shift.m = 0; f(); tot[k] = save(k, out_(k))
    return tot
def main():
    os.makedirs(os.path.dirname(out_('x')), exist_ok=True); bpy.ops.wm.read_factory_settings(use_empty=True); part, parts = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, 1); only = sys.argv[1].split(',') if len(sys.argv) == 2 else None; count = [0]
    def mine(n):
        if only: return n in only
        count[0] += 1; return count[0] % parts == part
    H_, O_ = {}, {}; tot = all_homes(mine, H_); tot.update(others(mine, O_)); print('triangles', tot)
    if not only: json.dump([H_, O_], open(out_('facts', '_%d' % part)[:-4] + '.json', 'w'))
if __name__ == '__main__': main()
