# The small things of the village at the level of fine.py: barrels, crates, fences, stalls, logs, cabbages. They take the place of the old ones everywhere,
# in the recipes, by the river, with the forest and mountain people too. Same names, same arguments.
from fine import *; import fine, friends, recipes, river, buildings, homes, kit
_pal = fine._pal; _pal(); C.update({k: sharp.rgb(PAL[k], k) for k in ('slate', 'slate2')})
def add_(name, f): # every file that knows this name now knows the new one
    for m in (kit, buildings, homes, recipes, river, friends, fine, sys.modules.get('deco')):
        if m and hasattr(m, name): setattr(m, name, f)
    globals()[name] = f; return f
def prop(f): return add_(f.__name__, f)
def set_(n, x, y, a=0.0, z=0.0): turn(n, x, y, z, a)
# ---------------------------------------------------------------- shapes
def pipe(s, P, r, c, n=7, caps=True, sq=1.0): # round, along any line: ropes, branches, handles, fishes. r: one number or one for every point
    P = [V(p) for p in P]; m = len(P); r = r if isinstance(r, (list, tuple)) else [r] * m; T = [(P[min(m - 1, i + 1)] - P[max(0, i - 1)]).normalized() for i in range(m)]; a = T[0].orthogonal().normalized() if abs(T[0].z) > .9 else T[0].cross(V((0, 0, 1))).normalized(); F_ = []
    for t in T: a = (a - t * a.dot(t)).normalized(); F_.append((a, t.cross(a)))
    g = lambda i, k: (F_[i][0] * math.cos(2 * pi * k / n) + F_[i][1] * math.sin(2 * pi * k / n) * sq)
    for i in range(m - 1):
        for k in range(n):
            q = [P[i] + g(i, k) * r[i], P[i + 1] + g(i + 1, k) * r[i + 1], P[i + 1] + g(i + 1, k + 1) * r[i + 1], P[i] + g(i, k + 1) * r[i]]; w = [g(i, k), g(i + 1, k), g(i + 1, k + 1), g(i, k + 1)]
            if r[i + 1] < 1e-4: q, w = [q[0], q[1], q[3]], [w[0], w[1], w[3]]
            elif r[i] < 1e-4: q, w = q[:3], w[:3]
            s.poly(q, w, c[i] if isinstance(c, list) else c)
    if caps: [r[i] > .004 and s.poly([P[i] + g(i, k) * r[i] for k in range(n)], T[i] * q, c[i] if isinstance(c, list) else c) for i, q in ((0, -1), (-1, 1))]
def disc(s, x, y, z, r, c, n=12): s.poly([(x + r * math.cos(2 * pi * i / n), y + r * math.sin(2 * pi * i / n), z) for i in range(n)], V((0, 0, 1)), c)
def rock(s, x, y, w, d, h, c='stone', soft=.016, seed=None, z=0): # a big stone: few faces, and every border between them is round
    import bmesh; q = B(seed if seed is not None else int((x * 31 + y * 17 + w) * 1000)); bm = bmesh.new()
    for i in range(15): t = math.acos(1 - 2 * (i + .5) / 15); a = 2.4 * i + q.uniform(-.35, .35); e = V((math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t))); k = (abs(e.x) ** 3.2 + abs(e.y) ** 3.2 + abs(e.z) ** 3.2) ** (-1 / 3.2) * q.uniform(.9, 1.06); bm.verts.new((e.x * w / 2 * k, e.y * d / 2 * k, max(-.1 * h, e.z * h * .5 * k + h * .45)))
    r = bmesh.ops.convex_hull(bm, input=bm.verts); [bm.verts.remove(v) for v in list(bm.verts) if not v.link_faces]; bmesh.ops.dissolve_limit(bm, angle_limit=.30, verts=bm.verts, edges=bm.edges); bmesh.ops.bevel(bm, geom=list(bm.edges) + list(bm.verts), offset=min(soft, min(w, d, h) * .12), segments=2, profile=.5, affect='EDGES'); bm.normal_update(); N = {}
    for v in bm.verts: n = V((0, 0, 0)); [n.__iadd__(f.normal * f.calc_area()) for f in v.link_faces]; N[v.index if v.index >= 0 else id(v)] = n
    bm.verts.index_update(); N = [sum((f.normal * f.calc_area() for f in v.link_faces), V((0, 0, 0))).normalized() for v in bm.verts]; b = tint(c, .02)
    for f in bm.faces: s.poly([v.co + V((x, y, z)) for v in f.verts], [N[v.index] for v in f.verts], mul(b, .96 + .08 * max(0, f.normal.z)))
    bm.free()
def leaf_(s, p, e, up, l, w, c, bend=.3): # one big leaf, folded and bent: cabbage, rhubarb
    p, e, up = V(p), V(e).normalized(), V(up).normalized(); q = e.cross(up).normalized(); c = tint(c, .025); m = [p, p + e * l * .5 + up * l * bend * .7, p + e * l + up * l * bend * .5]; a, b = [p + e * l * .45 + q * g * w / 2 + up * l * bend for g in (-1, 1)], [p + e * l * .82 + q * g * w * .38 + up * l * bend * .85 for g in (-1, 1)]
    for g in (0, 1): n = (up - e * .2 + q * (.35 if g else -.35) * -1).normalized(); s.poly([m[0], a[g], b[g], m[2], m[1]], n, c)
def fishy(s, p, e, l, c, sq=.55): p, e = V(p), V(e).normalized(); pipe(s, [p + e * l * t for t in (0, .06, .22, .45, .7, .84)], [l * r for r in (.02, .075, .14, .15, .08, .035)], c, 8, False, sq); u = e.orthogonal().normalized() if abs(e.z) > .8 else V((0, 0, 1)); t = p + e * l * .83; [s.poly([t, t + e * l * .2 + u * g * l * .12, t + e * l * .13], e.cross(u) * h, mul(col(c), .9)) for g in (-1, 1) for h in (-1, 1)]; [s.ball(*(p + e * l * .1 + e.cross(u) * g * l * .055 + u * l * .02), l * .022, 'iron', 5) for g in (-1, 1)]
def apple(s, x, y, z, r, c): s.ball(x, y, z, r, tint(c, .03), 8, .92); s.box(x - .001, x + .002, y - .001, y + .002, z + r * .8, z + r * 1.35, 'timber2', 0)
def carrot_(s, p, e, l=.08, top=True): p, e = V(p), V(e).normalized(); pipe(s, [p, p + e * l * .08, p + e * l * .5, p + e * l], [l * .11, l * .16, l * .11, .0], tint('carrot', .03), 7, False); top and [s.poly([p, p - e * l * .35 + q * l * .13, p - e * l * .62 + q * l * .2, p - e * l * .3 + q.cross(e) * l * .10], q.cross(e) - e * .3, tint('leafg', .04)) for q in [(e.orthogonal().normalized() * math.cos(a) + e.cross(e.orthogonal().normalized()) * math.sin(a)) for a in (0, 1.3, 2.6, 3.9, 5.2)]]
def cabbage_(s, x, y, z, r=.075, n=11):
    s.ball(x, y, z + r * .62, r * .62, 'cabbage2', 9)
    for i in range(n): a = i * 2.4 + R.uniform(-.2, .2); o = i / n; e = V((math.cos(a), math.sin(a), 0)); leaf_(s, (x + e.x * r * .35, y + e.y * r * .35, z + r * (.12 + .3 * (1 - o))), e + V((0, 0, 1.4 - 1.25 * o)), V((0, 0, 1)) - e * (.9 - .5 * o), r * (.75 + .35 * o), r * 1.0, 'cabbage' if i % 3 else 'cabbage2', .22)
def pumpkin_(s, x, y, z, r=.075, c='pumpkin'):
    n, m = 18, 6; c = tint(c, .02); f = lambda i, j: (lambda a, t: (lambda q: V((q * math.cos(a) * math.sin(t), q * math.sin(a) * math.sin(t), .74 * r * (1 - math.cos(t)) - .16 * r * (max(0, t - 2.3)) ** 1)))(r * (.93 + .09 * abs(math.cos(a * 4.5)))))(2 * pi * i / n, pi * j / m)
    for i in range(n):
        for j in range(m): q = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]; q = q[1:] if j == 0 else (q[:3] if j == m - 1 else q); s.poly([p + V((x, y, z)) for p in q], [(p - V((0, 0, .74 * r))).normalized() for p in q], mul(c, .90 if i % 2 else 1.03))
    pipe(s, [(x, y, z + r * 1.32), (x + r * .06, y, z + r * 1.6), (x + r * .26, y + r * .05, z + r * 1.75)], [r * .14, r * .09, r * .11], 'leaf2', 6)
def goods(s, m, x0, x1, y0, y1, z, seed=1, high=1): # a heap of something
    q = B(seed); w, d = x1 - x0, y1 - y0; big = {'cabbage': .044, 'cabbage2': .044, 'pumpkin': .043, 'bread': .032, 'dough': .032}.get(m, .024 if m not in ('stone', 'stone2', 'stone3', 'iron2', 'granite') else .04); g = big * 1.9; nx, ny = max(1, int(w / g)), max(1, int(d / g))
    for l in range(high + 1):
        for i in range(max(1, nx - l)):
            for j in range(max(1, ny - l)):
                x = (x0 + x1) / 2 + (i - (max(1, nx - l) - 1) / 2) * w / nx + q.uniform(-.004, .004); y = (y0 + y1) / 2 + (j - (max(1, ny - l) - 1) / 2) * d / ny + q.uniform(-.004, .004); zz = z + l * big * 1.25
                if m in ('cabbage', 'cabbage2'): cabbage_(s, x, y, zz - .01, big, 7)
                elif m == 'pumpkin': pumpkin_(s, x, y, zz, big)
                elif m == 'carrot': carrot_(s, (x, y + .02, zz + .016), (q.uniform(-.5, .5), -1, q.uniform(-.1, .2)), .072)
                elif m in ('bread', 'dough'): s.loaf(x, y, zz, i + j)
                elif m in ('fish', 'fish2'): fishy(s, (x - .035, y, zz + .014), (1, q.uniform(-.4, .4), q.uniform(-.1, .2)), .085, ('fish', 'fish2')[(i + j) % 2])
                elif m in ('rose', 'lilac', 'white', 'gold') and z > .1: s.leafy((x, y, zz + .012), .020, 7); [s.ball(x + q.uniform(-.014, .014), y + q.uniform(-.014, .014), zz + .036 + q.uniform(-.004, .01), .010, m, 6) for _ in range(3)]
                elif m in ('stone', 'stone2', 'stone3', 'iron2', 'granite'): rock(s, x, y, big * 1.8, big * 1.7, big * 1.5, m, .006, q.randint(0, 9999), zz)
                elif m == 'heart' or m == 'red': apple(s, x, y, zz + big * .8, big, m)
                else: s.ball(x, y, zz + big * .8, big, tint(m if m in PAL else 'heart', .03), 8)
