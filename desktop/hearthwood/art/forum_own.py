# read by forum.py: the buildings and moving parts that have a plan of their own
def voussoirs(k, u, w, h, d, n=13, t=.062, c=('pale', 'pale2'), o=.022, deep=.03): # wedges round an arch, the key stone a little bigger
    r = w / 2; f = h - r
    for i in range(n):
        a0, a1 = pi * i / n + .012, pi * (i + 1) / n - .012; key = i == n // 2; T = t * (1.28 if key else 1); D = d + o * (1.7 if key else 1); g = lambda a, q, y: P_((u - cos(a) * q, y, f + sin(a) * q)); m = (a0 + a1) / 2; e = P_((-cos(m), 0, sin(m))); s_ = P_((sin(m), 0, cos(m))); cc = tint(c[key], .012); b = .004
        A = [g(a0, r, D - b), g(a1, r, D - b), g(a1, r + T, D - b), g(a0, r + T, D - b)]; I = [g(a0 + .02, r + b, D), g(a1 - .02, r + b, D), g(a1 - .02, r + T - b, D), g(a0 + .02, r + T - b, D)]; Bk = [P_((q.x, d - deep, q.z)) for q in A]; k.poly(I, P_((0, 1, 0)), cc)
        for j, nn in ((0, -e), (1, s_), (2, e), (3, -s_)): j2 = (j + 1) % 4; k.poly([A[j], A[j2], I[j2], I[j]], [nn + P_((0, .6, 0))] * 2 + [P_((0, 1, 0))] * 2, cc); k.poly([Bk[j], Bk[j2], A[j2], A[j]], nn, mul(cc, .94))
def arcade(k, u, w, h, top, L, d=0, stones=True): # a piece of wall, L wide, with a round arch in it
    r = w / 2; f = h - r; p = [(-r, 0)] + [(-r, f * j / 5) for j in range(1, 5)] + [(-r * cos(pi * i / 16), f + r * sin(pi * i / 16)) for i in range(17)] + [(r, f * j / 5) for j in range(4, -1, -1)]
    for (xa, za), (xb, zb) in zip(p, p[1:]):
        if abs(xb - xa) > 1e-5:
            m = max(1, round((top - max(za, zb)) / .1)); [k.poly([(u + xa, d, za + (top - za) * j / m), (u + xb, d, zb + (top - zb) * j / m), (u + xb, d, zb + (top - zb) * (j + 1) / m), (u + xa, d, za + (top - za) * (j + 1) / m)], P_((0, 1, 0)), 'wall') for j in range(m)]
    for q in (-1, 1): a, b = sorted((u + q * r, u + q * L / 2)); k.wall(a, b, 0, top, d, 'wall', stones=2.2)
def soffit(k, u, w, h, d0, d1, c='wall3'):
    r = w / 2; f = h - r; p = [(-r, f * j / 5) for j in range(5)] + [(-r * cos(pi * i / 16), f + r * sin(pi * i / 16)) for i in range(17)] + [(r, f * j / 5) for j in range(4, -1, -1)]
    for (xa, za), (xb, zb) in zip(p, p[1:]): nn = P_((zb - za, 0, -(xb - xa))); [k.poly([(u + xa, d0 + (d1 - d0) * j / 3, za), (u + xb, d0 + (d1 - d0) * j / 3, zb), (u + xb, d0 + (d1 - d0) * (j + 1) / 3, zb), (u + xa, d0 + (d1 - d0) * (j + 1) / 3, za)], nn, c) for j in range(3)]
