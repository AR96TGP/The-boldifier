# The buildings only the empire has, at the level of the sample palace. The plans (what stands where) are those of marble.py; every word they use is drawn again here with the fine Roman kit.
# python forum.py part parts [folder] [names]   writes models/empire/*.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import roman; from roman import *; import roman, royal, village, props, fine, kit, homes, buildings, recipes, ornament
from sharp import tint, mul, col
_pal = fine._pal; pipe, bush_, tile_c = props.pipe, props.bush_, royal.tile_; Vec = V; P_ = V
SRC = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'marble.py')).read(); exec(next(l for l in SRC.split('\n') if l.startswith('PAL.update('))); PAL.update(shiner='#D8574E', shineb='#4F83D6', shineg='#57A878', shiney='#F2B53C', goldc='#F2BE45', goldd='#FFD468', goldr='#F4B94A'); C.update({k: sharp.rgb(PAL[k], k) for k in ('shiner', 'shineb', 'shineg', 'shiney', 'goldc', 'shineflame', 'waterc', 'leather', 'ember', 'brass', 'grape', 'grape2', 'orange', 'orange2', 'paper', 'bookr', 'bookb', 'bookg', 'velvet', 'velvet2', 'copper', 'copper2', 'hotw', 'wingo', 'wingb', 'wingy', 'shinepink', 'shineteal', 'shinegold')})
SAME = {'gwall': 'wall', 'gwall2': 'marble', 'gwall3': 'wall3', 'gold': 'goldd', 'gold2': 'goldr', 'gwall ': 'wall'}; st = lambda m: SAME.get(m, m); STONES = ('wall', 'marble', 'wall3', 'pale', 'pale2', 'pale3')
W = dict(vars(roman)); w_ = lambda f: W.__setitem__(f.__name__, f) or f; W.update(VILL=friends.VILL, homes=homes, kit=kit, recipes=recipes, Vector=V, SHINES=('shiner', 'shineb', 'shineg', 'shiney', 'shinepink', 'shineteal')); turn = buildings.turn; SEEN = set()
def V_(i, x, y, z=-.09, a=0): n = len(CUR); friends.villager(*friends.VILL[i]); buildings.turn(n, x, y, z, a)
W['V'] = V_
def soften(r, z0, z1, e): return [(r - e, z0), (r, z0 + e), (r, z1 - e), (r - e, z1), (0, z1)] if z1 - z0 > 2.4 * e else [(r, z0), (r, z1), (0, z1)]
@w_
def cyl0(c, r, h, m, r2=None, bevel=0, n=20, rot=(0, 0, 0)):
    x, y, z = c; m = st(m); r2 = r if r2 is None else r2; z0, z1 = z - h / 2, z + h / 2
    if any(abs(q) > 1e-6 for q in rot): return kit.cyl(c, r, h, m if m in PAL else 'gwall', r2=r2, bevel=min(.008, r * .25, h * .25), n=max(n, 12), rot=rot)
    with Fine() as k:
        if m in STONES and h < .11 and r > .12: k.lathe(x, y, [(r - .03, z0), (r - .012, z0 + h * .1), (r - .006, z0 + h * .45), (r + .004, z0 + h * .6), (r + .004, z1 - .006), (r - .004, z1), (r * .6, z1), (0, z1)], m, max(28, n)) # a moulding all the way round
        elif m in STONES and r > .16: # a round wall
            j = max(2, round(h / .09)); k.ao = .5; k.lathe(x, y, [(r + (r2 - r) * i / j, z0 + h * i / j) for i in range(j + 1)], m, 32); k.lathe(x, y, [(r2, z1), (r2 * .5, z1), (0, z1)], m, 32)
            for i in range(int(r * h * 34)): t = i * 2.39996; q = z0 + .05 + (h - .14) * R.random(); k.ao = .12; k.box(-.042, .042, -.02, .005, q, q + .040, tint(R.choice(('wall2', 'wall3')), .010), .003, ax=(P_((-sin(t), cos(t), 0)), P_((cos(t), sin(t), 0)), Z), o=((r + (r2 - r) * (q - z0) / h) * cos(t) * .996 + x, (r + (r2 - r) * (q - z0) / h) * sin(t) * .996 + y, 0), skip=((1, -1),))
        else: e = min(.006, h * .25, r * .3); j = max(1, round(h / .12)); k.lathe(x, y, [(r - e, z0), (r, z0 + e)] + [(r + (r2 - r) * i / j, z0 + e + (h - 2 * e) * i / j) for i in range(1, j + 1)] + [(r2 - e, z1), (0, z1)], m, max(n, 12) if r < .1 else 26)
