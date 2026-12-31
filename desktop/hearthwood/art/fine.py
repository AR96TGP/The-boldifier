# The village at the level of the sample palace (sharp.py): slim timber frames, leaded windows, small round tiles, steep roofs, soft shadows in every corner.
# Everything is drawn on a Kit (sharp.py) and put into the old kit as one piece, so the homes, the halls and the recipes all follow. Import this before recipes.py.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit, numpy as np; from kit import *; import buildings, homes; from homes import *; import sharp; from sharp import Kit, Q, C, tint, mul, col, V, pi
PAL.update(stained='#41556B', lead='#4B4A55', cream2='#E9D6B4', oakd='#85492B', oakm='#9E5E38', oakl='#B87749', bricka='#BE7A5A', brickb='#A9654A', brickc='#CE9170', joint='#D9C6A8', base='#B3AAA3', base2='#9E9793', base3='#C6BCB0', glow2='#FFD98A')
sharp.C.update({k: sharp.rgb(v, k) for k, v in PAL.items()}); [sharp.C.update({k: Q(sharp.C[k], m)}) for k, m in dict(oakd='timber2', oakm='timber', oakl='timber', bricka='brick', brickb='brick', brickc='brick', joint='cream', cream2='cream', base='stone', base2='stone', base3='stone', lead='iron', pale='stone3', pale2='stone3').items()]
KIND = ['roof'] # the colour of the small roofs over doors and bays
def _pal(): sharp.C.update({k: sharp.rgb(v, k) for k, v in PAL.items() if k not in sharp.C})
PANES = [sharp.rgb(c, 'stained') for c in ('#3A4C62', '#465C74', '#526B80', '#3F5A66', '#5F7A88', '#364459', '#6B8290', '#8A8468')]
R = sharp.R
class Fine(Kit): # with Fine() as k: ... and it is part of the building
    def __enter__(s): s.open = getattr(s, 'open', 0) + 1; return s
    def __exit__(s, *a):
        s.open -= 1
        if s.open: s.T.pop()
        elif s.f: emit(s)
    # ---- timber
    def bar(s, u0, u1, z0, z1, d=.016, c='oakm', ch=.005): s.box(u0, u1, -.012, d, z0, z1, tint(c, .02), ch, skip=((1, -1),))
    def bent(s, p0, p1, bow=.03, t=.026, d=.012, c='oakm', n=5): # a brace that grew crooked: from corner to corner, with a belly
        a, b = V((p0[0], p0[1])), V((p1[0], p1[1])); e = b - a; q = V((-e.y, e.x)).normalized(); P = [tuple(a + e * i / n + q * bow * math.sin(pi * i / n)) for i in range(n + 1)]; s.sweep(P, [(-t / 2, -.004), (-t / 2, d - .004), (-t / 2 + .004, d), (t / 2 - .004, d), (t / 2, d - .004), (t / 2, -.004)], tint(c, .02))
    def moulding(s, u0, u1, z, h=.05, o=.03, c='oakm'): # a carved beam that carries the story above
        s.sweep([(u0, z), (u1, z)], [(-h / 2, -.01), (-h / 2, o * .55), (-h / 2 + h * .22, o * .75), (-h / 2 + h * .30, o * .62), (-h * .02, o), (h / 2 - .006, o), (h / 2, o - .006), (h / 2, -.01)], c)
    def corbel(s, u, z, w=.03, h=.11, o=.07, d=0, c='oakd'): # a curved bracket under a beam
        s.sweep([(u - w / 2, z), (u + w / 2, z)], [(0, d - .01), (0, d + o), (-.014, d + o), (-h * .22, d + o * .72), (-h * .42, d + o * .42), (-h * .70, d + o * .26), (-h * .84, d + o * .28), (-h, d + .010), (-h, d - .01)], c, tube=True)
    def bricks(s, u0, u1, z0, z1, d=.004, herring=False): # real bricks between the timbers
        s.box(u0, u1, -.01, .001, z0, z1, 'joint', 0, skip=((1, -1),)); L, H, g = .040, .0165, .0028
        for r in range(int((z1 - z0) / H)):
            x = u0 - (r % 2) * L / 2
            while x < u1 - .004:
                a, b = max(u0, x) + g / 2, min(u1, x + L) - g / 2; x += L
                if b - a > .006: s.box(a, b, -.002, d + R.uniform(-.0015, .002), z0 + r * H + g / 2, min(z1, z0 + (r + 1) * H - g / 2), tint(R.choice(('bricka', 'bricka', 'brickb', 'brickc')), .02), 0, skip=((1, -1),))
    def bay(s, u0, u1, z0, z1, what): # what fills the space between two posts
        w, h = u1 - u0, z1 - z0
        if what == 'brick': s.bricks(u0, u1, z0, z1)
        elif what == 'x': s.bent((u0, z0), (u1, z1), .012, .022); s.bent((u0, z1), (u1, z0), .012, .022, .014)
        elif what == 'up': s.bent((u0, z0), (u1, z1), .05 * min(1, w / .15), .026)
        elif what == 'down': s.bent((u1, z0), (u0, z1), -.05 * min(1, w / .15), .026)
        elif what == 'curl': # four quarter circles that leave a diamond open
            r = min(w, h) * .52
            for a, b, x, y in ((u0, z0, 1, 1), (u1, z0, -1, 1), (u0, z1, 1, -1), (u1, z1, -1, -1)): s.sweep([(a + x * r * math.cos(t * pi / 8), b + y * r * math.sin(t * pi / 8)) for t in range(5)], [(-.010, -.004), (-.010, .010), (.010, .010), (.010, -.004)], tint('oakm', .02))
    # ---- windows and doors
    def leaded(s, u, z, w, h, d, sharp_=.5, cell=.024): # small panes in lead, dark by day
        ns, nc = max(3, round(h / cell)), max(2, round(w / cell)); H = lambda q: s.half(w, h, q, sharp_) if sharp_ else w / 2
        for j in range(ns):
            z0, z1 = h * j / ns, h * (j + 1) / ns; a, b = H(z0), H(z1); sky = .92 + .22 * j / ns
            for i in range(nc):
                t0, t1 = -1 + 2 * i / nc, -1 + 2 * (i + 1) / nc; g = .0016; q = [(u + a * t0 + g, d, z + z0 + g), (u + a * t1 - g, d, z + z0 + g)] + ([(u + b * t1 - g, d, z + z1 - g), (u + b * t0 + g, d, z + z1 - g)] if b > .004 else [(u, d, z + z1)]); s.poly(q, V((0, 1, 0)), mul(tint(R.choice(PANES), .02), sky))
        P = [(u + x, z + y) for x, y in s.arch(w, h, 6, sharp_)] if sharp_ else [(u - w / 2, z), (u - w / 2, z + h), (u + w / 2, z + h), (u + w / 2, z)]
        s.poly([(x, d - .0015, y) for x, y in P], V((0, 1, 0)), 'lead')
    def pane(s, u, z, w, h, d=0, flat=False, two=None, sill=True, flowers=False, shut=None, trim='trim', hood=False): # a window: moulded frame, a post and a cross bar, a sill on brackets
        sh = None if flat else .5; two = w > .115 if two is None else two; s.leaded(u, z, w, h, d + .003, sh); P = [(u + x, z + y) for x, y in s.arch(w, h, 7, .5)] if sh else [(u - w / 2, z), (u - w / 2, z + h), (u + w / 2, z + h), (u + w / 2, z)]; e = .024
        s.sweep(P, [(-.001, d + .001), (-.001, d + .016), (.006, d + .018), (.007, d + .028), (.013, d + .032), (e, d + .032), (e + .004, d + .026), (e + .004, d - .004)], tint('oakm', .015)); t = h - w / 2 if sh else h * .66; g = .0045
        if two: s.box(u - g, u + g, d, d + .015, z, z + h - .002, 'oakl', .002)
        s.box(u - w / 2, u + w / 2, d, d + .014, z + t - g, z + t + g, 'oakl', .002)
        if hood: s.box(u - w / 2 - .05, u + w / 2 + .05, d - .01, d + .06, z + h + .034, z + h + .048, 'oakm', .004); [s.corbel(u + q * (w / 2 + .028), z + h + .034, .018, .05, .045, d) for q in (-1, 1)]
        if sill: s.box(u - w / 2 - .044, u + w / 2 + .044, d - .01, d + .050, z - .026, z - .004, 'oakm', .005); [s.corbel(u + q * w * .36, z - .026, .018, .042, .034, d) for q in (-1, 1)]
        if flowers: s.flowerbox(u, z - .002, w + .05, d + .012)
        if shut: [s.shutter(u + q * (w / 2 + e + .012 + w * .27), z - .004, w * .50, h * (.95 if flat else .86), d, trim, q) for q in (-1, 1)]
    def flowerbox(s, u, z, w, d):
        s.box(u - w / 2, u + w / 2, d + .010, d + .062, z, z + .034, 'oakl', .004); s.box(u - w / 2 - .003, u + w / 2 + .003, d + .007, d + .065, z + .026, z + .036, 'oakm', .003); s.box(u - w / 2 + .005, u + w / 2 - .005, d + .014, d + .058, z + .030, z + .038, 'soil', 0); n = max(4, round(w / .026)); cs = R.sample(['rose', 'white', 'pumpkin', 'lilac', 'gold'], 2)
        for i in range(n):
            x = u + w * .94 * ((i + .5) / n - .5); s.leafy((x, d + .040, z + .044), .021, 9); x += R.uniform(-.004, .004); s.ball(x, d + .050 + R.uniform(-.012, .012), z + .062 + R.uniform(-.006, .008), .0105, cs[i % 2], 6)
            if i % 2: s.leafy((x, d + .068, z + .012), .015, 6); s.ball(x + .004, d + .078, z + .014 + R.uniform(-.01, .01), .008, cs[(i // 2) % 2], 5)
    def leafy(s, p, r, n=12, c=('leafg', 'leaf', 'ivy2'), q=None): # a handful of leaves, round a middle
        p = V(p); q = q or r * .62
        for i in range(n):
            t = math.acos(1 - 1.7 * (i + .5) / n); a = 2.4 * i + R.uniform(-.4, .4); e = V((math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t))); w = e.cross(V((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1)))).normalized(); y = e.cross(w); o = p + e * r * R.uniform(.7, 1.05); k = tint(R.choice(c), .03); s.poly([o - w * q, o + y * q * .5 + e * q * .3, o + w * q, o - y * q * .5], (e + V((0, 0, .3))).normalized(), k)
    def shutter(s, u, z, w, h, d, c, q): # a frame, two panels, a small heart, hinges
        a, b = u - w / 2, u + w / 2; t = w * .17; s.box(a, b, d - .002, d + .010, z, z + h, mul(col(c), .86), .002)
        for x0, x1, y0, y1 in ((a, a + t, z, z + h), (b - t, b, z, z + h), (a, b, z, z + t), (a, b, z + h - t, z + h), (a, b, z + h * .55 - t / 2, z + h * .55 + t / 2)): s.box(x0, x1, d + .004, d + .017, y0, y1, c, .003)
        y = z + h * .78; k = w * .13; s.poly([(u, d + .0112, y - k * 1.6), (u + k * 1.3, d + .0112, y), (u + k * .7, d + .0112, y + k * .8), (u, d + .0112, y + k * .25), (u - k * .7, d + .0112, y + k * .8), (u - k * 1.3, d + .0112, y)], V((0, 1, 0)), 'timber2'); [s.box(u - q * w * .5 - .010, u - q * w * .5 + .022, d + .014, d + .020, z + h * f, z + h * f + .008, 'iron', .001) for f in (.10, .86)]
    def entry(s, u, z, w, h, steps=2, porch=True, kind=None, lampy=True): kind = kind or KIND[0]; s.entry_(u, z, w, h, steps, porch, kind, lampy)
    def entry_(s, u, z, w, h, steps, porch, kind, lampy): # the front door: arched, bound with iron, under its own little roof
        P = [(u + x, z + y) for x, y in s.arch(w, h, 7, .62)]; n = 6; m = 8
        for i in range(n):
            c = tint(('oakd', 'timber2')[i % 2], .012)
            for j in range(m): z0, z1 = h * j / m, h * (j + 1) / m; a, b = s.half(w, h, z0, .62), s.half(w, h, z1, .62); q = [(u + a * (-1 + 2 * i / n) + .001, .006, z + z0), (u + a * (-1 + 2 * (i + 1) / n) - .001, .006, z + z0), (u + b * (-1 + 2 * (i + 1) / n) - .001, .006, z + z1), (u + b * (-1 + 2 * i / n) + .001, .006, z + z1)]; s.poly(q if b > .004 else q[:3], V((0, 1, 0)), c)
        for f in (.20, .60):
            s.box(u - w * .48, u + w * .22, .004, .012, z + h * f, z + h * f + .012, 'iron', .002); [s.ball(u - w * .40 + i * w * .20, .013, z + h * f + .006, .005, 'iron', 5) for i in range(4)]; e = u + w * .22; [s.poly([(e - .004, .011, z + h * f + .006), (e + .022, .011, z + h * f + .006 + y * .016), (e + .012, .011, z + h * f + .006 + y * .004)], V((0, 1, 0)), 'iron') for y in (-1, 1)]
        s.ring(u + w * .30, z + h * .44, .014, [(-.002, .008), (-.002, .014), (.003, .014), (.003, .008)], 'iron', 10); s.ball(u + w * .30, .014, z + h * .44 + .014, .006, 'iron', 5)
        s.sweep(P, [(-.001, .002), (-.001, .022), (.010, .026), (.011, .038), (.030, .042), (.038, .036), (.038, -.004)], 'oakm'); [s.box(u + q * (w / 2 + .018) - .024, u + q * (w / 2 + .018) + .024, -.01, .046, z - .004, z + .04, 'base3', .006) for q in (-1, 1)]
        for i in range(steps): s.box(u - w * .68 - i * .035, u + w * .68 + i * .035, -.01, .085 + i * .065, z - .034 * (i + 1), z - .034 * i - .002, ('base3', 'base')[i % 2], .007)
        if porch:
            H, W, D = z + h + .035, w / 2 + .085, .135; rise = .115; run = math.hypot(W, rise)
            for q in (-1, 1): s.corbel(u + q * (W - .025), H, .024, .13, D - .02, 0, 'oakm'); s.box(u + q * (W - .025) - .012, u + q * (W - .025) + .012, 0, D, H, H + .022, 'oakm', .004); s.slope((u + q * (W + .012), -.0, H + .012), (0, 1, 0), (-q * W, 0, rise), D + .025, run, tw=.062, tl=.058, c=kind)
            s.poly([(u - W + .02, D - .012, H + .02), (u + W - .02, D - .012, H + .02), (u, D - .012, H + rise)], V((0, 1, 0)), 'cream'); s.sweep([(u - W - .01, H + .006), (u, H + rise + .008), (u + W + .01, H + .006)], [(-.022, D - .006), (-.022, D + .016), (.004, D + .016), (.004, D - .006)], 'oakm', tube=True); s.bar_(u, D, H, rise); s.ridge((u, 0, H + rise + .022), (u, D + .03, H + rise + .022), .015, kind + '2')
        if lampy: s.lamp(u + w / 2 + .10, .055, z + h * .66, 1.0)
    def bar_(s, u, D, H, rise): s.box(u - .007, u + .007, D - .016, D + .006, H + .01, H + rise - .02, 'oakm', .002)
    # ---- roofs
    def barge(s, w, h, z, d, c='oakm', deep=.05): # carved boards along the edge of a gable
        n = max(4, round(math.hypot(w / 2, h) / .055)); s.sweep([(-w / 2, z), (0, z + h), (w / 2, z)], [(-deep, d - .022), (-deep, d - .003), (-deep * .8, d), (-.004, d), (0, d - .004), (0, d - .022)], c, tube=True); s.sweep([(-w / 2, z), (0, z + h), (w / 2, z)], [(-.012, d - .01), (-.012, d + .009), (.006, d + .009), (.006, d - .01)], 'oakl', tube=True); e = V((w / 2, h)).normalized()
        for q in (-1, 1):
            for i in range(n): t = (i + 1.6) / (n + 1.2); x, y = q * (w / 2 * (1 - t)), z + h * t - deep / e.x * .96; r = .0175; s.poly([(x + r * math.cos(a), d - .004, y + r * math.sin(a)) for a in [pi / 4 * k for k in range(8)]], V((0, 1, 0)), c)
        s.lathe(0, d - .011, [(.0, z + h - .15), (.010, z + h - .135), (.006, z + h - .12), (.013, z + h - .10), (.013, z + h + .035), (.018, z + h + .042), (.008, z + h + .055), (.013, z + h + .072), (.0, z + h + .10)], 'oakd', 8, smooth=True)
    def truss(s, w, h, z=0, win=True): # the triangle of a house: posts, a collar, crooked braces, a small window
        s.gable(w, h, 0, 'cream', z); s.bar(-w / 2 + .02, w / 2 - .02, z - .042, z + .036, .021); H = lambda x: h * (1 - abs(x) / (w / 2)); zc = h * .60; wc = w / 2 * (1 - zc / h)
        if h > .3: s.bar(-wc - .01, wc + .01, z + zc, z + zc + .024, .014); s.bar(-.013, .013, z + zc + .02, z + h - .05, .014)
        if win: ww = min(.12, w * .16); hh = min(.17, h * .36); s.pane(0, z + .065, ww, hh, 0, flowers=h > .4); xs = [ww / 2 + .045]
        else: s.bar(-.014, .014, z + .03, z + zc, .014); xs = [w * .14]
        for q in (-1, 1):
            for x in xs + [w * .30]: x1 = q * x; t = min(zc, H(x) - .03); s.bar(min(x1, x1 + q * .024), max(x1, x1 + q * .024), z + .03, z + t, .013)
            x = q * (xs[0] + .02); s.bent((q * w * .29, z + .035), (x, z + min(zc - .02, H(w * .29) * .8 + .04)), q * .02, .022)
    def attic(s, u, z, w=.19, h=.13, gh=.13, back=.3, kind='roof'): # a dormer that sits on the roof
        with s.shift(u, 0):
            s.wall(-w / 2, w / 2, z - .10, z + h, 0, 'cream', stones=0); s.gable(w, gh, 0, 'cream', z + h); [s.poly([(q * w / 2, 0, z - .12), (q * w / 2, -back, z - .12), (q * w / 2, -back, z + h), (q * w / 2, 0, z + h)], V((q, 0, 0)), 'cream2') for q in (-1, 1)]
            [s.box(q * w / 2 - .012, q * w / 2 + .012, -.014, .012, z - .06, z + h, 'oakm', .004) for q in (-1, 1)]; s.box(-w / 2 - .01, w / 2 + .01, -.01, .014, z + h - .010, z + h + .010, 'oakm', .003); s.pane(0, z + .012, w * .50, h + gh * .22, 0, two=False, sill=True); run = math.hypot(w / 2 + .03, gh * (1 + .06 / w))
            for q in (-1, 1): s.slope((q * (w / 2 + .03), -back, z + h - gh * .06 / w), (0, 1, 0), (-q * (w / 2), 0, gh), back + .035, run, tw=.066, tl=.062, c=kind)
            s.barge(w + .075, gh * (1 + .075 / w), z + h - gh * .075 / w + .004, .046, deep=.022); s.ridge((0, -back, z + h + gh + .012), (0, .03, z + h + gh + .012), .015, kind + '2')
    def stack(s, x, y, z0, z1, w=.105, pots=2): # a chimney of real bricks with a moulded head
        n = round((z1 - z0) / .019); h = (z1 - z0) / n; g = .0024
        s.box(x - w / 2 + .003, x + w / 2 - .003, y - w / 2 + .003, y + w / 2 - .003, z0, z1, 'joint', 0)
        for r in range(n):
            o = .010 if r >= n - 2 else (.006 if r >= n - 4 else 0); W = w + o * 2; m = 3
            for k in range(4):
                with s.at(x + (0, 1, 0, -1)[k] * W / 2, y + (-1, 0, 1, 0)[k] * W / 2, 0, k):
                    L = W / m; st = (r % 2) * .5
                    for i in range(m + 1): a, b = max(-W / 2, -W / 2 + L * (i - st)) + g / 2, min(W / 2, -W / 2 + L * (i + 1 - st)) - g / 2; b - a > .006 and s.box(a, b, -.012, R.uniform(-.001, .002), z0 + h * r + g / 2, z0 + h * (r + 1) - g / 2, tint(R.choice(('bricka', 'bricka', 'brickb', 'brickc')), .02), 0, skip=((1, -1),))
        a = w / 2 + .012; s.lathe(x, y, [(a, z1), (a + .012, z1 + .008), (a + .012, z1 + .022), (a - .006, z1 + .034)], 'base3', 4, .004)
        for i in range(pots): xx = x + (i - (pots - 1) / 2) * .048; s.lathe(xx, y, [(.020, z1 + .03), (.017, z1 + .075), (.022, z1 + .080), (.022, z1 + .090), (.012, z1 + .090)], ('red2', 'red')[i % 2], 10); s.poly([(xx + .013 * math.cos(pi / 4 * q), y + .013 * math.sin(pi / 4 * q), z1 + .0905) for q in range(8)], V((0, 0, 1)), 'iron')
def _wall(s, u0, u1, z0, z1, d=0, c='wall', stones=1.0, dark=True): # a finer net, so the shadows are round
    nu, nz = max(1, round((u1 - u0) / .06)), max(1, round((z1 - z0) / .06)); at = lambda i, j: (u0 + (u1 - u0) * i / nu, d, z0 + (z1 - z0) * j / nz); o = s.ao; s.ao = .72
    for i in range(nu):
        for j in range(nz): s.poly([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], V((0, 1, 0)), c)
    s.ao = o
Fine.wall = _wall
def emit(k): # the numbers become one object of the old kit
    me = bpy.data.meshes.new('fine'); me.from_pydata([tuple(q) for q in k.v], [], k.f); names = list(dict.fromkeys(k.m)); ix = {n: i for i, n in enumerate(names)}
    for n in names:
        if n not in PAL: PAL[n] = '#%02X%02X%02X' % tuple(round(255 * x) for x in col(n)[:3])
        me.materials.append(mat(n))
    me.polygons.foreach_set('material_index', [ix[n] for n in k.m]); me.polygons.foreach_set('use_smooth', [True] * len(k.f)); me.normals_split_custom_set_from_vertices([tuple(q) for q in k.n])
    a = np.ones((len(k.v), 4), np.float32); a[:, :3] = np.array([tuple(c) for c in k.c]); me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', a.ravel()); me.attributes.new('soft', 'FLOAT', 'POINT').data.foreach_set('value', np.array(k.k, np.float32))
    o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); CUR.append(o); return o