# ---------------------------------------------------------------- wood
@prop
def barrel(x, y, top=None, s=1.0):
    n0 = len(CUR); n = 13; pr = [(.0, .058), (.03, .068), (.075, .0745), (.115, .0745), (.16, .068), (.198, .058)]
    with Fine() as k:
        for i in range(n):
            c = tint(R.choice(('oakl', 'timber', 'oakm')), .025); a0, a1 = 2 * pi * i / n + .012, 2 * pi * (i + 1) / n - .012
            for (z0, r0), (z1, r1) in zip(pr, pr[1:]): g = lambda a, r, z: V((r * math.cos(a), r * math.sin(a), z)); e = lambda a: V((math.cos(a), math.sin(a), 0)); k.poly([g(a0, r0, z0), g(a1, r0, z0), g(a1, r1, z1), g(a0, r1, z1)], [e(a0), e(a1), e(a1), e(a0)], c)
            k.poly([(.058 * math.cos(a0), .058 * math.sin(a0), .198), (.058 * math.cos(a1), .058 * math.sin(a1), .198), (.048 * math.cos(a1), .048 * math.sin(a1), .198), (.048 * math.cos(a0), .048 * math.sin(a0), .198)], V((0, 0, 1)), 'wood')
        k.lathe(0, 0, [(.0655, .002), (.0725, .19)], 'timber2', 13); [k.lathe(0, 0, [(r, z - .008), (r + .0035, z - .007), (r + .0055, z + .007), (r + .001, z + .008)], 'iron', 16) for z, r in ((.026, .0665), (.066, .0735), (.130, .0735), (.172, .0650))]
        if top in ('mead', 'water', 'honey', 'hot'): disc(k, 0, 0, .185, .049, top); top == 'mead' and [k.ball(math.cos(a) * r, math.sin(a) * r, .187, .014, 'white', 6, .5) for a, r in ((.3, .03), (1.6, .035), (3, .025), (4.2, .034), (5.3, .028))]
        elif top in ('fish', 'fish2'): disc(k, 0, 0, .180, .049, 'water'); [fishy(k, (math.cos(a) * .026, math.sin(a) * .026, .150), (math.cos(a) * .35, math.sin(a) * .35, 1), .10, c) for a, c in ((.5, top), (2.4, 'fish'), (4.3, 'fish2'))]
        elif top: disc(k, 0, 0, .180, .049, 'timber2'); [apple(k, math.cos(a) * r, math.sin(a) * r, .19 + (.018 if r < .01 else 0), .019, top if top in PAL else 'heart') for a, r in [(j * 1.05, .032) for j in range(6)] + [(0, 0)]]
        else: [k.box(-.048 + j * .024, -.0255 + j * .024, -math.sqrt(max(.0001, .049 ** 2 - (-.036 + j * .024) ** 2)), math.sqrt(max(.0001, .049 ** 2 - (-.036 + j * .024) ** 2)), .176, .188, tint('oakm', .03), .002) for j in range(4)]
    [setattr(o, 'scale', (s, s, s)) for o in CUR[n0:]]; turn(n0, x, y, 0, F.uniform(0, 6))
def slats(k, w, d, h, n=3, c=('oakl', 'timber', 'oakm')): # an open box of boards with posts in the corners
    k.box(-w / 2 + .006, w / 2 - .006, -d / 2 + .006, d / 2 - .006, .006, .016, 'timber2', 0); g = h / n
    for i in range(n):
        for q in (-1, 1): e = R.uniform(-.002, .002); k.box(-w / 2 - .003, w / 2 + .003, q * d / 2 - .005, q * d / 2 + .005, g * i + .004 + e, g * (i + 1) - .004 + e, tint(R.choice(c), .025), .002); k.box(q * w / 2 - .005, q * w / 2 + .005, -d / 2, d / 2, g * i + .004 - e, g * (i + 1) - .004 - e, tint(R.choice(c), .025), .002)
    [k.box(a * (w / 2 - .010) - .008, a * (w / 2 - .010) + .008, b * (d / 2 - .010) - .008, b * (d / 2 - .010) + .008, 0, h + .010, 'oakd', .003) for a in (-1, 1) for b in (-1, 1)]
@prop
def crate(x, y, m='carrot', a=0.0):
    n0 = len(CUR)
    with Fine() as k: slats(k, .175, .14, .105); k.box(-.08, .08, -.06, .06, .06, .075, 'timber2', 0); goods(k, m, -.076, .076, -.058, .058, .075, int(x * 100 + y * 77) % 999, 1)
    turn(n0, x, y, 0, a)
@prop
def sack(x, y, s=1.0, a=0.0, m='sack'):
    n0 = len(CUR)
    with Fine() as k: k.sack(0, 0, s * 1.05); [k.poly([(.058 * s * math.cos(t), .058 * s * math.sin(t), .03 * s), (.063 * s * math.cos(t + .1), .063 * s * math.sin(t + .1), .06 * s), (.040 * s * math.cos(t + .05), .040 * s * math.sin(t + .05), .115 * s)], V((math.cos(t), math.sin(t), .2)), 'sack2') for t in (a, a + 2.2, a + 4.1)]
    turn(n0, x, y, 0, a)
def log_(k, a, b, r, c='log', n=11): # bark, rings on both ends
    a, b = V(a), V(b); e = (b - a).normalized(); m = 4; w = e.orthogonal().normalized(); v = e.cross(w); ph = R.uniform(0, 6); q = lambda i, t: r * (1 + .06 * math.sin(3 * 2 * pi * i / n + ph) + .03 * math.sin(5 * t + i)); g = lambda i: w * math.cos(2 * pi * i / n) + v * math.sin(2 * pi * i / n); c = tint(c, .03)
    for t in range(m):
        for i in range(n): p0, p1 = a.lerp(b, t / m), a.lerp(b, (t + 1) / m); k.poly([p0 + g(i) * q(i % n, t), p1 + g(i) * q(i % n, t + 1), p1 + g(i + 1) * q((i + 1) % n, t + 1), p0 + g(i + 1) * q((i + 1) % n, t)], [g(i), g(i), g(i + 1), g(i + 1)], mul(c, .92 if i % 3 == 0 else 1.03))
    for p, s_, t in ((a, -1, 0), (b, 1, m)):
        for h, f, cc in ((.0, 1, 'timber2'), (.0012, .87, 'wood'), (.0020, .60, 'wood2'), (.0028, .50, 'wood'), (.0036, .26, 'wood2'), (.0044, .17, 'wood')): k.poly([p + e * s_ * h + g(i) * (q(i % n, t) * f) for i in range(n)], e * s_, cc)
@prop
def logs(x, y, n=3, L=.5, r=.055, a=0.0):
    n0 = len(CUR)
    with Fine() as k:
        for row in range(n):
            for i in range(n - row): p = (i - (n - row - 1) / 2) * r * 2.08; z = r + row * r * 1.76; e = R.uniform(-.014, .014); log_(k, (-L / 2 + e, p, z), (L / 2 + e, p, z), r * R.uniform(.93, 1.0))
    turn(n0, x, y, 0, a)
@prop
def pile(x, y, n=3): logs(x, y - .06, n, .11, .034, pi / 2)
@prop
def planks(x, y, n=4, L=.5, a=0.0):
    n0 = len(CUR)
    with Fine() as k:
        [k.box(q * L * .32 - .014, q * L * .32 + .014, -.115, .115, 0, .018, 'oakd', .003) for q in (-1, 1)]
        for i in range(n):
            for j in range(3): e = R.uniform(-.018, .018); k.box(-L / 2 + e, L / 2 + e, -.112 + j * .075, -.112 + j * .075 + .070, .019 + i * .025, .019 + i * .025 + .021, tint(R.choice(('wood', 'wood2', 'oakl')), .025), .003)
    turn(n0, x, y, 0, a)
@prop
def fence(x0, y0, x1, y1, h=.2):
    L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); n = max(1, round(L / .30)); m = max(2, round(L / .062)); n0 = len(CUR)
    with Fine() as k:
        for i in range(n + 1): x = L * i / n; e = R.uniform(-.004, .004); k.lathe(x + e, 0, [(.021, 0), (.020, h * .96), (.025, h * .98), (.025, h * 1.03), (.013, h * 1.10), (.0, h * 1.17)], tint('oakd', .02), 4, .005)
        for z in (h * .36, h * .74): [k.box(L * i / n, L * (i + 1) / n, .001, .013, z - .012 + R.uniform(-.004, .004), z + .012 + R.uniform(-.004, .004), tint('oakm', .02), .003, skip=((0, 1), (0, -1))) for i in range(n)]
        for i in range(m):
            x = L * (i + .5) / m
            if abs(x / L * n - round(x / L * n)) < .10: continue
            w = .0165; t = h * R.uniform(.86, .98); c = tint(R.choice(('oakl', 'oakm', 'timber')), .03); q = R.uniform(-.004, .004); P = [(x - w, .012), (x + w, .012), (x + w + q, t - .016), (x + q, t), (x - w + q, t - .016)]; k.poly([(u, -.011, z) for u, z in P], V((0, -1, 0)), c); k.poly([(u, -.001, z) for u, z in P], V((0, 1, 0)), mul(c, .9))
            for (u0, z0), (u1, z1) in zip(P[1:], P[2:] + P[:1]): e = V((z1 - z0, 0, u0 - u1)); k.poly([(u0, -.011, z0), (u1, -.011, z1), (u1, -.001, z1), (u0, -.001, z0)], e, mul(c, 1.05))
    turn(n0, x0, y0, 0, a)
