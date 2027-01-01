# The kingdom in pieces: the parts of houses of any shape (scripts/mason.gd), the canals (scripts/waterways.gd), and the royal decorations.
# python royalparts.py part parts [folder] [names]. The front looks to -y, the middle of the tile is (0, 0), a story starts at z = 0.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import royal; from royal import *; import royal, fine; from sculpt import *; import ornament
_pal = fine._pal; cos, sin = math.cos, math.sin; W = .39; H0, H1, F0 = .54, .45, .1
paint(deepst=('#6F7B86', 'gwall'), deepst2=('#7D8892', 'gwall'), lionst=('#D8CFC0', 'pale2'), lionst2=('#BDB1A0', 'pale2'), steel=('#AEB9C6', 'steel'), steel2=('#8390A0', 'steel2'), ropec=('#D9BE8A', 'sack2'), hullb=('#3E66A8', 'hullb'), hullg=('#E8B23C', 'gold'), waterc=('#7CC4D8', 'water'))
def front(f): # drawn on the wall that looks to the front
    def g():
        with Fine() as k:
            with k.at(0, -W, 0, 0): f(k)
    return g
def flat(f):
    def g():
        with Fine() as k: f(k)
    return g
def stretch(k, x, y=1, z=1): k.T.append(k.T[-1] @ M.Diagonal((x, y, z, 1)))
def clip(k, co, no): # takes away everything on the side the arrow points to
    co, no = V(co), V(no); v, n, c, ao, f, m = k.v, k.n, k.c, k.k, k.f, k.m; k.v, k.n, k.c, k.k, k.f, k.m = [], [], [], [], [], []
    for g, mt in zip(f, m):
        out_ = []; d = [(v[i] - co).dot(no) for i in g]
        for j in range(len(g)):
            a, b = g[j - 1], g[j]; da, db = d[j - 1], d[j]
            if (da <= 0) != (db <= 0): t = da / (da - db); out_.append((v[a].lerp(v[b], t), n[a].lerp(n[b], t), Q((x + (y - x) * t for x, y in zip(c[a], c[b])), c[a].name), ao[a] + (ao[b] - ao[a]) * t))
            if db <= 0: out_.append((v[b], n[b], c[b], ao[b]))
        if len(out_) > 2: o = len(k.v); [(k.v.append(p), k.n.append(q), k.c.append(r), k.k.append(s)) for p, q, r, s in out_]; k.f.append(tuple(range(o, o + len(out_)))); k.m.append(mt)
P = {}
# ---------------------------------------------------------------- walls
def wall_part(h, low):
    def f(k): K['wall'](k, -.5, .5, 0, h, 0, 'wall'); k.course(-.5, .5, h - .020, 0, .024, .013); (k.shift(0, 0, -F0), k.plinth(-.5, .5, .115, 0, .034), k.T.pop()) if low else k.course(-.5, .5, .004, 0, .034, .022)
    return front(f)
def corner_part(h, low): return flat(lambda k: (pier_(k, W - .006, -W + .006, -F0 if low else 0, h, .088, low), k.lathe(W - .006, -W + .006, [(.043, h - .030), (.056, h - .016), (.056, h + .010), (.043, h + .026)], 'pale', 4, .004)))
def some(k, n, h, seed): # a few blocks that stand out by a hair, never one on top of another
    R.seed(seed); used = []; o = k.ao; k.ao = .15
    for _ in range(40):
        u, z = R.uniform(-.34, .22), .012 + .042 * R.randint(0, int((h - .12) / .042)); n_ = len(used)
        if n_ >= n: break
        if any(abs(u - a) < .20 and abs(z - b) < .135 for a, b in used): continue
        used.append((u, z)); k.stones(u, z, 0, -.36, .36, h)
    k.ao = o
