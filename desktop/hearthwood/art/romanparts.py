# The empire in pieces: houses of any shape, canals of marble, and its own decorations, at the level of the palace. The plans are those of royalparts.py, spoken in Roman.
# python romanparts.py part parts [folder] [names]   m_*, canal_*, d_lamp and the d_* of the empire
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import roman; from roman import *; import roman, royal, royalparts, royalornament, fine, ornament, props, homes, village; from royalparts import P, flat, front, stretch, clip, SLOPE, W, H0, H1, F0
from ornament import statue, ivytrail, pedestal
pipe, bush_ = props.pipe, props.bush_; Vec = V; cos, sin = math.cos, math.sin
paint(**roman.MARBLE); paint(deepst=('#B9B4B4', 'gwall'), deepst2=('#C6C0BC', 'gwall'), hullb=('#8C3F86', 'hullb'), hullg=('#FFD468', 'gold'), purp=('#8C3F86', 'cloth1'), bronze=('#FFD060', 'gold'), bronze2=('#EFB54C', 'gold2'), mosa=('#3E8FA8', 'gwall'), mosb=('#E8B84A', 'gwall'), mosc=('#8C3F86', 'gwall'), shinefl='#FF9238', shinego='#FFC94F', dark=('#3A3F4A', 'iron'), glowc=('#FFD27A', 'glow'), grass_='#7FB35A')
PAL.update(shinefl='#FF9238', shinego='#FFC94F'); PAL.pop('grass_', 0)
SLOPE[0] = .61
def roof_field(k, L): # straight lines of barrel tiles, half a block wide
    o = k.ao; k.ao = .4; k.poly([(-.25, 0, 0), (.25, 0, 0), (.25, 0, L), (-.25, 0, L)], V((0, -1, 0)), mul(col('roof'), .74)); rows, m = 5, 6; tl, tw = L / rows, .5 / m
    for r in range(rows): [k.tile(V((-.25 + tw * (j + .5), -.004, tl * r - .008)), V((1, 0, 0)), V((0, .014, 1)).normalized(), tw, tl * 1.14, k.slate('roof')) for j in range(m)]
    k.ao = o
royalparts.roof_field = roof_field
def ridge_(k): stretch(k, 2); RIDGE(k, (-.25, 0, .016), (.25, 0, .016), .024, 'goldd'); k.T.pop()
def cope_(k): stretch(k, 2); k.sweep([(-.25, 0), (.25, 0)], [(-.030, -.050), (-.030, .036), (-.022, .044), (.018, .046), (.022, .038), (.022, -.044), (.016, -.050)], 'marble', tube=True); k.sweep([(-.25, 0), (.25, 0)], [(.020, -.046), (.020, .042), (.030, .049), (.040, .044), (.044, .030), (.044, -.034), (.038, -.046)], 'goldd', tube=True); k.T.pop()
def eave_(k): stretch(k, 2); k.sweep([(-.25, 0), (.25, 0)], [(-.030, -.02), (-.030, .010), (-.016, .016), (-.010, .034), (.012, .038), (.020, .028), (.022, -.02)], 'marble'); k.sweep([(-.25, 0), (.25, 0)], [(.010, .036), (.014, .043), (.022, .038), (.022, .026)], 'goldd'); k.T.pop()
def turret_(k): k.turret(0, 0, 0, .46, .112, hang=.24)
def rail(k):
    k.ao = .6
    with k.at(0, -.47, 0, 0): k.box(-.5, .5, -.030, .030, 0, .040, 'marble', .006); k.rail(-.455, .455, 0, .038, .20)
    k.lathe(-.5, -.47, [(.048, 0), (.048, .05), (.036, .064), (.036, .250), (.048, .265), (.048, .285), (.026, .296)], 'pale', 4, .004); acro(k, -.5, -.47, .300, .95)