_join = kit.join; GROUND = [True] # parts that hang in the air have no ground below them
def join(name): # and the soft shadows, for old parts and new ones
    o = _join(name); me = o.data; n = len(me.vertices); had = 'Col' in me.color_attributes; ca = me.color_attributes['Col'] if had else me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a = np.zeros(n * 4, np.float32); had and ca.data.foreach_get('color', a); a = a.reshape(-1, 4); so = me.attributes.get('soft') or me.attributes.new('soft', 'FLOAT', 'POINT'); w = np.zeros(n, np.float32); so.data.foreach_get('value', w); nm = [m.name for m in me.materials]; stuff = [''] * n
    for p in me.polygons:
        for v in p.vertices: stuff[v] = nm[p.material_index]
    for m in set(stuff) - {''}: q = np.array([s == m for s in stuff]) & (a[:, 3] < .5); h = PAL[m].lstrip('#'); a[q] = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)] + [1]; w[q] = .8
    dark = np.array([s in ('glow', 'stained', 'water', 'iron', 'hot', 'pane', 'pane2') or s[:5] == 'shine' for s in stuff]); me.color_attributes.active_color = ca; sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('AO', '16')); sc.world = sc.world or bpy.data.worlds.new('w'); sc.world.light_settings.distance = .28; sc.render.bake.target = 'VERTEX_COLORS'
    f = bpy.data.objects.new('ground', mesh([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [(0, 1, 2, 3)])); f.location.z = 0 if GROUND[0] else -20; sc.collection.objects.link(f); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type='AO'); b = np.zeros(n * 4, np.float32); ca.data.foreach_get('color', b); bpy.data.objects.remove(f)
    q = 1 - (1 - np.clip(np.clip(b.reshape(-1, 4)[:, 0], 0, 1) * 1.35, 0, 1)[:, None] ** .8) * w[:, None]; low = np.array([.50, .45, .50]); f = low + (1 - low) * q; f[dark] = 1; s = np.clip(a[:, :3] * f, 0, 1); a[:, :3] = np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4); ca.data.foreach_set('color', a.astype(np.float32).ravel()); me.attributes.remove(me.attributes['soft']); return o
