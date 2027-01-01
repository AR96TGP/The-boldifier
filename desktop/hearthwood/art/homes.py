# The homes that grow together: one to four houses in any shape, one to four stories, seen from all sides. python homes.py [part parts]
# Walls, windows and roofs follow a few rules, so nobody has to model 44 homes by hand.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from buildings import *; import kit
PAL.update(roof='#D9735A', roof2='#CB6450', roof3='#E58A6C', roof4='#C75B49', trim='#5FA6A3', ivy='#7DA957', ivy2='#94BD63', pot='#C97B52')
D = [(0, -1), (1, 0), (0, 1), (-1, 0)]   # front, right, back, left
SHAPES = dict(one=[(0, 0)], two=[(0, 0), (1, 0)], line=[(0, 0), (1, 0), (2, 0)], corner=[(0, 0), (1, 0), (0, 1)],
    long=[(0, 0), (1, 0), (2, 0), (3, 0)], manor=[(0, 0), (1, 0), (0, 1), (1, 1)], wing=[(0, 0), (1, 0), (2, 0), (1, 1)], ell=[(0, 0), (1, 0), (2, 0), (0, 1)], ell2=[(0, 0), (1, 0), (2, 0), (2, 1)], zig=[(0, 0), (1, 0), (1, 1), (2, 1)], zag=[(1, 0), (2, 0), (0, 1), (1, 1)])
SMOKE = []
H0, H1, FOOT = .54, .45, .1
def tile(c, s, m, rot):
    x, y, z, e = s[0] / 2, s[1] / 2, s[2] / 2, .016; v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x + e, -y + e, z), (x - e, -y + e, z), (x - e, y - e, z), (-x + e, y - e, z)]
    return put(mesh(v, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), m, c, rot)
def add(a, b): return (a[0] + b[0], a[1] + b[1])
def turned(cells, k):
    for _ in range(k): cells = [(-y, x) for x, y in cells]
    mx, my = min(x for x, _ in cells), min(y for _, y in cells); return [(x - mx, y - my) for x, y in cells]
def near(c, S): return [add(c, d) for d in D if add(c, d) in S]
def heart(S):  # the house in the middle of it all: it gets the front door, and later the tower
    return max(S, key=lambda c: (len(near(c, S)), -c[1], -abs(c[0] - 1.2)))
def heights(S, n):  # who is how high: the shape of the base decides it, never the player
    H = {c: n for c in S}; a = heart(S); far = max(S, key=lambda c: (abs(c[0] - a[0]) + abs(c[1] - a[1]), c[0], c[1]))
    if n >= 3 and len(S) >= 3 and len(near(far, S)) == 1: H[far] = 2
    if n == 4 and len(S) > 1: H = {c: (4 if c == a else min(h, 3)) for c, h in H.items()}
    return H
def top(l): return FOOT + H0 + H1 * (l - 1)      # how high the walls of story l reach
def out(l): return .39 + .016 * (l - 1)          # each story leans out a little over the one below
def reach(c, k, s, S, w):  # how far a wall goes to its side: to a corner, on to the next house, or into an inner corner
    n = add(c, tuple(s * v for v in D[(k + 1) % 4]))
    return w if n not in S else (1 - w if add(n, D[k]) in S else .5)
def shutters(y, z, w, h, m):  # three boards, two battens and iron hinges on each side
    for s in (-1, 1):
        x = s * (w / 2 + .076); H_ = h * .92; [brick((x + (i - 1) * .0205, y - .012, z + H_ / 2 - .006), (.0195, H_ - (.012 if i == 1 + s else 0), .018), m, (math.pi / 2, 0, 0), .003, .001) for i in range(3)]
        for q in (.2, .78): brick((x, y - .024, z + H_ * q), (.056, .018, .010), m, (math.pi / 2, 0, 0), .002, .001); brick((x - s * .022, y - .031, z + H_ * q), (.026, .008, .005), 'iron', (math.pi / 2, 0, 0), .001, 0)