W['cyl'] = cyl0
@w_
def box(c, s, m, bevel=0, rot=(0, 0, 0), taper=1.0, *a, **o):
    c, s, m = P_(c), P_(s), st(m)
    if m == 'soil' and s.x > .3 and s.y > .3:
        with Fine() as k: k.shift(c.x, c.y, 0); village.ground(k, s.x, s.y, 'soil', max(.03, c.z + s.z / 2)); return
    b = kit.R.random; ax = [kit.Euler(rot).to_matrix() @ P_(q) if hasattr(kit, 'Euler') else __import__('mathutils').Euler(rot).to_matrix() @ P_(q) for q in ((1, 0, 0), (0, 1, 0), (0, 0, 1))]
    with Fine() as k:
        n = [max(1, round(q / .16)) for q in s]; L = max(range(3), key=lambda i: s[i]); k.ao = 1 if max(s) < .3 else .55
        if n[L] == 1 or min(s) < .012 and m[:4] != 'gold': k.box(-s.x / 2, s.x / 2, -s.y / 2, s.y / 2, -s.z / 2, s.z / 2, m, min(.007, min(s) * .3), ax=ax, o=c)
        else: # long things are made of pieces, like real stone
            t = [s[i] / 2 for i in range(3)]; N = n[L] if m in STONES or m == 'wood' else 1
            for i in range(N): lo = [-q for q in t]; hi = list(t); lo[L] = -t[L] + s[L] * i / N; hi[L] = -t[L] + s[L] * (i + 1) / N; k.box(lo[0], hi[0], lo[1], hi[1], lo[2], hi[2], tint(m, .006) if N > 1 else m, min(.006, min(s) * .28), ax=ax, o=c)
@w_
def ball(c, r, m, s=(1, 1, 1), rot=(0, 0, 0), lump=0, sub=3):
    if m in ('leaf', 'leaf2', 'leafg', 'pine') and r > .035:
        with Fine() as k: bush_(k, *c, r, (m, 'leafg'), max(10, int(700 * r ** 1.3)))
        return
    if s == (1, 1, 1) and not lump and isinstance(c, tuple):
        with Fine() as k: k.ball(*c, r, st(m), 8 if r < .03 else 12 if r < .07 else 18)
        return
    kit.ball(c, r, m, s, rot, lump, 2 if r < .05 else 3)
@w_
def bough(a, b, r0, r1, m='bark'):
    with Fine() as k: pipe(k, [a, b], [r0, r1], st(m), 9)
@w_
def hall(x, y, w, d, h, z=0): # marble walls on big stones, columns in the corners, a cornice with teeth
    with Fine() as k:
        for i, L, o in ((0, w, d / 2), (1, d, w / 2), (2, w, d / 2), (3, d, w / 2)):
            a = i * pi / 2
            with k.at(x + sin(a) * o, y - cos(a) * o, z, i):
                k.wall(-L / 2, L / 2, .08, h - .07, 0, 'wall'); royal.masonry_(k, -L / 2 - .012, L / 2 + .012, 0, .11, .018); k.course(-L / 2, L / 2, .122, 0, .020, .020, 'marble'); k.course(-L / 2 - .02, L / 2 + .02, h - .085, 0, .022, .022, 'pale'); k.box(-L / 2, L / 2, -.02, .012, h - .072, h - .034, 'marble', .003)
                n = max(3, round(L / .052)); [k.box(-L / 2 + L * (j + .5) / n - .013, -L / 2 + L * (j + .5) / n + .013, .0, .034, h - .046, h - .022, 'marble', .003, skip=((1, -1),)) for j in range(n)]; k.sweep([(-L / 2 - .045, h - .022), (L / 2 + .045, h - .022)], [(0, -.01), (0, .040), (.010, .048), (.026, .050), (.034, .042), (.036, -.05)], 'marble'); k.sweep([(-L / 2 - .046, h + .010), (L / 2 + .046, h + .010)], [(0, .040), (.004, .050), (.012, .046), (.012, .030)], 'goldd')
        [column(k, x + a * (w / 2 - .012), y + b * (d / 2 - .012), z + .10, z + h - .05, .034) for a in (-1, 1) for b in (-1, 1)]; n, m = max(1, round(w / .15)), max(1, round(d / .15)); k.ao = .6; [k.box(x - w / 2 + w * i / n + .001, x - w / 2 + w * (i + 1) / n - .001, y - d / 2 + d * j / m + .001, y - d / 2 + d * (j + 1) / m - .001, z + h - .03, z + h + .012, tint(R.choice(('pave', 'pave2', 'pave3')), .01), .004, skip=((2, -1),)) for i in range(n) for j in range(m)]
