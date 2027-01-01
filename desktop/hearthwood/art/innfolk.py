# The people of the tavern: the five you play with, and the guests. Heads, arms, eyelids and mouths are pieces of their own, so they can move. python innfolk.py folder [names]
import inn; from inn import *
PAL.update(trous='#7A6A5B', trous2='#5B5F75')
PIECE = []
def piece(name): PIECE.append((name, len(CUR)))
PEOPLE = {}
# ---------------------------------------------------------------- how a person is made. The front looks to -y
def skin_of(k, f0): # a way to find a place on the face that is there already: S(x, z) gives the point and which way it looks
    fs = k.f[f0:]; ids = sorted({i for f in fs for i in f}); at_ = {i: n for n, i in enumerate(ids)}; t = BVHTree.FromPolygons([k.v[i] for i in ids], [[at_[i] for i in f] for f in fs])
    def S(x, z, lift=0.0): p, n, _, _ = t.ray_cast(V((x, -2, z)), V((0, 1, 0))); return (p + n * lift, n) if p else (V((x, -.05, z)), V((0, -1, 0)))
    return S
def blush(k, n0, p, r, c, much):
    p = V(p)
    for i in range(n0, len(k.v)): d = (k.v[i] - p).length / r; k.c[i] = mix(k.c[i], c, much * (1 - d * d) ** 2) if d < 1 else k.c[i]
def lock(k, P, r, c, sq=.62, n=7, m=10): cord(k, P, r, tint(c, .03), n, m, sq=sq)
class Face:
    R_ = .036
    def __init__(s, k, z, skin, nose=1.0, chin=1.0, cheeks=1.0, iris='irisb', brow='lockb2', heavy=0.0, thick=1.0, red=.55, look=(0, -1, -.16), slim=1.0, wild=0.0, lash=1.0):
        s.z, s.skin = z, skin; f0, n0 = len(k.f), len(k.v); g = slim; k.ao = .55
        body(k, [('e', (0, .012, z + .022), (.158, .160, .158), skin), ('e', (0, -.030, z - .045), (.130 * g, .120, .112), skin), ('e', (0, -.092, z - .136), (.050 * chin, .040, .034 * chin), skin)] + [('e', (e * .078, -.096, z - .052), (.047 * cheeks, .043 * cheeks, .042 * cheeks), skin) for e in (-1, 1)]
            + [('t', [(0, -.146, z + .020), (0, -.170, z - .012), (0, -.187 - .006 * nose, z - .036)], [.013, .016, .025 * nose], skin)] + [('e', (e * .020 * nose, -.171, z - .041), (.014 * nose, .015, .012 * nose), skin) for e in (-1, 1)]
            + [('e', (e * .160, .006, z - .010), (.018, .030, .046), skin, (0, e * .16, 0)) for e in (-1, 1)] + [('e', (e * .157, -.004, z - .048), (.013, .016, .016), skin) for e in (-1, 1)] + [('t', [(0, .014, z - .10), (0, .020, .975)], [.058, .068], skin)], .0055, 6, 9000)
        s.S = S = skin_of(k, f0); [blush(k, n0, S(e * .086, z - .048)[0], .058, 'cheek', red) for e in (-1, 1)]; blush(k, n0, (0, -.21, z - .038), .042, 'cheek', red * .75); [blush(k, n0, (e * .172, -.02, z - .012), .040, 'cheek', red * .8) for e in (-1, 1)]; blush(k, n0, S(0, z - .125)[0], .04, 'cheek', red * .25)
        for e in (-1, 1): # the shell of the ear
            cord(k, [(e * .166, -.018, z - .042), (e * .176, -.012, z - .012), (e * .174, -.004, z + .022), (e * .166, .012, z + .032), (e * .166, .026, z + .012)], [.0050, .0065, .0070, .0065, .0040], mul(skin, 1.0), 7, 14)
        s.eyes = []; R_ = s.R_; g = V(look).normalized()
        for e in (-1, 1):
            p = S(e * .061, z + .016)[0]; c = V((e * .061, p.y + R_ * .60, z + .016)); s.eyes.append(c); k.ao = .35; orb(k, c, R_, 'eyew', n=26, m=16); d = (g + V((-e * .015, 0, 0))).normalized(); o = k.ao; k.ao = 0
            orb(k, c + d * R_ * .278, R_ * .792, iris, n=24, m=16); n1 = len(k.v)
            orb(k, c + d * R_ * .458, R_ * .640, 'iris', n=22, m=14); orb(k, c + d * R_ * .95 + V((-.0085, -.001, .0095)), .0058, 'eyew', (1, .5, 1.1), 10, 6); orb(k, c + d * R_ * .97 + V((.0085, -.001, -.008)), .0028, 'eyew', (1, .5, 1), 8, 5); k.ao = .5
            s.lid(k, c, 1, .80 - heavy * 1.2, skin, e, lash); s.lid(k, c, -1, .93, skin, e, 0); k.ao = 1.0
            B = [S(e * x, z + h + .004 * wild)[0] + V((0, -.002, 0)) for x, h in ((.028, .078), (.052, .090), (.080, .087), (.104, .068))]; cord(k, B, [.0062 * thick, .0088 * thick, .0074 * thick, .0030], brow, 8, 12, sq=.7)
            for i in range(int(8 + 6 * wild)): t = i / (7 + 6 * wild); j = spline(B, 20)[int(t * 17)]; cord(k, [j + V((-e * .004, -.004, -.003)), j + V((e * .010, -.008 - .004 * wild, .004 + .006 * wild)), j + V((e * (.024 + .008 * wild), -.004 - .006 * wild, .002 + (.004 - .012 * t) * (1 + wild)))], [.0040 * thick, .0042 * thick, .0008], tint(brow, .04), 5, 6)
    def lid(s, k, c, way, cut, skin, e, lash=0.0, big=1.055): # part of a ball over the eye
        R_ = s.R_ * big; t = math.acos(cut); f = lambda u, v: c + V((cos(2 * pi * u) * sin(t * v), sin(2 * pi * u) * sin(t * v), cos(t * v) * way)) * R_
        sheet(k, f, 26, 7, mul(skin, .97 if way > 0 else 1.0), True); L = [c + V((cos(a) * sin(t), sin(a) * sin(t), cos(t) * way)) * R_ * 1.004 for a in [pi * 1.10 + pi * .80 * i / 12 for i in range(13)]]; cord(k, L, .0022 if way > 0 else .0018, mul(skin, .80), 6, 12)
        if lash: cord(k, [p + V((0, -.0006, -.0014)) for p in L], [.0016, .0030 * lash, .0032 * lash, .0030 * lash, .0016], 'ebony', 6, 14)
    def line(s, k, pts, r, c, lift=.0006, n=6, m=14): cord(k, [s.S(x, s.z + h, lift)[0] for x, h in pts], r, c, n, m)
    def lids(s): # closed
        piece('lids')
        with Fine() as k:
            k.ao = .3
            for c in s.eyes: orb(k, c, s.R_ * 1.17, mul(s.skin, .96), n=26, m=16); cord(k, [c + V((cos(a) * sin(t) * 1.0, sin(a) * sin(t), cos(t))) * s.R_ * 1.175 for a, t in [(pi * 1.12 + pi * .76 * i / 12, 1.92 + .10 * sin(pi * i / 12)) for i in range(13)]], [.0014, .0030, .0032, .0030, .0014], 'ebony', 6, 14)
    def mouths(s, open_=True, up=0.0): # four of them: only one shows at a time
        lip = Q(mix(s.skin, 'lipc', .42), s.skin); S, z = s.S, s.z - .094 + up; at_ = lambda x, h, l=0.0: S(x, z + h, l)[0]
        def gap(k, w, top, low, l=.0010): # an open mouth: dark inside, a tongue, teeth, lips round it
            k.ao = 0; f = lambda a, b, l: (lambda u, v: (lambda x: at_(x * w, top(x) + (low(x) - top(x)) * (a + (b - a) * v), l))(-1 + 2 * u)); sheet(k, f(0, 1, l), 20, 7, 'mouth', face=(0, -1, 0)); return f
        piece('smile')
        with Fine() as k:
            if open_:
                w = .054; top = lambda x: .010 + .014 * x * x; low = lambda x: top(x) - .042 * (1 - x * x) ** .62; f = gap(k, w, top, low); sheet(k, f(.02, .34, .0022), 20, 3, lambda u, v: mul('teeth', 1.0 if v < .9 else .9), face=(0, -1, 0)); sheet(k, lambda u, v: (lambda x: at_(x * w, top(x) + (low(x) - top(x)) * (1.0 - (.34 * (1 - x * x) ** .5) * v), .0020))(-.72 + 1.44 * u), 14, 3, 'tongue', face=(0, -1, 0)); k.ao = .4
                X = [-1 + i / 7 for i in range(15)]; cord(k, [at_(x * w, top(x), .0012) for x in X], [.0016, .0036, .0030, .0036, .0016], lip, 7, 28); cord(k, [at_(x * w, low(x), .0014) for x in X], [.0016, .0040, .0050, .0040, .0016], lip, 7, 28); [cord(k, [at_(e * .058, .030, .0004), at_(e * .064, .020, .0010), at_(e * .060, .008, .0004)], [.0012, .0034, .0012], mul(s.skin, .93), 6, 8) for e in (-1, 1)]
            else: s.shut(k, z, .046, .020, lip); [cord(k, [at_(e * .052, .030, .0004), at_(e * .058, .018, .0010), at_(e * .053, .006, .0004)], [.0012, .0032, .0012], mul(s.skin, .92), 6, 8) for e in (-1, 1)]
        piece('calm')
        with Fine() as k: s.shut(k, z, .038, .012, lip)
        piece('sad')
        with Fine() as k: s.shut(k, z - .004, .036, -.016, lip)
        piece('oh')
        with Fine() as k:
            q = lambda x: (1 - x * x) ** .5; gap(k, .0200, lambda x: .020 * q(x) - .004, lambda x: -.024 * q(x) - .004); k.ao = .4; cord(k, [at_(cos(a) * .0205, sin(a) * .0225 - .006, .0012) for a in [2 * pi * i / 18 for i in range(19)]], .0040, lip, 7, 36, False)
    def shut(s, k, z, w, bend, lip): # lips that touch
        at_ = lambda x, h, l=0.0: s.S(x, z + h, l)[0]; X = [-1 + i / 6 for i in range(13)]; k.ao = .3; b = lambda x: bend * x * x - bend * .3
        cord(k, [at_(x * w * .80, b(x * .8) + .0040 - .0018 * math.exp(-(x / .2) ** 2), .0002) for x in X], [.0010, .0034, .0042, .0034, .0010], lip, 7, 24); cord(k, [at_(x * w * .66, b(x * .66) - .0052, .0004) for x in X], [.0010, .0046, .0054, .0046, .0010], lip, 7, 24); cord(k, [at_(x * w, b(x), .0016) for x in X], [.0010, .0023, .0024, .0023, .0010], 'mouth', 6, 24)
