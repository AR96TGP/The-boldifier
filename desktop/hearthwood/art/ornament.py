# The decorations at the level of fine.py, each one drawn by hand. python ornament.py part parts [folder] [names]
import fine, deco; from village import *; import village; from sculpt import *; from deco import blooms, crescent, wire
PAL.update(furf='#D9793F', furw='#F7EBDA', beak='#E8A93E', owl1='#B98656', owl2='#8E5F3C', owl3='#E9D2A8', plum='#8E6BAE'); E = lambda a: V((math.cos(a), math.sin(a), 0)); Z = V((0, 0, 1)); cos, sin = math.cos, math.sin
def foot(k, x, y, r=.085, c='stone3', h=.05): k.lathe(x, y, [(r, 0), (r + .004, .006), (r + .002, h * .45), (r * .84, h * .55), (r * .80, h * .9), (r * .62, h), (r * .3, h + .008)], c, 16)
def wheel(k, x, y, z, r, c='oakm', n=8, axis=0, w=.022, hub='gold2'): # spokes, a round rim, an iron band. axis 0: turns round x
    U, W_ = (V((0, 1, 0)), V((1, 0, 0))) if axis == 0 else (V((1, 0, 0)), V((0, 1, 0))); o = V((x, y, z)); g = lambda a, q, d: o + (U * cos(a) + Z * sin(a)) * q + W_ * d; m = 24
    for i in range(m):
        a, b = 2 * pi * i / m, 2 * pi * (i + 1) / m; na, nb = g(a, 1, 0) - o, g(b, 1, 0) - o; k.poly([g(a, r, -w / 2), g(b, r, -w / 2), g(b, r, w / 2), g(a, r, w / 2)], [na, nb, nb, na], 'iron'); k.poly([g(a, r * .82, -w / 2), g(b, r * .82, -w / 2), g(b, r * .82, w / 2), g(a, r * .82, w / 2)], [-na, -nb, -nb, -na], c)
        for s in (-1, 1): k.poly([g(a, r * .82, s * w / 2), g(b, r * .82, s * w / 2), g(b, r * .95, s * w / 2), g(a, r * .95, s * w / 2)], W_ * s, tint(c, .015)); k.poly([g(a, r * .95, s * w / 2), g(b, r * .95, s * w / 2), g(b, r, s * w / 2), g(a, r, s * w / 2)], W_ * s, 'iron')
    for i in range(n): a = 2 * pi * i / n; k.pipe([g(a, r * .12, 0), g(a, r * .5, 0), g(a, r * .85, 0)], [r * .085, r * .055, r * .065], c, 6, False)
    k.pipe([g(0, 0, -w * .95), g(0, 0, w * .95)], r * .19, c, 10); k.pipe([g(0, 0, -w * 1.15), g(0, 0, w * 1.15)], r * .09, hub, 8)
def ribbon(k, P, w, c, up=None): # a band of cloth along a line
    P = [V(p) for p in P]; o = k.ao; k.ao = .3
    for i in range(len(P) - 1):
        d = P[i + 1] - P[i]; s = (up or d.cross(Z)).normalized() * w / 2 if (up or d.cross(Z).length > 1e-4) else V((w / 2, 0, 0)); n = s.cross(d).normalized()
        for g in (-1, 1): k.poly([P[i] - s + n * g * .0015, P[i] + s + n * g * .0015, P[i + 1] + s + n * g * .0015, P[i + 1] - s + n * g * .0015], n * g, mul(col(c), 1.03 if i % 2 else .96))
    k.ao = o
def pedestal(k, r=.17, h=.16, c='stone3', c2='stone2'): # moulded stone with a sunk panel on each side; the top is where the old one was
    z = h + .075; k.lathe(0, 0, [(r * 1.16, 0), (r * 1.16, .030), (r * 1.10, .040), (r * 1.06, .046), (r * .98, .060), (r * .92, .066), (r * .90, z - .050), (r * .94, z - .044), (r * 1.02, z - .030), (r * 1.05, z - .026), (r * 1.05, z - .008), (r * 1.0, z)], c2, 4, .006); k.box(-r * .9, r * .9, -r * .9, r * .9, z - .01, z, c, .004)
    for q in range(4):
        with k.at(0, 0, 0, q):
            with k.shift(0, r * .905): a = r * .66; b0, b1 = .090, z - .068; k.ao = .3; k.poly([(-a, .0015, b0), (a, .0015, b0), (a, .0015, b1), (-a, .0015, b1)], V((0, 1, 0)), mul(col(c), .92)); k.ao = 1; k.sweep([(-a, b0), (-a, b1), (a, b1), (a, b0)], [(-.004, 0), (-.004, .006), (.002, .009), (.008, .006), (.008, 0)], c, loop=True); (b1 - b0) > .05 and k.rosette_(0, (b0 + b1) / 2, min(.022, (b1 - b0) * .36), c)
    return z
def rosette_(k, u, z, r, c='stone3'): [k.poly([(u, .004, z), (u + r * .55 * cos(a - .5), .010, z + r * .55 * sin(a - .5)), (u + r * cos(a), .004, z + r * sin(a)), (u + r * .55 * cos(a + .5), .010, z + r * .55 * sin(a + .5))], V((0, 1, .2)), c) for a in [2 * pi * i / 6 for i in range(6)]]; k.ball(u, .008, z, r * .25, c, 7)
Fine.foot, Fine.wheel, Fine.ribbon, Fine.pedestal, Fine.rosette_ = foot, wheel, ribbon, pedestal, rosette_
def smallstones(k, r, n=6, s=1): q = B(int(r * 999) + s); [k.rock(cos(a) * r, sin(a) * r, *(lambda w: (w, w * .8, w * .7))(q.uniform(.03, .055)), q.choice(('stone', 'stone2', 'stone3')), .005, q.randint(0, 999)) for a in [2 * pi * (i + q.random() * .6) / n for i in range(n)]]
# ---------------------------------------------------------------- for everyone
def planter(): barrel(0, 0, None, 1.15); blooms(0, 0, .25, .13, 14, 5, ('gold', 'pumpkin', 'heart', 'white')); 
def ivytrail(k, x, y, z, l, a=0): # leaves that hang over an edge
    for i in range(int(l / .012)): t = i * .012; p = V((x, y, z - t)) + E(a) * (.010 + .012 * sin(t * 40)) + E(a + pi / 2) * .014 * sin(t * 55 + a); e = (E(a) + V((R.uniform(-.5, .5), R.uniform(-.5, .5), .2))).normalized(); w = e.cross(Z).normalized(); y_ = w.cross(e); q = .014 * R.uniform(.8, 1.2); k.poly([p - w * q, p + y_ * q * .5, p + w * q, p - y_ * q * 1.2], e, tint(R.choice(('ivy', 'ivy2', 'leafg')), .03))
Fine.ivytrail = ivytrail
def planter_():
    planter()
    with Fine() as k: [k.ivytrail(.080 * cos(a), .080 * sin(a), .235, l, a) for a, l in ((-1.9, .12), (-.8, .08), (.6, .13), (2.3, .10), (3.6, .09))]
def sign():
    with Fine() as k:
        k.pipe([(0, 0, 0), (.006, 0, .2), (-.004, 0, .4), (0, 0, .60)], [.026, .021, .019, .018], 'oakm', 9); k.lathe(0, 0, [(.0, .598), (.034, .592), (.036, .602), (.014, .628), (.0, .634)], 'oakl', 9); smallstones(k, .05, 7); q = B(2)
        for s, z, m, a in ((1, .50, 'wood2', .12), (-1, .39, 'wood', -.10), (1, .27, 'wood2', -.12)):
            u, w = V((s * cos(a * s), 0, sin(a) if s > 0 else -sin(a) * -1)).normalized(), V((0, 0, 1)); w = u.cross(V((0, 1, 0))); w = w if w.z > 0 else -w; o = V((-s * .055, -.030, z)); L, h = .30, .040; P = [(0, -h), (.02, -h * .9), (L - .055, -h), (L - .060, -h * 1.35), (L, 0), (L - .060, h * 1.35), (L - .055, h), (.018, h * .94), (0, h * .8), (.012, 0)]; g = lambda y: [o + u * a_ + w * b_ + V((0, y, 0)) for a_, b_ in P]
            for y, n in ((-.011, -1), (.011, 1)): G = g(y); k.poly([G[9], G[0], G[1], G[2], G[6], G[7], G[8]], V((0, n, 0)), m); k.poly([G[2], G[3], G[4], G[5], G[6]], V((0, n, 0)), m)
            A, B_ = g(-.011), g(.011); [k.poly([A[i], A[(i + 1) % 10], B_[(i + 1) % 10], B_[i]], (u * (P[(i + 1) % 10][1] - P[i][1]) - w * (P[(i + 1) % 10][0] - P[i][0])), mul(col(m), .9)) for i in range(10)]; [k.ball(*(o + u * t + w * b + V((0, -.012, 0))), .0045, 'iron', 6) for t, b in ((.045, .014), (.065, -.014))]
            for j, (t0, t1, b) in enumerate(((.095, .15, .012), (.16, .215, .012), (.095, .19, -.010))): c = o + V((0, -.0122, 0)); k.poly([c + u * t0 + w * (b - .004), c + u * t1 + w * (b - .004), c + u * t1 + w * (b + .004), c + u * t0 + w * (b + .004)], V((0, -1, 0)), 'timber2')
        k.lamp(0, 0, .0, .01) if False else None
    n = len(CUR); lamp(.0, .0, .0); turn(n, -.09, .0, .46, 0)
    with Fine() as k: k.pipe([(0, 0, .555), (-.05, 0, .565), (-.09, 0, .545), (-.09, 0, .515)], .0045, 'iron', 6)
    tuft(.07, .05); tuft(-.07, -.03)
def hay():
    bale(-.13, .05, 0, .1); bale(.12, .03, 0, -.12); bale(0, .04, .19, .05); q = B(3)
    with Fine() as k:
        k.pipe([(.24, -.10, .0), (.20, -.02, .22), (.165, .05, .46)], .0085, 'oakl', 7); o = V((.165, .05, .46)); [k.pipe([o, o + V((d, -.01, .03)), o + V((d * 1.25, .0, .12))], [.006, .005, .002], 'iron', 5, False) for d in (-.030, 0, .030)] # a fork
        for i in range(60): a = q.uniform(0, 6.3); r = q.uniform(.10, .27); p = V((r * cos(a), r * .7 * sin(a) - .03, .004 + q.uniform(0, .008))); e = E(q.uniform(0, 6.3)); k.poly([p, p + e * .05 + E(a) * .003, p + e * .05 - E(a) * .003], Z, tint('hay', .05))
def barrow():
    n = len(CUR)
    with Fine() as k:
        W, D = .115, .155
        for i in range(3): # a tub of boards that opens to the top
            z0, z1 = .105 + .034 * i, .105 + .034 * i + .032; f0, f1 = 1 + .09 * i, 1 + .09 * (i + 1)
            for s in (-1, 1): c = tint(('timber', 'oakm', 'oakl')[i], .02); k.poly([(s * W * f0, -D * f0, z0), (s * W * f0, D * f0, z0), (s * W * f1, D * f1, z1), (s * W * f1, -D * f1, z1)], V((s, 0, -.3)), c); k.poly([(-W * f0, s * D * f0, z0), (W * f0, s * D * f0, z0), (W * f1, s * D * f1, z1), (-W * f1, s * D * f1, z1)], V((0, s, -.3)), c); k.poly([(s * W * f0 - s * .012, -D * f0, z0), (s * W * f0 - s * .012, D * f0, z0), (s * W * f1 - s * .012, D * f1, z1), (s * W * f1 - s * .012, -D * f1, z1)], V((-s, 0, .3)), 'timber2')
        T = 1.27; z = .206; [k.pipe([(-W * T, s * D * T, z), (W * T, s * D * T, z)], .009, 'oakl', 6) for s in (-1, 1)]; [k.pipe([(s * W * T, -D * T, z), (s * W * T, D * T, z)], .009, 'oakl', 6) for s in (-1, 1)]; k.box(-W, W, -D, D, .100, .108, 'timber2', .002); disc(k, 0, 0, .185, .125, 'soil', 14)
        for s in (-1, 1): k.pipe([(s * .040, .30, .090), (s * .085, .12, .100), (s * .105, -.14, .125), (s * .115, -.30, .175), (s * .115, -.36, .180)], [.011, .013, .013, .012, .013], 'oakm', 7); k.pipe([(s * .105, -.13, .120), (s * .118, -.155, 0)], [.012, .010], 'oakd', 6)
        k.wheel(0, .28, .088, .088, 'oakl', 8); k.pipe([(-.050, .28, .088), (.050, .28, .088)], .008, 'iron', 6)
    blooms(0, 0, .215, .145, 18, 7)
    with Fine() as k: [k.ivytrail(x, y, .215, l, a) for x, y, l, a in ((-.145, .05, .09, pi), (.145, -.06, .08, 0), (.03, -.19, .07, -pi / 2))]
    turn(n, 0, 0, 0, 2.5)
