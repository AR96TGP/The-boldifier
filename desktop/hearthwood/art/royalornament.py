# The decorations of the kingdom at the level of the palace, each one drawn by hand. python royalornament.py part parts [folder] [names]   writes d_*.glb, and d_lamp.glb for the kingdom's main streets
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from royalparts import *; import royalparts, royal, fine, ornament; from ornament import foot, pedestal, ribbon, flower_, ivytrail, statue, smallstones, E, Z
paint(topi=('#5E9A45', 'leaf'), topi2=('#73AE52', 'leaf2'), lionst3=('#CCC1B1', 'pale2'), dark=('#3A3F4A', 'iron'), glowc=('#FFD27A', 'glow'))
SH = [(-.5, .5), (.5, .5), (.5, -.12), (.36, -.32), (0, -.55), (-.36, -.32), (-.5, -.12)] # a shield
def shield(k, o, s, n=(0, -1, 0), field='crest', edge='gold2', u=(1, 0, 0), deep=.014): # a moulded edge, a field, a small golden lion's head of three balls
    o, n, u = V(o), V(n).normalized(), V(u); w = n.cross(u) if n.cross(u).z > 0 else u.cross(n); g = lambda f, d: [o + u * x * s * f + w * y * s * 1.12 * f + n * d for x, y in SH]; A, B_, C_, D_ = g(1, 0), g(1.0, deep * .7), g(.88, deep), g(.82, deep * .55); m = len(SH)
    for i in range(m):
        j = (i + 1) % m; e = (A[i] + A[j]) / 2 - o; e -= n * e.dot(n); k.poly([A[i], A[j], B_[j], B_[i]], e, edge); k.poly([B_[i], B_[j], C_[j], C_[i]], e.normalized() + n, edge); k.poly([C_[i], C_[j], D_[j], D_[i]], n - e.normalized() * .6, edge)
    k.poly(D_, n, field); c = o + n * deep * .7; k.ball(*(c + w * s * .06), s * .17, 'gold', 9, .9); [k.ball(*(c + u * q * s * .24 + w * s * .30), s * .075, 'gold', 7) for q in (-1, 0, 1)]; k.ball(*(c - w * s * .26), s * .07, 'gold', 7)
def royalbanner(k): # a tall pole, a golden cloth with the blue crest that hangs in folds
    z = pedestal(k, .085, .02, 'wall', 'wall3'); k.lathe(0, 0, [(.040, z - .01), (.040, z + .015), (.026, z + .030), (.021, z + .05), (.018, .55), (.028, .56), (.030, .575), (.018, .59), (.016, 1.04), (.026, 1.05), (.028, 1.07), (.012, 1.085)], 'pale', 14); k.finial(0, 0, 1.09, 1.5)
    k.pipe([(-.175, -.036, 1.02), (.175, -.036, 1.02)], .0095, 'oak', 9); [k.ball(q * .182, -.036, 1.02, .018, 'gold', 11) for q in (-1, 1)]; [k.pipe([(0, -.012, 1.02), (0, -.036, 1.02)], .012, 'gold2', 8)]
    n, m = 20, 16; bot = lambda x: .50 - .085 * (1 - abs(abs(x) * 2 - 1)) + .02 * abs(x)
    def P(i, j): x = -1 + 2 * i / n; t = j / m; return V((x * .150 * (1 - .05 * sin(pi * t)), -.046 - .013 * sin(x * 7 + t * 2.0) * t - .018 * sin(pi * t), 1.012 - (1.012 - bot(x)) * t))
    G = [[P(i, j) for i in range(n + 1)] for j in range(m + 1)]; old = k.ao; k.ao = .4
    N = lambda i, j: (G[j][min(n, i + 1)] - G[j][max(0, i - 1)]).cross(G[min(m, j + 1)][i] - G[max(0, j - 1)][i]).normalized()
    for j in range(m):
        for i in range(n):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; ns = [N(*a) for a in q]; ns = [v if v.y < 0 else -v for v in ns]; c = 'crest' if i in (0, n - 1) or j == m - 1 else 'banner'
            k.poly([G[b][a] for a, b in q], ns, c); k.poly([G[b][a] + V((0, .004, 0)) for a, b in q], [-v for v in ns], mul(col(c), .8))
    k.ao = old; k.pipe([G[m][i] + V((0, 0, -.004)) for i in range(n + 1)], .0052, 'gold', 6); [k.ball(*(G[m][i] + V((0, 0, -.020))), .012, 'gold', 8) for i in (5, 15)]; shield(k, (0, -.082, .80), .125, deep=.012); ivytrail(k, 0, -.09, z - .01, .06, -1.6)