class Body: # the upper half of somebody at a table
    P_ = [(.55, .185, .150), (.70, .182, .145), (.82, .178, .136), (.92, .182, .130), (.985, .170, .118), (1.022, .128, .098), (1.050, .086, .080), (1.068, .072, .072)]
    def __init__(s, w=1.0, folds=1.0): s.w, s.f = w, folds
    def at(s, a, h, lift=0.0): # a: 0 is the front, to the right with +; h: how high
        P = s.P_; j = max(0, min(len(P) - 2, sum(1 for q in P if q[0] <= h) - 1)); t = max(0, min(1, (h - P[j][0]) / (P[j + 1][0] - P[j][0]))); t = t * t * (3 - 2 * t) if j < 3 else t; x, y = [P[j][i] + (P[j + 1][i] - P[j][i]) * t for i in (1, 2)]; q = .010 * s.f * max(0, (.98 - h) / .4) * (sin(a * 5 + h * 9) + .6 * sin(a * 9 - h * 14)); x, y = x * s.w + lift + q, y * s.w + lift + q; return V((sin(a) * x, -cos(a) * y, h))
    def wear(s, k, c, lo=.55, hi=1.068, gap=None, lift=0.0, nu=56, nv=26, edge=None, er=.004): # cloth all round, or open in front: gap(h) is how wide
        g = (lambda h: 0) if gap is None else (gap if callable(gap) else (lambda h: gap)); f = lambda u, v: (lambda h: s.at(g(h) + (2 * pi - 2 * g(h)) * u, h, lift))(lo + (hi - lo) * v); sheet(k, f, nu, nv, c, gap is None)
        if edge and gap is not None:
            for e in (0, 1): cord(k, [f(e, i / 16) + V((0, -.002, 0)) for i in range(17)], er, edge, 8, 34)
        if gap is not None: [cord(k, [f(e, i / 16) + V((0, .002, 0)) for i in range(17)], .0055, c, 7, 30) for e in (0, 1)]; 
        cord(k, [f(i / 40, 1) for i in range(41)], .0045, c, 7, 60, gap is not None)
def flap(k, A, B_, C_, D, c, bulge=.006, edge=None, r=.0035): # a corner of a collar: A B along the neck, D C at the points
    A, B_, C_, D = map(V, (A, B_, C_, D)); n = (B_ - A).cross(D - A).normalized(); n = n if n.y < 0 else -n; f = lambda u, v: A.lerp(B_, u).lerp(D.lerp(C_, u), v) + n * bulge * sin(pi * v * .9) * (.4 + .6 * sin(pi * u)); sheet(k, f, 8, 8, c, face=n, two=.004); cord(k, [f(u, v) for u, v in [(0, i / 6) for i in range(7)] + [(i / 6, 1) for i in range(1, 7)] + [(1, 1 - i / 6) for i in range(1, 7)]], r, edge or c, 7, 40)
def button(k, p, r=.0095, c='gold'): turned_at(k, p, [(0, .001), (r, 0), (r * 1.06, .0025), (r * .9, .0045), (r * .55, .0035), (r * .35, .0060), (0, .0065)], c)
def turned_at(k, p, prof, c, tip=pi / 2, n=16): # turned, but it looks to the front
    k.T.append(k.T[-1] @ M.Translation(V(p)) @ M.Rotation(tip, 4, 'X')); turned(k, prof, c, n); k.T.pop()
def hand(k, c, a, skin, side, grip=False): # palm on the table, or round a handle
    with at(k, *c, a):
        if grip: L = [('e', (0, -.012, 0), (.033, .034, .036), skin)] + [('t', [(side * .018, -.034, .026 - .019 * i), (-side * .004, -.056, .026 - .019 * i), (-side * .028, -.046, .025 - .019 * i)], [.0125, .0120, .0105], skin) for i in range(4)] + [('t', [(-side * .012, -.018, .030), (-side * .030, -.034, .036), (-side * .026, -.052, .030)], [.0130, .0120, .0100], skin)]
        else: L = [('e', (0, -.014, .002), (.040, .040, .023), skin), ('e', (side * -.022, -.012, -.002), (.020, .030, .018), skin)] + [('t', [(dx, -.040, .008), (dx * 1.20, -.066, .006 - .002 * i % 2), (dx * 1.28, -.090 - .009 * (i in (1, 2)), -.012)], [.0132, .0122, .0100], skin) for i, dx in enumerate((-.0300, -.0100, .0100, .0295))] + [('t', [(-.024 * side, -.004, -.002), (-.050 * side, -.026, -.004), (-.058 * side, -.052, -.012)], [.0150, .0130, .0105], skin)]
        n0 = len(k.v); body(k, L, .0044, 4, 2600)
        if not grip: [orb(k, (dx * 1.28, -.0945 - .009 * (i in (1, 2)), -.0075), .0062, mix(skin, 'cheek', .25), (.95, 1.0, .75), 8, 5) for i, dx in enumerate((-.0300, -.0100, .0100, .0295))]
def arm(k, side, sleeve, skin, cuff=None, cr=.050, r=.056, to=None, el=None, w=1.0, folds=1.0, grip=False):
    a = V((side * .160 * w, .004, .985)); b = V(el or (side * .285, -.13, .825)); c = V(to or (side * .236, -.345, .790)); d = (c - b).normalized(); limb(k, [a + V((-side * .075, 0, -.045)), a + V((-side * .012, 0, -.004)), a.lerp(b, .55) + V((side * .012, .010, .008)), b, b.lerp(c, .55), c], [r * .55, r * 1.10, r * 1.04, r * .98, r * .90, r * .70], sleeve, 22, 34, folds, .05)
    return a, b, c, d
def cuffs(k, c, d, r, m, h=.034, edge=None): # a turned cuff
    limb(k, [c - d * h, c - d * h * .5, c + d * .004], [r * 1.17, r * 1.17, r * 1.05], m, 20, 6); cord_ring(k, c + d * .005, d, r * 1.03, .0042, edge or m); cord_ring(k, c - d * h, d, r * 1.16, .0042, edge or m); limb(k, [c, c + d * .006], [r * .98, r * .62], mul(m, .5), 16, 2)