def ivy(y, z0, h, x0, r):  # a stem that climbs, and leaves that hang from it
    p = [(x0 + math.sin(i * 1.3 + x0 * 9) * .035, y - .008, z0 - .05 + (h + .08) * i / 5) for i in range(6)]
    for a, b in zip(p, p[1:]): d = Vector(b) - Vector(a); o = cyl((Vector(a) + Vector(b)) / 2, .008, d.length + .01, 'timber2', bevel=0, n=4); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    leaves([((x0 + F.gauss(0, .055) * (1.15 - i / 70) + math.sin(i / 11 * 1.3 + x0 * 9) * .03, y - F.uniform(.008, .034), z0 + (h + .05) * i / 58), (F.uniform(-.5, .5), -1, F.uniform(0, .6))) for i in range(58)], ('ivy', 'ivy2', 'leafg'), .024)
def bare(x, z, y, k=6):  # here the plaster came off, and you see the bricks
    for i in range(k): r_ = (0, 0, 0, 1, 1, 2)[i]; brick((x + ((i % 3) - 1 + (r_ % 2) * .5) * .058 + (r_ == 2) * .02, y - .001, z + r_ * .030), (.053, .025, .012), F.choice(('brick', 'brick', 'brick2')), (math.pi / 2, 0, 0), .004, .002)
def hood(y):  # a little roof over the front door, on two brackets
    for s in (-1, 1):
        beam((s * .145, y - .055, .455), (.026, .11, .026), 'timber2', e=.005); beam((s * .145, y - .045, .425), (.022, .022, .10), 'timber2', (.75, 0, 0), .005)
        for i in range(2):
            for j in range(3): n0 = len(CUR); shingle((-.055 + j * .055, s * (.128 - i * .066), .474 + i * .046), (.054, .098, .020), 'roof' + F.choice(['', '2', '3']), (-s * .62, 0, 0), s); turn(n0, 0, y - .075, 0, math.pi / 2)
    n0 = len(CUR); ridge(.17, .556, ('roof2', 'roof3'), 0, 0, .026); turn(n0, 0, y - .075, 0, math.pi / 2); brick((0, y - .150, .485), (.20, .05, .012), 'cream', (math.pi / 2, 0, 0), .06, 0)