def table_(k, L, W, h, c='oakl', n=3): # boards, legs that spread, a bar between
    [k.box(-L / 2, L / 2, -W / 2 + W / n * i + .0012, -W / 2 + W / n * (i + 1) - .0012, h - .016, h, tint(c, .025), .003) for i in range(n)]
    for q in (-1, 1): x = q * (L / 2 - min(.05, L * .16)); [pipe(k, [(x, b * W * .22, h - .016), (x + q * .012, b * W * .44, 0)], [.009, .011], 'oakm', 6) for b in (-1, 1)]; k.box(x - .009, x + .009, -W * .42, W * .42, h - .032, h - .016, 'oakm', .003)
    k.box(-L / 2 + min(.05, L * .16), L / 2 - min(.05, L * .16), -.006, .006, h * .38, h * .38 + .016, 'oakm', .003)
def mug(k, x, y, z, m='mead'): k.lathe(x, y, [(.016, z), (.018, z + .004), (.0165, z + .034), (.018, z + .037), (.014, z + .037)], 'oakl', 9); [k.ball(x + dx, y + dy, z + .037, .009, 'white', 6, .7) for dx, dy in ((-.005, 0), (.006, .004), (.002, -.007))]; pipe(k, [(x + .016, y, z + .028), (x + .029, y, z + .026), (x + .029, y, z + .011), (x + .017, y, z + .008)], .0032, 'oakm', 5, False)
@prop
def longtable(x, y, a=0.0, m='mead'):
    n0 = len(CUR)
    with Fine() as k:
        table_(k, .50, .15, .155, 'wood2'); mug(k, -.17, .035, .155); mug(k, .15, .03, .155); mug(k, .02, -.045, .155); k.loaf(-.06, .02, .155, 0); k.lathe(.075, .012, [(.012, .155), (.030, .160), (.034, .168), (.030, .168)], 'red', 10); [k.ball(.075 + .012 * math.cos(q), .012 + .012 * math.sin(q), .170, .009, 'gold', 6) for q in (0, 2, 4)]
        for s in (-1, 1):
            with k.shift(0, s * .155): [k.box(-.24, .24, -.031 + .032 * i, -.031 + .032 * i + .030, .082, .094, tint('oakl', .02), .003) for i in range(2)]; [pipe(k, [(q * .19, b * .014, .082), (q * .20, b * .027, 0)], .008, 'oakm', 6) for q in (-1, 1) for b in (-1, 1)]
    turn(n0, x, y, 0, a)
@prop
def table(x, y, m='mead'):
    n0 = len(CUR)
    with Fine() as k:
        k.lathe(0, 0, [(.09, .128), (.106, .131), (.108, .140), (.104, .146)], 'oakl', 18); [k.box(-.1, .1, q - .0008, q + .0008, .1455, .1465, 'oakm', 0) for q in (-.05, -.017, .017, .05)]; k.lathe(0, 0, [(.045, 0), (.040, .012), (.014, .03), (.018, .07), (.012, .10), (.03, .128)], 'oakm', 10); mug(k, -.045, .015, .146, m); mug(k, .05, -.02, .146, m); k.loaf(.01, .05, .146, 1)
        for a in (.4, 2.5, 4.6): X, Y = math.cos(a) * .175, math.sin(a) * .175; k.lathe(X, Y, [(.034, .070), (.036, .074), (.036, .084), (.032, .088)], 'oakl', 11); [pipe(k, [(X + .018 * math.cos(q), Y + .018 * math.sin(q), .072), (X + .030 * math.cos(q), Y + .030 * math.sin(q), 0)], .006, 'oakm', 5) for q in (a, a + 2.1, a + 4.2)]
    turn(n0, x, y, 0, 0)
@prop
def lamp(x, y, z):
    n0 = len(CUR)
    with Fine() as k: k.lathe(0, 0, [(.0, -.046), (.016, -.042), (.030, -.036), (.030, -.030)], 'iron', 6, .002); k.lathe(0, 0, [(.021, -.030), (.028, .028)], 'glow', 6, .001); [pipe(k, [(.0225 * math.cos(q), .0225 * math.sin(q), -.032), (.0305 * math.cos(q), .0305 * math.sin(q), .030)], .0028, 'iron', 4, False) for q in [pi / 3 * i for i in range(6)]]; k.lathe(0, 0, [(.040, .028), (.037, .035), (.016, .056), (.008, .060), (.008, .068), (.0, .074)], 'iron', 6, .002); k.ring(0, .080, .009, [(-.0015, -.0015), (-.0015, .0015), (.0015, .0015), (.0015, -.0015)], 'iron', 8)
    turn(n0, x, y, z, 0)
@prop
def lantern(x, y):
    n0 = len(CUR)
    with Fine() as k: rock(k, -.026, .006, .045, .045, .04, 'stone2', .006, 3); rock(k, .026, -.012, .05, .045, .036, 'stone3', .006, 5); pipe(k, [(0, 0, 0), (-.004, 0, .15), (.004, 0, .30), (0, 0, .47)], [.019, .016, .015, .013], 'oakd', 8); k.box(-.03, .125, -.009, .009, .425, .443, 'oakm', .004); k.bent((.006, .345), (.085, .428), -.022, .014, .007); pipe(k, [(.1, 0, .427), (.1, 0, .448)], .003, 'iron', 5); k.lathe(0, 0, [(.017, .462), (.020, .470), (.0, .488)], 'oakm', 8, smooth=True)
    turn(n0, x, y, 0, 0); lamp(x + .1, y, .355)
@prop
def post(x, y, h=.66):
    n0 = len(CUR)
    with Fine() as k: k.lathe(0, 0, [(.026, 0), (.026, .03), (.016, .04), (.015, h - .02), (.021, h - .015), (.021, h - .004), (.012, h + .006), (.016, h + .02), (.0, h + .036)], 'oakm', 8, smooth=True)
    turn(n0, x, y, 0, 0)
# ---------------------------------------------------------------- cloth
def swag(k, x0, x1, y0, y1, z0, z1, a, b, w=.062, drop=.035): # striped cloth from y1 (high) to y0 (low, a scalloped edge)
    n = max(4, round((x1 - x0) / w)); n += 1 - n % 2; L = (x1 - x0) / n; o = k.ao; k.ao = .45; Z = lambda t: z1 + (z0 - z1) * t - .018 * math.sin(pi * t); m = 4; e = 1 if y0 > y1 else -1
    for i in range(n):
        c = (a, b)[i % 2]; u0, u1 = x0 + L * i, x0 + L * (i + 1)
        for j in range(m): t0, t1 = j / m, (j + 1) / m; P = [(u0, y1 + (y0 - y1) * t0, Z(t0)), (u1, y1 + (y0 - y1) * t0, Z(t0)), (u1, y1 + (y0 - y1) * t1, Z(t1)), (u0, y1 + (y0 - y1) * t1, Z(t1))]; q = V((0, (Z(t0) - Z(t1)) * e, abs(y1 - y0) / m)); k.poly(P, q, c); k.poly([(x, y, z - .004) for x, y, z in P], -q, mul(col(c), .8))
        P = [(u0, y0, Z(1)), (u1, y0, Z(1))] + [(u1 - L * t, y0 + e * .004, Z(1) - drop - .014 * math.sin(pi * t)) for t in (0, .25, .5, .75, 1)]; k.poly(P, V((0, e, .1)), c); k.poly([(x, y - e * .003, z) for x, y, z in P], V((0, -e, 0)), mul(col(c), .8))
    k.ao = o
@prop
def awning(x, y, z, w, d=.24, a='red', b='white'):
    n0 = len(CUR)
    with Fine() as k: swag(k, -w / 2, w / 2, -d / 2, d / 2, -.05, .05, a, b); k.box(-w / 2 - .01, w / 2 + .01, d / 2 - .014, d / 2 + .002, .04, .058, 'oakm', .003)
    turn(n0, x, y, z, 0)
@prop
def stall(x, y, m, goods_, a=0.0):
    n0 = len(CUR)
    with Fine() as k:
        W, D = .27, .155 # posts, a counter that leans to the buyer, boxes on it, cloth on top
        [k.lathe(q * W, p * D, [(.013, 0), (.012, .62 if p > 0 else .54)], 'oakm', 6, smooth=True) for q in (-1, 1) for p in (-1, 1)]; [k.box(-W - .012, W + .012, p * D - .009, p * D + .009, z - .009, z + .009, 'oakm', .003) for p, z in ((-1, .53), (1, .61))]; [k.box(q * W - .008, q * W + .008, -D, D, .30, .316, 'oakm', .003) for q in (-1, 1)]
        for i in range(5): k.box(-W + .010, W - .010, -D - .02 + i * .062, -D - .02 + i * .062 + .058, .150 + i * .006, .164 + i * .006, tint('oakl', .02), .003)
        for i in range(9): u = -W + .012 + (2 * W - .024) / 9 * (i + .5); k.box(u - .0265, u + .0265, -D - .012, -D - .002, .03 + R.uniform(-.004, .004), .150, tint(R.choice(('oakm', 'timber', 'oakl')), .03), .002)
        k.box(-W, W, -D - .026, -D - .012, .115, .132, 'oakd', .003); [k.bent((-q * (W - .012), .43), (-q * (W - .10), .53), q * .015, .013, .006) for q in (-1, 1)]; g = list(goods_)[:3]; nb = max(2, len(g)); w = (2 * W - .05) / nb
        for i in range(nb):
            X = -W + .025 + w * (i + .5); c = g[i % len(g)]; k.box(X - w / 2 + .006, X + w / 2 - .006, -D - .008, -D + .004, .162, .196, 'oakm', .002); [k.box(X + q * (w / 2 - .010) - .004, X + q * (w / 2 - .010) + .004, -D, .06, .164, .200, 'oakm', .002) for q in (-1, 1)]; goods(k, c, X - w / 2 + .02, X + w / 2 - .02, -D + .012, .055, .175, i + 3, 1)
        swag(k, -W - .035, W + .035, -D - .10, D + .015, .535, .645, m, 'white'); k.sack(-W + .06, D + .06, .8); n = 5; pipe(k, [(-W, -D + .01, .50), (0, -D + .01, .47), (W, -D + .01, .50)], .003, 'timber2', 4, False)
        for i in range(n): X = -W + .08 + i * (2 * W - .16) / (n - 1); c = g[i % len(g)]; (carrot_(k, (X, -D + .01, .462), (0, 0, -1), .055) if c in ('carrot', 'cabbage', 'pumpkin') else fishy(k, (X, -D + .01, .47), (0, 0, -1), .075, c) if c in ('fish', 'fish2') else (k.leafy((X, -D + .01, .455), .016, 8), k.ball(X, -D + .004, .445, .009, 'rose' if c not in PAL else c, 6)))
    turn(n0, x, y, 0, a)