def cord_ring(k, p, d, R_, r, c, n=26): a = V(d).orthogonal().normalized(); b = V(d).cross(a); cord(k, [V(p) + a * cos(t) * R_ + b * sin(t) * R_ for t in [2 * pi * i / n for i in range(n + 1)]], r, c, 7, n * 2, False)
def two_hands(sleeve, skin, cuff, edge=None, r=.056, cr=.044, extra=None, w=1.0):
    for side, nm in ((-1, 'arm_l'), (1, 'arm_r')):
        piece(nm)
        with Fine() as k: a, b, c, d = arm(k, side, sleeve, skin, r=r, w=w); cuffs(k, c, d, cr, cuff, edge=edge); limb(k, [c - d * .01, c + d * .060], [.030, .027], skin, 14, 4); hand(k, (side * .225, -.387, .777), -side * .15, skin, side); extra and extra(k, side, a, b, c, d)
def scalp(k, z, c, r=(.171, .164, .166), y=.034, h=.030): sheet(k, lambda u, v: (lambda a, t: V((r[0] * cos(a) * sin(t), y + r[1] * sin(a) * sin(t), z + h - r[2] * cos(t))) * 1.0)(2 * pi * u, pi * v), 30, 16, c, True)
def round_head(z, a, t, lift=0.0): # a place on the hair: a 0 front, to the right with +; t 0 is the top, 1 the middle
    r = .171 + lift; q = t * pi / 2; return V((sin(a) * sin(q) * r, .030 - cos(a) * sin(q) * (r - .004), z + .030 + cos(q) * (r - .004)))
# ---- the five
def fiddler():
    skin, z = 'skin', 1.255; piece('body'); b = Body()
    with Fine() as k:
        b.wear(k, 'linenw'); b.wear(k, 'vest', .55, 1.020, lambda h: .36 + .34 * max(0, (h - .74) / .28) ** 1.5, .012, edge='gold', er=.0040)
        G = lambda e, h, l=.016: b.at(e * (.36 + .34 * max(0, (h - .74) / .28) ** 1.5 + .16), h, l)
        for e in (-1, 1): # leaves sewn along the vest
            cord(k, [G(e, .70 + .28 * i / 14) + V((0, 0, 0)) for i in range(15)], .0018, 'gold', 5, 40)
            for i in range(7): p = G(e, .72 + .040 * i, .0165); [leaf(k, p, V((g * .8, -.12, .75)), (0, -1, 0), .026, .012, 'gold', .1) for g in (-1, 1)]
        for i in range(4): button(k, b.at(-.40 - .0 * i, .72 + .055 * i, .015), .0085)
        cord(k, [b.at(0, .74 + .02 * i, .001) for i in range(13)], .0030, mul('linenw', .86), 6, 24)
        for i in range(4): h = .925 + .024 * i; [cord(k, [b.at(e * -.10, h, .003), b.at(0, h + .012, .007), b.at(e * .10, h + .024, .003)], .0024, 'leather', 6, 8) for e in (-1, 1)]
        for e in (-1, 1): cord(k, [b.at(e * .02, 1.015, .006), b.at(e * .14, .965, .012), b.at(e * .11, .915, .010)], .0024, 'leather', 6, 10); orb(k, b.at(e * .11, .910, .010), .0050, 'gold', n=8, m=6); flap(k, (e * .012, -.080, 1.078), (e * .080, -.026, 1.092), (e * .118, -.066, 1.040), (e * .040, -.122, 1.022), 'linenw', .010)
        limb(k, [(cos(a) * .080, sin(a) * .074 + .006, 1.070) for a in [2 * pi * i / 16 for i in range(17)]], .016, 'linenw', 10, 32)
    piece('head')
    with Fine() as k:
        s = Face(k, z, skin, brow='lockb2', iris='irisg', slim=.97, thick=1.15, look=(0, -1, -.20)); scalp(k, z, 'lockb2'); q = B(4)
        for i in range(34): # wavy, down to the collar
            a = .92 + (2 * pi - 1.84) * i / 33; e = 1 if a < pi else -1; back = 1 - abs(a - pi) / 2.3; l = .16 + .09 * max(0, back) + q.uniform(-.02, .02); w = q.uniform(.6, 1.3); P = [round_head(z, a, .72, .004)] + [round_head(z, a + .06 * sin(j * 1.7 + i), 1.0, .012 + .010 * (j % 2)) - V((0, 0, l * j / 4)) + V((sin(a), -cos(a), 0)) * .014 * w * sin(j * 1.6 + i * .7) for j in range(1, 5)]; lock(k, P, [.022, .025, .024, .020, .006], ('lockb', 'lockb2')[i % 2], .7, 8, 14)
        for x, dx, l in ((-.095, -.050, .075), (-.060, -.045, .062), (-.020, -.040, .050), (.022, .042, .056), (.060, .046, .070), (.098, .040, .080)): p = s.S(x, z + .118)[0]; lock(k, [p + V((0, .01, .02)), p + V((dx * .4, -.010, -l * .25)), p + V((dx * .9, -.006, -l * .62)), p + V((dx * 1.05, -.004, -l * .86))], [.016, .018, .013, .003], ('lockb', 'lockb2')[int(x * 100) % 2], .6, 8, 12)
        k.T.append(k.T[-1] @ M.Translation((0, .012, z + .150)) @ M.Rotation(-.13, 4, 'Y') @ M.Rotation(.10, 4, 'X'))
        pr = [(.165, -.012), (.172, -.004), (.212, -.006), (.252, .002), (.268, .008), (.270, .016), (.262, .020), (.222, .012), (.184, .016), (.171, .030), (.166, .060), (.157, .100), (.142, .136), (.118, .156), (.085, .154), (.045, .142), (0, .138)]; H = spline([(r, 0, h) for r, h in pr], 44)
        def f(u, v): p = H[round(v * 44)]; a = 2 * pi * u; x, y = cos(a), sin(a); o = max(0, (p.x - .17) / .10); low = p.z < .04; dent = max(0, (p.z - .09) / .06) if not low else 0; return (x * p.x * (1 - .10 * dent * abs(x) * (y < 0)), y * p.x * 1.08, p.z + (o * o * (.085 * x * x * (1.25 if x > 0 else .85) - .020 * max(0, -y)) if low else -.020 * dent * abs(x) ** .5 * 0) + .004 * o * sin(3 * a))
        sheet(k, f, 52, 44, lambda u, v: 'hatg' if v > .2 else 'hatg2', True); cord(k, [f(i / 60, 5 / 16) for i in range(61)], .0032, 'hatg2', 6, 120, False); sheet(k, lambda u, v: (lambda R_, h: (cos(2 * pi * u) * R_, sin(2 * pi * u) * R_ * 1.08, h))(*[(.1660, .026), (.1755, .029), (.1745, .048), (.1720, .066), (.1600, .069)][round(v * 4)]), 48, 4, 'leather', True); cord(k, [(cos(a) * .1755, sin(a) * .1890, .048) for a in [2 * pi * i / 40 for i in range(41)]], .0020, 'gold', 5, 80, False)
        k.box(-.016, .016, -.1960, -.1800, .029, .071, 'gold', .003); k.box(-.009, .009, -.1985, -.1900, .040, .060, 'leather', .002)
        P = spline([(.135, -.110, .045), (.160, -.090, .135), (.200, -.060, .225), (.270, -.025, .300), (.345, .010, .318)], 30); cord(k, P, [.0036, .0030, .0012], 'cork', 6, 30) # an ostrich feather
        for i in range(5, 91):
            t = i / 90; j = min(29, int(t * 30)); p = P[j].lerp(P[j + 1], t * 30 - j); d = (P[j + 1] - P[j]).normalized(); g = d.cross(V((0, -1, .15))).normalized(); w = .056 * sin(pi * min(1, t * .85 + .12)) ** .7
            for e in (-1, 1): l = w * (1.0 if e > 0 else .75) * (1 + .10 * sin(i * 1.3)); lock(k, [p, p + (g * e * .7 + d * .45) * l * .6, p + (g * e * .95 + d * .95) * l + V((0, -.004, -.010))], [.0050, .0066, .0010], 'feather' if e < 0 else 'white', .30, 5, 5)
        [orb(k, (.140 + dx, -.120 + dy, .040 + dz), .0125, 'heart', n=10, m=7) for dx, dy, dz in ((0, 0, 0), (-.018, -.008, .012), (.004, -.010, .022))]; [leaf(k, (.135, -.115, .045), e, (0, -1, 0), .060, .030, 'leafg') for e in ((.5, -.3, -.6), (-.9, -.3, .2))]; k.T.pop()
    s.mouths(); s.lids(); two_hands('linenw', skin, 'linenw', 'gold2', extra=lambda k, side, a, b, c, d: cord_ring(k, c - d * .046, d, .053, .0060, 'gold2'))
