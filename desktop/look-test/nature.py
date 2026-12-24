# Hearthwood nature: ground, water and plants in the clay style, all from one random number
import numpy as np
from kit import *
import kit
PAL.update(grass='#A6C374', meadow='#93B563', moss='#86A95C', sand='#EBD3A0', sand2='#DFC48D', mud='#96694B', mud2='#84583D', gravel='#B7AFA6', wdeep='#4F9CC4', wmid='#67B1D3', wlight='#8ACBE0', foam='#F2FBFA', rock='#A9A5A8', rock2='#959298', rock3='#BDB7B4', cliff='#A39A97', birch='#F1EADB', birchleaf='#B8C76A', blossom='#F0AEBB', blossom2='#E798AB', berry='#D8504E', lily='#7DB868', reed='#8FAE5E', reedtop='#8A5B3C', shroom='#D9604C', yellow='#F4CB5C', lilac='#B9A2DE', moon='#FFF3C8')
def ss(t): t = np.clip(t, 0, 1); return t * t * (3 - 2 * t)
class Land:
    def __init__(s, seed, half=8.0, step=.045):
        r = s.r = np.random.default_rng(seed); s.half = half; s.step = step; kit.R.seed(seed); g = np.arange(-half, half + step / 2, step); s.X, s.Y = np.meshgrid(g, g); s.n = len(g)
        s.w = [(r.normal(0, 1, 2) * f, r.uniform(0, 7), 1 / f ** .7) for f in (.45, .45, .8, .8, 1.3, 1.3, 2.2, 2.2) for _ in (0,)]
        s.w2 = [(r.normal(0, 1, 2) * f, r.uniform(0, 7), 1 / f ** .7) for f in (.4, .5, .7, .9, 1.4)]
        # the cliff at the back, the waterfall in it, a river that wanders to the front, and a lake on its way
        s.ca = r.uniform(-.35, .35); s.cd = r.uniform(3.3, 4.2); x0 = r.uniform(-3.2, 1.2); s.side = r.choice([-1, 1])
        s.fall = s.on_cliff(x0); p, a, pts = np.array(s.fall) + np.array([.0, -.1]), -math.pi / 2 + r.uniform(-.3, .3), []
        bend = r.uniform(.5, 1.1); ph = r.uniform(0, 6)
        for i in range(130): pts.append(p.copy()); a = -math.pi / 2 + .5 * s.side + bend * math.sin(i * .075 + ph) * .8; p = p + np.array([math.cos(a), math.sin(a)]) * .12
        s.pts = np.array(pts); k = int(r.integers(26, 48)); s.lake = (*s.pts[k], r.uniform(1.3, 1.9), r.uniform(.95, 1.35), r.uniform(-.5, .5)); s.rw = r.uniform(.3, .4)
        s.patch = []
        for kind, cnt in (('mud', 2), ('gravel', 2), ('sand', 1)):
            for _ in range(60):
                if cnt == 0: break
                x, y = r.uniform(-4.4, 4.4), r.uniform(-4.2, 2.6)
                if s.water(x, y) > .5 and s.cliff(x, y) < -1.1 and all(math.hypot(x - q[0], y - q[1]) > 2.1 for q in s.patch): s.patch.append((x, y, r.uniform(.7, 1.15), r.uniform(.5, .8), r.uniform(0, 3), kind)); cnt -= 1
    def noise(s, x, y, w=None): return sum(a * np.sin(k[0] * x + k[1] * y + p) for k, p, a in (w or s.w)) / 3.2
    def on_cliff(s, x): return x, s.cd - math.tan(s.ca) * x
    def cliff(s, x, y): return ((y - s.cd) * math.cos(s.ca) + x * math.sin(s.ca)) + .28 * s.noise(x * 1.2, y * 1.2)
    def water(s, x, y):  # above 0 is land
        x, y = np.asarray(x, float), np.asarray(y, float); d = np.full(x.shape, 9.); 
        for i, (px, py) in enumerate(s.pts): d = np.minimum(d, np.hypot(x - px, y - py) - s.rw * (1 + .25 * math.sin(i * .21)))
        cx, cy, a, b, t = s.lake; u, v = (x - cx) * math.cos(t) + (y - cy) * math.sin(t), -(x - cx) * math.sin(t) + (y - cy) * math.cos(t); e = (np.hypot(u / a, v / b) - 1) * min(a, b); h = np.clip(.5 + (e - d) / .7, 0, 1); d = e * (1 - h) + d * h - .35 * h * (1 - h)
        return d + .09 * s.noise(x * 1.8, y * 1.8)
    def pat(s, q, x, y): dx, dy = x - q[0], y - q[1]; u, v = dx * math.cos(q[4]) + dy * math.sin(q[4]), -dx * math.sin(q[4]) + dy * math.cos(q[4]); return (np.hypot(u / q[2], v / q[3]) - 1) * min(q[2], q[3]) + .13 * s.noise(x * 1.7, y * 1.7, s.w2)
    def grass(s, x, y):
        g = s.water(x, y) - .27 - .16 * s.noise(x, y, s.w2)
        for q in s.patch: g = np.minimum(g, s.pat(q, x, y))
        return g
    def bed(s, W): return -.045 - .5 * ss((.2 - W) / 1.1)
    def layer(s, name, z, keep, m):
        n = s.n; idx = np.arange(n * n).reshape(n, n); k = keep; f = k[:-1, :-1] | k[1:, :-1] | k[:-1, 1:] | k[1:, 1:]; q = np.stack([idx[:-1, :-1][f], idx[:-1, 1:][f], idx[1:, 1:][f], idx[1:, :-1][f]], 1); used = np.unique(q); back = np.full(n * n, -1); back[used] = np.arange(len(used))
        v = np.stack([s.X.ravel()[used], s.Y.ravel()[used], z.ravel()[used]], 1); me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], back[q].tolist()); me.update(); return put(me, m)
    def ground(s):
        X, Y = s.X, s.Y; W = s.water(X, Y); G = s.grass(X, Y); C = s.cliff(X, Y); lip = lambda f, r: np.sqrt(np.clip(1 - (1 - np.clip(f / r, 0, 1)) ** 2, 0, 1)); hill = .03 * s.noise(X, Y); low = C < .15
        z = s.bed(W) + .012 * s.noise(X * 3, Y * 3); s.layer('sand', z, low, 'sand'); s.Z = z
        # every colour of water is a sheet that rises slowly out of the one below, so the edges are smooth curves
        deep = np.full(X.shape, -.125); mid = deep + .03 * (z + .33); light = mid + .09 * (z + .21); foam = light + .16 * (z + .15 + .006 * s.noise(X * 3, Y * 3))
        s.layer('deep', deep, (W < .3) & low, 'wdeep'); s.layer('mid', mid, (z > -.37) & (W < .3) & low, 'wmid'); s.layer('light', light, (z > -.25) & (W < .3) & low, 'wlight'); s.layer('foam', foam, (z > -.2) & (W < .3) & low, 'foam')
        for q in s.patch:
            f = -np.log(np.exp(-9 * (.2 - s.pat(q, X, Y))) + np.exp(-9 * (W - .08))) / 9; k = q[5]; bump = .018 * s.noise(X * 4, Y * 4); s.layer(k, -.12 + (.095 + (0 if k == 'sand' else .012)) * lip(f, .14) + bump, f > 0, {'mud': 'mud', 'gravel': 'gravel', 'sand': 'sand2'}[k])
            if k == 'mud': s.layer('wet', -.032 + .03 * lip(-.12 - s.pat(q, X, Y), .1) + bump * .6, s.pat(q, X, Y) < -.12, 'mud2')
        s.layer('grass', -.14 + .14 * lip(G, .13) + hill * ss(G / .5), (G > 0) & low, 'grass')
        M = s.noise(X * .9 + 4, Y * .9, s.w2) - .3; M = np.minimum(M * .8, G - .22); s.layer('meadow', -.03 + .048 * lip(M, .1) + hill, (M > 0) & low, 'meadow')
        # the cliff: rock below, grass on top
        s.layer('rockwall', -.25 + .93 * lip(C, .16), (C > 0), 'cliff'); T = C - .22 - .04 * s.noise(X * 2, Y * 2); top = np.minimum(T, np.hypot(X - s.fall[0], (Y - s.fall[1]) * .22) - .36); s.layer('topgrass',   .52 + .24 * lip(top, .12) + hill, top > 0, 'grass'); s.layer('topmeadow', .72 + .06 * lip(np.minimum(top - .3, s.noise(X, Y) - .15), .1) + hill, np.minimum(top - .3, s.noise(X, Y) - .15) > 0, 'meadow'); s.layer('topwater', np.full(X.shape, .705), (np.hypot(X - s.fall[0], (Y - s.fall[1]) * .22) < .55) & (C > .08), 'wmid')
    def rocks(s):
        r = kit.R; x = -s.half
        while x < s.half:
            X, Y = s.on_cliff(x); 
            for _ in range(30): Y -= .06 * (1 if s.cliff(X, Y) > .02 else -1)
            if abs(X - s.fall[0]) > .5: h = r.uniform(.22, .62); box((X, Y - r.uniform(0, .1), h / 2 - .1), (r.uniform(.24, .46), r.uniform(.24, .4), h + .2), r.choice(['rock', 'rock2', 'rock3', 'cliff']), .085, (r.uniform(-.1, .1), r.uniform(-.1, .1), r.uniform(-.5, .5)), .8, .03, 4)
            x += r.uniform(.2, .42)
        fx, fy = s.fall
        for i in range(11): box((fx - .33 + i * .066, fy - .12 + r.uniform(-.03, .03), .29 + r.uniform(-.02, .02)), (.085, .16, .88), ('wlight', 'wmid', 'foam', 'wlight', 'wmid')[(i * 3) % 5], .038, (r.uniform(-.03, .06), 0, 0))
        for i in range(12): ball((fx + r.uniform(-.38, .38), fy - .25 + r.uniform(-.12, .08), -.1), r.uniform(.05, .11), 'foam', (1, 1, .7), sub=2)
        for sx in (-1, 1): box((fx + sx * .5, fy - .1, .33), (.26, .34, 1.1), 'rock' if sx < 0 else 'rock3', .1, (0, 0, sx * .2), .85, .03, 4)