def wall(c, k, l, S, H, r, door, trim):
    w = out(l); z0 = FOOT if l == 1 else top(l - 1); h = H0 if l == 1 else H1; a, b = reach(c, k, -1, S, w), reach(c, k, 1, S, w); n0 = len(CUR); y = -w; mid, L = (b - a) / 2, a + b
    ca, cb = .02 * (a == w), .02 * (b == w); box((mid + (ca - cb) / 2, y + .03, z0 + h / 2), (L - ca - cb, .06, h), 'cream', .0)
    for z in (z0 + .03, z0 + h - .025): beam((mid, y, z), (L + (.03 if a == w or b == w else 0), .07, .07), wob=.003); [peg(-a + .035 + q * (L - .07) + o_, y - .034, z + o_) for q in (0, 1) for o_ in (-.011, .011)]
    if l > 1: m = max(2, round(L / .15)); [brick((-a + L / m * (i + .5), y - .012, z0 - .022), (.040, .038, .06), 'timber2', (math.pi / 2, 0, 0), .006, .002) for i in range(m)] # the ends of the floor beams carry the story above
    for s, e in ((-1, a), (1, b)):
        if e == w and s > 0: beam((s * w, y, z0 + h / 2), (.08, .08, h), e=.02, wob=.003)
        elif e == .5 and s > 0: beam((.5, y, z0 + h / 2), (.06, .06, h), wob=.003)
    if l == 1:
        stones(-a - .05 * (a == w), b + .05 * (b == w), y + .012, FOOT, d=.058)
    roofed = H.get(add(c, D[k]), 0) >= 1; u = r.random()
    if roofed: 
        if H[add(c, D[k])] < l - 1: window((0, y, z0 + .13), .13, .16, 'y', False)
    elif door: 
        kit.door((0, y, FOOT - .01), .19, .33); box((0, y - .1, .03), (.26, .14, .06), 'stone3', .016); box((.01, y - .19, .014), (.32, .10, .028), 'stone', .010); hood(y); cyl((.19, y - .07, .43), .012, .1, 'timber2', rot=(math.pi / 2, 0, 0), bevel=0, n=6); lamp(.19, y - .11, .37); clump((-.21, y - .075, .05), .055, ('leafg', 'ivy2')); clump((-.29, y - .06, .035), .04, ('ivy2', 'leafg')); [bloom((-.21 + q * .035, y - .12, .085 - abs(q) * .02), .022, 'rose', (q * .4, -1, .7)) for q in (-1, 0, 1)]
    elif l == 1 and u < .22: window((0, y, z0 + .13), .15, .18); ivy(y, .06, .42, .27 * r.choice((-1, 1)), r)
    elif l == 1 and u < .4: window((.08, y, z0 + .13), .14, .17, 'y', False); [cyl((-.24 + i * .065, y - .05, .05 + j * .06), .032, .09, 'log', rot=(math.pi / 2, 0, 0), n=8, bevel=.006) for j in range(3) for i in range(3 - j)]
    elif l == 1 and u < .55: window((-.09, y, z0 + .13), .14, .17); barrel(.23, y - .07, None, .75)
    elif l > 1 and u < .3: [window((s * .15, y, z0 + .12), .12, .16, 'y', s > 0) for s in (-1, 1)]
    elif l > 1 and u < .48:  # a small balcony
        frame(.14, .27, y + .015, z0 + .06, 'timber', .032, .062); slab(.14, .27, y + .012, z0 + .06, 'glow', .03); beam((0, y - .024, z0 + .19), (.014, .016, .26), 'timber', e=.003); [beam((0, y - .024, z0 + q), (.14, .014, .012), 'timber', e=.003) for q in (.13, .20)]; box((0, y - .08, z0 + .045), (.36, .17, .035), 'wood2', .012); box((0, y - .155, z0 + .17), (.37, .028, .03), 'timber', .01); [beam((-.17 + i * .068, y - .155, z0 + .11), (.022, .022, .12), e=.004) for i in range(6)]; [box((s * .17, y - .08, z0 + .17), (.028, .15, .03), 'timber', .01) for s in (-1, 1)]; leaves([((F.uniform(-.17, .17), y - .172, z0 + F.uniform(.12, .20)), (F.uniform(-.4, .4), -1, .4)) for _ in range(22)], ('leafg', 'ivy2'), .018); [bloom((-.15 + i * .06, y - .180, z0 + .19 + F.uniform(-.015, .012)), .023, ('rose', 'white', 'pumpkin', 'lilac')[i % 4], (0, -1, .8)) for i in range(6)]; [beam((s * .14, y - .05, z0 + .0), (.026, .026, .11), 'timber2', (.8, 0, 0), .005) for s in (-1, 1)]
    elif u < .8: window((0, y, z0 + .12), .15, .19); shutters(y, z0 + .12, .15, .19, trim)
    else: window((0, y, z0 + .12), .15, .18); [beam((s * .27, y - .005, z0 + h / 2), (.045, .045, h * .95), 'timber', (0, s * .32, 0), wob=.004) for s in (-1, 1)]
    if not door and F.random() < .4: bare(F.choice((-1, 1)) * .30, z0 + (.085 if l > 1 else .10), y)
    turn(n0, c[0], c[1], 0, k * math.pi / 2)
