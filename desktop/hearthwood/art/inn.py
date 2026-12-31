# The inside of the tavern, seen from your chair: built up close, so everything is bigger and finer than in the village. People: innfolk.py. python innfolk.py folder [names]
import props; from props import *; import buildings, friends, kit, sharp, sculpt; from sculpt import body; from sharp import M, Q; from math import sin, cos, pi, sqrt, atan2; from mathutils.bvhtree import BVHTree
PAL.update(oakw='#B77A48', oakw2='#A96E40', oakw3='#C48753', floor='#9A6440', floor2='#8C5938', floor3='#A66E48', wallc='#F0DDBB', wains='#8E5A38', wains2='#9B6541', felt='#4F7F5B', brass='#D9A441', leather='#8A4F33', leather2='#6F3E28', hatg='#5C9A4C', hatg2='#4A8240', vest='#5F8C40', linenw='#F6EAD0', feather='#F3E4CC', feather2='#D9B98C', cheek='#E88F7A', lipc='#B9594C', mouth='#7A2C28', teeth='#FFF8EC', tongue='#D2695F', iris='#3A2A24', irisb='#7A4A28', irisg='#5E8A4A', irisu='#4E86B0', eyew='#FFFBF2',
 ember='#2C1B17', shine_e='#FF7A22', hoop='#6B625C', copper='#C9733F', skin='#F6BE92', skin2='#D79A6C', skin3='#875537', bone='#F8EBD2', bottle='#5E9A86', bottle2='#A85B4B', shawl='#79A871', shawl2='#5F8E5C', apron='#EFE3CB', foam='#FFF7E4', wax='#FBF0D6', fire='#FF8A2C', flame='#FFE3A0', cork='#C49A6A', lockb='#7A4A30', lockb2='#5F3824', lockg='#DDD8D2', lockg2='#C4BEBA', lockw='#F7F2E8', lockw2='#E2DACE', lockd='#3E2C27', lockr='#8A4427', violin='#B5642C', violin2='#7E3F1E', ebony='#33262A', cloth1='#D8C49A', curtain='#B5483E', curtain2='#9C3A34', coatb='#46568C', coatb2='#38467A', capr='#C8443A', capr2='#A93630', tealc='#2F7F82', tealc2='#246468', mossc='#7FA04C', mossc2='#67883C', brownc='#8B5B3F', yellowc='#D9A441', slatec='#66748E', redc='#C2503C', bluec='#4F6FA0', hatcap='#D6453A')
C = sharp.C
def mul(c, f): return sharp.mul(col(c), f)
N3 = lambda p, s=1.0, k=0.0: (sin(p[0] * 7.1 * s + k) + sin(p[1] * 8.3 * s + 1.7 * k + 1) + sin(p[2] * 6.7 * s + 2.3 * k + 2) + sin((p[0] + p[1] - p[2]) * 11.9 * s + k)) / 4 # a soft unevenness
def mix(a, b, t): a, b = col(a), col(b); return Q((x + (y - x) * t for x, y in zip(a, b)), a.name)
def spline(P, n): # a soft line through these points
    P = [V(p) for p in P]; m = len(P) - 1; out = []
    for i in range(n + 1):
        t = i / n * m; j = min(int(t), m - 1); t -= j; a, b, c, d = P[max(0, j - 1)], P[j], P[j + 1], P[min(m, j + 2)]; out.append(((b * 2) + (c - a) * t + (a * 2 - b * 5 + c * 4 - d) * t * t + (b * 3 - a - c * 3 + d) * t ** 3) / 2)
    return out