def ilse(): # Grandmother Ilse, who never cheats. Hardly ever
    skin, z = 'skin', 1.22; piece('body'); b = Body(.98)
    with Fine() as k:
        b.wear(k, 'brownc'); lo = lambda a: .775 + .010 * sin(a * 3) + .06 * abs(sin(a / 2)); W = lambda a, v, l=0.0: b.at(a, lo(a) + (1.045 - lo(a)) * v, .034 * (1 - v) ** .6 + .016 + .006 * sin(a * 11 + v * 2) * (1 - v) + l)
        sheet(k, lambda u, v: W(.10 + (2 * pi - .20) * u, v), 72, 24, lambda u, v: 'shawl' if int(v * 24) % 6 not in (1, 2) else 'shawl2', False); [cord(k, [W(.10 if e > 0 else -.10, i / 12) for i in range(13)], .0065, 'shawl2', 7, 26) for e in (-1, 1)]
        for r in range(5): m = 44; [cord(k, [W(2 * pi * (i + g) / m, .10 + .17 * r + h, .002) for g, h in ((0, 0), (.25, .05), (.5, 0))], .0032, 'shawl2', 5, 5) for i in range(m)] # knitted
        for i in range(46): # leaves at the hem
            a = 2 * pi * i / 46 + .05; p = W(a, .0); leaf(k, p, V((sin(a) * .25, -cos(a) * .25, -1)), V((sin(a), -cos(a), .2)), .046, .030, pick('shawl', 'leaf2', 'shawl2'), .12)
        for r, h, c in ((.088, 1.056, 'linenw'), (.080, 1.070, 'linenw')): limb(k, [(cos(a) * r, sin(a) * r * .94 + .006, h) for a in [2 * pi * i / 16 for i in range(17)]], .012, c, 10, 32)
        for i in range(26): a = 2 * pi * i / 26; turned_at(k, (cos(a) * .102, sin(a) * .096 + .006, 1.046), [(.0085, 0), (.0110, .002), (.0085, .004)], 'linenw', 0, 9) # lace
        p = b.at(0, .985, .034); turned_at(k, p, [(0, 0), (.022, 0), (.025, .004), (.022, .008), (.017, .007), (0, .007)], 'gold', n=26); turned_at(k, p + V((0, -.006, 0)), [(.015, 0), (.013, .006), (0, .009)], 'capr', n=18); [orb(k, p + V((cos(t) * .0225, -.006, sin(t) * .0225)), .0032, 'gold', n=7, m=5) for t in [2 * pi * i / 12 for i in range(12)]]
    piece('head')
    with Fine() as k:
        s = Face(k, z, skin, nose=1.05, brow='lockg2', iris='irisu', heavy=.10, thick=.85, red=.65, chin=1.05, cheeks=1.06); scalp(k, z, 'lockg2', (.170, .160, .164), .036)
        for e in (-1, 1): # parted in the middle, combed back over the ears
            for i in range(13): t = i / 12; y0 = -.118 + .20 * t; P = [(e * .004, y0, z + .182 - .24 * max(0, -.03 - y0) - .10 * max(0, y0)), (e * .072, y0 - .012 + .02 * t, z + .172 - .10 * abs(y0) - .02 * (1 - t)), (e * (.142 + .012 * t), y0 + .038, z + .112 - .02 * (1 - t)), (e * (.178), y0 * .4 + .060, z + .050), (e * .150, .110 + .03 * t, z + .030 + .05 * t), (e * .060, .172, z + .070 + .05 * t)]; lock(k, P, [.012, .020, .024, .024, .020, .010], ('lockg', 'lockg2', 'lockg')[i % 3], .6, 8, 20)
            for j, (x, l) in enumerate(((.118, .055), (.128, .075))): p = s.S(x, z + .075)[0]; cord(k, [p, p + V((e * .012, -.010, -l * .5)) if e > 0 else V((-p.x, p.y, p.z)) + V((-.012, -.010, -l * .5)), (p if e > 0 else V((-p.x, p.y, p.z))) + V((e * .004, -.004, -l))][1:] and [V((e * abs(p.x), p.y, p.z)), V((e * (abs(p.x) + .014), p.y - .010, p.z - l * .5)), V((e * (abs(p.x) + .006), p.y - .002, p.z - l))], [.0035, .0030, .0006], 'lockg', 5, 10)
            c = V((e * .160, -.006, z - .066)); orb(k, c - V((0, 0, .004)), .0085, 'gold', n=10, m=7); orb(k, c - V((0, .002, .022)), .0100, 'tealc', (1, 1, 1.35), 12, 8)
            [s.line(k, [(e * (.108 + .004 * j), .030 - .012 * j), (e * (.122 + .003 * j), .036 - .018 * j)], [.0016, .0010], mul(skin, .84), m=5) for j in range(3)]; s.line(k, [(e * .036, -.052), (e * .056, -.070), (e * .062, -.092)], [.0008, .0022, .0008], mul(skin, .86))
        [s.line(k, [(-.05, .118 + .014 * j), (0, .122 + .014 * j), (.05, .118 + .014 * j)], [.0006, .0018, .0006], mul(skin, .88)) for j in range(2)]
        c = V((0, .060, z + .232)); orb(k, c, .058, 'lockg2', (1, 1, .85), 18, 11) # the bun
        for i in range(9): a0 = i * .70; lock(k, [c + V((cos(a0 + t * 1.9) * r, sin(a0 + t * 1.9) * r, h)) for t, r, h in ((0, .052, -.034), (.33, .066, -.006), (.66, .054, .026), (1, .018, .050))], [.012, .019, .017, .008], ('lockg', 'lockg2')[i % 2], .6, 8, 14)
        cord(k, [c + V((cos(a) * .060, sin(a) * .060, -.036)) for a in [2 * pi * i / 20 for i in range(21)]], .0085, 'shawl2', 8, 40, False); [(cord(k, [c + V((e * .075, -.030, .040)), c + V((-e * .075, .010, -.012))], .0030, 'timber', 6, 4), orb(k, c + V((e * .078, -.031, .042)), .0085, 'heart', n=10, m=7)) for e in (-1, 1)] # two needles
        for e in (-1, 1): m = s.eyes[e > 0]; Y = m.y - .046; cord(k, [(m.x + cos(a) * .046, Y + .010 * abs(cos(a)) ** 2, m.z - .004 + sin(a) * .044) for a in [2 * pi * i / 28 for i in range(29)]], .0034, 'gold', 8, 56, False); cord(k, [(m.x + e * .045, Y + .010, m.z + .004), (e * .150, -.075, m.z + .010), (e * .176, .0, m.z + .012)], .0028, 'gold', 6, 14)
        m = s.eyes[1]; cord(k, [(-m.x + .046, m.y - .037, m.z), (-.006, m.y - .056, m.z + .010), (.006, m.y - .056, m.z + .010), (m.x - .046, m.y - .037, m.z)], .0032, 'gold', 7, 14)
    s.mouths(False); s.lids(); two_hands('brownc', skin, 'linenw', extra=lambda k, side, a, b, c, d: side > 0 and cord_ring(k, (.2375 + .012, -.452, .772), (.1, -1, -.3), .0118, .0026, 'gold', 14))
