# The buildings of the village with a plan of their own, at the level of fine.py. python village.py part parts [folder] [names]
from props import *; import props, fine, friends, recipes; from props import table_
_pal = fine._pal
def ground(k, w, d, c='soil', h=.045, r=.05): # earth with a soft edge
    a, b = w / 2, d / 2; n = 6; P = [(sx * (a - r) + r * math.cos(t), sy * (b - r) + r * math.sin(t)) for sx, sy, t0 in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)) for t in [(t0 + i / 4) * pi / 2 for i in range(5)]]; m = len(P); k.poly([(x * .985, y * .985, h) for x, y in P], V((0, 0, 1)), c)
    for i in range(m): (x0, y0), (x1, y1) = P[i], P[(i + 1) % m]; q = V((y1 - y0, x0 - x1, 0)).normalized(); k.poly([(x0, y0, 0), (x1, y1, 0), (x1 * .985, y1 * .985, h), (x0 * .985, y0 * .985, h)], [q, q, q + V((0, 0, 1)), q + V((0, 0, 1))], c)
def furrow(k, x0, x1, y, w=.10, h=.05, z=.04, c='soil2'): # a heaped row
    n = max(4, round((x1 - x0) / .06)); H = lambda i, j: (h * math.sin(pi * j / 6) ** .8 * (1 + .16 * math.sin(i * 2.3 + j)) * min(1, 3 * i / n + .25, 3 * (n - i) / n + .25) if 0 < j < 6 else 0); X = lambda i: x0 + (x1 - x0) * i / n; Y = lambda j: y - w + 2 * w * j / 6; P = lambda i, j: V((X(i), Y(j), z + H(i, j)))
    for i in range(n):
        for j in range(6): N = lambda a, b: (P(min(n, a + 1), b) - P(max(0, a - 1), b)).cross(P(a, min(6, b + 1)) - P(a, max(0, b - 1))).normalized(); k.poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], [N(i, j), N(i + 1, j), N(i + 1, j + 1), N(i, j + 1)], c)
def boards(k, u0, u1, z0, top, c=('oakl', 'oakm', 'timber'), w=.046, holes=(), d=.0): # upright boards; top: a height, or a function of u. holes: (u0, u1, z0, z1)
    n = max(1, round((u1 - u0) / w)); w = (u1 - u0) / n; f = top if callable(top) else (lambda u: top); a_ = k.ao; k.poly([(u0, d - .004, z0), (u1, d - .004, z0), (u1, d - .004, min(f(u1), f(u0)) if not callable(top) else f(u1)), (u1 * .5 + u0 * .5, d - .004, f(u1 * .5 + u0 * .5)), (u0, d - .004, f(u0))], V((0, 1, 0)), 'timber2')
    for i in range(n):
        a, b = u0 + w * i + .0014, u0 + w * (i + 1) - .0014; cc = tint(R.choice(c), .03); e = d + R.uniform(.004, .0095); cut = [(z0, None)]
        for h0, h1, g0, g1 in holes:
            if b > h0 + .01 and a < h1 - .01: cut = [(z0, g0), (g1, None)]
        for lo, hi in cut:
            ta, tb = (f(a), f(b)) if hi is None else (hi, hi)
            if max(ta, tb) - lo < .01: continue
            zs = max(1, round((max(ta, tb) - lo) / .12)); q = [(a, lo)]
            for j in range(zs): za0, za1 = lo + (ta - lo) * j / zs, lo + (ta - lo) * (j + 1) / zs; zb0, zb1 = lo + (tb - lo) * j / zs, lo + (tb - lo) * (j + 1) / zs; k.poly([(a, e, za0), (b, e, zb0), (b, e, zb1), (a, e, za1)], V((0, 1, 0)), cc); [k.poly([(x, d - .004, p0), (x, e, p0), (x, e, p1), (x, d - .004, p1)], V((g, 0, 0)), mul(cc, .82)) for x, g, p0, p1 in ((a, -1, za0, za1), (b, 1, zb0, zb1))]
def masonry(k, u0, u1, z0, z1, d=.012, c=('base', 'base2', 'base3', 'stone2'), h=.045, ends=(0, 0)): # stones of every size with round corners
    k.box(u0, u1, -.02, .002, z0, z1, 'joint', 0, skip=((1, -1),)); n = max(1, round((z1 - z0) / h)); h = (z1 - z0) / n
    for r in range(n):
        x = u0 - ends[0] * (r % 2) * .02
        while x < u1 - .004: L = R.uniform(.055, .11); y = u1 + ends[1] * ((r + 1) % 2) * .02; x2 = x + L if y - x - L > .035 else y; k.box(x + .0016, x2 - .0016, -.012, d + R.uniform(-.004, .004), z0 + h * r + .0016, z0 + h * (r + 1) - .0016, tint(R.choice(c), .02), .008, skip=((1, -1),)); x = x2
def framed(k, L, z0, z1, opens=(), style='up', deep=(0, 0)): # posts, beams, crooked braces; opens: (middle, width, what is drawn there)
    a = L / 2; k.wall(-a, a, z0, z1, 0, 'cream', stones=0); k.bar(-a - .012, a + .012, z0, z0 + .040, .018); k.bar(-a - .012, a + .012, z1 - .042, z1, .018); [k.box(q * (a - .012) - .020, q * (a - .012) + .020, -.014, .021, z0 + .02, z1 - .01, tint('oakm', .015), .006) for q in (-1, 1)]
    x = -a + .03; cuts = []
    for m, w, f in sorted(opens, key=lambda o: o[0]): cuts.append((x, m - w / 2)); x = m + w / 2; f and f(k)
    cuts.append((x, a - .03))
    for i, (p, q) in enumerate(cuts):
        if q - p < .045: continue
        lo, hi = z0 + .040, z1 - .042; i > 0 and k.bar(p - .010, p + .012, lo, hi, .013); i < len(cuts) - 1 and k.bar(q - .012, q + .010, lo, hi, .013); n = max(1, round((q - p) / .19)); W = (q - p) / n; rail = lo + (hi - lo) * .42; [k.bar(p + W * j - .012, p + W * j + .012, lo, hi, .013) for j in range(1, n)]
        for j in range(n):
            A, B_ = p + W * j + (.012 if i or j else 0), p + W * (j + 1) - (.012 if i < len(cuts) - 1 or j < n - 1 else 0)
            if style in ('x', 'curl', 'brick'): k.bar(A - .004, B_ + .004, rail - .012, rail + .012, .012); k.bay(A, B_, lo, rail - .012, style); k.bay(A, B_, rail + .012, hi, 'up' if (i + j) % 2 == 0 else 'down')
            else: k.bay(A, B_, lo, hi, 'up' if (i + j) % 2 == 0 else 'down')
def around(k, w, d): # the four walls of a box round the middle: (number, half length)
    for q in range(4):
        with k.at((0, w / 2, 0, -w / 2)[q], (-d / 2, 0, d / 2, 0)[q], 0, q): yield q, (w, d, w, d)[q]
def foot_(k, w, d, h=.10): 
    for q, L in around(k, w, d): masonry(k, -L / 2 - .02, L / 2 + .02, 0, h - .016, .032, h=.042); k.box(-L / 2 - .026, L / 2 + .026, -.01, .028, h - .016, h, 'base3', .005)
def tool(k, x, y, z, a, what, l=.34): # a rake, a spade, a fork leaning somewhere; a: the direction it leans to
    e = V((math.cos(a) * .30, math.sin(a) * .30, 1)).normalized(); p = V((x, y, z)); w = V((-math.sin(a), math.cos(a), 0)); pipe(k, [p + e * .05, p + e * l], .0055, 'wood', 6); f = e.cross(w)
    if what == 'spade': k.poly([p - w * .022 + e * .06, p + w * .022 + e * .06, p + w * .020 + e * .01, p, p - w * .020 + e * .01], f, 'iron2'); k.poly([p - w * .022 + e * .06, p + w * .022 + e * .06, p + w * .020 + e * .01, p, p - w * .020 + e * .01], -f, 'iron2'); pipe(k, [p + e * l - w * .016, p + e * l + w * .016], .005, 'oakm', 5)
    elif what == 'rake': pipe(k, [p + e * .05 - w * .042, p + e * .05 + w * .042], .005, 'oakm', 5); [pipe(k, [p + e * .05 + w * q, p + e * .02 + w * q + f * .006], .003, 'oakm', 4) for q in (-.036, -.018, 0, .018, .036)]
    else: [pipe(k, [p + e * .06, p + e * .045 + w * q, p + w * q], .003, 'iron2', 4) for q in (-.018, 0, .018)]
def path(pts, seed=2): # flat stones that lead somewhere
    q = B(seed); n0 = len(CUR)
    with Fine() as k: [rock(k, x, y, q.uniform(.11, .15), q.uniform(.09, .12), .032, q.choice(('stone', 'stone3', 'base3')), .008, q.randint(0, 999)) for x, y in pts]
def straw_man(k, x, y): # keeps the crows away, or tries to
    pipe(k, [(x, y, 0), (x + .004, y, .30)], .010, 'oakm', 6); pipe(k, [(x - .13, y, .245), (x + .13, y, .262)], .008, 'oakm', 6); k.lathe(x, y, [(.050, .150), (.056, .175), (.046, .235), (.026, .270)], 'sh_blue', 9, smooth=True); [pipe(k, [(x + q * .03, y, .245), (x + q * .075, y, .250), (x + q * .115, y, .255)], [.024, .022, .025], 'sh_blue', 7) for q in (-1, 1)]; k.box(x - .015, x + .014, y - .056, y - .050, .19, .216, 'pumpkin', .001)
    k.lathe(x, y, [(.018, .266), (.034, .285), (.038, .310), (.028, .335), (.0, .342)], 'sack', 9, smooth=True); [k.ball(x + q * .014, y - .034, .314, .005, 'iron', 5) for q in (-1, 1)]; pipe(k, [(x, y - .036, .305), (x, y - .058, .300)], [.007, .0], 'carrot', 6, False); k.lathe(x, y, [(.072, .328), (.074, .333), (.036, .342), (.030, .372), (.016, .392), (.0, .395)], 'thatch2', 11); k.lathe(x, y, [(.0365, .342), (.034, .354)], 'heart', 11)
    for i in range(16): q = 1 if i % 2 else -1; a = R.uniform(0, 6.3); p = V((x + q * .128, y, .256)); k.poly([p + V((0, .006, .004)), p + V((0, -.006, -.004)), p + V((q * R.uniform(.02, .04), .02 * math.cos(a), .02 * math.sin(a)))], V((0, -1, .4)), 'thatch')
    [k.poly([(x + .046 * math.cos(a), y + .046 * math.sin(a), .155), (x + .046 * math.cos(a + .3), y + .046 * math.sin(a + .3), .155), (x + .055 * math.cos(a + .15), y + .055 * math.sin(a + .15), .115)], V((math.cos(a), math.sin(a), .2)), 'thatch') for a in [j * .52 for j in range(12)]]
def field(gate=(-.30, .06)):
    with Fine() as k: ground(k, 1.88, 1.88)
    fence(-.93, -.93, gate[0], -.93); fence(gate[1], -.93, .93, -.93); fence(.93, -.93, .93, .93); fence(-.93, .93, .93, .93); fence(-.93, -.93, -.93, .93); n0 = len(CUR); g = gate[1] - gate[0]
    with Fine() as k: # the gate stands open
        [k.box(0, g - .03, -.006, .006, z - .010, z + .010, 'oakm', .003) for z in (.055, .145)]; [k.box(x - .013, x + .013, -.014, -.005, .03, .172 + .012 * math.sin(pi * x / g), tint('oakl', .03), .003) for x in [g * (i + .5) / 7 - .012 for i in range(7)]]; k.bent((.01, .05), (g - .04, .15), 0, .016, .010)
    turn(n0, gate[0] + .015, -.93, 0, 1.25)