def beam3(k, x0, x1, y, z, t=.075): # what lies on columns: three steps, triglyphs, a cornice
    a = t; k.box(x0, x1, y - a + .010, y + a - .010, z, z + .030, 'marble', .004); k.box(x0 + .004, x1 - .004, y - a + .018, y + a - .018, z + .028, z + .068, 'wall2', .003); n = max(2, round((x1 - x0) / .11)); [k.box(x0 + (x1 - x0) * (i + .5) / n + q - .008, x0 + (x1 - x0) * (i + .5) / n + q + .008, y - a + .008, y + a - .008, z + .030, z + .066, 'pale', .003) for i in range(n) for q in (-.010, .010)]
    k.box(x0 - .012, x1 + .012, y - a - .002, y + a + .002, z + .066, z + .080, 'marble', .004); k.box(x0 - .022, x1 + .022, y - a - .014, y + a + .014, z + .080, z + .100, 'marble', .005); k.box(x0 - .018, x1 + .018, y - a - .010, y + a + .010, z + .099, z + .106, 'goldd', .003)
@w_
def front(x, y, w, h, n, z=0, r=.04):
    with Fine() as k: k.box(x - w / 2 - .09, x + w / 2 + .09, y - .085, y + .085, z, z + .03, 'marble', .006); [column(k, x - w / 2 + w * i / (n - 1), y, z + .03, z + h, r * .88) for i in range(n)]; beam3(k, x - w / 2 - .07, x + w / 2 + .07, y, z + h)
@w_
def gable_(x, y, w, d, z, rise, kind): # a temple roof: barrel tiles, a golden edge, the sun in the middle
    with roofed(kind) as c, Fine() as k:
        z = z + .012; o = .035; H = rise * (1 + o * 2 / w)
        for q in (-1, 1): k.slope((x + q * (w / 2 + o), y - d / 2 - .02, z - rise * o * 2 / w + .012), (0, 1, 0), (-q * (w / 2 + o), 0, H), d + .04, math.hypot(w / 2 + o, H), c=c); k.poly([(x + q * w / 2, y - d / 2, z - .02), (x + q * w / 2, y + d / 2, z - .02), (x + q * w / 2, y + d / 2, z + .004), (x + q * w / 2, y - d / 2, z + .004)], P_((q, 0, 0)), 'marble')
        k.ridge((x, y - d / 2 - .02, z + rise + .024), (x, y + d / 2 + .02, z + rise + .024))
        for q, i in ((-1, 0), (1, 2)):
            with k.at(x, y + q * (d / 2 - .015), 0, i): k.gable(w, rise, 0, 'wall', z); k.coping(w + .07, rise * (1 + .07 / w), z - rise * .07 / w + .006, -.030, .036, .036, foot=w > .4); k.box(-w / 2 - .02, w / 2 + .02, -.01, .030, z - .024, z + .002, 'marble', .005); rise > .12 and roman.sun(k, 0, z + rise * .40, rise * .27, .003, 12); acro(k, 0, .004, z + rise + .055, 1.1)
@w_
def win(x, y, z, w=.14, h=.2, k=0, b=False):
    with Fine() as f, f.at(x, y, 0, k): f.window(0, z, w * .92, h * 1.08, .008 if abs(k - round(k)) > .01 else 0, sill=True, flowers=b, hood=h > .23 and w > .13 and not b)