@prop
def flag(x, y, z, m='thatch', h=.26):
    n0 = len(CUR)
    with Fine() as k:
        k.lathe(0, 0, [(.008, 0), (.006, h), (.011, h + .004), (.0, h + .022)], 'oakd', 7, smooth=True); f = lambda t, v: (.006 + .155 * t, .016 * math.sin(t * 5.5) * t, h - .012 - (.092 - .036 * t) * v - .012 * t); n = 7
        for i in range(n):
            for v in range(2): P = [f(i / n, v / 2), f((i + 1) / n, v / 2), f((i + 1) / n, (v + 1) / 2), f(i / n, (v + 1) / 2)]; q = V((-math.cos(i / n * 5.5) * .4, 1, 0)); k.poly(P, q, m); k.poly([(a, b - .003, c) for a, b, c in P], -q, m)
    turn(n0, x, y, z, 0)
@prop
def bunting(x0, y0, x1, y1, z=.7, n=9):
    L = math.hypot(x1 - x0, y1 - y0); n0 = len(CUR); Z = lambda t: z - .10 * math.sin(pi * t); n = max(n, round(L / .085))
    with Fine() as k:
        pipe(k, [(L * i / 10, 0, Z(i / 10)) for i in range(11)], .0035, 'timber2', 5, False)
        for i in range(n): t = (i + .5) / n; u, h = L * t, Z(t); c = ('heart', 'gold', 'cloth1', 'white')[i % 4]; [k.poly([(u - .030, q * .003, h), (u + .030, q * .003, h), (u + .004, q * .003 + .006, h - .078)], V((0, q, 0)), c) for q in (-1, 1)]
    turn(n0, x0, y0, 0, math.atan2(y1 - y0, x1 - x0))
@prop
def lights(x0, y0, x1, y1, z=.62, n=7):
    L = math.hypot(x1 - x0, y1 - y0); n0 = len(CUR); Z = lambda t: z - .13 * math.sin(pi * t)
    with Fine() as k:
        pipe(k, [(L * i / 12, 0, Z(i / 12)) for i in range(13)], .0035, 'timber2', 5, False)
        for i in range(n): t = (i + .5) / n; u, h = L * t, Z(t); k.lathe(u, 0, [(.008, h - .012), (.011, h - .006), (.004, h + .003)], 'iron', 7, smooth=True); k.lathe(u, 0, [(.0, h - .062), (.014, h - .058), (.021, h - .044), (.022, h - .030), (.014, h - .016), (.007, h - .012)], 'glow', 9)
    turn(n0, x0, y0, 0, math.atan2(y1 - y0, x1 - x0))
@prop
def shed(cx, cy, w, d, h, kind, rise=.24, back=True): # an open roof on posts
    n0 = len(CUR); _pal()
    with Fine() as k: open_roof(k, w, d, h, rise, kind)
    turn(n0, cx, cy, 0, 0)
def open_roof(k, w, d, h, rise, kind, keep=None): # posts on stones, knees, rafters, small tiles; the ridge runs along x
    for a in (-1, 1):
        for b in (-1, 1): x, y = a * w / 2, b * d / 2; k.lathe(x, y, [(.038, 0), (.038, .028), (.030, .040)], 'base3', 4, .006); k.lathe(x, y, [(.021, .038), (.020, h)], 'oakm', 4, .005); fine.bent_post(k, x, y, h - .03, -a)
    [k.box(-w / 2 - .05, w / 2 + .05, b * d / 2 - .018, b * d / 2 + .018, h - .035, h + .005, 'oakm', .006) for b in (-1, 1)]; [k.box(a * w / 2 - .016, a * w / 2 + .016, -d / 2 - .03, d / 2 + .03, h - .060, h - .028, 'oakm', .005) for a in (-1, 1)]
    for a, q in ((-1, 3), (1, 1)):
        with k.at(a * w / 2, 0, 0, q): k.bar(-.012, .012, h - .03, h + rise - .02, .010); [k.bent((s * d * .30, h - .03), (s * .01, h + rise * .52), s * .015, .020) for s in (-1, 1)]
    lid(k, w, d, h, rise, kind, keep)
def lid(k, w, d, h, rise, kind, keep=None, ov=.07, ol=.07, tw=.078, deep=.030): # a small roof: two sides, a ridge, carved boards
    H = d / 2; run = math.hypot(H + ov, rise * (1 + ov / H)); L = w + 2 * ol; m = max(3, round(w / .11)); t = rise / H
    if kind in ('thatch', 'hay'): straw(k, w, d, h, rise, ov, ol)
    else: [k.slope((-L / 2, g * (H + ov), h + .012 - rise * ov / H), (1, 0, 0), (0, -g * H, rise), L, run, keep, tw=tw, tl=tw * .94, c=kind) for g in (-1, 1)]; k.ridge((-L / 2, 0, h + rise + .034), (L / 2, 0, h + rise + .034), .021, kind + '2' if kind + '2' in PAL else kind)
    for g in (-1, 1):
        for i in range(m): x = -w / 2 + w * (i + .5) / m; y0, y1 = g * (H - .03), g * (H + ov - .02); k.poly([(x - .009, y0, h - .026 + .03 * t), (x + .009, y0, h - .026 + .03 * t), (x + .009, y1, h - .026 - (ov - .02) * t), (x - .009, y1, h - .026 - (ov - .02) * t)], V((0, 0, -1)), 'oakd'); [k.poly([(x + q * .009, y0, h + .008 + .03 * t), (x + q * .009, y1, h + .008 - (ov - .02) * t), (x + q * .009, y1, h - .026 - (ov - .02) * t), (x + q * .009, y0, h - .026 + .03 * t)], V((q, 0, 0)), 'oakd') for q in (-1, 1)]
    for a, q in ((-1, 3), (1, 1)):
        with k.at(a * w / 2, 0, 0, q): k.barge(2 * (H + ov * .8), rise * (1 + ov * .8 / H), h - rise * ov * .8 / H - .002, ol + .003, deep=deep)
def straw(k, w, d, h, rise, ov, ol): # real thatch: bundles in layers, a thick soft edge, a woven ridge
    H = d / 2; L = w + 2 * ol; run = math.hypot(H + ov, rise * (1 + ov / H)); rows = max(4, round(run / .062)); o = k.ao
    for g in (-1, 1):
        ev = V((0, -g * H, rise)).normalized(); up = V((0, g * rise, H)).normalized(); p0 = V((-L / 2, g * (H + ov), h + .004 - rise * ov / H)); k.poly([p0, p0 + V((L, 0, 0)), p0 + V((L, 0, 0)) + ev * run, p0 + ev * run], -up, 'thatch2'); n = max(6, round(L / .034))
        for r in range(rows):
            a, b = run * r / rows, min(run + .012, run * (r + 1.75) / rows); t = .046 if r == 0 else .044
            for i in range(n):
                e = R.uniform(-.013, .010); x0, x1 = L * i / n, L * (i + 1) / n; c = tint(R.choice(('thatch', 'thatch', 'thatch3' if 'thatch3' in PAL else 'thatch', 'thatch2')), .03); A = p0 + V((x0, 0, 0)) + ev * (a + e - .008); B_ = p0 + V((x1, 0, 0)) + ev * (a + e - .008); C_, D_ = p0 + V((x1, 0, 0)) + ev * b, p0 + V((x0, 0, 0)) + ev * b; m = (A + B_) / 2; top = up * t; lo = up * (0 if r == 0 else .018); mm = up * (t + .007); M_ = (C_ + D_) / 2; k.ao = .6; q = V((1, 0, 0))
                k.poly([A + top, m + mm, M_ + up * .022, D_ + up * .017], [up - q * .5, up, up, up - q * .5], c); k.poly([m + mm, B_ + top, C_ + up * .017, M_ + up * .022], [up, up + q * .5, up + q * .5, up], c); k.poly([A + lo, B_ + lo, B_ + top, m + mm, A + top], -ev, mul(c, .84))
        for s in (-1, 1): X = s * L / 2; k.poly([(X, g * (H + ov), h + .004 - rise * ov / H), (X, 0, h + rise + .004), V((X, 0, h + rise + .004)) + up * .044, V((X, g * (H + ov), h + .004 - rise * ov / H)) + up * .046], V((s, 0, 0)), 'thatch2')
    k.ao = o; z = h + rise + .050; n = max(5, round(L / .05))
    for i in range(n):
        x0, x1 = -L / 2 - .006 + (L + .012) * i / n, -L / 2 - .006 + (L + .012) * (i + 1) / n; pr = [(-.088, z - .062), (-.055, z - .010), (-.02, z + .020), (.02, z + .020), (.055, z - .010), (.088, z - .062)]; c = tint(('thatch2', 'thatch')[i % 2], .02)
        for (y0, z0), (y1, z1) in zip(pr, pr[1:]): q = V((0, z0 - z1, y1 - y0)); k.poly([(x0, y0, z0), (x1, y0, z0), (x1, y1, z1), (x0, y1, z1)], q if q.z > 0 else -q, c)
    for g in (-1, 1): pipe(k, [(-L / 2 + L * i / 16, g * (.074 if i % 2 else .052), z - (.034 if i % 2 else .004)) for i in range(17)], .005, 'oakl', 5, False)
    for s in (-1, 1): [k.poly([(s * (L / 2 + .006), y0, z0), (s * (L / 2 + .006), y1, z1), (s * (L / 2 + .006), 0, z - .06)], V((s, 0, 0)), 'thatch2') for (y0, z0), (y1, z1) in zip(pr, pr[1:])]