def shutterless(u, z, w, h, **o): return lambda k: k.pane(u, z, w, h, .002, **o)
# ---------------------------------------------------------------- food
def veg1(): # 2 x 2: beds, and a shed of boards under real thatch
    field(); q = B(3)
    with Fine() as k:
        for r, (x0, x1) in enumerate(((-.80, .82), (-.80, .82), (-.80, .82), (.12, .82))): furrow(k, x0, x1, -.68 + r * .33, .115, .055, .04)
        X, Y, w, d, h, rise = -.46, .50, .52, .48, .44, .29
        with k.shift(X, Y):
            foot_(k, w - .02, d - .02, .07)
            for s, L in around(k, w, d):
                H = (lambda u: .07 + h - .05) if s % 2 == 0 else (lambda u: .07 + h - .05 + rise * (1 - abs(u) / (d / 2)) - .01); holes = {0: ((-.17, .05, .07, .40),), 1: ((-.07, .07, .22, .38),), 2: (), 3: ()}[s]
                if s % 2: boards(k, -L / 2, 0, .07, H, holes=holes); boards(k, 0, L / 2, .07, H, holes=holes)
                else: boards(k, -L / 2, L / 2, .07, H, holes=holes)
                [k.box(g * (L / 2 - .012) - .019, g * (L / 2 - .012) + .019, -.01, .024, .07, .07 + h - .05, 'oakd', .005) for g in (-1, 1)]; k.bar(-L / 2, L / 2, .07, .10, .020); s % 2 and k.bar(-L / 2, L / 2, .07 + h - .07, .07 + h - .03, .020)
            with k.at(0, -d / 2, 0, 0): k.entry(-.06, .07, .17, .30, 1, False, None, False); k.pane(.15, .23, .085, .12, .010, flowers=True)
            with k.at(w / 2, 0, 0, 1): k.pane(0, .235, .10, .13, .010); k.box(-.05, .05, .0, .02, .44, .52, 'iron', .003); k.box(-.04, .04, .018, .026, .45, .51, 'oakl', .003)
            straw(k, w, d, h + .02, rise, .085, .07)
        tool(k, -.10, .28, .04, pi, 'rake', .38); tool(k, -.13, .40, .04, pi, 'spade', .34); tool(k, -.12, .49, .04, pi * 1.05, 'fork', .36)
        straw_man(k, .47, .15 - .33)
        for i in range(5): # beans on poles
            x, y = .28 + i * .115, .73; pipe(k, [(x, y - .05, .04), (x + .004, y, .42), (x, y + .012, .46)], .006, 'oakl', 5); pipe(k, [(x, y + .06, .04), (x + .004, y, .42), (x, y - .012, .46)], .006, 'oakl', 5); P = [(x + .013 * math.cos(j * 1.3), y - .05 + .05 * j / 11 + .013 * math.sin(j * 1.3), .05 + .035 * j) for j in range(11)]; [leaf_(k, p, (math.cos(j * 2.3), math.sin(j * 2.3), .1), (0, 0, 1), .046, .040, 'leafg', .1) for j, p in enumerate(P)]; [k.ball(*(V(P[j]) + V((.012, -.012, 0))), .008, 'heart', 5) for j in (3, 6, 9)]
        pipe(k, [(.24, .73, .425), (.78, .73, .425)], .006, 'oakm', 5)
    for r, (x0, x1) in enumerate(((-.72, .74), (-.72, .74), (-.72, .74), (.2, .74))):
        y = -.68 + r * .33; n = round((x1 - x0) / (.20 if r < 3 else .18)); f = (cab, pumpk, carrots, cab)[r]; [f(x0 + (x1 - x0) * j / n + q.uniform(-.01, .01), y + q.uniform(-.01, .01)) for j in range(n + 1) if not (r == 1 and j in (5, 6) and False) and not (abs(x0 + (x1 - x0) * j / n - .47) < .08 and abs(y + .18) < .12)]
    barrel(-.12, .64, 'water', .95); crate(-.02, .82, 'carrot', .1); crate(-.74, .80, 'pumpkin', .2)
def farm1(): # 2 x 2: wheat, and a red barn
    field(); r = B(4)
    for i in range(12):
        for j in range(12):
            x, y = -.80 + i * .1455, -.80 + j * .1455
            if not (x < .04 and y > .06) and not (-.40 < x < .12 and y < -.42): wheat(x + r.uniform(-.02, .02), y + r.uniform(-.02, .02), r)
    n0 = len(CUR)
    with Fine() as k: red_barn(k, .64, .54, .44, .34, .03)
    turn(n0, -.46, .52, 0, 0); bale(.0, .10, 0, .4); bale(-.80, .08, 0, -.1); sack(.0, .72, 1, .3); sack(-.02, .86, .9, 1.2)
    with Fine() as k: tool(k, -.055, .36, .045, pi, 'fork', .36)
    n0 = len(CUR)
    with Fine() as k: cart(k)
    turn(n0, -.14, -.62, .045, 1.45)
EDGES = 1 # white boards along the roof; the kingdom has stone there
def red_barn(k, w, d, h, rise, z=0, kind='thatch', loft=True): # red boards, white edges, big doors with a cross, a hay loft
    foot_(k, w - .01, d - .01, z + .05); z += .05; W, H2 = (.54, .50) if w > 1 else (.30, .32)
    for s, L in around(k, w, d):
        T = z + h - .05; H = (lambda u: T) if s % 2 == 0 else (lambda u: T + rise * (1 - abs(u) / (d / 2)) - .012); red = ('red2', 'red', 'red2')
        if s % 2: boards(k, -L / 2, 0, z, H, red, .05); boards(k, 0, L / 2, z, H, red, .05)
        else: boards(k, -L / 2, L / 2, z, H, red, .05, ((-W / 2, W / 2, z, z + H2),) if s == 0 else ())
        [k.box(g * (L / 2 - .010) - .018, g * (L / 2 - .010) + .018, -.01, .022, z, T, 'white', .005) for g in (-1, 1)]; k.box(-L / 2, L / 2, -.01, .018, z - .002, z + .024, 'white', .004)
        if s == 0:
            for g in (-1, 1): # two doors
                a, b = (g * .002, g * W / 2) if g > 0 else (-W / 2, -.002); a, b = min(a, b), max(a, b); boards(k, a, b, z + .004, z + H2, ('oakl', 'oakm'), .036); [k.box(x0, x1, .006, .020, z0, z1, 'white', .003) for x0, x1, z0, z1 in ((a, a + .017, z + .004, z + H2), (b - .017, b, z + .004, z + H2), (a, b, z + .004, z + .024), (a, b, z + H2 - .02, z + H2), (a, b, z + H2 * .5 - .009, z + H2 * .5 + .009))]; k.sweep([(a + .01, z + .02), (b - .01, z + H2 * .5)][::g], [(-.007, .006), (-.007, .017), (.007, .017), (.007, .006)], 'white'); k.sweep([(b - .01, z + H2 * .5), (a + .01, z + H2 - .01)][::1], [(-.007, .006), (-.007, .017), (.007, .017), (.007, .006)], 'white'); [k.box(min(g * W / 2, g * (W / 2 - .06)), max(g * W / 2, g * (W / 2 - .06)), .020, .025, z + H2 * f, z + H2 * f + .010, 'iron', .002) for f in (.13, .84)]
            k.sweep([(-W / 2 - .008, z), (-W / 2 - .008, z + H2 + .008), (W / 2 + .008, z + H2 + .008), (W / 2 + .008, z)], [(-.012, 0), (-.012, .024), (.012, .024), (.012, 0)], 'white'); L > .6 and [k.pane(q * (W / 2 + (L / 2 - W / 2) / 2 + .002), z + .15 + (w > 1) * .06, .062 + (w > 1) * .09, .10 + (w > 1) * .13, .010, sill=w > 1, flowers=w > 1) for q in (-1, 1)]
        elif s % 2: k.bar(-L / 2, L / 2, T - .012, T + .014, .020, 'white'); k.pane(0, z + .15, .11 + (w > 1) * .06, .13 + (w > 1) * .09, .010); w > 1 and [k.pane(x, z + .15, .13, .19, .010) for x in (-.29, .29)]; u = .062; t = T + rise * .20; loft and (k.box(-u, u, .0, .012, t, t + .115, 'timber2', .002), [leaf_(k, (x, .012, t + .004), (x * 4, 1, -.5), (0, .3, 1), .055, .014, 'hay', .2) for x in [-.05 + .0065 * i for i in range(16)]], [k.ball(x, .008, t + .02, .026, 'hay', 7) for x in (-.032, 0, .032)], k.sweep([(-u, t - .006), (-u, t + .12), (u, t + .12), (u, t - .006)], [(-.004, 0), (-.004, .024), (.012, .024), (.012, 0)], 'white'), k.box(-.008, .008, .0, .115, t + .155, t + .172, 'oakm', .003), pipe(k, [(0, .10, t + .155), (0, .10, t + .06)], .003, 'sack2', 4))
        else: [k.pane(x, z + .15, .10, .12, .010) for x in (-L * .24, L * .24)]
    if kind == 'thatch': straw(k, w, d, z + h - .035, rise, .085, .075)
    else: lid(k, w, d, z + h - .045, rise, kind, ov=.085, ol=.075)
    for s in (1, 3) if EDGES else ():
        with k.at(w / 2 if s == 1 else -w / 2, 0, 0, s): e = d / 2 + .066; k.sweep([(-e, z + h - .045 - rise * .066 / (d / 2)), (0, z + h - .045 + rise), (e, z + h - .045 - rise * .066 / (d / 2))], [(-.036, .06), (-.036, .078), (.004, .078), (.004, .06)], 'white', tube=True)
def wheel(k, x, y, z, r, c='oakm', n=8, w=.022): # spokes and all; it stands across y
    k.ring  # the rim is a lathe turned on its side
    for (r0, r1, y0, y1) in ((r, r, -w / 2, w / 2), (r - .016, r - .016, w / 2, -w / 2), (r - .016, r, -w / 2, -w / 2), (r, r - .016, w / 2, w / 2)):
        for i in range(18):
            t0, t1 = 2 * pi * i / 18, 2 * pi * (i + 1) / 18; e = lambda t: V((math.cos(t), 0, math.sin(t))); g = lambda t, q, yy: V((x, y + yy, z)) + e(t) * q; N = (lambda t: e(t)) if r0 == r1 == r else ((lambda t: -e(t)) if r0 == r1 else (lambda t: V((0, -1 if y0 < 0 else 1, 0)))); k.poly([g(t0, r0, y0), g(t1, r0, y0), g(t1, r1, y1), g(t0, r1, y1)], [N(t0), N(t1), N(t1), N(t0)], 'iron' if r0 == r1 == r else c)
    [pipe(k, [(x, y, z), (x + (r - .014) * math.cos(t), y, z + (r - .014) * math.sin(t))], .0055, 'oakl', 5, False) for t in [2 * pi * i / n for i in range(n)]]; pipe(k, [(x, y - w, z), (x, y + w, z)], .015, 'oakd', 8)
def cart(k, m='hay'): # two wheels, a box of boards, two long handles
    [wheel(k, 0, q * .115, .085, .085) for q in (-1, 1)]; pipe(k, [(0, -.12, .085), (0, .12, .085)], .008, 'iron', 6); [k.box(-.17, .17, -.08 + i * .04 + .001, -.08 + i * .04 + .039, .100, .112, tint('oakl', .02), .002) for i in range(4)]
    for q in (-1, 1): [k.box(-.17, .17, q * .084 - .005, q * .084 + .005, .114 + j * .032, .114 + j * .032 + .029, tint('oakm', .03), .002) for j in range(2)]; pipe(k, [(-.16, q * .07, .095), (.2, q * .07, .095), (.36, q * .062, .080), (.44, q * .060, .050)], .008, 'oakm', 6); [k.box(x - .008, x + .008, q * .092 - .005, q * .092 + .005, .10, .19, 'oakd', .002) for x in (-.15, .15)]
    [k.box(x - .005, x + .005, -.08, .08, .114, .176, 'oakm', .002) for x in (-.168, .168)]
    if m == 'hay':
        k.lathe(0, 0, [(.10, .13), (.115, .17), (.085, .225), (.04, .25), (.0, .255)], 'hay', 12); [leaf_(k, (R.uniform(-.13, .13), R.uniform(-.07, .07), .17 + R.uniform(0, .05)), (R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-.1, .5)), (0, 0, 1), .07, .012, 'hay', .15) for _ in range(46)]
    elif m: goods(k, m, -.15, .15, -.07, .07, .113, 5, 1)