def ground(i):
    def f(k):
        z = .045; some(k, 4, H0, i)
        if i == 1: k.window(0, z, .16, .29, hood=True, flowers=True); k.vine(.28, -F0, H0 - .08)
        elif i == 2: k.window(-.10, z, .15, .28, hood=True, flowers=True); k.banner(.17, H0 - .07, .085, .27)
        elif i == 3: k.window(0, z, .17, .30, hood=True, flowers=True)
        elif i == 4: [k.window(s * .135, z, .125, .27, flowers=True) for s in (-1, 1)]
        elif i == 5: k.bay_window(0, -.055, .25, .33, .080)
        elif i == 6: k.window(0, z, .15, .28, hood=True, flowers=True); [k.tree(s * .26, .075, -F0, .055, .15) for s in (-1, 1)]
    return front(f)
def upper(i):
    def f(k):
        g = .105; some(k, 3, H1, i + 20)
        if i == 1: [k.window(s * .125, g, .125, .26, flowers=True) for s in (-1, 1)]
        elif i == 2: k.balcony(0, .055, .30, .110); k.window(0, .058, .15, .31, sill=False, hood=True)
        elif i == 3: k.window(0, g, .15, .26, flowers=True, hood=True); [k.banner(s * .205, H1 - .075, .075, .24) for s in (-1, 1)]
        elif i == 4: k.window(0, g, .17, .27, flowers=True)
        elif i == 5: k.window(0, g, .15, .26, hood=True); k.vine(.24, -.04, H1 - .10)
    return front(f)
def door_(k): k.entry(0, 0, .185, .345); k.leafy((-.245, .055, -.05), .05, 40); [k.ball(-.245 + R.uniform(-.04, .04), .10, -.03 + R.uniform(-.02, .03), .011, 'rose', 6) for _ in range(6)]; k.window(-.27, .03, .055, .17, two=False, sill=False)
ARCH = [lambda k, w, h, n: k.arch(w, h, n)] # the empire has round ones
def gate(h): # one block wide, open below; the street goes through
    def f(k):
        w, t = .70, h - .09; A = ARCH[0](k, w, t, 9); n = len(A)
        with k.at(0, -W - .02, 0, 0):
            for g in (-1, 1): m = 8; [k.poly([(g * .5, 0, A[1][1] * j / m), (g * w / 2, 0, A[1][1] * j / m), (g * w / 2, 0, A[1][1] * (j + 1) / m), (g * .5, 0, A[1][1] * (j + 1) / m)], V((0, 1, 0)), 'wall') for j in range(m)]; k.poly([(g * .5, 0, A[1][1]), (g * w / 2, 0, A[1][1]), (g * w / 2, 0, h), (g * .5, 0, h)], V((0, 1, 0)), 'wall')
            for (xa, za), (xb, zb) in zip(A[1:-1], A[2:-1]): k.poly([(xa, 0, za), (xb, 0, zb), (xb, 0, h), (xa, 0, h)], V((0, 1, 0)), 'wall')
            for (xa, za), (xb, zb) in zip(A, A[1:]): q = V((zb - za, 0, xa - xb)); q = q if q.dot(V((-(xa + xb), 0, -max(0, za + zb - A[1][1])))) > 0 else -q; [k.poly([(xa, -.14 * j / 2, za), (xb, -.14 * j / 2, zb), (xb, -.14 * (j + 1) / 2, zb), (xa, -.14 * (j + 1) / 2, za)], q, 'wall3') for j in range(2)]
            k.sweep(A, [(-.012, -.04), (-.012, .016), (.004, .030), (.022, .032), (.026, .044), (.052, .046), (.062, .034), (.062, -.004)], 'pale'); k.course(-.5, .5, h - .020, 0, .03, .018); [k.box(g * .435 - .05, g * .435 + .05, -.02, .05, 0, .10, 'base', .008) for g in (-1, 1)]
            k.sweep([(-.030, t - .045), (-.042, t + .060), (.042, t + .060), (.030, t - .045)], [(0, .03), (0, .062), (-.030, .062), (-.030, .03)], 'pale2') if 0 else k.box(-.036, .036, .02, .066, t - .035, t + .070, 'pale2', .010); k.rosette(0, t + .020, .022, .0665, 4)
    return flat(f)