def beard(k, s, c, c2, long=.20, wide=1.0, tip=.0, free=.030): # locks from the cheeks and the chin; the mouth stays free
    z = s.z; q = B(9); body(k, [('t', [(e * .148, -.028, z - .020), (e * .136, -.062, z - .080), (e * .080, -.105, z - .140), (0, -.120, z - .165)], [.022, .034, .040, .044], c2) for e in (-1, 1)] + [('e', (0, -.105, z - .15 - long * .30), (.075 * wide, .045, .05 + long * .32), c2)], .009, 5, 3500)
    for r, (h, n, lo) in enumerate(((-.004, 8, .75), (-.050, 14, .80), (-.095, 18, .80), (-.126, 19, .92), (-.150, 15, 1.0))):
        for i in range(n):
            u = -1 + 2 * (i + .5) / n; e = 1 if u > 0 else -1
            if r < 2: x = e * (.150 - .012 * r - .013 * (abs(u) * n % 4)); p = V((x, -.050 - .022 * r - .018 * (abs(u) * n % 4), z + h))
            else:
                x = u * (.135 - .008 * r); p, nn = s.S(x * .92, z + h); p = V((x, p.y - .010, z + h))
                if r == 2 and abs(x) < .052: continue
                if r == 3 and abs(x) < free: p = V((x, p.y - .006, z + h - .004))
            l = long * lo * q.uniform(.88, 1.1) * (1 - .35 * u * u); o = V((x * .10 * wide, -.030, 0)); lock(k, [p + V((0, .014, .010)), p + o * .75 + V((0, 0, -l * .28)), p + o * .8 + V((-x * .10 + .008 * sin(i * 2), .004, -l * .66)), p + V((-x * (.42 + tip), .006, -l)) + V((.010 * sin(i * 3 + r), 0, 0))], [.003, .0160, .0145, .003], (c, c2, c)[(i * 2 + r) % 3], .75, 7, 13)
def tash(k, s, c, c2, w=.098, up=.010): # a moustache
    z = s.z - .062
    for e in (-1, 1):
        for i in range(6): P = [(e * .006, h, l) for h, l in ((0, 0),)]; h = -.007 * i + .010; x = [.004, .030, .064, w - .006 * i]; dz = [.004, -.002, -.018, -.020 + up + .004 * i]; lock(k, [V((e * a, s.S(e * min(a, .075), z + h + d)[0].y - (.012, .022, .018, .010)[j], z + h * .8 + d)) for j, (a, d) in enumerate(zip(x, dz))], [.0075, .0125, .0110, .0020], (c, c2)[i % 2], .8, 8, 14)
def captain(): # the old captain of the river people
    skin, z = 'skin2', 1.245; piece('body'); b = Body(1.05)
    with Fine() as k:
        b.wear(k, 'tealc'); g = lambda a, h, l=.012: b.at(a, h, l)
        sheet(k, lambda u, v: g(-.42 + .92 * u, .56 + .44 * v, .010 + .004 * sin(pi * u)), 14, 18, 'tealc', face=(0, -1, 0)); [cord(k, [g(a, .56 + .44 * i / 12, .013) for i in range(13)], .0042, 'gold', 7, 26) for a in (-.42, .50)]
        for i in range(5): [button(k, g(a, .70 + .062 * i, .014), .0125) for a in (-.26, .34)]
        for e in (-1, 1): # lapels, and gold on the shoulders
            flap(k, (e * .040, -.098, 1.045), (e * .110, -.050, 1.052), g(e * .78, .965, .020), g(e * .22, .930, .022), 'tealc2', .010, 'gold', .0032); sheet(k, lambda u, v: (e * (.098 + .100 * v), -.050 + .100 * u, 1.052 - .030 * v - .040 * v * v + .006 * sin(pi * u)), 6, 6, 'tealc2', face=(0, 0, 1)); cord(k, [(e * .100, -.052, 1.050), (e * .160, -.054, 1.030), (e * .200, -.036, 1.000), (e * .206, 0, .994), (e * .200, .036, 1.000), (e * .160, .054, 1.030), (e * .100, .052, 1.050)], .0050, 'gold', 7, 40); [cord(k, [(e * (.202 + .004 * cos(j)), -.036 + .008 * j, .998), (e * .214, -.038 + .0084 * j, .982), (e * .214, -.038 + .0084 * j, .962)], .0036, 'gold', 6, 6) for j in range(10)]
        limb(k, [(cos(a) * .088, sin(a) * .080 + .004, 1.066) for a in [2 * pi * i / 16 for i in range(17)]], .021, 'capr', 10, 32, 1, .04); limb(k, [(cos(a) * .102, sin(a) * .094 + .010, 1.050) for a in [2 * pi * i / 16 for i in range(17)]], .017, 'tealc2', 10, 32)
        cord(k, [g(-.26, .885, .016), g(-.05, .850, .022), g(.12, .846, .022), g(.34, .885, .016)], .0032, 'gold', 6, 20) # a watch chain
    piece('head')
    with Fine() as k:
        s = Face(k, z, skin, nose=1.18, brow='lockw', iris='irisu', heavy=.06, thick=1.55, wild=.7, red=.50, lash=.7); scalp(k, z, 'lockw2', (.170, .162, .160), .036); q = B(2)
        for i in range(20): a = 1.30 + (2 * pi - 2.6) * i / 19; lock(k, [round_head(z, a, .8, .002), round_head(z, a, 1.0, .014), round_head(z, a, 1.0, .016) - V((0, 0, .06)), round_head(z, a, 1.0, .004) - V((0, 0, .115 + .02 * sin(i * 2)))], [.018, .024, .022, .006], ('lockw', 'lockw2')[i % 2], .65, 8, 12)
        beard(k, s, 'lockw', 'lockw2', .17, 1.1); tash(k, s, 'lockw', 'lockw2'); [s.line(k, [(e * (.108 + .003 * j), .026 - .012 * j), (e * (.124 + .003 * j), .032 - .018 * j)], [.0016, .0010], mul(skin, .80), m=5) for j in range(3) for e in (-1, 1)]
        k.T.append(k.T[-1] @ M.Translation((0, .012, z + .092)) @ M.Rotation(-.06, 4, 'Y') @ M.Rotation(-.05, 4, 'X')); turned(k, [(.166, -.006), (.176, -.004), (.180, .004), (.182, .046), (.178, .052)], 'tealc2', 48); pr = spline([(.176, 0, .046), (.196, 0, .058), (.214, 0, .084), (.208, 0, .110), (.170, 0, .132), (.100, 0, .144), (0, 0, .146)], 24)
        sheet(k, lambda u, v: (lambda p, a: (cos(a) * p.x * (1 + .012 * sin(a * 7) * (1 - v)), sin(a) * p.x * 1.02, p.z + .014 * sin(a) * -1 * (v) + .004 * sin(a * 5) * sin(pi * v)))(pr[round(v * 24)], 2 * pi * u), 56, 24, 'tealc', True); orb(k, (0, -.002, .147), .014, 'tealc2', (1, 1, .6), 14, 8); cord(k, [(cos(a) * .213, sin(a) * .217, .083 - .010 * sin(a)) for a in [2 * pi * i / 40 for i in range(41)]], .0034, 'tealc2', 6, 80, False)
        for g_ in (0, 1, 2): cord(k, [(cos(a) * (.1835 + .003 * cos(a * 36 + g_ * 2.1)), sin(a) * (.1835 + .003 * cos(a * 36 + g_ * 2.1)), .014 + .0036 * sin(a * 36 + g_ * 2.1)) for a in [pi + pi * i / 160 for i in range(161)]], .0036, 'gold', 6, 160)
        sheet(k, lambda u, v: (lambda a: (cos(a) * (.176 + .060 * v * sin(pi * u) ** .6), sin(a) * (.176 + .085 * v * sin(pi * u) ** .5), .004 - .030 * v * sin(pi * u) - .010 * v * v))(pi * 1.14 + pi * .72 * u), 28, 8, 'ebony', face=(0, 0, 1), two=.005); cord(k, [(lambda a, u: (cos(a) * (.176 + .060 * sin(pi * u) ** .6), sin(a) * (.176 + .085 * sin(pi * u) ** .5), .002 - .030 * sin(pi * u) - .010))(pi * 1.14 + pi * .72 * i / 30, i / 30) for i in range(31)], .0050, 'ebony', 8, 60)
        p = V((0, -.200, .066)); [cord(k, [p + V(q_) for q_ in Q_], r, 'gold', 7, 20) for Q_, r in (([(0, 0, .022), (0, -.002, 0), (0, 0, -.024)], .0045), ([(-.016, 0, .012), (.016, 0, .012)], .0036), ([(-.024, .002, -.004), (-.018, 0, -.020), (0, -.001, -.027), (.018, 0, -.020), (.024, .002, -.004)], [.0028, .0044, .0050, .0044, .0028]))]; cord_ring(k, p + V((0, 0, .030)), (0, 1, 0), .0075, .0030, 'gold', 12); k.T.pop()
    s.mouths(False, .003); s.lids(); two_hands('tealc', skin, 'tealc2', 'gold', r=.060, cr=.046, w=1.05, extra=lambda k, side, a, b, c, d: [button(k, c - d * .05 * j + V((side * .020, -.012, .046 + .004 * j)), .008) for j in (1,)] and cord_ring(k, c - d * .045, d, .056, .0034, 'gold'))