def aqueduct(): # 3 x 1: three broad arches of cut stone, a small arcade on top, and the water above it all
    with Fine() as k:
        k.ao = .75
        for g in (0, 2):
            with k.at(1, (-.2, 0, .2)[g], 0, g):
                for i in (-1, 0, 1):
                    arcade(k, i, .70, .70, .80, 1.0); voussoirs(k, i, .70, .70, 0); r = .35; [k.box(i + q * r - .030 - .012 * (q > 0) * 0, i + q * r + .030, -.03, .036, .322, .350, 'marble', .006) for q in (-1, 1)]
                for x in (-1.5, -.5, .5, 1.5): a, b = max(-1.5, x - .15), min(1.5, x + .15); royal.masonry_(k, a, b, 0, .15, .030); k.box(a - .012, b + .012, -.01, .042, .148, .166, 'marble', .006); abs(x) < 1 and (roman.sun(k, x, .62, .075, .004, 12), k.ring(x, .62, .086, [(-.004, .002), (-.002, .016), (.008, .018), (.012, .002)], 'pale', 26))
                k.course(-1.5, 1.5, .800, 0, .030, .034, 'marble'); k.box(-1.52, 1.52, -.02, .046, .818, .830, 'goldr', .003); n = 15
                for i in range(n): u = -1.5 + 3 * (i + .5) / n; k.poly([(u + x, -.012, .832 + z) for x, z in Kit.arch(.11, .135, 6)], P_((0, 1, 0)), 'wall3'); k.sweep([(u + x, .832 + z) for x, z in Kit.arch(.11, .135, 6)], [(-.001, -.012), (-.001, .012), (.010, .016), (.018, .012), (.018, -.012)], 'marble')
                [k.poly([(-1.5 + 3 * i / 30, 0, .83), (-1.5 + 3 * (i + 1) / 30, 0, .83), (-1.5 + 3 * (i + 1) / 30, 0, .99), (-1.5 + 3 * i / 30, 0, .99)], P_((0, 1, 0)), 'wall') for i in range(30)] if 0 else None; [k.box(-1.5 + 3 * i / n - .045 + (.045 if i == 0 else 0), -1.5 + 3 * i / n + .045 - (.045 if i == n else 0), -.02, .004, .830, .990, 'wall', .003, skip=((1, -1),)) for i in range(n + 1)]; k.box(-1.5, 1.5, -.03, .002, .968, .992, 'wall', 0)
                k.sweep([(-1.53, .988), (1.53, .988)], [(0, -.01), (0, .028), (.010, .034), (.018, .052), (.034, .056), (.042, .044), (.044, -.05)], 'marble', tube=True); m = 40; [k.box(-1.5 + 3 * (i + .5) / m - .014, -1.5 + 3 * (i + .5) / m + .014, 0, .040, .966, .986, 'pale', .003, skip=((1, -1),)) for i in range(m)]
                q = 14; [k.box(-1.5 + 3 * i / q + .001, -1.5 + 3 * (i + 1) / q - .001, -.075, .020, 1.02, 1.130, tint(R.choice(('marble', 'marble2')), .01), .009) for i in range(q)]; k.box(-1.5, 1.5, -.082, .030, 1.128, 1.146, 'pale', .005); [acro(k, x, -.025, 1.155, 1.3) for x in (-1.46, -.5, .5, 1.46)]
        for i in (0, 1, 2):
            with k.at(i, 0, 0, 0): soffit(k, 0, .70, .70, -.2, .2)
        for x, s in ((-.5, -1), (2.5, 1)):
            with k.at(x, 0, 0, 3 if s < 0 else 1): k.wall(-.2, .2, 0, 1.0, 0, 'wall', 2); royal.masonry_(k, -.2, .2, 0, .15, .030); k.box(-.20, .20, -.02, .012, 1.0, 1.05, 'marble', .004)
        water_(k, -.5, 2.5, -.125, .125, 1.085)
        [k.box(1 + q * .075 - .016, 1 + q * .075 + .016, -.335, -.19, 1.040, 1.108, 'pale', .005) for q in (-1, 1)]; k.box(.93, 1.07, -.335, -.19, 1.030, 1.050, 'pale2', .004)
        for i in range(9): # the fall, in threads
            x = 1 - .052 + .104 * i / 8; o = R.uniform(-.008, .008); pipe(k, [(x, -.20, 1.092), (x, -.325, 1.082), (x + o * .5, -.352, 1.00), (x + o, -.366, .70), (x + o * 1.4, -.372, .35), (x + o * 1.8, -.376, .06)], [.008, .010, .010, .011, .013, .016], ('waterc', 'water')[i % 3 == 0], 6)
        for i in range(12): a = R.uniform(0, 6.3); k.ao = .1; k.ball(1 + cos(a) * .10, -.375 + sin(a) * .045, .070 + R.uniform(0, .02), R.uniform(.012, .026), 'white', 8, .7)
        k.ao = 1
    W['basin'](1, -.375, .52, .15); [props.ivytrail(k_, x) for k_ in () for x in ()]
    with Fine() as k:
        for x, s in ((.5, 1), (1.5, -1)): # ivy that climbs the piers
            p = [(x + s * .06, -.236, .16), (x + s * .02, -.224, .34), (x + s * .07, -.216, .50), (x + s * .01, -.216, .70)]; pipe(k, p, [.008, .006, .005, .003], 'oakd', 5); [k.leafy((x + s * R.uniform(-.05, .11), -.226, z), .034, 7) for z in [.14 + .06 * i for i in range(10)]]
def cakehouse(): # 3 x 2: a real cake with a door: sponge, cream that runs down, cherries
    X, Y = .5, .5; PAL.update(sponge='#F0D9A8', cream_='#FFF6E8', berry='#C93A50'); C.update({q: sharp.rgb(PAL[q], q) for q in ('sponge', 'cream_', 'berry')}); W['slabs'](1.0, 2.46, -.46, 1.46, 6, 7, 3)
    with Fine() as k:
        k.lathe(X, Y, [(.93, 0), (.95, .008), (.95, .026), (.93, .034), (0, .034)], 'marble', 44); k.lathe(X, Y, [(.955, .010), (.962, .018), (.955, .028)], 'goldd', 44)
        for r, z, h, body in ((.83, .03, .50, 'sponge'), (.595, .53, .42, 'shell' if 'shell' in C else 'rose'), (.355, .95, .33, 'sponge')):
            m = 6; k.ao = .55; k.lathe(X, Y, [(r, z + h * i / m) for i in range(m + 1)], body, 44); [k.lathe(X, Y, [(r - .002, z + h * q - .022), (r + .010, z + h * q - .012), (r + .010, z + h * q + .012), (r - .002, z + h * q + .022)], ('berry', 'cream_')[i % 2], 44) for i, q in enumerate((.22, .30) if h > .4 else (.30,))]
            n = int(r * 96); seed = B(int(r * 100)); D = [.045 + .075 * abs(sin(i * .9 + r * 7)) ** 2.2 + seed.uniform(0, .02) for i in range(n)]; e = .026 # the cream: one skin with drops
            pr = [(-1, -.004), (-.92, .016), (-.6, e), (0, e), (.6, e * .9), (1, .012), (1.25, -.03)]; T = z + h
            def pt(i, j): f, o = pr[j]; a = 2 * pi * i / n; dd = D[i % n]; zz = T - dd * -f if f < 0 else T + .022 * f; return P_((X, Y, 0)) + E(a) * (r + o) + Z * zz
            for i in range(n):
                for j in range(len(pr) - 1): q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]; a = 2 * pi * (i + .5) / n; dz = (j - 2.2) / 3.2; k.poly(q, [(E(2 * pi * u / n) + Z * t).normalized() for u, t in ((i, dz - .3), (i + 1, dz - .3), (i + 1, dz + .3), (i, dz + .3))], 'cream_')
            k.lathe(X, Y, [(r - .03, T + .0275), (r * .5, T + .030), (0, T + .030)], 'cream_', 44); g = max(9, int(r * 26))
            for i in range(g): # rosettes of whipped cream, every second one with a cherry
                a = 2 * pi * i / g; x, y = X + cos(a) * (r - .055), Y + sin(a) * (r - .055); k.lathe(x, y, [(.034, T + .024), (.040, T + .036), (.030, T + .050), (.026, T + .054), (.028, T + .060), (.012, T + .078), (.0, T + .090)], 'cream_', 8, smooth=True); i % 2 and (k.ball(x, y, T + .098, .026, tint('berry', .04), 11), pipe(k, [(x, y, T + .118), (x + .012, y + .004, T + .148)], .003, 'leaf2', 4))
        k.ball(X, Y, 1.44, .125, 'berry', 24); pipe(k, [(X, Y, 1.55), (X + .02, Y, 1.62), (X + .07, Y + .01, 1.70)], [.010, .008, .011], 'leaf2', 7); k.leafy((X + .06, Y, 1.68), .04, 4); k.lathe(X, Y, [(.20, 1.30), (.21, 1.32), (.15, 1.36), (.11, 1.365)], 'cream_', 22)
    W['doorway'](X, Y - .845, w=.22, h=.34); [W['win'](X + cos(a) * .838, Y + sin(a) * .838, .15, .15, .2, a / (pi / 2) + 1, False) for a in (-.7, .1, .9, 2.2, 3.1, -2.4)]; [W['win'](X + cos(a) * .60, Y + sin(a) * .60, .64, .13, .16, a / (pi / 2) + 1) for a in (-1.57, -.3, .9, 2.2, 3.5)]
    [props.teatable(x, y) for x, y in ((1.80, -.05), (2.05, .72))]; [W['round_tree'](x, y, .8, fruit='rose') for x, y in ((2.32, -.32), (1.52, 1.28), (2.32, 1.28))]; props.lights(1.45, -.42, 2.42, -.42, .7, 6); [royal.post(x, -.42, .7) for x in (1.45, 2.42)]; V_(2, 1.50, .22, -.09, .4)