def boulder(s=1.0):
    box((0, 0, .13 * s), (.42 * s, .36 * s, .34 * s), 'rock', .11 * s, (.1, .05, .3), .72, .035 * s, 4); box((.24 * s, -.1 * s, .06 * s), (.24 * s, .22 * s, .2 * s), 'rock2', .07 * s, (0, .1, .8), .75, .02 * s, 4); box((-.2 * s, -.14 * s, .04 * s), (.17 * s, .16 * s, .13 * s), 'rock3', .05 * s, (0, 0, .2), .8, .015 * s, 4)
def stones(): [box((x, y, z), (w, w * .85, w * .6), m, w * .22, (0, 0, a), .78, .012, 4) for x, y, z, w, m, a in ((0, 0, .03, .16, 'rock3', .3), (.13, -.05, .02, .1, 'rock', 1), (-.1, -.08, .015, .08, 'rock2', 2))]
def birch(s=1.0):
    cyl((0, 0, .32 * s), .045 * s, .7 * s, 'birch', r2=.032 * s, bevel=.012, n=14); [box((.04 * s * math.cos(a), .04 * s * math.sin(a), z * s), (.03, .03, .016), 'rock2', .006, (0, 0, a)) for a, z in ((-1, .18), (0, .3), (-.5, .42), (-1.6, .3))]
    for x, y, z, r, m in ((0, 0, .82, .2, 'birchleaf'), (.1, -.06, .66, .15, 'birchleaf'), (-.1, .04, .68, .15, 'reed')): ball((x * s, y * s, z * s), r * s, m, (1, 1, 1.15), lump=.2)