@w_
def doorway(x, y, k=0, w=.2, h=.34):
    with Fine() as f, f.at(x, y, 0, k): f.entry_(0, .068, w, h, 2, False, 'red', False); T = .068 + h * 1.10 + .050; W_ = w / 2 + .075; f.sweep([(-W_, T), (W_, T)], [(0, -.004), (0, .050), (.012, .056), (.018, .076), (.030, .080), (.036, .066), (.038, -.004)], 'marble', tube=True); [f.box(g * (W_ - .03) - .013, g * (W_ - .03) + .013, -.01, .052, T - .05, T, 'pale', .006) for g in (-1, 1)]
def tree_(k, x, y, s=1.0, m='leafg', fruit='orange', z=0, pot=True): # a crooked little trunk, loose tufts, fruit between them
    q = B(int(abs(x * 91 + y * 37)) & 255); o = z
    if pot: k.lathe(x, y, [(.048 * s, z), (.056 * s, z + .008), (.044 * s, z + .020), (.066 * s, z + .070 * s), (.072 * s, z + .082 * s), (.080 * s, z + .086 * s), (.080 * s, z + .100 * s), (.068 * s, z + .100 * s), (.066 * s, z + .090 * s), (0, z + .090 * s)], 'marble', 16); k.lathe(x, y, [(.0705 * s, z + .060 * s), (.0745 * s, z + .068 * s), (.0745 * s, z + .076 * s), (.071 * s, z + .080 * s)], 'goldd', 16); z += .08 * s
    a, b = q.uniform(-.02, .02) * s, q.uniform(-.02, .02) * s; top = P_((x + a * .4, y, z + .20 * s)); pipe(k, [(x, y, z), (x + a, y + b, z + .10 * s), top], [.017 * s, .012 * s, .010 * s], 'bark' if 'bark' in C else 'oakd', 7)
    T = [(0, 0, .34, .115)] + [(cos(t) * .085, sin(t) * .085, .25 + .05 * (i % 2), .080) for i, t in enumerate([q.random() + i * 2 * pi / 5 for i in range(5)])]
    for dx, dy, dz, r in T: pipe(k, [top, (x + dx * s * .7, y + dy * s * .7, z + dz * s)], [.008 * s, .004 * s], 'oakd', 5); bush_(k, x + dx * s, y + dy * s, z + dz * s, r * s, (m, 'leaf2'), int(60 * (r / .1) ** 1.3))
    if fruit:
        for dx, dy, dz, r in T:
            for _ in range(2 if dx or dy else 3): t, u = math.atan2(dy, dx) + q.uniform(-1.1, 1.1) if dx or dy else q.uniform(0, 6.3), q.uniform(-.3, .8); k.ball(x + (dx + cos(t) * cos(u) * r * 1.02) * s, y + (dy + sin(t) * cos(u) * r * 1.02) * s, z + (dz + sin(u) * r * .95) * s, .0225 * s, tint(fruit, .02), 8)
@w_
def round_tree(x, y, s=1.0, m='leafg', fruit='orange', z=0):
    with Fine() as k: tree_(k, x, y, s, m, fruit, z)
def bunch(k, x, y, z, s=1.0): [k.ball(x + dx * s, y + dy * s, z - dz * s, .0165 * s, tint(('grape', 'grape2')[i % 2], .03), 6) for i, (dx, dy, dz) in enumerate(((-.017, 0, 0), (.017, .004, .002), (0, -.014, .006), (-.008, .008, .024), (.010, -.004, .028), (0, 0, .050)))]
@w_
def grapes(x, y, z, s=1.0):
    with Fine() as k: bunch(k, x, y, z, s)