def gear(k, x, y, z, r, c='brass', n=14, t=.030): # spokes, teeth and a hub
    k.lathe(x, y, [(r * .72, z), (r * .72, z + t), (r * .96, z + t), (r * .96, z)], c, 26); k.lathe(x, y, [(r * .97, z), (r, z + .004), (r, z + t - .004), (r * .97, z + t)], c, 26); k.lathe(x, y, [(r * .22, z), (r * .22, z + t * 1.4), (r * .10, z + t * 1.5), (0, z + t * 1.5)], 'copper', 12)
    for i in range(n): a = 2 * pi * i / n; k.box(r * .95, r * 1.14, -r * .085, r * .085, z + .003, z + t - .003, c, .004, ax=(E(a), E(a + pi / 2), Z), o=(x, y, 0))
    [k.box(r * .15, r * .76, -r * .06, r * .06, z + t * .2, z + t * .8, c, .003, ax=(E(a), E(a + pi / 2), Z), o=(x, y, 0)) for a in [i * pi / 2.5 for i in range(5)]]
def clockmaker(): # 2 x 2: a tower with a great clock on four sides
    fine.block({(0, 1): 1, (1, 1): 1, (0, 0): 1}, 'blue', 8, [((0, 0), 0)]); x, y = 1.0, .96; W['hall'](x, y, .70, .70, 1.02); W['hall'](x, y, .64, .64, .72, 1.02); [W['win'](x, y - .35, .56, .15, .26)]; [W['win'](x + sin(q * pi / 2) * .35, y - cos(q * pi / 2) * .35, .56, .13, .24, q) for q in (1, 2)]; o = C['crest']; C['crest'] = C['iron']
    with Fine() as k:
        for i in range(4):
            a = i * pi / 2
            with k.at(x + sin(a) * .32, y - cos(a) * .32, 0, i): k.clock(0, 1.37, .215, .012); k.ring(0, 1.37, .236, [(-.004, .0), (-.002, .034), (.010, .044), (.022, .038), (.030, .020), (.030, -.004)], 'marble', 34); [k.ball(.246 * sin(t), .034, 1.37 + .246 * cos(t), .011, 'goldd', 8) for t in [j * pi / 6 for j in range(12)]]
            k.tip(x + .30 * (-1, 1, 1, -1)[i], y + .30 * (-1, -1, 1, 1)[i], 1.80, .070) if hasattr(k, 'tip') else acro(k, x + .30 * (-1, 1, 1, -1)[i], y + .30 * (-1, -1, 1, 1)[i], 1.77, 1.6)
        spire(k, x, y, 1.745, .60, .5)
    C['crest'] = o; W['slabs'](.52, 1.46, -.46, .54, 4, 4, 3); W['doorway'](x, .61, w=.2, h=.32)
    with Fine() as k: gear(k, .72, -.18, .0, .115); gear(k, .925, -.265, .0, .075, 'goldr', 10); k.shift(1.16, .36, 0); gear(k, 0, 0, .0, .085, 'copper', 11)
    [V_(i, 1.0 + (j - 1) * .19, .52, .0, 0) for j, i in enumerate(())]; V_(5, 1.24, -.12, -.09, -.6)