class Wing:  # one roof with one ridge; several of them cross and make the roof of a home
    def __init__(s, axis, mid, lo, hi, half, rise, openlo=True, openhi=True): s.axis, s.mid, s.lo, s.hi, s.half, s.rise, s.openlo, s.openhi = axis, mid, lo, hi, half, rise, openlo, openhi
    def at(s, x, y, o=.07):
        u, v = (x, y - s.mid) if s.axis == 'x' else (y, s.mid - x); return s.rise * (1 - abs(v) / s.half) if s.lo - o <= u <= s.hi + o and abs(v) < s.half + .1 else -9
    def world(s, u, v): return (u, s.mid + v) if s.axis == 'x' else (s.mid - v, u)
    def build(s, z, others, high, kind, wh):
        n0 = len(CUR); a = math.atan2(s.rise, s.half); ov, ol = .085, .07; run = (s.half + ov) / math.cos(a); lo, hi = s.lo - (ol if s.openlo else 0), s.hi + (ol if s.openhi else 0); LL, mu = hi - lo, (hi + lo) / 2
        inside = lambda x, y: any(abs(x - c[0]) < .5 - .06 and abs(y - c[1]) < .5 - .06 for c in high)
        prism(((s.lo + s.hi) / 2, 0, 0), 2 * s.half, s.hi - s.lo, s.rise * .985, 'cream', 0)
        rows, k = max(3, round(run / .125)), max(3, round(LL / .165)); tw, tl = LL / k, run / rows
        for g in (-1, 1):
            q = lambda e, t: (0, g * (s.half + ov - e * math.cos(a)) + g * t * math.sin(a), -ov * math.tan(a) + e * math.sin(a) + t * math.cos(a)); rx = -g * a; p = q(run / 2, .012); box((mu, p[1], p[2]), (LL - .04, run, .045), kind + '4', .0, (rx, 0, 0))
            for i in range(rows):
                e = tl * (i + .5)
                for j in range(k + i % 2):
                    u = lo + tw * (j + (.5 if i % 2 == 0 else 0)); w = tw * .97
                    if i % 2 and j in (0, k): w = tw * .5; u += tw * .25 * (1 if j == 0 else -1)
                    p = q(e, .055); X, Y = s.world(u, p[1]); mine = s.at(X, Y, .2)
                    if any(o.at(X, Y) > mine + .035 and not (mine < .01 and o.rise < s.rise) for o in others) or inside(X, Y): continue
                    shingle((u, p[1], p[2] + F.uniform(-.004, .007)), (w, tl * 1.42, .042), kind + kit.R.choice(['', '', '2', '3']), (rx + g * .13, kit.R.uniform(-.03, .03), kit.R.uniform(-.03, .03)), g)
        for e, op, sg in ((s.lo, s.openlo, -1), (s.hi, s.openhi, 1)):
            if not op: continue
            x = e + sg * (ol - .02); [beam((x, g * (s.half + ov) / 2, (s.rise - ov * math.tan(a)) / 2 + .02), (.05, run + .03, .075), 'timber', (-g * a, 0, 0), wob=.003) for g in (-1, 1)]; finial(x, 0, s.rise + .10)
            if s.rise > .2: n1 = len(CUR); window((0, 0, s.rise * .2), min(.12, s.rise * .32), min(.15, s.rise * .42), 'y', False); turn(n1, e, 0, 0, sg * math.pi / 2)
        ridge(LL + .02, s.rise + .070, (kind + '2', kind + '3', kind), mu)
        for g in (-1, 1): # the ends of the rafters under the eaves
            m = max(2, round((s.hi - s.lo) / .17))
            for i in range(m):
                u = s.lo + (s.hi - s.lo) * (i + .5) / m; X, Y = s.world(u, g * (s.half + .05))
                if not any(o.at(X, Y) > -.02 for o in others) and not inside(X, Y): brick((u, g * (s.half + .040), -.04 * math.tan(a) - .036), (.034, .10, .038), 'timber2', (-g * a, 0, 0), .003, .001)
        turn(n0, *(s.world(0, 0)), z, 0 if s.axis == 'x' else math.pi / 2)
def pyramid(c, z, half, rise, kind):  # the roof of a tower
    n0 = len(CUR); ov = .08; a = math.atan2(rise, half); run = (half + ov) / math.cos(a); rows = 6; tl = run / rows; cyl((0, 0, rise / 2 - .06), (half + ov) * 1.40, rise + .1, kind + '4', r2=.02, bevel=0, n=4, rot=(0, 0, math.pi / 4))
    for k in range(4):
        n1 = len(CUR)
        for i in range(rows):
            e = tl * (i + .5); d = half + ov - e * math.cos(a); W = 2 * d + .03; m = max(1, round(W / .165))
            for j in range(m): shingle((-W / 2 + W / m * (j + .5), -d - .055 * math.sin(a), -ov * math.tan(a) + e * math.sin(a) + .055 * math.cos(a)), (W / m * .97, tl * 1.42, .042), kind + kit.R.choice(['', '', '2', '3']), (a - .13, 0, 0), -1)
        p0, p1 = Vector((half + ov + .02, -half - ov - .02, -ov * math.tan(a) + .045)), Vector((0, 0, rise + .06)); v = p1 - p0; o = cyl((p0 + p1) / 2, .036, v.length, 'timber', bevel=0, n=8); o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
        turn(n1, 0, 0, 0, k * math.pi / 2)
    ball((0, 0, rise + .05), .055, 'timber'); flag(0, 0, rise + .06, 'gold', .24); turn(n0, c[0], c[1], z, 0)