kit.join = join; buildings.join = join; homes.join = join
# ---------------------------------------------------------------- the homes
homes.out = out = lambda l: .39 + .020 * (l - 1)
def wall(c, k_, l, S, H, r, door, trim):
    w = out(l); z0 = FOOT if l == 1 else top(l - 1); h = H0 if l == 1 else H1; a, b = reach(c, k_, -1, S, w), reach(c, k_, 1, S, w); n0 = len(CUR); R.seed(hash((c, k_, l)) % 9999 + 7); hi = H.get(add(c, D[k_]), 0); u = r.random(); z1 = z0 + h; opens = []
    with Fine() as k:
        with k.at(0, -w, 0, 0):
            k.wall(-a, b, z0 - .01, z1, 0, 'cream', stones=0)
            e0, e1 = -a, b # beams
            if l == 1:
                n = max(2, round((a + b) / .13))
                for row in range(2):
                    x = -a - (.03 if a == w else 0)
                    while x < b - .01: L = R.uniform(.09, .17); y = b + (.03 if b == w else 0); x2 = x + L if y - x - L > .05 else y; k.box(x + .002, x2 - .002, -.02, .034 + R.uniform(-.004, .005) - row * .008, row * .044, row * .044 + .042, tint(R.choice(('base', 'base2', 'base3', 'base')), .02), .009, skip=((1, -1), (2, -1))); x = x2
                k.box(-a - (.022 if a == w else 0), b + (.022 if b == w else 0), -.01, .024, .088, .104, 'base3', .005); k.bar(-a, b, z0 + .002, z0 + .040, .018)
            else:
                k.moulding(-a - (.026 if a == w else 0), b + (.026 if b == w else 0), z0 + .006, .056, .030); n = max(2, round((a + b) / .125))
                for i in range(n): x = -a + (a + b) * (i + .5) / n; k.box(x - .014, x + .014, -.03, .014, z0 - .052, z0 - .024, 'oakd', .005)
                if a == w: k.corbel(-a + .02, z0 - .022, .030, .12, .030)
                if b == w: k.corbel(b - .02, z0 - .022, .030, .12, .030)
            k.bar(-a, b, z1 - .044, z1 - .004, .018)
            for s, e in ((-1, a), (1, b)):
                x = s * e - (s * .018 if e == w else 0); k.box(x - .021, x + .021, -.014, .021 if e == w else .017, z0 + .03, z1 - .01, tint('oakm', .015), .006)
            g = z0 + (.150 if l == 1 else .115); full = z1 - .05
            if hi >= 1:
                if hi < l - 1: opens = [(0, .13)]; k.pane(0, g, .13, .18)
            elif door == 'shop': opens = [(-.115, .37), (.235, .22)]; k.shop(-.115, FOOT + .10, .31, .25)
            elif door: opens = [(0, .25)]; k.entry(0, FOOT, .175, .335); k.leafy((-.235, .055, .05), .05, 40); k.leafy((-.31, .045, .035), .035, 26); [k.ball(-.235 + R.uniform(-.04, .04), .10, .07 + R.uniform(-.02, .03), .011, 'rose', 6) for _ in range(6)]
            elif l == 1 and u < .30: opens = [(0, .20)]; k.pane(0, g, .15, .235, flowers=True)
            elif l == 1 and u < .55: opens = [(-.125, .125), (.125, .125)]; [k.pane(q * .125, g, .105, .215, flowers=True) for q in (-1, 1)]
            elif l == 1: # a bay window with its own roof
                opens = [(0, .27)]; k.bay_window(0, z0 + .045, .23, .30, .075)
            elif u < .28: opens = [(-.13, .125), (.13, .125)]; [k.pane(q * .13, g, .105, .20, flowers=q > 0) for q in (-1, 1)]
            elif u < .52: opens = [(0, .24)]; k.loggia(0, z0 + .052, .30, .27)
            elif u < .80: opens = [(0, .30)]; k.pane(0, g, .13, .21, shut=True, trim=trim, flowers=True)
            else: opens = [(0, .27)]; [k.pane(q * .068, g, .108, .19, 0, flat=True, two=False, sill=False) for q in (-1, 1)]; k.box(-.155, .155, -.01, .045, g - .026, g - .004, 'oakm', .005); k.flowerbox(0, g - .002, .27, .012)
            # posts and braces fill what is left
            x = -a + .021 if a != w else -a + .039; cuts = []
            for m, ww in sorted(opens): cuts.append((x, m - ww / 2)); x = m + ww / 2
            cuts.append((x, (b - .021 if b != w else b - .039))); style = R.choice(('up', 'x', 'curl', 'brick', 'up', 'curl'))
            for i, (p, q) in enumerate(cuts):
                L = q - p; lo = z0 + (.034 if l > 1 else .040)
                if L < .05: continue
                n = max(1, round(L / .17)); W = L / n
                if i > 0 and not door: k.bar(p - .002, p + .022, lo, z1 - .04, .013)
                if i < len(cuts) - 1 and not door: k.bar(q - .022, q + .002, lo, z1 - .04, .013)
                for j in range(1, n): k.bar(p + W * j - .012, p + W * j + .012, lo, z1 - .04, .013)
                rail = lo + (z1 - lo) * .40
                for j in range(n):
                    A, B_ = p + W * j + (.02 if (i or j) else 0), p + W * (j + 1) - (.02 if (i < len(cuts) - 1 or j < n - 1) else 0)
                    if B_ - A < .05: continue
                    if style in ('x', 'curl', 'brick'): k.bar(A - .004, B_ + .004, rail - .012, rail + .012, .012); k.bay(A, B_, lo, rail - .012, style); j or n > 1 or k.bay(A, B_, rail + .012, z1 - .044, 'up' if i == 0 else 'down')
                    else: k.bay(A, B_, lo, z1 - .044, 'up' if (i + j) % 2 == 0 else 'down')
            if l == 1 and not door and hi < 1 and R.random() < .30: k.vine(R.choice((-1, 1)) * (min(a, b) - .10), .0, z1 - .06)
    turn(n0, c[0], c[1], 0, k_ * math.pi / 2)