def lion(k): # sitting, very proud, with a shield and a big round mane
    z = pedestal(k, .16, .10, 'wall', 'wall3'); a, b, c = 'lionst', 'lionst2', 'lionst3'; h = .385; T = [(.02, .15, .03), (.13, .16, .028), (.185, .07, .03), (.165, -.02, .032), (.150, -.05, .05)]
    P = [('e', (0, .065, .105), (.098, .108, .108), a), ('e', (0, .005, .19), (.084, .082, .115), a), ('e', (0, -.035, .235), (.070, .055, .080), a), ('e', (0, .0, .32), (.075, .07, .07), a), ('t', T, [.017, .015, .015, .017, .010], a), ('e', T[4], (.026, .026, .034), b)]
    for s in (-1, 1): P += [('e', (s * .085, .06, .070), (.046, .085, .068), a), ('t', [(s * .095, .02, .022), (s * .092, -.075, .020)], [.026, .024], a), ('t', [(s * .055, -.045, .22), (s * .054, -.085, .12), (s * .054, -.092, .03)], [.034, .024, .024], a), ('e', (s * .054, -.110, .018), (.030, .036, .020), a)]
    statue(k, z, a, P, .0065, 5, 4200); H = z + h
    statue(k, H, a, [('e', (0, -.055, 0), (.062, .060, .068), a), ('e', (0, -.112, -.024), (.034, .034, .026), a), ('e', (0, -.108, -.050), (.022, .024, .014), a), ('t', [(0, -.095, .030), (0, -.140, -.004)], [.018, .015], a)] + [q for s in (-1, 1) for q in (('e', (s * .020, -.128, -.026), (.020, .020, .017), a), ('t', [(s * .015, -.106, .038), (s * .046, -.092, .034)], [.011, .009], a), ('e', (s * .058, -.030, .074), (.020, .012, .022), a))], .0048, 4, 2600)
    k.pipe([(-.010, -.151, H + .001), (.010, -.151, H + .001), (0, -.155, H - .011)], [.007, .007, .004], 'dark', 7); [k.ball(s * .029, -.108, H + .020, .0088, 'dark', 9) for s in (-1, 1)]; k.pipe([(-.022, -.140, H - .043), (0, -.146, H - .036), (.022, -.140, H - .043)], .0026, 'dark', 5)
    for ring_, (r, y, n, L) in enumerate(((.066, -.070, 13, .070), (.078, -.040, 15, .085), (.080, -.005, 15, .100), (.070, .032, 13, .105))): # the mane: curls in four rings
        for i in range(n):
            t = 2 * pi * (i + .5 * (ring_ % 2)) / n; d = E(t); d = V((d.x, 0, d.y)); p = V((0, y, H)) + d * r; w = V((-d.z, 0, d.x)); down = V((0, .012, -.022 if d.z < .3 else -.004)); q = L * (1.12 if d.z < -.2 else .82)
            k.pipe([p, p + d * q * .42 + w * .010 + down * .3, p + d * q * .78 + w * .002 + down, p + d * q * .95 - w * .014 + down * 1.5], [.021, .024, .016, .002], (a, c, b)[(i + ring_) % 3], 7)
    k.lathe(0, -.012, [(.050, H + .098), (.054, H + .104), (.052, H + .122), (.056, H + .128)], 'gold', 16); [k.pipe([V((0, -.012, H + .126)) + E(t) * .052, V((0, -.012, H + .160)) + E(t) * .060], [.010, .002], 'gold', 6) for t in [k_ * pi / 4 for k_ in range(8)]]; [k.ball(.062 * cos(t), -.012 + .062 * sin(t), H + .164, .007, 'gold', 7) for t in [k_ * pi / 4 for k_ in range(8)]]
    shield(k, (0, -.128, z + .125), .125, (0, -1, .12)); ivytrail(k, .15, -.12, z - .01, .10, -.6)
