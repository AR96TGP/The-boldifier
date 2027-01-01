# Trees with crooked branches in our own kit, and the three wonders. python wonders.py part parts [folder] [names]
from ornament import *; import ornament; from friends import scaffold, yard_of; from recipes import centre
_pal = fine._pal
PAL.update(leaft='#A9C64B', nightd='#3F4F8F'); LIME, DEEP = (.72, .83, .32), (.24, .44, .20)
def tuft_(k, p, r, seed=1, top=LIME, low=DEEP, mat='leaf', flat=.80, sub=2): # one loose tuft: big soft facets, light above and dark below
    q = B(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); 
    for v in bm.verts: v.co *= q.uniform(.86, 1.10)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=1, use_grid_fill=True); bm.normal_update()
    for v in bm.verts: v.co = v.co.normalized() * (v.co.length * .55 + .45) * q.uniform(.97, 1.04)
    if sub > 1: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=.055, segments=1, profile=.6, affect='EDGES'); bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=.25, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update(); p = V(p); g = q.uniform(-.05, .05); o = k.ao; k.ao = .75
    def c(v): t = min(1, max(0, .5 + v.z * .62 + g)); t = t * t * (3 - 2 * t); return Q([a + (b - a) * t for a, b in zip(low, top)], mat)
    for f in bm.faces: P = [V((v.co.x, v.co.y, v.co.z * flat)) for v in f.verts]; k.poly([p + x * r for x in P], [(v.normal * .75 + f.normal * .35).normalized() for v in f.verts], [c(v.co) for v in f.verts])
    bm.free(); k.ao = o
def crook(q, a, b, wild=.18, n=4): # a line that cannot walk straight
    a, b = V(a), V(b); L = (b - a).length; P = [a]
    for i in range(1, n): P.append(a.lerp(b, i / n) + V((q.uniform(-1, 1), q.uniform(-1, 1), q.uniform(-.5, .7))) * L * wild * (1 - .3 * i / n))
    return P + [b]
def oldtree(k, H, r, crown, seed=5, arms=7, roots=7, twigs=3, tufts=None, tr=.30, top=LIME, low=DEEP, vox=None, bark='bark', flat=.8): # trunk, roots and branches are one skin
    q = B(seed); parts = [('t', crook(q, (0, 0, 0), (0, 0, H * .62), .05), [r * 1.05, r * .92, r * .80, r * .76, r * .74], bark)]; tips = []
    for i in range(roots): a = 2 * pi * i / roots + q.uniform(-.25, .25); L = r * q.uniform(2.1, 3.0); parts.append(('t', [E(a) * r * .5 + Z * H * .16, E(a + .1) * r * 1.15 + Z * r * .42, E(a - .1) * L * .75 + Z * r * .16, E(a) * L], [r * .46, r * .36, r * .22, r * .06], bark))
    for i in range(arms):
        a = 2 * pi * i / arms + q.uniform(-.3, .3); hi = (i % 3) / 2; L = crown * q.uniform(.62, .86) * (1 - .45 * hi); z0 = H * (.44 + .20 * hi); tip = E(a) * L + Z * (H + crown * (.02 + .55 * hi) + q.uniform(-.06, .08) * crown); P = crook(q, Z * z0 + E(a) * r * .3, tip, .13); parts.append(('t', P, [r * .50, r * .36, r * .28, r * .20, r * .12], bark)); tips.append(tip)
        for j in range(twigs): b = a + q.uniform(-1.0, 1.0); s = P[2 + j % 2]; t = s + E(b) * crown * q.uniform(.28, .46) + Z * crown * q.uniform(.02, .30); parts.append(('t', crook(q, s, t, .15, 3), [r * .22, r * .16, r * .11, r * .06], bark)); tips.append(t)
    k.body(parts, vox or r * .13, 4, None, None)
    for i, t in enumerate(tips): tuft_(k, t + Z * crown * .06, crown * tr * q.uniform(.80, 1.12), seed * 50 + i, top, low, flat=flat)
    return tips, parts
def face(k, a): return k.spin(0, 0, a + pi / 2) # looks the way E(a) goes
def centred(f):
    n = len(CUR); f(); turn(n, 1, 1, 0, 0)