def bay_window(s, u, z, w, h, o): # three sides of small panes on a carved foot, with a tiled cap
    a = w / 2; q = a - o * .8; P = [(-a, 0), (-q, o), (q, o), (a, 0)]
    for i in range(3):
        (x0, y0), (x1, y1) = P[i], P[i + 1]; e = V((x1 - x0, y1 - y0)); L = e.length; e /= L; n = V((-e.y, e.x))
        s.T.append(s.T[-1] @ sharp.M(((e.x, n.x, 0, u + (x0 + x1) / 2), (e.y, n.y, 0, (y0 + y1) / 2), (0, 0, 1, 0), (0, 0, 0, 1))))
        s.box(-L / 2, L / 2, -.02, 0, z, z + h * .34, 'cream', 0); s.bar(-L / 2, L / 2, z - .004, z + .018, .010); s.bar(-L / 2, L / 2, z + h * .32, z + h * .39, .014); s.bar(-L / 2, L / 2, z + h - .03, z + h, .012); [s.bar(-L / 2 if g < 0 else L / 2 - .014, -L / 2 + .014 if g < 0 else L / 2, z, z + h, .012) for g in (-1, 1)]
        m = 2 if i == 1 else 1; W = (L - .02) / m; [s.leaded(-L / 2 + .01 + W * (j + .5), z + h * .39, W - .008, h * .61 - .03, .001, None, .021) for j in range(m)]; m == 2 and (s.bar(-.007, .007, z + h * .36, z + h, .010), s.bay(-L / 2 + .014, L / 2 - .014, z + .018, z + h * .32, 'x')); s.T.pop()
    s.poly([(u + x, y, z) for x, y in P], V((0, 0, -1)), 'oakd'); [s.corbel(u + g * q * .8, z - .002, .024, .075, o * .9) for g in (-1, 1)]; H = z + h; k = .085; ov = .022
    T = [(-a - ov, 0), (-q - ov * .5, o + ov), (q + ov * .5, o + ov), (a + ov, 0)]; s.poly([(u + x, y, H) for x, y in T], V((0, 0, -1)), 'oakd')
    for i in range(3):
        (x0, y0), (x1, y1) = T[i], T[i + 1]; A, B_ = V((u + x0, y0, H)), V((u + x1, y1, H)); C0, D0 = V((u + x0 * .62, 0, H + k)), V((u + x1 * .62, 0, H + k)); rows = 3
        for r in range(rows):
            t0, t1 = r / rows, min(1, (r + 1.4) / rows); p0, p1, q0, q1 = A.lerp(C0, t0), B_.lerp(D0, t0), A.lerp(C0, t1), B_.lerp(D0, t1); L = (p1 - p0).length; m = max(1, round(L / .055)); eu = (p1 - p0).normalized() if L > 1e-5 else V((1, 0, 0))
            for j in range(m): p = p0.lerp(p1, (j + .5) / m); e = q0.lerp(q1, (j + .5) / m) - p; s.tile(p, eu, e.normalized(), L / m * .98, e.length, s.slate(KIND[0]), (q1 - q0).length / m, .008)
    s.flowerbox(u, z + h * .36, q * 1.8, o - .004)