def fencing(): # split wood, crooked, with a climbing plant
    with Fine() as k:
        for i, x in enumerate((-.42, 0, .42)): k.pipe([(x, 0, 0), (x + .004, .003, .13), (x - .003, 0, .255), (x, 0, .285)], [.030, .025, .026, .014], tint('oakm', .02), 8); smallstones(k, .001, 1) if False else None; k.rock(x + .035, -.022, .045, .035, .03, 'stone3', .005, i); k.rock(x - .030, .025, .04, .035, .028, 'stone', .005, i + 9)
        for z, e in ((.095, 1), (.195, -1)): 
            for a, b in ((-.46, .02), (-.02, .46)): q = R.uniform(-.008, .008); k.pipe([(a, .004 * e, z + q), (a + (b - a) * .35, .010 * e, z - .006), (a + (b - a) * .7, .004, z + .006), (b, -.004 * e, z - q)], [.015, .019, .018, .014], tint('oakl', .03), 7)
        for x in (-.42, 0, .42): [k.pipe([(x + .029 * cos(t), .028 * sin(t), z + .012 * sin(t + j)) for t in [2 * pi * i / 10 for i in range(11)]], .0042, 'sack2', 4, False) for z in (.098, .198) for j in (0, 3)]
        for i in range(46): t = i / 45; x = -.40 + t * .52; z = .20 + .02 * sin(t * 16); e = V((R.uniform(-.4, .4), R.choice((-1, -1, 1)), .4)).normalized(); w = e.cross(V((R.uniform(-1, 1), 0, 1))).normalized(); q = .014; p = V((x, e.y * .020, z + R.uniform(-.03, .02))); k.poly([p - w * q, p + e.cross(w) * q, p + w * q, p - e.cross(w) * q], e, tint(R.choice(('ivy', 'ivy2', 'leafg')), .03))
        [flower_(k, V((x, -.034, z)), .015, m, -pi / 2) for x, z, m in ((-.33, .22, 'white'), (-.21, .19, 'rose'), (-.09, .215, 'white'), (.04, .20, 'rose'))]
    tuft(.2, .02); tuft(-.18, -.04)
def hedge(): # clipped, but not too well
    q = B(4)
    with Fine() as k:
        k.box(-.41, .41, -.062, .062, .02, .185, mul(col('leafg'), .62), .03); m = 560
        for i in range(m):
            f = q.random(); x = q.uniform(-.46, .46); a = q.uniform(-.25, pi + .25); p = V((x, .095 * cos(a) * (1.1 if sin(a) < .5 else 1), .125 + .105 * sin(a) - (.09 * q.random() if sin(a) < .45 else 0))); e = V((.0 if abs(x) < .42 else x * 2, cos(a), sin(a) + .15)) + V((q.uniform(-.5, .5), q.uniform(-.4, .4), q.uniform(-.4, .4))); e.normalize(); w = e.cross(V((q.uniform(-1, 1), q.uniform(-1, 1), q.uniform(-1, 1)))).normalized(); y = e.cross(w); s = .024 * q.uniform(.8, 1.2)
            k.poly([p - y * s, p + w * s * .62 + e * .004, p + y * s, p - w * s * .62 + e * .004], e, mul(tint(('leafg', 'leaf2', 'leaf')[i % 3], .03), .82 + .22 * max(0, sin(a))))
        [flower_(k, V((x, -.118, z)), .021, m, -pi / 2) for x, z, m in ((-.36, .17, 'rose'), (-.22, .09, 'white'), (-.10, .18, 'rose'), (.03, .11, 'heart'), (.14, .19, 'white'), (.26, .10, 'rose'), (.37, .17, 'rose'))]
def lamp_(): # cast iron with a flowered foot and a lantern on top
    with Fine() as k:
        k.foot(0, 0, .074, 'stone3', .04); k.lathe(0, 0, [(.052, .035), (.046, .050), (.026, .070), (.020, .10), (.028, .115), (.028, .125), (.017, .14), (.0135, .40), (.022, .412), (.022, .422), (.0125, .435), (.0115, .60), (.024, .615), (.030, .630)], 'iron2', 10); [k.pipe([V((0, 0, .60)) + E(a) * .012, V((0, 0, .575)) + E(a) * .034, V((0, 0, .60)) + E(a) * .052, V((0, 0, .655)) + E(a) * .046], .0038, 'iron2', 5) for a in [pi / 2 * i + pi / 4 for i in range(4)]]
        k.lathe(0, 0, [(.030, .668), (.046, .775)], 'glow', 4, .001, turn=0); T = [E(pi / 2 * i + pi / 4) for i in range(4)]; [k.pipe([e * .045 + V((0, 0, .660)), e * .067 + V((0, 0, .780))], .0042, 'iron2', 5) for e in T]; k.lathe(0, 0, [(.040, .650), (.042, .664), (.032, .668)], 'iron2', 4, .002); [k.pipe([T[i] * .056 + V((0, 0, .720)), T[(i + 1) % 4] * .056 + V((0, 0, .720))], .0022, 'iron2', 4, False) for i in range(4)]
        k.lathe(0, 0, [(.050, .776), (.060, .780), (.056, .792), (.034, .822), (.020, .830), (.018, .842), (.022, .846)], 'iron2', 4, .002); k.lathe(0, 0, [(.004, .842), (.013, .850), (.013, .862), (.003, .874), (.0, .888)], 'gold', 9)
        k.pipe([(0, 0, .46), (.045, 0, .475), (.085, 0, .455), (.085, 0, .440)], .004, 'iron2', 5); k.lathe(.085, 0, [(.0, .360), (.024, .370), (.034, .392), (.036, .402)], 'sack2', 12); [k.pipe([(.085, 0, .442), (.085 + .030 * cos(a), .030 * sin(a), .400)], .0014, 'iron2', 3, False) for a in (0, 2.1, 4.2)]; k.leafy((.085, 0, .405), .038, 26); [flower_(k, V((.085, 0, .405)) + E(a) * .034 + V((0, 0, .022 + .01 * (i % 2))), .013, m, a) for i, (a, m) in enumerate(((0, 'rose'), (1.1, 'white'), (2.2, 'heart'), (3.3, 'rose'), (4.4, 'white'), (5.4, 'gold')))]
def washing():
    with Fine() as k:
        L = lambda x: .565 - .055 * sin(pi * (x + .55) / 1.1)
        for x in (-.55, .55): k.pipe([(x, 0, 0), (x + .006, 0, .3), (x, 0, .61)], [.022, .018, .016], 'oakm', 8); k.pipe([(x, -.085, .566), (x, .085, .566)], .012, 'oakl', 6); [k.pipe([(x, s * .070, .56), (x, 0, .49)], .007, 'oakd', 5) for s in (-1, 1)]; smallstones(k, .001, 1) if False else None; [k.rock(x + dx, dy, .045, .04, .032, 'stone3', .005, int(dx * 999)) for dx, dy in ((.035, -.02), (-.030, .025))]
        k.pipe([(-.55 + 1.1 * i / 16, 0, L(-.55 + 1.1 * i / 16)) for i in range(17)], .0032, 'sack2', 5, False)
        def cloth(x, w, h, m, st=None, ph=0, shape=None): # hangs in folds and moves a little in the wind
            nx, ny = 10, 7; o = k.ao; k.ao = .35; f = lambda i, j: V((x + w * (i / nx - .5) * ((shape or (lambda v: 1))(j / ny)), .020 * sin(i / nx * 9 + ph) * (j / ny) + .030 * (j / ny) ** 2 * sin(ph + 1), L(x + w * (i / nx - .5)) - h * j / ny - .006 * sin(i / nx * pi * 3) * (1 - j / ny)))
            for i in range(nx):
                for j in range(ny):
                    P = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]; n = V((-.020 * 9 / w * cos((i + .5) / nx * 9 + ph) * (j / ny), 1, 0)).normalized(); c = st if st and j in (ny - 2,) else m; k.poly([p + n * .001 for p in P], n, c); k.poly([p - n * .001 for p in P], -n, c)
            k.ao = o; [k.box(x + s * w * .40 - .005, x + s * w * .40 + .005, -.007, .007, L(x + s * w * .4) - .016, L(x + s * w * .4) + .014, 'wood', .002) for s in (-1, 1)]
        cloth(-.38, .17, .23, 'linen', 'cloth1', 0); cloth(-.17, .12, .15, 'cloth1', 'white', 1.2)
        x = .03; cloth(x, .13, .20, 'heart', None, 2.0, lambda v: 1 + .25 * v); [k.poly([(x + s * .062, g * .003, L(x) - .003), (x + s * .125, g * .006, L(x) - .055), (x + s * .100, g * .008, L(x) - .085), (x + s * .060, g * .006, L(x) - .055)], V((0, g, 0)), mul(col('heart'), .95)) for s in (-1, 1) for g in (-1, 1)] # a shirt
        for q in (-.025, .025): X = .23 + q; z = L(X); k.pipe([(X, 0, z), (X, .004, z - .06), (X, .004, z - .10), (X, -.018, z - .122), (X, -.040, z - .128)], [.014, .013, .0145, .015, .009], 'white', 7); [k.lathe(X, .004, [(.0145, z - h_), (.0145, z - h_ - .010)], 'heart', 8) for h_ in (.02, .045)] # stockings
        cloth(.40, .14, .19, 'gold', 'white', .7); k.ao = 1; m = 14 # the basket
        for j in range(5): z = .010 + j * .020; r = .082 + .005 * j; [k.box(-.019, .019, -.004, .006, z, z + .018, tint(R.choice(('hay', 'wood2', 'sack2')), .03), .003, ax=(V((-sin(a), cos(a), 0)), E(a), Z), o=(-.2 + r * cos(a), -.16 + r * sin(a), 0)) for a in [2 * pi * (i + j % 2 * .5) / m for i in range(m)]]
        k.pipe([(-.2 + .104 * cos(2 * pi * i / 18), -.16 + .104 * sin(2 * pi * i / 18), .112) for i in range(19)], .008, 'oakl', 6, False); [k.pipe([(-.2 + s * .104, -.18, .112), (-.2 + s * .135, -.16, .135), (-.2 + s * .104, -.14, .112)], .006, 'oakl', 5) for s in (-1, 1)]; [k.ball(-.2 + a, -.16 + b, .102, .045, m_, 9, .7) for a, b, m_ in ((-.03, .02, 'linen'), (.035, .01, 'white'), (0, -.035, 'cloth1'))]