def ringwall(k, r, h, n, cs, w=.17, c2=None): # one row of cut stones and a flat moulding
    for i in range(n): t = 2 * pi * i / n; k.box(-pi * r / n + .003, pi * r / n - .003, -w, R.uniform(-.006, .004), 0, h - .022, tint(R.choice(cs), .02), .016, ax=(V((-sin(t), cos(t), 0)), E(t), Z), o=(r * cos(t), r * sin(t), 0))
    m = n; [k.box(-pi * r / m + .002, pi * r / m - .002, -w - .012, .014, h - .024, h, tint(c2 or cs[0], .015), .007, ax=(V((-sin(t), cos(t), 0)), E(t), Z), o=(r * cos(t), r * sin(t), 0)) for t in [2 * pi * (i + .5) / m for i in range(m)]]
def paving(k, r0, r1, z=.02, cs=('stone3', 'cobble', 'granite', 'stone')): # rings of flags
    n = max(1, round((r1 - r0) / .19)); w = (r1 - r0) / n
    for j in range(n):
        ra = r0 + w * (j + .5); m = max(5, round(2 * pi * ra / .25))
        for i in range(m): t = 2 * pi * (i + j % 2 * .5) / m; k.box(-pi * ra / m + .006, pi * ra / m - .006, -w / 2 + .005, w / 2 - .005, 0, z + R.uniform(0, .010), tint(R.choice(cs), .02), .010, ax=(V((-sin(t), cos(t), 0)), E(t), Z), o=(ra * cos(t), ra * sin(t), 0))