def loggia(s, u, z, w, h, deep=.10): # a door on to a small balcony with turned posts
    ww = w * .52; s.leaded(u, z + .03, ww, h - .03, .003, .5); P = [(u + x, z + .0 + y) for x, y in s.arch(ww, h, 7, .5)]; s.sweep(P, [(-.001, .001), (-.001, .018), (.006, .028), (.022, .030), (.026, .022), (.026, -.004)], 'oakm'); s.box(u - .005, u + .005, 0, .015, z, z + h, 'oakl', .002); s.box(u - ww / 2, u + ww / 2, 0, .014, z + .075, z + .085, 'oakl', .002); s.box(u - ww / 2, u + ww / 2, 0, .012, z, z + .075, 'oakd', .002)
    a, b = u - w / 2, u + w / 2; n = 6; [s.box(a + (w) / n * i + .001, a + w / n * (i + 1) - .001, 0, deep + .012, z - .014, z, tint('oakl', .02), .003) for i in range(n)]; [s.box(x - .011, x + .011, 0, deep, z - .034, z - .014, 'oakm', .003) for x in (a + .035, b - .035)]; [s.corbel(x, z - .034, .020, .09, deep * .85) for x in (a + .035, b - .035)]; H = .105
    def rail(L, x0, y0, dx, dy, m):
        for i in range(m): t = (i + .5) / m; x, y = x0 + dx * L * t, y0 + dy * L * t; s.lathe(x, y, [(.0045, z), (.0045, z + .014), (.0085, z + .034), (.004, z + .056), (.007, z + .070), (.0045, z + H - .012)], 'oakl', 6, smooth=True)
    rail(w - .02, a + .01, deep, 1, 0, 9); [rail(deep - .02, x, .01, 0, 1, 3) for x in (a + .004, b - .004)]; s.box(a - .008, b + .008, deep - .012, deep + .014, z + H - .014, z + H, 'oakm', .004); [s.box(x - .010, x + .010, 0, deep, z + H - .014, z + H, 'oakm', .004) for x in (a + .004, b - .004)]; [(s.box(x - .012, x + .012, deep - .012, deep + .012, z - .02, z + H + .014, 'oakm', .003), s.ball(x, deep, z + H + .024, .013, 'oakl', 8)) for x in (a + .004, b - .004)]
    s.flowerbox(u, z + H * .42, w * .72, deep + .006)
def vine(s, u, z0, z1): # a stem that climbs, thick with leaves
    P = [(u + math.sin(i * 1.4 + u * 9) * .035, z0 + (z1 - z0) * i / 7) for i in range(8)]; s.sweep(P, [(-.006, .010), (-.004, .026), (.004, .026), (.006, .010)], 'timber2')
    for i in range(int(330 * (z1 - z0))): t = R.random(); x = u + math.sin(t * 7 * 1.4 + u * 9) * .035 + R.gauss(0, .034) * (1.25 - t * .6); p = V((x, R.uniform(.024, .046), z0 + (z1 - z0) * (t * 1.06) + R.uniform(-.02, .02))); e = V((R.uniform(-.5, .5), 1, R.uniform(-.1, .7))).normalized(); w = V((1, 0, R.uniform(-.7, .7))).normalized(); y = e.cross(w); q = .015 * R.uniform(.7, 1.25); s.poly([p - w * q, p + y * q * .9, p + w * q, p - y * q * .9], e, tint(R.choice(('ivy', 'ivy2', 'leafg')), .03))