def scarecrow():
    with Fine() as k:
        k.pipe([(0, 0, 0), (.004, 0, .25), (0, 0, .5)], [.022, .019, .017], 'oakd', 8); k.pipe([(-.25, 0, .355), (0, 0, .365), (.25, 0, .355)], [.012, .014, .012], 'oakd', 7); smallstones(k, .04, 6)
        k.body([('t', [(0, 0, .225), (0, 0, .30), (0, 0, .385)], [.075, .070, .058], 'sh_red')] + [('t', [(s * .05, 0, .365), (s * .13, 0, .355), (s * .195, 0, .35)], [.040, .034, .038], 'sh_red') for s in (-1, 1)], .009, 6, 1500); [k.poly([(x - .017, -.0775, z - .016), (x + .015, -.079, z - .017), (x + .017, -.076, z + .016), (x - .015, -.075, z + .017)], V((0, -1, 0)), m) for x, z, m in ((.028, .262, 'cloth1'), (-.030, .30, 'gold'))]
        k.lathe(0, 0, [(.078, .232), (.082, .238), (.080, .252), (.076, .254)], 'timber2', 14); k.box(-.014, .014, -.088, -.080, .232, .256, 'gold', .003)
        for x, y, z, d, m in [(s * .20, 0, .35, V((s, 0, -.35)), 26) for s in (-1, 1)] + [(0, 0, .215, V((0, 0, -1)), 44)]:
            for i in range(m): e = (d + V((R.uniform(-.45, .45), R.uniform(-.6, .6), R.uniform(-.45, .45)))).normalized(); w = e.orthogonal().normalized(); p = V((x, y, z)) + (V((R.uniform(-.05, .05), R.uniform(-.05, .05), .01)) if m > 30 else V((0, 0, 0))); n = e.cross(w); [k.poly([p - w * .005, p + w * .005, p + e * .062], n * g, tint('hay', .05)) for g in (-1, 1)]
        k.body([('e', (0, 0, .465), (.072, .068, .074), 'sack')], .01, 5, 500); k.eye((-.026, -.064, .477), .010); k.eye((.026, -.064, .477), .010); k.pipe([(-.034, -.061, .447), (-.015, -.069, .436), (.015, -.069, .436), (.034, -.061, .447)], .0028, 'timber2', 5); [k.pipe([(x, -.069, .431), (x, -.069, .447)], .0018, 'timber2', 4) for x in (-.018, 0, .018)]; carrot_(k, (0, -.064, .460), (0, -1, -.05), .055, False)
        k.lathe(0, 0, [(.030, .39), (.066, .394), (.070, .402), (.050, .412)], 'sack2', 12); k.lathe(0, 0, [(.076, .518), (.150, .506), (.152, .512), (.080, .532), (.066, .555), (.050, .590), (.030, .602), (.0, .604)], 'thatch', 20); k.lathe(0, 0, [(.0775, .532), (.080, .538), (.072, .552), (.066, .556)], 'heart', 18); flower_(k, V((.055, -.062, .546)), .020, 'white', -.8)
        k.body([('e', (.15, .0, .405), (.022, .034, .024), 'hair3'), ('e', (.15, -.024, .432), (.017, .018, .016), 'hair3'), ('t', [(.15, .02, .405), (.15, .07, .395)], [.014, .006], 'hair3')], .005, 4, 500); k.lathe(.15, -.050, [(.0, .426), (.006, .430), (.0, .434)], 'gold2', 5); k.pipe([(.15, -.038, .431), (.15, -.060, .427)], [.006, .001], 'gold2', 5); k.eye((.162, -.036, .437), .0035, 'white') # a crow that isn't afraid
def birdbath():
    with Fine() as k:
        k.lathe(0, 0, [(.105, 0), (.105, .016), (.090, .026), (.080, .040), (.046, .054), (.034, .075), (.030, .10), (.040, .13), (.044, .15), (.034, .185), (.030, .205), (.050, .225), (.090, .238), (.130, .262), (.142, .285), (.146, .300), (.138, .308), (.126, .300), (.118, .288)], 'stone3', 22); disc(k, 0, 0, .292, .124, 'water', 22); [k.poly([V((0, 0, .2925)) + E(a) * r for a in [2 * pi * i / 18 for i in range(18)]], Z, mul(col('water'), g)) for r, g in ((.075, 1.08), (.055, 1.0), (.038, 1.10))]
        for i in range(8): a = 2 * pi * i / 8; [k.pipe([E(a) * r + V((0, 0, z)) for r, z in ((.034, .205), (.062, .230), (.098, .243))], [.006, .008, .002], 'stone3', 5)]
        k.ivytrail(.088, .02, .245, .15, .2); smallstones(k, .11, 6)
        def bird(x, y, z, a, m): 
            with k.spin(x, y, a): k.body([('e', (0, .0, z + .028), (.021, .032, .022), m), ('e', (0, .022, z + .052), (.0165, .0165, .0155), m), ('e', (0, .010, z + .022), (.017, .024, .017), 'white'), ('t', [(0, -.02, z + .030), (0, -.055, z + .036)], [.012, .005], m)], .0042, 3, 500); [k.eye((s * .010, .034, z + .056), .0032) for s in (-1, 1)]; k.pipe([(0, .035, z + .051), (0, .050, z + .048)], [.005, .001], 'gold', 5); [k.pipe([(s * .008, 0, z + .012), (s * .008, .003, z)], .002, 'gold2', 4) for s in (-1, 1)]
        bird(.128, .03, .306, 2.4, 'cloth1'); bird(-.10, .085, .306, -.6, 'heart')
def flowerarch(): village.flowerarch() if hasattr(village, 'flowerarch') else deco.flowerarch()
def picnic():
    longtable(0, 0, 0); q = B(1)
    with Fine() as k:
        for i in range(9): # a chequered cloth over the middle
            for j in range(5): x, y = -.09 + i * .02, -.05 + j * .02; k.box(x, x + .02, y, y + .02, .1552, .1568, ('heart', 'white')[(i + j) % 2], 0)
        [k.poly([(-.09 + i * .02, s * .0762, .156), (-.07 + i * .02, s * .0762, .156), (-.07 + i * .02, s * .080, .118 - .006 * (i % 2)), (-.09 + i * .02, s * .080, .118 - .006 * ((i + 1) % 2))], V((0, s, 0)), ('heart', 'white')[i % 2]) for i in range(9) for s in (-1, 1)]; [k.poly([(-.09 + i * .02, s * .05, .1562), (-.07 + i * .02, s * .05, .1562), (-.07 + i * .02, s * .0765, .1562), (-.09 + i * .02, s * .0765, .1562)], Z, ('white', 'heart')[i % 2]) for i in range(9) for s in (-1, 1)]
        apple(k, -.115, -.030, .172, .014, 'heart'); apple(k, -.140, -.008, .172, .014, 'leaf2'); k.lathe(.11, -.02, [(.018, .155), (.020, .165), (.014, .19), (.006, .205), (.007, .222), (.0, .223)], 'bottle' if 'bottle' in PAL else 'ivy', 10)
    pie(.0, .0, .172, .9)
def bunting2():
    with Fine() as k:
        for x in (-.8, .8): k.foot(x, 0, .075); k.lathe(x, 0, [(.020, .045), (.024, .06), (.017, .075), (.015, .74), (.022, .752), (.022, .765), (.013, .775)], 'oakm', 9); k.lathe(x, 0, [(.006, .775), (.028, .790), (.034, .812), (.028, .834), (.0, .846)], 'gold', 12); k.pipe([(x + (.016 + .001) * cos(t), .017 * sin(t), .08 + .65 * t / 25) for t in [i * .5 for i in range(51)]], .0055, 'heart', 4, False)
    bunting(-.8, 0, .8, 0, .78, 15)
    with Fine() as k:
        for x in (-.8, .8): k.leafy((x, 0, .068), .045, 22); [flower_(k, V((x, 0, .085)) + E(a) * .040, .015, m, a) for a, m in ((-.6, 'rose'), (-1.9, 'white'), (2.4, 'gold'), (1, 'rose'))]
# ---------------------------------------------------------------- rare ones
def statue(k, z, c, parts, vox=.006, soft=5, faces=2600): k.body([(p[0], tuple(V(p[1]) + V((0, 0, z))) if p[0] == 'e' else [tuple(V(q) + V((0, 0, z))) for q in p[1]], p[2], p[3] if len(p) > 3 and isinstance(p[3], str) else c, *p[4:]) for p in parts], vox, soft, faces)
def fox():
    with Fine() as k:
        z = k.pedestal(); c = 'stone3'; T = [(.02, .10, .03), (.085, .075, .025), (.115, .01, .025), (.085, -.055, .028), (.035, -.085, .030)]
        statue(k, z, c, [('e', (0, .045, .062), (.062, .066, .062), c), ('e', (0, .015, .115), (.050, .052, .070), c), ('e', (0, -.018, .150), (.040, .036, .046), 'pale2'), ('e', (0, -.012, .218), (.046, .046, .041), c), ('t', [(0, -.045, .208), (0, -.082, .198), (0, -.098, .196)], [.024, .013, .008], 'pale2'), ('t', T, [.018, .028, .034, .030, .010], c)] + [q for s in (-1, 1) for q in (('t', [(s * .026, -.030, .12), (s * .027, -.052, .05), (s * .027, -.055, .012), (s * .027, -.074, .008)], [.018, .013, .011, .011], c), ('e', (s * .050, .020, .040), (.026, .046, .040), c), ('t', [(s * .055, -.03, .012), (s * .052, .01, .012)], [.012, .013], c), ('t', [(s * .027, -.005, .245), (s * .034, .0, .278), (s * .036, .002, .296)], [.019, .011, .003], c))])
        k.ball(0, -.104, z + .200, .0075, 'stone2', 8); [k.pipe([(s * .012, -.053, z + .226), (s * .020, -.050, z + .229), (s * .028, -.043, z + .228)], .0028, 'stone2', 5) for s in (-1, 1)]; k.ivytrail(.14, -.10, z - .01, .13, -.3); k.ivytrail(-.12, -.165, z - .01, .09, -1.6); smallstones(k, .23, 5)
    tuft(.2, -.16)
def sundial():
    with Fine() as k:
        z = k.pedestal(.13, .2); k.lathe(0, 0, [(.110, z - .004), (.146, z + .004), (.152, z + .012), (.152, z + .024), (.146, z + .030), (.132, z + .030), (.130, z + .027)], 'bronze', 28); disc(k, 0, 0, z + .0275, .131, mul(col('bronze'), .92), 28)
        for i in range(24): a = pi / 12 * i; r0, r1 = (.098, .124) if i % 2 == 0 else (.112, .124); w = .0035 if i % 2 == 0 else .002; e, q = E(a), E(a + pi / 2); k.poly([e * r0 - q * w + V((0, 0, z + .0285)), e * r1 - q * w + V((0, 0, z + .0285)), e * r1 + q * w + V((0, 0, z + .0285)), e * r0 + q * w + V((0, 0, z + .0285))], Z, 'gold')
        for i in range(16): a = 2 * pi * i / 16; b = a + pi / 16; r = .070 if i % 2 == 0 else .040; k.poly([V((0, 0, z + .0295)), E(a - pi / 16) * .030 + V((0, 0, z + .0285)), E(a) * r + V((0, 0, z + .0285)), E(b) * .030 + V((0, 0, z + .0285))], (Z + E(a) * .3), 'gold' if i % 2 == 0 else 'gold2')
        P = [(-.085, .028), (.075, .150), (.075, .028)]; Q_ = [(.045, .040), (.055, .040), (.055, .112), (-.020, .058)]
        for s in (-1, 1): k.poly([(s * .0035, y, z + h) for y, h in ((-.085, .028), (.078, .152), (.078, .130), (-.045, .040), (.078, .040), (.078, .028))][:4], V((s, 0, 0)), 'gold2'); k.poly([(s * .0035, y, z + h) for y, h in ((-.085, .028), (-.045, .040), (.066, .040), (.078, .028))], V((s, 0, 0)), 'gold2'); k.poly([(s * .0035, y, z + h) for y, h in ((.066, .040), (.078, .028), (.078, .152), (.066, .122))], V((s, 0, 0)), 'gold2'); k.sweep([(0, 0), (0, 0)], [(0, 0)], 'gold') if False else None
        k.poly([(-.0035, -.085, z + .028), (.0035, -.085, z + .028), (.0035, .078, z + .152), (-.0035, .078, z + .152)], V((0, -.6, 1)), 'gold'); k.pipe([(0, .066 - .018 * (1 - cos(t)) - .010, z + .062 + .018 * sin(t)) for t in [i * .7 for i in range(9)]], .0028, 'gold', 5, False); k.ivytrail(.10, .125, z - .02, .15, 1.6); smallstones(k, .19, 6)