def fishing1(): # 2 x 1: a hut on a deck, nets, and today's catch
    with Fine() as k:
        for i in range(7): y = -.275 + i * .1085; [k.box(a + R.uniform(-.008, 0), b + R.uniform(0, .008), y - .052, y + .052, .062, .082, tint(R.choice(('wood2', 'oakl', 'wood2', 'timber')), .025), .003) for a, b in ((-.88, -.42 + .1 * (i % 3)), (-.418 + .1 * (i % 3), .42))]
        [k.box(-.86, .40, y - .016, y + .016, .034, .062, 'oakd', .004) for y in (-.25, .06, .37)]; [k.lathe(x, y, [(.026, 0), (.024, .115), (.018, .122), (.0, .124)], 'timber2', 9) for x in (-.87, .40) for y in (-.30, .40)]
        w, d, z0, h, rise = .56, .46, .084, .40, .30
        with k.shift(-.50, .13):
            for s, L in around(k, w, d):
                o = {0: [(-.12, .24, lambda k: k.entry(-.12, z0, .15, .29, 0, True, 'blue', False)), (.15, .15, shutterless(.15, z0 + .14, .09, .15, flowers=False))], 1: [(0, .22, shutterless(0, z0 + .13, .12, .17, flowers=True))], 2: [(-.08, .18, shutterless(-.08, z0 + .13, .10, .16))], 3: [(0, .2, shutterless(0, z0 + .13, .11, .17))]}[s]; framed(k, L, z0, z0 + h, o, 'up')
                if s % 2:
                    with k.shift(0, 0): k.truss(d, rise * .97, z0 + h - .005, False); k.ring(0, z0 + h + .10, .034, [(-.006, .006), (-.006, .022), (.008, .022), (.008, .006)], 'white', 16); k.poly([(.034 * math.cos(t), .010, z0 + h + .10 + .034 * math.sin(t)) for t in [pi / 6 * i for i in range(12)]], V((0, 1, 0)), 'stained')
            lid(k, w, d, z0 + h, rise, 'blue', ov=.08, ol=.07); k.stack(-.13, .10, z0 + h + .10, z0 + h + .42, .09, 1)
            with k.at(w / 2, 0, 0, 1): # a net with floats dries on the wall
                P = lambda i, j: V((-.21 + .055 * i + .010 * math.sin(j), .026 + .012 * math.sin(i * 1.3 + j), z0 + .33 - .042 * j * (1 - .06 * abs(i - 1.5))))
        for y in (-.20, .30): k.lathe(.24, y, [(.018, .08), (.015, .50)], 'oakm', 7, smooth=True); [k.bent((.24, .44), (.24, .44), 0) for _ in ()]
        pipe(k, [(.24, -.25, .475), (.24, .35, .475)], .011, 'oakm', 7); pipe(k, [(.24, -.25, .30), (.24, .35, .30)], .008, 'oakm', 6)
        for i in range(6): y = -.15 + i * .078; pipe(k, [(.24, y, .468), (.24, y, .445)], .002, 'sack2', 3, False); fishy(k, (.24, y, .325), (0, 0, 1), .10, ('fish', 'fish2')[i % 2], .5); 
        N = lambda i, j: V((.44 + .30 * i / 9, .30 + .020 * math.sin(i * 1.1 + j * .6) + .030 * j / 6, .38 - .30 * j / 6 - .035 * math.sin(pi * i / 9) * (1 - j / 9))) # a net on two poles
        [k.lathe(x, .31, [(.015, .0), (.012, .43)], 'oakm', 7, smooth=True) for x in (.43, .75)]; pipe(k, [N(i, 0) for i in range(10)], .004, 'timber2', 4, False)
        for i in range(9):
            for j in range(6): [pipe(k, [N(i + a, j), N(i + 1 - a, j + 1)], .0018, 'sack2', 3, False) for a in (0, 1)]
        [k.ball(*(N(i, 0) + V((0, -.006, .008))), .013, ('heart', 'white')[i // 2 % 2], 7) for i in (1, 3, 5, 7)]
        for i in range(5): k.lathe(-.80, -.215, [(.050 - .004 * i, .084 + i * .012), (.055 - .004 * i, .090 + i * .012), (.050 - .004 * i, .096 + i * .012), (.040 - .004 * i, .096 + i * .012)], 'sack2', 12) # rope
        pipe(k, [(.86, .30, .012), (.60, .10, .012), (.36, -.12, .10)], .007, 'wood', 6); k.poly([(.84, .335, .016), (.90, .30, .016), (.97, .38, .016), (.93, .41, .016)], V((0, 0, 1)), 'wood')
    barrel(.05, -.20, 'fish'); [setattr(o, 'location', Vector(o.location) + Vector((0, 0, .082))) for o in CUR[-1:]]; crate(.60, -.10, 'fish', .3); barrel(.80, -.18, 'fish2', .9); lantern(-.92, -.40); props.tuft(.92, .12); props.tuft(.5, -.38); bushy(.86, .08, .6)
def mill_tower(kind='red', door=True): # eight-sided, a gallery round it, a cap of small tiles; it stands on (0, 0)
    X = Y = 0
    with Fine() as k:
        for r in range(4): # the foot, stone by stone
            n = 14; a = .365 - r * .012
            for i in range(n): t = 2 * pi * (i + r % 2 * .5) / n; k.box(-pi * a / n + .002, pi * a / n - .002, -.03, R.uniform(-.003, .004), r * .046 + .001, r * .046 + .044, tint(R.choice(('base', 'base2', 'base3', 'stone2')), .02), .009, ax=(V((-math.sin(t), math.cos(t), 0)), V((math.cos(t), math.sin(t), 0)), V((0, 0, 1))), o=(X + a * math.cos(t), Y + a * math.sin(t), 0), skip=((1, -1),))
        k.lathe(X, Y, [(.345, 0), (.335, .184)], 'joint', 16); k.lathe(X, Y, [(.355, .180), (.360, .186), (.358, .198), (.325, .204)], 'base3', 24); z0, z1, a0, a1 = .20, 1.17, .315, .225; A = lambda z: a0 + (a1 - a0) * (z - z0) / (z1 - z0); T8 = math.tan(pi / 8); bands = (.20, .44, .76, 1.13)
        for q in range(8): # each side leans in a little
            t = q * pi / 4
            with k.spin(X, Y, t):
                m = 10; W = lambda z: A(z) * T8
                for j in range(m): p, r_ = z0 + (z1 - z0) * j / m, z0 + (z1 - z0) * (j + 1) / m; [k.poly([(W(p) * (-1 + i), A(p), p), (W(p) * i, A(p), p), (W(r_) * i, A(r_), r_), (W(r_) * (-1 + i), A(r_), r_)], V((0, 1, .09)), 'cream') for i in (0, 1)]
                for z in bands: w = W(z) + .008; k.box(-w, w, A(z) - .01, A(z) + .018, z - .0, z + .036, tint('oakm', .015), .005)
                for g in (-1, 1): pipe(k, [(g * W(z) * 1.0, A(z) * 1.0, z) for z in (z0, .6, z1)], [.021, .019, .017], 'oakm', 6, False)
                for (p, r_), st in zip(zip(bands, bands[1:]), ('x', 'up', 'x') if q % 2 else ('door' if q == 0 else 'up', 'win', 'up')):
                    w0 = W((p + r_) / 2) - .014; zm = (p + r_) / 2 + .018; k.T.append(k.T[-1] @ sharp.M.Translation((0, A(zm), zm)) @ sharp.M.Rotation(math.atan2(a0 - a1, z1 - z0), 4, 'X')); H = (r_ - p) / 2 - .022
                    if st == 'x': k.bent((-w0, -H), (w0, H), .02, .020); k.bent((-w0, H), (w0, -H), .02, .020, .010)
                    elif st == 'up': k.bent((-w0, -H), (w0, H) if q % 4 else (w0, H), .03 * (1 if q % 4 else -1), .022)
                    elif st == 'win': k.pane(0, -H * .45, .085, .16, .002, flowers=q == 0, two=False)
                    k.T.pop()
                if q == 0: k.T.append(k.T[-1] @ sharp.M.Translation((0, A(.2) - .002, 0))); k.entry(0, .20, .15, .30, 3, True, kind, False) if door else k.pane(0, .26, .09, .14, .003, two=False); k.T.pop()
        z = .545; g = .40 # the gallery
        for i in range(24): t0, t1 = 2 * pi * i / 24, 2 * pi * (i + 1) / 24; e = lambda t, r, zz: V((X + r * math.cos(t), Y + r * math.sin(t), zz)); c = tint(R.choice(('oakl', 'wood2', 'timber')), .02); k.poly([e(t0 + .008, .25, z), e(t1 - .008, .25, z), e(t1 - .008, g, z), e(t0 + .008, g, z)], V((0, 0, 1)), c); k.poly([e(t0 + .008, .25, z - .016), e(t1 - .008, .25, z - .016), e(t1 - .008, g, z - .016), e(t0 + .008, g, z - .016)], V((0, 0, -1)), 'oakd'); k.poly([e(t0 + .008, g, z - .016), e(t1 - .008, g, z - .016), e(t1 - .008, g, z), e(t0 + .008, g, z)], V((math.cos(t0), math.sin(t0), 0)), c); k.lathe(X + (g - .015) * math.cos(t0), Y + (g - .015) * math.sin(t0), [(.005, z), (.009, z + .030), (.0045, z + .055), (.006, z + .082)], 'oakl', 5, smooth=True)
        pipe(k, [(X + (g - .015) * math.cos(2 * pi * i / 24), Y + (g - .015) * math.sin(2 * pi * i / 24), z + .088) for i in range(25)], .009, 'oakm', 6, False); k.lathe(X, Y, [(g - .02, z - .034), (g - .005, z - .034), (g - .005, z - .016)], 'oakd', 24)
        for i in range(8):
            with k.spin(X, Y, i * pi / 4 + pi / 8): k.corbel(0, z - .016, .024, .15, g - .03, 0, 'oakm')
        k.lathe(X, Y, [(.225, 1.13), (.262, 1.165), (.268, 1.185), (.262, 1.20)], 'oakm', 8, .004); old = C['ridge']; C['ridge'] = col(kind + '2'); k.cone(X, Y, 1.195, .30, .36, kind, .062 if kind != 'thatch' else .040, 1.3); C['ridge'] = old
        with k.at(X, Y, 0, 0): pipe(k, [(0, .10, 1.13), (0, .385, 1.12)], [.034, .030], 'oakd', 10); k.box(-.075, .075, .16, .262, 1.075, 1.20, 'oakm', .008); k.box(-.095, .095, .15, .285, 1.195, 1.215, 'oakd', .005)
def windmill1(): # 2 x 1
    n0 = len(CUR); mill_tower(); turn(n0, -.42, .05, 0, 0)
    sack(.02, -.30, 1.05); sack(.14, -.34, .95, .5); sack(.09, -.22, .9, 2); n0 = len(CUR)
    with Fine() as k: cart(k, None); [k.sack(x, y, .8) for x, y in ()]
    turn(n0, .50, -.02, 0, .35); n1 = len(CUR); sack(0, 0, .75); sack(-.09, .01, .75, 1); turn(n1, .50, -.02, .112, .35); fence(.22, .42, .92, .42, .17); bushy(.78, .27, .8); flowerbed(.26, .32, 4, .09, seed=6); props.tuft(.80, -.34)
def big_mill(x, y, kind, door=True, s=1.28): # the same tower for the joined buildings
    n0 = len(CUR); mill_tower(kind, door)
    for o in CUR[n0:]: o.scale = (s, s, s); o.location = Vector((x, y, -.014))
def sails(): # four frames of thin wood with cloth on them
    with Fine() as k:
        with k.at(0, 0, 0, 0):
            pipe(k, [(0, -.035, 0), (0, .015, 0), (0, .05, 0), (0, .068, 0)], [.040, .046, .034, .0], 'oakd', 10, False); k.ball(0, .066, 0, .014, 'gold', 8)
            for q in range(4):
                k.T.append(k.T[-1] @ sharp.M.Rotation(q * pi / 2, 4, 'Y')); L = .60; w0, w1 = .024, .165
                k.box(.02, L, -.012, .010, -.014, .010, 'oakm', .005); [k.box(.13, L - .008, .008, .017, z - .005, z + .005, 'oakl', .002) for z in (w0 + .01, (w0 + w1) / 2, w1)]; k.box(.13, L - .008, .008, .016, -.050, -.042, 'oakl', .002)
                for i in range(8): x = .135 + (L - .15) * i / 7; k.box(x - .0045, x + .0045, .004, .013, -.052 if i % 1 == 0 else 0, w1 + .006, 'oakl', .002)
                n = 7; f = lambda i, j: V((.142 + (L - .165) * i / n, .019 + .014 * math.sin(pi * i / n) * math.sin(pi * j / 3), w0 + (w1 - w0) * j / 3 + .004))
                for i in range(n):
                    for j in range(3): g = V((-(f(i + 1, j) - f(i, j)).y * 6, 1, -(f(i, j + 1) - f(i, j)).y * 6)); P = [f(i, j), f(i + 1, j), f(i + 1, j + 1), f(i, j + 1)]; k.poly(P, g, 'sail'); k.poly([p - V((0, .004, 0)) for p in P], -g, mul(col('sail'), .9))
                [pipe(k, [(x, .012, w1 - .006), (x, .024, w1), (x, .012, w1 + .009)], .0035, 'sack2', 4, False) for x in (.16, .28, .40, .52)]; k.T.pop()
# ---------------------------------------------------------------- crafts
def axe(k, p, e, w, l=.21): # p: the end of the handle, e: along it, w: where the blade looks
    p, e, w = V(p), V(e).normalized(), V(w).normalized(); n = e.cross(w).normalized(); pipe(k, [p, p + e * l * .5 + w * .006, p + e * l], [.0075, .0065, .0075], 'wood', 6); h = p + e * l * .9; P = [h - e * .016 - w * .016, h - e * .016 + w * .018, h - e * .036 + w * .062, h + w * .069, h + e * .030 + w * .060, h + e * .014 + w * .018, h + e * .014 - w * .016]
    for g in (-1, 1): k.poly([q + n * g * (.009 if i not in (2, 3, 4) else .0008) for i, q in enumerate(P)], n * g + w * .1, 'iron2')
    [k.poly([a - n * (.009 if i not in (2, 3, 4) else .0008), a + n * (.009 if i not in (2, 3, 4) else .0008), b + n * (.009 if (i + 1) % 7 not in (2, 3, 4) else .0008), b - n * (.009 if (i + 1) % 7 not in (2, 3, 4) else .0008)], (a + b) / 2 - h, 'iron') for i, (a, b) in enumerate(zip(P, P[1:] + P[:1]))]
def saw_blade(k, a, b, w=.05): # a long saw with teeth and two handles; it lies in the plane of a wall (u, z)
    a, b = V(a), V(b); e = (b - a).normalized(); n = V((0, 1, 0)); q = n.cross(e); m = 16; L = (b - a).length; top = [a + e * L * i / 6 + q * w * (.5 + .35 * math.sin(pi * i / 6)) for i in range(7)]; P = []
    for i in range(m): P += [b - e * L * i / m, b - e * L * (i + .5) / m - q * .010]
    for g in (-1, 1): k.poly([p + n * g * .002 for p in top], n * g, 'iron2'); [k.poly([a + e * L * i / 6 + n * g * .002, a + e * L * (i + 1) / 6 + n * g * .002, top[i + 1] + n * g * .002, top[i] + n * g * .002], n * g, 'iron2') for i in range(6)]; [k.poly([a + e * L * i / m + n * g * .002, a + e * L * (i + .5) / m - q * .011 + n * g * .002, a + e * L * (i + 1) / m + n * g * .002], n * g, 'iron2') for i in range(m)]
    [pipe(k, [p - q * .012, p + q * .055], .008, 'wood', 6) for p in (a - e * .004, b + e * .004)]
def block_axe(x, y, a=0.4):
    n0 = len(CUR)
    with Fine() as k: log_(k, (0, 0, 0), (0, 0, .165), .092, 'log', 13); axe(k, (.115, -.02, .335), (-.60, .05, -.66), (-.6, 0, .55), .22); [leaf_(k, (.13 * math.cos(t), .13 * math.sin(t), .006), (math.sin(t * 3), math.cos(t), 0), (0, 0, 1), .045, .024, 'wood', .1) for t in [j * .55 for j in range(11)]]
    turn(n0, x, y, 0, a)
def lumber1(): # 2 x 1: a roof on crooked posts, and wood in every state
    X, Y = -.47, .02; n0 = len(CUR)
    with Fine() as k:
        open_roof(k, .78, .62, .54, .30, 'green')
        with k.at(0, .305, 0, 0): boards(k, -.37, .37, .03, .47, ('oakl', 'timber', 'wood2'), .052); saw_blade(k, (-.27, .022, .36), (.0, .022, .30), .05); [pipe(k, [(x, .0, .40), (x, .03, .405)], .005, 'iron', 5) for x in (.10, .20, .29)]; axe(k, (.13, .024, .19), (0, 0, 1), (1, 0, 0), .20); axe(k, (.23, .024, .20), (0, 0, 1), (1, 0, 0), .19)
        for i in range(5): z = .06 + i * .0; 
        with k.at(-.39, 0, 0, 3): boards(k, -.28, .28, .03, .26, ('oakl', 'timber', 'wood2'), .052)
        k.box(-.36, -.02, .10, .28, .0, .03, 'oakd', .004)
    turn(n0, X, Y, 0, 0); logs(-.62, .16, 3, .34, .050, 0); logs(.52, .17, 3, .60, .072); n0 = len(CUR)
    with Fine() as k: # a sawing horse
        for s in (-1, 1): [pipe(k, [(s * .13, q * .075, 0), (s * .13, -q * .045, .20)], .012, 'oakm', 6) for q in (-1, 1)]
        pipe(k, [(-.13, 0, .075), (.13, 0, .075)], .009, 'oakm', 6); log_(k, (-.25, 0, .178), (.24, 0, .178), .046); 
        with k.at(.05, 0, .1, 1): saw_blade(k, (-.11, 0, .115), (.13, 0, .13), .045)
    turn(n0, .67, -.22, 0, .15); block_axe(.28, -.29); planks(-.42, -.03, 4, .42, 0); barrel(-.20, -.18, None, .85); lantern(.0, -.42)
    with Fine() as k: [k.box(-.80 + i * .047, -.80 + i * .047 + .04, .0, .10, 0, .04, tint('wood', .03), .01) for i in range(0)]
def quarry1(): # 2 x 2: a rock face in steps, a crane, blocks that are ready to go
    r = B(3)
    with Fine() as k:
        ground(k, 1.84, 1.84, 'cobble', .035, .10)
        for x, y, w, d, h, c in ((-.62, .66, .62, .50, .74, 'stone2'), (-.14, .70, .52, .42, .60, 'stone'), (.32, .72, .50, .38, .44, 'stone3'), (.70, .70, .36, .38, .28, 'stone2'), (-.74, .24, .40, .50, .54, 'stone'), (-.76, -.16, .34, .40, .30, 'stone3'), (-.36, .36, .46, .34, .36, 'stone3'), (.06, .42, .40, .28, .24, 'stone2'), (-.46, .04, .30, .28, .20, 'stone'), (.44, .44, .26, .22, .14, 'stone'), (-.30, .58, .40, .36, .52, 'stone2')): rock(k, x, y, w, d, h, c, .028, r.randint(0, 9999), .0)
        [rock(k, r.uniform(-.8, .85), r.uniform(-.85, .3), q, q * .85, q * .7, r.choice(('stone', 'stone2', 'stone3')), .008, r.randint(0, 9999), .03) for q in [r.uniform(.035, .09) for _ in range(26)]]; [k.leafy((x, y, .05), .045, 18) for x, y in ((.62, .42), (-.52, -.12), (.84, .46), (-.10, .24))]
        for x, y, z, a in ((.46, -.54, .035, .1), (.68, -.50, .035, -.15), (.55, -.52, .175, .3), (.38, -.76, .035, .6), (.80, -.76, .035, .2)): # cut blocks with a mark
            ca, sa = math.cos(a), math.sin(a); k.box(-.095, .095, -.08, .08, 0, .138, tint(r.choice(('stone', 'stone3', 'base3')), .02), .012, ax=(V((ca, sa, 0)), V((-sa, ca, 0)), V((0, 0, 1))), o=(x, y, z))
        x, y = .30, .02 # the crane: three legs, a drum, a long arm
        k.box(x - .17, x + .17, y - .025, y + .025, .035, .075, 'oakd', .006); k.box(x - .025, x + .025, y - .17, y + .17, .037, .077, 'oakd', .006); k.lathe(x, y, [(.032, .07), (.028, .98), (.036, .985), (.036, 1.01), (.0, 1.05)], 'oakm', 8, smooth=True); [pipe(k, [(x + a, y + b, .07), (x + a * .12, y + b * .12, .36)], .014, 'oakm', 6) for a, b in ((.15, 0), (-.15, 0), (0, .15), (0, -.15))]
        e = V((.62, -.60, 0)).normalized(); t = V((x, y, .84)); tip = t + e * .50 + V((0, 0, .24)); pipe(k, [t - e * .16 - V((0, 0, .075)), t, tip], [.018, .022, .014], 'oakm', 7); pipe(k, [V((x, y, .62)), t + e * .26 + V((0, 0, .125))], .013, 'oakm', 6); pipe(k, [V((x, y, 1.0)), tip], .004, 'sack2', 4); pipe(k, [tip, tip - V((0, 0, .47))], .004, 'sack2', 4); pipe(k, [V((x, y, .30)) + e * .04, V((x, y, 1.02)) + e * .02], .004, 'sack2', 4); w = V((-e.y, e.x, 0)); pipe(k, [V((x, y, .28)) - w * .075, V((x, y, .28)) + w * .075], .030, 'oakl', 10); [pipe(k, [V((x, y, .28)) + w * s * .085, V((x, y, .28)) + w * s * .085 + e * .055 + V((0, 0, .05 * s))], .006, 'iron', 5) for s in (-1, 1)]
        b = tip - V((0, 0, .60)); k.box(-.085, .085, -.07, .07, 0, .115, 'stone3', .012, ax=(e, w, V((0, 0, 1))), o=b); [pipe(k, [b + e * s * .085 + V((0, 0, .06)), b + e * s * .05 + V((0, 0, .118)), b + V((0, 0, .16))], .004, 'sack2', 4) for s in (-1, 1)]
        for s in (-1, 1): pipe(k, [(-.20 + s * .045, .10, .03), (-.24 + s * .038, .34, .40)], .008, 'wood', 6) # a ladder
        [pipe(k, [(-.245 - .006 * i, .10 + .04 * i, .03 + .061 * i), (-.155 - .006 * i, .10 + .04 * i, .03 + .061 * i)], .0055, 'wood', 5) for i in range(1, 6)]
        p = V((-.10, -.14, .036)); pipe(k, [p, p + V((.20, .10, .008))], .007, 'wood', 6); pipe(k, [p + V((.155, .155, .012)), p + V((.20, .10, .016)), p + V((.225, .035, .012))], [.002, .010, .002], 'iron2', 6)
    n0 = len(CUR)
    with Fine() as k: cart(k, 'stone')
    turn(n0, -.50, -.60, .035, .25)
def sawmill1(): # 2 x 1: a board house, and a bench with a great round saw
    X, Y, w, d, h, rise = -.50, .08, .66, .54, .43, .33; z = .09
    with Fine() as k:
        with k.shift(X, Y):
            foot_(k, w - .01, d - .01, z)
            for s, L in around(k, w, d):
                T = z + h; H = (lambda u: T) if s % 2 == 0 else (lambda u: T + rise * (1 - abs(u) / (d / 2)) - .012); c = ('wood2', 'oakl', 'wood')
                if s % 2: boards(k, -L / 2, 0, z, H, c, .05); boards(k, 0, L / 2, z, H, c, .05)
                else: boards(k, -L / 2, L / 2, z, H, c, .05)
                k.bar(-L / 2 - .01, L / 2 + .01, z, z + .036, .024); k.bar(-L / 2 - .01, L / 2 + .01, T - .036, T + .004, .024); [k.box(g * (L / 2 - .012) - .021, g * (L / 2 - .012) + .021, -.01, .027, z, T, 'oakm', .006) for g in (-1, 1)]
                if s == 0: k.entry(-.17, z, .155, .30, 2, True, 'green', True); k.pane(.17, z + .15, .13, .18, .010, flowers=True)
                elif s % 2: k.pane(0, z + .15, .13, .18, .010, flowers=s == 1); k.pane(0, T + .06, .09, .13, .010, two=False)
                else: [k.pane(x, z + .15, .11, .16, .010) for x in (-.17, .17)]
            lid(k, w, d, T, rise, 'green', ov=.085, ol=.07); k.stack(-.18, .13, T + .10, T + .50, .10, 2)
        x, y = .44, .03 # the bench
        [k.box(x - .34, x + .34, y + a, y + b, .150, .172, tint('oakl', .02), .004) for a, b in ((-.17, -.092), (-.09, -.014), (.014, .09), (.092, .17))]
        for q in (-1, 1): k.box(x + q * .28 - .014, x + q * .28 + .014, y - .17, y + .17, .124, .150, 'oakm', .005); [pipe(k, [(x + q * .28, y + g * .11, .13), (x + q * .29, y + g * .155, 0)], .015, 'oakm', 6) for g in (-1, 1)]; k.box(x + q * .28 - .008, x + q * .28 + .008, y - .13, y + .13, .05, .068, 'oakm', .003)
        n = 28; zc = .175; rr = .165 # its blade with teeth
        for g in (-1, 1): k.poly([(x + rr * .93 * math.cos(2 * pi * i / n), y + g * .003, zc + rr * .93 * math.sin(2 * pi * i / n)) for i in range(n)], V((0, g, 0)), 'iron2'); [k.poly([(x + rr * .93 * math.cos(2 * pi * i / n), y + g * .003, zc + rr * .93 * math.sin(2 * pi * i / n)), (x + rr * .93 * math.cos(2 * pi * (i + 1) / n), y + g * .003, zc + rr * .93 * math.sin(2 * pi * (i + 1) / n)), (x + rr * 1.07 * math.cos(2 * pi * (i + .95) / n), y + g * .003, zc + rr * 1.07 * math.sin(2 * pi * (i + .95) / n))], V((0, g, 0)), 'iron2') for i in range(n)]; k.lathe
        with k.at(x, y, 0, 0): k.ring(0, zc, .035, [(-.03, .003), (-.03, .012), (.0, .012), (.0, .003)], 'iron', 12)
        log_(k, (x - .36, y - .03, .222), (x - .05, y - .03, .222), .050); [k.box(x + .05, x + .35, y - .085 + j * .0, y + .015, .173 + j * .016, .187 + j * .016, tint('wood', .02), .003) for j in range(3)]; [leaf_(k, (x + R.gauss(0, .12), y - .12 + R.gauss(0, .10), .006), (R.uniform(-1, 1), R.uniform(-1, 1), 0), (0, 0, 1), .035, .016, 'wood', .1) for _ in range(26)]; k.lathe(x + .02, y - .24, [(.09, 0), (.06, .025), (.02, .042), (0, .045)], 'wood', 11)
    planks(.62, -.34, 5, .50, .04); logs(-.56, -.36, 2, .42, .048); logs(.56, .36, 2, .6, .05); lantern(.94, -.12)
# ---------------------------------------------------------------- the middle of the village
def tavern1(): # 2 x 2: two stories, and always a table outside
    X, Y, w, d = -.36, .40, 1.00, .82; KIND[0] = 'blue'; z0, z1, z2, rise = .10, .56, 1.00, .56; o = .035; n0 = len(CUR)
    with Fine() as k:
        foot_(k, w, d, z0)
        for s, L in around(k, w, d):
            g = z0 + .14
            op = {0: [(-.24, .30, lambda k: k.entry(-.24, z0, .185, .345, 2, True, 'blue', True)), (.20, .32, lambda k: k.bay_window(.20, z0 + .045, .28, .29, .085))], 1: [(-.18, .20, shutterless(-.18, g, .13, .20, flowers=True)), (.18, .20, shutterless(.18, g, .13, .20, flowers=True))], 2: [(-.24, .26, lambda k: k.entry(-.24, z0, .16, .31, 1, False, None, True)), (.16, .20, shutterless(.16, g, .13, .19))], 3: [(0, .20, shutterless(0, g, .13, .20))]}[s]; framed(k, L, z0, z1, op, ('brick', 'x', 'x', 'up')[s])
        for s, L in around(k, w + 2 * o, d + 2 * o):
            k.moulding(-L / 2 - .02, L / 2 + .02, z1 + .008, .056, .030); n = round(L / .11); [k.box(-L / 2 + L * (i + .5) / n - .013, -L / 2 + L * (i + .5) / n + .013, -.03, .012, z1 - .05, z1 - .022, 'oakd', .005) for i in range(n)]; [k.corbel(q * (L / 2 - .03), z1 - .02, .03, .12, .028) for q in (-1, 1)]; g = z1 + .145
            op = {0: [(-.33, .20, shutterless(-.33, g, .12, .19, flowers=True)), (0, .32, lambda k: k.loggia(0, z1 + .05, .32, .29)), (.33, .20, shutterless(.33, g, .12, .19, flowers=True))], 1: [(-.21, .20, shutterless(-.21, g, .12, .19, flowers=True)), (.21, .20, shutterless(.21, g, .12, .19, flowers=True))], 2: [(x, .18, shutterless(x, g, .11, .18)) for x in (-.3, 0, .3)], 3: [(x, .2, shutterless(x, g, .12, .19)) for x in (-.2, .2)]}[s]; framed(k, L, z1 + .03, z2, op, ('curl', 'curl', 'up', 'x')[s])
        s_ = None
    turn(n0, X, Y, 0, 0); g = Wing('x', 0, -w / 2 - o, w / 2 + o, d / 2 + o, rise / 1.36); n1 = len(CUR); kit.R.seed(5); g.build(z2 - .03, [], [], 'blue', d / 2 + o); chimney((-.30, .20, z2 + .22), .42, .17); turn(n1, X, Y, 0, 0); n0 = len(CUR)
    with Fine() as k:
        with k.at(X, Y - d / 2, 0, 0): k.vine(-.44, .0, .95); k.vine(.455, .0, .60)
        with k.at(X - w / 2, Y, 0, 3): k.vine(.30, 0, .9)
        x, y = X + w / 2 + .06, Y - d / 2 - .035 # the sign: a mug that everybody understands
        with k.at(X + w / 2 - .02, y, 0, 0): k.box(-.007, .007, .0, .26, .80, .816, 'iron', .003); k.bent((0, .7), (0, .7), 0) if False else None; pipe(k, [(0, .01, .70), (0, .08, .72), (0, .14, .80)], .005, 'iron', 5); [pipe(k, [(0, q, .80), (0, q, .755)], .0025, 'iron', 4) for q in (.10, .22)]; k.box(-.009, .009, .075, .245, .60, .755, 'oakl', .005); [k.box(-.012, .012, a, b, c, e, 'oakd', .003) for a, b, c, e in ((.07, .25, .745, .760), (.07, .25, .595, .610), (.068, .082, .60, .755), (.238, .252, .60, .755))]; [(k.box(q * .011 - .002, q * .011 + .002, .125, .185, .635, .700, 'mead', .002), [k.ball(q * .012, yy, .705, .013, 'white', 6) for yy in (.13, .155, .18)], pipe(k, [(q * .012, .186, .690), (q * .012, .208, .682), (q * .012, .208, .655), (q * .012, .186, .645)], .004, 'mead', 5, False)) for q in (-1, 1)]
    path([(-.60, -.20), (-.58, -.36), (-.50, -.53), (-.42, -.70), (-.40, -.87)], 4); longtable(.32, -.34, .12); longtable(-.10, -.66, -.10); table(.62, -.74); barrel(.30, .10, None, 1.05); barrel(.46, .22, 'mead'); barrel(.31, .30, None, .95); barrel(.46, .05, 'mead', .9); crate(.36, .52, 'bread', .1); logs(.40, .78, 3, .26, .040, 0)
    lights(-.88, -.12, -.86, -.90, .74, 6) if False else None; [post(x, y, .78) for x, y in ((-.88, -.86), (.88, -.90), (.90, .02))]; lights(-.88, -.86, .88, -.90, .78, 10); lights(.88, -.90, .90, .02, .78, 6); lantern(-.90, -.28); flowerbed(-.84, -.62, 2, .08, seed=9); bushy(-.82, -.48, .7); flowerbed(.72, -.20, 3, .07, seed=4); KIND[0] = 'roof'
def cobbles(x0, y0, x1, y1, seed=8, holes=()): # round stones close together
    r = B(seed); n0 = len(CUR); w = .125; nx, ny = round((x1 - x0) / w), round((y1 - y0) / w)
    with Fine() as k:
        for j in range(ny):
            x = x0 - r.uniform(0, .05)
            while x < x1 - .03:
                l = r.uniform(.10, .165); X = min(x + l, x1 + .02); y = y0 + (j + .5) * w; cx = (x + X) / 2
                if X - x > .05 and not any(math.hypot(cx - a, y - b) < q for a, b, q in holes): a = r.uniform(-.05, .05); k.box(-(X - x) / 2 + .003, (X - x) / 2 - .003, -w / 2 + .003, w / 2 - .003, 0, r.uniform(.026, .034), tint(r.choice(('cobble', 'cobble2', 'stone3', 'base3')), .02), .013, ax=(V((math.cos(a), math.sin(a), 0)), V((-math.sin(a), math.cos(a), 0)), V((0, 0, 1))), o=(cx, y, 0), skip=((2, -1),))
                x = X
def market1(): # 2 x 2: stalls round a post with flags
    cobbles(-.90, -.90, .90, .90); stall(-.50, .50, 'red', ('carrot', 'cabbage', 'pumpkin')); stall(.50, .50, 'blue', ('bread', 'dough')); crate(-.84, .10, 'carrot'); crate(-.80, -.12, 'cabbage', .3); barrel(.84, .12, 'heart'); barrel(.80, -.05, 'gold', .9); crate(-.60, -.02, 'pumpkin', -.2); sack(.16, .62); sack(.06, .70, .9, .4); [post(x, y, .84) for x, y in ((-.86, -.86), (.86, -.86))]; n0 = len(CUR)
    with Fine() as k:
        for i, r in enumerate((.20, .155, .11)): k.lathe(0, -.18, [(r, i * .045 + .02), (r, i * .045 + .055), (r - .008, i * .045 + .065)], ('base', 'base2', 'base3')[i], 8, .006)
        k.lathe(0, -.18, [(.034, .15), (.026, .18), (.020, .30), (.018, 1.02), (.030, 1.035), (.030, 1.055), (.012, 1.065)], 'oakm', 8, smooth=True); k.ball(0, -.18, 1.09, .030, 'gold', 9); k.lathe(0, -.18, [(.105, .84), (.110, .85), (.105, .862)], 'oakm', 14); [pipe(k, [(0, -.18, .92), (.103 * math.cos(a), -.18 + .103 * math.sin(a), .855)], .003, 'sack2', 4) for a in (0, 1.57, 3.14, 4.71)]
        for i in range(12): a = i * .5236; k.leafy((.108 * math.cos(a), -.18 + .108 * math.sin(a), .850), .026, 9); k.ball(.125 * math.cos(a), -.18 + .125 * math.sin(a), .855, .013, ('rose', 'white', 'gold')[i % 3], 6)
        with k.shift(0, -.18): [pipe(k, [((.2 + q) * .0, 0, 0), (0, 0, 0)], .001, 'oakm', 3) for q in ()]
    for x, y in ((-.86, -.86), (.86, -.86), (-.77, .33), (.77, .33)): bunting(0, -.18, x, y, .84 if y < 0 else .82, 9)
    lantern(-.16, .84); n0 = len(CUR)
    with Fine() as k: cart(k, 'pumpkin')
    turn(n0, .46, -.50, .03, .5); stall_flowers(-.44, -.56)
def stall_flowers(x, y): # buckets of flowers on two steps
    n0 = len(CUR)
    with Fine() as k:
        [k.box(-.20, .20, a, b, h - .016, h, tint('oakl', .02), .003) for a, b, h in ((-.10, .0, .07), (.0, .10, .15))]; [k.box(q * .19 - .008, q * .19 + .008, a, b, 0, h, 'oakm', .003) for q in (-1, 1) for a, b, h in ((-.10, 0, .056), (0, .10, .136))]
        for i in range(8): X, Y, Z = -.15 + (i % 4) * .10, (-.05, .05)[i // 4], (.07, .15)[i // 4]; c = ('rose', 'gold', 'lilac', 'white', 'heart', 'pumpkin', 'rose', 'lilac')[i]; k.lathe(X, Y, [(.024, Z), (.032, Z + .050), (.034, Z + .052), (.034, Z + .057), (.028, Z + .057)], ('iron2', 'terra' if 'terra' in PAL else 'red')[i % 2], 10); k.leafy((X, Y, Z + .062), .034, 14); [flower_(k, V((X + .024 * math.cos(j * 1.05), Y + .024 * math.sin(j * 1.05), Z + .090 + .012 * (j % 2))), .015, c, j * 1.05) for j in range(6)]; flower_(k, V((X, Y, Z + .108)), .016, c)
    turn(n0, x, y, .03, 0)
def well1(): # 1 x 1
    cobbles(-.44, -.44, .44, .44, 5, ((0, 0, .25), (-.52, -.52, .2), (.52, -.52, .2), (.52, .52, .2), (-.52, .52, .2)))
    with Fine() as k:
        for r in range(4):
            n = 13; a = .245
            for i in range(n): t = 2 * pi * (i + r % 2 * .5) / n; k.box(-pi * a / n + .002, pi * a / n - .002, -.06, R.uniform(-.004, .004), r * .056 + .012, r * .056 + .066, tint(R.choice(('stone', 'stone2', 'stone3', 'base3')), .02), .010, ax=(V((-math.sin(t), math.cos(t), 0)), V((math.cos(t), math.sin(t), 0)), V((0, 0, 1))), o=(a * math.cos(t), a * math.sin(t), 0))
        k.lathe(0, 0, [(.236, 0), (.236, .23), (.003, .05)], 'joint', 16); n = 12
        for i in range(n): t0, t1 = 2 * pi * i / n + .012, 2 * pi * (i + 1) / n - .012; e = lambda t, r, z: V((r * math.cos(t), r * math.sin(t), z)); c = tint(R.choice(('stone3', 'base3')), .02); tm = (t0 + t1) / 2; k.poly([e(t0, .185, .268), e(t1, .185, .268), e(t1, .254, .268), e(t0, .254, .268)], V((0, 0, 1)), c); k.poly([e(t0, .254, .268), e(t1, .254, .268), e(t1, .266, .258), e(t0, .266, .258)], V((math.cos(tm), math.sin(tm), 1)), c); k.poly([e(t0, .266, .258), e(t1, .266, .258), e(t1, .266, .234), e(t0, .266, .234)], V((math.cos(tm), math.sin(tm), 0)), c); k.poly([e(t0, .185, .268), e(t1, .185, .268), e(t1, .185, .12), e(t0, .185, .12)], V((-math.cos(tm), -math.sin(tm), 0)), mul(c, .8))
        disc(k, 0, 0, .186, .200, 'water', 20)
        for q in (-1, 1): k.lathe(q * .235, 0, [(.024, .0), (.022, .66)], 'oakm', 4, .005); k.box(q * .235 - .012, q * .235 + .012, -.17, .17, .645, .675, 'oakm', .005); 
        for q, s in ((-1, 3), (1, 1)):
            with k.at(q * .235, 0, 0, s): [k.bent((0, .50), (g * .13, .65), -g * .025, .018, .012) for g in (-1, 1)]; k.gable(.34, .19, .0, 'cream2', .672); k.bar(-.012, .012, .67, .85, .010)
        lid(k, .47, .34, .672, .20, 'roof', ov=.06, ol=.055, tw=.066, deep=.024)
        pipe(k, [(-.25, 0, .47), (.25, 0, .47)], .010, 'iron', 7); pipe(k, [(-.12, 0, .47), (.12, 0, .47)], .034, 'oakl', 12); [k.lathe for _ in ()]; [pipe(k, [(-.03 + i * .012 + .036 * 0, .037 * math.cos(t), .47 + .037 * math.sin(t)) for t in [j * .7854 for j in range(9)]], .005, 'sack2', 4, False) for i in range(6)]; pipe(k, [(.25, 0, .47), (.285, 0, .47), (.288, -.06, .43), (.33, -.062, .43)], .008, 'iron', 6); pipe(k, [(0, -.036, .47), (0, -.037, .36)], .005, 'sack2', 5)
        with k.shift(0, -.037): k.lathe(0, 0, [(.032, .245), (.043, .325), (.038, .325)], 'oakl', 11); [k.lathe(0, 0, [(r, z), (r + .003, z + .010)], 'iron', 12) for r, z in ((.0345, .256), (.0415, .306))]; disc(k, 0, 0, .315, .038, 'water', 10); pipe(k, [(.042 * math.cos(t), 0, .322 + .045 * math.sin(t)) for t in [pi * j / 8 for j in range(9)]], .003, 'iron', 4, False)
        rock(k, .33, -.20, .12, .10, .07, 'stone2', .010, 4)
    flowerbed(-.40, -.34, 3, .075, seed=2); bushy(-.35, .33, .55); flowerbed(.26, .36, 3, .07, seed=7); n0 = len(CUR)
    with Fine() as k: k.lathe(0, 0, [(.032, 0), (.043, .08), (.038, .08)], 'oakl', 11); [k.lathe(0, 0, [(r, z), (r + .003, z + .010)], 'iron', 12) for r, z in ((.0345, .011), (.0415, .061))]; disc(k, 0, 0, .070, .038, 'water', 10); pipe(k, [(.042 * math.cos(t), .010 * math.sin(t), .077 + .02 * math.sin(t)) for t in [pi * j / 8 for j in range(9)]], .003, 'iron', 4, False)
    turn(n0, .20, -.36, .0, .4)
def garden1(): # 1 x 1: roses round a little arch
    fence(-.44, -.44, -.14, -.44, .13); fence(.14, -.44, .44, -.44, .13); fence(-.44, .44, .44, .44, .13); fence(-.44, -.44, -.44, .44, .13); fence(.44, -.44, .44, .44, .13); path([(0, -.40), (.01, -.27), (-.02, -.14), (.02, 0)], 6)
    with Fine() as k:
        [furrow(k, a, b, y, .09, .035, 0, 'soil') for a, b, y in ((-.41, -.10, -.28), (.10, .41, -.28), (-.41, -.12, -.06), (.12, .41, -.06), (-.41, .41, .33))]
        for q in (-1, 1): [pipe(k, [(q * .145, -.44 + y, 0), (q * .145, -.44 + y, .32), (q * .10, -.44 + y, .42), (0, -.44 + y, .465)], .008, 'oakl', 6, False) for y in (-.03, .03)]; [pipe(k, [(q * .145, -.475, z), (q * .145, -.405, z)], .005, 'oakl', 5) for z in (.09, .17, .25, .33)]
        for i in range(34): t = pi * (i + .5) / 34; x, z = -.150 * math.cos(t) * (1 if .2 < t < 2.9 else 1), (.10 + .37 * math.sin(t) ** .7); k.leafy((x, -.44 + R.uniform(-.02, .02), z), .032, 11, ('leafg', 'ivy2', 'leaf')); i % 2 and flower_(k, V((x * 1.12, -.485 + R.uniform(0, .01), z + .008)), .021, ('rose', 'heart', 'white')[i % 3], -1.57)
        [bush_(k, x, y, .10, r, c) for x, y, r, c in ((-.29, .31, .10, ('leafg', 'leaf')), (.29, .32, .105, ('leafg', 'ivy2')))]; [flower_(k, V((x + .10 * math.cos(a) * s, y + .10 * math.sin(a) * s, .10 + .085 * c)), .022, m, a) for x, y, m in ((-.29, .31, 'rose'), (.29, .32, 'white')) for a, s, c in ((.3, .7, .8), (2.4, .7, .7), (4.0, .8, .6), (5.0, .95, .2), (5.8, .8, .6), (3.4, .9, .2), (1.4, .2, 1.05))]
        k.lathe(0, .28, [(.055, 0), (.058, .02), (.030, .035), (.022, .10), (.030, .17), (.060, .19), (.095, .205), (.100, .225), (.090, .222)], 'stone3', 14); disc(k, 0, .28, .216, .088, 'water', 14); k.ball(.055, .28, .235, .018, 'cloth1', 8); k.ball(.070, .275, .255, .012, 'cloth1', 7); pipe(k, [(.078, .270, .255), (.092, .266, .253)], [.004, .0], 'gold', 5); pipe(k, [(.04, .284, .235), (.012, .292, .247)], [.009, .002], 'cloth1', 5)
    [flowerbed(x, y, 4, .078, seed=s) for x, y, s in ((-.375, -.28, 3), (.135, -.28, 11), (-.375, -.06, 5), (.145, -.06, 8))]
def bench1(): # 1 x 1
    with Fine() as k:
        for i in range(4): k.box(-.27, .27, -.052 + i * .044, -.052 + i * .044 + .040, .148, .162, tint(('wood', 'wood2')[i % 2], .02), .004)
        for i in range(3): z = .200 + i * .042; y = .135 + i * .008; k.box(-.27, .27, y, y + .013, z, z + .036, tint(('wood2', 'wood')[i % 2], .02), .004)
        for q in (-1, 1): # iron ends that curl
            x = q * .235; pipe(k, [(x, -.055, 0), (x, -.045, .07), (x, -.050, .145), (x, .12, .145), (x, .150, .22), (x, .168, .345), (x, .188, .360), (x, .196, .345), (x, .184, .335)], .0085, 'iron', 6); pipe(k, [(x, .16, 0), (x, .125, .07), (x, .12, .145)], .0085, 'iron', 6); pipe(k, [(x, -.055, .150), (x, -.062, .215), (x, -.030, .235), (x, .08, .232), (x, .155, .250)], .007, 'iron', 6); pipe(k, [(x, -.045, .06), (x, .05, .085), (x, .13, .06)], .006, 'iron', 5, False)
        k.box(-.235, .235, .046, .056, .076, .086, 'iron', .002); k.box(-.20, -.12, -.02, .05, .163, .178, 'heart', .003); k.box(-.195, -.125, -.018, .048, .165, .175, 'white', .001)
    lantern(.36, .14); bushy(-.38, .22, .75); path([(-.20, -.24), (.0, -.22), (.19, -.25), (-.10, -.38), (.12, -.38)], 8); flowerbed(.28, .34, 3, .07, seed=4); flowerbed(-.24, .30, 3, .07, seed=12)
def bridge(): # runs along x, the water is below
    r = B(6)
    with Fine() as k:
        for i in range(13): x = -.462 + i * .077; k.box(x - .035, x + .035, -.335 + r.uniform(-.006, .006), .335 + r.uniform(-.006, .006), .048, .074, tint(r.choice(('wood2', 'oakl', 'timber', 'wood2')), .025), .004)
        for s in (-1, 1):
            k.box(-.5, .5, s * .27 - .028, s * .27 + .028, -.01, .048, 'oakm', .006); k.box(-.5, .5, s * .31 - .010, s * .31 + .010, .074, .092, 'oakm', .004)
            for x in (-.46, 0, .46): k.lathe(x, s * .315, [(.024, -.04), (.024, .285), (.030, .290), (.030, .305), (.0, .33)], 'oakm', 4, .005)
            for a, b in ((-.46, 0), (0, .46)):
                k.box(a, b, s * .315 - .012, s * .315 + .012, .252, .276, 'oakl', .005); k.box(a, b, s * .315 - .008, s * .315 + .008, .125, .141, 'oakm', .003)
                for i in range(5): x = a + (b - a) * (i + 1) / 6; k.lathe(x, s * .315, [(.006, .141), (.011, .175), (.005, .205), (.009, .235), (.006, .252)], 'oakl', 6, smooth=True)
            for x in (-.30, .30): pipe(k, [(x, s * .25, .02), (x * 1.0, s * .27, -.50)], [.034, .038], 'timber2', 9)
            with k.at(0, s * .298, 0, 0 if s < 0 else 2): [k.bent((q * .30, -.20), (q * .06, -.008), q * .04, .030, .014) for q in (-1, 1)]
        for x in (-.30, .30): k.box(x - .016, x + .016, -.28, .28, -.075, -.045, 'oakd', .005)
def barn(): # 2 x 2: room for a whole harvest
    n0 = len(CUR)
    with Fine() as k:
        red_barn(k, 1.36, .98, .62, .56, .05, 'roof'); z = 1.19 # a little tower for air, and a golden rooster that knows the wind
        with k.shift(0, 0):
            for s, L in around(k, .26, .26): boards(k, -L / 2, L / 2, z, z + .19, ('red2', 'red'), .044); [k.box(g * .12 - .014, g * .12 + .014, -.01, .020, z, z + .19, 'white', .004) for g in (-1, 1)]; k.box(-.13, .13, -.01, .020, z + .165, z + .19, 'white', .004); [k.box(-.09, .09, .006, .020, z + .07 + i * .022, z + .083 + i * .022, 'oakm', .003) for i in range(4)]
            old = C['ridge']; C['ridge'] = col('roof2'); k.spire(0, 0, z + .19, .36, .26, 'roof', 4, .07, 'oakm', 1.0); C['ridge'] = old; z += .50; pipe(k, [(0, 0, z), (0, 0, z + .12)], .005, 'gold', 6); pipe(k, [(-.07, 0, z + .06), (.07, 0, z + .06)], .004, 'gold', 5)
            P = [(-.075, .185), (-.045, .150), (-.03, .115), (.03, .115), (.05, .150), (.055, .185), (.078, .190), (.055, .200), (.050, .222), (.030, .205), (.024, .165), (-.01, .155), (-.03, .180), (-.05, .215)]; [k.poly([(x, g * .004, z + y) for x, y in P], V((0, g, 0)), 'gold') for g in (-1, 1)]
    turn(n0, .5, .78, 0, 0); n0 = len(CUR); bale(-.24, -.02, 0, .2); bale(-.02, -.06, 0, -.1); bale(-.13, -.03, .175, .1); crate(1.06, .06, 'carrot', .2); crate(1.26, .0, 'cabbage', -.1); crate(1.14, -.14, 'pumpkin', .4); sack(.96, -.12, 1, .3); barrel(1.38, -.18, 'heart'); path([(.5, .08), (.52, -.08), (.47, -.24), (.5, -.4)], 3); n0 = len(CUR)
    with Fine() as k: cart(k); tool(k, -.22, .24, 0, pi / 2, 'fork', .36); 
    turn(n0, .12, -.34, 0, 2.9); lantern(-.40, -.40); props.tuft(1.42, .22); bushy(-.38, .36, .8)
# ---------------------------------------------------------------- joined buildings that need more than new parts
from recipes import slabs
def millbakery(): # 2 x 2: a stout mill grows out of a bakery
    block({(1, 1): 2, (1, 0): 1}, 'red', 4, [((1, 0), 0)], 'sh_yellow'); big_mill(0, .9, 'red', False)
    with Fine() as k: k.oven(.04, .02, 0, .235); k.stack(.06, .15, .20, .92, .11, 1)
    homes.SMOKE.insert(0, [.06, .15, .98]); awning(1.0, -.5, .5, .74, .26, 'red'); n0 = len(CUR)
    with Fine() as k: table_(k, .62, .18, .22, 'oakl', 3); [k.loaf(-.25 + i * .083, -.02 + (i % 2) * .04, .22, i) for i in range(7)]
    turn(n0, 1.0, -.54, 0, 0); recipes.sign(1.42, 0, .62, 1, bread_sign); sack(-.32, -.32, 1.1, .2); sack(-.18, -.38, .9, .7); sack(-.36, -.16, .9, 1.1); barrel(.36, -.36, 'white', .8); logs(-.34, .10, 3, .24, .034, pi / 2); path([(.0, -.36), (.16, -.44), (.40, -.18)], 5)
def goldenmill(): # 3 x 2: a mill that stands in its own field
    n0 = len(CUR)
    with Fine() as k: ground(k, 1.86, 1.86)
    turn(n0, 1.48, .5, 0, 0); [wheat(.72 + i * .155, -.3 + j * .155, B(i * 11 + j)) for i in range(11) for j in range(11) if not (i > 5 and j > 6) and not (3 < i < 6)]; block({(2, 1): 1}, 'thatch', 6, [((2, 1), 0)], 'sh_yellow'); big_mill(0, .9, 'thatch')
    sack(-.32, .14, 1.1, .2); sack(-.16, .04, .9, .7); sack(-.34, -.04, .9, 1.1); bale(.32, -.2, 0, .4); bale(.3, .06, 0, -.2); n = len(CUR)
    with Fine() as k: straw_man(k, 0, 0)
    turn(n, 1.48, .3, .04, .2); n0 = len(CUR)
    with Fine() as k: cart(k)
    turn(n0, -.02, -.28, 0, .3); fence(.5, -.45, 2.45, -.45, .18); fence(2.45, -.45, 2.45, .5, .18); lantern(-.40, -.42)
def townsquare(): # 3 x 2: fountain, stalls, and a clock tower everyone can see
    slabs(-.46, 2.46, -.46, 1.46, 12, 8, 2, [(0, .4, 1, .4), (1.2, .3, .35, .3)]); block({(0, 1): 1}, 'red', 6, [((0, 1), 0)], 'sh_teal'); fine.tower(0, 1.0, .80, 1.22, .52, 'red', True, False)
    with Fine() as k: k.fountain_(1.2, .35, .34, 'stone3', 'gold')
    stall(2.05, 1.1, 'red', ('carrot', 'cabbage')); stall(1.15, 1.15, 'blue', ('bread', 'dough')); stall_flowers(2.12, .0); [post(a, b, .78) for a, b in ((-.4, -.4), (.72, -.4), (2.4, .5))]; bunting(-.4, -.4, .72, -.4, .78, 9); bunting(.72, -.4, 2.4, .5, .78, 13); lantern(1.75, -.4); flowerbed(-.36, .02, 4, .08, seed=12); n0 = len(CUR); bench1_(); turn(n0, .22, .05, 0, 0)
def bench1_(): # the bench alone
    with Fine() as k: [k.box(-.20, .20, -.05 + i * .036, -.05 + i * .036 + .032, .118, .130, tint(('wood', 'wood2')[i % 2], .02), .003) for i in range(3)]; [(k.box(q * .15 - .012, q * .15 + .012, -.045, .05, .100, .118, 'oakm', .003), [pipe(k, [(q * .15, g * .03, .10), (q * .165, g * .055, 0)], .010, 'oakm', 6) for g in (-1, 1)]) for q in (-1, 1)]
def bakershouse(): # 2 x 2: the shop below, the family above
    block({(0, 1): 3, (1, 1): 2, (0, 0): 2}, 'red', 8, [((0, 0), 0), ((1, 1), 0)], 'sh_teal'); slabs(.5, 1.46, -.46, .54, 4, 4, 5); awning(.0, -.5, .56, .8, .24, 'red'); awning(1.0, .5, .58, .76, .26, 'red')
    with Fine() as k: k.oven(1.12, .02, 0, .21); k.stack(1.12, .13, .22, .70, .10, 1)
    homes.SMOKE.insert(0, [1.12, .13, .78]); n0 = len(CUR)
    with Fine() as k: table_(k, .44, .18, .19, 'oakl', 3); [k.loaf(-.16 + i * .065, -.03 + (i % 2) * .05, .19, i) for i in range(6)]
    turn(n0, .72, -.36, 0, 0); recipes.sign(.42, .0, .74, 1, bread_sign); sack(1.36, .3, .9, .3); barrel(1.36, -.34, 'white', .8); flowerbed(1.02, -.4, 3, .08, seed=5)
def rosefountain(): # 2 x 1: water, and roses all round it
    slabs(-.46, 1.46, -.46, .46, 8, 4, 3, [(.5, 0, .3, .3)])
    with Fine() as k: k.fountain_(.5, 0, .33, 'stone3', 'rose')
    for s in (0, 1): n = len(CUR); flowerarch(); turn(n, -.28 + s * 1.56, .1, 0, pi / 2)
    [blooms(x, y, .085, .12, 13, i + 3, ('rose', 'heart', 'white')) for i, (x, y) in enumerate(((.02, .34), (.98, .34), (.06, -.34), (.94, -.34)))]
def flowerarch(): # white wood, and roses that climbed all over it
    with Fine() as k:
        for y in (-.07, .07): pipe(k, [(-.26, y, 0), (-.26, y, .52)] + [(-.26 * math.cos(t), y, .52 + .30 * math.sin(t)) for t in [pi * i / 10 for i in range(1, 10)]] + [(.26, y, .52), (.26, y, 0)], .011, 'white', 6)
        [k.box(s * .26 - .006, s * .26 + .006, -.075, .075, z - .007, z + .007, 'white', .002) for s in (-1, 1) for z in (.10, .20, .30, .40, .50)]; [k.box(-.26 * math.cos(t) - .006, -.26 * math.cos(t) + .006, -.075, .075, .52 + .30 * math.sin(t) - .006, .52 + .30 * math.sin(t) + .006, 'white', .002) for t in [pi * i / 8 for i in range(1, 8)]]
        L = [(s * .26, z, s, 0) for s in (-1, 1) for z in [.03 + .042 * i for i in range(12)]] + [(-.26 * math.cos(t), .52 + .30 * math.sin(t), -math.cos(t), math.sin(t)) for t in [pi * (i + .5) / 20 for i in range(20)]]
        for i, (x, z, a, b) in enumerate(L):
            [k.leafy((x, y + R.uniform(-.02, .02), z), .040, 10, ('ivy', 'leafg', 'ivy2')) for y in (-.055, .055)]
            for y in (-.095, .095): (i + (y > 0)) % 2 == 0 and flower_(k, V((x + a * .012 + R.uniform(-.02, .02), y, z + R.uniform(-.015, .015))), .024, ('rose', 'white', 'heart')[i // 2 % 3], -1.57 if y < 0 else 1.57)
props.add_('flowerarch', flowerarch)
def glasshouse(x0, x1, y0, y1, h, rise, seed=2): # slim white bars, many small panes, something green behind them
    q = B(seed); w, d = x1 - x0, y1 - y0; n0 = len(CUR); z0 = .12; T = z0 + h; pick = lambda: q.choice(('pane', 'pane', 'pane2', 'pane', 'pane2', 'pane', 'pane2', 'pane2', 'pane', 'glow')); H = d / 2; cell = .105
    with Fine() as k:
        foot_(k, w, d, z0)
        for s, L in around(k, w, d):
            nx, nz = max(2, round(L / cell)), max(2, round(h / .125)); W, Z = L / nx, h / nz; [k.poly([(-L / 2 + W * i, .004, z0 + Z * j), (-L / 2 + W * (i + 1), .004, z0 + Z * j), (-L / 2 + W * (i + 1), .004, z0 + Z * (j + 1)), (-L / 2 + W * i, .004, z0 + Z * (j + 1))], V((0, 1, 0)), tint(pick(), .015)) for i in range(nx) for j in range(nz)]
            [k.box(-L / 2 + W * i - (.014 if i % 3 == 0 else .005), -L / 2 + W * i + (.014 if i % 3 == 0 else .005), -.004, .020 if i % 3 == 0 else .012, z0, T, 'white', .002) for i in range(nx + 1)]; [k.box(-L / 2, L / 2, -.004, .010, z0 + Z * j - .004, z0 + Z * j + .004, 'white', .001) for j in range(1, nz)]; k.box(-L / 2 - .02, L / 2 + .02, -.01, .028, T - .022, T + .010, 'white', .004); k.box(-L / 2 - .02, L / 2 + .02, -.01, .024, z0, z0 + .022, 'white', .004)
            n = round(L / .055); [k.lathe(-L / 2 + L * (i + .5) / n, .018, [(.006, T + .008), (.010, T + .018), (.004, T + .030), (.0, T + .040)], 'white', 6, smooth=True) for i in range(n)] if s % 2 == 0 else None
            if s % 2: # the pointed end
                m = nx; F_ = lambda u: T + rise * (1 - abs(u) / H); [k.poly([(a, .004, T), (b, .004, T), (b, .004, F_(b)), (a, .004, F_(a))], V((0, 1, 0)), tint(pick(), .015)) for a, b in [(-H + d * i / (2 * m), -H + d * (i + 1) / (2 * m)) for i in range(2 * m)] if a * b >= -1e-9]; [k.box(u - .005, u + .005, 0, .012, T, F_(u), 'white', .001) for u in [-H + d * i / m for i in range(1, m)]]; k.sweep([(-H - .02, T), (0, T + rise + .012), (H + .02, T)], [(-.024, -.01), (-.024, .028), (.004, .028), (.004, -.01)], 'white', tube=True); k.ring(0, T + rise * .42, rise * .16, [(-.006, .010), (-.006, .020), (.006, .020), (.006, .010)], 'white', 16); k.lathe(0, .018, [(.012, T + rise), (.018, T + rise + .03), (.006, T + rise + .045), (.012, T + rise + .06), (.0, T + rise + .11)], 'gold', 8, smooth=True)
        run = math.hypot(H, rise); nx, ny = max(2, round(w / cell)), max(2, round(run / .12))
        for g in (-1, 1):
            ev = V((0, -g * H, rise)).normalized(); up = V((0, g * rise, H)).normalized(); p = V((-w / 2, g * H, T)); ex = V((1, 0, 0)); o = lambda i, j, l=0: p + ex * w * i / nx + ev * run * j / ny + up * l
            [k.poly([o(i, j, .006), o(i + 1, j, .006), o(i + 1, j + 1, .006), o(i, j + 1, .006)], up, tint(pick(), .015)) for i in range(nx) for j in range(ny)]
            for i in range(nx + 1): r = .014 if i % 3 == 0 else .005; k.box(-r, r, 0, run, 0, .022 if i % 3 == 0 else .012, 'white', .002, ax=(ex, ev, up), o=o(i, 0))
            [k.box(0, w, -.004, .004, 0, .011, 'white', .001, ax=(ex, ev, up), o=o(0, j)) for j in range(1, ny)]
        k.box(-w / 2 - .02, w / 2 + .02, -.016, .016, T + rise - .004, T + rise + .026, 'white', .005); n = round(w / .06); [k.lathe(-w / 2 + w * (i + .5) / n, 0, [(.007, T + rise + .024), (.012, T + rise + .038), (.004, T + rise + .052), (.0, T + rise + .070)], 'white', 6, smooth=True) for i in range(n)]
        for i in range(max(3, round(w / .3))): # leaves press against the glass
            x = -w / 2 + .10 + (w - .2) * q.random(); g = q.choice((-1, 1)); k.leafy((x, g * (H + .004), z0 + q.uniform(.06, .2)), .05, 12)
    turn(n0, (x0 + x1) / 2, (y0 + y1) / 2, 0, 0)
friends.glasshouse = glasshouse
def orchidhouse(): # 3 x 2: a palace of glass
    slabs(-.46, 2.46, -.46, -.0, 11, 2, 4); glasshouse(-.36, .5, .16, 1.24, .42, .32, 3); glasshouse(1.5, 2.36, .16, 1.24, .42, .32, 5); X, Y = 1.0, .70; q = B(6); r = .55; n = 24; n0 = len(CUR); e = lambda a, l, z: V((l * math.cos(a), l * math.sin(a), z)); pick = lambda: q.choice(('pane', 'pane', 'pane2', 'pane', 'pane2', 'pane', 'pane2', 'pane2', 'pane', 'glow'))
    with Fine() as k:
        for j in range(3):
            m = 30
            for i in range(m): t = 2 * pi * (i + j % 2 * .5) / m; k.box(-pi * (r + .04) / m + .002, pi * (r + .04) / m - .002, -.05, R.uniform(-.003, .003), j * .045, j * .045 + .043, tint(R.choice(('base', 'base2', 'base3')), .02), .008, ax=(V((-math.sin(t), math.cos(t), 0)), V((math.cos(t), math.sin(t), 0)), V((0, 0, 1))), o=e(t, r + .04, 0))
        k.lathe(0, 0, [(r + .055, .134), (r + .055, .150), (r, .156)], 'white', 32)
        for i in range(n):
            a, b = 2 * pi * i / n, 2 * pi * (i + 1) / n; c = (a + b) / 2; [k.poly([e(a, r, z0), e(b, r, z0), e(b, r, z1), e(a, r, z1)], e(c, 1, 0), tint(pick(), .015)) for z0, z1 in ((.15, .30), (.30, .45), (.45, .60), (.60, .72))]; k.lathe(*e(a, r, 0)[:2], [(.016 if i % 3 == 0 else .007, .15), (.016 if i % 3 == 0 else .007, .73)], 'white', 6, smooth=True); f = lambda t: (r * math.cos(t), .75 + .50 * math.sin(t)); N = 6; T_ = lambda j: j / N * 1.36
            for j in range(N): (r0, h0), (r1, h1) = f(T_(j)), f(T_(j + 1)); g = lambda t, an: V((math.cos(an) * math.cos(t), math.sin(an) * math.cos(t), math.sin(t))); k.poly([e(a, r0, h0), e(b, r0, h0), e(b, r1, h1), e(a, r1, h1)], [g(T_(j), a), g(T_(j), b), g(T_(j + 1), b), g(T_(j + 1), a)], tint(pick(), .015))
            (i % 2 == 0) and pipe(k, [e(a, f(T_(j))[0] + .004, f(T_(j))[1] + .004) for j in range(N + 1)], .012 if i % 4 == 0 else .007, 'white', 5, False)
        [k.lathe(0, 0, [(r, z - .008), (r + .010, z - .004), (r + .010, z + .004), (r, z + .008)], 'white', 32) for z in (.30, .45, .60)]; k.lathe(0, 0, [(r + .004, .710), (r + .040, .722), (r + .046, .745), (r + .030, .760), (r, .764)], 'white', 32); [k.lathe(*e(2 * pi * i / 36, r + .034, 0)[:2], [(.008, .757), (.014, .775), (.005, .792), (.0, .812)], 'white', 6, smooth=True) for i in range(36)]
        [k.lathe(0, 0, [(f(T_(j))[0] + .002, f(T_(j))[1] - .005), (f(T_(j))[0] + .008, f(T_(j))[1]), (f(T_(j))[0] - .002, f(T_(j))[1] + .006)], 'white', 28) for j in (2, 4)]; k.lathe(0, 0, [(.14, 1.225), (.14, 1.25), (.10, 1.262), (.10, 1.35), (.125, 1.36), (.125, 1.375), (.09, 1.41), (.03, 1.44)], 'white', 16); [k.poly([e(t - .16, .102, 1.27), e(t + .16, .102, 1.27), e(t + .16, .102, 1.345), e(t - .16, .102, 1.345)], e(t, 1, 0), 'glow') for t in [pi / 4 * i for i in range(8)]]; k.finial(0, 0, 1.44, 1.1)
        with k.at(0, -r - .030, 0, 0): # a porch of white wood
            for s in (-1, 1): k.box(s * .17 - .018, s * .17 + .018, 0, .16, .0, .50, 'white', .005)
            k.entry(0, .06, .22, .40, 2, False, None, False); k.gable(.42, .17, .155, 'pane', .50); k.sweep([(-.23, .485), (0, .69), (.23, .485)], [(-.026, -.01), (-.026, .18), (.004, .18), (.004, -.01)], 'white', tube=True); k.box(-.20, .20, .13, .175, .485, .515, 'white', .004); k.ring(0, .565, .036, [(-.005, .155), (-.005, .170), (.006, .170), (.006, .155)], 'gold', 14); k.lathe(0, .168, [(.010, .68), (.014, .70), (.0, .76)], 'gold', 8, smooth=True)
        for i in range(14): a = 2.4 * i; k.leafy(e(a, r - .004, .22 + .10 * (i % 3)), .055, 14); (i % 2) and flower_(k, e(a, r + .012, .27 + .10 * (i % 3)), .024, ('lilac', 'bloomy', 'rose', 'white')[i % 4], a)
    turn(n0, X, Y, 0, 0)
    for i, (x, y) in enumerate(((-.26, -.24), (.14, -.24), (1.86, -.24), (2.26, -.24))): # orchids in pots
        n0 = len(CUR); c = ('lilac', 'bloomy', 'rose', 'white')[i]
        with Fine() as k:
            k.lathe(0, 0, [(.070, 0), (.076, .010), (.098, .125), (.112, .130), (.114, .150), (.098, .152), (.096, .138)], 'terra', 18); disc(k, 0, 0, .140, .096, 'soil', 14); [leaf_(k, (0, 0, .14), (math.cos(a), math.sin(a), .35), (0, 0, 1), .15, .045, 'leafg', .25) for a in (0, 1.2, 2.5, 3.7, 5)]
            for a in (.6, 2.7, 4.8): P = [V((0, 0, .14)), V((.05 * math.cos(a), .05 * math.sin(a), .27)), V((.10 * math.cos(a), .10 * math.sin(a), .36)), V((.17 * math.cos(a), .17 * math.sin(a), .37)), V((.21 * math.cos(a), .21 * math.sin(a), .33))]; pipe(k, P, .0045, 'leaf2', 5, False); [flower_(k, P[1].lerp(P[2], .7) + V((0, 0, .02)) if j == 0 else P[1 + j] + V((0, 0, .010)), .034 - j * .004, c, a) for j in range(4)]
        turn(n0, x, y, .03, i * .7)
    lantern(.56, -.36); lantern(1.34, -.36)
def lighthouse(x, y): # stripes of painted boards, a gallery, and the light
    n0 = len(CUR); A = lambda z: .335 - .125 * (z - .2) / 1.5
    with Fine() as k:
        for r in range(5):
            n = 15; a = .425 - r * .008
            for i in range(n): t = 2 * pi * (i + r % 2 * .5) / n; k.box(-pi * a / n + .002, pi * a / n - .002, -.03, R.uniform(-.003, .004), r * .044 + .001, r * .044 + .042, tint(R.choice(('base', 'base2', 'base3', 'stone2')), .02), .009, ax=(V((-math.sin(t), math.cos(t), 0)), V((math.cos(t), math.sin(t), 0)), V((0, 0, 1))), o=(a * math.cos(t), a * math.sin(t), 0), skip=((1, -1),))
        k.lathe(0, 0, [(.40, .20), (.415, .214), (.41, .228), (.33, .234)], 'base3', 28); n = 26; row = .060; rows = 25
        for r in range(rows): # shingles in rows, white and red
            z0, z1 = .20 + row * r, .20 + row * (r + 1); c = ('white', 'heart')[r // 5 % 2]
            for i in range(n):
                t = 2 * pi * (i + r % 2 * .5) / n; h = pi / n * .97; a0, a1 = A(z0) + .010, A(z1) + .002; e = lambda q, l, z: V((l * math.cos(q), l * math.sin(q), z)); cc = tint(c, .022); k.poly([e(t - h, a0, z0), e(t + h, a0, z0), e(t + h, a1, z1 + .004), e(t - h, a1, z1 + .004)], [e(t - h, 1, .1), e(t + h, 1, .1), e(t + h, 1, .1), e(t - h, 1, .1)], cc); k.poly([e(t - h, a0, z0), e(t + h, a0, z0), e(t + h, a0 - .012, z0), e(t - h, a0 - .012, z0)], V((0, 0, -1)), mul(cc, .8))
        for a, z in ((0, .72), (pi / 2, .95), (pi, .72), (0, 1.22), (-pi / 2, 1.22)):
            with k.spin(0, 0, a): k.pane(0, z, .085, .14, A(z) + .008, two=False)
        with k.at(0, 0, 0, 0): k.T.append(k.T[-1] @ sharp.M.Translation((0, A(.2) + .012, 0))); k.entry(0, .215, .17, .32, 3, True, 'teal', True); k.T.pop()
        k.lathe(0, 0, [(.205, 1.60), (.215, 1.63), (.285, 1.69), (.295, 1.70), (.295, 1.722), (.10, 1.724)], 'oakm', 24); [k.box(-.012, .012, .20, .285, 1.62, 1.69, 'oakd', .003, ax=(V((-math.sin(t), math.cos(t), 0)), V((math.cos(t), math.sin(t), 0)), V((0, 0, 1)))) for t in [pi / 6 * i for i in range(12)]]
        [k.lathe(.280 * math.cos(t), .280 * math.sin(t), [(.005, 1.72), (.008, 1.75), (.004, 1.775), (.006, 1.80)], 'white', 5, smooth=True) for t in [2 * pi * i / 20 for i in range(20)]]; pipe(k, [(.280 * math.cos(2 * pi * i / 20), .280 * math.sin(2 * pi * i / 20), 1.805) for i in range(21)], .008, 'white', 5, False)
        k.lathe(0, 0, [(.165, 1.722), (.165, 1.755), (.150, 1.765)], 'iron2', 8, .003); k.lathe(0, 0, [(.135, 1.76), (.135, 1.93)], 'glow', 8, .001); [k.lathe(.142 * math.cos(t), .142 * math.sin(t), [(.007, 1.755), (.007, 1.94)], 'iron', 5, smooth=True) for t in [pi / 4 * i + pi / 8 for i in range(8)]]; [pipe(k, [(.139 * math.cos(pi / 4 * i + pi / 8), .139 * math.sin(pi / 4 * i + pi / 8), 1.845) for i in range(9)], .004, 'iron', 4, False)]
        k.lathe(0, 0, [(.165, 1.925), (.175, 1.935), (.175, 1.950)], 'iron2', 16); old = C['ridge']; C['ridge'] = col('red2'); k.cone(0, 0, 1.945, .205, .22, 'red', .05, 1.0); C['ridge'] = old
    turn(n0, x, y, 0, 0)
def harbour(): # 3 x 2: a lighthouse, a boat house, and boats along the jetty
    deck(-.46, 2.46, -.46, .5, .06, False); block({(1, 1): 2, (2, 1): 1}, 'teal', 9, [((1, 1), 0)], 'sh_red'); deck(.74, 1.26, -1.42, -.46, .06); n0 = len(CUR)
    with Fine() as k: [k.lathe(x, y, [(.034, -.05), (.032, .23), (.026, .24), (.0, .245)], 'timber2', 9) for x, y in ((.73, -1.38), (1.27, -1.38), (.73, -.66), (1.27, -.66))]; [pipe(k, [(.73, -1.38, .20), (.73, -1.2, .13), (.73, -.85, .13), (.73, -.66, .20)], .006, 'sack2', 5)]
    rowboat(.46, -.98, .06, -.1, 'red'); rowboat(1.56, -1.02, -.08, -.1, 'teal'); lighthouse(.02, .98)
    with Fine() as k:
        for a in (1.72, 2.4): k.lathe(a, .26, [(.018, .06), (.015, .60)], 'oakm', 7, smooth=True)
        pipe(k, [(1.70, .26, .575), (2.42, .26, .575)], .011, 'oakm', 7)
        for i in range(6): x = 1.79 + i * .105; pipe(k, [(x, .26, .57), (x, .26, .545)], .002, 'sack2', 3, False); fishy(k, (x, .26, .425), (0, 0, 1), .10, ('fish', 'fish2')[i % 2])
    n0 = len(CUR); barrel(2.3, -.3, 'fish'); barrel(2.14, -.36, 'fish2', .85); crate(1.9, -.3, 'fish', .2); crate(-.3, .1, 'cabbage', .3); sack(-.1, .12, 1, .4); [setattr(o, 'location', Vector(o.location) + Vector((0, 0, .077))) for o in CUR[n0:]]; lantern(.64, -.38); lantern(1.14, -1.32); flag(2.42, -.38, .06, 'teal', .8)
fine.river_['harbour_1'] = (harbour, 3, 2)
_star = friends.startower
def startower(s): # the walls are round, so the windows stand a little further out
    w = friends.window; friends.window = lambda c, a, b, face='y', box_=True: w((c[0], c[1] - (.075 if abs(c[1]) > .6 else .0), c[2]), a, b, face, box_); _star(s); friends.window = w
NEW = dict(millbakery=millbakery, townsquare=townsquare, bakershouse=bakershouse)
for k_, f_ in NEW.items(): fine.recipes_[k_] = (f_, *fine.recipes_[k_][1:])
buildings.SHAPES.update(veg_1=veg1, farm_1=farm1, fishing_1=fishing1, windmill_1=windmill1, sails=sails, lumber_1=lumber1, quarry_1=quarry1, sawmill_1=sawmill1, tavern_1=tavern1, market_1=market1, well_1=well1, garden_1=garden1, bench_1=bench1, bridge=bridge)
fine.FINE[:] = ['bakery_1', 'veg_1', 'farm_1', 'fishing_1', 'windmill_1', 'sails', 'lumber_1', 'quarry_1', 'sawmill_1', 'tavern_1', 'market_1', 'well_1', 'garden_1', 'bench_1', 'bridge']
FRIENDS = {k: v for k, v in friends.FRIENDS.items()}; FRIENDS['barn_1'] = (barn, 2, 2); FRIENDS.update({f'startower_{s}': ((lambda s=s: startower(s)), 3, 3) for s in (1, 2, 3)}); FRIENDS['goldenmill_1'] = (goldenmill, 3, 2); FRIENDS['rosefountain_1'] = (rosefountain, 2, 1); FRIENDS['orchidhouse_1'] = (orchidhouse, 3, 2)
if __name__ == '__main__': fine.make(FRIENDS)