# ---------------------------------------------------------------- green things
@prop
def cab(x, y):
    n0 = len(CUR)
    with Fine() as k: cabbage_(k, 0, 0, .012, .088, 12)
    turn(n0, x, y, .06, F.uniform(0, 6))
@prop
def pumpk(x, y):
    n0 = len(CUR)
    with Fine() as k: pumpkin_(k, 0, 0, .0, .076 * F.uniform(.85, 1.1)); pipe(k, [(.0, .0, .10), (.05, .05, .09), (.09, .03, .02), (.13, .06, .012)], .005, 'leaf2', 5, False); [leaf_(k, (a, b, .03), (c, d, .7), (0, 0, 1), .075, .075, 'leafg', .2) for a, b, c, d in ((.085, .035, 1, .6), (-.05, .06, -.6, 1), (-.07, -.03, -1, -.3), (.1, .05, .2, 1))]
    turn(n0, x, y, .075, F.uniform(-.6, .6))
@prop
def carrots(x, y):
    n0 = len(CUR)
    with Fine() as k:
        for i, (dx, dy) in enumerate(((-.05, .02), (.03, -.02), (.06, .04))):
            k.lathe(dx, dy, [(.018, .0), (.020, .014), (.012, .022), (.0, .024)], tint('carrot', .03), 8)
            for j in range(8): a = j * 2.4 + i; e = V((math.cos(a) * .45, math.sin(a) * .45, 1)).normalized(); w = e.cross(V((math.sin(a), -math.cos(a), .2))).normalized(); p = V((dx, dy, .02)); l = R.uniform(.075, .11); q = w.cross(e); k.poly([p, p + e * l * .5 + q * .014 + w * .004, p + e * l + w * -.012, p + e * l * .5 - q * .014 + w * .004], w if w.z > 0 else -w, tint(R.choice(('leafg', 'leaf')), .04))
    turn(n0, x, y, .075, F.uniform(-.4, .4))
@prop
def wheat(x, y, r): # five stalks, each with a bent ear
    n0 = len(CUR)
    with Fine() as k:
        k.ao = .3
        for i in range(5):
            a = r.uniform(0, 6.3); q = r.uniform(.01, .045); X, Y = q * math.cos(a), q * math.sin(a); h = r.uniform(.20, .27); b = .02 + q * .5; e = V((math.cos(a), math.sin(a), 0)); w = V((-e.y, e.x, 0)); T = V((X, Y, h + .03)) + e * b; [k.poly([V((X, Y, .03)) - g * .004, V((X, Y, .03)) + g * .004, T + g * .003, T - g * .003], g.cross(V((0, 0, 1))) , mul(col('wheat2'), 1.12)) for g in (w, e)]; d = (e * .45 + V((0, 0, 1))).normalized(); c = tint(mul(col('wheat'), 1.12), .035)
            for j in range(4): p = T + d * j * .017; s_ = .0135 * (1 - j * .16); k.lathe(p.x, p.y, [(.002, p.z - .010), (s_, p.z), (.002, p.z + .019)], c, 5, smooth=True)
            k.poly([T * .55 + V((X, Y, .03)) * .45, T * .6 + V((X, Y, .03)) * .4 + e * .045 + V((0, 0, .02)), T * .7 + V((X, Y, .03)) * .3 + w * .012], w.cross(e) if w.cross(e).z > 0 else e.cross(w), 'wheat2')
    turn(n0, x, y, 0, 0)
@prop
def bale(x, y, z=0.0, a=0.0): # rolled hay with a rope
    n0 = len(CUR)
    with Fine() as k:
        n = 18
        for i in range(n): t0, t1 = 2 * pi * i / n, 2 * pi * (i + 1) / n; r0 = .108 + .004 * math.sin(i * 2.7); r1 = .108 + .004 * math.sin(((i + 1) % n) * 2.7); g = lambda t, r, y: V((r * math.cos(t), y, .11 + r * math.sin(t))); e = lambda t: V((math.cos(t), 0, math.sin(t))); c = tint('hay', .03); [k.poly([g(t0, r0 - q0, y0), g(t1, r1 - q0, y0), g(t1, r1 - q1, y1), g(t0, r0 - q1, y1)], [e(t0), e(t1), e(t1), e(t0)], c) for y0, y1, q0, q1 in ((-.09, -.07, .012, 0), (-.07, .07, 0, 0), (.07, .09, 0, .012))]
        for s in (-1, 1): P = [(r * math.cos(t), s * (.090 + .006 * (1 - r / .1)), .11 + r * math.sin(t)) for t, r in [(j * .55, .094 * (1 - j / 38)) for j in range(37)]]; k.poly([(.098 * math.cos(2 * pi * i / n), s * .089, .11 + .098 * math.sin(2 * pi * i / n)) for i in range(n)], V((0, s, 0)), 'thatch2'); pipe(k, P, .008, 'hay', 4, False)
        for y_ in (-.045, .045): pipe(k, [(.112 * math.cos(2 * pi * i / 16), y_, .11 + .112 * math.sin(2 * pi * i / 16)) for i in range(17)], .004, 'timber2', 4, False)
        for i in range(16): q = R.uniform(0, 6.3); w = R.uniform(.09, .16); k.poly([(w * math.cos(q), .8 * w * math.sin(q), .004), (w * math.cos(q) + .03, .8 * w * math.sin(q) + .01, .006), (w * math.cos(q) + .005, .8 * w * math.sin(q) + .008, .008)], V((0, 0, 1)), 'hay')
    turn(n0, x, y, z, a)
@prop
def flowerbed(x, y, n=4, dx=.09, dy=0.0, seed=1):
    r = B(seed); n0 = len(CUR); cs = ['rose', 'white', 'pumpkin', 'lilac', 'gold']
    with Fine() as k:
        for i in range(n):
            X, Y = i * dx + r.uniform(-.012, .012), i * dy + r.uniform(-.02, .02); c = r.choice(cs); k.leafy((X, Y, .016), .034, 12)
            for j in range(4): a = r.uniform(0, 6.3); q = r.uniform(.008, .026); h = r.uniform(.055, .10); p = V((X + q * math.cos(a), Y + q * math.sin(a), h)); pipe(k, [(X, Y, .01), p], .0025, 'leaf2', 4, False); flower_(k, p, .015, c, a)
    turn(n0, x, y, 0, 0)
def flower_(k, p, r, c, a=0.0): # five petals that look up a little, and a heart
    o = V((math.cos(a) * .35, math.sin(a) * .35, 1)).normalized(); w = o.orthogonal().normalized(); v = o.cross(w); c = tint(c, .02); m = p + o * .002
    for i in range(5): t = i * 1.2566; e = w * math.cos(t) + v * math.sin(t); f = o.cross(e); k.poly([m, p + e * r * .6 + f * r * .38 + o * r * .22, p + e * r * 1.05 + o * r * .30, p + e * r * .6 - f * r * .38 + o * r * .22], (o - e * .3).normalized(), c)
    k.ball(*(p + o * r * .16), r * .30, 'gold' if c.name != 'gold' else 'white', 6)
def bush_(k, x, y, z, r, c=('leafg', 'ivy2'), n=None): k.ball(x, y, z, r * .84, mul(col(c[0]), .72), 9, .9); k.leafy((x, y, z), r * .96, n or int(90 * (r / .1) ** 1.3), c, .024 + r * .05)
@prop
def bushy(x, y, s=1.0):
    n0 = len(CUR)
    with Fine() as k: bush_(k, 0, 0, .075 * s, .105 * s); bush_(k, .10 * s, -.03 * s, .05 * s, .072 * s, ('leaf', 'leafg')); bush_(k, -.07 * s, -.055 * s, .04 * s, .055 * s, ('leafg', 'leaf2'))
    turn(n0, x, y, 0, x * 3)
@prop
def tuft(x, y, *a):
    n0 = len(CUR)
    with Fine() as k:
        for i in range(9): t = R.uniform(0, 6.3); e = V((math.cos(t), math.sin(t), 0)); w = V((-e.y, e.x, 0)); h = R.uniform(.05, .09); k.poly([w * -.006, w * .006, e * .02 + V((0, 0, h * .6)) + w * .003, e * .042 + V((0, 0, h))], (V((0, 0, .6)) - e).normalized(), tint('leaf2', .04))
    turn(n0, x, y, 0, 0)
# ---------------------------------------------------------------- doors and windows on the old walls
@prop
def door(c, w, h, face='y'):
    _pal(); n0 = len(CUR)
    with Fine() as k:
        with k.at(0, 0, 0, 0): k.entry(0, 0, w, h, 0, False, None, False)
    turn(n0, *c, kit.FACE[face])
@prop
def window(c, w, h, face='y', box_=True):
    _pal(); n0 = len(CUR)
    with Fine() as k:
        with k.at(0, 0, 0, 0): k.pane(0, 0, w, h, .002, flowers=box_)
    turn(n0, *c, kit.FACE[face])
WOOD = {'cream': ('cream', 'cream2', 'joint', 'bricka', 'brickb', 'brickc'), 'timber': ('timber', 'oakm', 'oakl', 'timber2', 'oakd')}
def recol(n, **m): # other walls for the same house, in one mesh
    _pal(); mp = {a: m[b] for b in m for a in WOOD.get(b, (b,))}
    for o in CUR[n:]:
        me = o.data; ca = me.color_attributes.get('Col'); sw = {}
        for i, q in enumerate(me.materials):
            if q.name in mp: sw[i] = (q.name, mp[q.name])
        if not sw: continue
        if ca:
            a = np.zeros(len(me.vertices) * 4, np.float32); ca.data.foreach_get('color', a); a = a.reshape(-1, 4)
            for i, (f, t) in sw.items(): ix = sorted({v for p in me.polygons if p.material_index == i for v in p.vertices}); a[ix, :3] = np.clip(a[ix, :3] * (np.array(sharp.rgb(PAL[t])[:3]) / np.array(col(f)[:3]) if len(ix) else 1) * (.8 if f in ('timber2', 'oakd') else 1), 0, 1)
            ca.data.foreach_set('color', a.ravel())
        for i, (f, t) in sw.items(): me.materials[i] = mat(t)