def blossom(s=1.0):
    cyl((0, 0, .17 * s), .06 * s, .38 * s, 'timber2', r2=.045 * s, bevel=.018)
    for x, y, z, r, m in ((0, 0, .52, .24, 'blossom'), (.18, -.08, .45, .16, 'blossom'), (-.17, .04, .45, .17, 'blossom2'), (.03, -.17, .4, .13, 'blossom2')): ball((x * s, y * s, z * s), r * s, m, lump=.22)
def bush(berry=False):
    for x, y, z, r, m in ((0, 0, .1, .15, 'leaf'), (.13, -.03, .07, .11, 'leaf2'), (-.12, -.03, .07, .11, 'leaf2')): ball((x, y, z), r, m, lump=.2)
    if berry: [ball((.13 * math.cos(a) * k, -.1 - .05 * math.sin(a), .1 + .06 * math.sin(a * 1.7)), .02, 'berry', sub=2) for a, k in ((0, 1), (.8, .6), (1.7, 1), (2.6, 1.1), (3.4, .9), (4.4, .3))]
def reeds():
    r = kit.R
    for i in range(6): a = i * 1.05; x, y, h = .07 * math.cos(a), .06 * math.sin(a), r.uniform(.24, .38); cyl((x, y, h / 2 - .1), .011, h, 'reed', bevel=.003, n=8, rot=(r.uniform(-.1, .1), r.uniform(-.1, .1), 0)); (ball((x, y, h - .07), .021, 'reedtop', (1, 1, 2.3), sub=2) if i % 2 else None)
def lilypad():
    for x, y, q in ((0, 0, .13), (.2, -.08, .09), (-.12, -.15, .08)): cyl((x, y, -.104), q, .02, 'lily', bevel=.008, n=20)
    for a in range(6): ball((.02 + .032 * math.cos(a * 1.05), .032 * math.sin(a * 1.05), -.075), .026, 'blossom', (1, .7, 1.2), (0, 0, a * 1.05), sub=2)
    ball((.02, 0, -.06), .02, 'yellow', sub=2)
def flowers(m):
    for x, y in ((0, 0), (.09, .04), (-.07, .06), (.03, -.08), (-.08, -.05)): cyl((x, y, .035), .006, .08, 'leaf2', bevel=0, n=6); ball((x, y, .085), .026, m, (1, 1, .7), sub=2); ball((x, y, .1), .011, 'yellow' if m != 'yellow' else 'pumpkin', sub=1)