def runs(G, axis):
    o = []
    for c in sorted(G):
        b = (c[0] - 1, c[1]) if axis == 'x' else (c[0], c[1] - 1)
        if b in G: continue
        e = c
        while (n := (e[0] + 1, e[1]) if axis == 'x' else (e[0], e[1] + 1)) in G: e = n
        o.append((c, e))
    return o
def roofs(S, H, kind, r):
    left = set(S); a = heart(S)
    while left:
        G = {next(iter(left))}; grew = True
        while grew: grew = False; 
        q = list(G)
        while q:
            c = q.pop()
            for n in near(c, left):
                if n not in G and H[n] == H[c]: G.add(n); q.append(n)
        left -= G; h = H[next(iter(G))]; w = out(h); z = top(h) - .02; high = [c for c in S if H[c] > h]; W = []; dn = lambda c, d: add(c, d) in high
        if G == {a} and h >= 3 and any(H[c] < h for c in S): pyramid(a, z, w, .62, kind); continue
        if len(G) == 4 and all(len(near(c, G)) == 2 for c in G):  # the manor: one great roof with two smaller ones through it
            x0, y0 = min(G); W = [Wing('x', y0 + .5, x0 - w, x0 + 1 + w, .5 + w, .72), Wing('y', x0 + .5, y0 - w - .13, y0 + 1 + w + .13, .42, .46)]
        else:
            for axis in 'xy':
                for c, e in runs(G, axis):
                    d0, d1 = ((-1, 0), (1, 0)) if axis == 'x' else ((0, -1), (0, 1)); i = 0 if axis == 'x' else 1; t0, t1 = dn(c, d0), dn(e, d1)
                    if c == e and len(G) > 1: continue
                    if c == e and axis != ('y' if (dn(c, (0, -1)) or dn(c, (0, 1))) else 'x'): continue
                    W.append(Wing(axis, c[1 - i] if axis == 'x' else c[0], c[i] - (.62 if t0 else w), e[i] + (.62 if t1 else w), w, .40, not t0, not t1))
            if len(W) == 1 and len(G) >= 2:  # a long roof gets a small one across, above the front door
                g = W[0]; c = a if a in G else sorted(G)[len(G) // 2]; W.append(Wing('y', c[0], c[1] - w - .13, c[1] + w + .13, .27, .30) if g.axis == 'x' else Wing('x', c[1], c[0] - w - .13, c[0] + w + .13, .27, .30))
        for g in W: g.build(z, [o for o in W if o is not g], high, kind, w)
        spots = [c for c in sorted(G) if c != a] or [a]
        for c in spots[:1 + len(G) // 3]:
            x, y = c[0] + .2, c[1] + .2; hh = max(g.at(x, y) for g in W); chimney((x, y, z + hh - .06), .3 if hh < .5 else .24, .14); SMOKE.append([x, y, z + hh + (.32 if hh < .5 else .26)])
def gardens(S):  # the empty corners inside the rectangle, so a single house, a line and a manor have none
    X, Y = [c[0] for c in S], [c[1] for c in S]; return [(x, y) for x in range(min(X), max(X) + 1) for y in range(min(Y), max(Y) + 1) if (x, y) not in S]
def garden(S, G, r):
    for i, c in enumerate(G):
        x, y = c
        for k in range(4):
            if add(c, D[k]) in S or add(c, D[k]) in G: continue
            n0 = len(CUR); l, q = (.5 if add(c, tuple(-v for v in D[(k + 1) % 4])) in list(S) + G else .43), (.5 if add(c, D[(k + 1) % 4]) in list(S) + G else .43)
            if k == 0 and i == 0: fence(-l, -.43, -.14, -.43, .17); fence(.14, -.43, q, -.43, .17)
            else: fence(-l, -.43, q, -.43, .17)
            turn(n0, x, y, 0, k * math.pi / 2)
        if i % 2 == 0:
            cyl((x + .16, y + .17, .17), .04, .34, 'log', bevel=.01); [ball((x + .16 + dx, y + .17 + dy, z), q, m, lump=.15) for dx, dy, z, q, m in ((0, 0, .45, .2, 'leafg'), (.12, -.05, .37, .13, 'leafg'), (-.13, .03, .38, .14, 'ivy2'))]; [ball((x + .16 + .19 * math.cos(t), y + .17 - .1 + .1 * math.sin(t), .42 + .09 * math.sin(t * 2.3)), .027, 'heart') for t in (2.6, 3.5, 4.2, 5.0, 5.8)]
            [box((x + dx, y - .34 + i_ * .15, .012), (.15, .12, .03), ('cobble', 'cobble2', 'stone3')[i_ % 3], .015, (0, 0, .15 * (i_ % 2))) for i_, dx in enumerate((0, .02, -.03, -.05))]; n0 = len(CUR); flowerbed(-.36, -.3, 3, .07, .02, seed=i + 2); flowerbed(-.36, -.17, 3, .06, .02, seed=i + 6); flowerbed(.16, -.31, 3, .08, seed=i + 9); turn(n0, x, y, 0, 0); n0 = len(CUR); box((0, 0, .12), (.27, .1, .03), 'wood', .01); [box((s * .1, 0, .055), (.03, .09, .11), 'timber', .01) for s in (-1, 1)]; turn(n0, x - .24, y + .25, 0, .5)
        else:
            for j in range(3): box((x - .02, y - .24 + j * .24, .03), (.7, .16, .07), 'soil2', .03); [(cab, pumpk, carrots)[j](x - .28 + t * .17, y - .24 + j * .24 - 0) for t in range(4)]
def home(shape, n, kind='roof', turns=0, green=False, seed=1):
    S = turned(SHAPES[shape], turns); r = B(seed * 31 + n); kit.R.seed(seed); F.seed(seed * 7 + n); H = heights(S, n); a = heart(S); trim = 'trim'
    front = next((k for k in (0, 1, 3, 2) if add(a, D[k]) not in S), None); da = a if front is not None else sorted(S)[0]; front = front if front is not None else 0
    # a bigger home has a second door at the back
    back = max((c for c in S if add(c, D[(front + 2) % 4]) not in S), key=lambda c: (abs(c[0] - da[0]) + abs(c[1] - da[1]), c), default=None); doors = [(da, front)] + ([(back, (front + 2) % 4)] if len(S) > 2 and back else [])
    for l in range(1, n + 1):
        T = {c for c in S if H[c] >= l}
        for c in sorted(T):
            for k in range(4):
                if add(c, D[k]) not in T: wall(c, k, l, T, H, r, l == 1 and (c, k) in doors, trim)
    roofs(S, H, kind, r); G = gardens(S)
    if green: garden(S, G, r)
    return S, H, da, front
if __name__ == '__main__':
    import json; here = os.path.dirname(os.path.abspath(__file__)); part, parts = (int(sys.argv[1]), int(sys.argv[2])) if len(sys.argv) > 2 else (0, 1); bpy.ops.wm.read_factory_settings(use_empty=True); tot = {}; info = {}
    jobs = [(k, n) for k in SHAPES for n in (1, 2, 3, 4, 0) if n or gardens(SHAPES[k])]
    for k, n in jobs[part::parts]:
        q = list(SHAPES).index(k); begin(); shift.m = 0; SMOKE.clear(); name = f'home_{k}_{n}' if n else f'home_{k}_garden'
        if n: S, H, da, front = home(k, n, 'roof', 0, False, q + 3); info[f'{k}_{n}'] = dict(cells=S, heights=[H[c] for c in S], smoke=[list(p) for p in SMOKE], door=[*da, front])
        else: garden(SHAPES[k], gardens(SHAPES[k]), B(q)); info[f'{k}_garden'] = dict(cells=gardens(SHAPES[k]))
        bpy.context.view_layer.update(); o = join(name); tot[name] = sum(len(p.vertices) - 2 for p in o.data.polygons); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{here}/../models/{name}.glb', export_format='GLB', use_selection=True); bpy.data.objects.remove(o)
    json.dump(info, open(f'{here}/../models/homes_{part}.json', 'w')); print('triangles', tot)