def lip(k):
    with k.at(0, -.455, 0, 0):
        k.sweep([(-.5, 0), (.5, 0)], [(-.13, -.02), (-.13, .028), (-.10, .040), (-.070, .044), (-.055, .066), (-.012, .074), (.0, .064), (.0, -.05)], 'marble'); k.sweep([(-.5, 0), (.5, 0)], [(-.016, .072), (-.010, .080), (-.002, .072), (-.002, .060)], 'goldd'); royal.K['wall'](k, -.5, .5, -.25, -.12, .010, 'wall'); k.course(-.5, .5, -.245, .01, .022, .014)
        n = 14; [k.box(-.5 + (i + .5) / n - .016, -.5 + (i + .5) / n + .016, 0, .040, -.150, -.126, 'pale', .003, skip=((1, -1),)) for i in range(n)]; [roman.sun(k, u, -.190, .034, .012, 10) for u in (-.375, -.125, .125, .375)]
def post(k): # the shaft of a column that carries a floor
    n = 14; g = lambda i, z: E(pi * i / n) * (.118 if i % 2 == 0 else .106) + Z * z
    for i in range(2 * n): k.poly([g(i, 0), g(i + 1, 0), g(i + 1, 1), g(i, 1)], [E(pi * i / n), E(pi * (i + 1) / n)] * 1 + [E(pi * (i + 1) / n), E(pi * i / n)], [mul(col('marble'), 1.0 if q % 2 == 0 else .90) for q in (i, i + 1, i + 1, i)])
def capital(k):
    k.lathe(0, 0, [(.120, -.31), (.138, -.302), (.138, -.286), (.122, -.278), (.126, -.22), (.150, -.14), (.180, -.075)], 'pale', 20); k.lathe(0, 0, [(.185, -.080), (.215, -.062), (.215, -.010), (.205, .0)], 'marble', 4, .008); k.lathe(0, 0, [(.216, -.050), (.222, -.040), (.216, -.030)], 'goldd', 4, .008)
    for z, m, l, q0 in ((-.275, 8, .095, 0), (-.235, 8, .125, .5)):
        for i in range(m): a = 2 * pi * (i + q0) / m; e, w = E(a), E(a + pi / 2); r = .122 + .02 * (q0 > 0); o = Z * z; p = [(r, 0, .036), (r + .012, l * .55, .040), (r + .036, l * .92, .030), (r + .056, l * .98, .012)]; [k.poly([e * r0 - w * b0 + o + Z * z0, e * r0 + w * b0 + o + Z * z0, e * r1 + w * b1 + o + Z * z1, e * r1 - w * b1 + o + Z * z1], (e - Z * .25 * j).normalized(), ('pale', 'pale', 'goldr')[j]) for j, ((r0, z0, b0), (r1, z1, b1)) in enumerate(zip(p, p[1:]))]
def base(k): k.lathe(0, 0, [(.205, 0), (.205, .060), (.195, .070)], 'marble', 4, .008); k.lathe(0, 0, [(.185, .068), (.195, .082), (.190, .100), (.160, .108), (.154, .120), (.165, .132), (.160, .146), (.130, .156), (.118, .168)], 'pale', 26)
P.update({'m_' + n: flat(f) for n, f in dict(ridge=ridge_, cope=cope_, eave=eave_, turret=turret_, rail=rail, lip=lip, post=post, capital=capital, base=base).items()}); P['m_spire'] = flat(lambda k: roman.spire(k, 0, 0, 0, .66, .5)); P['m_rose'] = flat(lambda k: [k.at(0, 0, 0, 0), k.rosette(0, 0, .090, 0), k.T.pop()]); P['m_pinnacle'] = flat(lambda k: roman.tip(k, 0, 0, 0, .088, .25, 'roof', down=.12))
P.update({f'm_tiles{q}': royalparts.tiles(q[1:]) for q in ('', '_a', '_b', '_c', '_d')})
def spring_(): # the water comes out of a small temple with the golden sun
    with Fine() as k:
        k.ao = .7
        for a, q in ((-.33, 2), (-.47, 0)):
            with k.at(0, a, 0, q):
                k.wall(-.37, .37, -.04, .46, 0, 'wall'); k.pediment(0, .46, .84, .17, 0, .060)
                if q == 0: k.window(0, .10, .16, .26, hood=True); [k.banner(g * .22, .40, .075, .22) for g in (-1, 1)]
                else: A = [(x, .02 + z) for x, z in k.arch(.36, .40, 9)]; k.poly([(x, .004, z) for x, z in A], V((0, 1, 0)), 'wall3'); k.sweep(A, [(-.001, .0), (-.001, .020), (.012, .026), (.014, .040), (.036, .042), (.046, .030), (.046, -.002)], 'pale')
        [k.box(g * .37 - .001, g * .37 + .001, -.47, -.33, -.04, .46, 'wall', 0) for g in (-1, 1)]; [column(k, g * .345, y, -.02, .465, .032) for g in (-1, 1) for y in (-.285, -.515)]; [k.box(g * .27 - .05, g * .27 + .05, -.35, -.13, -.02, .065, 'pale', .010) for g in (-1, 1)]
        with k.at(0, -.326, 0, 2): roman.sun(k, 0, .275, .125, 0, 16); k.ball(0, .030, .275, .052, 'goldd', 16, .95); [k.ball(g * .020, .078, .290, .007, 'dark', 7) for g in (-1, 1)]; k.poly([(.020 * cos(t), .083, .256 + .013 * sin(t)) for t in [i * pi / 5 for i in range(10)]], V((0, 1, 0)), 'dark')