@w_
def vinerow(x0, x1, y, h=.26, seed=1): # posts, two wires, old crooked stems, leaves and grapes
    r = B(seed); n = max(2, round((x1 - x0) / .3)); m = round((x1 - x0) / .15)
    with Fine() as k:
        [pipe(k, [(x0 + (x1 - x0) * i / n, y, 0), (x0 + (x1 - x0) * i / n + r.uniform(-.006, .006), y, h + .03)], [.013, .011], 'timber', 7) for i in range(n + 1)]; [pipe(k, [(x0, y, h * q), (x1, y, h * q)], [.0025, .0025], 'timber2', 4) for q in (.55, .92)]
        for i in range(m):
            x = x0 + (x1 - x0) * (i + .5) / m; pipe(k, [(x, y, .0), (x + r.uniform(-.02, .02), y + .01, h * .3), (x + r.uniform(-.02, .02), y - .006, h * .58), (x + r.uniform(-.04, .04), y, h * .85)], [.013, .010, .008, .005], 'oakd', 6); [bush_(k, x + dx + r.uniform(-.01, .01), y + r.uniform(-.012, .012), h * q, .046, ('leafg', 'leaf2'), 16) for dx, q in ((-.045, .86), (.045, .90), (0, .70))]; [bunch(k, x + dx, y - .046, h * .58, .95) for dx in (-.03, .04)]
@w_
def pergola(x0, x1, y0, y1, h=.56, seed=2):
    r = B(seed)
    with Fine() as k:
        [column(k, x, y, 0, h, .030) for x in (x0, x1) for y in (y0, y1)]; [k.box(x0 - .08, x1 + .08, y - .020, y + .020, h, h + .042, 'timber', .006) for y in (y0, y1)]; n = max(3, round((x1 - x0) / .13)); [k.box(x0 + (x1 - x0) * i / n - .013, x0 + (x1 - x0) * i / n + .013, y0 - .09, y1 + .09, h + .040, h + .070, tint('oakl', .02), .005) for i in range(n + 1)]
        for x, y, q in ((x0, y0, 1), (x1, y1, -1)): pipe(k, [(x + .05 * q, y, 0), (x + .035 * q, y - .04, h * .25), (x - .035 * q, y - .02, h * .5), (x + .02 * q, y + .045 * q, h * .75), (x + .06 * q, y + .05 * q, h + .05)], [.014, .012, .010, .008, .006], 'oakd', 7); [k.leafy((x + .03 * q, y - .03, h * t), .035, 6) for t in (.4, .7, .9)]
        for i in range(int((x1 - x0) * (y1 - y0) * 26) + 6): x, y = r.uniform(x0 - .05, x1 + .05), r.uniform(y0 - .05, y1 + .05); bush_(k, x, y, h + .085, r.uniform(.050, .070), ('leafg', 'leaf2'), 22); i % 2 == 0 and bunch(k, x, y, h - .015, 1.15)
@w_
def amphora(x, y, s=1.0, m='terra'):
    with Fine() as k: k.lathe(x, y, [(a * s, z * s) for a, z in ((.026, 0), (.030, .010), (.022, .020), (.048, .060), (.066, .110), (.068, .135), (.056, .165), (.026, .192), (.022, .215), (.030, .232), (.033, .240), (.024, .242))], m, 16, smooth=True); k.lathe(x, y, [(a * s, z * s) for a, z in ((.0665, .108), (.0700, .114), (.0700, .128), (.0685, .134))], 'cream', 16); [pipe(k, [(x + q * .024 * s, y, .222 * s), (x + q * .058 * s, y, .215 * s), (x + q * .064 * s, y, .185 * s), (x + q * .050 * s, y, .160 * s)], .0075 * s, m, 6) for q in (-1, 1)]
def water_(k, x0, x1, y0, y1, z, c='water'):
    n, m = max(1, round((x1 - x0) / .12)), max(1, round((y1 - y0) / .12)); o = k.ao; k.ao = .3; [k.poly([(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / m, z), (x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * j / m, z), (x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * (j + 1) / m, z), (x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * (j + 1) / m, z)], Z, c) for i in range(n) for j in range(m)]; k.ao = o
@w_
def basin(x, y, w, d, m='water', z=.05): # a rim of marble stones, a honey step, a border of small blue stones under the water
    with Fine() as k:
        T = z + .034; a, b = w / 2, d / 2; water_(k, x - a, x + a, y - b, y + b, z + .008, m)
        for i, L, o in ((0, a, b), (1, b, a), (2, a, b), (3, b, a)):
            t = i * pi / 2
            with k.at(x + sin(t) * o, y - cos(t) * o, 0, i): n = max(2, round((2 * L + .12) / .13)); [k.box(-L - .06 + (2 * L + .12) * j / n + .001, -L - .06 + (2 * L + .12) * (j + 1) / n - .001, .0, .062, z * .5, T, tint(R.choice(('marble', 'marble2')), .01), .010) for j in range(n)]; k.box(-L - .085, L + .085, -.0, .085, 0, max(.012, z * .55), 'pale', .006); z > .1 and royal.masonry_(k, -L - .055, L + .055, 0, z * .7, .052)