# ---------------------------------------------------------------- roofs. Tiles for half a block: x is -.25 .. .25 along the eaves, z goes 0 (eaves) .. 1 up the slope, -y looks out of the roof
SLOPE = [.72]
def tiles(cut):
    def f(k):
        L = SLOPE[0]; k.T.append(k.T[-1] @ M(((1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 1 / L, 0), (0, 0, 0, 1)))); roof_field(k, L); k.T.pop()
        clip(k, (0, 0, 1), (0, 0, 1)); clip(k, (.25, 0, 0), (1, 0, 0)); clip(k, (-.25, 0, 0), (-1, 0, 0))
        if cut: n = {'a': (-1, 1), 'b': (1, 1), 'c': (1, -1), 'd': (-1, -1)}[cut]; clip(k, (0, 0, .5), (n[0] * 2, 0, n[1])) # away with: a high left, b high right, c low right, d low left
    return flat(f)
def roof_field(k, L):
    o = k.ao; k.ao = .4; k.poly([(-.25, 0, 0), (.25, 0, 0), (.25, 0, L), (-.25, 0, L)], V((0, -1, 0)), mul(col('roof'), .86)); rows, m = 6, 4; tl, tw = L / rows, .5 / m
    for r in range(rows):
        for j in range(m + r % 2): x = -.25 + tw * (j + (.5 if r % 2 == 0 else 0)); s = k.slate('roof'); k.tile(V((x, -.006, tl * r - .006)), V((1, 0, 0)), V((0, .022, 1)).normalized(), tw * .975, tl * 1.40, s)
    k.ao = o
def ridge_(k): stretch(k, 2); k.ridge((-.25, 0, .020), (.25, 0, .020), .024, 'roof2'); k.T.pop()
def cope_(k): stretch(k, 2); k.sweep([(-.25, 0), (.25, 0)], [(-.030, -.050), (-.030, .040), (-.024, .046), (.030, .046), (.036, .036), (.050, .030), (.050, -.034), (.036, -.040), (.030, -.050)], 'pale', tube=True); k.T.pop()
def eave_(k): stretch(k, 2); k.sweep([(-.25, 0), (.25, 0)], [(-.018, -.02), (-.018, .012), (.0, .026), (.018, .026), (.022, .018), (.022, -.02)], 'pale'); k.T.pop()
def dormer(k):
    with k.at(0, -.26, 0, 0): k.attic(0, .16, .20, .15, .13, .40, 'roof')
def turret_(k):
    with roofed('roof'): k.turret(0, 0, 0, .50, .104, .50, off=.35, hang=.24)
# ---------------------------------------------------------------- floors in the air, stairs
def rail(k):
    with k.at(0, -.47, 0, 0): k.box(-.5, .5, -.026, .026, 0, .045, 'pale2', .005); k.rail(-.455, .455, 0, .040, .20)
    k.lathe(-.5, -.47, [(.045, 0), (.045, .05), (.036, .064), (.036, .270), (.047, .285), (.047, .305), (.026, .318)], 'pale', 4, .004); k.ball(-.5, -.47, .345, .032, 'gold', 9)
def lip(k):
    with k.at(0, -.455, 0, 0):
        k.sweep([(-.5, 0), (.5, 0)], [(-.13, -.02), (-.13, .030), (-.10, .046), (-.07, .050), (-.055, .070), (-.012, .076), (.0, .066), (.0, -.05)], 'pale'); K['wall'](k, -.5, .5, -.25, -.12, .010, 'wall'); k.course(-.5, .5, -.245, .01, .022, .014)
        for i in range(5): u = -.4 + i * .2; k.sweep([(u + x, -.215 + y) for x, y in k.arch(.13, .095, 4)], [(0, .008), (0, .030), (.018, .034), (.030, .030), (.030, .008)], 'pale2')