P['canal_spring'] = spring_
for i in range(1, 6): # upstairs the eaves are low: no cornice above the windows
    P[f'm_upper_{i}'] = (lambda f: lambda: (setattr(Fine, 'window', lambda s, *a, **o: roman.window(s, *a, **{**o, 'hood': False})), f(), delattr(Fine, 'window')))(royalparts.upper(i))
# ---------------------------------------------------------------- decorations
def steps_(k, w, z=0, n=2, h=.032, c=('pale', 'marble')): # a square foot in steps
    for i in range(n): a = w / 2 - .024 * i; k.box(-a, a, -a, a, z + h * i, z + h * (i + 1) + .001, c[i % 2], .006)
    return z + h * n
def emperorbanner(k): # purple cloth in folds with the golden sun, an eagle on the pole
    z = steps_(k, .23); k.lathe(0, 0, [(.055, z), (.058, z + .012), (.046, z + .030), (.026, z + .050), (.021, z + .07), (.018, .58), (.027, .59), (.029, .605), (.018, .62), (.016, 1.08), (.028, 1.09), (.030, 1.11), (.012, 1.125)], 'marble', 16); [k.lathe(0, 0, [(r, h - .006), (r + .008, h), (r, h + .006)], 'goldd', 16) for r, h in ((.022, z + .075), (.028, .598), (.028, 1.10))]
    k.pipe([(-.205, -.036, 1.055), (.205, -.036, 1.055)], .011, 'goldr', 9); [(k.ball(q * .212, -.036, 1.055, .020, 'goldd', 11), k.ball(q * .236, -.036, 1.055, .010, 'goldd', 8)) for q in (-1, 1)]; k.pipe([(0, -.010, 1.055), (0, -.036, 1.055)], .013, 'goldr', 8); n, m = 22, 16
    G = [[V((x * .172 * (1 - .04 * sin(pi * t)), -.048 - .014 * sin(x * 7 + t * 2.0) * t - .020 * sin(pi * t), 1.046 - .56 * t)) for x in [-1 + 2 * i / n for i in range(n + 1)]] for t in [j / m for j in range(m + 1)]]; o = k.ao; k.ao = .4; N = lambda i, j: (G[j][min(n, i + 1)] - G[j][max(0, i - 1)]).cross(G[min(m, j + 1)][i] - G[max(0, j - 1)][i]).normalized()
    for j in range(m):
        for i in range(n): q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]; ns = [N(*a) for a in q]; ns = [v if v.y < 0 else -v for v in ns]; c = 'goldr' if i in (0, n - 1) or j >= m - 1 else 'purp'; k.poly([G[b][a] for a, b in q], ns, c); k.poly([G[b][a] + V((0, .004, 0)) for a, b in q], [-v for v in ns], mul(col(c), .8))
    k.ao = o; [k.lathe(G[m][i].x, G[m][i].y, [(.0, G[m][i].z - .042), (.0095, G[m][i].z - .034), (.007, G[m][i].z - .012), (.010, G[m][i].z - .004), (.004, G[m][i].z + .004)], 'goldd', 7) for i in range(0, n + 1, 2)]
    with k.at(0, -.070, 0, 0): roman.sun(k, 0, .79, .098, 0, 16)
    H = 1.13; statue(k, H, 'bronze', [('e', (0, .004, .052), (.026, .024, .042), 'bronze'), ('e', (0, -.016, .098), (.017, .021, .017), 'bronze'), ('t', [(0, -.030, .099), (0, -.046, .090)], [.008, .003], 'bronze2')] + [q for s in (-1, 1) for q in (('t', [(s * .015, .006, .070), (s * .060, .008, .108), (s * .105, .010, .112)], [.017, .015, .005], 'bronze'), ('t', [(s * .040, .008, .092), (s * .070, .010, .068)], [.012, .004], 'bronze2'), ('t', [(s * .062, .008, .104), (s * .092, .010, .080)], [.010, .004], 'bronze2'))], .0040, 3, 1500)