def shrooms():
    for x, y, q in ((0, 0, 1), (.08, -.03, .7), (-.05, -.06, .6)): cyl((x, y, .035 * q), .02 * q, .08 * q, 'white', bevel=.005, n=12); ball((x, y, .075 * q), .05 * q, 'shroom', (1, 1, .65), sub=2); [ball((x + .03 * q * math.cos(a), y + .03 * q * math.sin(a), .1 * q), .009 * q, 'white', sub=1) for a in (-2, -.6, .9)]
def log(): cyl((0, 0, .07), .075, .5, 'timber2', rot=(0, math.pi / 2, .0), bevel=.02); [cyl((x, 0, .07), .055, .012, 'thatch3', rot=(0, math.pi / 2, 0), bevel=.002) for x in (-.251, .251)]; ball((.05, -.05, .13), .05, 'leaf', (1.6, 1, .4), sub=2)
def stump(): cyl((0, 0, .08), .1, .18, 'timber2', r2=.085, bevel=.02); cyl((0, 0, .172), .068, .012, 'thatch3', bevel=.002)
def grasstuft(): tuft(0, 0)
MAKERS.update(boulder=boulder, stones=stones, birch=birch, blossom=blossom, bush=bush, berries=lambda: bush(True), reeds=reeds, lilypad=lilypad, fl_white=lambda: flowers('white'), fl_yellow=lambda: flowers('yellow'), fl_lilac=lambda: flowers('lilac'), fl_red=lambda: flowers('berry'), shrooms=shrooms, log=log, stump=stump, tuft=grasstuft)
NAT = ['oak', 'pine', 'birch', 'blossom', 'bush', 'berries', 'boulder', 'stones', 'reeds', 'lilypad', 'fl_white', 'fl_yellow', 'fl_lilac', 'fl_red', 'shrooms', 'log', 'stump', 'tuft']
def scatter(L, half):
    r = kit.R; out = []; big = []
    def add(n, x, y, z=0, s=1): out.append([n, round(float(x), 3), round(float(y), 3), round(float(z), 3), round(r.uniform(0, 6.28), 2), round(s, 2)])
    def far(x, y, d): return all((x - a) ** 2 + (y - b) ** 2 > (d + c) ** 2 for a, b, c in big)
    for _ in range(2600):
        x, y = r.uniform(-half, half), r.uniform(-half, half); G, C, W = float(L.grass(x, y)), float(L.cliff(x, y)), float(L.water(x, y)); f = float(L.noise(x * .7 + 9, y * .7, L.w2))
        up = C > .35 and abs(x - L.fall[0]) > .6
        if ((G > .3 and C < -.35) or up) and f > (.1 if not up else -.3) and far(x, y, .3): n = 'pine' if (f > .38 or up) and r.random() < .75 else r.choice(['oak', 'oak', 'birch', 'oak', 'blossom']); big.append((x, y, .22)); add(n, x, y, .75 if up else 0, r.uniform(.8, 1.2))
    for _ in range(1500):
        x, y = r.uniform(-half, half), r.uniform(-half, half); G, C, W = float(L.grass(x, y)), float(L.cliff(x, y)), float(L.water(x, y))
        if C > -.25: continue
        k = next((q[5] for q in L.patch if L.pat(q, x, y) < -.05), None); u = r.random()
        if k == 'gravel': add('stones', x, y, -.03, r.uniform(.5, 1)) if u < .85 else (add('boulder', x, y, -.03, .7) if far(x, y, .3) and not big.append((x, y, .25)) else None)
        elif k == 'mud': add('stones', x, y, -.04, .7) if u < .1 else None
        elif k == 'sand': add(r.choice(['stones', 'tuft']), x, y, -.04, .7) if u < .2 else None
        elif -.03 < W < .1 and u < .4: add('reeds', x, y, -.05, r.uniform(.8, 1.15))
        elif W < -.42 and u < .22 and far(x, y, .3): big.append((x, y, .2)); add('lilypad', x, y, 0, r.uniform(.8, 1.2))
        elif 0 < G and u < .5 and far(x, y, .05):
            M = float(L.noise(x * .9 + 4, y * .9, L.w2)) - .3; n = r.choice(['fl_white', 'fl_yellow', 'fl_lilac', 'fl_red', 'tuft', 'tuft']) if M > 0 else r.choice(['tuft', 'tuft', 'tuft', 'bush', 'stones', 'fl_white', 'berries', 'shrooms', 'log', 'stump', 'boulder'])
            if n in ('bush', 'berries', 'log', 'stump', 'boulder', 'shrooms'):
                if not far(x, y, .22) or r.random() < .45: continue
                big.append((x, y, .14))
            add(n, x, y, 0, r.uniform(.8, 1.15))
    return out