def knight(k): # an old suit of armour that nobody dares to move
    z = pedestal(k, .125, .03, 'wall', 'wall3'); a, b = 'steel', 'steel2'
    for s in (-1, 1):
        k.pipe([(s * .038, .004, z + .02), (s * .040, .002, z + .055), (s * .040, .006, z + .10)], [.024, .029, .024], a, 14); k.ball(s * .040, -.006, z + .108, .029, b, 13, .95); k.lathe(s * .040, .002, [(.030, z + .100), (.034, z + .106), (.034, z + .112), (.028, z + .116)], 'gold2', 14); k.pipe([(s * .040, .002, z + .118), (s * .037, .0, z + .20)], [.029, .040], a, 14)
        [k.pipe([(s * .040, -.004 - i * .019, z + .016 - i * .002), (s * .040, -.022 - i * .019, z + .013 - i * .002)], [.027 - i * .005, .024 - i * .006], (a, b)[i % 2], 11) for i in range(4)] # shoes of small plates
    for i in range(3): k.lathe(0, 0, [(.070 + .007 * i, z + .240 - i * .024), (.079 + .007 * i, z + .216 - i * .024), (.076 + .007 * i, z + .213 - i * .024)], (b, a, b)[i], 20)
    k.lathe(0, 0, [(.066, z + .235), (.064, z + .250), (.076, z + .285), (.088, z + .325), (.084, z + .362), (.052, z + .392), (.034, z + .400)], a, 22); k.lathe(0, 0, [(.066, z + .238), (.073, z + .242), (.073, z + .254), (.066, z + .258)], 'oak', 20); k.box(-.013, .013, .068, .080, z + .235, z + .261, 'gold', .004)
    k.pipe([(0, -.074, z + .27), (0, -.092, z + .32), (0, -.080, z + .362)], [.003, .005, .003], 'gold2', 6); shield(k, (0, -.091, z + .33), .040, deep=.006)
    for s in (-1, 1):
        for i in range(3): k.ball(s * (.100 + .010 * i), 0, z + .366 - i * .020, .044 - .004 * i, (b, a, b)[i], 14, .72)
        k.pipe([(s * .112, -.002, z + .34), (s * .122, -.012, z + .275)], [.025, .023], a, 12); k.ball(s * .122, -.012, z + .270, .026, b, 12); hand = (s * .105, -.090, z + .245) if s > 0 else (-.085, -.085, z + .235); k.pipe([(s * .122, -.014, z + .266), hand], [.022, .026], a, 12); k.ball(*hand, .026, b, 12, .9); [k.pipe([V(hand) + V((-.012, -.018, .012 - i * .010)), V(hand) + V((.014, -.022, .012 - i * .010))], .0068, a, 6) for i in range(4)]
    h = z + .455; k.lathe(0, 0, [(.040, z + .396), (.050, z + .402), (.046, z + .412), (.054, h - .020), (.060, h + .010), (.055, h + .040), (.034, h + .066), (.0, h + .076)], a, 22) # the helmet, a visor that comes to a point
    k.pipe([(0, -.060, h + .046), (0, -.030, h + .072), (0, .02, h + .078), (0, .056, h + .040)], .0055, 'gold2', 7)
    V0 = [(-1.15, -.05), (-.62, .55), (0, 1.0), (.62, .55), (1.15, -.05)]; F_ = lambda t, z_, f: V((sin(t * .98) * .062 * f, -cos(t * .98) * (.062 + .022 * (1 - abs(t) / 1.15)) * f, h + z_))
    for (t0, _), (t1, _) in zip(V0, V0[1:]):
        for z0, z1, f0, f1, c in ((-.034, -.006, .94, 1.10, b), (-.006, .010, 1.10, 1.06, a), (.020, .036, 1.05, .98, a)): q = [F_(t0, z0, f0), F_(t1, z0, f0), F_(t1, z1, f1), F_(t0, z1, f1)]; mid = sum(q, V((0, 0, 0))) / 4; k.poly(q, V((mid.x, mid.y, 0)), c)
        q = [F_(t0, .009, .98), F_(t1, .009, .98), F_(t1, .021, .98), F_(t0, .021, .98)]; k.poly(q, V((q[0].x + q[1].x, q[0].y + q[1].y, 0)), 'dark')
    [k.ball(s * .0605, -.004, h + .014, .011, 'gold', 9) for s in (-1, 1)]; [k.pipe([F_(t, -.028, .985), F_(t, -.014, 1.055)], .0024, 'dark', 4) for t in (-.5, -.25, .25, .5)]
    for j in range(-2, 3): p = V((j * .006, .012, h + .074)); k.pipe([p, p + V((j * .010, .020, .055 - abs(j) * .006)), p + V((j * .018, .070, .050 - abs(j) * .012)), p + V((j * .022, .105, -.005 - abs(j) * .012))], [.008, .017, .016, .002], ('crest', 'banner')[j % 2], 7)
    x, y = .110, -.108; k.pipe([(x, y, z), (x, y, z + .60)], .0095, 'oak', 9); k.lathe(x, y, [(.010, z + .575), (.017, z + .585), (.017, z + .600), (.010, z + .612)], 'gold2', 11); k.lathe(x, y, [(.006, z + .610), (.021, z + .640), (.0, z + .735)], a, 4, .002)
    for q, m in ((-1, 1), (1, -1)): B0 = [V((x + q * .008, y, z + .600)), V((x + q * .060, y, z + .645)), V((x + q * .066, y, z + .600)), V((x + q * .055, y, z + .560)), V((x + q * .008, y, z + .580))]; [k.poly([p + V((0, s * (.007 if i in (0, 4) else .001), 0)) for i, p in enumerate(B0)], V((0, s, 0)), b) for s in (-1, 1)]
    shield(k, (-.088, -.116, z + .20), .145, (-.15, -1, .06)); ivytrail(k, -.10, .02, z - .005, .05, 3.0)