def marblecolumn(k): # ivy winds round it, a golden ball on top
    z = steps_(k, .28, n=3); column(k, 0, 0, z, .90, .066); k.lathe(0, 0, [(.100, .898), (.104, .905), (.104, .925), (.080, .935), (.040, .940), (.030, .952)], 'marble', 20); k.ball(0, 0, 1.005, .064, 'goldd', 22); k.lathe(0, 0, [(.064, .998), (.069, 1.005), (.064, 1.012)], 'goldr', 22); acro(k, 0, 0, 1.075, .8); r = B(3); f = lambda t: E(-1.9 + t * 8.6) * (.092 - .022 * min(1, t * 3)) + Z * (z + .03 + t * .60); k.pipe([f(i / 40) for i in range(41)], [.008 - .005 * i / 40 for i in range(41)], 'oakd', 5)
    for i in range(34): p = f(i / 33) + V((r.uniform(-.012, .012), r.uniform(-.012, .012), r.uniform(-.015, .015))); k.leafy(p, .026, 5); i % 9 == 4 and k.ball(*(p + E(-1.9 + i / 33 * 8.6) * .020), .012, 'white', 7)
def orangetree(k): # in a clay pot with a garland
    k.lathe(0, 0, [(.085, 0), (.100, .008), (.100, .022), (.090, .032), (.112, .100), (.130, .165), (.134, .172)], 'terra', 24); k.lathe(0, 0, [(.128, .168), (.150, .176), (.156, .190), (.156, .206), (.146, .214), (.128, .212), (.124, .196)], 'terra', 24); k.lathe(0, 0, [(.126, .198), (0, .204)], 'soil', 18); n = 24; [k.ball(.121 * cos(t) + .008 * cos(t), .121 * sin(t) + .008 * sin(t), .118 + .014 * abs(sin(3 * t)), .0115, 'terra2' if 'terra2' in C else 'terra', 6) for t in [2 * pi * i / n for i in range(n)]]; import forum as F; k.pipe; F.tree_(k, 0, 0, 1.30, 'leafg', 'orange', .19, False)
    [k.leafy((.09 * cos(a), .09 * sin(a), .212), .028, 6) for a in (0, 1.4, 2.9, 4.4)]
def firebowl(k):
    z = steps_(k, .25); column(k, 0, 0, z, .44, .050); k.lathe(0, 0, [(.030, .44), (.055, .447), (.040, .462), (.060, .480), (.115, .515), (.158, .560), (.172, .590), (.186, .596), (.190, .606), (.184, .616), (.164, .616), (.150, .596)], 'goldd', 30); k.lathe(0, 0, [(.156, .600), (0, .604)], 'dark', 20); [k.lathe(0, 0, [(r, h - .005), (r + .007, h), (r, h + .005)], 'goldr', 30) for r, h in ((.112, .512), (.150, .550))]
    for i in range(4): a = i * pi / 2 + pi / 4; e = E(a); k.ring_flat if 0 else k.pipe([e * .176 + Z * .585, e * .215 + Z * .592, e * .220 + Z * .560, e * .175 + Z * .550], .008, 'goldr', 7)
    q = B(4); k.ao = 0; [k.pipe([E(a) * r * .5 + Z * .605, E(a + 2.6) * r * .5 + Z * .632], [.016, .012], 'oakd', 6) for a, r in ((.2, .17), (1.3, .18), (2.3, .16), (3.6, .17))]
    for i, (a, d, h, w) in enumerate([(0, 0, .27, .055)] + [(j * 2 * pi / 7, .062, .15 + .05 * (j % 3), .038) for j in range(7)] + [(j * 2 * pi / 5 + .4, .105, .09, .024) for j in range(5)]):
        p = E(a) * d; s = q.uniform(-.02, .02); k.pipe([p + Z * .600, p * 1.1 + Z * (.600 + h * .22), p * .9 + E(a + 1) * .014 + Z * (.600 + h * .55), p * .7 + E(a + 2) * .012 + V((s, 0, .600 + h))], [w * .6, w, w * .62, .001], ('shinego', 'shinefl')[i % 2 if i else 0], 9)