Fine.bay_window, Fine.loggia, Fine.vine = bay_window, loggia, vine; homes.wall = wall
_wing = Wing.__init__
def _w(s, axis, mid, lo, hi, half, rise, *a): _wing(s, axis, mid, lo, hi, half, rise * 1.36, *a)
Wing.__init__ = _w
def build(s, z, others, high, kind, wh):
    _pal(); n0 = len(CUR); ov, ol = .085, .075; run = math.hypot(s.half + ov, s.rise * (1 + ov / s.half)); lo, hi = s.lo - (ol if s.openlo else 0), s.hi + (ol if s.openhi else 0); LL = hi - lo; inside = lambda x, y: any(abs(x - c[0]) < .5 - .06 and abs(y - c[1]) < .5 - .06 for c in high); R.seed(int(LL * 1000 + s.mid * 77) % 9999)
    def keep(p):
        X, Y = s.world(p.x, p.y); mine = s.at(X, Y, .2); return not (any(o.at(X, Y) > mine + .03 and not (mine < .01 and o.rise < s.rise) for o in others) or inside(X, Y))
    def under(p): X, Y = s.world(p.x, p.y); return not any(o.at(X, Y) > s.at(X, Y, .2) + .10 for o in others)
    with Fine() as k:
        for g in (-1, 1): k.slope((lo, g * (s.half + ov), -s.rise * ov / s.half), (1, 0, 0), (0, -g * s.half, s.rise), LL, run, keep, tw=.046 if kind == 'thatch' else .088, tl=.070 if kind == 'thatch' else .082, c=kind, cut=lambda p: not under(p))
        k.ridge((lo, 0, s.rise + .026), (hi, 0, s.rise + .026), .024, kind + '2')
        for g in (-1, 1): # rafters under the eaves
            m = max(3, round((s.hi - s.lo) / .105))
            for i in range(m):
                u = s.lo + (s.hi - s.lo) * (i + .5) / m; X, Y = s.world(u, g * (s.half + .05))
                if any(o.at(X, Y) > -.02 for o in others) or inside(X, Y): continue
                with k.at(u, g * s.half, 0, 0 if g < 0 else 2): t = s.rise / s.half; k.poly([(q, d, -d * t - .016) for q, d in ((-.011, -.02), (.011, -.02), (.011, .07), (-.011, .07))], V((0, 0, 1)), 'oakd'); [k.poly([(q * .011, -.02, .02 * t - .016), (q * .011, .07, -.07 * t - .016), (q * .011, .07, -.07 * t - .034), (q * .011, -.02, .02 * t - .046)], V((q, 0, 0)), 'oakd') for q in (-1, 1)]; k.poly([(-.011, .07, -.07 * t - .016), (.011, .07, -.07 * t - .016), (.011, .07, -.07 * t - .034), (-.011, .07, -.07 * t - .034)], V((0, 1, 0)), 'oakm')
        for e, op, sg in ((s.lo, s.openlo, -1), (s.hi, s.openhi, 1)):
            if not op: continue
            with k.at(e, 0, 0, 1 if sg > 0 else 3): k.truss(2 * s.half, s.rise * .985, 0, s.rise > .3); k.barge(2 * (s.half + ov * .8), s.rise * (1 + ov * .8 / s.half), -s.rise * ov * .8 / s.half + .012, ol + .004)
        if s.half < .5: # dormers where nothing else is
            for i in range(int(math.floor(s.lo + .5)), int(math.ceil(s.hi - .5)) + 1):
                for g in (-1, 1):
                    v = s.half * .66; X, Y = s.world(i, g * v); q = R.random()
                    if q > .72 or s.rise < .45 or not (s.lo + .2 < i < s.hi - .2) or any(o.at(X + dx, Y + dy) > -1 for o in others for dx in (-.16, .16) for dy in (-.16, .16)) or inside(X, Y): continue
                    with k.at(i, g * v, 0, 0 if g < 0 else 2): k.attic(-.02, s.rise * (1 - v / s.half) + .035, .18, .125, .115, .30, kind)
    turn(n0, *(s.world(0, 0)), z + .036, 0 if s.axis == 'x' else math.pi / 2)
Wing.build = build
def chimney(c, h=.34, w=.15):
    _pal(); x, y, z = c
    with Fine() as k: k.stack(x, y, z - .12, z + h + .10, w * .74)
def pyramid(c, z, half, rise, kind): # the roof of a tower: small tiles round a steep spire
    _pal(); n0 = len(CUR); ov = .06; H = rise * 1.5
    with Fine() as k:
        k.lathe(0, 0, [(half + ov * .4, -.05), (half + ov, -.02), (half + ov, .004)], 'oakd', 4, .003); k.spire(0, 0, 0, 2 * (half + ov), H, kind, 4, .085, 'oakm', 1.3)
    turn(n0, c[0], c[1], z, 0)
homes.chimney = chimney; homes.pyramid = pyramid
import recipes; recipes_ = dict(recipes.RECIPES); _block = recipes.block
def block(H, kind, *a, **k): _pal(); KIND[0] = kind; _block(H, kind, *a, **k); KIND[0] = 'roof'
recipes.block = block; from recipes import *; import river; from river import *; river_ = dict(river.RECIPES)
recipes.wall = wall; recipes.chimney = chimney; recipes.pyramid = pyramid
def banner(x, y, z, k_=0, m='royal', h=.34):
    _pal(); n = len(CUR)
    with Fine() as k:
        with k.at(0, 0, 0, 0): old = C['banner'], C['crest'], C['white']; C['banner'], C['crest'], C['white'] = Q(col(m), 'cloth1'), C['gold'], Q(col(m), 'cloth1'); k.banner(0, 0, .13, h, 0); C['banner'], C['crest'], C['white'] = old
    turn(n, x, y, z, k_ * math.pi / 2)
def tower(x, y, z, h, w=.44, kind='royal', face=True, bell=False): # a slim tower: a frame of posts, a clock on each side, an open story for the bell
    _pal(); n0 = len(CUR); a = w / 2; b = h if bell else (max(.0, h - .30) if face else 0); R.seed(int(w * 999))
    with Fine() as k:
        for q in range(4):
            with k.at((0, a, 0, -a)[q], (-a, 0, a, 0)[q], 0, q):
                z1 = 0 if bell else h
                if not bell:
                    k.wall(-a, a, -.25, h, 0, 'cream', stones=0); k.moulding(-a - .02, a + .02, h - .02, .05, .034); k.bar(-a, a, .0, .036, .02)
                    if face: r = w * .27; zc = h * .60; k.clock(0, zc, r); [k.bent((s * (a - .03), zc - r * 1.35), (s * r * .3, zc - r * 1.05 - .02), s * -.02, .022) for s in (-1, 1)]; k.bar(-a, a, zc - r - .075, zc - r - .045, .016); [k.bar(s * w * .17 - .011, s * w * .17 + .011, .03, zc - r - .07, .013) for s in (-1, 1)]; k.pane(0, .10, .10, max(.12, zc - r - .24), sill=True) if zc - r > .36 else None; [(k.bar(s * w * .36 - .012, s * w * .36 + .012, zc - r - .05, h - .05, .013), k.bent((s * w * .36, h * .97 - .05), (s * w * .10, h - .035), s * .015, .020)) for s in (-1, 1)]; k.bar(-a, a, zc + r + .035, zc + r + .060, .014) if h - zc - r > .12 else None; k.bay(-a + .03, -w * .17, .036, zc - r - .075, 'x'); k.bay(w * .17, a - .03, .036, zc - r - .075, 'x')
                    else: k.pane(0, h * .28, w * .34, h * .52, two=False)
                    [k.corbel(s * (a - .02), h - .04, .026, .11, .032) for s in (-1, 1)]
                else: # the bell hangs between arches
                    k.box(-a - .01, a + .01, -.03, .014, -.02, .05, 'oakm', .005); [k.bent((s * (a - .02), h * .55), (0, h - .02), s * -.05, .028, .012) for s in (-1, 1)]; k.box(-a - .02, a + .02, -.03, .02, h - .045, h, 'oakm', .005); k.rail_(a, .05)
        for s in (-1, 1):
            for t in (-1, 1): k.lathe(s * (a - .004), t * (a - .004), [(.026, -.25 if not bell else -.02), (.026, h)], 'oakm', 4, .006)
        if bell: k.lathe(0, 0, [(.070, h * .30), (.066, h * .315), (.052, h * .36), (.042, h * .52), (.034, h * .60), (.012, h * .64), (.0, h * .65)], 'gold', 14); k.ball(0, 0, h * .30, .016, 'gold2', 7); k.box(-a, a, -.012, .012, h * .66, h * .72, 'oakd', .003); k.box(-.008, .008, -.008, .008, h * .62, h * .7, 'iron', 0)
    turn(n0, x, y, z, 0); pyramid((x, y), z + h, w / 2 + .03, w * 1.15, kind)