def moonlamp():
    with Fine() as k:
        k.foot(0, 0, .088, 'stone3', .05); k.lathe(0, 0, [(.040, .048), (.028, .066), (.017, .09), (.014, .33), (.023, .342), (.023, .352), (.013, .366), (.011, .54), (.024, .556), (.016, .572)], 'bronze2', 10); [k.pipe([V((0, 0, .06 + .46 * t / 14)) + E(t) * .0165 for t in [i * .7 for i in range(21)]], .0035, 'ivy', 4, False)]
        for i in range(18): t = i * .75; p = V((0, 0, .07 + .46 * t / 14)) + E(t) * .022; e = E(t); w = Z.cross(e); k.poly([p - w * .012, p + Z * .010, p + w * .012, p - Z * .012], e, tint('ivy2', .03)); 
        [k.pipe([(0, 0, .555), (s * .045, 0, .545), (s * .075, 0, .57), (s * .060, 0, .60)], [.006, .0055, .004, .003], 'bronze2', 6) for s in (-1, 1)]
    n = len(CUR); crescent(.18, 'shine', .06, .022); turn(n, 0, 0, .74, 0)
    with Fine() as k:
        def star(x, y, z, r, d=.012, m='gold'): 
            for i in range(10): a, b = pi / 2 + pi / 5 * i, pi / 2 + pi / 5 * (i + 1); g = lambda t, j: (x + r * (1 if j % 2 == 0 else .46) * cos(t), y, z + r * (1 if j % 2 == 0 else .46) * sin(t)); [k.poly([(x, y + s * d, z), g(a, i), g(b, i + 1)], V((cos((a + b) / 2) * .5, s, sin((a + b) / 2) * .5)), m) for s in (-1, 1)]
        for x, z0, z, r in ((.045, .84, .735, .034), (.090, .80, .775, .020)): k.pipe([(x, 0, z0), (x, 0, z + r)], .0018, 'gold', 4, False); star(x, 0, z, r)
        k.ball(.045, 0, .690, .008, 'shine', 7); smallstones(k, .10, 5)
def tulip(k, x, y, z, h, c, a=0.0, s=1.0):
    k.ao = .3; e = E(a) * .012; k.pipe([(x, y, z), (x + e.x * .4, y + e.y * .4, z + h * .5), (x + e.x, y + e.y, z + h)], .0032, 'leaf2', 4, False); p = V((x + e.x, y + e.y, z + h)); c = tint(c, .03); r = .019 * s
    for ring_, t, g in ((0, 0, 1), (1, pi / 3, .92)):
        for i in range(3): q = E(t + i * 2.094 + a); w = Z.cross(q); k.poly([p, p + q * r * .9 * g - w * r * .72 + Z * r * .7, p + q * r * .95 * g - w * r * .5 + Z * r * 1.5, p + q * r * .8 * g + Z * r * 2.25, p + q * r * .95 * g + w * r * .5 + Z * r * 1.5, p + q * r * .9 * g + w * r * .72 + Z * r * .7], [q * .3 - Z] + [q + w * u for u in (-.6, -.4, 0, .4, .6)], mul(c, 1 - .10 * ring_))
    for g in (-1, 1): d = E(a + 1.2 * g); w = Z.cross(d); b = V((x, y, z)); k.poly([b, b + d * .014 - w * .007 + Z * h * .4, b + d * .032 + Z * h * .8, b + d * .014 + w * .007 + Z * h * .4], Z * .6 - d * .6 if g > 0 else Z * .4 + d, 'leaf')
    k.ao = 1
def tulipcart():
    q = B(3)
    with Fine() as k:
        with k.shift(0, 0, .125): slats(k, .46, .27, .095, 3, ('cloth1', 'cloth1', 'cloth1')); k.box(-.215, .215, -.12, .12, .07, .080, 'soil', 0)
        k.box(-.24, .24, -.145, -.135, .135, .147, 'white', .002); [k.ball(-.18 + i * .06, -.143, .170, .009, 'white', 7, 1) for i in range(7)]; [k.wheel(s * .262, .02, .118, .118, 'white', 10, 0, .020, 'gold') for s in (-1, 1)]; k.pipe([(-.30, .02, .118), (.30, .02, .118)], .010, 'oakd', 7)
        [k.pipe([(s * .12, -.10, .125), (s * .13, -.27, .15), (s * .13, -.37, .185)], .011, 'oakm', 7) for s in (-1, 1)]; k.pipe([(-.13, -.365, .183), (.13, -.365, .183)], .009, 'oakl', 7); k.pipe([(0, -.16, .13), (0, -.17, 0)], .010, 'oakm', 6)
        for i in range(8):
            for j in range(4): x, y = -.185 + i * .053 + q.uniform(-.006, .006), -.085 + j * .055 + q.uniform(-.006, .006); tulip(k, x, y, .205, .070 + .012 * j + .02 * q.random(), ('heart', 'heart', 'gold', 'gold', 'rose', 'rose', 'lilac', 'pumpkin')[i], q.uniform(0, 6), 1.05)
        [k.lathe(s * .21, y, [(.009, .20), (.0085, .60 if y > 0 else .52)], 'oakm', 7) for s in (-1, 1) for y in (.115, -.105)]; swag(k, -.27, .27, -.19, .16, .495, .605, 'cloth1', 'white', .055, .032); k.box(-.27, .27, .145, .160, .594, .610, 'oakm', .003)
        k.lathe(.34, -.10, [(.030, 0), (.036, .005), (.042, .085), (.046, .088), (.044, .094), (.038, .088)], 'iron2', 12); [tulip(k, .34 + .018 * cos(a), -.10 + .018 * sin(a), .07, .075, m, a) for a, m in ((0, 'rose'), (1.3, 'white'), (2.6, 'heart'), (3.9, 'gold'), (5.2, 'lilac'))]
def organ(): # a barrel organ with a little monkey on top
    with Fine() as k:
        k.box(-.18, .18, -.12, .12, .14, .39, 'heart', .006); k.sweep([(-.19, .145), (.19, .145)], [(0, .10), (0, .13), (.014, .136), (.024, .124), (.024, .10)], 'gold2'); 
        for q, w, d in ((0, .18, .12), (1, .12, .18), (2, .18, .12), (3, .12, .18)):
            with k.at(0, 0, 0, q):
                with k.shift(0, d): k.moulding(-w - .012, w + .012, .155, .030, .018, 'gold2'); k.moulding(-w - .012, w + .012, .378, .026, .018, 'gold2'); q and k.sweep([(-w + .03, .185), (-w + .03, .345), (w - .03, .345), (w - .03, .185)], [(-.004, 0), (-.003, .006), (.004, .006), (.005, 0)], 'gold', loop=True); q and k.rosette_(0, .265, .045, 'gold')
        with k.at(0, -.12, 0, 0):
            k.poly([(x, .002, z) for x, z in [(-.15, .18)] + [(-.15 + .30 * i / 12, .325 + .03 * sin(pi * i / 12)) for i in range(13)] + [(.15, .18)]], V((0, 1, 0)), 'timber2'); k.sweep([(-.15, .18)] + [(-.15 + .30 * i / 12, .325 + .03 * sin(pi * i / 12)) for i in range(13)] + [(.15, .18)], [(-.004, 0), (-.004, .010), (.006, .012), (.008, 0)], 'gold')
            for i in range(9): x = -.128 + i * .032; h = .095 + .014 * (4 - abs(4 - i)); k.lathe(x, .014, [(.005, .186), (.0115, .205), (.0115, .186 + h), (.0125, .190 + h), (.0125, .196 + h), (.008, .196 + h)], ('gold', 'linen')[i % 2], 9); k.box(x - .006, x + .006, .024, .027, .212, .219, 'timber2', 0)
        k.box(-.205, .205, -.145, .145, .392, .412, 'gold2', .005); [k.wheel(s * .205, .03, .092, .092, 'oakl', 8, 0, .022) for s in (-1, 1)]; k.pipe([(-.23, .03, .092), (.23, .03, .092)], .009, 'iron', 6); k.pipe([(0, -.10, .14), (0, -.11, 0)], .012, 'oakm', 7)
        k.pipe([(.19, .0, .26), (.235, .0, .26), (.235, .0, .315), (.265, 0, .315)], [.007, .007, .006, .006], 'iron', 6); k.pipe([(.250, 0, .315), (.285, 0, .315)], .012, 'heart', 8); [k.pipe([(s * .15, .13, .34), (s * .15, .25, .37)], .010, 'oakm', 6) for s in (-1, 1)]; k.pipe([(-.16, .25, .37), (.16, .25, .37)], .011, 'oakl', 7)
        x, y, z = .09, .0, .412; f, w_ = 'timber', 'sack' # the monkey
        k.body([('e', (x, y + .01, z + .040), (.030, .028, .036), 'cloth1'), ('e', (x, y - .004, z + .098), (.031, .028, .028), f), ('e', (x, y - .024, z + .092), (.022, .012, .019), w_)] + [q for s in (-1, 1) for q in (('e', (x + s * .034, y, z + .100), (.012, .006, .013), w_), ('t', [(x + s * .025, y, z + .058), (x + s * .048, y - .015, z + .050), (x + s * .042, y - .038, z + .068)], [.011, .009, .009], f), ('t', [(x + s * .020, y - .012, z + .018), (x + s * .026, y - .045, z + .014), (x + s * .026, y - .052, z + .006)], [.013, .010, .010], f))] + [('t', [(x, y + .035, z + .02), (x + .03, y + .07, z + .015), (x + .065, y + .06, z + .04), (x + .060, y + .04, z + .07)], [.008, .007, .006, .005], f)], .0045, 3, 1800); [k.eye((x + s * .010, y - .034, z + .100), .0042) for s in (-1, 1)]; k.pipe([(x - .008, y - .037, z + .084), (x, y - .038, z + .081), (x + .008, y - .037, z + .084)], .0016, 'timber2', 4); k.lathe(x + .004, y - .002, [(.020, z + .121), (.0215, z + .124), (.0175, z + .150), (.0, z + .152)], 'heart', 12); k.ball(x + .004, y - .002, z + .155, .005, 'gold', 7)
        k.lathe(-.09, -.03, [(.024, .412), (.030, .418), (.038, .440), (.032, .440), (.026, .420)], 'gold2', 14); [k.lathe(-.09 + dx, -.03 + dy, [(.009, z_), (.010, z_ + .002), (.009, z_ + .004)], 'gold', 9) for dx, dy, z_ in ((0, 0, .424), (.010, .008, .427), (-.010, .004, .428), (.004, -.012, .431))]
def horse(k, x, y, z, a, m, s=1.0, mane='white', saddle='heart', run=0): # a small wooden horse that gallops
    with k.spin(x, y, a):
        g = lambda *p: tuple(q * s + (z if i == 2 else 0) for i, q in enumerate(p)); T = lambda P, r, c: ('t', [g(*p) for p in P], [q * s for q in r], c)
        L = [T([(q * .026, .060, -.022), (q * .028, .110, -.040 + o), (q * .026, .085, -.092 + o), (q * .026, .092, -.104 + o)], [.021, .013, .009, .011], m) for q, o in ((-1, .022), (1, .0))] + [T([(q * .028, -.062, -.018), (q * .030, -.098, -.050 - o), (q * .028, -.130, -.086 - o), (q * .028, -.126, -.102 - o)], [.026, .014, .009, .011], m) for q, o in ((-1, 0), (1, .012))]
        k.body([T([(0, -.070, .004), (0, -.03, -.002), (0, .02, -.004), (0, .062, .006)], [.043, .040, .040, .043], m), T([(0, .070, .020), (0, .100, .062), (0, .116, .096)], [.034, .025, .022], m), T([(0, .112, .100), (0, .150, .082), (0, .170, .068)], [.024, .017, .014], m), T([(-.011, .108, .118), (-.013, .108, .134)], [.007, .003], m), T([(.011, .108, .118), (.013, .108, .134)], [.007, .003], m)] + L, .0062 * s, 4, int(1500), 'heart')
        k.pipe([g(0, .116, .126), g(0, .090, .108), g(0, .072, .076), g(0, .050, .046)], [.006 * s, .013 * s, .014 * s, .006 * s], mane, 7, sq=.6); k.pipe([g(0, -.105, .022), g(0, -.140, .030), g(0, -.160, -.004), g(0, -.150, -.040)], [.008 * s, .015 * s, .014 * s, .002 * s], mane, 7); [k.eye(g(q * .017, .128, .102), .0042 * s) for q in (-1, 1)]
        k.body([('e', g(0, -.008, .036), (.036 * s, .042 * s, .013 * s), saddle)], .006 * s, 3, 260); [k.pipe([g(q * .036, -.004, .022), g(q * .043, -.002, -.010), g(q * .040, 0, -.034)], .0022 * s, 'gold', 4) for q in (-1, 1)]; k.pipe([g(-.020, .140, .092), g(0, .140, .104), g(.020, .140, .092), g(.017, .150, .074), g(0, .152, .066), g(-.017, .150, .074), g(-.020, .140, .092)], .0026 * s, 'gold', 4, False); [k.pipe([g(q * .019, .146, .084), g(q * .030, .09, .056), g(q * .014, .03, .046)], .0020 * s, 'gold', 4, False) for q in (-1, 1)]