def windpump(): # 2 x 2: a slim tower of braced wood with a wheel of many sails, and a pool
    W['basin'](.80, .70, 1.0, 1.1); W['slabs'](-.46, .2, -.46, 1.46, 3, 7, 2); X, Y = -.02, .12; f = lambda z: .30 + (.10 - .30) * z / 1.30
    with Fine() as k:
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): k.lathe(X + a * .30, Y + b * .30, [(.050, 0), (.050, .04), (.040, .06), (.034, .075)], 'marble', 4, .006); pipe(k, [(X + a * f(z), Y + b * f(z), z) for z in (.05, .45, .88, 1.31)], [.027, .024, .021, .019], 'timber', 8)
        Zs = (.10, .45, .88, 1.31)
        for i in range(4):
            (a, b), (c, d) = ((-1, -1), (1, -1), (1, 1), (-1, 1))[i], ((1, -1), (1, 1), (-1, 1), (-1, -1))[i]
            for z in Zs[1:]: pipe(k, [(X + a * f(z), Y + b * f(z), z), (X + c * f(z), Y + d * f(z), z)], [.016, .016], 'oakl', 7)
            for z0, z1 in zip(Zs, Zs[1:]): pipe(k, [(X + a * f(z0), Y + b * f(z0), z0), (X + c * f(z1), Y + d * f(z1), z1)], [.010, .010], 'oakl', 6); pipe(k, [(X + c * f(z0), Y + d * f(z0), z0), (X + a * f(z1), Y + b * f(z1), z1)], [.010, .010], 'oakl', 6)
        for z in Zs[1:]: q = f(z) - .004; n = 4; [k.box(X - q + 2 * q * j / n + .002, X - q + 2 * q * (j + 1) / n - .002, Y - q, Y + q, z + .008, z + .022, tint('oakl', .025), .003) for j in range(n)]
        k.lathe(X, Y, [(.034, .0), (.034, 1.33)], 'copper', 10); [k.lathe(X, Y, [(.034, z - .012), (.044, z - .008), (.044, z + .008), (.034, z + .012)], 'goldr', 12) for z in (.25, .65, 1.08)]; k.lathe(X, Y, [(.13, 1.325), (.145, 1.335), (.145, 1.350), (.12, 1.36)], 'marble', 22); roman.dome(k, X, Y, 1.365, .125, 1.0, 'blue' if 'blue' in C else 'slate', 8, False, .9)
        pipe(k, [(X, Y + .05, 1.22), (X, Y - .22, 1.22)], [.024, .020], 'goldr', 10); pipe(k, [(X, Y, .40), (.14, .22, .42), (.34, .28, .40), (.40, .30, .33)], [.030, .030, .030, .034], 'copper', 10, False); [pipe(k, [(.40 + dx, .30 + dy, .34), (.43 + dx, .31 + dy, .20), (.44 + dx, .315 + dy, .07)], [.012, .013, .017], 'waterc', 6) for dx, dy in ((0, 0), (.014, .010), (-.012, .008), (.004, -.014))]
        for i, (x, y) in enumerate(((.6, .5), (1.05, .45), (.92, .92))): # ducks
            t = i * 2.1; e = E(t); k.ball(x, y, .088, .042, 'white', 12, .75); pipe(k, [P_((x, y, .092)) - e * .01, P_((x, y, .100)) - e * .055, P_((x, y, .122)) - e * .072], [.034, .020, .003], 'white', 8); pipe(k, [P_((x, y, .10)) + e * .025, P_((x, y, .140)) + e * .040], [.017, .014], 'white', 8); k.ball(*(P_((x, y, .152)) + e * .044), .021, 'white', 11); pipe(k, [P_((x, y, .150)) + e * .060, P_((x, y, .147)) + e * .082], [.008, .005], 'orange', 6)
    props.lilies(.95, .9, .06, 6, 3, .3); props.reeds(1.2, 1.18, 6, 2); W['round_tree'](1.24, -.24, .85, fruit=None); V_(1, .36, -.28, -.09, .4); [props.bushy(x, -.32) for x in (.72, .94)]
def p_millsails(): # four frames with white cloth, a golden hub
    with Fine() as k:
        k.ball(0, -.02, 0, .046, 'goldd', 14); pipe(k, [(0, .09, 0), (0, -.03, 0)], [.022, .026], 'goldr', 10)
        for i in range(4):
            a = .5 + i * pi / 2; d = P_((cos(a), 0, sin(a))); s = P_((-sin(a), 0, cos(a))); f = lambda u, v, y=0: d * u + s * v + P_((0, y, 0)); pipe(k, [f(.02, 0), f(.54, 0)], [.018, .010], 'oakl', 8); [pipe(k, [f(u, 0), f(u, .125)], [.007, .005], 'oakl', 5) for u in (.14, .24, .34, .44, .52)]; pipe(k, [f(.14, .125), f(.52, .125)], [.006, .006], 'oakl', 5); n = 6
            for j in range(n): u0, u1 = .15 + .36 * j / n, .15 + .36 * (j + 1) / n; g = lambda t: -.014 - .016 * sin(pi * t); k.ao = .3; q = [f(u0, .012, g(j / n)), f(u1, .012, g((j + 1) / n)), f(u1, .116, g((j + 1) / n) * .8), f(u0, .116, g(j / n) * .8)]; k.poly(q, P_((0, -1, 0)), 'white'); k.poly([p + P_((0, .004, 0)) for p in q], P_((0, 1, 0)), 'cream'); k.ao = 1
def p_pump(): # ten small wings on a ring
    with Fine() as k:
        k.ball(0, -.025, 0, .045, 'goldd', 14); pipe(k, [(.36 * cos(i * pi / 16), 0, .36 * sin(i * pi / 16)) for i in range(33)], .007, 'goldr', 6, False)
        for i in range(10):
            a = 2 * pi * i / 10; d = P_((cos(a), 0, sin(a))); s = P_((-sin(a), -.45, cos(a))).normalized(); nn = d.cross(s); pipe(k, [d * .03, d * .42], [.008, .005], 'oakl', 6); q = [d * .13 - s * .024, d * .41 - s * .056, d * .43 + s * .0, d * .41 + s * .056, d * .13 + s * .024]
            for g in (-1, 1): k.poly([p + nn * .003 * g for p in q], nn * g, ('white', 'blue')[i % 2])