def shop(s, u, z, w, h): # a wide window with loaves behind it, a counter and a striped awning
    s.entry(.235, FOOT, .150, .325, 1, False, None, False); n = 3; W = w / n; [s.leaded(u - w / 2 + W * (i + .5), z, W - .012, h, .003, .5, .026) for i in range(n)]
    for i in range(n): P = [(u - w / 2 + W * (i + .5) + x, z + y) for x, y in s.arch(W - .012, h, 6, .5)]; s.sweep(P, [(-.001, .001), (-.001, .018), (.008, .026), (.012, .018), (.012, -.004)], 'oakm')
    s.bar(u - w / 2 - .03, u + w / 2 + .03, z + h + .006, z + h + .034, .024); [s.bar(u + q * (w / 2 + .018) - .014, u + q * (w / 2 + .018) + .014, FOOT, z + h + .01, .022) for q in (-1, 1)]; s.box(u - w / 2 - .04, u + w / 2 + .04, -.01, .125, z - .028, z - .006, 'oakl', .005); [s.corbel(u + q * w * .40, z - .028, .024, .075, .095) for q in (-1, 0, 1)]
    for i in range(7): x = u - w / 2 + .02 + i * (w - .04) / 6; s.loaf(x, .065 + (i % 2) * .028, z - .006, i)
    top_, m = z + h + .055, 10; a, b = u - w / 2 - .045, u + w / 2 + .045; L = (b - a) / m; o = s.ao; s.ao = .4
    for i in range(m):
        c = ('red', 'white')[i % 2]; x0, x1 = a + L * i, a + L * (i + 1); q = [(.012, 0), (.07, -.018), (.13, -.052), (.185, -.10)]
        for (d0, h0), (d1, h1) in zip(q, q[1:]): s.poly([(x0, d0, top_ + h0), (x1, d0, top_ + h0), (x1, d1, top_ + h1), (x0, d1, top_ + h1)], V((0, h0 - h1, d1 - d0)), c)
        xs = [(x0 + L * t, .186, top_ - .10 - .026 * math.sin(pi * t) - .010) for t in (0, .2, .5, .8, 1)]; s.poly([(x0, .185, top_ - .10)] + xs + [(x1, .185, top_ - .10)], V((0, 1, .1)), c)
    s.ao = o; s.lathe_u(a, b, .186, top_ - .100, .005, 'oakm')
def loaf(s, x, y, z, k=0): # round, long, or a plaited bun
    if k % 3 == 0: s.lathe(x, y, [(.0, z), (.022, z + .003), (.027, z + .012), (.022, z + .023), (.010, z + .029), (.0, z + .030)], 'bread', 10); [s.box(x - .014, x + .014, y + q - .0016, y + q + .0016, z + .027, z + .0305, 'dough', 0) for q in (-.007, .007)]
    elif k % 3 == 1:
        for j in range(4): s.ball(x, y - .027 + j * .018, z + .013, .0145, 'bread', 8)
    else:
        for j in range(3): s.ball(x + (.010 if j % 2 else -.006), y - .02 + j * .019, z + .013, .0135, 'dough' if j == 1 else 'bread', 8)
Fine.shop, Fine.loaf = shop, loaf
class Pick: # dice that always fall the same way, for a wall that should look a certain way
    def __init__(s, u): s.u = u
    def random(s): return s.u