def woodchild(): # somebody from the forest, with a hat that is still growing
    skin, z = 'skin', 1.225; piece('body'); b = Body(.93)
    with Fine() as k:
        b.wear(k, 'mossc'); [cord(k, [b.at(a, .60 + .4 * i / 10, .002) for i in range(11)], .0022, 'mossc2', 5, 20) for a in (-.5, .5)]
        for r, (n, h, l, lift) in enumerate(((21, .940, .105, .012), (18, .985, .100, .034), (14, 1.022, .085, .052))): # a collar of real leaves
            for i in range(n): a = 2 * pi * (i + .5 * (r % 2)) / n; p = b.at(a, h, lift); leaf(k, p, V((sin(a) * .40, -cos(a) * .40, -.90)), V((sin(a), -cos(a), .45)), l * F.uniform(.92, 1.08), .062, pick('leafg', 'leaf2', 'leaf', 'moss'), .20)
        limb(k, [(cos(a) * .080, sin(a) * .074 + .006, 1.058) for a in [2 * pi * i / 16 for i in range(17)]], .015, 'mossc2', 9, 28); p = b.at(0, .985, .078); [orb(k, p + V((dx, -.004, dz)), .0155, 'heart', n=14, m=9) for dx, dz in ((-.013, 0), (.013, -.003), (0, -.021))]; [orb(k, p + V((dx - .004, -.0175, dz + .005)), .0028, 'white', n=6, m=4) for dx, dz in ((-.013, 0), (.013, -.003), (0, -.021))]; [leaf(k, p + V((0, 0, .008)), (e, -.3, .5), (0, -1, 0), .042, .024, 'leaf2') for e in (-.9, .9)]
        for e in (-1, 1): cord(k, [b.at(e * .10, .86 - .03 * j, .004) for j in range(2)], .003, 'cork', 6, 4)
    piece('head')
    with Fine() as k:
        s = Face(k, z, skin, nose=.80, chin=.85, cheeks=1.10, iris='irisg', brow='lockb2', thick=.9, red=.75, look=(0, -1, -.10)); scalp(k, z, 'lockb2')
        for i in range(40): a = .98 + (2 * pi - 1.96) * i / 39; l = .150 + .014 * sin(i * 2.3); lock(k, [round_head(z, a, .55, .004), round_head(z, a, .9, .012), round_head(z, a, 1.0, .020) - V((0, 0, l * .45)), round_head(z, a, 1.0, .004) - V((0, 0, l * .9)), round_head(z, a, .92, -.004) - V((0, 0, l * 1.02 + .02))], [.016, .022, .023, .017, .004], ('lockb', 'lockr', 'lockb2')[i % 3], .55, 8, 13)
        for i in range(13): x = -.108 + .018 * i; p = s.S(x, z + .128)[0]; q_ = s.S(x * 1.05, z + .070 - .0 * abs(x))[0]; lock(k, [p + V((0, .012, .02)), p + V((0, -.012, -.006)), (p + q_) / 2 + V((0, -.014, 0)), q_ + V((.006 * sin(i * 2), -.006, .006 + .010 * sin(i * 1.7)))], [.012, .015, .013, .003], ('lockb', 'lockr', 'lockb2')[i % 3], .6, 8, 12)
        for e in (-1, 1): [orb(k, s.S(e * x, z + h, .0002)[0], .0030, mul(skin, .74), (1, .4, 1), 7, 5) for x, h in ((.040, -.030), (.056, -.022), (.070, -.034), (.052, -.044), (.084, -.020))]
        k.T.append(k.T[-1] @ M.Translation((0, .010, z + .134)) @ M.Rotation(-.07, 4, 'Y') @ M.Rotation(.04, 4, 'X')); D = spline([(.290, 0, .004), (.305, 0, .018), (.300, 0, .050), (.268, 0, .108), (.205, 0, .160), (.115, 0, .192), (0, 0, .202)], 26); wob = lambda a: 1 + .022 * sin(a * 3 + .5) + .014 * sin(a * 5)
        top = lambda u, v: (lambda p, a: V((cos(a) * p.x * wob(a), sin(a) * p.x * wob(a), p.z + .010 * sin(a * 2 + 1) * (1 - v))))(D[round(v * 26)], 2 * pi * u); sheet(k, top, 60, 26, lambda u, v: mix('hatcap', 'capr2', .55 * (1 - v) ** 3), True)
        sheet(k, lambda u, v: (lambda a, r: (cos(a) * r * wob(a), sin(a) * r * wob(a), .004 + .030 * (1 - v) ** 1.4 + .007 * cos(u * 2 * pi * 60) * sin(pi * min(1, v * .9 + .1)) + .010 * sin(a * 2 + 1) * v))(2 * pi * u, .130 + .162 * v), 240, 6, lambda u, v: mul('feather', .94 + .08 * cos(u * 2 * pi * 60)), True, face=(0, 0, -1)); cord(k, [top(i / 40, 0) for i in range(41)], .0075, 'feather', 8, 80, False)
        for a, v, r in ((4.55, .30, .034), (5.25, .52, .028), (3.95, .55, .036), (4.95, .78, .026), (5.95, .32, .030), (3.35, .30, .026), (.6, .5, .034), (1.5, .4, .030), (2.4, .55, .036), (4.2, .12, .018), (5.55, .14, .020), (3.0, .75, .022), (.0, .8, .024), (4.72, .10, .014)): # warts
            u = a / 2 / pi; p = top(u, v); n = (p - V((0, 0, -.10))).normalized(); k.T.append(k.T[-1] @ M.Translation(p) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4()); sheet(k, lambda U, W: (lambda q, t: (cos(q) * t * (1 + .10 * sin(q * 3 + a * 5)), sin(q) * t * (1 + .10 * sin(q * 3 + a * 5)), r * .42 * sqrt(max(0, 1 - (t / r) ** 2)) - .003))(2 * pi * U, r * (1 - W)), 18, 6, 'foam', True); k.T.pop()
        p = top(5.05 / 2 / pi, .36); k.T.append(k.T[-1] @ M.Translation(p + V((0, -.004, .004))) @ M.Rotation(.5, 4, 'X') @ M.Rotation(.35, 4, 'Z')) # a snail has moved in
        body(k, [('t', [(-.045, 0, .006), (0, 0, .008), (.036, 0, .010), (.052, 0, .026)], [.005, .011, .012, .010], 'cork')], .0045, 4, 900); [cord(k, [(-.004 + cos(a) * r, e * (.010 - .004 * a / 9), .034 + sin(a) * r) for a, r in [(i * .55, .026 * (1 - i / 20)) for i in range(18)]], [.0095, .008, .004], 'cork' if e < 0 else 'oakw2', 8, 40) for e in (-.7, .7)]; [(cord(k, [(.054, e * .005, .032), (.064, e * .010, .050)], .0018, 'cork', 5, 4), orb(k, (.0645, e * .0102, .0515), .0036, 'ebony', n=7, m=5)) for e in (-1, 1)]; k.T.pop()
        for a in (2.0, 2.3, 6.0): p = top(a / 2 / pi, .62); [leaf(k, p, (cos(t) * .5, sin(t) * .5, 1), (0, -1, 0), .055, .014, 'leaf2', .3) for t in (0, 2, 4)]
        k.T.pop()
    s.mouths(); s.lids(); two_hands('mossc', skin, 'mossc2', r=.052, cr=.041, w=.95, extra=lambda k, side, a, b, c, d: [leaf(k, c - d * .034 + (V(d).orthogonal().normalized() * cos(t) + V(d).cross(V(d).orthogonal().normalized()) * sin(t)) * .046, -d + (V(d).orthogonal().normalized() * cos(t) + V(d).cross(V(d).orthogonal().normalized()) * sin(t)) * .55, V((0, -.3, 1)), .046, .030, pick('leafg', 'leaf2')) for t in [2 * pi * i / 11 for i in range(11)]])
def fur(k, P, r, c='foam', n=90, seed=4): # a thick roll of fur along a line
    n = int(n * 2.6); _fur(k, P, r, c, n, seed)