def lantern_on(k, p, z, s=1.0): k.pipe([p, (p.x, p.y, z + .05)], .0032, 'timber2', 4, False); return (p.x, p.y, z, s)
def elder(s):
    def f():
        q = B(5)
        with Fine() as k: ringwall(k, 1.30, .15, 30, ('stone', 'stone3', 'stone2', 'base3'), .19, 'stone3'); k.lathe(0, 0, [(1.12, 0), (1.12, .070), (.9, .085), (.5, .10), (.0, .11)], 'moss', 32); [k.box(-.17, .17, -.01, .12, z0, z0 + .055, tint('stone3', .02), .010, ax=(V((1, 0, 0)), V((0, 1, 0)), Z), o=(0, y, 0)) for z0, y in ((0, -1.46), (.050, -1.36))]; [k.box(x - .13, x + .13, y - .085, y + .085, .07, .112 - .0 * y, tint('stone3', .03), .012) for x, y in ((.03, -1.02), (-.05, -.80), (.02, -.60))]
        [flowerbed(cos(a) * .98 - .1, sin(a) * .98, 3, .09, seed=i) for i, a in enumerate([.2, 1.3, 2.3, 3.4, 5.6])]; [shroom(cos(a) * .88, sin(a) * .88, 1.0 + (i % 2) * .5, ('cap', 'cap2')[i % 2]) for i, a in enumerate((.7, 1.8, 2.9, 3.9, 5.25))]; [tuft(cos(a) * .7, sin(a) * .7) for a in (.4, 1.6, 2.6, 3.6, 5.8)]
        n = len(CUR); lantern(-.42, -1.34); lantern(.34, -1.34)
        if s == 1:
            with Fine() as k:
                k.lathe(0, 0, [(.36, .06), (.30, .13), (.18, .175), (.0, .18)], 'soil2' if 'soil2' in PAL else 'soil', 18); tips, _ = oldtree(k, .62, .050, .26, 3, 5, 4, 1, tr=.36, vox=.010); [k.pipe([E(a) * .22 + Z * .05, E(a) * .20 + Z * .55], .013, 'oakl', 6) for a in (.6, 2.7, 4.8)]; [k.pipe([E(a) * .20 + Z * .47, E(a) * .04 + Z * .46], .006, 'sack2', 5) for a in (.6, 2.7, 4.8)]; [k.ball(*(t + E(i) * .06 + Z * .05), .020, 'glow', 9) for i, t in enumerate(tips[:4])]
                k.lathe(-.42, -.30, [(.050, .09), (.055, .10), (.062, .20), (.058, .205)], 'iron2', 14); k.pipe([(-.365, -.30, .13), (-.30, -.30, .18), (-.27, -.30, .235)], [.012, .009, .011], 'iron2', 7); k.pipe([(-.475, -.30, .19), (-.53, -.30, .20), (-.52, -.30, .12), (-.472, -.30, .115)], .006, 'iron2', 5)
            n = len(CUR); barrel(.5, -.3, 'water', .8); turn(n, 0, 0, .085, 0); return
        H, r, c = ((1.15, .155, .72), (1.75, .33, 1.18))[s - 2]
        with Fine() as k:
            tips, _ = oldtree(k, H, r, c, 7 + s, 8 if s == 3 else 7, 8, 3 if s == 3 else 2, tr=.30 if s == 3 else .33); q = B(4)
            for i, t in enumerate(tips): # flowers that shine at night
                for j in range((5, 7)[s - 2]): a = 2.4 * j + i; e = (E(a) * .9 + Z * q.uniform(-.1, .9)).normalized(); rr = c * .30; o = t + Z * c * .06 + V((e.x, e.y, e.z * .8)) * rr * .93; flower_(k, o, .040 + .012 * s, ('shinerose', 'white', 'shine', 'shinerose')[(i + j) % 4], a)
            L = [lantern_on(k, t, t.z - q.uniform(.34, .60) * c, .9 if s == 3 else .7) for t in [t for t in tips if t.z < H + c * .20 and math.hypot(t.x, t.y) > c * .55][:(4, 8)[s - 2]]]
        [glowball(*l) for l in L]
        if s == 3: # somebody lives in it: a door, a window, a stair round the trunk and a small balcony
            _pal(); 
            with Fine() as k:
                with k.shift(0, 0, .10):
                    with face(k, -pi / 2):
                        with k.shift(0, .335): k.entry(0, 0, .20, .36, 1, True, 'moss' if False else 'green', True)
                    for a, z in ((-pi / 2 + 1.2, .62), (-pi / 2 - .15, .86)):
                        with face(k, a):
                            with k.shift(0, .272): k.pane(0, z, .10, .15, flowers=True)
                m = 13
                for i in range(m): a = -.35 + i * .285; z = .20 + i * .078; e = E(a); k.box(-.062, .062, .16, .50 - .006 * i, z - .016, z + .008, tint(R.choice(('oakl', 'wood2')), .03), .005, ax=(V((-sin(a), cos(a), 0)), e, Z)); k.pipe([e * .27 + Z * (z - .11), e * .42 + Z * (z - .02)], .010, 'oakd', 5); P = e * (.475 - .006 * i); k.pipe([P + Z * z, P + Z * (z + .17)], .0075, 'oakm', 6)
                k.pipe([E(-.35 + i * .285) * (.475 - .006 * i) + Z * (.20 + i * .078 + .175) for i in range(m)], .0095, 'oakl', 6); a = -.35 + 13.8 * .285; z = .20 + 13 * .078
                with face(k, a): [k.box(-.27 + .054 * i, -.27 + .054 * i + .050, .12, .62, z - .018, z + .004, tint('oakl', .03), .004) for i in range(10)]; [k.bent((0, 0), (0, 0), 0) for _ in ()]; [k.pipe([(x, .27, z - .26), (x, .56, z - .02)], .015, 'oakm', 6) for x in (-.2, .2)]; [k.pipe([(x, y, z), (x, y, z + .17)], .009, 'oakm', 6) for x, y in ((-.25, .60), (-.08, .60), (.08, .60), (.25, .60), (.25, .42), (-.25, .42))]; [k.pipe([(-.25, .42, z + h), (-.25, .60, z + h), (.25, .60, z + h), (.25, .42, z + h)], .008, 'oakl', 6) for h in (.10, .175)]; k.leafy((.18, .585, z + .17), .045, 24); [flower_(k, V((.18 + d, .60, z + .20)), .018, m_, a) for d, m_ in ((-.03, 'rose'), (0, 'white'), (.03, 'rose'))]
    centred(f)