def roses_(k, p, s=1.0, i=0, q=R): # one full rose with leaves
    c = ('rose', 'white', 'heart')[i % 3]; p = V(p); d = V((p.x * .2, -1 if p.y < 0 else 1, .35)).normalized(); u = d.cross(Z).normalized(); w = u.cross(d)
    for r, n, l, f in ((.022, 6, .0, 1.0), (.015, 5, .006, 1.06), (.007, 3, .011, 1.12)):
        for j in range(n): t = 2 * pi * j / n + r * 90; e = u * cos(t) + w * sin(t); g = d.cross(e); o = p + d * l * s; k.poly([o + e * r * .15 * s, o + (e * r - g * r * .75) * s * .8 + d * .002, o + e * r * 1.25 * s + d * .006 * s, o + (e * r + g * r * .75) * s * .8 + d * .002], [d - e * .3, d - g * .5, d + e * .3, d + g * .5], mul(col(c), f * .92))
    k.ball(*(p + d * .012 * s), .0055 * s, mul(col(c), 1.06), 7)
def rosegate(k): # a pointed arch full of roses
    for s in (-1, 1):
        k.lathe(s * .30, 0, [(.076, 0), (.076, .045), (.066, .060), (.058, .070), (.050, .085), (.045, .095), (.045, .20), (.045, .33), (.045, .46), (.045, .505), (.052, .512), (.056, .525), (.064, .540), (.064, .562), (.052, .572)], 'pale', 4, .007); royal.tip(k, s * .30, 0, .575, .080, .20, 'crest', down=.02)
        with k.at(s * .30, -.0452, 0, 0): [k.sweep([(-.022, .13), (-.022, .40), (0, .45), (.022, .40), (.022, .13)], [(-.004, -.004), (-.004, .006), (.004, .006), (.004, -.004)], 'pale2')]
    A = [(q * (.62 * cos(t) - .345), .545 + .62 * .86 * sin(t)) for q, l in ((1, range(13)), (-1, range(11, -1, -1))) for t in [i / 12 * .981 for i in l]] # out of two circles
    k.sweep(A, [(-.030, -.036), (-.030, .036), (-.018, .046), (-.006, .034), (.012, .034), (.022, .044), (.034, .030), (.034, -.030), (.022, -.044), (.012, -.034), (-.006, -.034), (-.018, -.046)], 'pale', tube=True); top = max(z for _, z in A); k.finial(0, 0, top + .030, 1.8)
    with k.at(0, -.040, 0, 0): shield(k, (0, .0, top - .020), .085, (0, 1, 0), u=(1, 0, 0)) if False else None
    shield(k, (0, -.046, top - .012), .085); r = B(5); L = lambda t, s: V((s * .30, 0, .06 + t / .55 * .48)) if t < .55 else V((s * (.62 * cos((t - .55) / .45 * .90) - .345), 0, .545 + .62 * .86 * sin((t - .55) / .45 * .90)))
    for s in (-1, 1):
        for w in (0, 1): k.pipe([L(i / 24, s) + V((.050 * cos(i * .95 + w * pi) * (1 if i < 23 else .6), .054 * sin(i * .95 + w * pi), 0)) for i in range(25)], [.0085 - .00022 * i for i in range(25)], 'oakm', 6)
        for i in range(46):
            t = i / 46 * .97; p = L(t, s); a = r.uniform(0, 6.3); y = r.choice((-1, -1, 1)) * r.uniform(.040, .058); q = p + V((.055 * cos(a), y, r.uniform(-.015, .015))); k.leafy(tuple(q * 1.0), .030, 9, ('leafg', 'topi', 'ivy2'), .027)
            if i % 2 == 0: roses_(k, q + V((0, .014 * (1 if y > 0 else -1), .006)), r.uniform(1.1, 1.55), r.randint(0, 5))
        bush_(k, s * .37, -.03, .05, .055, n=40); [roses_(k, (s * .37 + r.uniform(-.045, .045), -.085, .05 + r.uniform(-.02, .045)), .95, j) for j in range(4)]