def post(k): stretch(k, 1, 1, 1); k.lathe(0, 0, [(.100, 0), (.100, 1)], 'pale2', 8, .008); [k.lathe(.112 * cos(a), .112 * sin(a), [(.026, 0), (.026, 1)], 'pale', 8, smooth=True) for a in [pi / 4 + i * pi / 2 for i in range(4)]]; k.T.pop()
def capital(k): k.lathe(0, 0, [(.128, -.31), (.150, -.298), (.150, -.278), (.132, -.264), (.140, -.20), (.190, -.13), (.215, -.115), (.215, -.02), (.205, .0)], 'pale', 8, .006); [k.leafy((.165 * cos(a), .165 * sin(a), -.175), .045, 10, ('pale2', 'pale')) for a in [i * pi / 4 for i in range(8)]]
def base(k): k.lathe(0, 0, [(.205, 0), (.205, .070), (.190, .085), (.165, .092), (.172, .115), (.165, .135), (.135, .150), (.120, .165)], 'pale', 8, .006)
def step(k): k.box(-.37, .37, -.5, .5, 0, .96, 'pale2', 0); k.box(-.385, .385, -.53, .5, .93, 1.0, 'pale', .010)
def cheek(k): k.box(-.045, .045, -.5, .5, 0, .96, 'wall', 0); k.box(-.062, .062, -.5, .5, .95, 1.03, 'pale', .010)
P.update(wall_1=wall_part(H0, True), wall_2=wall_part(H1, False), corner_1=corner_part(H0, True), corner_2=corner_part(H1, False), door=front(door_), gate_1=gate(F0 + H0), gate_2=gate(F0 + H0 + H1), gate_3=gate(F0 + H0 + 2 * H1), tiles=tiles(''), tiles_a=tiles('a'), tiles_b=tiles('b'), tiles_c=tiles('c'), tiles_d=tiles('d'),
    pave=flat(lambda k: [k.box(x - .1225, x + .1225, y - .1225, y + .1225, 0, .045, tint(m, .01), .008, skip=((2, -1),)) for x, y, m in ((-.125, -.125, 'pave'), (.125, -.125, 'pave3'), (-.125, .125, 'pave2'), (.125, .125, 'pave'))]), ridge=flat(ridge_), cope=flat(cope_), eave=flat(eave_), rose=flat(lambda k: [k.at(0, 0, 0, 0), k.rosette(0, 0, .095, 0, 8), k.T.pop()]), lancet=flat(lambda k: [k.at(0, 0, 0, 0), k.window(0, 0, .10, .22, 0, two=False), k.T.pop()]),
    dormer=flat(dormer), turret=flat(turret_), finial=flat(lambda k: k.finial(0, 0, .02, 1.4)), pinnacle=flat(lambda k: tip(k, 0, 0, 0, .088, .25, 'roof', down=.12)), chimney=flat(lambda k: k.stack(0, 0, -.25, .42, .125, 2)), mast=lambda: flag(0, 0, 0, 'gold', .34), rail=flat(rail), lip=flat(lip), post=flat(post), capital=flat(capital), base=flat(base), step=flat(step), cheek=flat(cheek), spire=lambda: pyramid((0, 0), 0, .33, .42, 'roof'))
P.update({f'ground_{i}': ground(i) for i in range(1, 7)}); P.update({f'upper_{i}': upper(i) for i in range(1, 6)})
P = {'m_' + k: f for k, f in P.items()}
# ---------------------------------------------------------------- canals: one side of a tile each, written as if it were the front
def ashlar(k, u0, u1, z0, z1, n, rows, d=.0, c=('wall', 'wall2', 'wall3'), back=.05): # cut blocks that lie in the wall
    h = (z1 - z0) / rows
    for r in range(rows):
        x = u0; L = (u1 - u0) / n
        for i in range(n + r % 2): a, b = max(u0, u0 + L * (i - r % 2 * .5)), min(u1, u0 + L * (i + 1 - r % 2 * .5)); k.box(a + .0015, b - .0015, -back, d + R.uniform(-.002, .003), z0 + h * r + .001, z0 + h * (r + 1) - .001, tint(R.choice(c), .015), .006, skip=((1, -1),))
