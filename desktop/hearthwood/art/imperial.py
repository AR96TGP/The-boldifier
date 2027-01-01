# The empire: takes the gothic kit and says some of its words in Roman. White marble, honey stone, gold domes, round arches, low roofs with barrel tiles.
# python imperial.py [part parts] [name,name]   writes models/empire/*.glb   (ERA=empire python blocks.py for the parts of free houses)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gothic, kit; from gothic import *
G = gothic
PAL.update(gwall='#E3D9C8', gwall2='#EEE6D8', gwall3='#D0C3AE', pale='#DDB67C', pale2='#CFA468', pale3='#BF955C', slab1='#D9CFBF', slab2='#CDC1AE', slab3='#E3DACB', goldc='#8C3F86', crest='#F2BE45', gold='#F2B93A', gold2='#D99A2B', shineb='#4FB7C4', marble='#F1EADD')
def new(old, f): # everywhere the old one was handed on to
    for m in list(sys.modules.values()):
        if getattr(m, '__file__', None) and os.path.dirname(os.path.abspath(m.__file__)) == os.path.dirname(os.path.abspath(__file__)):
            for k, v in list(vars(m).items()):
                if v is old: setattr(m, k, f)
def lancet_(w, h, n=5): # a round arch
    r = w / 2; s = max(0, h - r); return [(-r, 0), (r, 0)] + [(math.cos(math.pi * i / (2 * n)) * r, s + math.sin(math.pi * i / (2 * n)) * r) for i in range(2 * n + 1)]
def panes_(q, w, h, d, face): # a fan of blue glass, and one bar
    n = len(CUR); r = w * .36; k = 6
    v = [(0, 0, 0)] + [(math.cos(math.pi * i / k) * r, 0, math.sin(math.pi * i / k) * r) for i in range(k + 1)]; put(mesh(v, [(0, i + 1, i + 2) for i in range(k)]), 'shineb', q(d, h - w / 2, 0), (0, 0, math.pi / 2 if face == 'x' else 0))
    a, b = q(d, h - w / 2 - .008, 0), .013; box(a, (w, b, b) if face == 'y' else (b, w, b), 'gwall2', 0)
def dome(x, y, z, r, m='gold', tall=1.0, n=14, rings=4):
    v = [(math.cos(2 * math.pi * i / n) * r * math.cos(math.pi / 2 * j / rings), math.sin(2 * math.pi * i / n) * r * math.cos(math.pi / 2 * j / rings), r * tall * math.sin(math.pi / 2 * j / rings)) for j in range(rings) for i in range(n)] + [(0, 0, r * tall)]
    f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rings - 1) for i in range(n)] + [((rings - 1) * n + i, (rings - 1) * n + (i + 1) % n, rings * n) for i in range(n)]
    put(mesh(v, f), m, (x, y, z))
def ribs(x, y, z, r, k=8, m='gold2', tall=1.0):
    for i in range(k):
        a = 2 * math.pi * i / k; p = [Vector((math.cos(a) * math.cos(t) * r * 1.012, math.sin(a) * math.cos(t) * r * 1.012, math.sin(t) * r * tall * 1.012)) for t in (0, .5, 1.0, 1.5)]
        for u, w in zip(p, p[1:]): o = box(Vector((x, y, z)) + (u + w) / 2, (.022, .022, (w - u).length * 1.05), m, 0); o.rotation_euler = (w - u).to_track_quat('Z', 'Y').to_euler()
def column(x, y, z0, h, r=.042): cyl((x, y, z0 + h / 2), r, h, 'marble', r2=r * .86, bevel=0, n=8); box((x, y, z0 + .025), (r * 2.7, r * 2.7, .05), 'pale2', 0); box((x, y, z0 + h - .03), (r * 2.8, r * 2.8, .06), 'pale', 0, taper=1.15)
def quoin_(x, y, z0, h, m, t=.10): column(x, y, z0, h, t * .46)
def finial_(x, y, z, s=1.0): cyl((x, y, z), .022 * s, .05 * s, 'gold2', bevel=0, n=6); ball((x, y, z + .045 * s), .034 * s, 'gold', sub=1)
def pinnacle_(x, y, z, kind, h=.12, r=.055): box((x, y, z + h / 2), (r * 1.7, r * 1.7, h), 'gwall2', 0); box((x, y, z + h), (r * 2.1, r * 2.1, .03), 'pale', 0); dome(x, y, z + h + .015, r * .95, n=8, rings=3); finial(x, y, z + h + r + .02, .6)
def shingle_(c, s, m, rot): # a barrel tile
    x, y, t = s[0] / 2, s[1] / 2, s[2]; v = [(q * x, e * y, a * t) for e in (-1, 1) for q, a in ((-1, -.3), (-.5, .75), (.5, .75), (1, -.3))]; o = put(mesh(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 2, 1, 0), (4, 5, 6, 7)]), m, c, rot); return o