def royalfountain(k):
    t8 = [pi / 8 + i * pi / 4 for i in range(8)]; k.lathe(0, 0, [(.47, 0), (.47, .028), (.455, .040)], 'pale2', 8, .006); k.poly([V((.455 * cos(t), .455 * sin(t), .040)) for t in t8], Z, 'pale2')
    k.lathe(0, 0, [(.415, .038), (.415, .055), (.395, .070), (.392, .125), (.405, .135)], 'wall', 8, .006); k.lathe(0, 0, [(.402, .132), (.425, .142), (.432, .158), (.420, .174), (.372, .176), (.360, .166), (.358, .09)], 'pale', 8, .005); k.poly([V((.365 * cos(t), .365 * sin(t), .135)) for t in t8], Z, 'waterc')
    for i, t in enumerate(t8): # posts on the corners, a shield or a flower between them
        x, y = .400 * cos(t), .400 * sin(t); k.lathe(x, y, [(.034, .038), (.034, .060), (.027, .070), (.027, .165), (.036, .178), (.036, .196), (.022, .204)], 'pale', 12); k.ball(x, y, .222, .021, 'gold', 11); u = t + pi / 8; m = E(u) * .366
        if i % 2: shield(k, tuple(m + Z * .098), .070, tuple(E(u)), u=tuple(E(u + pi / 2)))
        else: [k.ball(*(m + E(u + pi / 2) * .016 * cos(a) + Z * (.098 + .016 * sin(a))), .0105, 'pale', 7) for a in [j * 2 * pi / 6 for j in range(6)]]; k.ball(*(m + E(u) * .004 + Z * .098), .0095, 'gold', 7)
    k.lathe(0, 0, [(.105, .09), (.105, .150), (.078, .170), (.052, .185), (.044, .215), (.060, .245), (.064, .262), (.046, .285), (.038, .310), (.060, .328), (.130, .345), (.200, .372), (.222, .392), (.228, .404), (.214, .410), (.196, .400)], 'pale', 28); [k.pipe([E(a) * .062 + Z * .325, E(a) * .13 + Z * .341, E(a) * .205 + Z * .376], [.009, .012, .005], 'pale2', 6) for a in [i * pi / 8 for i in range(16)]]
    k.poly([E(i * pi / 14) * .205 + Z * .400 for i in range(28)], Z, 'waterc'); k.lathe(0, 0, [(.050, .39), (.050, .42), (.034, .435), (.028, .47), (.040, .500), (.042, .515), (.030, .535), (.030, .548), (.064, .562), (.098, .582), (.104, .594), (.094, .598), (.086, .590)], 'pale', 22); k.poly([E(i * pi / 9) * .092 + Z * .590 for i in range(18)], Z, 'waterc')
    k.lathe(0, 0, [(.026, .585), (.026, .612), (.018, .622), (.018, .640), (.028, .650)], 'gold2', 12); k.lathe(0, 0, [(.026, .648), (.032, .656), (.032, .664)], 'gold', 12); [k.pipe([E(a) * .029 + Z * .660, E(a) * .036 + Z * .690], [.007, .0015], 'gold', 5) for a in [i * pi / 3 for i in range(6)]]; k.ball(0, 0, .685, .018, 'crest', 10)
    for i in range(16): # the water falls in fine bows, from both bowls
        a = i * pi / 8; k.pipe([E(a) * (.224 + .085 * t) + Z * (.408 + .035 * t - .300 * t * t) for t in [j / 7 for j in range(8)]], [.0075, .0070, .0065, .006, .0055, .0055, .006, .007], 'white', 6)
        if i % 2: k.pipe([E(a) * (.101 + .066 * t) + Z * (.596 + .030 * t - .222 * t * t) for t in [j / 6 for j in range(7)]], [.0055, .005, .005, .0045, .0045, .0045, .005], 'white', 5)
        for r, z in ((.309, .137), (.168, .402)):
            if r > .2 or i % 2: k.lathe(*(E(a) * r).xy, [(.017, z), (.014, z + .004), (.0, z + .003)], 'white', 9)