def bowl(k, x, y, z, r, c, h=.13, water=True): # a wide shell on a foot
    k.lathe(x, y, [(r * .22, z - h * 1.1), (r * .20, z - h * .95), (r * .34, z - h * .80), (r * .70, z - h * .48), (r * .93, z - h * .12), (r * .98, z + .004), (r * 1.02, z + .012), (r * 1.02, z + .026), (r * .95, z + .030), (r * .91, z + .012)], c, 34); water and disc(k, x, y, z + .014, r * .92, 'water', 34); m = 18
    for i in range(m): a = 2 * pi * i / m; k.pipe([E(a) * r * t + Z * (z - h * u) + V((x, y, 0)) for t, u in ((.36, .82), (.71, .50), (.94, .14))], [.004, .013 * r / .4, .006], tint(c, .015), 5)
def jet(k, a, r0, z0, r1, z1, w=.010, up=.06): P = [E(a) * (r0 + (r1 - r0) * t) + Z * (z0 + (z1 - z0) * t * t + up * 4 * t * (1 - t) * .5) for t in [i / 8 for i in range(9)]]; k.pipe(P, [w * (.6 + .5 * i / 8) for i in range(9)], mul(col('water'), 1.18), 6); k.ball(*P[-1], w * 2.0, 'white', 7, .4)
def moonfountain(s):
    def f():
        with Fine() as k:
            paving(k, .98, 1.46); MS = ('moonstone', 'moonstone2', 'moonstone')
            if s == 1: k.lathe(0, 0, [(1.0, 0), (.96, .055), (.80, .035), (.0, .03)], 'soil2' if 'soil2' in PAL else 'soil', 28); [k.box(-.10 + dx, .10 + dx, -.08 + dy, .08 + dy, z, z + .15, tint('moonstone', .02), .014) for dx, dy, z in ((-.4, -.45, .04), (-.15, -.55, .04), (-.28, -.50, .195), (.25, -.6, .04))]; k.lathe(0, 0, [(.24, .03), (.24, .12), (.18, .14), (.16, .34), (.20, .37), (.20, .40)], 'moonstone2', 14)
            else:
                ringwall(k, 1.00, .25, 26, MS, .15, 'moonstone2'); k.lathe(0, 0, [(1.05, 0), (1.05, .045), (1.02, .06), (.99, .065)], 'moonstone2', 36); disc(k, 0, 0, .175, .87, 'water', 40); disc(k, 0, 0, .179, .62, mul(col('water'), 1.05), 32)
                for i in range(13): # the moon in all her faces, round the wall
                    a = 2 * pi * (i + .5) / 13; t = i / 12; e, w = E(a), V((-sin(a), cos(a), 0)); o = e * 1.012 + Z * .135; r = .052; L = [(cos(b), sin(b)) for b in [pi / 2 + pi * j / 9 for j in range(10)]]; T = [(cos(b) * (2 * t - 1) * -1 if True else 0, sin(b)) for b in [-pi / 2 + pi * j / 9 for j in range(10)]]; k.poly([o + (w * x + Z * y) * r for x, y in [(cos(b), sin(b)) for b in [2 * pi * j / 18 for j in range(18)]]], e, 'nightd'); L = [(-math.sqrt(max(0, 1 - y * y)), y) for y in [-1 + 2 * j / 9 for j in range(10)]]; T = [((2 * t - 1) * math.sqrt(max(0, 1 - y * y)), y) for y in [-1 + 2 * j / 9 for j in range(10)]]
                    [k.poly([o + e * .002 + (w * L[j][0] + Z * L[j][1]) * r, o + e * .002 + (w * T[j][0] + Z * T[j][1]) * r, o + e * .002 + (w * T[j + 1][0] + Z * T[j + 1][1]) * r, o + e * .002 + (w * L[j + 1][0] + Z * L[j + 1][1]) * r], e, 'shine') for j in range(9)]
                k.lathe(0, 0, [(.26, .10), (.26, .21), (.20, .235), (.13, .28), (.10, .36), (.13, .43), (.15, .46), (.11, .50)], 'moonstone', 20); bowl(k, 0, 0, .60, .46, 'moonstone2')
                if s == 2: k.lathe(0, 0, [(.10, .60), (.12, .66), (.085, .70), (.075, .92), (.11, .95), (.11, .98)], 'moonstone', 16)
                else:
                    k.lathe(0, 0, [(.12, .60), (.13, .66), (.085, .70), (.066, .80), (.085, .90), (.11, .94), (.08, .97)], 'moonstone', 18); bowl(k, 0, 0, 1.08, .255, 'moonstone', .10); k.lathe(0, 0, [(.075, 1.08), (.085, 1.13), (.05, 1.155), (.045, 1.18), (.07, 1.20), (.06, 1.215)], 'gold', 16); [jet(k, 2 * pi * i / 10, .245, 1.095, .345, .630, .008) for i in range(10)]; [jet(k, 2 * pi * (i + .5) / 14, .455, .625, .66, .185, .010, .05) for i in range(14)]
                    for i in range(8): a = 2 * pi * i / 8 + .2; jet(k, a, .84, .24, .52, .63, .007, .34)
        if s == 1:
            planks(-.1, .9, 4, .5, .2); n = len(CUR)
            with Fine() as k: # a wooden crane lifts a stone
                [k.pipe([(q * .22, y, 0), (q * .02, 0, 1.18)], .028, 'oakm', 7) for q in (-1, 1) for y in (-.16, .16)]; k.pipe([(0, .42, .92), (0, 0, 1.18), (0, -.70, 1.36)], [.026, .032, .022], 'oakl', 7); k.wheel(0, -.68, 1.34, .055, 'oakd', 6, 0, .02, 'iron'); k.wheel(.20, .0, .50, .15, 'oakl', 8, 0, .022, 'iron'); k.pipe([(0, -.735, 1.34), (0, -.735, .86)], .006, 'sack2', 5); k.pipe([(0, -.62, 1.36), (0, .0, 1.20), (.17, .0, .52)], .006, 'sack2', 5); k.box(-.11, .11, -.845, -.625, .62, .80, 'moonstone', .016); [k.pipe([(x, -.735, .80), (0, -.735, .87)], .005, 'sack2', 4) for x in (-.10, .10)]
            turn(n, .45, .45, 0, -.8)
        if s == 2: n = len(CUR); scaffold(.0, 1.15, 6) if False else None; lilies(0, 0, .19, 5, 4, .7)
        if s == 2:
            with Fine() as k:
                P = [E(pi / 3 * (i + .5)) * .72 for i in range(6)]; [k.pipe([p, p * .98 + Z * 1.25], .022, 'oakl', 7) for p in P]
                for z in (.52, 1.02):
                    for i in range(6): a, b = P[i], P[(i + 1) % 6]; [k.pipe([a * (1 + o) + Z * z, b * (1 + o) + Z * z], .026, tint('wood2', .03), 4) for o in (-.05, .02)]; k.pipe([a + Z * (z + .16), b + Z * (z + .16)], .010, 'oakl', 5)
                [k.pipe([P[i] + Z * .05, P[(i + 1) % 6] + Z * .50], .012, 'oakm', 5) for i in range(0, 6, 2)]; [k.pipe([P[0] * 1.02 + V((q, 0, 0)) + Z * 0, P[0] * 1.02 + V((q, 0, 0)) + Z * 1.0], .011, 'oakm', 5) for q in (.05, .16)]; [k.pipe([P[0] * 1.02 + V((.05, 0, z)), P[0] * 1.02 + V((.16, 0, z))], .008, 'oakl', 5) for z in [.12 + .11 * i for i in range(8)]]
        if s == 3:
            lilies(0, 0, .19, 9, 4, .78); n = len(CUR); crescent(.40, 'shine', .11, .04); turn(n, .02, 0, 1.60, 0)
            with Fine() as k: # she sleeps, with a star beside her
                for g in (-1, 1): Y = g * .058; k.pipe([(-.285, Y, 1.655), (-.255, Y * 1.03, 1.640), (-.222, Y, 1.652)], .006, 'gold2', 5); k.pipe([(-.215, Y, 1.560), (-.190, Y * 1.03, 1.545), (-.160, Y, 1.548)], .005, 'gold2', 5)
                x, z, r = .13, 1.60, .10
                for i in range(10): a, b = pi / 2 + pi / 5 * i, pi / 2 + pi / 5 * (i + 1); g = lambda t, j: (x + r * (1 if j % 2 == 0 else .44) * cos(t), 0, z + r * (1 if j % 2 == 0 else .44) * sin(t)); [k.poly([(x, y * .035, z), g(a, i), g(b, i + 1)], V((cos((a + b) / 2) * .5, y, sin((a + b) / 2) * .5)), 'gold') for y in (-1, 1)]
                k.pipe([(x, 0, 1.955), (x, 0, z + r)], .004, 'gold', 5)
                for a in (0, pi / 2, pi): # curved benches
                    for i in range(7): t = a + (i - 3) * .062; k.box(-.041, .041, -.075, .075, .145, .172, tint('moonstone', .02), .008, ax=(V((-sin(t), cos(t), 0)), E(t), Z), o=E(t) * 1.25)
                    [k.lathe(*(E(a + g * .15) * 1.25).to_tuple()[:2], [(.050, .02), (.050, .04), (.030, .06), (.034, .12), (.050, .145)], 'moonstone2', 10) for g in (-1, 1)]
            for a in (.8, 2.35, 3.9, 5.5): n = len(CUR); moonlamp(); turn(n, cos(a) * 1.27, sin(a) * 1.27, .03, a + pi / 2)
        else: n = len(CUR); crate(1.05, 1.05, 'stone3', .3); logs(-1.0, 1.12, 2, .5, .05, .5)
    centred(f)