def pyramid_(c, z, half, rise, kind): # a tower ends in a golden dome
    x, y = c; r = half * .92; box((x, y, z + .03), (half * 2.16, half * 2.16, .06), 'pale', 0); cyl((x, y, z + .15), r, .2, 'gwall2', bevel=0, n=14); [arch((x + math.cos(a) * r, y + math.sin(a) * r, z + .08), .06, .12, .02, 'glow', 'x') if 0 else None for a in ()]
    cyl((x, y, z + .255), r * 1.07, .035, 'pale', bevel=0, n=14); dome(x, y, z + .27, r); ribs(x, y, z + .27, r); cyl((x, y, z + .27 + r + .03), .05, .1, 'gwall2', bevel=0, n=8); dome(x, y, z + .27 + r + .08, .06, n=8, rings=3); finial(x, y, z + .27 + r + .14, 1.0)
    for k in range(8): n = len(CUR); a = k * math.pi / 4 + math.pi / 8; slab(.07, .13, 0, 0, 'glow', .012); turn(n, x + math.cos(a) * r, y + math.sin(a) * r, z + .085, a + math.pi / 2)
    for a in (-1, 1): # a small one on every corner
        for b in (-1, 1): ball((x + a * half * 1.0, y + b * half * 1.0, z + .09), .04, 'gold', sub=1)
def turret_(x, y, z, h, kind, r=.115): # a round little temple on the corner
    cyl((x, y, z - .08), .04, .16, 'pale2', r2=r, bevel=0, n=10); cyl((x, y, z + h / 2), r * .72, h, 'gwall', bevel=0, n=10); [cyl((x, y, q), r + .014, .035, 'pale', bevel=0, n=12) for q in (z + .01, z + h)]
    [cyl((x + math.cos(a) * r * .9, y + math.sin(a) * r * .9, z + h / 2), .016, h, 'marble', bevel=0, n=6) for a in [i * math.pi / 4 for i in range(8)]]; dome(x, y, z + h + .015, r * 1.02, n=12); finial(x, y, z + h + r + .02, .9)
cyl0 = G.cyl_
def mcyl_(c, r, h, m, r2=None, bevel=.02, n=20, rot=(0, 0, 0)):
    if r > .3 and r2 is not None and r2 < .1: z = c[2] - h / 2; cyl0((c[0], c[1], z + .02), r * 1.04, .05, 'pale', bevel=0, n=20); dome(c[0], c[1], z + .04, r * .98, n=18, rings=5); ribs(c[0], c[1], z + .04, r * .98); finial(c[0], c[1], z + r + .05, 1.4); return
    if h > 1 and m == 'cream': # marble galleries round the mill
        cyl0((c[0], c[1], .03), r + .06, .06, 'pale3', bevel=0, n=20); cyl0((c[0], c[1], .58), r + .05, .04, 'pale', bevel=0, n=20); [cyl0((c[0] + math.cos(a) * (r + .03), c[1] + math.sin(a) * (r + .03), .65), .012, .1, 'marble', bevel=0, n=5) for a in [i * math.pi / 9 for i in range(18)]]; cyl0((c[0], c[1], .71), r + .045, .025, 'pale', bevel=0, n=20)
    return cyl0(c, r, h, m, r2, 0 if r > .2 else bevel, n, rot)
def windmill_i(): old = buildings.cyl; buildings.cyl = mcyl_; G.wm(); buildings.cyl = old
def timber_(cx, cy, w, d, z0, h, lean=True): # a column on every corner, a honey course above
    for sx in (-1, 1):
        for sy in (-1, 1): column(cx + sx * w / 2, cy + sy * d / 2, z0, h, .044)
    for sy in (-1, 1): box((cx, cy + sy * d / 2, z0 + h - .02), (w + .07, .07, .045), 'pale', 0)
    for sx in (-1, 1): box((cx + sx * w / 2, cy, z0 + h - .02), (.07, d + .07, .045), 'pale', 0)