Fine.horse = horse
def carousel():
    with Fine() as k:
        k.lathe(0, 0, [(.53, 0), (.53, .010), (.50, .018), (.50, .070), (.525, .080), (.525, .100), (.515, .106)], 'cloth1', 32); m = 24; [k.box(-.028, .028, -.003, .006, .026, .062, ('white', 'gold')[i % 2], .003, ax=(V((-sin(a), cos(a), 0)), E(a), Z), o=E(a) * .50) for i, a in enumerate([2 * pi * i / m for i in range(m)])]
        for i in range(24): a, b = 2 * pi * i / 24, 2 * pi * (i + 1) / 24; k.poly([E(a) * .10 + V((0, 0, .1065)), E(a) * .515 + V((0, 0, .1065)), E(b) * .515 + V((0, 0, .1065)), E(b) * .10 + V((0, 0, .1065))], Z, tint(('wood', 'wood2')[i % 2], .015))
        k.lathe(0, 0, [(.105, .106), (.105, .125), (.090, .135), (.085, .68), (.105, .70), (.115, .73)], 'white', 12, smooth=False)
        for i in range(12):
            a = 2 * pi * i / 12 + pi / 12; q = V((-sin(a), cos(a), 0)); o = E(a) * .086; k.poly([o - q * .015 + V((0, 0, .19)), o + q * .015 + V((0, 0, .19)), o + q * .015 + V((0, 0, .60)), o + V((0, 0, .625)), o - q * .015 + V((0, 0, .60))], E(a), 'pane' if 'pane' in PAL else 'cloth1'); k.pipe([o + V((0, 0, .19)) - q * .018, o + V((0, 0, .60)) - q * .018, o + V((0, 0, .632)), o + V((0, 0, .60)) + q * .018, o + V((0, 0, .19)) + q * .018, o + V((0, 0, .19)) - q * .018], .0035, 'gold', 4, False)
        for i in range(6):
            a = pi / 3 * i; z = .275 + .055 * (i % 2); p = E(a) * .355; k.pipe([p + V((0, 0, .106)), p + V((0, 0, .77))], .0085, 'gold2', 8); k.pipe([p + V((0, 0, .11 + .65 * t / 40)) + E(t * 1.0) * .0085 for t in range(41)], .0032, 'gold', 4, False); k.horse(p.x, p.y, z, a, ('white', 'plum', 'bread', 'white', 'cloth1', 'rose')[i], 1.12, ('gold', 'white', 'timber2')[i % 3], ('heart', 'gold', 'cloth1')[i % 3])
        k.ao = .15; n = 12; T = 5; prof = [(.60, .775), (.50, .825), (.36, .895), (.20, .985), (.075, 1.075)]
        for i in range(n):
            a, b = 2 * pi * i / n, 2 * pi * (i + 1) / n; c = ('heart', 'white')[i % 2]
            for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
                for h in range(3): u, v = a + (b - a) * h / 3, a + (b - a) * (h + 1) / 3; d = lambda t: .012 * sin(3 * pi * (t - a) / (b - a) / 3) if True else 0; P = [E(u) * r0 + Z * (z0 - d(u)), E(v) * r0 + Z * (z0 - d(v)), E(v) * r1 + Z * (z1 - d(v) * .7), E(u) * r1 + Z * (z1 - d(u) * .7)]; N = [E(u) * .55 + Z, E(v) * .55 + Z] * 1; k.poly(P, [N[0], N[1], N[1], N[0]], c); h_ = 1
            k.poly([E(a) * .60 + Z * .770, E(b) * .60 + Z * .770, E(b) * .09 + Z * .80, E(a) * .09 + Z * .80], -Z, mul(col('cream'), .9)); 
            for h in range(4): # a scalloped edge with a gold line
                u, v = a + (b - a) * h / 4, a + (b - a) * (h + 1) / 4; w = (u + v) / 2; c2 = ('white', 'heart')[(i * 4 + h) % 2]; P = [E(u) * .602 + Z * .782, E(v) * .602 + Z * .782, E(v) * .606 + Z * .725, E(w + (v - w) * .55) * .606 + Z * .706, E(w) * .606 + Z * .700, E(w - (v - w) * .55) * .606 + Z * .706, E(u) * .606 + Z * .725]; k.poly(P, E(w), c2); k.poly([p * .994 for p in P[:2]] + [p - E(w) * .004 for p in P[2:]], -E(w), mul(col(c2), .8))
            k.lathe(*(E(a) * .612).to_tuple()[:2], [(.0, .684), (.014, .690), (.019, .705), (.012, .722), (.006, .728)], 'glow', 8, smooth=True)
        k.pipe([E(2 * pi * i / 48) * .606 + Z * .784 for i in range(49)], .009, 'gold', 6, False); k.lathe(0, 0, [(.085, 1.055), (.092, 1.066), (.070, 1.085), (.030, 1.10), (.042, 1.125), (.046, 1.145), (.036, 1.170), (.010, 1.185)], 'gold', 14)
    flag(0, 0, 1.17, 'gold', .17)
def boot():
    with Fine() as k:
        k.body([('t', [(0, .05, .06), (0, .048, .14), (.002, .042, .22), (0, .040, .285)], [.066, .064, .072, .080], 'timber'), ('t', [(0, .045, .055), (0, -.03, .058), (0, -.085, .052)], [.062, .058, .058], 'timber'), ('e', (0, -.105, .056), (.062, .052, .046), 'timber')], .009, 6, 2200, 'timber'); 
        P = [(0, .118), (.050, .105), (.066, .06), (.060, .0), (.066, -.075), (.052, -.135), (0, -.160)]; P = P + [(-x, y) for x, y in P[-2:0:-1]]; [(k.poly([(x * 1.05, y, z1) for x, y in P], Z, 'timber2'), [k.poly([(P[i][0] * 1.05, P[i][1], z0), (P[(i + 1) % 12][0] * 1.05, P[(i + 1) % 12][1], z0), (P[(i + 1) % 12][0] * 1.05, P[(i + 1) % 12][1], z1), (P[i][0] * 1.05, P[i][1], z1)], V((P[i][0] + P[(i + 1) % 12][0], P[i][1] + P[(i + 1) % 12][1], 0)), c) for i in range(12)]) for z0, z1, c in ((0, .014, 'timber2'), (.014, .024, 'sack2'))]
        k.lathe(0, .040, [(.078, .270), (.090, .276), (.094, .292), (.088, .306), (.078, .310), (.070, .300)], 'sack2', 18); disc(k, 0, .04, .300, .074, 'soil', 16); c = .0
        for i in range(5): z = .118 + i * .036; y = -.022 - .006 * (i > 0) + .004 * i + (-.012 if i == 0 else 0); [(k.ball(s * .030, y + .006, z, .0055, 'gold2', 7)) for s in (-1, 1)]; i < 4 and [k.pipe([(s * .030, y + .003, z), (0, y - .010, z + .018), (-s * .030, y + .006, z + .036)], .0042, 'linen', 5, False) for s in (-1, 1)]
        [k.pipe([(0, -.034, .262), (s * .030, -.055, .280), (s * .052, -.050, .255), (s * .022, -.042, .258), (0, -.034, .262)], .0042, 'linen', 5, False) for s in (-1, 1)]; [k.pipe([(0, -.036, .262), (s * .018, -.052, .23), (s * .026, -.050, .195)], .004, 'linen', 5) for s in (-1, 1)]
        k.poly([(.0635, .03, .10), (.0640, .08, .10), (.0650, .078, .15), (.0650, .032, .148)], V((1, 0, 0)), 'heart'); k.pipe([(0, .125, .27), (0, .150, .30), (0, .128, .33), (0, .108, .30)], .005, 'timber2', 5)
    blooms(0, .04, .345, .115, 14, 9, ('white', 'gold', 'lilac'))
    with Fine() as k: k.ivytrail(.085, .03, .31, .12, 0); k.ivytrail(-.05, .115, .31, .15, 2.2); shroom_ = None
    shroom(.12, .06, .45); tuft(-.1, -.06)
def hang_lantern(k, x, y, z0, z): k.pipe([(x, y, z0), (x, y, z)], .0022, 'iron', 4, False)
def lanterntree():
    q = B(2); tips = []
    with Fine() as k:
        k.pipe([(0, 0, 0), (.015, .0, .12), (-.012, .01, .26), (.010, -.005, .40), (0, 0, .52)], [.058, .044, .040, .036, .030], 'bark', 10); [k.pipe([(cos(a) * .02, sin(a) * .02, .055), (cos(a) * .065, sin(a) * .065, .022), (cos(a) * .125, sin(a) * .125, .002)], [.030, .020, .006], 'bark', 7) for a in (.3, 1.5, 2.8, 3.9, 5.2)]
        for i, (a, r, z) in enumerate(((.2, .21, .66), (1.4, .19, .70), (2.6, .22, .64), (3.8, .20, .68), (5.0, .22, .65), (0, .03, .82))): e = E(a); p = e * r + Z * z; k.pipe([(0, 0, .42 + .02 * i), tuple(e * r * .45 + Z * (z - .13)), tuple(p)], [.024, .016, .008], 'bark', 7); tips.append(p)
    [ball(tuple(p + Z * .05), .115 + .015 * (i % 2), ('leafg', 'leaf2', 'leaf')[i % 3], (1.05, 1.05, .78)) for i, p in enumerate(tips)]; ball((0, 0, .80), .15, 'leafg', (1.1, 1.1, .75))
    for i in range(7):
        a = 2 * pi * i / 7 + .2; z = .47 + .055 * (i % 3); x, y = cos(a) * .25, sin(a) * .25
        with Fine() as k: hang_lantern(k, x, y, .68, z + .05)
        glowball(x, y, z, .85)
    bushy(.13, .06, .4); shroom(-.10, -.09, .5); shroom(-.14, -.05, .35, 'cap2')