def balustrade(k):
    k.sweep([(-.5, .0), (.5, .0)], [(0, -.056), (.030, -.056), (.036, -.048), (.058, -.040), (.058, .040), (.036, .048), (.030, .056), (0, .056)], 'pale2', tube=True)
    for i in range(8):
        x = -.5 + .165 + i * .1125; k.lathe(x, 0, [(.021, .054), (.021, .066), (.012, .074), (.017, .092), (.023, .112), (.021, .130), (.012, .158), (.011, .172), (.017, .180), (.011, .188), (.020, .200), (.020, .214)], 'pale', 14)
    k.sweep([(-.5, .212), (.5, .212)], [(0, -.036), (.006, -.046), (.024, -.052), (.036, -.042), (.040, -.020), (.040, .020), (.036, .042), (.024, .052), (.006, .046), (0, .036)], 'pale', tube=True)
    k.lathe(-.42, 0, [(.066, 0), (.066, .040), (.056, .052), (.050, .062), (.050, .13), (.050, .20), (.050, .255), (.058, .264), (.068, .276), (.068, .294), (.052, .304), (.030, .308)], 'pale', 4, .007); [shield(k, (-.42, s * .0505, .160), .060, (0, s, 0), deep=.008) for s in (-1, 1)]; k.lathe(-.42, 0, [(.030, .304), (.018, .314), (.020, .322)], 'gold2', 12); k.ball(-.42, 0, .352, .036, 'gold', 16)