def pony(k, m, a): # a wooden horse on a golden pole
    z = .30 + .05 * (a % 2); ornament.statue(k, z - .13, m, [('e', (0, .015, .13), (.050, .100, .052), m), ('e', (0, -.055, .145), (.044, .048, .050), m), ('t', [(0, -.070, .160), (0, -.118, .245)], [.036, .024], m), ('t', [(0, -.112, .250), (0, -.180, .218)], [.026, .016], m)] + [q for s in (-1, 1) for q in (('t', [(s * .028, -.075, .11), (s * .030, -.120, .075), (s * .030, -.095, .030)], [.020, .013, .012], m), ('t', [(s * .028, .080, .11), (s * .030, .105, .062), (s * .030, .150, .040)], [.022, .013, .012], m), ('t', [(s * .014, -.108, .262), (s * .017, -.106, .290)], [.009, .003], m))], .0062, 3, 900)
    b = z - .13; [k.ball(0, -.055 - .009 * i, b + .180 + .022 * i, .017, 'cream', 8) for i in range(5)]; pipe(k, [(0, .105, b + .15), (0, .155, b + .14), (0, .165, b + .07)], [.012, .020, .004], 'cream', 7); k.box(-.050, .050, -.020, .052, b + .176, b + .190, 'velvet', .006); pipe(k, [(0, .016, .13), (0, .016, .80)], .0085, 'goldd', 8); [k.ball(0, .016, b + q, .015, 'goldr', 8) for q in (.20, .30)]