def _fur(k, P, r, c, n, seed): # a thick roll of fur along a line
    q = B(seed); L = spline(P, 80); limb(k, P, r * .82, c, 10, 40)
    for i in range(n): j = int(i / n * 79); p = L[j]; d = (L[j + 1] - p).normalized(); a = d.orthogonal().normalized(); e = a * cos(i * 2.4) + d.cross(a) * sin(i * 2.4); lock(k, [p + e * r * .66, p + e * r * .98 + d * q.uniform(-.2, .2) * r, p + e * r * 1.05 + d * q.uniform(-.45, .45) * r + V((0, 0, -r * .30))], [r * .22, r * .20, r * .03], (c, 'lockw', 'foam')[i % 3], .8, 5, 4)
def oldmountain(): # the strongest player: he has been snowed in for forty winters, with nothing but dice
    skin, z = 'skin', 1.25; piece('body'); b = Body(1.10)
    with Fine() as k:
        b.wear(k, 'coatb'); sheet(k, lambda u, v: b.at(-.10 + .42 * u, .56 + .46 * v, .010), 8, 16, 'coatb', face=(0, -1, 0)); [cord(k, [b.at(a, .56 + .46 * i / 12, .012) for i in range(13)], .0044, m, 7, 26) for a, m in ((-.10, 'coatb2'), (.32, 'coatb2'))]
        for i in range(4): h = .72 + .075 * i; cord(k, [b.at(-.42, h, .004), b.at(-.22, h + .010, .012), b.at(.02, h, .018), b.at(-.22, h - .010, .012), b.at(-.42, h, .004)], .0036, 'cork', 6, 20); limb(k, [b.at(-.12, h, .022), b.at(.10, h, .024), b.at(.30, h, .022)], [.005, .0105, .005], 'timber', 10, 10) # toggles
        fur(k, [(cos(a) * .118, sin(a) * .108 + .006, 1.052 - .012 * max(0, -sin(a))) for a in [-pi / 2 + .30 + (2 * pi - .60) * i / 14 for i in range(15)]], .040, n=150)
    piece('head')
    with Fine() as k:
        s = Face(k, z, skin, nose=1.30, brow='lockg', iris='irisu', heavy=.13, thick=1.8, wild=1.0, red=.85, lash=.6); scalp(k, z, 'lockg2', (.170, .162, .160), .036)
        for i in range(24): a = 1.22 + (2 * pi - 2.44) * i / 23; lock(k, [round_head(z, a, .8, .002), round_head(z, a, 1.0, .014), round_head(z, a, 1.0, .020) - V((0, 0, .08)), round_head(z, a, 1.0, .012) - V((0, 0, .165 + .03 * sin(i * 2)))], [.018, .024, .022, .006], ('lockg', 'lockg2')[i % 2], .65, 8, 12)
        beard(k, s, 'lockg', 'lockg2', .235, 1.05, .10); tash(k, s, 'lockg', 'lockg2', .110, -.012)
        for e in (-1, 1): # two braids, each of three strands, with a red bead
            for g in range(3): lock(k, [V((e * (.046 + .010 * j / 16) + .0125 * sin(j * 1.05 + g * 2.094), -.168 - .010 * j / 16 + .008 * cos(2 * (j * 1.05 + g * 2.094)), z - .175 - .0125 * j)) for j in range(17)], [.0110, .0118, .0085], ('lockg', 'lockg2', 'lockg')[g], .9, 7, 48)
            p = V((e * .056, -.178, z - .392)); turned(k, [(.007, -.014), (.0165, -.010), (.0190, 0), (.0165, .010), (.007, .014)], 'capr', 16, *p); [turned(k, [(.012, h - .003), (.0145, h), (.012, h + .003)], 'gold', 16, *p) for h in (-.015, .015)]; [lock(k, [p - V((0, 0, .014)), p + V((dx, -.003, -.034)), p + V((dx * 1.5, 0, -.052))], [.007, .008, .001], 'lockg', .8, 6, 6) for dx in (-.008, 0, .008)]
            [s.line(k, [(e * (.108 + .003 * j), .026 - .012 * j), (e * (.126 + .003 * j), .032 - .020 * j)], [.0018, .0010], mul(skin, .80), m=5) for j in range(3)]
        [s.line(k, [(-.05, .112), (0, .116), (.05, .112)], [.0006, .0020, .0006], mul(skin, .86))]
        k.T.append(k.T[-1] @ M.Translation((0, .012, z + .092)) @ M.Rotation(.05, 4, 'Y') @ M.Rotation(-.04, 4, 'X')); D = spline([(.184, 0, .010), (.190, 0, .050), (.184, 0, .100), (.158, 0, .150), (.105, 0, .186), (.045, 0, .202), (0, 0, .204)], 40)
        def knit(u, v): p = D[round(v * 40)]; a = 2 * pi * u; r = p.x + .0045 * abs(sin(a * 22)) * min(1, p.x / .08) + .0022 * sin(v * 40 * pi * .5); return (cos(a) * r, sin(a) * r, p.z + .003 * sin(a * 44))
        def yarn(u, v): j = round(v * 40); i = int(u * 44) % 4; return 'foam' if j in (8, 20) or (9 < j < 19 and abs(j - 14) == (0, 2, 4, 2)[i]) else ('capr' if j % 2 else 'capr2')
        sheet(k, knit, 176, 40, yarn, True); fur(k, [(cos(a) * .184, sin(a) * .184, .012) for a in [2 * pi * i / 20 for i in range(21)]], .032, n=190, seed=7); c = V((0, .004, .232)); orb(k, c, .036, 'lockw2', n=14, m=9); q = B(5)
        for i in range(90): t = math.acos(1 - 2 * (i + .5) / 90); a = 2.4 * i; e = V((cos(a) * sin(t), sin(a) * sin(t), cos(t))); lock(k, [c + e * .026, c + e * .044, c + e * q.uniform(.052, .060) + V((q.uniform(-.006, .006), q.uniform(-.006, .006), -.006))], [.009, .0085, .002], ('lockw', 'foam', 'lockw2')[i % 3], .8, 5, 4)
        k.T.pop()
    s.mouths(False, .003); s.lids()
    def furry(k, side, a, b, c, d): o = d.orthogonal().normalized(); e = d.cross(o); fur(k, [c - d * .018 + (o * cos(t) + e * sin(t)) * .050 for t in [2 * pi * i / 12 for i in range(13)]], .020, n=70, seed=3)
    two_hands('coatb', skin, 'coatb2', r=.063, cr=.047, w=1.08, extra=furry)