@w_
def books(x, y, z, w, k=0, seed=1):
    r = B(seed); p = -w / 2
    with Fine() as f, f.at(x, y, z, k):
        while p < w / 2 - .02: t = r.uniform(.018, .030); h = r.uniform(.085, .118); c = tint(r.choice(['bookr', 'bookb', 'bookg', 'goldr', 'leather']), .02); f.box(p, p + t * .92, -.025, .025, 0, h, c, .004); f.box(p + .002, p + t * .92 - .002, -.022, .020, .003, h + .0015, 'paper', 0); [f.box(p - .0005, p + t * .92 + .0005, .018, .0262, h * q, h * q + .006, 'goldd', 0) for q in (.2, .75)]; p += t
@w_
def butterfly(x, y, z, m, a=0.0):
    n = len(CUR)
    with Fine() as k:
        k.ao = 0
        for s in (-1, 1):
            for pts, c in (([(0, -.004, 0), (s * .030, -.044, .022), (s * .064, -.054, .044), (s * .078, -.034, .054), (s * .060, -.004, .040)], col(m)), ([(0, .000, 0), (s * .056, .002, .036), (s * .058, .026, .038), (s * .034, .044, .022), (s * .012, .034, .006)], mul(col(m), .88))): nn = P_((-s * .55, 0, .83)); k.poly(pts, nn, c); k.poly([P_(p) - nn * .001 for p in pts], -nn, mul(c, .8))
            k.ball(s * .056, -.036, .0425, .007, 'cream', 6, .5); pipe(k, [(0, -.034, .006), (s * .012, -.054, .022)], .0015, 'iron', 4)
        pipe(k, [(0, .036, 0), (0, .0, .003), (0, -.036, .005)], [.003, .007, .005], 'iron', 7)
    turn(n, x, y, z, a)
@w_
def lampion(x, y, z, m, s=1.0): # paper with ribs, golden caps, a tassel
    with Fine() as k: k.ao = .2; k.lathe(x, y, [(r * s, z + h * s) for r, h in ((.018, -.052), (.036, -.036), (.046, -.012), (.046, .012), (.036, .036), (.018, .052))], m, 14, smooth=True); [k.lathe(x, y, [((r - .0004) * s, z + (h - .002) * s), ((r + .0022) * s, z + h * s), ((r - .0004) * s, z + (h + .002) * s)], 'goldr', 14) for r, h in ((.0405, -.026), (.0465, 0), (.0405, .026))]; [k.lathe(x, y, [(.012 * s, z + (q * .055 - .006) * s), (.021 * s, z + (q * .055 - .004) * s), (.021 * s, z + (q * .055 + .004) * s), (.010 * s, z + (q * .055 + .007) * s)], 'goldd', 10) for q in (-1, 1)]; pipe(k, [(x, y, z - .06 * s), (x, y, z - .092 * s)], [.004 * s, .008 * s], 'goldr', 6); pipe(k, [(x, y, z + .06 * s), (x, y, z + .085 * s)], .002, 'timber2', 4)
@w_
def cypress(x, y, h=.7):
    with Fine() as k: k.lathe(x, y, [(.018, 0), (.016, .08)], 'oakd', 7); [bush_(k, x, y, .07 + h * t, h * r, ('pine', 'leafg'), int(30 + 200 * r)) for t, r in ((.10, .10), (.26, .125), (.43, .12), (.60, .098), (.76, .07), (.90, .040))]
DC = {'gold': 'goldd', 'pane': 'stained', 'thatch': None, 'copper': 'copper'}
@w_
def dome(x, y, z, r, m='gold', tall=1.0, n=14, rings=4):
    c = DC.get(m, m); c = tile_c('thatch') if m == 'thatch' else col(c) if c in C else tile_c(m); big = r > .26 and m not in ('copper', 'terra'); SEEN.add((round(x, 2), round(y, 2)))
    with Fine() as k: roman.dome(k, x, y, z, r, tall, 'goldd' if m == 'gold' else c, 8 if r < .2 else 12, big, .9) if big else roman.dome(k, x, y, z, r, tall, 'goldd' if m == 'gold' else c, 8 if r < .2 else 10, False, .7)