def harvestcrown():
    q = B(8)
    with Fine() as k:
        k.foot(0, 0, .09); k.lathe(0, 0, [(.024, .045), (.028, .06), (.020, .08), (.018, .70), (.026, .715), (.026, .73), (.016, .745), (.016, .81)], 'oakm', 9); k.pipe([V((0, 0, .09 + .58 * t / 40)) + E(t * .62) * .021 for t in range(41)], .006, 'heart', 4, False); r = .205; zz = .655
        k.pipe([E(2 * pi * i / 30) * r + Z * zz for i in range(31)], .030, 'hay', 7, False)
        for i in range(150): a = 2 * pi * i / 150 * 5 % (2 * pi) + q.uniform(-.1, .1); t = q.uniform(0, 6.3); e = E(a); o = e * r + Z * zz + (e * cos(t) + Z * sin(t)) * .030; d = (V((-sin(a), cos(a), 0)) + (e * cos(t) + Z * sin(t)) * .55).normalized(); [k.lathe(*(lambda p: (p.x, p.y))(o + d * j * .017), (lambda p: [(.001, p - .010), (.0095, p), (.001, p + .015)])((o + d * j * .017).z), tint(('wheat', 'wheat2')[i % 2], .03), 5, smooth=True) for j in range(3)]
        for i in range(12): a = 2 * pi * i / 12; p = E(a) * (r + .034) + Z * (zz + .012 * (-1) ** i); j = i % 4; apple(k, *p, .020, 'heart') if j == 0 else (pumpkin_(k, p.x, p.y, p.z - .016, .024) if j == 1 else flower_(k, p + E(a) * .008, .026, ('white', 'gold')[(i // 4) % 2], a) if j == 2 else k.leafy(p, .026, 10))
        [k.ribbon([Z * .77 + E(a) * .02, Z * .755 + E(a) * .10, Z * .70 + E(a) * .19], .018, 'heart') for a in [pi / 2 * i + .4 for i in range(4)]]
        for i in range(8): a = 2 * pi * i / 8 + .2; e = E(a) * (r + .02); w = V((-sin(a), cos(a), 0)); k.ribbon([e + Z * (zz - .02 - .038 * j) + E(a) * .016 * sin(j * 1.3 + i) for j in range(6)], .022, ('heart', 'gold', 'cloth1', 'white')[i % 4], w)
        k.lathe(0, 0, [(.012, .805), (.030, .822), (.036, .845), (.028, .868), (.0, .880)], 'gold', 12); smallstones(k, .10, 6)
def maypole():
    with Fine() as k:
        k.lathe(0, 0, [(.125, 0), (.125, .022), (.112, .032), (.095, .036), (.090, .060), (.060, .070), (.03, .074)], 'stone3', 16); k.lathe(0, 0, [(.027, .06), (.024, 1.17)], 'white', 14)
        for b in (0, pi): # the red band winds up
            P = [(b + t * .5, .075 + 1.08 * t / 52) for t in range(53)]
            for (a0, z0), (a1, z1) in zip(P, P[1:]): r = .0275; k.poly([E(a0) * r + Z * z0, E(a1) * r + Z * z1, E(a1) * r + Z * (z1 + .038), E(a0) * r + Z * (z0 + .038)], [E(a0), E(a1), E(a1), E(a0)], 'heart')
        k.pipe([E(2 * pi * i / 24) * .12 + Z * 1.13 for i in range(25)], .016, 'ivy', 6, False); 
        for i in range(16): a = 2 * pi * i / 16; p = E(a) * .125 + Z * 1.135; k.leafy(p, .034, 11); i % 2 and flower_(k, p + E(a) * .030, .024, ('rose', 'white', 'gold', 'heart')[i // 2 % 4], a)
        for i in range(8):
            a = pi / 4 * i; P = [E(a + t * .35) * (.12 + .42 * t) + Z * (1.12 - .98 * t ** .8 - .10 * sin(pi * t)) for t in [j / 12 for j in range(13)]]; k.ribbon(P, .026, ('heart', 'gold', 'cloth1', 'white')[i % 4]); e = P[-1]; k.pipe([(e.x, e.y, e.z), (e.x * 1.01, e.y * 1.01, 0)], .009, 'oakm', 6)
        k.lathe(0, 0, [(.014, 1.165), (.034, 1.18), (.040, 1.205), (.030, 1.230), (.012, 1.24), (.014, 1.25), (.0, 1.275)], 'gold', 12)
    for a in (.5, 1.9, 3.2, 4.4, 5.6): flowerbed(cos(a) * .13 - .03, sin(a) * .13, 2, .06, seed=int(a * 9))
def streettree():
    with Fine() as k:
        for i in range(8): a = 2 * pi * i / 8; k.box(-.046, .046, -.022, .008, .0, .085, tint(('stone3', 'stone', 'base3')[i % 3], .02), .007, ax=(V((-sin(a), cos(a), 0)), E(a), Z), o=E(a) * .106)
        k.lathe(0, 0, [(.112, .082), (.126, .088), (.126, .100), (.116, .106), (.098, .106), (.094, .094)], 'stone3', 8, .003); disc(k, 0, 0, .096, .10, 'soil', 14); k.pipe([(0, 0, .08), (.010, 0, .20), (-.006, .004, .32), (0, 0, .46)], [.026, .019, .017, .015], 'bark', 9); [k.pipe([(0, 0, .36 + .02 * i), tuple(E(a) * .05 + Z * .44), tuple(E(a) * .09 + Z * .50)], [.012, .009, .005], 'bark', 6) for i, a in enumerate((.4, 2.4, 4.4))]
    ball((0, 0, .53), .15, 'leafg', (1, 1, .92)); ball((.07, -.05, .60), .085, 'leaf2', (1, 1, .85)); ball((-.08, .03, .58), .08, 'leaf', (1, 1, .85)); flowerbed(-.06, -.055, 3, .055, .0, 2); flowerbed(-.03, .055, 2, .06, .0, 5)
def skylight(): # a paper light that floats
    with Fine() as k: k.lathe(0, 0, [(.036, -.050), (.044, -.044), (.058, .0), (.060, .025), (.050, .046), (.026, .056)], 'glow', 10, smooth=False); k.lathe(0, 0, [(.034, -.056), (.039, -.054), (.039, -.046), (.034, -.044)], 'timber2', 12); [k.pipe([E(a) * r + Z * z for r, z in ((.038, -.048), (.0590, .0), (.0610, .025), (.0510, .047), (.026, .0575))], .0014, 'timber2', 3, False) for a in [2 * pi * i / 10 for i in range(10)]]; k.lathe(0, 0, [(.026, .052), (.028, .058), (.010, .063)], 'timber2', 10)
def crates(): deco.crates(); goods_ = None; sack(.18, .10, .8); tuft(-.2, -.1)
# ---------------------------------------------------------------- from the forest and the mountains
def mushroomlamp():
    with Fine() as k:
        k.lathe(0, 0, [(.0, 0), (.115, .0), (.112, .012), (.085, .028), (.0, .036)], 'moss', 14); k.leafy((0, 0, .015), .10, 60, ('moss', 'moss3', 'moss2'), .016); k.pipe([(0, 0, .02), (.012, 0, .14), (.004, .004, .28), (0, 0, .43)], [.052, .034, .028, .034], 'white', 13); k.lathe(0, 0, [(.032, .345), (.070, .322), (.074, .326), (.060, .342), (.033, .362)], 'white', 16)
        k.lathe(0, 0, [(.030, .432), (.155, .420), (.170, .432)], 'shine', 22); [k.poly([E(a) * .034 + Z * .428, E(a) * .160 + Z * .4185, E(a) * .160 + Z * .428], V((-sin(a), cos(a), 0)) * g, 'glow') for a in [2 * pi * i / 30 for i in range(30)] for g in (-1, 1)]
        k.lathe(0, 0, [(.166, .426), (.178, .434), (.180, .450), (.166, .490), (.130, .535), (.080, .566), (.030, .578), (.0, .580)], 'cap', 24); f = lambda r: .435 + .145 * math.sqrt(max(0, 1 - (r / .182) ** 2))
        for i in range(17): a = 2.4 * i; r = .165 * math.sqrt((i + .3) / 17); s = R.uniform(.012, .024) * (1.1 - r * 2); k.ball(cos(a) * r, sin(a) * r, f(r) - .002, s, 'white', 9, .5)
        [k.ball(.09 * cos(a), .09 * sin(a), z, .007, 'shine', 7) for a, z in ((.4, .36), (2.0, .31), (3.6, .37), (5.1, .29))]; [k.pipe([(.09 * cos(a), .09 * sin(a), z + .006), (.09 * cos(a), .09 * sin(a), .43)], .0011, 'white', 3, False) for a, z in ((.4, .36), (2.0, .31), (3.6, .37), (5.1, .29))]
    shroom(.12, -.06, .8); shroom(-.1, -.09, .6, 'cap2'); shroom(-.13, -.02, .4); tuft(.03, -.13)
def owl():
    with Fine() as k:
        log_(k, (0, 0, 0), (.006, 0, .262), .085, 'bark', 13); [k.pipe([tuple(E(a) * .06 + Z * .06), tuple(E(a) * .10 + Z * .02), tuple(E(a) * .15)], [.028, .018, .005], 'bark', 7) for a in (-.4, 1.0, 2.4, 3.5, 4.6)]; k.leafy((-.05, .05, .262), .035, 16, ('moss', 'moss3', 'moss2'), .013); b = .262
        k.body([('e', (0, .005, b + .085), (.072, .064, .088), 'owl1'), ('e', (0, -.004, b + .170), (.066, .058, .052), 'owl1'), ('e', (0, -.030, b + .070), (.050, .042, .066), 'owl3')] + [q for s in (-1, 1) for q in (('e', (s * .029, -.036, b + .176), (.030, .022, .030), 'owl3'), ('t', [(s * .040, .0, b + .205), (s * .056, .002, b + .240)], [.014, .003], 'owl2'))] + [('t', [(0, .055, b + .03), (0, .080, b - .03)], [.030, .018], 'owl2')], .006, 4, 2400)
        for s in (-1, 1):
            c = V((s * .029, -.058, b + .176)); k.ball(*c, .0185, 'gold', 11, .98); k.ball(c.x, c.y - .0105, c.z, .0115, 'hair3', 9); k.ball(c.x - .004, c.y - .0205, c.z + .005, .0038, 'white', 6)
            for r in range(5): # wings of feathers
                for j in range(3): p = V((s * (.070 - .003 * r), -.030 + j * .026 + .010 * r * .4, b + .125 - .024 * r)); e = V((s, -.25 + j * .3, .15)).normalized(); w = V((0, 1, 0)); d = V((-s * .12, .12, -1)).normalized(); k.poly([p - w * .015 + e * .004, p + w * .015 + e * .004, p + w * .012 + d * .034 + e * .006, p + d * .046 + e * .004, p - w * .012 + d * .034 + e * .006], e, tint(('owl2', 'timber2', 'owl1')[(r + j) % 3], .02))
            [k.pipe([(s * .026 + t * .009, -.050, b + .010), (s * .026 + t * .012, -.072, b + .004)], [.0065, .003], 'beak', 5) for t in (-1, 0, 1)]
        k.pipe([(0, -.066, b + .168), (0, -.080, b + .160), (0, -.078, b + .143)], [.009, .007, .001], 'beak', 6)
        for r in range(4): [k.poly([(x - .009, -.0725 + .006 * r * .3 + abs(x) * .25, b + .108 - r * .024), (x + .009, -.0725 + .006 * r * .3 + abs(x) * .25, b + .108 - r * .024), (x, -.0755 + .006 * r * .3 + abs(x) * .25, b + .094 - r * .024)], V((0, -1, .1)), 'owl1') for x in [(-1.5 + j + (r % 2) * .5) * .020 for j in range(3 + (r % 2 == 0))]]
    tuft(.12, -.04); shroom(.10, -.10, .45)
def crystals():
    def gem(k, x, y, h, r, tx, ty, m, t=0.0): # a six-sided stone with cut shoulders
        c = tint(m, .02); d = V((tx, ty, 1)).normalized(); u = d.orthogonal().normalized(); w = d.cross(u); g = lambda i, q: u * cos(pi / 3 * i + t) * q + w * sin(pi / 3 * i + t) * q; o = V((x, y, .03)); rs = [(0, r * .82), (h * .74, r), (h * .80, r * .97)]; q = B(int(h * 999)); top = o + d * h + u * r * .15
        for i in range(6):
            n = g(i + .5, 1).normalized(); f = .90 + .16 * ((i * 7) % 3) / 2
            for (a, ra), (b, rb) in zip(rs, rs[1:]): k.poly([o + d * a + g(i, ra), o + d * a + g(i + 1, ra), o + d * b + g(i + 1, rb), o + d * b + g(i, rb)], n, mul(c, f))
            k.poly([o + d * rs[2][0] + g(i, rs[2][1]), o + d * rs[2][0] + g(i + 1, rs[2][1]), top], (n + d * .8).normalized(), mul(c, f * 1.10)); e0, e1 = o + d * h * .06 + g(i, r * .90), o + d * rs[1][0] + g(i, r * 1.0); s = (e1 - e0).normalized().cross(g(i, 1).normalized()) * r * .05; k.poly([e0 - s + g(i, .001), e0 + s + g(i, .001), e1 + s + g(i, .001), e1 - s + g(i, .001)], g(i, 1), mul(c, 1.25))
    with Fine() as k:
        [k.rock(*a) for a in ((0, .03, .26, .21, .11, 'stone2', .012, 4), (.13, -.03, .13, .11, .08, 'stone', .010, 5), (-.13, -.02, .12, .10, .075, 'stone3', .010, 6), (.02, -.11, .11, .09, .05, 'stone', .010, 7))]; k.ao = .5
        for a in ((0, .02, .44, .056, .02, .02, 'shineblue', .2), (.075, .0, .30, .042, .42, -.06, 'crystal2', .5), (-.075, .015, .33, .043, -.38, .02, 'crystal', .1), (.015, -.065, .20, .034, .10, -.42, 'shineblue', .3), (.02, .095, .26, .036, .10, .40, 'crystal2', .7), (-.055, -.055, .17, .028, -.45, -.35, 'crystal2', .4), (.105, -.055, .15, .026, .55, -.4, 'crystal', .2), (-.12, .05, .16, .026, -.7, .3, 'shineblue', .0)): gem(k, *a)
        k.ao = 1; k.leafy((-.11, -.06, .045), .035, 18, ('moss', 'moss3', 'moss2'), .012); [gem(k, x, y, .05, .010, a, b, 'crystal') for x, y, a, b in ((.17, -.10, .3, -.2), (-.19, -.06, -.4, -.1), (.08, -.17, .1, -.5))]
    tuft(.19, .02)
def bigbell():
    with Fine() as k:
        for s in (-1, 1): [k.pipe([(s * .175, .0, .53), (s * .19, y * .5, .28), (s * .20, y, .035)], [.019, .021, .022], 'darkwood', 8) for y in (-.10, .10)]; k.box(s * .20 - .032, s * .20 + .032, -.15, .15, 0, .040, 'darkwood', .008); k.box(s * .194 - .012, s * .194 + .012, -.062, .062, .20, .225, 'timber', .004); [k.ball(s * .20, y, .042, .009, 'iron', 8) for y in (-.13, .13)]
        k.box(-.235, .235, -.030, .030, .515, .565, 'darkwood', .008); [k.bent((s * .165, .40), (s * .09, .515), s * .012, .022, .012, 'timber') for s in (-1, 1)]; [k.box(s * .11 - .012, s * .11 + .012, -.034, .034, .510, .570, 'iron', .003) for s in (-1, 1)]
        old = C['ridge']; C['ridge'] = col('slate2'); [k.slope((-.27, g * .125, .568), (1, 0, 0), (0, -g * .125, .085), .54, .151, None, tw=.052, tl=.052, c='slate') for g in (-1, 1)]; k.ridge((-.27, 0, .672), (.27, 0, .672), .016); C['ridge'] = old
        for e, q in ((-.235, 3), (.235, 1)):
            with k.at(e, 0, 0, q): k.poly([(-.105, 0, .572), (.105, 0, .572), (0, 0, .650)], V((0, 1, 0)), 'timber'); k.barge(.25, .085, .566, .036, 'darkwood', .024)
        z = .215; k.lathe(0, 0, [(.112, z + .012), (.124, z), (.137, z + .002), (.139, z + .014), (.130, z + .030), (.116, z + .060), (.101, z + .105), (.092, z + .155), (.084, z + .195), (.068, z + .220), (.038, z + .234), (.0, z + .238)], 'gold', 26); [k.lathe(0, 0, [(r - .002, h - .005), (r + .005, h - .002), (r + .005, h + .002), (r - .002, h + .005)], 'gold2', 26) for r, h in ((.127, z + .036), (.1215, z + .048), (.0895, z + .168), (.0870, z + .180))]
        for i in range(8): a = 2 * pi * i / 8; e, w = E(a), V((-sin(a), cos(a), 0)); p = e * .1055 + Z * (z + .108); n = (e + Z * .3).normalized(); [k.poly([p + n * .006, p + (w * cos(t - .6) + Z * sin(t - .6)) * .009 + n * .001, p + (w * cos(t) + Z * sin(t)) * .022 + n * .001, p + (w * cos(t + .6) + Z * sin(t + .6)) * .009 + n * .001], n, 'gold2') for t in [pi / 2 + 2 * pi * j / 5 for j in range(5)]]
        k.pipe([(0, 0, z + .19), (0, 0, z + .01)], .006, 'iron2', 6); k.ball(0, 0, z - .012, .024, 'iron2', 11); [k.pipe([(s * .024, 0, z + .232), (s * .030, 0, z + .270), (0, 0, .515)], .009, 'iron', 6) for s in (-1, 1)]; k.pipe([(0, 0, z - .03), (.004, 0, z - .08), (0, 0, z - .13)], .005, 'sack2', 5); k.lathe(0, 0, [(.0, z - .165), (.012, z - .160), (.007, z - .128)], 'heart', 8)
    boulder(.27, -.08, .035); tuft(-.27, -.08)
def gnome():
    with Fine() as k:
        k.body([('t', [(0, 0, .035), (0, 0, .11), (0, 0, .185)], [.078, .076, .056], 'cloth1')] + [('t', [(s * .058, 0, .180), (s * .100, -.012, .145), (s * .098, -.055, .130)], [.027, .023, .021], 'cloth1') for s in (-1, 1)], .008, 5, 1500); k.lathe(0, 0, [(.083, .068), (.0865, .072), (.0865, .092), (.082, .096)], 'timber2', 18); k.box(-.017, .017, -.094, -.084, .066, .098, 'gold', .004)
        k.body([('e', (s * .042, -.030, .022), (.036, .056, .026), 'timber') for s in (-1, 1)], .008, 4, 500); k.body([('e', (0, 0, .245), (.060, .056, .056), 'skin'), ('e', (0, -.060, .243), (.019, .017, .016), 'rose')] + [('e', (s * .036, -.044, .235), (.018, .014, .014), 'rose') for s in (-1, 1)] + [('e', (s * .060, 0, .243), (.013, .010, .018), 'skin') for s in (-1, 1)], .006, 3, 900); [k.eye((s * .024, -.0535, .263), .0068) for s in (-1, 1)]; [k.ball(s * .102, -.066, .130, .020, 'skin', 9) for s in (-1, 1)]
        for i in range(17): t = -1 + 2 * i / 16; a = -pi / 2 + t * 1.15; o = E(a) * .054 + Z * (.232 + .012 * abs(t)); L = .125 * (1 - .55 * abs(t)); k.pipe([o, o + E(a) * .016 - Z * L * .4, o + V((-t * .010, -.026, -L * .75)), o + V((-t * .024, -.018, -L))], [.011, .014, .011, .001], tint('white', .02), 6)
        [k.pipe([(s * .004, -.066, .229), (s * .026, -.069, .222), (s * .046, -.056, .230)], [.009, .008, .002], 'white', 6) for s in (-1, 1)]; [k.pipe([(s * .013, -.057, .280), (s * .034, -.050, .282)], [.005, .003], 'white', 5) for s in (-1, 1)]
        k.pipe([(0, .004, .268), (0, .005, .300), (.004, .008, .36), (.016, .014, .42), (.040, .020, .455)], [.069, .064, .042, .018, .003], 'heart', 16); k.pipe([(.068 * cos(a), .004 + .068 * sin(a), .272) for a in [2 * pi * i / 20 for i in range(21)]], .010, mul(col('heart'), .88), 6, False); k.ball(.042, .020, .456, .010, 'gold', 8)
        k.pipe([(.108, -.070, .02), (.112, -.068, .15), (.118, -.064, .31)], .0072, 'oakl', 7); k.pipe([(.098, -.064, .312), (.138, -.064, .312)], .007, 'oakm', 6); k.lathe(.107, -.071, [(.004, -.0), (.024, .010), (.026, .048), (.008, .058)], 'iron2', 4, .002); k.lathe(-.115, -.085, [(.0, .070), (.030, .078), (.034, .10), (.030, .110)], 'sack2', 10) if False else None
    flowerbed(-.13, -.05, 1, seed=4); shroom(-.12, .04, .5)
def cat():
    with Fine() as k:
        k.body([('e', (0, 0, .034), (.190, .175, .036), 'heart')], .012, 6, 900); k.pipe([(.188 * cos(a), .173 * sin(a), .034) for a in [2 * pi * i / 28 for i in range(29)]], .0055, 'gold', 5, False); [(k.ball(.194 * cos(a), .18 * sin(a), .034, .012, 'gold', 8), [k.pipe([(.20 * cos(a), .186 * sin(a), .034), (.225 * cos(a + d), .208 * sin(a + d), .018)], [.004, .001], 'gold', 4) for d in (-.08, 0, .08)]) for a in (.7, 2.4, 3.8, 5.5)]
        z = .052; T = [(.10, .055, z + .04), (.125, -.01, z + .028), (.095, -.072, z + .026), (.030, -.100, z + .026), (-.035, -.098, z + .026)]
        k.body([('e', (.035, .020, z + .055), (.092, .076, .058), 'furf'), ('e', (-.035, .018, z + .055), (.070, .066, .052), 'furf'), ('e', (-.088, -.030, z + .062), (.048, .046, .042), 'furf'), ('e', (-.110, -.062, z + .050), (.024, .020, .017), 'furw'), ('t', T, [.022, .022, .021, .019, .012], 'furf'), ('t', [(-.05, -.052, z + .020), (-.095, -.082, z + .016)], [.020, .016], 'furw'), ('e', (.055, -.045, z + .030), (.044, .034, .030), 'furf')] + [('t', [(-.088 + dx, -.030 + dy, z + .092), (-.088 + dx * 1.35, -.030 + dy * 1.35, z + .124)], [.017, .003], 'furf') for dx, dy in ((.026, -.016), (-.016, .026))], .0068, 5, 3200)
        for x, w in ((.095, .048), (.060, .062), (.022, .064), (-.015, .054)): k.pipe([(x + .004 * sin(j), .020 + w * cos(t), z + .056 + .0565 * sin(t) * (1 - .3 * abs(x - .035) / .09)) for j, t in enumerate([.45 + 2.2 * i / 10 for i in range(11)])], [.001] + [.0055] * 9 + [.001], mul(col('furf'), .72), 5, False, .6)
        a = V((-.75, -.66, 0)).normalized(); w = V((-a.y, a.x, 0)); h = V((-.088, -.030, z + .066)); [k.pipe([h + a * .043 + w * s * .024 + Z * .008, h + a * .046 + w * s * .016 + Z * .003, h + a * .044 + w * s * .007 + Z * .007], .0022, 'hair3', 4) for s in (-1, 1)]; k.ball(*(h + a * .056 - Z * .008), .0055, 'rose', 7); [k.pipe([h + a * .050 + w * s * .012 - Z * .013, h + a * .040 + w * s * .050 - Z * (.010 + .006 * j)], .0009, 'white', 3) for s in (-1, 1) for j in (0, 1)]
        k.ball(.16, -.10, .092, .026, 'cloth1', 11); [k.pipe([(.16 + .0262 * (cos(t) * u + 0 * v), -.10 + .0262 * (sin(t) * u), .092 + .0262 * v) for t in [2 * pi * i / 12 for i in range(13)]], .0022, mul(col('cloth1'), .8), 3, False) for u, v in ((.95, .3), (1, 0), (.95, -.3))]; k.pipe([(.17, -.12, .075), (.20, -.17, .010), (.15, -.21, .005), (.10, -.20, .005), (.08, -.23, .005)], .0022, 'cloth1', 4)
def bigdice():
    with Fine() as k:
        for x, y, z, a, m, d in ((-.12, .03, .13, .3, 'white', 'heart'), (.15, -.06, .11, -.35, 'heart', 'white')):
            with k.spin(x, y, a):
                k.ao = .18; h = z; k.box(-h, h, -h, h, 0, 2 * h, m, .020); r = h * .165; g = h * .52; AX = [(V((0, 0, 1)), V((1, 0, 0)), V((0, 1, 0)), 5), (V((0, -1, 0)), V((1, 0, 0)), Z, 3), (V((1, 0, 0)), V((0, 1, 0)), Z, 2), (V((-1, 0, 0)), V((0, 1, 0)), Z, 4), (V((0, 1, 0)), V((1, 0, 0)), Z, 6)]; S = {5: [(-1, -1), (1, 1), (0, 0), (-1, 1), (1, -1)], 3: [(-1, -1), (0, 0), (1, 1)], 2: [(-1, 1), (1, -1)], 4: [(-1, -1), (1, 1), (-1, 1), (1, -1)], 6: [(u, v) for u in (-1, 1) for v in (-1, 0, 1)]}
                for n, u, v, c in AX: # a thin gold line and dots that go into the wood
                    o = V((0, 0, h)) + n * (h + .0006); e = h * .84; [k.pipe([o + (u * p + v * q) * e for p, q in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))], .0026, 'gold', 4, False)]
                    for p, q in S[c]: f = o + (u * p + v * q) * g; W = [u * cos(t) + v * sin(t) for t in [2 * pi * i / 14 for i in range(14)]]; k.poly([f + w * r * .8 + n * .0008 for w in W], n, mul(col(d), .92)); [k.poly([f + W[i] * r * .8 + n * .0008, f + W[(i + 1) % 14] * r * .8 + n * .0008, f + W[(i + 1) % 14] * r * 1.05 + n * .003, f + W[i] * r * 1.05 + n * .003], (n - W[i] * .7).normalized(), d) for i in range(14)]; [k.poly([f + W[i] * r * 1.05 + n * .003, f + W[(i + 1) % 14] * r * 1.05 + n * .003, f + W[(i + 1) % 14] * r * 1.15 + n * .0, f + W[i] * r * 1.15], (n + W[i] * .7).normalized(), d) for i in range(14)]
        k.lathe(-.02, -.19, [(.024, 0), (.025, .003), (.024, .007)], 'gold', 14); k.lathe(-.005, -.185, [(.024, .007), (.025, .010), (.024, .014)], 'gold2', 14); k.lathe(.04, -.22, [(.024, 0), (.025, .003), (.024, .007)], 'gold', 14)
    tuft(-.27, -.05); tuft(.27, .06)
def swing():
    with Fine() as k:
        for s in (-1, 1): [k.pipe([(s * .31, y, 0), (s * .285, y * .55, .40), (s * .262, y * -.05, .82)], [.022, .019, .016], tint('oakm', .02), 8) for y in (-.18, .18)]; k.pipe([(s * .292, -.115, .30), (s * .292, .115, .30)], .011, 'oakl', 6); [k.rock(s * .31 + .02 * s, y, .06, .05, .04, 'stone3', .006, int(y * 99 + s)) for y in (-.18, .18)]
        k.pipe([(-.35, 0, .79), (0, 0, .797), (.35, 0, .79)], [.020, .023, .020], 'oakm', 9); g = lambda t: .79 - .545 * t
        for s in (-1, 1): k.pipe([(s * .13, 0, .79), (s * .132, -.03, .50), (s * .13, -.055, .245)], .0055, 'sack2', 6); k.pipe([(s * .13 + .026 * cos(a) * .0, .024 * cos(a), .797 + .027 * sin(a)) for a in [2 * pi * i / 10 for i in range(11)]], .0055, 'sack2', 5, False); k.ball(s * .13, -.055, .232, .011, 'sack2', 7)
        k.box(-.165, .165, -.115, .005, .240, .260, 'heart', .006); [k.box(-.150, .150, y - .001, y + .001, .2598, .2612, mul(col('heart'), .8), 0) for y in (-.085, -.055, -.025)]
        for i in range(20): x = -.30 + .60 * i / 19; k.leafy((x, .004 * sin(i * 2), .812 + .006 * (i % 2)), .034, 11, ('ivy', 'leafg', 'ivy2')); i % 2 and flower_(k, V((x, -.032, .822)), .020, ('rose', 'white', 'gold')[i // 2 % 3], -pi / 2)
        [k.ivytrail(s * .272, -.03 * s, .78, l, -pi / 2) for s, l in ((-1, .30), (1, .20))]
        k.body([('e', (.05, -.055, .292), (.022, .020, .026), 'bread'), ('e', (.05, -.060, .328), (.021, .019, .019), 'bread'), ('e', (.05, -.076, .323), (.010, .008, .008), 'sack')] + [('e', (.05 + s * .017, -.056, .344), (.008, .006, .008), 'bread') for s in (-1, 1)] + [('t', [(.05 + s * .012, -.06, .274), (.05 + s * .018, -.088, .268)], [.010, .009], 'bread') for s in (-1, 1)] + [('t', [(.05 + s * .018, -.056, .305), (.05 + s * .030, -.068, .290)], [.008, .007], 'bread') for s in (-1, 1)], .0045, 3, 900); [k.eye((.05 + s * .008, -.078, .332), .0026) for s in (-1, 1)] # somebody left their bear
def goldacorn():
    with Fine() as k:
        z = k.pedestal(.17, .16); k.lathe(0, 0, [(.0, z), (.030, z + .004), (.045, z + .018), (.030, z + .034)], 'gold2', 16); k.lathe(0, 0, [(.0, z + .016), (.010, z + .020), (.030, z + .034), (.080, z + .070), (.115, z + .120), (.128, z + .180), (.126, z + .230), (.118, z + .262)], 'gold', 28); b = z + .245
        k.lathe(0, 0, [(.112, b - .012), (.146, b - .004), (.154, b + .014)], 'bronze2', 28); f = lambda t: (.152 * cos(t), b + .012 + .092 * sin(t)); k.lathe(0, 0, [f(pi / 2 * i / 7) for i in range(8)], 'bronze2', 24)
        for r in range(6): # scales in rows
            t0, t1 = .02 + r * .235, .02 + (r + 1.35) * .235; n = max(6, int(24 * cos(t0) + 2))
            for i in range(n): a = 2 * pi * (i + r % 2 * .5) / n; q = pi / n * .96; (r0, z0), (r1, z1) = f(t0), f(min(t1, 1.5)); e = E(a); nn = (e * cos(t0 + .1) + Z * sin(t0 + .1)).normalized(); k.poly([E(a - q) * r1 + Z * z1, E(a + q) * r1 + Z * z1, E(a + q) * (r0 + .3 * (r1 - r0)) + Z * (z0 + .3 * (z1 - z0)) + nn * .008, e * r0 + Z * z0 + nn * .012, E(a - q) * (r0 + .3 * (r1 - r0)) + Z * (z0 + .3 * (z1 - z0)) + nn * .008], [nn - V((-sin(a), cos(a), 0)) * .3, nn + V((-sin(a), cos(a), 0)) * .3, nn + V((-sin(a), cos(a), 0)) * .4, nn - Z * .2, nn - V((-sin(a), cos(a), 0)) * .4], tint(('bronze', 'bronze2')[(i + r) % 2], .02))
        k.pipe([(0, 0, b + .09), (.006, 0, b + .125), (.026, 0, b + .150)], [.016, .011, .014], 'bronze2', 8)
        for s in (-1, 1): # two oak leaves at its foot
            for g in (-1, 1): P = [(0, 0), (.035, .022), (.050, .014), (.075, .036), (.092, .022), (.115, .030), (.150, 0)]; A = [V((s * (.02 + u), -.09 - v * g, z + .006 + .020 * sin(u * 20) + .004)) for u, v in P]; k.poly(A, Z + V((0, -g * .3, 0)), 'gold2' if g > 0 else 'gold')
        k.ivytrail(.14, .14, z - .01, .10, .8); smallstones(k, .23, 5)
def balloon():
    with Fine() as k:
        for j in range(6): # a woven basket
            z = .018 + j * .024; r = .098 + .002 * j; [[k.box(u - .0165, u + .0165, -.005, .005, z, z + .022, tint('wood2', .025), .004, ax=(V((1, 0, 0)), V((0, 1, 0)), Z) if q % 2 == 0 else (V((0, 1, 0)), V((1, 0, 0)), Z), o=(0, (-1, 0, 1, 0)[q] * r, 0) if q % 2 == 0 else ((0, 1, 0, -1)[q] * r, 0, 0)) for u in [-.080 + .032 * i + (j % 2) * .016 for i in range(6 - j % 2)]] for q in range(4)]
        k.box(-.095, .095, -.095, .095, .008, .022, 'timber2', .003); [k.pipe([(-.108, y, .168), (.108, y, .168)], .013, 'leather' if 'leather' in PAL else 'timber', 8) for y in (-.106, .106)]; [k.pipe([(x, -.108, .168), (x, .108, .168)], .013, 'leather' if 'leather' in PAL else 'timber', 8) for x in (-.106, .106)]
        [k.pipe([(a * .100, b * .100, .17), (a * .118, b * .118, .30), (a * .128, b * .128, .445)], .0035, 'sack2', 5, False) for a in (-1, 1) for b in (-1, 1)]; [k.pipe([tuple(E(t) * .128 + Z * .30) for t in [2 * pi * i / 16 for i in range(17)]], .002, 'sack2', 3, False)] if False else None
        k.lathe(0, 0, [(.026, .235), (.032, .240), (.030, .262), (.020, .266)], 'iron2', 10); k.lathe(0, 0, [(.015, .262), (.022, .285), (.013, .318), (.0, .345)], 'glow', 9); [k.pipe([tuple(E(t) * .03 + Z * .25), tuple(E(t) * .13 + Z * .40)], .002, 'iron', 4, False) for t in (.8, 2.36, 3.9, 5.5)]
        for a in (0, pi / 2, pi, 3 * pi / 2): x, y = cos(a) * .135, sin(a) * .135; k.sack(x, y, .62) if False else k.body([('e', (x, y, .085), (.027, .027, .036), 'sack'), ('t', [(x, y, .115), (x * .95, y * .95, .150)], [.010, .008], 'sack2')], .008, 3, 260); k.pipe([(x, y, .13), (x * .80, y * .80, .175)], .003, 'timber2', 4)
        n = 16; pr = [(.105, .400), (.150, .432), (.215, .485), (.300, .570), (.365, .660), (.402, .760), (.408, .850), (.390, .945), (.340, 1.040), (.260, 1.120), (.160, 1.180), (.060, 1.212), (.0, 1.218)]
        for i in range(n):
            c0 = ('heart', 'linen', 'gold', 'linen')[i % 4]
            for (r0, z0), (r1, z1) in zip(pr, pr[1:]):
                for h in range(3): # every strip bulges between its seams
                    u, v = [2 * pi * (i + t) / n for t in (h / 3, (h + 1) / 3)]; g = lambda t: 1 + .035 * sin(pi * ((t * n / (2 * pi)) - i)); N = lambda t, r, dz: E(t) * (z1 - z0) + Z * (r0 - r1); band = .74 < z0 < .86; c = Q(col('royal'), 'cloth1') if band else c0; k.poly([E(u) * r0 * g(u) + Z * z0, E(v) * r0 * g(v) + Z * z0, E(v) * r1 * g(v) + Z * z1, E(u) * r1 * g(u) + Z * z1], [N(u, 0, 0), N(v, 0, 0), N(v, 0, 0), N(u, 0, 0)], c)
            a = 2 * pi * i / n; k.pipe([E(a) * (r + .001) + Z * z for r, z in pr[:-1]], .0028, 'sack2', 4, False)
        [k.pipe([E(2 * pi * i / 40) * r + Z * z for i in range(41)], .0055, 'gold', 5, False) for r, z in ((.421, .762), (.407, .942))]; k.lathe(0, 0, [(.100, .392), (.112, .398), (.114, .410), (.106, .416)], 'gold2', 20)
        for i in range(8): # stars on the band
            a = 2 * pi * (i + .25) / 8; e, w = E(a), V((-sin(a), cos(a), 0)); p = e * .424 + Z * .855; [k.poly([p + e * .006, p + (w * cos(t - .628) + Z * sin(t - .628)) * .018, p + (w * cos(t) + Z * sin(t)) * .044, p + (w * cos(t + .628) + Z * sin(t + .628)) * .018], e, 'gold') for t in [pi / 2 + 2 * pi * j / 5 for j in range(5)]]
        for i in range(16): # garlands under the belly
            a, b = 2 * pi * i / 16, 2 * pi * (i + 1) / 16; k.pipe([E(a + (b - a) * t) * (.372 + .0 * t) * (1 + .012) + Z * (.668 - .040 * sin(pi * t)) for t in [j / 5 for j in range(6)]], .0045, 'gold', 4, False)
    flag(0, 0, 1.21, 'gold', .16)
BY = dict(planter=planter_, sign=sign, hay=hay, barrow=barrow, fencing=fencing, hedge=hedge, lamp=lamp_, washing=washing, scarecrow=scarecrow, birdbath=birdbath, flowerarch=flowerarch, picnic=picnic, bunting=bunting2, fox=fox, sundial=sundial, moonlamp=moonlamp, tulipcart=tulipcart, organ=organ, carousel=carousel, boot=boot, lanterntree=lanterntree, harvestcrown=harvestcrown, maypole=maypole, streettree=streettree, skylight=skylight, crates=crates, mushroomlamp=mushroomlamp, owl=owl, crystals=crystals, bigbell=bigbell, gnome=gnome, cat=cat, bigdice=bigdice, swing=swing, goldacorn=goldacorn, balloon=balloon)
MORE = dict(deco.DECO); MORE.update({k: v for k, v in friends.FRIENDS.items() if k.startswith('d_')}); MORE.update({'d_' + k: (f, 1, 1) for k, f in BY.items()})
if __name__ == '__main__': fine.make(MORE)