def cage(k, x, z, s=1.0): # a lantern with six panes under a pointed cap; z is its foot
    k.lathe(x, 0, [(.010 * s, z - .030 * s), (.016 * s, z - .020 * s), (.034 * s, z - .008 * s), (.038 * s, z), (.032 * s, z + .008 * s)], 'gold2', 6, .002); k.lathe(x, 0, [(.029 * s, z + .006 * s), (.045 * s, z + .100 * s)], 'glowc', 6, .001)
    T = [E(pi / 3 * i + pi / 6) for i in range(6)]; [k.pipe([V((x, 0, z)) + e * .036 * s, V((x, 0, z + .104 * s)) + e * .053 * s], .0034 * s, 'dark', 5) for e in T]; [k.pipe([V((x, 0, z + q * s)) + T[i] * r * s, V((x, 0, z + q * s)) + T[(i + 1) % 6] * r * s], .0026 * s, 'dark', 4) for i in range(6) for q, r in ((.066, .0465), (.004, .037))]
    k.lathe(x, 0, [(.048 * s, z + .100 * s), (.062 * s, z + .104 * s), (.062 * s, z + .114 * s), (.040 * s, z + .140 * s), (.020 * s, z + .175 * s), (.008 * s, z + .195 * s)], 'crest', 6, .002); [k.pipe([V((x, 0, z + .116 * s)) + e * .062 * s, V((x, 0, z + .142 * s)) + e * .041 * s, V((x, 0, z + .192 * s)) + e * .009 * s], .003 * s, 'gold2', 4) for e in T]; k.finial(x, 0, z + .190 * s, .75 * s)
def shaft(k, z1): k.lathe(0, 0, [(.090, 0), (.090, .030), (.078, .040)], 'wall3', 8, .005); k.lathe(0, 0, [(.066, .036), (.066, .060), (.050, .075), (.040, .095), (.030, .125), (.026, .150), (.034, .158), (.034, .170), (.022, .182), (.019, .26), (.018, .36), (.017, .46), (.016, z1 - .05), (.024, z1 - .040), (.026, z1 - .026), (.014, z1 - .012), (.014, z1)], 'pale', 14); [k.pipe([E(a) * .062 + Z * .062, E(a) * .040 + Z * .100, E(a) * .026 + Z * .15], [.008, .009, .003], 'pale2', 6) for a in [i * pi / 3 for i in range(6)]]
def royallamp(k): # three lights on one pole
    shaft(k, .80); cage(k, 0, .82, 1.0); k.lathe(0, 0, [(.017, .555), (.030, .565), (.030, .585), (.017, .595)], 'gold2', 14)
    for s in (-1, 1): k.pipe([(s * .015, 0, .575), (s * .06, 0, .530), (s * .125, 0, .530), (s * .168, 0, .575), (s * .17, 0, .625)], [.0095, .0090, .0085, .0085, .0090], 'pale', 9); k.pipe([(s * .045, 0, .542), (s * .075, 0, .580), (s * .108, 0, .575), (s * .100, 0, .553), (s * .086, 0, .560)], [.006, .006, .005, .004, .003], 'gold2', 6); cage(k, s * .17, .655, .92)
    flower_ and [flower_(k, E(a) * .070 + Z * .070, .012, ('rose', 'white')[i % 2], a) for i, a in enumerate([j * pi / 3 + .3 for j in range(6)])]