def palace_(): # 3 x 2: a golden dome over a temple front, two wings with colonnades
    X = 1.0; slabs(-.48, 2.48, -.48, 1.48, 9, 6, 4)
    for x in (0, 2): # the wings
        box((x, .62, .50), (.80, 1.5, .84), 'gwall', 0); box((x, .62, .93), (.90, 1.6, .06), 'pale', 0); roof((x, .62, .95), 1.5, .82, .26, 'royal'); [CUR.pop() for _ in ()]
        for i in range(4): column(x - .33 + i * .22, -.22, .09, .80, .036)
        box((x, -.20, .92), (.86, .16, .07), 'pale', 0); [hwindow((x + s * .2, -.13, .28), .15, .24, 'y', False) for s in (-1, 0, 1)]
        for q, z in ((-.43, .95),): turret(x + (-.36 if x == 0 else .36), -.02, .96, .26, 'royal', .15)
        [cloth_at(x + s * .11, -.235, .80, .26) for s in (-1, 1)]
    for x, k in ((0, 3), (2, 1)): # windows at the sides and at the back
        for j in (-.35, 0, .35): n = len(CUR); hwindow((0, 0, 0), .15, .24, 'y', j == 0); turn(n, x + (-.40 if x == 0 else .40), .62 + j, .28, k * math.pi / 2)
        for j in (-.2, .2): n = len(CUR); hwindow((0, 0, 0), .15, .24, 'y', True); turn(n, x + j, 1.37, .28, math.pi)
    for j in (-.36, 0, .36): n = len(CUR); hwindow((0, 0, 0), .15, .26, 'y', False); turn(n, X + j, 1.30, 1.16, math.pi); n = len(CUR); hwindow((0, 0, 0), .15, .26, 'y', False); turn(n, X + j, 1.30, .42, math.pi)
    for s, k in ((-1, 3), (1, 1)):
        for j in (-.3, 0, .3): n = len(CUR); hwindow((0, 0, 0), .13, .22, 'y', False); turn(n, X + s * .58, .75 + j, 1.24, k * math.pi / 2)
    for s in (-1, 1): [column(X + s * .56, .75 + t * .53, .09, 1.5, .05) for t in (-1, 1)]
    box((X, .75, .85), (1.16, 1.1, 1.54), 'gwall', 0); box((X, .75, 1.63), (1.28, 1.22, .07), 'pale', 0); box((X, .75, 1.70), (1.12, 1.06, .09), 'gwall2', 0)
    [ball((X + a * .58, .75 + b * .55, 1.72), .055, 'gold', sub=2) for a in (-1, 1) for b in (-1, 1)]
    cyl((X, .75, 1.88), .50, .30, 'gwall', bevel=0, n=24); cyl((X, .75, 2.04), .54, .05, 'pale', bevel=0, n=24); [(lambda n: (slab(.09, .20, 0, 0, 'glow', .012), turn(n, X + math.cos(a) * .50, .75 + math.sin(a) * .50, 1.77, a + math.pi / 2)))(len(CUR)) for a in [i * math.pi / 6 + .26 for i in range(12)]]
    [cyl((X + math.cos(a) * .515, .75 + math.sin(a) * .515, 1.88), .018, .3, 'marble', bevel=0, n=6) for a in [i * math.pi / 6 for i in range(12)]]
    dome(X, .75, 2.06, .50, n=24, rings=7, tall=1.08); ribs(X, .75, 2.06, .50, 12, tall=1.08); cyl((X, .75, 2.66), .09, .16, 'gwall2', bevel=0, n=10); cyl((X, .75, 2.75), .11, .03, 'pale', bevel=0, n=10); dome(X, .75, 2.76, .095, n=10); finial(X, .75, 2.87, 1.6); flag(X, .75, 2.90, 'gold', .34)
    # the temple front and its stairs
    for i in range(5): box((X, -.10 + i * .035, .045 + i * .045), (1.08 - i * .02, .62 - i * .07, .05), ('pale3', 'pale2')[i % 2], 0)
    for i in range(6): column(X - .45 + i * .18, -.10, .27, .92, .044)
    box((X, .05, 1.23), (1.10, .48, .09), 'gwall2', 0); box((X, .05, 1.29), (1.16, .54, .04), 'pale', 0); put(mesh([(X - .56, -.18, 1.31), (X + .56, -.18, 1.31), (X, -.18, 1.62)], [(0, 1, 2)]), 'gwall2'); prism0((X, .05, 1.31), 1.12, .44, .30, 'gwall2', 0) if 0 else None
    for s in (-1, 1): a = math.atan2(.31, .60); box((X + s * .29, .04, 1.475), (.70, .52, .045), 'royal', 0, (0, s * a, 0)); box((X + s * .29, -.205, 1.485), (.70, .05, .06), 'gold', 0, (0, s * a, 0))
    ball((X, -.19, 1.42), .07, 'gold', (1, .4, 1), sub=2); finial(X, -.2, 1.66, 1.6); door((X, .195, .26), .24, .46); [hwindow((X + s * .33, .20, .42), .15, .26, 'y', False) for s in (-1, 1)]
    [hwindow((X + s * .30, .20, 1.36), .1, .16, 'y', False) for s in ()]
    for s in (-1, 1): lantern(X + s * .62, -.40); ball((X + s * .42, -.42, .12), .08, 'leafg', sub=2); homes.ivy(.60 - .4, .95, .42, X + s * .52, kit.R) if 0 else None
names_ = dict(lancet=lancet_, panes=panes_, finial=finial_, pinnacle=pinnacle_, shingle=shingle_, pyramid=pyramid_, turret=turret_, quoin=quoin_, timber=timber_, mcyl=mcyl_)
for k_, f_ in names_.items(): new(getattr(G, k_), f_)
G.STEEP = .80; G.EDGE[0] = 'gwall2'; G.BUTT[0] = False; G.RIDGE[0] = 'gold'; G.ROUND[0] = True; G.ERA[0] = 'empire'
buildings.SHAPES['windmill_1'] = windmill_i; ROYAL['hall_4'] = (palace_, 3, 2)
from gothic import *
if __name__ == '__main__': G.main()