def side(k, top_): # it looks into the water: up to the north, where the tile's middle is
    with k.at(0, -.39, 0, 2): k.box(-.5, .5, -.06, -.004, -.37, top_, 'deepst', 0, skip=((1, -1),)); ashlar(k, -.5, .5, -.17, top_, 5, 2); ashlar(k, -.5, .5, -.37, -.17, 4, 2, .006, ('deepst', 'deepst2')); k.course(-.5, .5, -.168, 0, .022, .012, 'pale2')
def copes(k, z0, z1, n, y0, y1, c=('pale', 'pale2')): [k.box(-.5 + i / n + .0015, -.5 + (i + 1) / n - .0015, y0, y1, z0, z1, tint(c[i % len(c)], .008), .012, skip=((2, -1),)) for i in range(n)]
def low_(): # nothing beside it: a low edge, and the grass grows over it
    r = B(4)
    with Fine() as k: side(k, -.03); copes(k, -.03, .036, 4, -.505, -.365); [k.leafy((x, -.515, .012), .040, 14, ('leaf', 'leafg', 'moss2')) for x in (-.32, .10, .40)]
    [tuft(-.42 + i * .17 + r.uniform(-.04, .04), -.525) for i in range(6) if i % 2 == 0]
def quay_(): # a building beside it: a real quay with steps down to the water, posts and a rope
    with Fine() as k:
        side(k, -.03); copes(k, -.03, .055, 3, -.515, -.345, ('pale', 'pale2')); [k.box(-.40, -.14, -.37, -.30 + i * .055, -.10 - i * .055, .018 - i * .055, ('pale2', 'pale')[i % 2], .007) for i in range(3)]
        for x in (.40,): k.lathe(x, -.415, [(.036, .05), (.036, .075), (.028, .085), (.026, .150), (.040, .162), (.040, .182), (.022, .196), (.0, .198)], 'iron', 12)
        k.ring_flat(.40, -.415, .110, .032, .008, 'ropec')
        with k.at(.21, -.39, 0, 2): k.ring(0, -.10, .030, [(-.005, .006), (-.005, .014), (.004, .014), (.004, .006)], 'iron', 14)
def ring_flat(s, x, y, z, r, t, c, n=14): # a coil that lies round a post
    P_ = [(x + r * cos(2 * pi * i / n), y + r * sin(2 * pi * i / n), z + .004 * sin(i)) for i in range(n + 1)]; s.pipe(P_, t, c, 6, False)
Fine.ring_flat = ring_flat
def crail_(k): # a street beside it: a railing, so nobody falls in
    side(k, -.03); copes(k, -.03, .040, 4, -.505, -.365)
    with k.at(0, -.44, 0, 0): k.rail(-.5, .5, 0, .040, .20)