def mosaic(k): # many small stones: a blue border with waves, a purple ring, a golden sun
    n = 48; k.lathe(0, 0, [(.462, 0), (.470, .008), (.466, .018), (.445, .020), (.440, .014)], 'marble', n); k.lathe(0, 0, [(.445, .012), (0, .012)], 'wall3', n); q = B(6); k.ao = .15
    def ring(r0, r1, m, pick, z=.0175):
        for i in range(m): a0, a1 = 2 * pi * (i + .07) / m, 2 * pi * (i + .93) / m; c = tint(pick(i), .035); g = .003; p = [E(a0) * (r0 + g), E(a1) * (r0 + g), E(a1) * (r1 - g), E(a0) * (r1 - g)]; mid = sum(p, V((0, 0, 0))) / 4; k.poly([mid + (v - mid) * .90 + Z * z for v in p], Z, c); [k.poly([p[j] + Z * .012, p[(j + 1) % 4] + Z * .012, mid + (p[(j + 1) % 4] - mid) * .90 + Z * z, mid + (p[j] - mid) * .90 + Z * z], (p[j] + p[(j + 1) % 4] - mid * 2).normalized() + Z, c) for j in range(4)]
    ring(.410, .440, 72, lambda i: 'mosa'); [ring(.330 + .026 * j, .356 + .026 * j, 64, lambda i, j=j: 'mosa' if (i + j * 2) % 8 < 4 - (j == 1) else 'marble') for j in range(3)]; ring(.302, .328, 56, lambda i: 'mosb'); ring(.272, .300, 50, lambda i: 'mosc'); ring(.246, .270, 46, lambda i: 'mosc' if i % 2 else 'mosb')
    for j in range(5): r = .096 + .030 * j; m = 48; ring(r, r + .029, m, lambda i, j=j: 'mosb' if min(i % 6, 6 - i % 6) <= 2.2 - j * .55 else ('marble', 'marble2')[(i + j) % 2])
    ring(.062, .094, 20, lambda i: 'goldr'); ring(.030, .060, 12, lambda i: 'mosb'); k.lathe(0, 0, [(.028, .012), (.026, .020), (0, .022)], 'goldd', 14)
def marblebench(k): # rolled arms, lion feet, a purple cushion with tassels
    for s in (-1, 1): k.box(s * .215 - .032, s * .215 + .032, -.082, .082, .028, .150, 'marble', .008); k.box(s * .215 - .044, s * .215 + .044, -.094, .094, 0, .030, 'pale', .007); k.sweep([(-.05 + s * .0, .07)], [], 'pale') if 0 else None; [k.ball(s * .215, y * .083, .090, .022, 'goldd', 12) for y in (-1, 1)]
    k.box(-.315, .315, -.112, .112, .148, .182, 'marble', .010); k.box(-.300, .300, -.118, .118, .156, .166, 'goldd', .003)
    for s in (-1, 1): # the arms: a scroll of stone
        k.pipe([(s * .300, -.108, .225), (s * .300, .108, .225)], .040, 'marble', 18); [k.pipe([(s * .300 + .030 * cos(t * .8) * (1 - t / 16), y * .109, .225 + .030 * sin(t * .8) * (1 - t / 16)) for t in range(13)], .0045, 'goldd', 5) for y in (-1, 1)]; k.box(s * .285 - .028, s * .285 + .028, -.100, .100, .180, .215, 'marble', .006)
    n, m = 12, 6; f = lambda i, j: V((-.215 + .43 * i / n, -.088 + .176 * j / m, .184 + .036 * (1 - abs(2 * i / n - 1) ** 5) * (1 - abs(2 * j / m - 1) ** 4) - .006 * (i % 4 == 2 and j == 3))); [k.poly([f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)], [(f(min(n, a + 1), b) - f(max(0, a - 1), b)).cross(f(a, min(m, b + 1)) - f(a, max(0, b - 1))).normalized() for a, b in ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))], 'purp') for i in range(n) for j in range(m)]; k.pipe([f(0, 0), f(n, 0), f(n, m), f(0, m), f(0, 0)], .006, 'goldr', 6); [k.lathe(x, y, [(.0, .160), (.011, .164), (.008, .182), (.010, .190), (.004, .196)], 'goldd', 8) for x in (-.217, .217) for y in (-.095, .095)]