def ease(R_, n): R_ = R_ if isinstance(R_, (list, tuple)) else [R_, R_]; m = len(R_) - 1; return [(lambda t, j: R_[j] + (R_[min(m, j + 1)] - R_[j]) * (lambda q: q * q * (3 - 2 * q))(t - j))(i / n * m, min(int(i / n * m), m)) for i in range(n + 1)]
def sheet(k, f, nu, nv, c, close=False, flip=False, two=False, face=None): # any soft surface: f(u, v), both 0 to 1. The light runs smoothly over it
    P = [[V(f(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + (0 if close else 1))]; w = len(P); G = []
    for i in range(w):
        g = []
        for j in range(nv + 1):
            a = P[(i + 1) % w if close else min(w - 1, i + 1)][j] - P[(i - 1) % w if close else max(0, i - 1)][j]; b = P[i][min(nv, j + 1)] - P[i][max(0, j - 1)]; g.append(a.cross(b))
        for j in range(nv + 1):
            if g[j].length < 1e-12: g[j] = g[1 if j == 0 else nv - 1].copy()
        G.append(g)
    for j in (0, nv): # a point where everything meets has one direction
        if close and (P[0][j] - P[w // 2][j]).length < 1e-6: q = sum((G[i][j].normalized() for i in range(w)), V((0, 0, 0))); [G[i].__setitem__(j, q) for i in range(w)]
    m = sum((p for r in P for p in r), V((0, 0, 0))) / (w * (nv + 1)); s = 1 if sum(1 if g.dot(p - m) > 0 else -1 for r, q in zip(P, G) for p, g in zip(r, q)) >= 0 else -1; s = -s if flip else s
    if face: s = 1 if sum(g.dot(V(face)) for q in G for g in q) > 0 else -1
    C_ = [[col(c(i / nu, j / nv)) if callable(c) else col(c) for j in range(nv + 1)] for i in range(w)]
    for i in range(nu):
        i2 = (i + 1) % w if close else i + 1
        for j in range(nv):
            ids = [(i, j), (i2, j), (i2, j + 1), (i, j + 1)]; ids = [q for n, q in enumerate(ids) if (P[q[0]][q[1]] - P[ids[n - 1][0]][ids[n - 1][1]]).length > 1e-7]
            if len(ids) < 3: continue
            p = [P[a][b] for a, b in ids]; n = [G[a][b] * s for a, b in ids]; d = [C_[a][b] for a, b in ids]; d = [Q(x, d[0].name) for x in d]; k.poly(p, n, d)
            if two: k.poly([x - y.normalized() * two for x, y in zip(p, n)], [-y for y in n], d)
def orb(k, p, r, c, s=(1, 1, 1), n=16, m=9): sheet(k, lambda u, v: (p[0] + r * s[0] * cos(2 * pi * u) * sin(pi * v), p[1] + r * s[1] * sin(2 * pi * u) * sin(pi * v), p[2] - r * s[2] * cos(pi * v)), n, m, c, True)
def cord(k, P, r, c, n=8, m=None, caps=True, sq=1.0): m = m or max(4, (len(P) - 1) * 4); P = spline(P, m); pipe(k, P, ease(r, m) if isinstance(r, (list, tuple)) else r, c, n, caps, sq)
def limb(k, P, r, c, n=20, m=26, folds=0.0, deep=.05, sq=1.0, turn_=0.0): # a sleeve: soft along its length, with creases where it bends
    P = spline(P, m); R_ = ease(r, m); T = [(P[min(m, i + 1)] - P[max(0, i - 1)]).normalized() for i in range(m + 1)]; a = T[0].orthogonal().normalized(); F_ = []
    for t in T: a = (a - t * a.dot(t)).normalized(); F_.append((a, t.cross(a)))
    def f(u, v): j = round(v * m); w = 2 * pi * u; bend = 1 - T[max(0, j - 3)].dot(T[min(m, j + 3)]); q = 1 + (folds * .35 + min(1, bend * 2.4) * folds) * deep * 4 * sin(v * 42 + 2.2 * sin(w + turn_) + turn_) * (.6 + .4 * cos(w - 1)); return P[j] + F_[j][0] * cos(w) * R_[j] * q + F_[j][1] * sin(w) * R_[j] * q * sq
    sheet(k, f, n, m, c, True)
def beam(k, P, w, h, c, up=(0, 0, 1), soft=.16, seg=None, rough=0.0, caps=True): # hewn wood: every edge is round, and it is never quite straight
    P = [V(p) for p in P]; L = sum((b - a).length for a, b in zip(P, P[1:])); seg = seg or max(1, round(L / .24)); P = spline(P, seg) if len(P) > 2 else [P[0].lerp(P[1], i / seg) for i in range(seg + 1)]; up = V(up); e = min(w, h) * soft; c = col(c); ph = F.uniform(0, 9); rows = []
    for i, p in enumerate(P):
        t = (P[min(seg, i + 1)] - P[max(0, i - 1)]).normalized(); q = t.cross(up).normalized(); z = q.cross(t).normalized(); a, b = w / 2 * (1 + rough * sin(i * 2.1 + ph)), h / 2 * (1 + rough * sin(i * 1.7 + ph * 2)); p = p + (q * sin(i * 1.3 + ph) + z * cos(i * 1.9 + ph)) * rough * min(w, h) * .3; r = []
        for sx, sz, an in ((1, 1, 0), (-1, 1, 1), (-1, -1, 2), (1, -1, 3)):
            for g in (0, .5, 1): n = (q * cos((an + g) * pi / 2) + z * sin((an + g) * pi / 2)); r.append((p + q * sx * (a - e) + z * sz * (b - e) + n * e, n))
        rows.append(r)
    for A, B_ in zip(rows, rows[1:]):
        for i in range(12): j = (i + 1) % 12; k.poly([A[i][0], A[j][0], B_[j][0], B_[i][0]], [A[i][1], A[j][1], B_[j][1], B_[i][1]], c)
    if caps:
        for r, s, i in ((rows[0], -1, 0), (rows[-1], 1, -1)): t = (P[1] - P[0] if i == 0 else P[-1] - P[-2]).normalized() * s; m = sum((x for x, _ in r), V((0, 0, 0))) / 12; k.poly([m + (x - m) * .93 + t * e * .5 for x, _ in r], t, mul(c, 1.05)); [k.poly([r[a][0], r[(a + 1) % 12][0], m + (r[(a + 1) % 12][0] - m) * .93 + t * e * .5, m + (r[a][0] - m) * .93 + t * e * .5], [r[a][1], r[(a + 1) % 12][1], t, t], mul(c, 1.05)) for a in range(12)]
class at: # with at(k, x, y, z, turn, tip, lean): a place of its own
    def __init__(s, k, x=0, y=0, z=0, a=0, tip=0, lean=0, size=1): s.k = k; s.m = M.Translation((x, y, z)) @ M.Rotation(a, 4, 'Z') @ M.Rotation(tip, 4, 'X') @ M.Rotation(lean, 4, 'Y') @ M.Scale(size, 4)
    def __enter__(s): s.k.T.append(s.k.T[-1] @ s.m)
    def __exit__(s, *a): s.k.T.pop()
def pick(*l): return F.choice(l)
def turned(k, prof, c, n=24, x=0, y=0, z=0): k.lathe(x, y, [(max(r, 1e-6), z + h) for r, h in prof], c, n, smooth=True)
def dents(P, m): return [(a, b) for a, b in P for _ in range(m)]
# ---------------------------------------------------------------- small things
def big(k, x, y, w, d, h, c, soft, seed, z): rock(k, x, y, w * 1.16, d, h * 1.22, c, soft, seed, z - h * .05)
def tongue_(k, x, y, z, r, h, lean=0.0, hot=0.0, n=14, m=12): # one flame. Its colour also tells the shader how much it dances
    c = lambda u, v: Q([a + (b - a) * min(1, max(0, v * 1.15 - hot)) for a, b in zip((1, .90, .55), (1, .34, .06))], 'fire' if r > .02 else 'flame'); k.ao, o = 0, k.ao
    sheet(k, lambda u, v: (x + lean * v * v + r * .25 * sin(v * 6 + x * 40) * v + cos(2 * pi * u) * r * (1 + .10 * sin(3 * 2 * pi * u + v * 7)) * sqrt(max(0, sin(pi * min(1, v * .92 + .08)))) * (1 - v) ** .55 * 1.25, y + sin(2 * pi * u) * r * .8 * sqrt(max(0, sin(pi * min(1, v * .92 + .08)))) * (1 - v) ** .55 * 1.25, z + h * v), n, m, c, True); k.ao = o
def candle(k, x, y, z, h=.09, dish=True, seed=0):
    if dish:
        turned(k, [(0, 0), (.040, .0), (.050, .006), (.053, .014), (.050, .015), (.040, .007), (.022, .006), (.021, .022), (.024, .026), (.019, .027), (0, .020)], 'brass', 26, x, y, z); cord(k, [(x + .046, y - .004, z + .010), (x + .062, y - .016, z + .022), (x + .078, y - .008, z + .016), (x + .070, y + .010, z + .010), (x + .048, y + .006, z + .010)], .0038, 'brass', 8, 16)
    b = z + (.012 if dish else 0); turned(k, [(.0175, 0), (.0172, h * .5), (.0178, h * .9), (.0190, h), (.0150, h + .002), (.0060, h - .005), (0, h - .006)], 'wax', 18, x, y, b); q = B(seed + 3)
    for i in range(6): a = i * 1.05 + q.uniform(-.3, .3); l = q.uniform(.2, .75) * h; r = q.uniform(.0030, .0048); cord(k, [(x + cos(a) * .0165, y + sin(a) * .0165, b + h - .001), (x + cos(a) * .0185, y + sin(a) * .0185, b + h - l * .5), (x + cos(a) * .0180, y + sin(a) * .0180, b + h - l)], [r * .7, r * .8, r * 1.4], 'wax', 7, 8); orb(k, (x + cos(a) * .0180, y + sin(a) * .0180, b + h - l), r * 1.4, 'wax', (1, 1, 1.3), 7, 5)
    cord(k, [(x, y, b + h - .006), (x + .001, y, b + h + .006), (x + .004, y, b + h + .012)], .0014, 'ebony', 5); tongue_(k, x + .001, y, b + h + .003, .0095, .040, .003, .15, 12, 10)
def mug(k, x, y, z, s=1.0, a=0.0, froth=True, m=12, seed=1): # staves, two iron rings, a handle cut from one piece, and foam that runs over
    q = B(seed + int(x * 90)); pr = [(.041, .0), (.0435, .004), (.0455, .035), (.0450, .075), (.0425, .115), (.0405, .119), (.0365, .119), (.0360, .108)]
    with at(k, x, y, z, a, size=s):
        for i in range(m):
            c = mul(tint(pick('oakw', 'oakw3', 'oakw2'), .03), 1.0); a0, a1 = 2 * pi * i / m, 2 * pi * (i + 1) / m
            def f(u, v): j = v * (len(pr) - 1); i_ = min(int(j), len(pr) - 2); r = pr[i_][0] + (pr[i_ + 1][0] - pr[i_][0]) * (j - i_); h = pr[i_][1] + (pr[i_ + 1][1] - pr[i_][1]) * (j - i_); t = a0 + (a1 - a0) * u; r *= 1 - .035 * abs(2 * u - 1) ** 4; return (cos(t) * r, sin(t) * r, h)
            sheet(k, f, 4, len(pr) - 1, c)
        turned(k, [(0, .006), (.040, .006)], 'oakw2', 16)
        for h, r in ((.020, .0455), (.094, .0452)): turned(k, [(r - .001, h - .008), (r + .0022, h - .007), (r + .0028, h), (r + .0022, h + .007), (r - .001, h + .008)], 'hoop', 26); orb(k, (0, -r - .002, h), .0032, 'hoop', n=7, m=5)
        P = [(.043, 0, .100), (.062, 0, .106), (.080, 0, .092), (.083, 0, .062), (.074, 0, .034), (.058, 0, .022), (.043, 0, .024)]; limb(k, P, [.0085, .0090, .0085, .0080, .0085, .0090, .0085], 'oakw2', 10, 20, sq=1.25)
        if froth:
            L = [('e', (0, 0, .112), (.036, .036, .018), 'foam')] + [('e', (cos(t) * r, sin(t) * r, .122 + q.uniform(-.002, .008)), (w, w, w * .8), 'foam') for t, r, w in [(j * .9, q.uniform(.018, .030), q.uniform(.012, .019)) for j in range(8)]] + [('e', (.004, -.002, .136), (.019, .018, .013), 'foam')]; b = q.uniform(3.8, 5.2); L += [('t', [(cos(b) * .036, sin(b) * .036, .122), (cos(b) * .047, sin(b) * .047, .112), (cos(b) * .0495, sin(b) * .0495, .085)], [.008, .0075, .0062], 'foam')]; body(k, L, .0042, 5, 1500)
        else: turned(k, [(0, .098), (.036, .098)], 'honey', 16)
def keg(k, n=16, r=.26, l=.56, tap=True): # lies on its side, along x; the head looks to -x
    for i in range(n):
        c = tint(pick('timber', 'wood2', 'timber2', 'oakw2'), .03); a0, a1 = 2 * pi * i / n, 2 * pi * (i + 1) / n
        sheet(k, lambda u, v: (lambda t, q: ((v - .5) * l, cos(t) * q, sin(t) * q))(a0 + (a1 - a0) * u, (r * (.86 + .14 * sin(pi * v))) * (1 - .018 * abs(2 * u - 1) ** 4)), 3, 8, c)
        sheet(k, lambda u, v: (lambda t, q: (-l / 2 + .03 * min(1, v * 1.6), cos(t) * q, sin(t) * q))(a0 + (a1 - a0) * u, r * (.86 - .07 * v)), 2, 3, mul(c, .9), flip=True)
    for i in range(7): y = -r * .75 + r * 1.5 * (i + .5) / 7; h = sqrt(max(.001, (r * .80) ** 2 - y * y)); beam(k, [(-l / 2 + .036, y, -h), (-l / 2 + .036, y, h)], r * .208, .02, tint(pick('wood', 'oakw2'), .02), (1, 0, 0), .2, 3)
    for x, q in ((-.24, .884), (-.13, .955), (.13, .955), (.24, .884)): x *= l / .56; k.T.append(k.T[-1] @ M.Translation((x, 0, 0)) @ M.Rotation(pi / 2, 4, 'Y')); turned(k, [(r * q, -.022), (r * q + .008, -.020), (r * q + .009, 0), (r * q + .008, .020), (r * q, .022)], 'hoop', 32); k.T.pop()
    if tap: limb(k, [(-l / 2 + .04, 0, -r * .5), (-l / 2 - .07, 0, -r * .5), (-l / 2 - .10, 0, -r * .5 - .02), (-l / 2 - .10, 0, -r * .5 - .05)], [.016, .014, .013, .012], 'oakw3', 12, 12); beam(k, [(-l / 2 - .06, 0, -r * .5), (-l / 2 - .06, 0, -r * .5 + .05)], .012, .012, 'oakw2'); beam(k, [(-l / 2 - .06, -.028, -r * .5 + .054), (-l / 2 - .06, .028, -r * .5 + .054)], .014, .012, 'oakw2', soft=.4)
def flask(k, x, y, z, c, h=.24, r=.042, kind=0): # blown glass, a cork, a paper label
    pr = [[(0, 0), (r * .9, 0), (r, .010), (r, h * .55), (r * .86, h * .66), (r * .38, h * .76), (r * .34, h * .92), (r * .42, h * .94), (r * .40, h * .97), (0, h * .97)], [(0, 0), (r * .8, 0), (r * 1.15, h * .12), (r * 1.20, h * .26), (r * .92, h * .42), (r * .36, h * .54), (r * .30, h * .80), (r * .40, h * .82), (r * .38, h * .85), (0, h * .85)]][kind]; turned(k, pr, c, 20, x, y, z); t = z + pr[-1][1]; turned(k, [(r * .24, -.012), (r * .26, .016), (r * .20, .020), (0, .020)], 'cork', 10, x, y, t); a0 = pi
    kind or sheet(k, lambda u, v: (x + cos(a0 - .75 + 1.5 * u) * (r + .0012), y + sin(a0 - .75 + 1.5 * u) * (r + .0012), z + h * (.14 + .28 * v)), 6, 2, 'linenw')
def apples(k, x, y, z, r, n=7):
    turned(k, [(0, .008), (r * .5, .008), (r * .55, .0), (r * .62, .004), (r, .055), (r * 1.03, .060), (r * .96, .062), (r * .55, .014), (0, .012)], 'oakw2', 26, x, y, z)
    for i in range(n): a = i * 2.4; q = r * .58 if i < 5 else r * .15; p = (x + cos(a) * q, y + sin(a) * q, z + .052 + (.034 if i >= 5 else 0)); w = .034; c = pick('heart', 'capr', 'leaf2'); sheet(k, lambda u, v: (p[0] + w * cos(2 * pi * u) * sin(pi * v) * (1 + .05 * cos(5 * 2 * pi * u) * v), p[1] + w * sin(2 * pi * u) * sin(pi * v), p[2] - w * .92 * cos(pi * v) - w * .30 * max(0, v - .72) / .28 * (1 if v > .72 else 0)), 14, 9, lambda u, v: mix(c, 'thatch', .55 * max(0, sin(2 * pi * u + i)) * v), True); cord(k, [(p[0], p[1], p[2] + w * .55), (p[0] + .004, p[1], p[2] + w * 1.15)], .0018, 'timber2', 5)
def leafy_line(k, P, n, c=('leafg', 'ivy', 'ivy2'), l=.055, w=.034, berries=None): # leaves along a line
    P = spline(P, n); cord(k, P[::3] + [P[-1]], .006, 'timber2', 6, n)
    for i, p in enumerate(P):
        for g in (-1, 1): a = F.uniform(-.5, .5); e = V((g * .8 + a * .4, -.55, .5 * a - .35)).normalized(); leaf(k, p, e, V((0, -1, .5)), l * F.uniform(.8, 1.15), w, pick(*c))
        if berries and i % 3 == 1: [orb(k, p + V((dx, -.03, dz)), .011, berries[i // 3 % len(berries)], n=8, m=6) for dx, dz in ((0, -.02), (.016, -.012), (.006, -.036))]
def leaf(k, p, e, up, l, w, c, curl=.18): # a leaf with a rib and a soft bend, seen from both sides
    p, e = V(p), V(e).normalized(); q = e.cross(V(up)).normalized(); z = q.cross(e); c = tint(c, .03)
    sheet(k, lambda u, v: p + e * l * v + q * (u - .5) * w * 1.9 * sin(pi * min(1, v * .94 + .06)) ** .8 * (1 - v * .45) + z * (l * curl * sin(pi * v * .8) + abs(u - .5) * w * .5), 4, 6, lambda u, v: mul(c, .92 + .2 * abs(u - .5) * 2), face=up) # the shader draws the back too
def cat(k, x, y, z, a, c='#D98A45', c2='#B86A30', s=1.0): # asleep, rolled up
    PAL.update(furc=c, furd=c2, furw='#FFF4E2'); fine._pal()
    with at(k, x, y, z, a, size=s):
        n0 = len(k.v); body(k, [('e', (0, 0, .075), (.150, .115, .080), 'furc'), ('e', (.075, -.01, .085), (.090, .095, .082), 'furc'), ('e', (-.10, -.06, .075), (.064, .058, .054), 'furc'), ('e', (-.128, -.104, .062), (.030, .026, .020), 'furw'), ('t', [(-.132, -.030, .118), (-.140, -.026, .142)], [.020, .006], 'furd'), ('t', [(-.075, -.058, .122), (-.066, -.060, .146)], [.020, .006], 'furd'), ('t', [(.14, .02, .05), (.13, -.09, .035), (.03, -.14, .030), (-.06, -.13, .030)], [.026, .027, .025, .016], 'furd'), ('t', [(-.05, -.09, .02), (-.11, -.12, .02)], [.022, .020], 'furw')], .0075, 5, 6500)
        for i in range(n0, len(k.v)): p = k.T[-1].inverted() @ k.v[i]; t = sin(p.x * 55 + 9 * p.y) * (p.z > .07); k.c[i] = mix(k.c[i], 'furd', .55 * max(0, t)) if k.c[i].name == 'furc' else k.c[i]
        [cord(k, [(-.128 + d - .010, -.118 + e, .083), (-.128 + d, -.121 + e, .079), (-.128 + d + .010, -.118 + e, .083)], .0022, 'ebony', 5, 6) for d, e in ((-.026, .008), (.022, .006))]; orb(k, (-.131, -.130, .068), .0060, 'cheek', n=8, m=5)
# ---------------------------------------------------------------- the room: x -2.6 .. 2.6, the back wall at y = 3
WX, WR, WZ, WT = 1.12, .55, .98, 1.63
def arch(x): return WT + sqrt(max(0, WR * WR - (x - WX) ** 2))
def grid(k, f, U, W, n, c):
    for a, b in zip(U, U[1:]):
        w0, w1 = W(a), W(b)
        for (p, q), (r, s) in zip(zip(w0, w0[1:]), zip(w1, w1[1:])): k.poly([f(a, p), f(b, r), f(b, s), f(a, q)], n, c)
def walls(k):
    y = lambda x, z: 3.0 - .010 * N3((x, 0, z), .55); f = lambda x, z: (x, y(x, z), z); span = lambda a, b, n: [a + (b - a) * i / n for i in range(n + 1)]; up = V((0, -1, 0)); c = 'wallc'
    grid(k, f, span(-2.6, WX - WR, 30), lambda x: span(0, 2.7, 24), up, c); grid(k, f, span(WX + WR, 2.6, 9), lambda x: span(0, 2.7, 24), up, c); grid(k, f, span(WX - WR, WX + WR, 20), lambda x: span(0, WZ, 8), up, c); grid(k, f, span(WX - WR, WX + WR, 20), lambda x: span(arch(x), 2.7, 9), up, c)
    for s in (-1, 1): grid(k, lambda y, z: (s * (2.6 - .010 * N3((0, y, z), .55)), y, z), span(-1.2, 3, 26), lambda y: span(0, 2.7, 20), V((-s, 0, 0)), c)
    for x, z, n in ((-2.33, 2.02, 6), (.42, 1.22, 5), (2.28, 1.62, 5), (.36, 2.05, 4)): # the plaster has come off here
        q = B(int(x * 9)); [rock(k, x + (i % 2 - .5) * .13 + q.uniform(-.02, .02), 2.995, q.uniform(.11, .15), .05, .07, pick('stone', 'stone2', 'stone3'), .012, i, z + (i // 2) * .076) for i in range(n)]
def window_(k):
    n = 18; P = [V((WX - WR, 2.96, WZ - .02))] + [V((WX + cos(a) * WR, 2.96, WT + sin(a) * WR)) for a in [pi - pi * i / n for i in range(n + 1)]] + [V((WX + WR, 2.96, WZ - .02))]
    beam(k, P[:2] , .17, .10, 'timber', (-1, 0, 0)); beam(k, P[-2:], .17, .10, 'timber', (1, 0, 0))
    for i in range(6): A = [V((WX + cos(a) * (WR + .012), 2.955, WT + sin(a) * (WR + .012))) for a in [pi - pi * (i + t) / 6 for t in (.02, .5, .98)]]; beam(k, A, .19, .11, tint('timber', .025), (cos(pi - pi * (i + .5) / 6), 0, sin(pi - pi * (i + .5) / 6)), .18, 5) # the arch is cut from six pieces
    beam(k, [(WX, 3.0, WZ), (WX, 3.0, WT + WR)], .045, .05, 'timber2', (0, 1, 0)); [beam(k, [(WX - WR, 3.0, z), (WX + WR, 3.0, z)], .045, .035, 'timber2') for z in (WZ + .33, WT + .02)]; [beam(k, [(WX + s * .275, 3.0, WZ), (WX + s * .275, 3.0, WT + .46)], .022, .022, 'timber2', (0, 1, 0)) for s in (-1, 1)]
    beam(k, [(WX - .72, 2.90, WZ - .035), (WX + .72, 2.90, WZ - .035)], .34, .062, 'oakw2', soft=.3, rough=.03, seg=8); [beam(k, [(WX + s * .52, 2.99, WZ - .22), (WX + s * .52, 2.93, WZ - .14), (WX + s * .52, 2.80, WZ - .07)], .07, .06, 'timber', (0, -1, -1), seg=6) for s in (-1, 1)]
    for s, c in ((-1, 'curtain'), (1, 'curtain')): # curtains, tied back
        x0 = WX + s * .70; f = lambda u, v: (lambda w, m: (m + (u - .5) * w * 1.0, 2.87 - .024 * sin(u * 31 + s) * (1 - .4 * abs(v - .45)), 2.36 - 1.30 * v))(.34 - .20 * math.exp(-((v - .62) / .16) ** 2) - .05 * v, x0 - s * .06 * (1 - math.exp(-((v - .62) / .2) ** 2))); sheet(k, f, 44, 22, lambda u, v: mul(c, .92 + .12 * sin(u * 31 + s + 1.5)), two=.004, face=(0, -1, 0)); cord(k, [(x0 - .085, 2.85, 1.565), (x0, 2.815, 1.535), (x0 + .085, 2.85, 1.565)], .013, 'gold2', 9, 10); [cord(k, [(x0 + d, 2.82, 1.53), (x0 + d * 1.6, 2.815, 1.46 - .01 * i)], [.007, .012], 'gold2', 7, 4) for i, d in enumerate((-.012, .006))]
    beam(k, [(WX - .98, 2.86, 2.37), (WX + .98, 2.86, 2.37)], .035, .035, 'timber2', soft=.5)
    turned(k, [(0, 0), (.055, 0), (.075, .10), (.082, .104), (.082, .122), (.070, .124), (.066, .106), (0, .100)], 'terra', 24, WX + .36, 2.88, WZ); F.seed(4) # geraniums
    for i in range(26): a = i * 2.4; r = .02 + .055 * F.random(); p = V((WX + .36 + cos(a) * r, 2.88 + sin(a) * r, WZ + .13 + .10 * F.random())); leaf(k, p, (cos(a), sin(a), .5), (0, 0, 1), .055, .045, pick('leafg', 'leaf2', 'ivy'))
    for i in range(7): a = i * 2.4 + .4; p = V((WX + .36 + cos(a) * .06, 2.87 + sin(a) * .05, WZ + .27 + .03 * (i % 3))); cord(k, [(WX + .36, 2.88, WZ + .12), p], .003, 'leaf', 5, 5); [orb(k, p + V((cos(j * 1.2) * .017, sin(j * 1.2) * .017, .008 * (j % 2))), .013, tint('heart', .05), (1, 1, .7), 8, 5) for j in range(6)]
    cat(k, WX - .22, 2.86, WZ - .004, -.15, s=1.2)
def boards(k):
    q = B(3); F.seed(6)
    for i in range(26):
        x = -2.6 + .2 * (i + .5)
        for j in range(4):
            y = -.95 + (i % 2) * .4 + j * 1.33; c = tint(q.choice(['floor', 'floor2', 'floor3']), .02); beam(k, [(x, y - .662, -.022), (x, y + .662, -.022)], .195, .044, c, soft=.16, seg=6); [orb(k, (x + dx, y + dy, .0002), .0085, 'iron', (1, 1, .4), 7, 4) for dx in (-.06, .06) for dy in (-.62, .62)]
    y = lambda x: 2.962
    for i in range(27):
        x = -2.6 + 5.2 * (i + .5) / 27
        if abs(x + .95) > .80: beam(k, [(x, 2.965, .06), (x, 2.965, .80)], .182, .05, tint(q.choice(['wains', 'wains2']), .025), (0, -1, 0), .2, 4); beam(k, [(x, 2.938, .16), (x, 2.938, .70)], .10, .018, tint('wains2', .02), (0, -1, 0), .4, 2)
    for s in (-1, 1):
        for i in range(21): beam(k, [(s * 2.565, -.9 + .19 * i, .06), (s * 2.565, -.9 + .19 * i, .80)], .182, .05, tint(q.choice(['wains', 'wains2']), .025), (-s, 0, 0), .2, 4)
        for z, h, d in ((.05, .11, .09), (.865, .075, .13), (.80, .045, .085)): beam(k, [(s * 2.57, -1.1, z), (s * 2.57, 3, z)], d, h, 'timber', soft=.25, seg=8)
    for a, b in ((-2.6, -1.76), (-.14, 2.6)): [beam(k, [(a, 2.955, z), (b, 2.955, z)], d, h, 'timber', soft=.25) for z, h, d in ((.05, .11, .09), (.865, .075, .13), (.80, .045, .085))]
    for x in (-2.5, -1.86, .24, 2.05, 2.5): beam(k, [(x, 2.955, 0), (x, 2.955, 2.7)], .14, .13, tint('timber', .02), (0, -1, 0), .16, 12, .04); [orb(k, (x + dx, 2.886, z), .012, 'timber2', (1, .5, 1), 8, 5) for z in (2.30, 2.46) for dx in (-.03, .03)]
    beam(k, [(-2.6, 2.93, 2.38), (2.6, 2.93, 2.38)], .15, .17, 'timber', soft=.16, seg=20, rough=.04); [beam(k, [(a, 2.95, 1.78), (a + d * .35, 2.95, 2.12), (a + d, 2.95, 2.32)], .09, .10, 'timber', (0, -1, 0), .18, 8, .03) for a, d in ((-2.45, .42), (2.0, -.10), (-1.90, .10))]
    for i in range(6): beam(k, [(-2.65, -.8 + i * .78, 2.60), (2.65, -.8 + i * .78, 2.60)], .18, .21, 'timber2', soft=.14, seg=14, rough=.05)
    for i in range(22): beam(k, [(-2.7 + 5.4 * (i + .5) / 22, -1.2, 2.745), (-2.7 + 5.4 * (i + .5) / 22, 3.05, 2.745)], .243, .03, tint('wains', .03), seg=3)
def hearth(k): # the fire that gives the tavern its name
    k.ao = .7; X, Y = -.95, 2.82; q = B(5); st = lambda: tint(q.choice(['stone', 'stone2', 'stone3']), .03); F.seed(8); dark = Q(mul(mix('stone3', 'wallc', .45), .92), 'cream')
    for s in (-1, 1): # two pillars, stones that lock into each other
        k.box(X + s * .55 - .16, X + s * .55 + .16, Y - .165, Y + .20, 0, 1.36, dark, 0)
        for r in range(8):
            z = .03 + r * .166; h = .160
            if r % 2: big(k, X + s * .55, Y - .06, .40 + q.uniform(-.02, .02), .34, h, st(), .03, r * 7 + s, z)
            else: [big(k, X + s * (.55 + d) + q.uniform(-.008, .008), Y - .06 + q.uniform(-.015, .01), w, .34, h, st(), .03, r * 11 + i + s, z) for i, (d, w) in enumerate(((-.115, .175), (.095, .225)))]
    k.box(X - .5, X + .5, Y + .14, Y + .2, 0, 1.36, 'ember', 0)
    for i in range(8): [big(k, X - .40 + .115 * i + (r % 2) * .05, Y + .16, 0.122, .05, .110, mul(st(), .46), .012, i * 3 + r, .10 + r * .105) for r in range(10)] # sooty stones at the back
    for i in range(9): # the arch, with a keystone
        a = pi * (i + .5) / 9; key = i == 4
        with at(k, X + cos(a) * .47, Y - .09 - .03 * key, 1.00 + sin(a) * .28, lean=pi / 2 - a): big(k, 0, 0, .165 + .03 * key, .33, .25 + .06 * key, st(), .03, i * 5, -.12)
    for i in range(12): a = pi * i / 11; k.box(X + cos(a) * .42 - .11, X + cos(a) * .42 + .11, Y - .165, Y + .18, 1.13 + sin(a) * .22, 1.40, dark, 0)
    beam(k, [(X - .80, Y - .10, 1.375), (X + .80, Y - .10, 1.375)], .50, .10, 'oakw2', soft=.22, seg=14, rough=.035); [(beam(k, [(X + s * .62, Y - .06, 1.12), (X + s * .62, Y - .15, 1.22), (X + s * .62, Y - .30, 1.31)], .13, .10, 'timber', (0, -1, -1), .25, 6)) for s in (-1, 1)]; beam(k, [(X - .76, Y - .06, 1.312), (X + .76, Y - .06, 1.312)], .46, .035, 'timber2', soft=.4, seg=4)
    k.box(X - .60, X + .60, Y - .075, Y + .25, 1.42, 2.7, dark, 0)
    for r in range(8): # the chimney
        z = 1.43 + r * .160; w = .67 - .035 * r; x = X - w
        while x < X + w - .05: d = min(q.uniform(.20, .34), X + w - x); d = X + w - x if X + w - x - d < .12 else d; big(k, x + d / 2, Y - .005, d * 1.02, .27, .160, st(), .03, int(x * 77) + r * 13, z); x += d
    k.box(X - .80, X + .80, Y - .50, Y + .12, -.01, .066, dark, .01); [big(k, X - .66 + .33 * i, Y - .40 + .10 * (i % 2 == 9), .325, .24, .085, st(), .02, i, .005) for i in range(5)]; [big(k, X - .30 + .30 * i, Y - .14, .30, .30, .08, mul(st(), .7), .02, 40 + i, .005) for i in range(3)]
    for s in (-1, 1): limb(k, [(X + s * .27, Y - .34, .09), (X + s * .27, Y - .34, .20), (X + s * .27, Y - .33, .30)], [.013, .011, .013], 'iron', 10, 8); orb(k, (X + s * .27, Y - .33, .325), .026, 'iron', n=12, m=8); cord(k, [(X + s * .27, Y - .32, .13), (X + s * .27, Y + .05, .13)], .010, 'iron', 7)
    for x, y, z, a, r in ((-.02, -.06, .165, .10, .056), (.03, .06, .175, -.12, .060), (.0, 0, .262, .42, .050)): d = V((cos(a), sin(a), .02)) * .29; p = V((X + x, Y + y - .06, z)); log_(k, p - d, p + d, r, 'log', 13)
    for i in range(16): a = i * 2.4; orb(k, (X + cos(a) * .24 * sqrt(F.random()), Y - .06 + sin(a) * .10, .10), F.uniform(.016, .030), pick('shine_e', 'ember', 'shine_e'), (1, 1, .7), 7, 5)
    for x, y, r, h, l in ((0, .02, .110, .50, .03), (-.13, .03, .085, .37, -.04), (.14, .02, .088, .42, .03), (.06, -.07, .062, .28, -.03), (-.07, -.08, .058, .25, .02), (.21, -.02, .046, .22, .02), (-.21, -.02, .046, .20, -.02)): tongue_(k, X + x, Y + y - .06, .19, r, h, l, .0); tongue_(k, X + x, Y + y - .06 - r * .62, .19, r * .55, h * .55, -l * .5, .55)
    cord(k, [(X, Y - .02, 1.20), (X, Y - .02, .92)], .006, 'iron', 6) # the kettle
    with at(k, X, Y - .02, .70): turned(k, [(0, 0), (.05, .0), (.095, .03), (.115, .085), (.100, .135), (.084, .150), (.090, .160), (.080, .164), (0, .150)], 'iron', 26); cord(k, [(-.088, 0, .15), (-.075, 0, .20), (0, 0, .232), (.075, 0, .20), (.088, 0, .15)], .006, 'hoop', 7, 18); limb(k, [(-.10, 0, .07), (-.145, 0, .10), (-.165, 0, .15)], [.020, .013, .010], 'iron', 10, 8)
    T = 1.425; mug(k, X - .56, Y - .16, T, 1, 2.4, False); mug(k, X - .42, Y - .20, T, 1, .6, False); candle(k, X + .56, Y - .16, T, .15, seed=2); candle(k, X + .43, Y - .20, T, .09, seed=5)
    with at(k, X + .16, Y - .16, T): turned(k, [(0, 0), (.062, 0), (.070, .012), (.080, .07), (.074, .13), (.050, .165), (.046, .185), (.056, .196), (.050, .200), (.040, .188), (0, .180)], 'tealc', 28); [cord(k, [(cos(a) * .0805, sin(a) * .0805, .062 + .012 * sin(a * 8)) for a in [2 * pi * i / 32 for i in range(33)]], .0022, 'linenw', 5, 64)]; F.seed(3); [leafy_line(k, [(0, 0, .18), (dx * .5, -.01, .26), (dx, -.02, .33)], 6, ('thatch', 'thatch3', 'heart'), .04, .018) for dx in (-.10, -.03, .06, .12)]
    with at(k, X - .16, Y - .17, T, .25): [k.box(-.045 + .002 * i, .045 - .003 * i, -.06, .06, .022 * i, .022 * i + .020, c, .004) for i, c in enumerate(('capr2', 'tealc2', 'coatb'))]; [k.box(-.043 + .002 * i, .046 - .003 * i, -.057, .057, .022 * i + .003, .022 * i + .017, 'linenw', 0) for i in range(3)] # three old books
    with at(k, X, Y - .165, 1.93): # a copper pan on the chimney
        k.T.append(k.T[-1] @ M.Rotation(pi / 2, 4, 'X')); turned(k, [(0, .034), (.060, .036), (.112, .030), (.128, .012), (.130, .0), (.137, -.002), (.136, .010), (.120, .038), (.06, .046), (0, .046)], 'copper', 34); k.T.pop(); beam(k, [(0, -.012, .12), (0, -.014, .37)], .024, .012, 'hoop', (0, -1, 0), .4); orb(k, (0, -.02, .36), .014, 'iron', n=9, m=6)
    F.seed(5); [log_(k, V((X + 1.02 + dx, Y - .36, z)), V((X + 1.02 + dx + F.uniform(-.02, .02), Y + .04, z + F.uniform(-.01, .01))), .055 + F.uniform(-.006, .008), 'log', 12) for z, L in ((.06, (-.17, -.05, .07, .19)), (.155, (-.11, .01, .13)), (.25, (-.05, .07)), (.34, (.01,))) for dx in L]
    leafy_line(k, [(X - .78, Y - .30, 1.33), (X - .40, Y - .345, 1.26), (X, Y - .35, 1.31), (X + .40, Y - .345, 1.26), (X + .78, Y - .30, 1.33)], 46, berries=('heart', 'gold', 'heart'))
def stool(k, x, y, h=.43): F.seed(int(x * 50)); turned(k, [(0, -.03), (.150, -.028), (.172, -.012), (.176, .006), (.168, .020), (.12, .017), (0, .013)], tint('oakw', .02), 30, x, y, h); [(limb(k, [(x + cos(a) * .10, y + sin(a) * .10, h - .02), (x + cos(a) * .128, y + sin(a) * .128, h * .55), (x + cos(a) * .165, y + sin(a) * .165, 0)], [.020, .027, .017], 'timber2', 12, 12)) for a in (.6, 2.17, 3.74, 5.31)]; [cord(k, [(x + cos(a) * .135, y + sin(a) * .135, h * .42), (x + cos(a + 1.57) * .135, y + sin(a + 1.57) * .135, h * .42)], .011, 'timber2', 8, 4) for a in (.6, 2.17, 3.74, 5.31)]
def round_table(k, x, y):
    turned(k, [(0, .670), (.44, .670), (.462, .680), (.468, .698), (.460, .716), (.446, .722), (0, .722)], 'oakw', 48, x, y); turned(k, [(.450, .7225), (0, .7225)], 'timber2', 48, x, y); F.seed(2)
    for i in range(6): # boards cut to a circle
        w = .150; u0, u1 = -.45 + w * i + .002, -.45 + w * (i + 1) - .002; f = lambda u: sqrt(max(0, .449 ** 2 - u * u)); U = [u0 + (u1 - u0) * j / 6 for j in range(7)]; c = tint(pick('oakw', 'oakw3', 'oakw2'), .02); up = V((0, 0, 1)); m = 8
        for a, b in zip(U, U[1:]):
            for j in range(m): g = lambda u, t: (x + u, y - f(u) + 2 * f(u) * t / m, .7265); k.poly([g(a, j), g(b, j), g(b, j + 1), g(a, j + 1)], up, c)
    turned(k, [(.10, .665), (.055, .62), (.045, .56), (.075, .50), (.085, .45), (.060, .39), (.040, .33), (.060, .26), (.065, .20), (.05, .12)], 'timber2', 24, x, y); [limb(k, [(x, y, .20), (x + cos(a) * .16, y + sin(a) * .16, .16), (x + cos(a) * .27, y + sin(a) * .27, .05), (x + cos(a) * .32, y + sin(a) * .32, .025)], [.045, .040, .032, .034], 'timber2', 12, 14) for a in (.5, 2.07, 3.64, 5.21)]
def bar(k): # the counter on the right, barrels and bottles behind it
    q = B(7); F.seed(9)
    for i in range(9): beam(k, [(1.72, .95 + i * .19, .10), (1.72, .95 + i * .19, .93)], .184, .06, tint(q.choice(['wains', 'wains2', 'oakw2']), .025), (-1, 0, 0), .18, 4)
    for i in range(3): # carved panels
        y0, y1 = .90 + i * .56, 1.40 + i * .56; [beam(k, P, w, .035, 'timber', (-1, 0, 0), .35) for P, w in (([(1.685, y0, .20), (1.685, y0, .86)], .05), ([(1.685, y1, .20), (1.685, y1, .86)], .05), ([(1.685, y0, .20), (1.685, y1, .20)], .05), ([(1.685, y0, .86), (1.685, y1, .86)], .05))]; m = (y0 + y1) / 2
        for j in range(8): a = pi / 4 * j; leaf(k, (1.682, m, .53), (-.04, cos(a), sin(a)), (-1, 0, 0), .13, .055, tint('oakw3', .02), .10)
        orb(k, (1.675, m, .53), .026, 'oakw2', (.6, 1, 1), 12, 7)
    beam(k, [(1.70, .84, .05), (1.70, 2.6, .05)], .10, .10, 'timber2', soft=.25); beam(k, [(1.86, .76, 1.02), (1.86, 2.62, 1.02)], .50, .07, 'oakw', soft=.42, seg=14, rough=.015); beam(k, [(1.665, .80, .965), (1.665, 2.6, .965)], .05, .045, 'timber', soft=.4, seg=6)
    Z = 1.055; mug(k, 1.78, 1.25, Z, 1, .5); mug(k, 1.90, 1.44, Z, 1, 2.0, seed=4); mug(k, 1.78, 2.2, Z, 1, 1.0, seed=6); candle(k, 1.84, 1.82, Z, .13); apples(k, 1.92, 2.04, Z, .12)
    sheet(k, lambda u, v: (lambda t: ((1.76 - t if t < .165 else 1.595 - .012 * sin(u * 9)), .93 + u * .20 + .01 * sin(v * 5), (Z + .004 + .003 * sin(u * 17) if t < .15 else Z - (t - .15) + (.012 if t < .165 else 0))))(v * .42), 14, 22, lambda u, v: 'linenw' if not .78 < v < .86 else 'capr', flip=True, two=.004) # a cloth over the edge
    for z in (1.5, 1.92): beam(k, [(2.47, .5, z), (2.47, 2.7, z)], .26, .045, 'timber2', soft=.25, seg=8, rough=.02); [beam(k, [(2.58, y, z - .17), (2.54, y, z - .09), (2.40, y, z - .03)], .05, .045, 'timber', (-1, 0, -1), seg=5) for y in (.7, 1.6, 2.5)]
    for i in range(10): flask(k, 2.44, .62 + i * .215, 1.523, ('bottle', 'bottle2', 'honey', 'bottle')[i % 4], .25 + .03 * (i % 3), .044, i % 3 == 1)
    for i in range(6): mug(k, 2.45, .72 + i * .34, 1.943, .95, 2.6, False, seed=i)
    for y, z in ((.95, .28), (1.57, .28), (1.26, .79)):
        with at(k, 2.30, y, z): keg(k)
    for y in (.95, 1.57): [beam(k, [(2.30 + dx, y - .28, .04), (2.30 + dx, y + .28, .04)], .08, .07, 'timber2') for dx in (-.18, .18)]
def wheel_lamp(k, x, y, z):
    ring = [(x + cos(a) * .42, y + sin(a) * .42, z) for a in [2 * pi * i / 28 for i in range(29)]]
    for i in range(7): beam(k, ring[i * 4:i * 4 + 5], .055, .055, tint('timber', .03), soft=.25, seg=6)
    [beam(k, [(x - cos(a) * .42, y - sin(a) * .42, z), (x + cos(a) * .42, y + sin(a) * .42, z)], .04, .035, 'timber2') for a in (.3, .3 + pi / 2)]; [cord(k, [(x + cos(a) * .38, y + sin(a) * .38, z), (x, y, z + .5)], .006, 'iron', 6) for a in (.3, 1.87, 3.44, 5.0)]; [candle(k, x + cos(a) * .42, y + sin(a) * .42, z + .025, .07, seed=int(a * 3)) for a in [pi / 3 * i + .3 for i in range(6)]]
def picture(k, x, z, w, h): # hills, a river, a small red house, the sun
    y = 2.955; [beam(k, P, .05, .045, 'gold2', (0, -1, 0), .4) for P in ([(x - w / 2, y, z - h / 2 - .02), (x - w / 2, y, z + h / 2 + .02)], [(x + w / 2, y, z - h / 2 - .02), (x + w / 2, y, z + h / 2 + .02)], [(x - w / 2, y, z - h / 2), (x + w / 2, y, z - h / 2)], [(x - w / 2, y, z + h / 2), (x + w / 2, y, z + h / 2)])]
    sheet(k, lambda u, v: (x + (u - .5) * w, y + .004, z + (v - .5) * h), 2, 8, lambda u, v: Q(mix('blossom', 'tealc', v * .8), 'cloth1'), face=(0, -1, 0)); orb(k, (x - w * .2, y, z + h * .22), h * .09, 'gold', (1, .1, 1), 16, 6)
    for i, (b, a, p, c) in enumerate(((.06, .10, .5, 'moss2'), (-.10, .09, 2.2, 'leaf'), (-.24, .06, 4.0, 'leafg'))): sheet(k, lambda u, v: (x + (u - .5) * (w - .02), y - .003 * (i + 1), z - h / 2 + (h * (.5 + b + a * sin(u * 5 + p))) * v), 14, 2, Q(col(c), 'cloth1'), face=(0, -1, 0))
    k.box(x + w * .12, x + w * .24, y - .016, y - .010, z - h * .14, z - h * .02, 'linenw', .001); k.poly([(x + w * .09, y - .017, z - h * .03), (x + w * .27, y - .017, z - h * .03), (x + w * .18, y - .017, z + h * .10)], V((0, -1, 0)), 'capr')
def coats(k): # what the guests have hung up
    beam(k, [(-1.78, 2.88, 1.62), (-1.62, 2.88, 1.62)], .06, .03, 'timber2', (0, -1, 0))
def garland(k): F.seed(2); [leafy_line(k, [(a, 2.84, 2.27), ((a * 3 + b) / 4, 2.83, 2.14), ((a + b) / 2, 2.83, 2.09), ((a + b * 3) / 4, 2.83, 2.14), (b, 2.84, 2.27)], 30, berries=('heart', 'gold', 'rose')) for a, b in ((-2.5, -1.86), (-.3, .24))]
def rug(k, x, y, w, d): # woven, with fringes
    f = lambda u, v: (x + (u - .5) * w, y + (v - .5) * d, .006 + .003 * sin(u * 23 + v * 9)); band = lambda u: 'capr2' if u < .1 or u > .9 else ('linenw' if u < .15 or u > .85 else ('tealc2' if abs(u - .5) < .1 else ('gold2' if abs(abs(u - .5) - .16) < .02 else 'capr'))); sheet(k, f, 40, 18, lambda u, v: Q(mul(band(u), .72), 'cloth1'), face=(0, 0, 1)); [cord(k, [(x + s * w / 2, y - d / 2 + d * (i + .5) / 30, .006), (x + s * (w / 2 + .05), y - d / 2 + d * (i + .5) / 30 + F.uniform(-.008, .008), .003)], .004, 'linenw', 5, 3) for s in (-1, 1) for i in range(30)]
def room():
    for f in (walls, boards, hearth, window_, bar):
        with Fine() as k: f(k)
    with Fine() as k: wheel_lamp(k, .35, 1.75, 2.0); round_table(k, -1.75, 1.35); mug(k, -1.62, 1.12, .728); mug(k, -1.95, 1.3, .728, 1, 2, seed=3); candle(k, -1.76, 1.42, .728, seed=1); [stool(k, x, y) for x, y in ((-1.35, 1.0), (1.35, 1.3), (1.35, 1.95))]; garland(k); picture(k, -2.17, 1.6, .42, .34); rug(k, -.35, 1.85, 1.5, .8)
# ---------------------------------------------------------------- our table
def table():
    F.seed(12)
    with Fine() as k:
        for i in range(7):
            y = -.44 + i * .147; c = tint(('oakw', 'oakw3', 'oakw2')[i % 3], .015); beam(k, [(-.885, y, .72), (.885, y, .72)], .1455, .05, c, soft=.14, seg=22)
            for x in (-.66, .66): orb(k, (x, y + F.uniform(-.02, .02), .7452), .0105, 'hoop', (1, 1, .28), 12, 6)
        for x in (-.66, .66): beam(k, [(x, -.47, .665), (x, .47, .665)], .09, .06, 'timber2', soft=.25, seg=6); [turned(k, [(.05, .635), (.05, .56), (.030, .54), (.046, .48), (.052, .40), (.036, .24), (.030, .16), (.045, .13), (.045, .03), (.03, 0)], 'timber2', 20, x, y) for y in (-.36, .36)]
        beam(k, [(-.66, 0, .22), (.66, 0, .22)], .07, .06, 'timber2', soft=.25)
        ov = lambda r, z: (lambda u, v: (cos(2 * pi * u) * r * 1.38 * v, -.035 + sin(2 * pi * u) * r * .60 * v, z)); sheet(k, ov(.250, .7505), 60, 8, lambda u, v: mul('felt', 1.04 - .10 * v ** 6), True, face=(0, 0, 1)) # felt, with a twisted cord round it
        for g in (0, pi): cord(k, [(cos(a) * (.2535 * 1.38 + .0030 * cos(a * 60 + g)), -.035 + sin(a) * (.2535 * .60 + .0030 * cos(a * 60 + g)), .7520 + .0030 * sin(a * 60 + g)) for a in [2 * pi * i / 300 for i in range(301)]], .0036, 'gold', 6, 300, False)
        for y, side in ((-.345, -1), (.265, 1)): street(k, y, side)
        Z = .745; turned(k, [(0, 0), (.066, 0), (.074, .006), (.098, .030), (.114, .048), (.119, .055), (.116, .060), (.110, .057), (.096, .045), (.080, .0395), (0, .0390)], 'oakw2', 44, .56, 0, Z); [turned(k, [(r, h - .0016), (r + .0014, h), (r, h + .0016)], 'timber2', 40, .56, 0, Z) for r, h in ((.0905, .022), (.1035, .035))]
        mug(k, -.70, .24, Z, 1.0, 2.4, seed=8); mug(k, .77, -.30, Z, 1.05, .2, seed=5); candle(k, -.66, .02, Z, .085)
        with at(k, .60, -.24, Z, .3): # the leather cup for the dice
            turned(k, [(0, 0), (.045, 0), (.049, .004), (.0505, .02), (.0535, .06), (.0565, .105), (.0600, .112), (.0605, .119), (.0580, .124), (.0520, .122), (.0500, .11), (.0440, .012), (0, .010)], 'leather', 36); [turned(k, [(r, h - .008), (r + .003, h - .006), (r + .003, h + .006), (r, h + .008)], 'leather2', 36) for r, h in ((.0500, .018), (.0560, .098))]; [cord(k, [(cos(a) * r, sin(a) * r, h - .003), (cos(a + .05) * (r + .0012), sin(a + .05) * (r + .0012), h), (cos(a + .09) * r, sin(a + .09) * r, h + .003)], .0011, 'linenw', 5, 4) for r, h in ((.0535, .018), (.0595, .098)) for a in [2 * pi * i / 26 for i in range(26)]]
            sheet(k, lambda u, v: (cos(4.4 + (u - .5) * .55) * .0560, sin(4.4 + (u - .5) * .55) * .0560, .058 + (v - .5) * .03), 6, 3, 'leather2'); orb(k, (cos(4.4) * .056, sin(4.4) * .056, .058), .009, 'gold2', (1, 1, 1), 12, 7)
        turned(k, [(0, .0), (.052, .0), (.056, .003), (.052, .005), (0, .004)], 'cloth1', 26, -.70, .24, Z - .0005) # a mat under the mug, and crumbs of a game long ago
        with at(k, .74, .30, Z, .5): turned(k, [(0, .003), (.05, .002), (.078, .009), (.082, .013), (.076, .012), (.05, .006), (0, .006)], 'oakw3', 34); [orb(k, (cos(a) * r, sin(a) * r, .017), .012, tint('timber', .04), (1, .8, .9), 10, 7) for a, r in [(i * 2.4, .013 * sqrt(i)) for i in range(11)]] # hazelnuts
def street(k, y, side): # a little wooden street with five places
    Z = .745; c = 'oakw3' if side < 0 else 'timber'; beam(k, [(-.40, y, Z + .010), (.40, y, Z + .010)], .158, .024, c, soft=.35, seg=12)
    for s in (-1, 1): turned(k, [(0, .0235), (.007, .0235), (.009, .0220)], 'gold2', 12, s * .387, y + .016, Z)
    F.seed(3); x = -.378
    while x < .37: w = min(F.uniform(.030, .046), .378 - x); k.box(x + .001, x + w - .001, y - .069, y - .048, Z + .020, Z + .0265 + F.uniform(-.0006, .0006), tint(pick('stone3', 'stone', 'pale'), .03), .0022); x += w # cobbles
    for i in range(5):
        x = -.30 + i * .15; k.box(x - .062, x + .062, y - .035, y + .067, Z + .0195, Z + .0235, tint('wood2', .015), .0014)
        for a, b in (((-.050, -.026), (.050, -.026)), ((.050, -.026), (.050, .058)), ((.050, .058), (-.050, .058)), ((-.050, .058), (-.050, -.026))): beam(k, [(x + a[0], y + a[1], Z + .0240), (x + b[0], y + b[1], Z + .0240)], .0046, .0032, 'timber2', soft=.45, seg=2)
        for j in range(4): a = pi / 2 * j + pi / 4; leaf(k, (x, y + .016, Z + .0238), (cos(a), sin(a), .02), (0, 0, 1), .020, .010, 'oakw2', .05)
# ---------------------------------------------------------------- small pieces
def coin():
    with Fine() as k: turned(k, [(0, 0), (.0228, 0), (.0240, .0012), (.0240, .0058), (.0228, .0070), (.0205, .0070), (.0195, .0060), (0, .0060)], 'gold', 30); sheet(k, lambda u, v: (cos(2 * pi * u) * .0135 * v * (1 - .45 * (.5 - .5 * cos(5 * 2 * pi * u))), sin(2 * pi * u) * .0135 * v * (1 - .45 * (.5 - .5 * cos(5 * 2 * pi * u))), .0060 + .0016 * (1 - v)), 40, 2, 'gold2', True, face=(0, 0, 1)); [k.box(cos(a) * .0236 - .0008, cos(a) * .0236 + .0008, sin(a) * .0236 - .0008, sin(a) * .0236 + .0008, .0012, .0058, 'gold2', 0) for a in [2 * pi * i / 24 for i in range(24)]]
def acorn():
    with Fine() as k:
        turned(k, [(0, 0), (.003, .001), (.006, .006), (.017, .014), (.0245, .028), (.026, .044), (.025, .056)], 'honey', 24); f = lambda u, v: (cos(2 * pi * u) * .031 * cos(v * pi / 2), sin(2 * pi * u) * .031 * cos(v * pi / 2), .050 + .024 * sin(v * pi / 2)); sheet(k, f, 24, 8, 'timber2', True); turned(k, [(.024, .046), (.031, .050)], 'timber2', 24)
        for j in range(5): m = 18 - 3 * j; [orb(k, f((i + .5 * (j % 2)) / m, j / 5 + .06), .0050 - .0004 * j, tint('timber', .03), (1, 1, .8), 7, 5) for i in range(m)]
        cord(k, [(0, 0, .073), (.002, 0, .084), (.007, 0, .092)], [.0036, .0028, .0036], 'timber2', 8, 8)
def die(): box((0, 0, 0), (1, 1, 1), 'bone', .17, seg=4)
def token(): cyl((0, 0, .5), .5, 1, 'timber', bevel=.12, n=36); cyl((0, 0, 1.0), .43, .06, 'wood', bevel=.02, n=36)
def fiddle():
    W = lambda z: (lambda t: max(0, (sqrt(max(0, 1 - ((t - .115) / .118) ** 2)) * .118 if t < .15 else 0), (sqrt(max(0, 1 - ((t - .292) / .094) ** 2)) * .094 if t > .25 else 0), (.066 + 14.0 * (t - .205) ** 2 if .12 < t < .285 else 0) if .13 < t < .27 else 0))(z)
    H = [.000, .004, .012, .026, .05, .08, .115, .14, .155, .163, .17, .185, .205, .225, .238, .246, .255, .27, .292, .32, .345, .365, .378, .384, .386]; S = [min(W(z), .118) for z in H]; S = [S[0]] + [max(.004, s) for s in S[1:]]
    with Fine() as k:
        P = lambda i, u, g: V((u * S[i], g * (.026 + .016 * (1 - u * u) * min(1, S[i] / .06)), H[i])); m = 12
        for g in (-1, 1):
            for i in range(len(H) - 1):
                for j in range(m): u, v = -1 + 2 * j / m, -1 + 2 * (j + 1) / m; q = [P(i, u, g), P(i, v, g), P(i + 1, v, g), P(i + 1, u, g)]; k.poly(q, [V((p.x * 1.6 * (.4 if abs(p.x) < .03 else 1), g * .09, 0)).normalized() for p in q], mul('violin', 1.10 - .28 * max(abs(u), abs(v)) ** 6))
        for s in (-1, 1):
            for i in range(len(H) - 1): a, b = V((s * S[i], 0, H[i])), V((s * S[i + 1], 0, H[i + 1])); n = V((b.z - a.z, 0, (a.x - b.x))) * 1.0; n = V((s * abs(b.z - a.z), 0, -(b.x - a.x) * s)); k.poly([a - V((0, .026, 0)), b - V((0, .026, 0)), b + V((0, .026, 0)), a + V((0, .026, 0))], n.normalized(), 'violin2')
            for g in (-1, 1): cord(k, [(s * S[i], g * .026, H[i]) for i in range(len(H))], .0042, 'violin2', 7, 48)
            cord(k, [(s * .040, -.0405, .128), (s * .047, -.0385, .138), (s * .040, -.0400, .158), (s * .034, -.0415, .176), (s * .041, -.0400, .186)], [.0040, .0026, .0030, .0026, .0040], 'ebony', 7, 18)
        beam(k, [(0, -.035, .36), (0, -.026, .60)], .030, .024, 'violin2', (0, -1, 0), .4, 4); beam(k, [(0, -.050, .245), (0, -.046, .60)], .036, .009, 'ebony', (0, -1, 0), .4, 6); beam(k, [(0, -.048, .03), (0, -.054, .115)], .034, .010, 'ebony', (0, -1, 0), .4, 3); beam(k, [(-.028, -.053, .152), (.028, -.053, .152)], .006, .026, 'oakw3', soft=.3, seg=4)
        limb(k, [(0, -.028, .59), (0, -.020, .64), (0, -.002, .672), (0, .006, .690)], [.016, .015, .013, .012], 'violin2', 12, 12); [cord(k, [(s * .014, -.004 + cos(a) * r, .694 + sin(a) * r) for a, r in [(i * .62, .024 - .0020 * i) for i in range(11)]], [.0085, .0070, .006], 'violin2', 8, 30) for s in (-1, 1)]; orb(k, (0, -.004, .694), .016, 'violin2', (1, 1, 1), 12, 8)
        for i in range(4): s = 1 if i % 2 else -1; z = .612 + .014 * i; limb(k, [(0, -.022, z), (s * .034, -.022, z)], [.004, .0045], 'ebony', 8, 4); orb(k, (s * .044, -.022, z), .012, 'ebony', (1, .45, .8), 10, 6); x = -.0105 + .007 * i; cord(k, [(x, -.058, .115), (x * 1.3, -.069, .152), (x, -.053, .598), (x * .5, -.030, z)], .0009, 'linenw', 4, 12)
        with at(k, .17, -.02, 0, 0, -.10, .10): beam(k, [(0, 0, .02), (0, .010, .34), (0, 0, .66)], .008, .008, 'violin2', (0, -1, 0), .45, 14); beam(k, [(.013, 0, .05), (.013, 0, .62)], .003, .009, 'linenw', (0, -1, 0), .3, 2); k.box(-.005, .018, -.007, .007, .02, .055, 'ebony', .002); k.box(-.004, .016, -.005, .005, .62, .645, 'ebony', .002) # the bow