# ---- the others in the room
def guest(kind):
    z = 1.22; piece('guest'); skin, shirt, hair = dict(a=('skin3', 'redc', 'lockd'), b=('skin', 'bluec', 'lockg'), c=('skin2', 'yellowc', 'lockd'), d=('skin', 'slatec', 'lockr'))[kind]; up = kind in 'ad'; b = Body(1.06 if kind == 'c' else 1.0)
    with Fine() as k:
        b.wear(k, shirt, .50, nv=22, nu=44); s = Face(k, z, skin, nose=dict(a=1.1, b=.95, c=1.15, d=1.0)[kind], brow='lockg2' if kind == 'b' else hair, heavy=.10 if kind == 'b' else 0, iris='irisu' if kind == 'b' else 'irisb', look=(0, -1, 0)); c2 = {'lockd': 'lockb2', 'lockg': 'lockg2', 'lockr': 'lockb2'}[hair]; scalp(k, z, c2)
        if kind == 'a': # short curls, a green vest
            [orb(k, round_head(z, a, t, .004), .024, tint(hair, .03), n=9, m=6) for i in range(150) for a, t in [(i * 2.4, sqrt((i + .5) / 150) * 1.15)] if abs((a + pi) % (2 * pi) - pi) > .95 or t < .62]; b.wear(k, 'mossc2', .55, 1.02, lambda h: .30 + .3 * max(0, (h - .74) / .28), .011, edge='gold2'); [button(k, b.at(-.36, .72 + .06 * i, .016), .009) for i in range(4)]
        elif kind == 'b': # a neighbour of Ilse's, with a scarf round her hair
            [lock(k, [(e * .004, y0, z + .180 - .25 * max(0, -.03 - y0)), (e * .080, y0 - .01, z + .160 - .1 * abs(y0)), (e * .150, y0 * .7 + .03, z + .095), (e * .178, .050, z + .030), (e * .120, .130, z + .02)], [.012, .022, .025, .024, .010], (hair, c2)[i % 2], .6, 8, 16) for e in (-1, 1) for i, y0 in enumerate((-.112, -.085, -.055, -.02, .02, .06, .10))]; c = V((0, .080, z + .205)); orb(k, c, .062, c2, n=16, m=10); [lock(k, [c + V((cos(a + t * 1.9) * r, sin(a + t * 1.9) * r, h)) for t, r, h in ((0, .054, -.034), (.33, .068, -.004), (.66, .056, .028), (1, .018, .054))], [.012, .020, .018, .008], (hair, c2)[i % 2], .6, 7, 10) for i, a in enumerate([.8 * i for i in range(8)])]
            W = lambda a, v, l=0.0: b.at(a, .80 + .245 * v, .030 * (1 - v) + .014 + .005 * sin(a * 9) * (1 - v) + l); sheet(k, lambda u, v: W(2 * pi * u, v), 56, 16, lambda u, v: 'shawl' if int(v * 16) % 5 else 'linenw', True); [cord(k, [W(a, 0), W(a, 0) + V((sin(a) * .01, -cos(a) * .01, -.05))], [.004, .003], 'shawl2', 5, 4) for a in [2 * pi * i / 50 for i in range(50)]]
        elif kind == 'c': # the innkeeper: a cap, an apron, a moustache
            [lock(k, [round_head(z, a, .8), round_head(z, a, 1.0, .010), round_head(z, a, 1.0, .006) - V((0, 0, .10))], [.018, .024, .008], (hair, c2)[i % 2], .65, 7, 8) for i, a in enumerate([1.25 + (2 * pi - 2.5) * i / 21 for i in range(22)])]; turned(k, [(.166, .060), (.176, .062), (.178, .100), (.172, .104)], 'linenw', 44, 0, .010, z); D = spline([(.172, 0, .100), (.205, 0, .125), (.205, 0, .165), (.150, 0, .205), (0, 0, .215)], 18); sheet(k, lambda u, v: (lambda p, a: (cos(a) * p.x * (1 + .035 * sin(a * 11) * (1 - v)), .010 + sin(a) * p.x * (1 + .035 * sin(a * 11) * (1 - v)), z + p.z))(D[round(v * 18)], 2 * pi * u), 66, 18, 'linenw', True)
            tash(k, s, 'lockd', 'lockb2', .085, .022); sheet(k, lambda u, v: b.at(-.85 + 1.7 * u, .50 + .50 * v, .010), 18, 14, 'apron', face=(0, -1, 0)); cord(k, [b.at(-.85 + 1.7 * i / 10, 1.0, .011) for i in range(11)], .005, 'capr', 6, 20)
        else: # a red cap, and hair that is too long
            [lock(k, [round_head(z, a, .7), round_head(z, a, 1.0, .012), round_head(z, a, 1.0, .018) - V((0, 0, .09)), round_head(z, a, 1.0, .010) - V((0, 0, .175 + .02 * sin(i * 2)))], [.018, .025, .023, .006], (hair, c2)[i % 2], .6, 8, 12) for i, a in enumerate([1.0 + (2 * pi - 2.0) * i / 27 for i in range(28)])]; D = spline([(.176, 0, .030), (.182, 0, .070), (.172, 0, .125), (.118, 0, .178), (0, 0, .196)], 26); sheet(k, lambda u, v: (lambda p, a: (cos(a) * (p.x + .004 * abs(sin(a * 20)) * min(1, p.x / .08)), .012 + sin(a) * (p.x + .004 * abs(sin(a * 20)) * min(1, p.x / .08)), z + p.z + .002 * sin(v * 80)))(D[round(v * 26)], 2 * pi * u), 120, 26, lambda u, v: 'capr' if round(v * 26) % 2 else 'capr2', True); limb(k, [(cos(a) * .182, .012 + sin(a) * .182, z + .038) for a in [2 * pi * i / 24 for i in range(25)]], .021, 'foam', 10, 60, 1, .05); cord(k, [b.at(1.2, 1.0, .010), b.at(.6, .90, .012), b.at(0, .80, .012), b.at(-.6, .70, .012)], .010, 'leather', 7, 20)
        limb(k, [(cos(a) * .082, sin(a) * .076 + .006, 1.064) for a in [2 * pi * i / 16 for i in range(17)]], .017, 'linenw', 9, 28)
        if kind == 'b': s.shut(k, z - .094, .042, .018, mix(skin, 'lipc', .42))
        else: # the same laugh as the players
            s.mouths()
        k.ao = 1.0; leg = dict(a='trous', b='bluec', c='trous', d='trous2')[kind]; 
        for e in (-1, 1):
            limb(k, [(e * .080, .02, .53), (e * .100, -.14, .535), (e * .112, -.29, .515), (e * .114, -.325, .44), (e * .112, -.315, .28), (e * .112, -.305, .14)], [.085, .080, .070, .066, .054, .050], leg, 16, 26, 1, .05); body(k, [('t', [(e * .112, -.300, .22), (e * .112, -.300, .06)], [.054, .050], 'leather2'), ('t', [(e * .112, -.300, .042), (e * .114, -.36, .038), (e * .116, -.42, .032)], [.044, .044, .036], 'leather2')], .010, 4, 1100); cord_ring(k, (e * .112, -.300, .225), (0, 0, 1), .056, .010, 'leather', 14)
        if kind == 'b': sheet(k, lambda u, v: (sin(2 * pi * u) * (.17 + .09 * v + .010 * sin(u * 60) * v), -.02 - .22 * v - cos(2 * pi * u) * (.13 + .10 * v), .60 - .46 * v ** 1.4 + .02 * cos(2 * pi * u) * v), 60, 12, 'bluec', True)
        a_, b_, c_, d_ = arm(k, -1, shirt, skin, to=(-.165, -.335, .806), el=(-.275, -.14, .84)); cuffs(k, c_, d_, .044, 'linenw'); hand(k, (-.150, -.372, .790), .30, skin, -1); limb(k, [c_ - d_ * .01, c_ + d_ * .056], [.030, .027], skin, 12, 4)
        if up: a_, b_, c_, d_ = arm(k, 1, shirt, skin, to=(.235, -.235, 1.085), el=(.300, -.115, .930)); cuffs(k, c_, d_, .044, 'linenw'); limb(k, [c_ - d_ * .01, c_ + d_ * .060], [.030, .027], skin, 12, 4); hand(k, (.228, -.252, 1.150), -.2, skin, 1, True); mug(k, .150, -.315, 1.095, 1, .10, seed=7)
        else: a_, b_, c_, d_ = arm(k, 1, shirt, skin, to=(.165, -.335, .806), el=(.275, -.14, .84)); cuffs(k, c_, d_, .044, 'linenw'); hand(k, (.150, -.372, .790), -.30, skin, 1); limb(k, [c_ - d_ * .01, c_ + d_ * .056], [.030, .027], skin, 12, 4)
    # of the four mouths only the laugh stays
    names = [n for n, _ in PIECE]
    if 'calm' in names: lo = PIECE[names.index('calm')][1]; hi = len(CUR) - 1; [bpy.data.objects.remove(o) for o in CUR[lo:hi]]; del CUR[lo:hi]
    PIECE.clear(); PIECE.append((f'guest_{kind}', 0))
PEOPLE.update(fiddler=fiddler, ilse=ilse, captain=captain, woodchild=woodchild, oldmountain=oldmountain, **{f'guest_{q}': (lambda q=q: guest(q)) for q in 'abcd'})
PARTS = dict(room=room, table=table, die=die, token=token, fiddle=fiddle, coin=coin, acorn=acorn)
if __name__ == '__main__':
    import time; out, only = sys.argv[1], (sys.argv[2].split(',') if len(sys.argv) > 2 else list(PARTS) + list(PEOPLE)); bpy.ops.wm.read_factory_settings(use_empty=True); fine._pal(); t0 = time.time()
    for n in only:
        begin(); PIECE.clear(); shift.m = 0; kit.R.seed(5); F.seed(3); fine.GROUND[0] = n in ('room', 'table'); (PARTS.get(n) or PEOPLE[n])(); bpy.context.view_layer.update(); all_ = list(CUR); cuts = PIECE[:] if n in PEOPLE else [(n, 0)]; made = []; print('drawn', n, round(time.time() - t0), flush=True)
        for i, (name, a) in enumerate(cuts): CUR[:] = all_[a:cuts[i + 1][1] if i + 1 < len(cuts) else len(all_)]; [setattr(o, 'hide_render', o not in CUR) for o in bpy.data.objects]; made.append(kit.join(name))
        print('made', n, sum(len(p.vertices) - 2 for o in made for p in o.data.polygons), round(time.time() - t0), flush=True); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in made]; bpy.ops.export_scene.gltf(filepath=f'{out}/t_{n}.glb', export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True); [bpy.data.objects.remove(o) for o in made]