def p_merry(): # a round floor, a painted post with mirrors, a striped tent, six horses
    C.setdefault('pony1', sharp.rgb(PAL['pony1'], 'pony1')); C.setdefault('pony2', sharp.rgb(PAL['pony2'], 'pony2'))
    with Fine() as k:
        k.lathe(0, 0, [(.60, .065), (.625, .072), (.625, .100), (.610, .112), (0, .112)], 'goldr', 40); n = 24; [k.poly([E(2 * pi * i / n) * .10 + Z * .1135, E(2 * pi * i / n) * .60 + Z * .1135, E(2 * pi * (i + 1) / n) * .60 + Z * .1135, E(2 * pi * (i + 1) / n) * .10 + Z * .1135], Z, tint(('oakl', 'timber')[i % 2], .02)) for i in range(n)]
        k.lathe(0, 0, [(.13, .11), (.13, .14), (.10, .16), (.095, .30), (.11, .32), (.11, .34), (.095, .36), (.095, .66), (.13, .70), (.16, .78)], 'marble', 8, .005); [k.poly([E(a + .3) * .102 + Z * .39, E(a - .3) * .102 + Z * .39, E(a - .3) * .102 + Z * .62, E(a + .3) * .102 + Z * .62], E(a), 'stained') for a in [i * pi / 4 + pi / 8 for i in range(8)]]; n = 24
        for i in range(n):
            c = CL[('red', 'white')[(i // 2) % 2]]; m = 6; g = lambda i, j: E(2 * pi * i / n) * (.69 * (1 - j / m)) + Z * (.80 + .34 * (j / m) ** 1.35 + .05 * sin(pi * j / m)); [k.poly([g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1)][:4 if j < m - 1 else 3], [(E(2 * pi * q / n) + Z * 1.6).normalized() for q in (i, i + 1, i + 1, i)][:4 if j < m - 1 else 3], c) for j in range(m)]
            a = 2 * pi * (i + .5) / n; o = pi / n; k.poly([E(a - o) * .692 + Z * .80, E(a + o) * .692 + Z * .80, E(a + o) * .700 + Z * .755, E(a) * .702 + Z * .725, E(a - o) * .700 + Z * .755], E(a), CL[('white', 'red')[(i // 2) % 2]]); k.poly([E(a - o) * .688 + Z * .80, E(a + o) * .688 + Z * .80, E(a + o) * .694 + Z * .755, E(a) * .696 + Z * .725, E(a - o) * .694 + Z * .755], -E(a), 'cream2' if 'cream2' in C else 'cream'); i % 2 == 0 and k.ball(*(E(2 * pi * i / n) * .705 + Z * .795), .020, ('shiner', 'shiney', 'shineb', 'shineg')[i // 2 % 4], 9)
        k.poly([E(2 * pi * i / 24) * .68 + Z * .797 for i in range(24)], -Z, 'cream'); k.lathe(0, 0, [(.685, .790), (.702, .796), (.702, .808), (.685, .814)], 'goldd', 40); k.finial(0, 0, 1.15, 1.7)
    for i in range(6):
        n0 = len(CUR)
        with Fine() as k: pony(k, ('cream', 'pony1', 'pony2')[i % 3], i)
        a = 2 * pi * i / 6; turn(n0, cos(a) * .43, sin(a) * .43, 0, a + pi)
def p_wheel(): # two golden rims with lamps, and spokes that cross
    with Fine() as k:
        n = 32; c = lambda r, t, y: P_((cos(t) * r, y, sin(t) * r))
        for y in (-.17, .17): [pipe(k, [c(r, 2 * pi * i / n, y) for i in range(n + 1)], t, m, 7, False) for r, t, m in ((.575, .013, 'goldd'), (.49, .007, 'goldr'))]; [pipe(k, [(0, y, 0), c(.575, a, y)], [.011, .008], 'marble', 6) for a in [2 * pi * i / 8 for i in range(8)]]; [pipe(k, [c(.49, 2 * pi * i / 16, y), c(.575, 2 * pi * (i + .5) / 16, y), c(.49, 2 * pi * (i + 1) / 16, y)], .005, 'goldr', 5, False) for i in range(16)]; [k.ball(*c(.592, 2 * pi * (i + .5) / 24, y * 1.02), .013, ('shiney', 'shiner', 'shineb')[i % 3], 8) for i in range(24)]; pipe(k, [(0, y * 1.0, 0), (0, y * 1.22, 0)], [.050, .034], 'goldd', 14); roman.sun
        [pipe(k, [c(.56, a, -.18), c(.56, a, .18)], .009, 'goldr', 7) for a in [2 * pi * i / 8 for i in range(8)]]; pipe(k, [(0, -.17, 0), (0, .17, 0)], .034, 'marble', 12)
def p_seat(m='red'): # a small round tub under a little roof
    c = tile_c(m)
    with Fine() as k: k.lathe(0, 0, [(.045, -.155), (.072, -.140), (.088, -.105), (.092, -.060), (.098, -.054), (.098, -.044), (.082, -.044), (.080, -.075), (.0, -.085)], c, 16); k.lathe(0, 0, [(.0885, -.108), (.0935, -.102), (.0935, -.092), (.0905, -.086)], 'goldd', 16); [pipe(k, [(q * .088, 0, -.05), (q * .078, 0, .0), (0, 0, .025)], .005, 'goldr', 6) for q in (-1, 1)]; [k.ball(*(E(a) * .0985 + Z * -.118), .009, 'goldd', 7) for a in [i * pi / 4 for i in range(8)]]
def rings_(x, y, z, r, k=8, m='gold2', tall=1.0): # a cage of golden bars
    with Fine() as f: [pipe(f, [P_((x + cos(a) * cos(t) * r, y + sin(a) * cos(t) * r, z + sin(t) * r * tall)) for t in [i * pi / 2 / 10 for i in range(11)]], .0085, 'goldd', 7) for a in [2 * pi * i / k for i in range(k)]]; [pipe(f, [P_((x + cos(a) * cos(t) * r, y + sin(a) * cos(t) * r, z + sin(t) * r * tall)) for a in [2 * pi * i / 36 for i in range(37)]], .0060, 'goldr', 6, False) for t in (.38, .80)]
ribs_ = W['ribs']; W['ribs'] = lambda x, y, z, r, k=8, m='gold2', tall=1.0: None if (round(x, 2), round(y, 2)) in SEEN else rings_(x, y, z, r, k, m, tall)
CL = {q: sharp.Q(sharp.rgb(h), 'cloth1') for q, h in dict(red='#D65A4A', white='#FBF2E2', teal='#4FAEA6', goldc='#F0B83E', blue='#5B8FD0', wine='#A33A4B').items()}
def cloth_(k, x0, x1, y0, y1, z0, z1, a, b, sag=.05, m=8, stripes=6): # striped cloth that hangs between two beams, a scalloped edge in front
    P = lambda i, j: P_((x0 + (x1 - x0) * i / (stripes * 2), y0 + (y1 - y0) * j / m, z0 + (z1 - z0) * j / m - sag * 4 * (j / m) * (1 - j / m) - .010 * sin(pi * i / 2) ** 2)); o = k.ao; k.ao = .35
    for i in range(stripes * 2):
        c = CL[(a, b)[i // 2 % 2]]
        for j in range(m): q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; nn = (q[1] - q[0]).cross(q[3] - q[0]); nn = nn if nn.z > 0 else -nn; k.poly(q, nn, c); k.poly([v - Z * .004 for v in q], -nn, mul(c, .8))
    for i in range(stripes):
        c = CL[(a, b)[i % 2]]; A, B0, C0 = P(i * 2, 0), P(i * 2 + 2, 0), P(i * 2 + 1, 0); g = 1 if y1 > y0 else -1; E_ = [A, B0, B0 - Z * .035, (B0 + C0) / 2 - Z * .062, C0 - Z * .070, (A + C0) / 2 - Z * .062, A - Z * .035]; k.poly(E_, P_((0, -g, 0)), c); k.poly([v + P_((0, g * .004, 0)) for v in E_], P_((0, g, 0)), mul(c, .8))
    k.ao = o
def lampbazaar(): # 3 x 2: coloured lamps from end to end, under striped cloth
    W['slabs'](-.46, 2.46, -.46, 1.46, 10, 6, 5); X4, Y3 = (-.32, .56, 1.44, 2.32), (-.32, .5, 1.32); S6 = W['SHINES']
    with Fine() as k:
        for x in X4: [column(k, x, y, 0, .84, .034) for y in Y3]
        for y in Y3: k.box(-.40, 2.40, y - .034, y + .034, .84, .880, 'marble', .006); k.box(-.415, 2.415, y - .044, y + .044, .880, .900, 'goldd', .004)
        for x in X4: k.box(x - .030, x + .030, -.40, 1.40, .898, .930, 'marble', .006); [acro(k, x, y, .945, .9) for y in (-.37, 1.37)]
        for i in range(3): x0, x1 = X4[i] + .035, X4[i + 1] - .035; [cloth_(k, x0, x1, *q, .905, 1.0, ('goldc', 'teal', 'red')[i], 'white') for q in ((-.36, .5), (1.36, .5))]; k.box(x0 - .01, x1 + .01, .485, .515, .985, 1.005, 'goldr', .005); [k.lathe(X4[i] + .44 * j + .035 * (1 - j), .5, [(.012, .90), (.012, 1.0)], 'goldr', 8) for j in (0, 1)]
        for j, (x, y) in enumerate(((.12, .86), (1.0, .92), (1.88, .86))): # tables with a velvet cloth
            k.box(x - .30, x + .30, y - .12, y + .12, .175, .20, 'oakl', .006); n = 16
            for g in (-1, 1): [k.poly([(x - .30 + .60 * i / n, y + g * (.123 + .006 * (i % 2)), .188), (x - .30 + .60 * (i + 1) / n, y + g * (.123 + .006 * ((i + 1) % 2)), .188), (x - .30 + .60 * (i + 1) / n, y + g * (.123 + .012 * ((i + 1) % 2)), .015), (x - .30 + .60 * i / n, y + g * (.123 + .012 * (i % 2)), .015)], P_((0, g, 0)), CL['wine']) for i in range(n)]; k.poly([(x + g * .30, y - .123, .188), (x + g * .30, y + .123, .188), (x + g * .30, y + .123, .015), (x + g * .30, y - .123, .015)], P_((g, 0, 0)), CL['wine'])
            for i in range(5): u = x - .22 + i * .11; m = S6[(i + j * 2) % 6]; k.lathe(u, y, [(.022, .20), (.024, .206), (.012, .216), (.030, .236), (.034, .256), (.022, .282), (.012, .290)], ['goldr', 'goldr', 'goldr', m, m, m], 12, smooth=True); k.lathe(u, y, [(.016, .286), (.020, .292), (.010, .304), (0, .322)], 'goldd', 10)
    [W['lampion'](-.32 + .10 + i * .22, y, (.76, .70, .73)[i % 3], S6[(i + j) % 6], 1.25) for i in range(12) for j, y in enumerate((-.32, .5, 1.32)) if (i + j) % 2 == 0]; [V_(i, x, y, -.09, a) for i, x, y, a in ((3, .1, 1.12, 0), (0, .7, .14, 2.6), (2, 1.4, .1, 3.4), (5, 1.9, 1.12, 0))]
def musichall(): OLD_music(); f = Fine; lyre()
def lyre(): # a golden lyre over the door
    with Fine() as k, k.at(1.0, -.24, 1.24, 0): k.box(-.07, .07, -.03, .03, -.02, .03, 'marble', .006); [pipe(k, [(0, 0, .05), (q * .055, 0, .07), (q * .085, 0, .13), (q * .060, 0, .20), (q * .075, 0, .265), (q * .105, 0, .27)], [.018, .017, .013, .011, .010, .006], 'goldd', 9) for q in (-1, 1)]; pipe(k, [(-.075, 0, .225), (.075, 0, .225)], .008, 'goldr', 7); [pipe(k, [(x, 0, .06), (x, 0, .225)], .0022, 'goldr', 4) for x in (-.03, -.01, .01, .03)]; k.ball(0, 0, .045, .026, 'goldd', 12)
OLD_music = W['musichall']
W['cloth_at'] = lambda x, y, z, h=.3: (lambda k: (setattr(k, 'open', 1), k.at(x, y, 0, 0), k.banner(0, z, .11, h, 0), setattr(k, 'open', 0), fine.emit(k)))(Fine())
OLD_glass = W['glass']
def glass(): # with a mouth of fire
    OLD_glass()
    with Fine() as k, k.at(.02, .06 - .345, 0, 0): voussoirs(k, 0, .19, .27, .012, 9, .045, deep=.05); k.poly([(x, .008, z + .05) for x, z in Kit.arch(.19, .22, 8)], P_((0, 1, 0)), 'glow'); [k.box(-.15 + .1 * i, -.055 + .1 * i, -.01, .075, .0, .052, tint('base', .02), .008) for i in range(3)]; k.box(-.16, .16, -.01, .085, .050, .066, 'marble', .005)
def drum(k, x, y, z, r, h, n=12): # a round story of columns and windows under the great dome
    k.lathe(x, y, [(r * 1.12, z), (r * 1.12, z + .035), (r * 1.06, z + .050), (r * .94, z + .055)], 'marble', 48); k.ao = .5; k.lathe(x, y, [(r * .93, z + .05 + (h - .05) * i / 4) for i in range(5)], 'wall', 48); k.ao = 1
    for i in range(n):
        a = 2 * pi * (i + .5) / n
        with k.spin(x, y, a): k.window(0, z + .085, r * .235, h - .15, r * .93 + .002, two=False, sill=False, dk=.8)
        e = E(2 * pi * i / n); column(k, x + e.x * r * 1.01, y + e.y * r * 1.01, z + .05, z + h - .03, .021)
    k.lathe(x, y, [(r * .94, z + h - .035), (r * 1.06, z + h - .030), (r * 1.06, z + h - .006), (r * 1.14, z + h + .006), (r * 1.15, z + h + .026), (r * 1.08, z + h + .036), (r * .9, z + h + .040)], 'marble', 48); k.lathe(x, y, [(r * 1.151, z + h + .012), (r * 1.158, z + h + .018), (r * 1.151, z + h + .024)], 'goldd', 48)
def palace_empire(): # 3 x 2: a golden dome over a temple front, two wings with colonnades
    X, Y = 1.0, .74; W['slabs'](-.49, 2.49, -.49, 1.49, 12, 8, 4)
    for x in (.0, 2.0): # the wings
        W['hall'](x, .70, .84, 1.42, .92, .06); g = -1 if x < 1 else 1; W['gable_'](x, .60, .92, 1.62, .98, .30, 'royal'); W['front'](x, -.16, .72, .78, 4, .06, .038)
        for j in (-.44, 0, .44): W['win'](x + g * .42, .70 + j, .34, .17, .28, 1 if g > 0 else 3, True)
        [W['win'](x + q * .20, 1.41, .34, .17, .28, 2, True) for q in (-1, 1)]; [W['win'](x + q * .19, -.01, .34, .14, .26, 0) for q in (-1, 1)]
        with Fine() as k:
            [k.box(x - .46 - .02 * i, x + .46 + .02 * i, -.27 - .05 * i, -.20, .040 - .02 * i - .0, .062 - .02 * i, 'marble', .006) for i in range(2)]
            with k.at(x, -.01, 0, 0): k.banner(0, .80, .13, .40, 0)
    W['hall'](X, Y, 1.10, 1.14, 1.55, .06); W['hall'](X, Y, .98, 1.00, .16, 1.61); W['front'](X, -.08, .90, 1.02, 6, .10, .046); W['gable_'](X, .06, 1.10, .46, 1.21, .28, 'royal')
    [W['win'](X + q * .34, Y - .57, 1.30, .12, .17, 0) for q in ()]; [W['win'](X + j, Y + .57, .34, .18, .32, 2) for j in (-.32, 0, .32)]; [W['win'](X + j, Y + .57, 1.02, .16, .28, 2, True) for j in (-.32, 0, .32)]; [W['win'](X + q * .55, Y + j, 1.06, .15, .27, 1 if q > 0 else 3) for q in (-1, 1) for j in (-.40, -.10)]
    with Fine() as k:
        for i in range(5): k.box(X - .52 - .012 * i, X + .52 + .012 * i, -.155 - .052 * (i + 1), -.10, .100 - .02 * (i + 1), .102 - .02 * i, tint(('marble', 'marble2')[i % 2], .01), .006)
        for q in (-1, 1): # the cheeks of the stair, with golden lamps
            k.box(X + q * .60 - .055, X + q * .60 + .055, -.44, -.10, 0, .125, 'marble', .008); k.box(X + q * .60 - .064, X + q * .60 + .064, -.45, -.10, .122, .140, 'pale', .006); k.lathe(X + q * .60, -.385, [(.030, .14), (.030, .155), (.014, .17), (.012, .30), (.030, .33), (.050, .365), (.052, .378), (.0, .378)], 'goldd', 14); [k.pipe([(X + q * .60 + a, -.385 + b, .375), (X + q * .60 + a * .8, -.385 + b, .43), (X + q * .60, -.385, .49)], [.020, .018, .002], 'glow', 7) for a, b in ((0, 0), (.022, .008), (-.018, -.010))]
        with k.at(X, Y - .572, 0, 0): # the great door
            k.door(0, .10, .27, .60, 0, 0); voussoirs(k, 0, .33, .635 - .0, .02, 11, .05) if 0 else None; [k.window(q * .315, .20, .15, .36, two=True) for q in (-1, 1)]; k.box(-.19, .19, -.01, .080, .80, .825, 'marble', .006); roman.sun(k, 0, .94, .085, .004, 16)
        for i, (w, d) in enumerate(((1.10, 1.14),)): # a balustrade round the roof, with small golden domes in the corners
            for q, L, o in ((0, w, d / 2), (1, d, w / 2), (2, w, d / 2), (3, d, w / 2)):
                a = q * pi / 2
                with k.at(X + sin(a) * (o - .02), Y - cos(a) * (o - .02), 0, q): k.rail(-L / 2 + .10, L / 2 - .10, 0, 1.622, .12)
            for a in (-1, 1):
                for b in (-1, 1): x, y = X + a * (w / 2 - .03), Y + b * (d / 2 - .03); k.lathe(x, y, [(.085, 1.60), (.085, 1.74), (.098, 1.75), (.098, 1.77), (.080, 1.78)], 'marble', 18); [column(k, x + E(t).x * .068, y + E(t).y * .068, 1.775, 1.92, .0115, leaves=False) for t in [i_ * pi / 3 for i_ in range(6)]]; k.lathe(x, y, [(.050, 1.775), (.050, 1.92)], 'stained', 10); k.lathe(x, y, [(.06, 1.915), (.090, 1.918), (.090, 1.935), (.075, 1.94)], 'marble', 18); roman.dome(k, x, y, 1.945, .080, 1.05, 'goldd', 8, False, .9)
        drum(k, X, Y, 1.765, .44, .36); roman.dome(k, X, Y, 2.175, .455, 1.10, 'goldd', 16, True, 1.5, 9)
        z = 2.175 + .455 * 1.1; k.ao = .4
        for g in (-1, 1): # small temples where the wings meet the front
            k.turret(X + g * 1.42, -.02, 1.02, .34, .115, hang=.26)
            tree_(k, X + g * .80, -.36, .95); k.lathe(X + g * 1.36, -.40, [(.034, 0), (.034, .03), (.020, .05), (.016, .30), (.026, .32), (.026, .34), (.010, .35)], 'pale', 12); k.ball(X + g * 1.36, -.40, .385, .042, 'glow', 14); [k.pipe([(X + g * 1.36 + cos(t) * .044, -.40 + sin(t) * .044, .345), (X + g * 1.36 + cos(t) * .048, -.40 + sin(t) * .048, .385), (X + g * 1.36, -.40, .435)], .004, 'goldd', 5) for t in [i * pi / 2 for i in range(4)]]; acro(k, X + g * 1.36, -.40, .435, .5)
        for q in (-1, 1): 
            with k.at(X + q * .47, Y - .57, 0, 0): k.banner(0, 1.18, .001, .001, 0) if 0 else None
OWN['hall'] = (palace_empire, 3, 2)
OWN.update(lampbazaar=(lampbazaar, 3, 2), musichall=(musichall, 3, 2), aqueduct=(aqueduct, 3, 1), cakehouse=(cakehouse, 3, 2), clockmaker=(clockmaker, 2, 2), windpump=(windpump, 2, 2), glass=(glass, 2, 1))
PARTS.update(p_millsails=p_millsails, p_pump=p_pump, p_merry=p_merry, p_wheel=p_wheel, **{f'p_seat_{i}': (lambda m=m: p_seat(m)) for i, m in enumerate(('red', 'blue', 'green', 'thatch'))})