friends.recol = recol
@prop
def boulder(x, y, r, m='stone', s=(1, 1, .75)):
    n0 = len(CUR)
    with Fine() as k: rock(k, 0, 0, r * 2 * s[0], r * 1.9 * s[1], r * 1.7 * s[2], m, .022, int(x * 100 + y * 37) % 999); rock(k, r * .9 * s[0], -r * .6 * s[1], r * .7, r * .6, r * .5, m, .012, int(x * 70) % 99)
    turn(n0, x, y, 0, x * 7)
def bough(a, b, r0, r1, m='bark'):
    a, b = V(a), V(b); d = b - a; q = d.orthogonal().normalized() * d.length * (.06 if m == 'bark' else .008)
    with Fine() as k: pipe(k, [a, a + d * .33 + q, a + d * .68 - q * .6, b], [r0, r0 + (r1 - r0) * .4, r0 + (r1 - r0) * .7, r1], tint(m, .02), 9)
    return CUR[-1]
friends.bough = bough
Fine.pipe, Fine.rock, Fine.goods, Fine.disc = pipe, rock, goods, disc
# ---------------------------------------------------------------- the old shapes learn: a green ball grows leaves, a pointed hat gets tiles
_ball, _cyl = kit.ball, kit.cyl; LEAFY = dict(leafg=('leafg', 'leaf2'), leaf2=('leaf2', 'leafg'), leaf=('leaf', 'leafg'), ivy=('ivy', 'ivy2'), ivy2=('ivy2', 'ivy'), blossom=('blossom', 'blossom2'), blossom2=('blossom2', 'blossom')); HATS = ('red', 'blue', 'green', 'teal', 'teal2', 'roof', 'night', 'slate', 'royal')
@prop
def ball(c, r, m, s=(1, 1, 1), rot=(0, 0, 0), lump=0, sub=3):
    if m not in LEAFY or r < .042 or min(s) < .45: return _ball(c, r, m, s, rot, lump, sub)
    cs = tuple(q for q in LEAFY[m] if q in PAL or q in C) or (m,)
    with Fine() as k:
        k.ball(0, 0, 0, r * .86, mul(col(m), .74), 10); q = .020 + r * .055; k.leafy((0, 0, 0), r * .98, min(700, int(1.15 * 12.6 * r * r / (q * q * 1.35))), cs, q)
    o = CUR[-1]; o.location, o.rotation_euler, o.scale = c, rot, s; return o
@prop
def cyl(c, r, h, m, r2=None, bevel=.02, n=20, rot=(0, 0, 0)):
    if m not in HATS or r2 is None or r2 > r * .28 or r < .12 or abs(rot[0]) + abs(rot[1]) > .01: return _cyl(c, r, h, m, r2, bevel, n, rot)
    _pal(); old = C['ridge']; C['ridge'] = col(m + '2' if m + '2' in PAL else m)
    with Fine() as k: k.spire(0, 0, -h / 2, r * 1.42, h * 1.04, m, 4, .07, 'oakm', .9) if n == 4 else (k.spire(0, 0, -h / 2, r * 2, h * 1.04, m, 8, .07, 'oakm', .9) if n == 8 else k.cone(0, 0, -h / 2, r, h * 1.04, m, .06, .9))
    C['ridge'] = old; o = CUR[-1]; o.location = c; return o
@prop
def blooms(x, y, z, r=.09, n=9, seed=1, ms=('rose', 'white', 'gold', 'lilac', 'heart')):
    q = B(seed); n0 = len(CUR)
    with Fine() as k:
        k.ball(0, 0, 0, r * .72, mul(col('leafg'), .72), 8, .75); k.leafy((0, 0, .01), r * .92, int(26 + r * 260), ('leafg', 'leaf2', 'leaf'), .024)
        for i in range(int(n * 1.5)): a = i * 2.4; t = math.sqrt((i + .5) / (n * 1.5)) * 1.35; e = V((math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t) * .8)); flower_(k, e * r * q.uniform(1.0, 1.16) + V((0, 0, .012)), r * .17 + .006, ms[i % len(ms)], a)
    turn(n0, x, y, z, 0)
@prop
def pot():
    with Fine() as k: k.lathe(0, 0, [(.050, 0), (.056, .008), (.076, .120), (.090, .124), (.094, .134), (.092, .158), (.080, .160), (.078, .146)], 'terra', 18); k.lathe(0, 0, [(.0625, .040), (.0655, .044), (.0675, .054), (.0655, .058)], 'terra2', 18); disc(k, 0, 0, .147, .078, 'soil', 14)
    blooms(0, 0, .19, .105, 11, 3)
@prop
def bread_sign(x, y, z):
    n0 = len(CUR)
    with Fine() as k: pipe(k, [(0, -.12, 0), (0, -.09, .004), (0, -.03, .010), (0, .03, .010), (0, .09, .004), (0, .12, 0)], [.010, .032, .043, .043, .032, .010], 'bread', 10); [pipe(k, [(-.026 + a * .013, d - .012 + a * .012, .040 + .010 * math.sin(pi * a / 4)) for a in range(5)], .006, 'dough', 5) for d in (-.055, 0, .055)]
    turn(n0, x, y, z, 0)
@prop
def mug_sign(x, y, z):
    n0 = len(CUR)
    with Fine() as k: k.lathe(0, 0, [(.040, -.055), (.044, -.050), (.040, .045), (.045, .050), (.045, .058)], 'oakl', 13); [k.lathe(0, 0, [(.0435, h - .006), (.0465, h), (.0435, h + .006)], 'iron', 13) for h in (-.034, .026)]; [k.ball(.024 * math.cos(a), .024 * math.sin(a), .062, .020, 'white', 7) for a in (0, 1.25, 2.5, 3.75, 5)]; k.ball(0, 0, .072, .022, 'white', 7); k.ball(.044, .01, .044, .013, 'white', 6); pipe(k, [(0, .040, .030), (0, .072, .026), (0, .074, -.020), (0, .040, -.030)], .008, 'oakm', 6, False)
    turn(n0, x, y, z, 0)
@prop
def fish_sign(x, y, z):
    n0 = len(CUR)
    with Fine() as k: fishy(k, (0, -.12, 0), (0, 1, .05), .24, 'fish')
    turn(n0, x, y, z, 0)
@prop
def pie(x, y, z, s=1.0):
    n0 = len(CUR)
    with Fine() as k: k.lathe(0, 0, [(.044, -.012), (.060, .010), (.064, .012), (.060, .018)], 'iron2', 14); k.lathe(0, 0, [(.056, .012), (.054, .022), (.036, .032), (.0, .036)], 'pie', 14); [k.ball(.055 * math.cos(a), .055 * math.sin(a), .019, .0085, 'pie2', 5) for a in [2 * pi * i / 16 for i in range(16)]]; [k.box(-.03, .03, q - .003, q + .003, .030, .0365, 'pie2', .001) for q in (-.014, .014)]; [k.box(q - .003, q + .003, -.03, .03, .031, .0375, 'pie2', .001) for q in (-.014, .014)]
    [setattr(o, 'scale', (s, s, s)) for o in CUR[n0:]]; turn(n0, x, y, z, 0)
def oven(k, x, y, a=0.0, R_=.235): # a clay dome on bricks with a fire in it
    r_ = R_ * .92; m = 16
    for z in range(6):
        for i in range(m): t = 2 * pi * (i + z % 2 * .5) / m; k.box(-pi * r_ / m + .0015, pi * r_ / m - .0015, -.012, R.uniform(-.001, .002), z * .021 + .001, z * .021 + .020, tint(R.choice(('bricka', 'brickb', 'brickc', 'bricka')), .02), 0, ax=(V((-math.sin(t), math.cos(t), 0)), V((math.cos(t), math.sin(t), 0)), V((0, 0, 1))), o=(x + r_ * math.cos(t), y + r_ * math.sin(t), 0), skip=((1, -1),))
    k.lathe(x, y, [(r_ - .01, 0), (r_ - .01, .125), (R_, .127), (R_ + .004, .134), (R_, .148), (r_, .154)], 'base3', 20); k.lathe(x, y, [(r_ * math.cos(t * pi / 16), .150 + r_ * .92 * math.sin(t * pi / 16)) for t in range(9)], 'cream', 22)
    with k.spin(x, y, a):
        with k.shift(0, r_ * .90): P = [(q, .155 + z) for q, z in k.arch(.13, .115, 8, .5)]; k.poly([(u, .018, z) for u, z in P], V((0, 1, 0)), 'soil'); k.poly([(-.05, .020, .157), (.05, .020, .157), (.026, .020, .200), (.0, .020, .184), (-.022, .020, .212)], V((0, 1, 0)), 'glow'); n = 9; [k.box(-.0125, .0125, -.06, .034, 0, .032, tint(R.choice(('bricka', 'brickb', 'brickc')), .02), .002, ax=(V((math.sin(t), 0, -math.cos(t))), V((0, 1, 0)), V((math.cos(t), 0, math.sin(t)))), o=(.066 * math.cos(t), 0, .205 + .066 * math.sin(t))) for t in [pi * (i + .5) / n for i in range(n)]]; k.box(-.10, .10, -.03, .08, .131, .150, 'base3', .006); k.loaf(-.045, .05, .150, 0); k.loaf(.045, .05, .150, 1)