def streetlamp(k): shaft(k, .56); cage(k, 0, .585, 1.12); [k.pipe([(s * .014, 0, .50), (s * .055, 0, .515), (s * .062, 0, .545), (s * .045, 0, .550)], [.007, .006, .005, .004], 'gold2', 6) for s in (-1, 1)]
def clipped(k, p, r, n, c=('topi', 'topi2', 'leafg'), sq=1.0): # box tree, cut round: a dark heart under a skin of small leaves
    p = V(p); k.ball(*p, r * .90, mul(col('topi'), .70), 14, sq)
    for i in range(n):
        z = 1 - 2 * (i + .5) / n; t = i * 2.39996; d = V((math.sqrt(1 - z * z) * cos(t), math.sqrt(1 - z * z) * sin(t), z)); q = p + V((d.x, d.y, d.z * sq)) * r * R.uniform(.92, 1.04); u = d.cross(V((.3, .5, .8))).normalized(); w = u.cross(d); a = R.uniform(0, 6.3); u, w = u * cos(a) + w * sin(a), w * cos(a) - u * sin(a); l = .017
        k.poly([q - u * l, q - w * l * .55 + d * .004, q + u * l + d * .006, q + w * l * .55 + d * .004], [(d - u * .3).normalized(), (d - w * .4).normalized(), (d + u * .3).normalized(), (d + w * .4).normalized()], tint(c[i % len(c)], .03))
def crownhedge(k): # the gardener's masterpiece: a crown of box tree
    k.lathe(0, 0, [(.225, 0), (.225, .022), (.205, .034), (.200, .085), (.212, .095), (.222, .104), (.222, .122), (.195, .128), (.180, .118)], 'pale', 4, .008); k.box(-.19, .19, -.19, .19, .09, .114, 'soil', 0)
    for q in range(4):
        with k.at(0, 0, 0, q): shield(k, (0, .2005, .062), .046, (0, 1, 0), deep=.007) if False else [k.ball(s * .205, .205, .146, .022, 'gold', 11) for s in (1,)]
    with k.at(0, 0, 0, 0): pass
    clipped(k, (0, 0, .200), .160, 420, sq=.66)
    for i in range(60): a = 2 * pi * i / 60; k.ball(.163 * cos(a), .163 * sin(a), .262, .0095, ('gold', 'gold2')[i % 2], 6) # the golden band
    for i in range(14): a = 2 * pi * i / 14; clipped(k, E(a) * .150 + Z * .315, .050, 62, sq=1.15)
    for i in range(7):
        a = 2 * pi * i / 7; e = E(a)
        for j in range(5): clipped(k, e * (.156 + .005 * j) + Z * (.360 + .030 * j), .044 - .0075 * j, 46 - 7 * j)
        k.ball(*(e * .184 + Z * .512), .021, 'gold', 11); roses_(k, e * .200 + Z * .318, 1.25, i * 2)
    clipped(k, (0, 0, .355), .108, 210, ('leafg', 'topi'), 1.0); k.finial(0, 0, .455, 1.7)
P = dict(royalbanner=royalbanner, lion=lion, knight=knight, rosegate=rosegate, royalfountain=royalfountain, balustrade=balustrade, royallamp=royallamp, crownhedge=crownhedge)
def flat_(f):
    def g():
        with Fine() as k: f(k)
    return g
TABLE = {'d_' + n: (flat_(f), 1, 1) for n, f in P.items()}; TABLE['d_lamp'] = (flat_(streetlamp), 1, 1)
if __name__ == '__main__':
    for d in (fine.recipes_, fine.river_): d.clear()
    fine.FINE[:] = []; homes.SHAPES.clear(); fine.make(TABLE)