def goldhorse(k): # it stands sideways on its stone, one leg up
    a, b = 'bronze', 'bronze2'
    k.box(-.36, .36, -.19, .19, 0, .045, 'pale', .008); k.box(-.335, .335, -.165, .165, .044, .075, 'marble', .008); k.ao = .5; k.box(-.305, .305, -.137, .137, .074, .300, 'wall', .006); k.ao = 1
    for q, L, o in ((0, .61, .137), (1, .274, .305), (2, .61, .137), (3, .274, .305)):
        t = q * pi / 2
        with k.at(sin(t) * o, -cos(t) * o, 0, q):
            k.course(-L / 2, L / 2, .092, 0, .024, .016, 'pale'); k.sweep([(-L / 2 - .035, .292), (L / 2 + .035, .292)], [(0, -.01), (0, .018), (.010, .024), (.018, .036), (.036, .040), (.044, .030), (.046, -.05)], 'marble', tube=True)
            if q % 2 == 0: k.sweep([(-.19, .125), (.19, .125), (.19, .255), (-.19, .255)], [(-.004, 0), (-.004, .006), (.004, .010), (.010, .004), (.010, 0)], 'goldd', loop=True); k.ao = .2; k.poly([(-.19, .002, .125), (.19, .002, .125), (.19, .002, .255), (-.19, .002, .255)], V((0, 1, 0)), 'purp'); k.ao = 1; roman.sun(k, 0, .19, .050, .003, 14); [k.ball(g * .12, .006, .19, .014, 'goldd', 9) for g in (-1, 1)]
            else: roman.sun(k, 0, .19, .055, .002, 14)
    z = .336; k.box(-.29, .29, -.125, .125, z - .004, z + .014, 'pale', .005); z += .012; T = [(.215, 0, .385), (.262, .004, .400), (.300, .010, .330), (.292, .016, .210), (.312, .012, .130)]
    body = [('e', (.085, 0, .330), (.150, .078, .092), a), ('e', (-.075, 0, .335), (.110, .082, .100), a), ('e', (.150, 0, .350), (.082, .080, .090), a), ('t', [(-.110, 0, .385), (-.170, 0, .480), (-.205, 0, .560)], [.072, .056, .040], a), ('t', [(-.195, 0, .580), (-.270, 0, .540), (-.318, 0, .505)], [.042, .030, .023], a), ('e', (-.322, 0, .500), (.022, .021, .022), a), ('e', (-.215, 0, .562), (.040, .032, .040), a)]
    for s in (-1, 1): body += [('t', [(-.200, s * .018, .605), (-.203, s * .022, .648)], [.014, .003], a), ('t', [(.160, s * .042, .310), (.182, s * .046, .200), (.205, s * .046, .130), (.180, s * .046, .030)], [.054, .032, .020, .017], a), ('e', (.174, s * .046, .014), (.026, .021, .016), b)]
    body += [('t', [(-.110, .042, .290), (-.118, .046, .170), (-.114, .046, .100), (-.114, .046, .030)], [.044, .025, .021, .016], a), ('e', (-.120, .046, .014), (.026, .021, .016), b), ('t', [(-.115, -.042, .300), (-.200, -.046, .262), (-.226, -.046, .255)], [.044, .027, .022], a), ('t', [(-.226, -.046, .255), (-.205, -.046, .165)], [.021, .016], a), ('e', (-.206, -.046, .142), (.021, .020, .018), b)]
    statue(k, z, a, body, .0070, 5, 7000)
    for i in range(9): t = i / 8; p = V((-.208 + .115 * t, 0, z + .640 - .215 * t)); s = 1 if i % 2 else -1; k.pipe([p, p + V((.030, s * .022, .008)), p + V((.050, s * .046, -.030)), p + V((.052, s * .058, -.078))], [.018, .019, .013, .002], b, 7)
    k.pipe([V((-.206, 0, z + .640)), V((-.245, .004, z + .622)), V((-.262, .006, z + .588))], [.014, .013, .002], b, 7); [k.pipe([V(T[0]) + V((0, 0, z)), V(T[1]) + V((0, g * .010, z)), V(T[2]) + V((g * .006, g * .022, z)), V(T[3]) + V((g * .016, g * .018, z)), V(T[4]) + V((g * .010, g * .030, z - abs(g) * .02))], [.014, .024, .028, .022, .002], b, 8) for g in (-1, 0, 1)]
    [k.ball(-.248, g * .031, z + .566, .0068, 'dark', 8) for g in (-1, 1)]; k.pipe([(-.275, -.036, z + .532), (-.262, -.036, z + .560), (-.235, -.040, z + .590), (-.205, -.018, z + .612), (-.205, .018, z + .612), (-.235, .040, z + .590), (-.262, .036, z + .560), (-.275, .036, z + .532)], .0045, 'purp', 5); n = 12
    for i in range(n): # a purple cloth on its back
        u = lambda i_: -1.25 + 2.5 * i_ / n; f = lambda i_, x: V((x, sin(u(i_)) * .094, z + .340 + cos(u(i_)) * .102)); [k.poly([f(i, x0), f(i + 1, x0), f(i + 1, x1), f(i, x1)], [V((0, sin(u(q)), cos(u(q)))) for q in (i, i + 1, i + 1, i)], c) for x0, x1, c in ((-.035, -.026, 'goldr'), (-.026, .076, 'purp'), (.076, .085, 'goldr'))]