Fine.oven = oven
def basin(k, x, y, r, h, c=('stone', 'stone2', 'stone3', 'base3'), rows=3, water='water', deep=.045): # a round wall of cut stones with water in it
    for j in range(rows):
        n = max(8, round(2 * pi * r / .12)); g = h / rows
        for i in range(n): t = 2 * pi * (i + j % 2 * .5) / n; k.box(-pi * r / n + .002, pi * r / n - .002, -.05, R.uniform(-.004, .003), g * j + .001, g * (j + 1) - .001, tint(R.choice(c), .02), .009, ax=(V((-math.sin(t), math.cos(t), 0)), V((math.cos(t), math.sin(t), 0)), V((0, 0, 1))), o=(x + r * math.cos(t), y + r * math.sin(t), 0))
    k.lathe(x, y, [(r + .012, h - .004), (r + .018, h + .010), (r + .010, h + .020), (r - .048, h + .020), (r - .055, h + .010), (r - .055, h - deep - .01)], tint(c[-1], .01), 30); disc(k, x, y, h - deep, r - .05, water, 26)
def fountain_(k, x, y, r=.33, c='stone3', top='rose', c2=None): # two bowls, thin arcs of water, roses on top
    c2 = c2 or ('stone', 'stone2', 'stone3', 'base3'); basin(k, x, y, r, .17, c2); s = r / .33; k.lathe(x, y, [(.085 * s, .12), (.085 * s, .14), (.050 * s, .165), (.034 * s, .21), (.050 * s, .25), (.034 * s, .29), (.032 * s, .36), (.075 * s, .385), (.150 * s, .405), (.178 * s, .435), (.182 * s, .450), (.170 * s, .455), (.160 * s, .440)], c, 20); disc(k, x, y, .444, .162 * s, 'water', 18); k.lathe(x, y, [(.036 * s, .44), (.024 * s, .47), (.026 * s, .53), (.055 * s, .550), (.074 * s, .568), (.074 * s, .578), (.062 * s, .578)], c, 14); disc(k, x, y, .573, .064 * s, 'water', 12)
    for i in range(8): a = pi / 4 * i; e = V((math.cos(a), math.sin(a), 0)); o = V((x, y, 0)); pipe(k, [o + e * r0 * s + V((0, 0, z)) for r0, z in ((.172, .452), (.196, .440), (.214, .37), (.224, .27), (.228, .135))], [.005, .007, .007, .006, .007], mul(col('water'), 1.35), 5, False); k.ball(*(o + e * .228 * s + V((0, 0, .132))), .020, 'white', 7, .35)
    if top == 'rose': k.leafy((x, y, .585), .038, 14); [flower_(k, V((x + .030 * math.cos(a), y + .030 * math.sin(a), .612)), .026, m, a) for a, m in ((0, 'rose'), (1.26, 'white'), (2.5, 'rose'), (3.8, 'heart'), (5, 'rose'))]
    else: k.lathe(x, y, [(.012, .57), (.020, .60), (.010, .63), (.0, .66)], 'gold' if top == 'gold' else c, 9)
Fine.basin, Fine.fountain_ = basin, fountain_
@prop
def pool(x, y, r, seed=1, n=13):
    n0 = len(CUR); q = B(seed)
    with Fine() as k: disc(k, 0, 0, .105, r + .02, 'hot', 26); disc(k, r * .1, 0, .108, r * .5, mul(col('hot'), 1.12), 18); [rock(k, math.cos(a) * (r + .055), math.sin(a) * (r + .055), w, w * .85, w * .95, q.choice(('stone', 'stone2', 'stone3')), .014, q.randint(0, 9999)) for a, w in [(2 * pi * (i + q.uniform(-.2, .2)) / (n + 3), q.uniform(.15, .22)) for i in range(n + 3)]]
    turn(n0, x, y, 0, 0)
@prop
def steam(x, y, z, n=4, seed=1):
    q = B(seed); n0 = len(CUR)
    with Fine() as k: k.ao = .1; [[k.ball(X + q.uniform(-.03, .03), Y + q.uniform(-.03, .03), Z + j * .035, w * (1 - j * .2), 'white', 8, .8) for j in range(3)] for X, Y, Z, w in [(q.uniform(-.2, .2), q.uniform(-.2, .2), q.uniform(0, .18), q.uniform(.03, .05)) for _ in range(n)]]
    turn(n0, x, y, z, 0)
@prop
def hive(x, y, s=1.0): # a basket of straw rope with a small door
    n0 = len(CUR)
    with Fine() as k:
        k.box(-.12, .12, -.11, .11, .062, .080, 'wood2', .005); [k.box(a * .09 - .011, a * .09 + .011, b * .08 - .011, b * .08 + .011, 0, .064, 'oakm', .003) for a in (-1, 1) for b in (-1, 1)]; m = 11
        for i in range(m): t = (i + .5) / m; r = .112 * math.cos(t * 1.45) ** .62; z = .092 + .275 * math.sin(t * 1.5); k.lathe(0, 0, [(r - .006, z - .015), (r + .010, z - .009), (r + .013, z), (r + .010, z + .009), (r - .008, z + .016)], tint(('hay', 'thatch')[i % 2], .02), 16)
        k.lathe(0, 0, [(.022, .355), (.016, .380), (.0, .388)], 'hay', 9, smooth=True); k.poly([(.024 * math.cos(pi * i / 8), -.127, .082 + .034 * math.sin(pi * i / 8)) for i in range(9)], V((0, -1, 0)), 'timber2'); [(k.ball(a, b, c, .009, 'honey' if 'honey' in PAL else 'gold', 6, .8), k.ball(a + .008, b, c, .006, 'hair3', 5)) for a, b, c in ((.05, -.14, .15), (-.06, -.13, .21), (.02, -.15, .098))]
    [setattr(o, 'scale', (s, s, s)) for o in CUR[n0:]]; turn(n0, x, y, 0, 0)
@prop
def shroom(x, y, s=1.0, m='cap', glow=False):
    n0 = len(CUR)
    with Fine() as k:
        k.lathe(0, 0, [(.034, 0), (.026, .03), (.021, .08), (.024, .135)], 'white', 11); k.lathe(0, 0, [(.036, .088), (.034, .078), (.0215, .092)], 'white', 11); k.lathe(0, 0, [(.022, .130), (.075, .124), (.086, .130)], 'cream', 16); c = 'glow' if glow else m; k.lathe(0, 0, [(.086, .130), (.088, .140), (.078, .166), (.054, .188), (.026, .199), (.0, .202)], c, 18)
        for i in range(12): a = 2.4 * i; t = .25 + 1.0 * (i / 12) ** .5; q = V((math.cos(a) * math.sin(t) * .087, math.sin(a) * math.sin(t) * .087, .130 + .070 * math.cos(t))); not glow and k.ball(*q, R.uniform(.006, .0125), 'white', 7, .5)
    [setattr(o, 'scale', (s, s, s)) for o in CUR[n0:]]; turn(n0, x, y, 0, x * 5)
@prop
def rowboat(x, y, a=0.0, z=0.0, m='teal', oars=False): # planks that overlap, ribs, a rope, long in y
    n0 = len(CUR); W = lambda t: .158 * max(0, 1 - abs(t) ** 2.6) ** .75; Z = lambda t: .125 + .075 * abs(t) ** 2.4; N = 12; L = .46; rows = 4; S = lambda t, v: V((W(t) * (.30 + .70 * math.sin(v * pi / 2) ** .8), t * L * (.86 + .14 * v), .004 + (Z(t) - .004) * (1 - math.cos(v * pi / 2)) ** .9))
    with Fine() as k:
        for g in (-1, 1):
            for r in range(rows):
                c = tint(m, .02)
                for i in range(N):
                    t0, t1 = -1 + 2 * i / N, -1 + 2 * (i + 1) / N; v0, v1 = r / rows, (r + 1) / rows; P = [S(t0, v0), S(t1, v0), S(t1, v1), S(t0, v1)]; P = [V((p.x * g, p.y, p.z)) for p in P]; w = V((g, (t0 + t1) * .35, -.55 * (1 - v0))).normalized(); lip = w * .005; k.poly([P[0], P[1], P[2] + lip, P[3] + lip], w, c); k.poly([P[3], P[2], P[2] + lip, P[3] + lip], V((0, 0, 1)), mul(c, .8)); k.poly([p - w * .006 for p in P], -w, tint('wood2', .015))
            pipe(k, [(g * (S(-1 + 2 * i / N, 1).x + .003), S(-1 + 2 * i / N, 1).y, S(-1 + 2 * i / N, 1).z + .004) for i in range(N + 1)], .011, 'shell' if 'shell' in PAL else 'white', 6)
        for t in (-.55, -.2, .2, .55): pipe(k, [(q * S(t, v).x * .93 * (1 if q else 0), S(t, v).y, S(t, v).z + .008) for q, v in ((-1, .95), (-1, .6), (-1, .3), (1, .3), (1, .6), (1, .95))], .006, 'oakl', 5, False)
        [k.box(-W(q / L) * .95, W(q / L) * .95, q - .032, q + .032, .092, .106, 'wood', .004) for q in (-.17, .11)]; [k.box(-.070 + i * .048, -.070 + i * .048 + .044, -.28, .26, .026, .034, tint('wood2', .02), .002) for i in range(3)]; pipe(k, [(0, -.392, .0), (0, -.436, .09), (0, -.470, .225)], [.012, .013, .012], 'oakd', 6)
        if oars: [(pipe(k, [(g * .06, -.02, .175), (g * .17, -.02, .145), (g * .40, -.02, .055)], .007, 'wood', 6), k.poly([(g * .39, -.040, .062), (g * .39, 0, .062), (g * .52, .012, .010), (g * .52, -.052, .010)], V((g * .3, 0, 1)), 'wood'), k.ring(g * .165, .150, .010, [(-.002, .016), (-.002, .024), (.003, .024), (.003, .016)], 'iron', 8)) for g in (-1, 1)]
    turn(n0, x, y, z, a)