def cwall_(k): side(k, -.03); copes(k, -.03, .012, 4, -.505, -.365, ('pale2',))
def cpost_(k): k.lathe(.435, -.435, [(.072, -.37), (.072, -.10), (.082, -.085), (.082, .075), (.066, .090), (.066, .110), (.050, .118)], 'pale', 4, .008); k.ball(.435, -.435, .150, .040, 'pale', 12); k.lathe(.435, -.435, [(.030, .112), (.022, .122), (.026, .130)], 'pale2', 12)
def inner_(k): k.lathe(.44, -.44, [(.060, -.37), (.060, -.02)], 'wall', 4, .006); k.lathe(.44, -.44, [(.068, -.03), (.070, .034), (.060, .040), (.0, .040)], 'pale', 4, .006)
def spring_(): # here the water comes from: a gothic wall with a lion's round mouth. The water itself falls in the game
    with Fine() as k:
        for a, q in ((-.33, 2), (-.47, 0)):
            with k.at(0, a, 0, q):
                k.wall(-.37, .37, -.04, .42, 0, 'cream'); k.gable(.74, .40, 0, 'cream', .42); k.course(-.37, .37, .42, 0, .034, .022); k.coping(.80, .44, .40, -.09 if q == 2 else -.05, .030, .046, foot=True, crockets=3)
                if q == 0: k.rosette(0, .56, .075, 0, 6); k.window(0, .10, .15, .27, hood=True)
                else:
                    A = [(x, .02 + z) for x, z in ARCH[0](k, .32, .42, 8)]; k.poly([(x, .004, z) for x, z in A], V((0, 1, 0)), 'wall3'); k.sweep(A, [(-.001, .0), (-.001, .020), (.012, .026), (.014, .040), (.036, .042), (.046, .030), (.046, -.002)], 'pale'); k.rosette(0, .56, .060, 0, 6); [k.banner(g * .265, .36, .075, .22) for g in (-1, 1)]
        [k.box(g * .37 - .001, g * .37 + .001, -.47, -.33, -.04, .42, 'wall', 0) for g in (-1, 1)]; [tip(k, g * .37, -.40, .45, .10, .22, 'crest', down=.48) for g in (-1, 1)]; k.finial(0, -.40, .87, 1.5); [k.box(g * .27 - .05, g * .27 + .05, -.35, -.13, -.02, .065, 'pale', .010) for g in (-1, 1)]
        for i in range(12): a = i * pi / 6; k.body([('e', (cos(a) * .088, -.300, .29 + sin(a) * .088), (.030, .020, .030), 'gold')], .008, 2, 120) if 0 else k.ball(cos(a) * .088, -.304, .29 + sin(a) * .088, .029, 'gold' if i % 2 else 'gold2', 8)
        k.body([('e', (0, -.300, .29), (.080, .040, .080), 'gold'), ('e', (0, -.262, .275), (.040, .034, .030), 'gold'), ('e', (-.036, -.275, .320), (.020, .018, .014), 'gold'), ('e', (.036, -.275, .320), (.020, .018, .014), 'gold'), ('e', (-.055, -.290, .358), (.018, .014, .018), 'gold'), ('e', (.055, -.290, .358), (.018, .014, .018), 'gold')], .006, 3, 900); [k.ball(g * .034, -.258, .310, .008, 'iron', 6) for g in (-1, 1)]
        with k.at(0, -.236, 0, 2): k.poly([(.026 * cos(t), .0, .262 + .016 * sin(t)) for t in [i * pi / 5 for i in range(10)]], V((0, 1, 0)), 'iron')
def hump(x): return .12 * (1 + cos(2 * pi * x))
def under(x): return -.12 + .27 * math.sqrt(max(0, 1 - (x / .365) ** 2)) if abs(x) < .365 else -.37
def arch_bridge(k): # the street runs from left to right, the boats go through below
    n = 24; xs = sorted(set([-.5 + i / n for i in range(n + 1)] + [-.365, .365] + [.365 * cos(t * pi / 16) for t in range(1, 16)]))
    for a, b in zip(xs, xs[1:]):
        if b - a < 1e-5: continue
        m = (a + b) / 2; ua, ub = (under(a), under(b)) if abs(m) < .365 else (-.37, -.37)
        for y, g in ((-.5, -1), (.5, 1)): h = 3; [k.poly([(a, y, ua + (hump(a) - .02 - ua) * j / h), (b, y, ub + (hump(b) - .02 - ub) * j / h), (b, y, ub + (hump(b) - .02 - ub) * (j + 1) / h), (a, y, ua + (hump(a) - .02 - ua) * (j + 1) / h)], V((0, g, 0)), 'wall') for j in range(h)]
        if abs(m) < .365: [k.poly([(a, -.5 + j / 6, ua), (b, -.5 + j / 6, ub), (b, -.5 + (j + 1) / 6, ub), (a, -.5 + (j + 1) / 6, ua)], V((-m, 0, -max(.05, ua + .12))), tint('wall3', .01)) for j in range(6)]
    [k.poly([(g * .365, -.5, -.37), (g * .365, .5, -.37), (g * .365, .5, -.12), (g * .365, -.5, -.12)], V((-g, 0, 0)), 'deepst') for g in (-1, 1)]; [k.poly([(a, -.5, hump(a) - .004), (b, -.5, hump(b) - .004), (b, .5, hump(b) - .004), (a, .5, hump(a) - .004)], V((-(hump(b) - hump(a)), 0, b - a)), 'base2') for a, b in zip(xs, xs[1:]) if b - a > 1e-5]
    r = B(6); m = 10
    for i in range(m):
        a, b = -.5 + i / m, -.5 + (i + 1) / m; o = (i % 2) * .5
        for j in range(5): y0, y1 = max(-.5, -.5 + (j - o) / 4) + .002, min(.5, -.5 + (j + 1 - o) / 4) - .002; y1 - y0 > .02 and k.poly([(a + .003, y0, hump(a) + .008), (b - .003, y0, hump(b) + .008), (b - .003, y1, hump(b) + .008), (a + .003, y1, hump(a) + .008)], V((-(hump(b) - hump(a)), 0, b - a)), tint(r.choice(('pave', 'pave2', 'pave3')), .012))