def startower(s):
    H = (.62, 1.45, 2.24)[s - 1]; _pal()
    def f():
        q = B(2)
        with Fine() as k:
            paving(k, .72, 1.46); rad = lambda z: .80 - .125 * min(1, z / 2.24); k.lathe(0, 0, [(rad(0) - .03, 0), (rad(H) - .03, H)], 'stone2', 26); z = 0; row = 0
            while z < H - .02:
                h = .115 if row < 2 else q.choice((.085, .095, .105)); h = min(h, H - z); r = rad(z + h / 2) + (.045 if row < 2 else 0); m = max(10, round(2 * pi * r / (.26 if row < 2 else .20)))
                for i in range(m): t = 2 * pi * (i + row % 2 * .5) / m; k.box(-pi * r / m + .0025, pi * r / m - .0025, -.05, R.uniform(-.004, .006), z + .002, z + h - .002, tint(q.choice(('stone3', 'granite', 'granite', 'stone', 'base3')), .02), .008, ax=(V((-sin(t), cos(t), 0)), E(t), Z), o=E(t) * r, skip=((1, -1),))
                z += h; row += 1
            band = lambda z, o=.03, c='moonstone2', h=.045: k.lathe(0, 0, [(rad(z), z - h), (rad(z) + o * .5, z - h * .8), (rad(z) + o * .6, z - h * .4), (rad(z) + o, z - h * .2), (rad(z) + o, z + h * .2), (rad(z) + o * .4, z + h * .45), (rad(z) - .01, z + h * .5)], c, 32)
            if s > 1: band(1.02)
            with face(k, -pi / 2):
                with k.shift(0, rad(.2) + .035): k.entry(0, .09, .27, .44, 2, True, 'night' if False else 'blue', True)
            for z, A in ((.62, (0, pi / 2, pi)), (1.22, (-pi / 2, 0, pi / 2, pi)), (1.66, (-pi / 4, pi / 4, 3 * pi / 4, 5 * pi / 4))):
                if z + .45 < H or (z + .32 < H and s == 3):
                    for a in A:
                        with face(k, a):
                            with k.shift(0, rad(z + .1) + .004): k.pane(0, z, .135, .23, flowers=z < 1)
            if s == 3:
                for i in range(16): a = 2 * pi * (i + .5) / 16; 
                for i in range(16):
                    with face(k, 2 * pi * (i + .5) / 16):
                        with k.shift(0, rad(2.1)): k.corbel(0, 2.215, .05, .17, .20, 0, 'moonstone2')
                k.lathe(0, 0, [(.68, 2.205), (.895, 2.215), (.905, 2.23), (.905, 2.255), (.885, 2.268), (.60, 2.270)], 'moonstone', 36); m = 40
                for i in range(m): x, y = (E(2 * pi * i / m) * .865).to_tuple()[:2]; k.lathe(x, y, [(.010, 2.268), (.010, 2.280), (.019, 2.315), (.009, 2.355), (.014, 2.375), (.010, 2.395)] if i % 5 else [(.024, 2.268), (.024, 2.40), (.030, 2.41), (.030, 2.425), (.014, 2.435)], 'moonstone', 7 if i % 5 else 4, .004, smooth=True if i % 5 else None); i % 5 or k.ball(x, y, 2.455, .022, 'gold', 9)
                k.pipe([E(2 * pi * i / 48) * .865 + Z * 2.402 for i in range(49)], .015, 'moonstone', 6, False); r = .56; k.lathe(0, 0, [(r, 2.26), (r, 2.66)], 'granite', 28)
                for i in range(12):
                    a = 2 * pi * i / 12
                    with face(k, a + pi / 12):
                        with k.shift(0, r - .012): k.box(-.026, .026, 0, .030, 2.27, 2.64, 'moonstone2', .006)
                    with face(k, a):
                        with k.shift(0, r - .008): k.pane(0, 2.36, .125, .22, sill=False)
                k.lathe(0, 0, [(.585, 2.63), (.625, 2.645), (.640, 2.665), (.640, 2.69), (.600, 2.705), (.575, 2.705)], 'gold', 36); R0 = .58; sq = .95; dome = lambda a, t, o=0: E(a) * (R0 + o) * cos(t) + Z * (2.70 + (R0 + o) * sq * sin(t)); n = 32; m = 9; k.ao = .25; az = -pi / 2 + .5; gap = .16
                for i in range(n):
                    a, b = 2 * pi * i / n, 2 * pi * (i + 1) / n
                    for j in range(m): t0, t1 = pi / 2 * j / m, pi / 2 * (j + 1) / m; P = [dome(a, t0), dome(b, t0), dome(b, t1), dome(a, t1)][:4 if j < m - 1 else 3]; k.poly(P, [V((p.x, p.y, (p.z - 2.70) / sq)).normalized() for p in P], mul(col('night'), 1.05 - .04 * (i % 2)))
                for i in range(8): a = az + pi / 8 + pi / 4 * i; k.pipe([dome(a, pi / 2 * j / 10, .002) for j in range(10)], [.013] * 9 + [.009], 'gold', 6)
                def star(p, nn, r, c='shine'): nn = nn.normalized(); u = Z.cross(nn).normalized() if abs(nn.z) < .98 else V((1, 0, 0)); w = nn.cross(u); [k.poly([p + nn * r * .30, p + (u * cos(t) + w * sin(t)) * r * (1 if i % 2 == 0 else .44) + nn * .003, p + (u * cos(t + pi / 5) + w * sin(t + pi / 5)) * r * (1 if i % 2 else .44) + nn * .003], (nn + (u * cos(t + pi / 10) + w * sin(t + pi / 10)) * .45).normalized(), c) for i, t in enumerate([pi / 2 + pi / 5 * i for i in range(10)])]
                g = B(9); P = []
                for i in range(8):
                    base = az + pi / 4 * (i + .5) + pi / 8; pts = [(base + da, t) for da, t in [(g.uniform(-.28, .28), .14 + .17 * j + g.uniform(-.05, .05)) for j in range(5)]]; pts = [(base + (a - base) * cos(t * .4), t) for a, t in pts]
                    for a, t in pts: p = dome(a, t, .003); star(p, V((p.x, p.y, (p.z - 2.7) / sq)), g.choice((.030, .040, .055)))
                    [k.pipe([dome(a0 + (a1 - a0) * j / 4, t0 + (t1 - t0) * j / 4, .004) for j in range(5)], .0028, 'gold', 4, False) for (a0, t0), (a1, t1) in zip(pts, pts[1:])] # a constellation in every field
                with face(k, az): # the telescope looks out of an open slit
                    k.ao = .6; ang = .62; d = V((0, cos(ang), sin(ang))); o = V((0, .10, 2.80)); w = .17; T = [.26 + .13 * j for j in range(8)]; F_ = lambda x, t, e=0: V((x, (R0 + e) * cos(t) * math.sqrt(max(0, 1 - (x / R0) ** 2)), 2.70 + (R0 + e) * sq * sin(t)))
                    [k.poly([F_(-w, t0, .006), F_(w, t0, .006), F_(w, t1, .006), F_(-w, t1, .006)], V((0, cos(t0), sin(t0))), 'nightd' if j else 'nightd') for j, (t0, t1) in enumerate(zip(T, T[1:]))]; [k.pipe([F_(x * w, t, .010) for t in T], .014, 'gold', 6) for x in (-1, 1)]; [k.pipe([F_(-w, t, .010), F_(0, t, .012), F_(w, t, .010)], .014, 'gold', 6) for t in (T[0], T[-1])]; q0 = lambda t: o + d * t
                    k.pipe([q0(.30), q0(.62)], .098, 'bronze', 18, False); k.pipe([q0(.60), q0(.64)], .112, 'gold', 18); k.pipe([q0(.64), q0(.98)], .118, 'bronze', 18, False); [k.pipe([q0(t), q0(t + .022)], .126, 'gold', 18) for t in (.72, .90)]; k.pipe([q0(.96), q0(.985), q0(1.02), q0(1.05)], [.126, .142, .142, .130], 'gold', 20); c = q0(1.0505); u = V((1, 0, 0)); v = d.cross(u); [k.poly([c + d * h + (u * cos(t) + v * sin(t)) * r for t in [2 * pi * i / 20 for i in range(20)]], d, m_) for r, m_, h in ((.112, 'shine', .001), (.075, 'white', .003))]; k.pipe([q0(.70) + V((0, 0, .15)), q0(.98) + V((0, 0, .13))], .022, 'gold2', 9)
                k.lathe(0, 0, [(.060, 3.235), (.050, 3.262), (.020, 3.275), (.012, 3.30), (.012, 3.42), (.026, 3.43), (.026, 3.45), (.008, 3.46), (.008, 3.56), (.0, 3.60)], 'gold', 12); star(V((0, -.004, 3.60)), V((0, -1, 0)), .075, 'gold'); star(V((0, .004, 3.60)), V((0, 1, 0)), .075, 'gold')
                _pal(); 
        if s == 3:
            for a in (-pi / 2 - .42, -pi / 2 + .42): x, y = (E(a) * .745).to_tuple()[:2]; banner(x, y, 2.0, 0, 'night', .5); o = CUR[-1]
            n = len(CUR); sundial(); turn(n, -1.02, -.94, .02, 0); [lantern(x, -1.12) for x in (-.34, .24)]; bushy(.95, -.85, .9); bushy(-1.1, .75, .8); [flowerbed(cos(a) * .98, sin(a) * .98, 3, .08, seed=int(a * 9)) for a in (.3, 2.6, 5.4)]
        else:
            n = len(CUR); scaffold(.98, H + .5, 8); turn(n, -1, -1, 0, 0); n = len(CUR); planks(-1.1, -1.12, 4, .5, .2); logs(1.05, -1.15, 2, .5, .05, .1); crate(1.2, 1.15, 'stone3', .3)
            with Fine() as k: [k.box(-1.25 + i * .19, -1.08 + i * .19, 1.05, 1.21, (j) * .152, .15 + j * .152, tint(('stone', 'granite', 'stone3')[i % 3], .02), .012) for i, j in ((0, 0), (1, 0), (2, 0), (0, 1), (1, 1))]
    centred(f)
W3 = {f'{k}_{s}': ((lambda f=f, s=s: f(s)), 3, 3) for k, f in (('elder', elder), ('moonfountain', moonfountain), ('startower', startower)) for s in (1, 2, 3)}
if __name__ == '__main__': fine.make({**ornament.MORE, **W3})