@prop
def lilies(x, y, z=.0, n=4, seed=1, r_=.2):
    r = B(seed); n0 = len(CUR)
    with Fine() as k:
        for i in range(n):
            a = i * 2.4; q = r_ * (.4 + .6 * r.random()); X, Y = math.cos(a) * q, math.sin(a) * q; w = .055 + .02 * r.random(); t0 = r.uniform(0, 6); m = 12; P = [(X + w * math.cos(t0 + .22 + (2 * pi - .44) * j / m), Y + w * math.sin(t0 + .22 + (2 * pi - .44) * j / m), .010 + .003 * (j % 2)) for j in range(m + 1)]; c = tint('lilyleaf', .03); [k.poly([(X, Y, .006), P[j], P[j + 1]], V((0, 0, 1)), mul(c, 1.04 if j % 2 else .97)) for j in range(m)]
            if i % 2 == 0: [[leaf_(k, (X, Y, .012), (math.cos(b), math.sin(b), h), (0, 0, 1), l, l * .5, 'lilypink' if l > .03 else 'white', .25) for b in [j * 2 * pi / u + h for j in range(u)]] for u, h, l in ((7, .35, .042), (5, 1.0, .032))]; k.ball(X, Y, .026, .008, 'gold', 6)
    turn(n0, x, y, z, 0)
@prop
def reeds(x, y, n=5, seed=1):
    r = B(seed); n0 = len(CUR)
    with Fine() as k:
        for i in range(n * 2): a = r.uniform(0, 6.3); q = r.uniform(0, .07); h = r.uniform(.20, .38); e = V((math.cos(a), math.sin(a), 0)); w = V((-e.y, e.x, 0)); p = e * q; m = p + e * .02 + V((0, 0, h * .6)); t = p + e * .07 + V((0, 0, h)); k.poly([p - w * .007, p + w * .007, m + w * .006, m - w * .006], (V((0, 0, .5)) - e).normalized(), tint('reed', .03)); k.poly([m - w * .006, m + w * .006, t], (V((0, 0, .8)) - e).normalized(), tint('reed', .03))
        for i in range(max(2, n // 2)): a = r.uniform(0, 6.3); X, Y = .04 * math.cos(a), .04 * math.sin(a); h = r.uniform(.28, .38); pipe(k, [(X, Y, 0), (X, Y, h)], .0035, 'reed', 4, False); k.lathe(X, Y, [(.0, h - .01), (.011, h), (.012, h + .05), (.0, h + .06)], 'timber2', 8, smooth=True)
    turn(n0, x, y, 0, 0)
@prop
def glowball(x, y, z, s=1.0):
    n0 = len(CUR)
    with Fine() as k: k.lathe(0, 0, [(.018, -.056), (.022, -.052), (.040, -.034), (.050, -.010), (.050, .012), (.038, .038), (.022, .054)], 'glow', 14); [k.lathe(0, 0, [(r + .001, h - .002), (r + .003, h), (r + .001, h + .002)], 'oakl', 14) for r, h in ((.0405, -.033), (.0502, .0), (.038, .037))]; k.lathe(0, 0, [(.024, .052), (.024, .062), (.006, .066), (.004, .078)], 'oakm', 9, smooth=True); k.lathe(0, 0, [(.020, -.066), (.020, -.055)], 'oakm', 9, smooth=True); pipe(k, [(0, 0, -.064), (0, 0, -.092)], [.006, .010], 'heart', 6)
    [setattr(o, 'scale', (s, s, s)) for o in CUR[n0:]]; turn(n0, x, y, z, 0)
@prop
def deck(x0, x1, y0, y1, z=.05, legs=True):
    n0 = len(CUR); m = max(2, round((y1 - y0) / .105)); w = (y1 - y0) / m; L = x1 - x0
    with Fine() as k:
        for i in range(m):
            cut = sorted({0, L} | ({R.uniform(.3, .7) * L} if L > .9 else set())); [k.box(x0 + a + .0015, x0 + b - .0015, y0 + w * i + .002, y0 + w * (i + 1) - .002, z - .008, z + .017 + R.uniform(-.0015, .0015), tint(R.choice(('wood2', 'wood2', 'oakl', 'timber')), .025), .004) for a, b in zip(cut, cut[1:])]
        [k.box(x - .016, x + .016, y0 + .01, y1 - .01, z - .040, z - .008, 'oakd', .004) for x in [x0 + .06 + (L - .12) * i / max(1, round(L / .5)) for i in range(max(1, round(L / .5)) + 1)]]
        if legs: [k.lathe(x, y, [(.030, z - .40), (.028, z + .012), (.022, z + .020)], 'timber2', 9) for x in (x0 + .05, x1 - .05) for y in (y0 + .06, y1 - .06)]
@prop
def pavilion(x, y, r=.4, z=.05, two=True): # eight turned posts and a curved hat of small tiles
    n0 = len(CUR); _pal(); old = C['ridge']; C['ridge'] = col('teal2'); T = pi / 8
    with Fine() as k:
        k.lathe(0, 0, [(r + .15, z - .05), (r + .15, z - .012), (r + .142, z - .004), (r + .09, z - .004), (r + .09, z + .036), (r + .082, z + .044)], 'stone3', 8, .006, turn=T); m = 9; [k.poly([(q * (r + .075) if abs(q) < 2 else 0, 0, 0) for q in ()] or [(-math.sqrt(max(0, (r + .078) ** 2 - y0 * y0)), y0 + .002, z + .056), (math.sqrt(max(0, (r + .078) ** 2 - y0 * y0)), y0 + .002, z + .056), (math.sqrt(max(0, (r + .078) ** 2 - y1 * y1)), y1 - .002, z + .056), (-math.sqrt(max(0, (r + .078) ** 2 - y1 * y1)), y1 - .002, z + .056)], V((0, 0, 1)), tint(('wood2', 'oakl', 'wood')[i % 3], .02)) for i, (y0, y1) in enumerate([(-(r + .075) + 2 * (r + .075) * j / m, -(r + .075) + 2 * (r + .075) * (j + 1) / m) for j in range(m)])]; k.lathe(0, 0, [(r + .082, z + .030), (r + .082, z + .055)], 'oakd', 24)
        for i in range(8):
            a = pi / 4 * i + T; X, Y = math.cos(a) * r, math.sin(a) * r; k.lathe(X, Y, [(.030, z + .05), (.030, z + .075), (.018, z + .09), (.016, z + .34), (.021, z + .36), (.016, z + .38), (.018, z + .545), (.030, z + .56), (.030, z + .58)], 'heart', 9, smooth=True)
            L = 2 * r * math.sin(T); 
            with k.spin(0, 0, a - T + pi / 2):
                with k.shift(0, r * math.cos(T)): k.box(-L / 2, L / 2, -.014, .014, z + .555, z + .590, 'heart', .004); [k.bent((q * (L / 2 - .015), z + .47), (q * .03, z + .555), q * .02, .013, .008, 'gold2') for q in (-1, 1)]
                if i != 6: 
                    with k.shift(0, r * math.cos(T)): k.box(-L / 2, L / 2, -.009, .009, z + .19, z + .208, 'heart', .003); [k.box(q - .005, q + .005, -.005, .005, z + .055, z + .19, 'heart', .001) for q in (-.09, -.03, .03, .09)]; k.box(-L / 2, L / 2, -.006, .006, z + .115, z + .127, 'heart', .002)
        k.spire(0, 0, z + .575, 2 * (r + .20), .40, 'teal', 8, .075, 'teal2', 1.0 if not two else .01)
        if two: k.lathe(0, 0, [(r * .46, z + .74), (r * .46, z + .97)], 'cream', 8, .003, turn=T); [k.lathe(r * .48 * math.cos(pi / 4 * i + T), r * .48 * math.sin(pi / 4 * i + T), [(.012, z + .74), (.012, z + .97)], 'heart', 6, smooth=True) for i in range(8)]; k.spire(0, 0, z + .94, 2 * r * .84, .38, 'teal', 8, .066, 'teal2', 1.3)
    C['ridge'] = old; turn(n0, x, y, 0, 0); [glowball(x + math.cos(a) * (r + .15), y + math.sin(a) * (r + .15), z + .46, .75) for a in [pi / 2 * i + .785 for i in range(4)]]
@prop
def teatable(x, y, z=.0, a=0.0):
    n0 = len(CUR)
    with Fine() as k:
        k.lathe(0, 0, [(.115, .118), (.128, .121), (.130, .130), (.124, .136)], 'oakl', 18); k.lathe(0, 0, [(.055, 0), (.050, .010), (.018, .025), (.020, .08), (.05, .118)], 'oakm', 10); k.lathe(0, .015, [(.020, .136), (.036, .145), (.042, .162), (.034, .180), (.018, .188), (.012, .189), (.0, .196)], 'teal3', 14); k.ball(0, .015, .199, .006, 'gold', 6); pipe(k, [(.036, .015, .155), (.060, .015, .165), (.070, .015, .185)], [.010, .007, .005], 'teal3', 6); pipe(k, [(-.034, .015, .178), (-.060, .015, .176), (-.058, .015, .152), (-.038, .015, .150)], .0045, 'teal3', 5, False); [(k.lathe(X, Y, [(.026, .136), (.030, .140), (.010, .141)], 'white', 11), k.lathe(X, Y, [(.010, .140), (.017, .150), (.019, .162), (.015, .160)], 'white', 11)) for X, Y in ((-.072, -.045), (.068, -.052))]
        for q, m in ((.6, 'lilypink'), (2.7, 'cloth1'), (4.6, 'gold')): X, Y = math.cos(q) * .235, math.sin(q) * .235; k.lathe(X, Y, [(.052, .0), (.064, .012), (.067, .030), (.060, .050), (.035, .060), (.0, .056)], m, 14); k.ball(X, Y, .057, .008, 'white', 6)
    turn(n0, x, y, z, a)
def crown_leaves(x, y, z, r, n=7, seed=1, ms=('leafg', 'leaf2'), flat=.8): # loose tufts, not one ball
    q = B(seed); ball((x, y, z), r * .80, ms[0], (1, 1, flat)); [ball((x + math.cos(a) * r * .70, y + math.sin(a) * r * .70, z - r * .20 + q.uniform(-.14, .20) * r), r * q.uniform(.38, .52), ms[i % len(ms)], (1, 1, .82)) for i, a in enumerate([2 * pi * i / (n + 2) + q.random() * .4 for i in range(n + 2)])]; [ball((x + math.cos(a) * r * .38, y + math.sin(a) * r * .38, z + r * flat * .62), r * q.uniform(.34, .44), ms[(i + 1) % len(ms)], (1, 1, .8)) for i, a in enumerate((.3, 2.3, 4.4))]
friends.leaves = crown_leaves