def parapet(k): # only where the bridge ends, on the front side
    n = 16; X = [-.5 + i / n for i in range(n + 1)]
    with k.at(0, -.46, 0, 0):
        k.sweep([(x, hump(x)) for x in X], [(-.03, -.03), (-.03, .056), (.012, .060), (.024, .048), (.024, -.034)], 'pale'); k.sweep([(x, hump(x) + .150) for x in X], [(-.016, -.032), (-.016, .036), (.004, .042), (.016, .032), (.016, -.028), (.004, -.040)], 'pale', tube=True)
        for i in range(18):
            x = -.40 + .80 * (i + .5) / 18; z = hump(x); k.lathe(x, 0, [(.012, z + .02), (.0065, z + .040), (.011, z + .075), (.006, z + .108), (.011, z + .138)], 'pale2', 8, smooth=True)
        for x in (-.45, .45): z = hump(x); k.lathe(x, 0, [(.056, -.10), (.056, z + .06), (.046, z + .074), (.046, z + .170), (.060, z + .186), (.060, z + .206), (.030, z + .222)], 'pale', 4, .005); k.ball(x, 0, z + .258, .040, 'gold', 11)
        A = [(.365 * cos(pi * a / 20), -.12 + .27 * sin(pi * a / 20)) for a in range(21)][::-1]; k.sweep([(-.365, -.37)] + A + [(.365, -.37)], [(-.004, .0), (-.004, .048), (.010, .056), (.040, .056), (.050, .046), (.050, .036)], 'pale'); k.box(-.030, .030, .040, .072, .135, .225, 'pale2', .008)