def bakery1(): # 2 x 1: the shop with its awning, and an oven of its own in the yard
    X = -.46; S = {(X, 0): 1}; KIND[0] = 'red'; q = (X, 0)
    for k_, u, door in ((0, 0, 'shop'), (1, .40, False), (2, .2, False), (3, .40, False)): wall(q, k_, 1, S, S, Pick(u), door, 'sh_blue')
    kit.R.seed(4); g = Wing('x', 0, X - out(1), X + out(1), out(1), .40); g.build(top(1) - .02, [], [], 'red', out(1)); chimney((X - .15, .16, top(1) + .34), .34, .15)
    with Fine() as k:
        x, y = .40, .10 # the oven: a brick foot, a clay dome, a fire
        for z in range(9):
            for i in range(16): a = 2 * pi * (i + z % 2 * .5) / 16; r_ = .215; k.box(-.041, .041, -.012, R.uniform(-.001, .002), z * .021 + .001, z * .021 + .020, tint(R.choice(('bricka', 'brickb', 'brickc', 'bricka')), .02), 0, ax=(V((-math.sin(a), math.cos(a), 0)), V((math.cos(a), math.sin(a), 0)), V((0, 0, 1))), o=(x + r_ * math.cos(a), y + r_ * math.sin(a), 0), skip=((1, -1),))
        k.lathe(x, y, [(.20, .0), (.20, .188), (.232, .190), (.236, .197), (.236, .212), (.228, .218), (.205, .220)], 'base3', 20); k.lathe(x, y, [(.205 * math.cos(t * pi / 16), .218 + .195 * math.sin(t * pi / 16)) for t in range(9)], 'cream', 22)
        with k.at(x, y - .185, 0, 0): # its mouth
            P = [(q_, .222 + z_) for q_, z_ in k.arch(.13, .115, 8, .5)]; k.poly([(a, .018, b) for a, b in P], V((0, 1, 0)), 'dark' if False else 'soil'); k.poly([(-.045, .020, .224), (.045, .020, .224), (.022, .020, .262), (.0, .020, .248), (-.02, .020, .272)], V((0, 1, 0)), 'glow'); n = 9
            for i in range(n): a = pi * (i + .5) / n; k.box(-.0125, .0125, -.06, .034, 0, .032, tint(R.choice(('bricka', 'brickb', 'brickc')), .02), .002, ax=(V((math.sin(a), 0, -math.cos(a))), V((0, 1, 0)), V((math.cos(a), 0, math.sin(a)))), o=(.066 * math.cos(a), 0, .272 + .066 * math.sin(a)))
            k.box(-.11, .11, -.03, .085, .196, .216, 'base3', .006); k.loaf(-.05, .05, .216, 0); k.loaf(.045, .05, .216, 1)
            [k.box(-.10 + (i % 5) * .046, -.10 + (i % 5) * .046 + .038, .05, .12, .0 + (i // 5) * .04, .036 + (i // 5) * .04, tint(R.choice(('oakm', 'oakl')), .03), .012) for i in range(10)]
        k.lathe(x + .02, y + .12, [(.042, .30), (.040, .52), (.052, .528), (.052, .545), (.040, .555), (.026, .555)], 'brickb', 12); k.poly([(x + .02 + .026 * math.cos(t * pi / 4), y + .12 + .026 * math.sin(t * pi / 4), .556) for t in range(8)], V((0, 0, 1)), 'iron')
        for a, b, h_ in ((.12, .30, .60), (.12, -.13, .56), (.70, .30, .60), (.70, -.13, .56)): k.lathe(a, b, [(.030, 0), (.030, .03), (.018, .04), (.018, h_)], 'oakm', 4, .004); k.ball(a, b, h_, .001, 'oakm', 5)
        k.box(.08, .74, -.145, -.115, .55, .578, 'oakm', .005); k.box(.08, .74, .285, .315, .59, .618, 'oakm', .005); [k.bent_post(a, -.13, .55, s_) for a, s_ in ((.12, 1), (.70, -1))]
    n0 = len(CUR)
    with Fine() as k: # an open roof over it
        for g_, y0 in ((-1, -.21), (1, .37)): run = math.hypot(.29, .17); k.slope((.03, y0, .575), (1, 0, 0), (0, -g_ * .29, .17), .76, run, (lambda p: not (abs(p.x - .42) < .055 and abs(p.y - .22) < .06)), tw=.076, tl=.07, c='red')
        k.ridge((.03, .08, .765), (.79, .08, .765), .020, 'red2')
        for e, sd in ((.045, 3), (.775, 1)):
            with k.at(e, .08, 0, sd): k.barge(.60, .185, .570, .012, deep=.028); k.gable(.50, .15, -.012, 'cream2', .59)
    with Fine() as k: # flour, bread to cool, a sign
        for x, y, s_, a in ((.84, .02, 1.0, .3), (.86, .16, .9, 1.2), (.80, -.10, .8, 0)): k.sack(x, y, s_)
        k.box(.80, .94, -.42, -.24, .155, .172, 'oakl', .005); [k.box(x - .009, x + .009, y - .009, y + .009, 0, .156, 'oakm', .003) for x in (.815, .925) for y in (-.405, -.255)]; [k.loaf(.835 + (i % 2) * .06, -.39 + (i // 2) * .055, .172, i) for i in range(6)]
        with k.at(X + out(1), 0, 0, 1): k.box(-.352, -.340, 0, .15, .548, .560, 'iron', .002); k.sweep([(-.346, .46), (-.346, .54)], [(-.004, .0), (-.004, .012), (.004, .012), (.004, 0)], 'iron'); k.box(-.352, -.340, .035, .135, .425, .515, 'oakl', .004); [k.box(-.348, -.344, d - .002, d + .002, .515, .55, 'iron', 0) for d in (.05, .12)]; k.ball(-.355, .085, .470, .024, 'bread', 10); k.ball(-.337, .085, .470, .024, 'bread', 10)
    KIND[0] = 'roof'; clump((.93, .38, .05), .06); clump((.10, .42, .045), .05)
def sack(s, x, y, k=1.0): # full of flour, a little lopsided, tied with a rope, two ears of cloth on top
    n, w = 14, R.uniform(0, 6); pr = [(.040, 0), (.060, .010), (.067, .034), (.066, .066), (.056, .094), (.036, .110), (.015, .118)]; g = lambda i, r, z: (r * (1 + (.07 * math.sin(3 * (2 * pi * i / n) + w + z * 20) + .05 * math.sin(2 * (2 * pi * i / n) + w)) * min(1, r / .05))); P = lambda i, j: V((x + k * g(i % n, *pr[j]) * math.cos(2 * pi * i / n), y + k * g(i % n, *pr[j]) * math.sin(2 * pi * i / n), k * pr[j][1])); N = lambda i, j: V((math.cos(2 * pi * i / n), math.sin(2 * pi * i / n), (-.6, -.3, 0, .15, .8, 1.6, 1.2)[j])).normalized()
    for j in range(6):
        for i in range(n): s.poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)], mul(col('sack'), .95 if (i + j) % 5 == 0 else 1))
    s.lathe(x, y, [(.014 * k, .115 * k), (.019 * k, .119 * k), (.014 * k, .124 * k)], 'oakl', 9); a = V((math.cos(w), math.sin(w), 0)); b = V((-a.y, a.x, 0)); t = V((x, y, .120 * k))
    for q in (-1, 1): e = [t - b * .010 * k, t + a * q * .034 * k + V((0, 0, .030 * k)) - b * .012 * k, t + a * q * .010 * k + V((0, 0, .020 * k)) + b * .004 * k, t + b * .010 * k]; s.poly(e, b * -1 + V((0, 0, .5)), 'sack'); s.poly([p + b * .004 * k for p in e], b + V((0, 0, .5)), 'sack')
def bent_post(s, x, y, z, q): # the knee between a post and its beam
    with s.at(x, y, 0, 0): s.bent((0, z - .13), (q * .12, z + .005), -q * .03, .022, .008)
Fine.sack, Fine.bent_post = sack, bent_post; buildings.SHAPES['bakery_1'] = bakery1
def rail_(s, a, z): # turned posts round the bell
    [s.lathe(-a + .05 + (2 * a - .1) * i / 5, 0, [(.006, z), (.010, z + .03), (.005, z + .055), (.008, z + .08)], 'oakl', 6, smooth=True) for i in range(6)]; s.box(-a, a, -.01, .012, z + .08, z + .096, 'oakm', .003)
Fine.rail_ = rail_; river.banner = banner; river.tower = tower; river.pyramid = pyramid
def save(o, path): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True); bpy.data.objects.remove(o)
FINE = ['bakery_1'] # the buildings with a plan of their own that are done
def make(more={}): # python village.py part parts [folder] [names]: everything this kit makes. The facts go to homes_<part>.json and recipes_<part>.json, art/facts.py puts them together
    import json, time; here = os.path.dirname(os.path.abspath(__file__)); part, parts = int(sys.argv[1]), int(sys.argv[2]); to = sys.argv[3] if len(sys.argv) > 3 else here + '/../models'; only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; bpy.ops.wm.read_factory_settings(use_empty=True); info = [{}, {}]
    jobs = [('home', f'home_{k}_{n}' if n else f'home_{k}_garden', k, n) for k in homes.SHAPES for n in (1, 2, 3, 4, 0) if n or gardens(homes.SHAPES[k])] + [('r', k if k in river_ or k in more else k + '_1', k, 0) for k in {**recipes_, **river_, **more}] + [('b', k, k, 0) for k in FINE]
    jobs = [j for j in jobs if not only or j[1] in only]; jobs.sort(key=lambda j: j[1][::-1]); t0 = time.time()
    for w, name, k, n in jobs[part::parts]:
        begin(); shift.m = 0; SMOKE.clear(); _pal(); KIND[0] = 'roof'; F.seed(3)
        if w == 'home':
            q = list(homes.SHAPES).index(k); S = homes.SHAPES[k]
            if n: S, H, da, front = home(k, n, 'roof', 0, False, q + 3); info[0][f'{k}_{n}'] = dict(cells=S, heights=[H[c] for c in S], smoke=[list(p) for p in SMOKE], door=[*da, front])
            else: garden(S, gardens(S), buildings.B(q)); info[0][f'{k}_garden'] = dict(cells=gardens(S))
        elif w == 'r': f, W, D_ = {**recipes_, **river_, **more}[k]; kit.R.seed(5); f(); recipes.centre(W, D_); info[1][k] = dict(smoke=[list(q) for q in SMOKE])
        else: buildings.SHAPES[k]()
        bpy.context.view_layer.update(); o = join(name); print('made', name, sum(len(p.vertices) - 2 for p in o.data.polygons), round(time.time() - t0), flush=True); save(o, f'{to}/{name}.glb')
    for i, f in enumerate(('homes', 'recipes')): json.dump(info[i], open(f'{to}/{f}_{part}.json', 'w'))