def victoryarch(k): # three stories of thanks: columns, a round arch, a purple field with suns, three small friends in gold
    from forum import voussoirs, soffit, arcade; D = .135
    for s in (-1, 1): k.box(s * .34 - .155, s * .34 + .155, -D - .035, D + .035, 0, .05, 'pale', .008); k.box(s * .34 - .138, s * .34 + .138, -D - .020, D + .020, .049, .085, 'marble', .006)
    k.ao = .8
    for g in (0, 2):
        with k.at(0, (-D, 0, D)[g], 0, g):
            arcade(k, 0, .44, .84, .98, .92); voussoirs(k, 0, .44, .84, 0, 13, .055); [k.box(q * .22 - .012, q * .22 + .030, -.01, .034, .600, .626, 'marble', .005) for q in (-1, 1)]; [roman.sun(k, q * .335, .80, .052, .003, 12) for q in (-1, 1)]; [k.window(q * .345, .235, .085, .24, two=False, dk=.7) for q in (-1, 1)]
            for q in (-1, 1): [column(k, q * .345 + e * .088, .045, .085, .955, .0245) for e in (-1, 1)]
            k.sweep([(-.505, .952), (.505, .952)], [(0, -.01), (0, .074), (.014, .080), (.020, .096), (.040, .102), (.050, .088), (.052, -.05)], 'marble', tube=True); k.sweep([(-.505, .992), (.505, .992)], [(0, .098), (.006, .106), (.012, .098), (.012, .08)], 'goldd')
            k.wall(-.455, .455, 1.0, 1.21, 0, 'wall', 0); k.sweep([(-.21, 1.045), (.21, 1.045), (.21, 1.165), (-.21, 1.165)], [(-.004, 0), (-.004, .010), (.006, .016), (.014, .006), (.014, 0)], 'goldd', loop=True); k.ao = .2; k.poly([(-.21, .003, 1.045), (.21, .003, 1.045), (.21, .003, 1.165), (-.21, .003, 1.165)], V((0, 1, 0)), 'purp'); k.ao = .8; [roman.sun(k, u, 1.105, .046, .004, 12) for u in (-.13, 0, .13)]
            for q in (-1, 1): [k.box(q * .345 + e * .088 - .026, q * .345 + e * .088 + .026, -.01, .035, 1.0, 1.20, 'marble', .006) for e in (-1, 1)]; k.ring(q * .345, 1.105, .036, [(-.004, .002), (-.002, .012), (.006, .014), (.010, .002)], 'pale', 18); k.ball(q * .345, .004, 1.105, .020, 'goldd', 12)
            k.sweep([(-.49, 1.195), (.49, 1.195)], [(0, -.01), (0, .046), (.012, .054), (.018, .070), (.036, .074), (.044, .060), (.046, -.05)], 'marble', tube=True)
        x = .46
    for s, q in ((-1, 3), (1, 1)):
        with k.at(s * .46, 0, 0, q): k.wall(-D, D, 0, 1.21, 0, 'wall', 2); k.course(-D - .03, D + .03, .972, 0, .034, .036, 'marble'); k.window(0, .30, .11, .30, hood=True); k.course(-D, D, 1.214, 0, .030, .030, 'marble')
    soffit(k, 0, .44, .84, -D, D); k.box(-.50, .50, -D - .05, D + .05, 1.236, 1.250, 'pale', .005)
    for x, h, m in ((-.13, 1.0, 'bronze'), (0, 1.18, 'bronze'), (.13, 1.0, 'bronze')): # three friends who hold hands
        k.lathe(x, 0, [(.052, 1.25), (.052, 1.262), (.040, 1.268)], 'marble', 14); z = 1.262; statue(k, z, m, [('t', [(x, 0, .0), (x, 0, .06 * h), (x, 0, .115 * h)], [.038, .032, .022], m), ('e', (x, 0, .150 * h), (.026, .026, .028), m)], .0060, 3, 700)
    k.pipe([(-.24, 0, 1.365), (-.13, -.006, 1.352), (-.065, -.012, 1.325), (0, -.008, 1.368), (.065, -.012, 1.325), (.13, -.006, 1.352), (.24, 0, 1.365)], .0095, 'bronze', 7); [(k.box(s * .42 - .035, s * .42 + .035, -.035, .035, 1.25, 1.275, 'marble', .005), k.ball(s * .42, 0, 1.318, .046, 'goldd', 16), acro(k, s * .42, 0, 1.368, .6)) for s in (-1, 1)]