def punt(i): # long and narrow, planks that overlap, with a golden tip
    def f():
        with Fine() as k:
            n = 14; rows = 4
            def S(t, j): w = .118 * (1 - abs(t) ** 2.6) + .010; up = .055 + .11 * abs(t) ** 3; q = j / rows; return V((w * (.58 + .42 * q ** .7), t * (.31 + .055 * q), -.035 + .05 * abs(t) ** 3 + (up + .035 - .05 * abs(t) ** 3) * q))
            for g in (-1, 1):
                for j in range(rows):
                    for a in range(n):
                        t0, t1 = a / n * 2 - 1, (a + 1) / n * 2 - 1; q = [S(t0, j), S(t1, j), S(t1, j + 1), S(t0, j + 1)]; q = [V((g * (p.x + (.004 if e < 2 else 0)), p.y, p.z)) for e, p in enumerate(q)]; k.poly(q, V((g, (t0 + t1) * .7, -.2)), tint('hullb' if j < 3 else 'hullg', .015)); k.poly([p - V((g * .008, 0, 0)) for p in q], V((-g, 0, .3)), 'oakm')
            for a in range(n): t0, t1 = a / n * 2 - 1, (a + 1) / n * 2 - 1; p, q = S(t0, 0), S(t1, 0); k.poly([(-p.x, p.y, p.z), (p.x, p.y, p.z), (q.x, q.y, q.z), (-q.x, q.y, q.z)], V((0, 0, -1)), 'hullb'); p, q = S(t0, 1), S(t1, 1); k.poly([(-p.x, p.y, p.z), (p.x, p.y, p.z), (q.x, q.y, q.z), (-q.x, q.y, q.z)], V((0, 0, 1)), tint('oakl', .02))
            [k.pipe([S(t / 9, rows) * 1 if g > 0 else V((-S(t / 9, rows).x, S(t / 9, rows).y, S(t / 9, rows).z)) for t in range(-9, 10)], .007, 'oakd', 6) for g in (-1, 1)]; [k.box(-.10, .10, y - .018, y + .018, .036, .048, 'oakl', .003) for y in (-.12, .10)]
            for g in (-1, 1): p = S(g, rows); k.pipe([(0, p.y - g * .01, p.z - .05), (0, p.y + g * .012, p.z), (0, p.y + g * .020, p.z + .045), (0, p.y + g * .008, p.z + .075)], [.012, .013, .010, .012], 'gold', 8); k.ball(0, p.y + g * .004, p.z + .083, .014, 'gold', 8)
            k.pipe([(.12, .30, -.02), (.12, .10, .46)], .006, 'oakm', 6)
        m = len(CUR); buildings.villager(*(('sh_blue', 'skin2', 'hair3', 1), ('white', 'skin', 'hair', 1))[i]); turn(m, 0, .20, .02, 0); m = len(CUR)
        if i: crate(0, -.03, 'carrot'); crate(0, -.19, 'cabbage', .3); turn(m, 0, 0, .015, 0)
        else: buildings.villager('sh_plum', 'skin', 'hair2', 3); turn(m, 0, -.10, .02, 0)
    return f
def dock(): # 1 x 1: where a street and a canal meet
    paved(-.5, .5, -.5, .5, 5, 5, 3); n0 = len(CUR)
    with Fine() as k: open_roof_(k, .68, .48, .58, .27, 'blue')
    turn(n0, 0, .12, 0, 0); crate(-.24, .22, 'carrot'); crate(-.05, .27, 'bread', .3); barrel(.20, .24, 'mead'); sack(.26, .02, .9, .4); lantern(.40, -.38)
    with Fine() as k: # a crane with a crate on its hook
        k.lathe(-.38, -.36, [(.050, 0), (.050, .05), (.028, .065), (.024, .70), (.034, .72), (.0, .75)], 'oakd', 8, .004); k.box(-.40, -.08, -.376, -.344, .66, .695, 'oakm', .005)
        with wood(), k.at(-.38, -.36, 0, 0): k.bent((.01, .48), (.17, .665), -.03, .026, .012)
        k.ring_flat(-.38, -.36, .30, .034, .009, 'ropec'); k.pipe([(-.12, -.36, .66), (-.12, -.36, .47)], .004, 'ropec', 5); k.ball(-.12, -.36, .645, .018, 'iron', 8); [k.pipe([(-.12, -.36, .47), (-.12 + a * .06, -.36 + b * .05, .40)], .003, 'ropec', 4) for a in (-1, 1) for b in (-1, 1)]
    n0 = len(CUR); crate(0, 0, 'bread', .1); turn(n0, -.12, -.36, .26, 0); flag(.34, .12, .94, 'gold', .2)
P.update(canal_low=low_, canal_quay=quay_, canal_rail=flat(crail_), canal_wall=flat(cwall_), canal_post=flat(cpost_), canal_inner=flat(inner_), canal_spring=spring_, canal_bridge=flat(arch_bridge), canal_para=flat(parapet), canal_boat_0=punt(0), canal_boat_1=punt(1), dock_1=dock)
if __name__ == '__main__':
    for d in (fine.recipes_, fine.river_): d.clear()
    fine.FINE[:] = []; homes.SHAPES.clear(); fine.GROUND[0] = False; fine.make({k: (f, 1, 1) for k, f in P.items()})