@w_
def ribs(x, y, z, r, k=8, m='gold2', tall=1.0):
    if (round(x, 2), round(y, 2)) in SEEN: return
    with Fine() as f: [pipe(f, [P_((x + cos(a) * cos(t) * r, y + sin(a) * cos(t) * r, z + sin(t) * r * tall)) for t in [i * pi / 2 / 8 for i in range(9)]], .0085, 'goldd', 7) for a in [2 * pi * i / k for i in range(k)]]; [f.lathe(x, y, [(cos(t) * r - .004, z + sin(t) * r * tall - .004), (cos(t) * r + .007, z + sin(t) * r * tall), (cos(t) * r - .004, z + sin(t) * r * tall + .004)], 'goldr', 36) for t in (.45, .9)]
@w_
def finial(x, y, z, s=1.0):
    if (round(x, 2), round(y, 2)) in SEEN: return
    with Fine() as k: k.finial(x, y, z, s * .9)
W['column'] = lambda x, y, z0, h, r=.042: (lambda k: (setattr(k, 'open', 1), column(k, x, y, z0, z0 + h, r * .92), setattr(k, 'open', 0), fine.emit(k)))(Fine())
@w_
def arch(c, w, h, t=.06, m='pale', *a):
    with Fine() as k, k.at(c[0], c[1], c[2], 0): (k.poly([(x, t * .5, z) for x, z in Kit.arch(w, h, 8)], P_((0, 1, 0)), m) if m == 'glow' else k.sweep(Kit.arch(w - .05, h - .02, 8), [(-.012, -.02), (-.012, t * .5), (.004, t * .75), (.020, t * .7), (.026, t * .5), (.026, -.02)], m))
@w_
def roof(c, L, W_, rise, kind, *a):
    with Fine() as k: k.shift(c[0], c[1], 0); royal.lid_(k, L - .10, W_ - .10, c[2], rise * 1.55, kind)
[W['PAL'].setdefault(q, v) for q, v in dict(oakb='#A9713F', oakb2='#8F5C30').items()]; W['steam'], W['pyramid'] = props.steam, fine.pyramid
SRC = SRC.replace("n = len(CUR); cyl((0, 0, .0), .012, .34, 'gold', bevel=0, n=6); ball((-.05, 0, -.16), .07, 'gold', (1.2, .5, .9), sub=2); box((.05, 0, .13), (.10, .02, .05), 'gold', 0, (0, .5, 0)); turn(n, 1.0, -.27, 1.40); [lampion(1.0 + (i - 2.5) * .24, -.20, .66, SHINES[i % 6], .9) for i in range(6)]", "[lampion(1.0 + (i - 2) * .24, -.20, .66, SHINES[i % 6], .9) for i in range(5)]")
exec(compile(SRC[SRC.index('# ---- the six new ones'):SRC.index('NEW = dict(')], 'marble.py', 'exec'), W)
w = W; OWN = dict(re_ for re_ in ())
import re; OWN = {k: (W[f], int(a), int(b)) for k, f, a, b in re.findall(r'(\w+)=\((\w+), (\d), (\d)\)', SRC[SRC.index('NEW = dict('):])}
PARTS = {k: W[k] for k in ('p_millsails', 'p_pump', 'p_merry', 'p_wheel')}; PARTS.update({f'p_seat_{i}': (lambda m=m: W['p_seat'](m)) for i, m in enumerate(('red', 'blue', 'green', 'thatch'))})
if os.path.exists(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'forum_own.py')): exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'forum_own.py')).read())
def fresh(f): return lambda: (SEEN.clear(), f())
if __name__ == '__main__':
    for d in (fine.recipes_, fine.river_, fine.FINE, homes.SHAPES): d.clear()
    import types; J = {k + ('_4' if k == 'hall' else '_1'): (fresh(f), a, b) for k, (f, a, b) in OWN.items()}; fine.make({**J, **{k: (fresh(f), 1, 1) for k, f in PARTS.items()}})