def lamp_(k): # the street lamp of the empire: three warm balls on a fluted column
    z = steps_(k, .17); column(k, 0, 0, z, .50, .022); k.lathe(0, 0, [(.030, .498), (.036, .506), (.016, .520), (.012, .56)], 'goldd', 12); [(k.pipe([(0, 0, .515), (s * .060, 0, .505), (s * .088, 0, .530), (s * .084, 0, .556)], [.009, .008, .007, .006], 'goldd', 7), k.lathe(s * .084, 0, [(.012, .552), (.028, .560), (.022, .572)], 'goldr', 12), k.ball(s * .084, 0, .600, .037, 'glow', 15), acro(k, s * .084, 0, .640, .34)) for s in (-1, 1)]; k.lathe(0, 0, [(.014, .556), (.032, .566), (.025, .580)], 'goldr', 12); k.ball(0, 0, .620, .045, 'glow', 16); acro(k, 0, 0, .668, .42)
DECO = dict(emperorbanner=emperorbanner, marblecolumn=marblecolumn, orangetree=orangetree, firebowl=firebowl, mosaic=mosaic, marblebench=marblebench, goldhorse=goldhorse, victoryarch=victoryarch, lamp=lamp_)
if __name__ == '__main__':
    only = sys.argv[4].split(',') if len(sys.argv) > 4 else None; deco = only and only[0][:2] == 'd_'
    for d in (fine.recipes_, fine.river_): d.clear()
    fine.FINE[:] = []; homes.SHAPES.clear(); fine.GROUND[0] = bool(deco); fine.make({k: (f, 1, 1) for k, f in ({'d_' + n: flat(f) for n, f in DECO.items()} if deco else P).items()})
