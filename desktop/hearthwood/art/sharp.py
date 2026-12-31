# The sharp kit: cut stone, real tracery, slate with rounded ends. Built from plain numbers, one mesh, colours and soft shadows in the corners.
# Everything is made of a few helpers. 1 unit is one tile of the game, front is -y.
import bpy, math, random
from mathutils import Vector as V, Matrix as M
R = random.Random(11); pi = math.pi
class Q(tuple): # a colour that knows its material
    def __new__(c, t, name='stone'): o = tuple.__new__(c, t); o.name = name; return o
def rgb(h, name='stone'): h = h.lstrip('#'); return Q((int(h[i:i+2], 16) / 255 for i in (0, 2, 4)), name)
def mul(c, k): return Q((min(1, max(0, x * k)) for x in c), c.name)
C = {k: rgb(v, k) for k, v in dict(wall='#8792A3', wall2='#94A0B0', wall3='#7B8798', pale='#E6D8C3', pale2='#D8C8B1', base='#C3BAB0', base2='#B5ADA6', slate='#5885CC', ridge='#436FB6', gold='#E0A32E', gold2='#B97F22', oak='#8F4A24', oak2='#7E3F1E', iron='#4A4652', banner='#EDB336', crest='#2F5FB3', white='#F6F0E4', leaf='#5F9E44', leaf2='#76B352', rose='#EE93AE', orange='#E8873A', pave='#D3D0CB', pave2='#C4C3C2', pave3='#DEDAD3', water='#63B4D8', soil='#6B4A36', dark='#3A3B4E').items()}
JEWEL = [rgb(c) for c in ('#30376A', '#3D4A8C', '#54407E', '#2F6076', '#78406E', '#4472AC', '#8C4A62', '#3A7D7A', '#B08A4E')]
def tint(c, a=.03): c = col(c); k = R.uniform(-a, a); return Q((min(1, max(0, q + k)) for q in c), c.name)
def col(c): return C[c] if isinstance(c, str) else c
class Kit:
    def __init__(s): s.v = []; s.n = []; s.c = []; s.f = []; s.m = []; s.k = []; s.ao = 1.0; s.T = [M.Identity(4)]
    # ---- where we are: a wall has its own directions, u to the right, d out of the wall, z up
    def at(s, x, y, z=0, k=0): # k: 0 front, 1 right, 2 back, 3 left
        a = k * pi / 2; u = V((math.cos(a), math.sin(a), 0)); d = V((math.sin(a), -math.cos(a), 0)); s.T.append(s.T[-1] @ M(((u.x, d.x, 0, x), (u.y, d.y, 0, y), (0, 0, 1, z), (0, 0, 0, 1)))); return s
    def __enter__(s): return s
    def __exit__(s, *a): s.T.pop()
    def poly(s, pts, ns, c, mat=0): # one flat piece; it always faces the way its normals say
        T = s.T[-1]; Q = T.to_3x3(); p = [T @ V(q) for q in pts]; n = [(Q @ V(q)).normalized() for q in (ns if isinstance(ns, list) else [ns] * len(p))]; g = V((0, 0, 0))
        for i in range(len(p)): g += p[i].cross(p[(i + 1) % len(p)])
        if g.length < 1e-10: return
        if g.dot(sum(n, V((0, 0, 0)))) < 0: p.reverse(); n.reverse(); c = c[::-1] if isinstance(c, list) else c
        b = len(s.v); s.v += p; s.n += n; s.c += c if isinstance(c, list) else [col(c)] * len(p); s.k += [s.ao] * len(p); s.f.append(tuple(range(b, b + len(p)))); s.m.append(mat or col(c[0] if isinstance(c, list) else c).name)
    # ---- blocks
    def box(s, u0, u1, d0, d1, z0, z1, c, ch=.006, ax=None, o=(0, 0, 0), skip=()): # edges are cut thin, and the light runs softly over them
        ax = ax or (V((1, 0, 0)), V((0, 1, 0)), V((0, 0, 1))); o = V(o); mid = [(u0 + u1) / 2, (d0 + d1) / 2, (z0 + z1) / 2]; h = [abs(u1 - u0) / 2, abs(d1 - d0) / 2, abs(z1 - z0) / 2]; ch = min(ch, min(h) * .6); c = col(c)
        P = lambda q: o + ax[0] * (mid[0] + q[0]) + ax[1] * (mid[1] + q[1]) + ax[2] * (mid[2] + q[2])
        def corner(sg, k): return P([sg[i] * (h[i] if i == k or not ch else h[i] - ch) for i in range(3)])
        for k in range(3):
            i, j = (k + 1) % 3, (k + 2) % 3
            for g in (-1, 1):
                if (k, g) in skip: continue
                q = []
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): sg = [0] * 3; sg[k], sg[i], sg[j] = g, a, b; q.append(corner(sg, k))
                s.poly(q, ax[k] * g, c)
        if not ch: return
        for k in range(3): # the thin cut along the twelve edges
            i, j = (k + 1) % 3, (k + 2) % 3
            for a in (-1, 1):
                for b in (-1, 1):
                    if (i, a) in skip or (j, b) in skip: continue
                    q = []; n = []
                    for t, w in ((-1, i), (1, i), (1, j), (-1, j)): sg = [0] * 3; sg[k], sg[i], sg[j] = t, a, b; q.append(corner(sg, w)); n.append(ax[w] * sg[w])
                    s.poly(q, n, c)
    def lathe(s, x, y, prof, c, n=4, ch=.006, smooth=None, turn=0, mat=0): # turned things: n 4 or 8 is cut, more is round. prof: (half width, height)
        smooth = n > 8 if smooth is None else smooth
        def ring(r):
            if n > 8 or smooth: return [(r * math.cos(2 * pi * i / n + turn), r * math.sin(2 * pi * i / n + turn), math.cos(2 * pi * i / n + turn), math.sin(2 * pi * i / n + turn)) for i in range(n)]
            t = r * math.tan(pi / n); e = max(0, t - min(ch, t * .5)); l = []
            for i in range(n):
                a = 2 * pi * i / n - pi / 2 + turn; ca, sa = math.cos(a), math.sin(a); l += [(r * ca + q * -sa, r * sa + q * ca, ca, sa) for q in (-e, e)]
            return l
        k = len(prof); seg = []
        for i in range(k - 1): dr, dz = prof[i + 1][0] - prof[i][0], prof[i + 1][1] - prof[i][1]; q = math.hypot(dr, dz) or 1; seg.append((dz / q, -dr / q))
        def nz(i, j): # the normal at point j of piece i, soft where the profile bends softly
            o = i - 1 if j == i else i + 1
            if n > 8 and 0 <= o < len(seg) and seg[i][0] * seg[o][0] + seg[i][1] * seg[o][1] > .72: return ((seg[i][0] + seg[o][0]) / 2, (seg[i][1] + seg[o][1]) / 2)
            return seg[i]
        for i in range(k - 1):
            A, B = ring(prof[i][0]), ring(prof[i + 1][0]); za, zb = prof[i][1], prof[i + 1][1]; na, nb = nz(i, i), nz(i, i + 1); m = len(A); cc = c[i] if isinstance(c, list) else c
            for q in range(m):
                w = (q + 1) % m; f = lambda p, z, g: ((x + p[0], y + p[1], z), V((p[2] * g[0], p[3] * g[0], g[1])))
                pts = [f(A[q], za, na), f(A[w], za, na), f(B[w], zb, nb), f(B[q], zb, nb)]
                if prof[i + 1][0] < 1e-5: pts = pts[:3]
                elif prof[i][0] < 1e-5: pts = pts[1:]
                s.poly([p[0] for p in pts], [p[1] for p in pts], cc, mat)
        for (r, z), g in ((prof[0], -1), (prof[-1], 1)):
            if r > .004 and g > 0: s.poly([(x + p[0], y + p[1], z) for p in ring(r)], V((0, 0, g)), c[-1] if isinstance(c, list) else c, mat)
    def ball(s, x, y, z, r, c, n=7, sq=1.0): s.lathe(x, y, [(r * math.sin(pi * i / 4) + 1e-6 * (i in (0, 4)), z - r * sq * math.cos(pi * i / 4)) for i in range(5)] if n < 9 else [(r * math.sin(pi * i / 6), z - r * sq * math.cos(pi * i / 6)) for i in range(7)], c, n, smooth=True)
    def sweep(s, path, prof, c, loop=False, tube=False): # a moulding along a line on the wall. prof: (how far outside the line, how far out of the wall)
        fine = []
        for i, q in enumerate(path): # long pieces are cut, so a shadow at one end stays there
            fine.append(q); w = path[(i + 1) % len(path)]
            if i < len(path) - 1 or loop: t = max(1, round(math.dist(q, w) / .09)); fine += [(q[0] + (w[0] - q[0]) * j / t, q[1] + (w[1] - q[1]) * j / t) for j in range(1, t)]
        path = fine; m = len(path); p = [V((q[0], q[1])) for q in path]; E = [(p[(i + 1) % m] - p[i]).normalized() for i in range(m if loop else m - 1)]; N = [V((-e.y, e.x)) for e in E]; k = len(N); mit = []
        for i in range(m):
            a = N[(i - 1) % k] if loop or i > 0 else N[0]; b = N[i % k] if loop or i < m - 1 else N[-1]; q = (a + b).normalized(); mit.append((q / max(.35, q.dot(a)), a.dot(b) > .75, q))
        J = list(range(len(prof) if tube else len(prof) - 1)); area = sum(prof[j][0] * prof[(j + 1) % len(prof)][1] - prof[(j + 1) % len(prof)][0] * prof[j][1] for j in range(len(prof))) if tube else 1; W = lambda i, q: (p[i].x + mit[i][0].x * q[0], q[1], p[i].y + mit[i][0].y * q[0])
        for j in J:
            a, b = prof[j], prof[(j + 1) % len(prof)]; do, dd = b[0] - a[0], b[1] - a[1]; l = math.hypot(do, dd) or 1; no, nd = -dd / l, do / l
            if tube and area > 0: no, nd = -no, -nd
            for i in range(k):
                w = (i + 1) % m; f = lambda t: V(((mit[t][2] if mit[t][1] else N[i]).x * no, nd, (mit[t][2] if mit[t][1] else N[i]).y * no)); s.poly([W(i, a), W(w, a), W(w, b), W(i, b)], [f(i), f(w), f(w), f(i)], c)
        if tube and not loop: [s.poly([W(i, q) for q in prof], V((E[0].x * -1, 0, -E[0].y)) if i == 0 else V((E[-1].x, 0, E[-1].y)), c) for i in (0, m - 1)]
    # ---- walls
    def wall(s, u0, u1, z0, z1, d=0, c='wall', stones=1.0, dark=True): # with a few single stones that stand out by a hair
        nu, nz = max(1, round((u1 - u0) / .10)), max(1, round((z1 - z0) / .10)); at = lambda i, j: (u0 + (u1 - u0) * i / nu, d, z0 + (z1 - z0) * j / nz)
        for i in range(nu):
            for j in range(nz): s.poly([at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)], V((0, 1, 0)), c)
        for _ in range(int((u1 - u0) * (z1 - z0) * 9 * stones + R.random())): s.stones(R.uniform(u0 + .06, u1 - .12), R.uniform(z0 + .05, z1 - .1), d, u0, u1, z1)
    def stones(s, u, z, d, u0, u1, z1):
        h = .042
        for r in range(R.choice((1, 2, 2, 3))):
            w = R.uniform(.07, .12); a = u + (r % 2) * .045
            if a + w < u1 - .02 and z + h * (r + 1) < z1 - .02: s.box(a, a + w, d - .01, d + .0045, z + h * r + .002, z + h * (r + 1) - .002, tint(C[R.choice(('wall2', 'wall3', 'wall'))], .015), .003, skip=((1, -1),))
    def gable(s, w, h, d=0, c='wall', z=0): # the triangle under a roof
        n = max(3, round(h / .1))
        for j in range(n):
            a, b = w / 2 * (1 - j / n), w / 2 * (1 - (j + 1) / n); m = max(1, round(2 * a / .1))
            for i in range(m): q = lambda t, g, r: (-g + 2 * g * t / m, d, z + h * r / n); s.poly([q(i, a, j), q(i + 1, a, j)] + ([q(i + 1, b, j + 1), q(i, b, j + 1)] if b > 0 else [(0, d, z + h)]), V((0, 1, 0)), c)
    def course(s, u0, u1, z, d=0, h=.035, o=.022, c='pale', ends=()): # a moulded band: flat face, sloping top
        s.sweep([(u0, z), (u1, z)], [(-h / 2 - .008, d - .005), (-h / 2, d + o * .7), (-h / 2 + .006, d + o), (h / 2 - .008, d + o), (h / 2, d + o - .006), (h / 2 + .012, d - .005)], c)
    def plinth(s, u0, u1, h=.12, d=0, o=.045): # big foundation stones, cut on top
        n = max(1, round((u1 - u0) / .24)); L = (u1 - u0) / n
        for i in range(n): a = u0 + L * i; c = tint(C[R.choice(('base', 'base2', 'base'))], .012); s.box(a + .002, a + L - .002, d - .02, d + o, 0, h * .78, c, .006, skip=((1, -1), (2, -1))); s.poly([(a, d + o - .006, h * .78), (a + L, d + o - .006, h * .78), (a + L, d, h), (a, d, h)], V((0, .5, 1)), c)
    # ---- arches and glass
    @staticmethod
    def arch(w, h, n=6, sharp=1.12): # a pointed arch from the left foot over the top to the right foot
        r = w * sharp; cx = r - w / 2; a1 = math.acos(cx / r); rise = r * math.sin(a1); f = h - rise; l = [(cx - r * math.cos(a1 * i / n), f + r * math.sin(a1 * i / n)) for i in range(n + 1)]; return [(-w / 2, 0)] + l + [(-x, z) for x, z in reversed(l[:-1])] + [(w / 2, 0)]
    @staticmethod
    def half(w, h, z, sharp=1.12): r = w * sharp; cx = r - w / 2; f = h - math.sqrt(r * r - cx * cx); return w / 2 if z <= f else max(0, math.sqrt(max(0, r * r - (z - f) ** 2)) - cx)
    def glass(s, u, z, w, h, d, cell=.026): # little coloured panes
        ns = max(3, round(h / cell)); nc = max(2, round(w / cell))
        for j in range(ns):
            z0, z1 = h * j / ns, h * (j + 1) / ns; a, b = s.half(w, h, z0), s.half(w, h, z1)
            for i in range(nc):
                t0, t1 = -1 + 2 * i / nc, -1 + 2 * (i + 1) / nc; zz = (z0 + z1) / 2
                q = [(u + a * t0, d, z + z0), (u + a * t1, d, z + z0), (u + b * t1, d, z + z1), (u + b * t0, d, z + z1)]
                if b < 1e-4: q = q[:2] + [(u, d, z + h)]
                s.poly(q, V((0, 1, 0)), tint(R.choice(JEWEL), .04), 'stained')
    def window(s, u, z, w, h, d=0, two=True, sill=True, flowers=False, hood=False, c='pale', dk=1.0):
        P = lambda l, du=0, dz=0: [(u + x + du, z + y + dz) for x, y in l]; e = .020 if w > .1 else .016
        s.glass(u, z, w, h, d + .006); s.sweep(P(s.arch(w, h)), [(-.001, d + .004), (-.001, d + .018 * dk), (e * .45, d + .022 * dk), (e * .5, d + .034 * dk), (e * .62, d + .038 * dk), (e * 1.25, d + .038 * dk), (e * 1.5, d + .030 * dk), (e * 1.5, d - (.004 if dk == 1 else .02))], c)
        if two and w > .1: # two small arches, and a pane between their tips
            hw = w / 2; g = .0085; hh = h * .74; bar = [(-g / 2, d + .004), (-g / 2, d + .020), (g / 2, d + .020), (g / 2, d + .004)]
            for q in (-1, 1): s.sweep(P(s.arch(hw - g / 2, hh, 4), q * hw / 2 * .985), [(-g * .9, d + .004), (-g * .9, d + .019), (0, d + .022), (g * .3, d + .004)], c)
            r = w * .155; s.sweep(P([(0, h * .80 - r), (-r, h * .80), (0, h * .80 + r * 1.25), (r, h * .80)]), [(-g * .4, d + .004), (-g * .4, d + .019), (g * .6, d + .019), (g * .6, d + .004)], c, loop=True)
        if hood: s.sweep(P(s.arch(w, h))[1:-1], [(e * 1.5, d - .002), (e * 1.5, d + .046), (e * 1.9, d + .054), (e * 2.2, d + .046), (e * 2.4, d - .002)], c); [s.box(u + q * (w / 2 + e * 1.95) - .013, u + q * (w / 2 + e * 1.95) + .013, d - .01, d + .056, z + s.arch(w, h)[1][1] - .03, z + s.arch(w, h)[1][1] + .004, c, .005) for q in (-1, 1)]
        if sill: s.box(u - w / 2 - .04, u + w / 2 + .04, d - .01, d + .056, z - .030, z - .002, c, .006); s.box(u - w / 2 - .022, u + w / 2 + .022, d - .01, d + .036, z - .048, z - .030, 'pale2', .005)
        if flowers:
            n = max(4, round(w / .032))
            for i in range(n): x = u + w * 1.05 * ((i + .5) / n - .5); s.ball(x, d + .042 + R.uniform(-.006, .006), z + .012, .017, tint(C[R.choice(('leaf', 'leaf2'))]), 6); s.ball(x + .006, d + .050, z + .026 + R.uniform(-.004, .006), .0125, R.choice(('rose', 'white', 'orange', 'rose')), 6)
    def ring(s, u, z, r, prof, c, n=24): s.sweep([(u - r * math.cos(2 * pi * i / n), z + r * math.sin(2 * pi * i / n)) for i in range(n)], prof, c, loop=True)
    def rosette(s, u, z, r, d=0, petals=6, c='pale'): # a round window with stone petals
        g = max(.006, r * .055); nr = max(2, round(r / .024)); f = .026 if r > .1 else .016
        for i in range(nr):
            a, b = r * i / nr, r * (i + 1) / nr; m = petals * (1 if i == 0 else 2 if i < nr * .6 else 4)
            for j in range(m): p = lambda q, t: (u + q * math.cos(2 * pi * t / m), d + .006, z + q * math.sin(2 * pi * t / m)); s.poly(([p(a, j), p(a, j + 1)] if a else [p(0, 0)]) + [p(b, j + 1), p(b, j)], V((0, 1, 0)), tint(R.choice(JEWEL), .04), 'stained')
        s.ring(u, z, r, [(-.002, d + .004), (-.002, d + .02), (f * .5, d + .026), (f * .55, d + .040), (f * 1.2, d + .040), (f * 1.5, d + .030), (f * 1.5, d - .004)], c, 28 if r > .1 else 18); bar = [(-g / 2, d + .004), (-g / 2, d + .021), (g / 2, d + .021), (g / 2, d + .004)]
        q = r * math.sin(pi / petals) / (1 + math.sin(pi / petals)); [s.ring(u + (r - q) * math.cos(2 * pi * (i + .5) / petals), z + (r - q) * math.sin(2 * pi * (i + .5) / petals), q - g * .3, bar, c, 12) for i in range(petals)]; s.ring(u, z, max(.012, r - 2 * q), bar, c, 12)
    def door(s, u, z, w, h, d=0, steps=2):
        P = [(u + x, z + y) for x, y in s.arch(w, h)]; n = 5; m = 8
        for i in range(n): # boards
            c = tint(C[('oak', 'oak2')[i % 2]], .01)
            for j in range(m): z0, z1 = h * j / m, h * (j + 1) / m; a, b = s.half(w, h, z0), s.half(w, h, z1); q = [(u + a * (-1 + 2 * i / n), d + .008, z + z0), (u + a * (-1 + 2 * (i + 1) / n), d + .008, z + z0), (u + b * (-1 + 2 * (i + 1) / n), d + .008, z + z1), (u + b * (-1 + 2 * i / n), d + .008, z + z1)]; s.poly(q if b > 1e-4 else q[:3], V((0, 1, 0)), c)
        for t in (.2, .58): s.box(u - w * .47, u + w * .2, d + .004, d + .014, z + h * t, z + h * t + .016, 'gold2', .003)
        s.sweep(P, [(-.001, d + .006), (-.001, d + .03), (.012, d + .036), (.013, d + .052), (.022, d + .058), (.036, d + .058), (.042, d + .05), (.042, d - .004)], 'pale'); s.ball(u + w * .30, d + .018, z + h * .42, .012, 'gold', 6)
        for i in range(steps): s.box(u - w * .75 - i * .03, u + w * .75 + i * .03, d, d + .10 + i * .06, z - .035 * (i + 1), z - .035 * i, ('pale', 'pale2')[i % 2], .006)
    # ---- roofs
    def tile(s, *a, **k): o = s.ao; s.ao = .5; s.tile_(*a, **k); s.ao = o
    def tile_(s, p, eu, ev, w, l, c, top=None, thick=.013): # a slate, rounded at the lower end; p is the middle of that end
        n = eu.cross(ev).normalized(); n = n if n.z > 0 else -n; top = w if top is None else top; k = w * .34; a = w / 2; lo = [(-a, k), (-a + k * .22, k * .32), (-a + k * .75, 0), (a - k * .75, 0), (a - k * .22, k * .32), (a, k)]; up = n * thick; P = lambda x, y: p + eu * x + ev * y; hi = [P(-top / 2, l), P(top / 2, l)]
        f = [P(*q) + up * 1.9 for q in lo]; s.poly(f + hi[::-1], n, [mul(c, .93)] * 6 + [c] * 2)
        for i in range(5): q = (f[i + 1] - f[i]).cross(n); s.poly([f[i], f[i + 1], f[i + 1] - up * 1.6, f[i] - up * 1.6], q if q.dot(-ev + eu * (i - 2) * .5) > 0 else -q, mul(c, .86))
    def slate(s, base=None): b = col(base or 'slate'); k = R.choice((-.045, -.02, 0, 0, .02, .045, .07)); return Q((min(1, max(0, q + k * f)) for q, f in zip(b, (1.0, 1.1, .8))), b.name)
    def slope(s, p0, eu, ev, L, run, keep=None, tw=.105, tl=.098, c=None, cut=None): # one side of a roof, from the eave up
        p0, eu, ev = V(p0), V(eu).normalized(), V(ev).normalized(); n = eu.cross(ev); n = n if n.z > 0 else -n; k = max(2, round(L / tw)); tw = L / k; rows = max(2, round(run / tl)); tl = run / rows
        A, B = max(1, round(L / .1)), max(1, round(run / .1)); q = lambda x, y: p0 + eu * L * x / A + ev * run * y / B; under = mul(col(c or 'slate'), .88); o = s.ao; s.ao = .5
        for i in range(A):
            for j in range(B): cut and cut(q(i + .5, j + .5)) or s.poly([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], n, under)
        s.ao = o
        for r in range(rows):
            for j in range(k + r % 2):
                w = tw; x = tw * (j + (.5 if r % 2 == 0 else 0))
                if r % 2 and j in (0, k): w = tw / 2; x = tw * .25 if j == 0 else L - tw * .25
                p = p0 + eu * x + ev * (tl * r - .012)
                if keep and not keep(p + ev * tl * .5): continue
                s.tile(p, eu, ev, w * .975, tl * 1.45, s.slate(c))
    def ridge(s, a, b, r=.024, c='ridge'): # round tiles along the top
        a, b = V(a), V(b); L = (b - a).length; e = (b - a) / L; side = e.cross(V((0, 0, 1))).normalized(); up = side.cross(e); n = max(1, round(L / .13))
        for i in range(n):
            for (t0, t1, q) in ((i / n, (i + .86) / n, r), ((i + .86) / n, (i + 1) / n, r * 1.18)):
                for j in range(5): g = lambda k: side * math.cos(pi * k / 5) + up * math.sin(pi * k / 5); s.poly([a + e * L * t0 + g(j) * q, a + e * L * t1 + g(j) * q, a + e * L * t1 + g(j + 1) * q, a + e * L * t0 + g(j + 1) * q], [g(j), g(j), g(j + 1), g(j + 1)], c)
    def coping(s, w, h, z=0, d0=-.05, d1=.045, lift=.055, foot=True, crockets=0, c='pale'): # the stone edge of a gable
        t = lift; a = .006; s.sweep([(-w / 2, z), (0, z + h), (w / 2, z)], [(-.028, d0), (-.028, d1 - a), (-.028 + a, d1), (t - .018, d1), (t - .012, d1 - .010), (t, d1 - .014), (t, d0 + .014), (t - .012, d0 + .01), (t - .018, d0)], c, tube=True); A = math.atan2(h, w / 2)
        if foot: [s.box(q * w / 2 - .038, q * w / 2 + .038, d0 - .004, d1 + .012, z - .055, z + .045, c, .008) for q in (-1, 1)]
        for q in (-1, 1):
            for i in range(crockets): f = (i + .7) / (crockets + .4); x, zz = q * w / 2 * (1 - f) + q * (t + .008) * math.sin(A), z + h * f + (t + .008) * math.cos(A); s.ball(x, (d0 + d1) / 2, zz, .019, c, 7); s.ball(x + q * .012, (d0 + d1) / 2, zz + .016, .012, c, 6)
    def finial(s, x, y, z, k=1.0, c='gold'): s.lathe(x, y, [(a * k, z + b * k) for a, b in ((.020, -.012), (.022, 0), (.012, .010), (.010, .024), (.026, .034), (.029, .044), (.024, .054), (.011, .064), (.013, .072), (.007, .084), (0, .172))], c, 9)
    def cross(s, x, y, z, k=1.0, c='pale'): s.lathe(x, y, [(a * k, z + b * k) for a, b in ((.022, -.01), (.016, .02), (.012, .05), (.030, .062), (.032, .074), (.014, .086), (.012, .105), (.019, .114), (.0, .16))], c, 8, smooth=True)
    def pier(s, x, y, z1, w=.12, bands=(), spire=.30, z0=0, base=True, c='pale', tip='gold', roof='slate'): # a corner of cut stone, from the ground to its little spire
        h = w / 2; p = []
        if base: s.lathe(x, y, [(h + .040, z0), (h + .040, z0 + .085), (h + .014, z0 + .125)], 'base'); p = [(h + .014, z0 + .125), (h + .014, z0 + .20), (h, z0 + .225)]
        else: p = [(h, z0)]
        for b in sorted(bands): p += [(h, b - .03), (h + .018, b - .012), (h + .018, b + .012), (h, b + .040)]
        p += [(h, z1 - .055), (h + .010, z1 - .042), (h + .024, z1 - .022), (h + .024, z1), ]; s.lathe(x, y, p, c)
        for i in range(max(1, int((z1 - z0) / .13))): pass
        if spire: s.lathe(x, y, [(h + .016, z1 - .002), (h + .016, z1 + .012), (h + .002, z1 + .030), (h * .62, z1 + spire * .42), (.008, z1 + spire)], [roof, mul(col(roof), .96), roof, roof], 4, .003); (s.finial if tip == 'gold' else s.cross)(x, y, z1 + spire, .95 * max(.8, w / .12))
    def cone(s, x, y, z, r, h, c=None, tw=.075, fin=1.2): # slates round and round, and the foot swings out
        f = lambda t: r * ((1 - t) * .90 + .10 * (1 - t) ** 5) + .004; s.lathe(x, y, [(f(i / 8) - .008, z + h * i / 8) for i in range(9)], 'ridge', 16); rows = max(4, round(h / .085)); s.lathe(x, y, [(r * .86, z - .016), (r + .004, z - .010), (r + .004, z + .004)], 'ridge', 20)
        for i in range(rows):
            t0, t1 = i / rows, (i + 1) / rows; a, b = f(t0), f(min(1, t0 + 1.4 / rows)); m = max(5, round(2 * pi * a / tw)); o = (i % 2) * .5
            for j in range(m):
                g = 2 * pi * (j + o) / m; e = V((math.cos(g), math.sin(g), 0)); eu = V((-e.y, e.x, 0)); p = V((x, y, z + h * t0)) + e * a; q = V((x, y, z + h * min(1, t0 + 1.4 / rows))) + e * b; ev = q - p; l = ev.length; s.tile(p, eu, ev / l, 2 * a * math.tan(pi / m) * 1.0, l, s.slate(c), 2 * b * math.tan(pi / m), .008)
        s.lathe(x, y, [(.022 * fin, z + h * .93), (.010 * fin, z + h + .012)], 'gold', 9); s.finial(x, y, z + h, fin)
    def spire(s, x, y, z, w, h, c=None, n=4, tw=.09, hips='pale', fin=2.0): # cut into n sides, with a stone rib on every edge
        A = w / 2; f = lambda t: A * ((1 - t) * .93 + .07 * (1 - t) ** 6) + .003; rows = round(h / .092); s.lathe(x, y, [(f(i / 8) - .008, z + h * i / 8) for i in range(9)], 'ridge', n, .001)
        for q in range(n):
            g = 2 * pi * q / n - pi / 2; e = V((math.cos(g), math.sin(g), 0)); eu = V((-e.y, e.x, 0))
            for i in range(rows):
                t0, t1 = i / rows, min(1, (i + 1.4) / rows); a, b = f(t0), f(t1); W, W2 = 2 * a * math.tan(pi / n), 2 * b * math.tan(pi / n); m = max(1, round(W / tw)); p = V((x, y, z + h * t0)) + e * a; u = V((x, y, z + h * t1)) + e * b; ev = u - p; l = ev.length; k = m + (i % 2 if m > 1 else 0)
                for j in range(k):
                    ww = W / m; xx = -W / 2 + ww * (j + (.5 if k == m else 0))
                    if k > m and j in (0, m): ww /= 2; xx = -W / 2 + ww / 2 if j == 0 else W / 2 - ww / 2
                    s.tile(p + eu * xx, eu, (u + eu * xx * W2 / W - p - eu * xx) / l, ww * .98, l, s.slate(c), ww * W2 / W, .010)
            g += pi / n; e = V((math.cos(g), math.sin(g), 0)); k = 1 / math.cos(pi / n); side = V((-e.y, e.x, 0))
            for i in range(10):
                P, Q = [V((x, y, z + h * t)) + e * (f(t) * k + .006) for t in (i / 10, (i + 1) / 10)]; r = .014; o = e * r
                for a, b, nn in ((-side * r - o, -side * r * .5 + o * .8, -side + e * .4), (-side * r * .5 + o * .8, side * r * .5 + o * .8, e), (side * r * .5 + o * .8, side * r - o, side + e * .4)): s.poly([P + a, P + b, Q + b, Q + a], nn, hips)
        s.lathe(x, y, [(.034, z + h * .955), (.036, z + h * .97), (.016, z + h + .01)], 'gold', 10); s.finial(x, y, z + h, fin)
    def turret(s, x, y, z, h, r=.12, roof=.5, c='wall', lights=(0, 1, 2, 3, 4), hang=.26, off=0): # grows out of a corner on a stone foot
        s.lathe(x, y, [(.012, z - hang), (.030, z - hang + .02), (.022, z - hang + .035), (r * .45, z - hang * .55), (r * .52, z - hang * .52), (r * .52, z - hang * .45), (r * .82, z - hang * .20), (r * .90, z - hang * .17), (r * .90, z - hang * .10), (r + .014, z - .012), (r + .020, z), (r + .020, z + .014), (r, z + .028)], 'pale', 20); k = max(2, round(h / .1)); s.lathe(x, y, [(r, z + .028 + (h - .06) * i / k) for i in range(k + 1)], c, 20)
        s.lathe(x, y, [(r, z + h - .07), (r + .012, z + h - .058), (r + .012, z + h - .040), (r + .022, z + h - .030), (r + .022, z + h)], 'pale', 20); s.cone(x, y, z + h, r + .042, roof)
        for i in lights: 
            a = pi * .4 * i + off
            with s.spin(x, y, a): s.window(0, z + h * .26, .042, h * .46, r - .003, two=False, sill=False, dk=.45)
    def spin(s, x, y, a): u = V((math.cos(a), math.sin(a), 0)); d = V((math.sin(a), -math.cos(a), 0)); s.T.append(s.T[-1] @ M(((u.x, d.x, 0, x), (u.y, d.y, 0, y), (0, 0, 1, 0), (0, 0, 0, 1)))); return s
    # ---- furniture of a wall
    def rail(s, u0, u1, d, z, h=.12, posts=True, c='pale'): # small pointed arches under a handrail
        L = u1 - u0; n = max(1, round(L / .062)); w = L / n; s.box(u0, u1, d - .018, d + .018, z + h - .022, z + h, c, .005); s.box(u0, u1, d - .014, d + .014, z, z + .016, c, .004); hh = h - .038
        for i in range(n): s.sweep([(u0 + w * (i + .5) + x, z + .016 + y) for x, y in s.arch(w * .74, hh, 3)], [(0, d - .008), (0, d + .008), (w * .13 + .001, d + .008), (w * .13 + .001, d - .008)], c, tube=True)
        for i in range(n + 1): s.box(u0 + w * i - .006, u0 + w * i + .006, d - .007, d + .007, z + .016, z + h - .02, c, 0, skip=((2, 1), (2, -1)))
    def balcony(s, u, z, w, deep=.15, d=0):
        a, b = u - w / 2, u + w / 2; s.box(a - .02, b + .02, d - .01, d + deep + .02, z - .035, z, 'pale', .008); s.box(a, b, d - .01, d + deep - .01, z - .055, z - .035, 'pale2', .006)
        for q in (a + .05, b - .05): s.sweep([(q - .02, z - .055), (q + .02, z - .055)], [(0, d + deep * .75), (-.03, d + deep * .75), (-.05, d + deep * .55), (-.09, d + deep * .3), (-.13, d + .02), (-.14, d - .01), (0, d - .01)], 'pale2', tube=True)
        s.rail(a + .012, b - .012, d + deep, z, .115)
        for q in (a, b):
            s.lathe(q, d + deep, [(.017, z), (.017, z + .120), (.023, z + .126), (.023, z + .138), (.0, z + .160)], 'pale', 4, .004)
            with s.side(q, d + deep): s.rail(.0, deep - .01, 0, z, .115)
    def side(s, u, d): s.T.append(s.T[-1] @ M(((0, 1, 0, u), (-1, 0, 0, d), (0, 0, 1, 0), (0, 0, 0, 1)))); return s
    def banner(s, *a, **k): o = s.ao; s.ao = .15; s.banner_(*a, **k); s.ao = o
    def banner_(s, u, z, w=.10, h=.27, d=0): # gold cloth, a blue crest, a dark seam
        s.lathe_u(u - w / 2 - .022, u + w / 2 + .022, d + .038, z, .0065, 'gold2'); a = w / 2; e = d + .034; f = lambda x, y, o=0: (u + x, e + .006 * math.sin(y / h * 7) * (y / h) + o, z - y)
        for i in range(6):
            y0, y1 = h * .84 * i / 6, h * .84 * (i + 1) / 6; s.poly([f(-a, y0), f(a, y0), f(a, y1), f(-a, y1)], V((0, 1, .1)), 'banner')
            for q in (-1, 1): s.poly([f(q * a, y0, .0015), f(q * (a - .009), y0, .0015), f(q * (a - .009), y1, .0015), f(q * a, y1, .0015)], V((0, 1, 0)), 'gold2')
        b = h * .84
        for q in (-1, 1): s.poly([f(q * a, b), f(0, b), f(0, h * .88), f(q * a, h)], V((0, 1, 0)), 'banner'); s.poly([f(q * a, h, .0015), f(0, h * .88, .0015), f(0, h * .84, .0015), f(q * a, h - .012, .0015)], V((0, 1, 0)), 'gold2')
        k = w * .29; y = h * .22; s.poly([f(-k, y, .004), f(k, y, .004), f(k, y + k * 1.3, .004), f(k * .6, y + k * 2.1, .004), f(0, y + k * 2.6, .004), f(-k * .6, y + k * 2.1, .004), f(-k, y + k * 1.3, .004)], V((0, 1, 0)), 'crest')
        for x, yy, r in ((0, .75, .34), (-.42, 1.05, .22), (.42, 1.05, .22), (0, 1.55, .26)): q = k * r; s.poly([f(k * x, y + k * yy - q * 1.5, .0055), f(k * x + q, y + k * yy, .0055), f(k * x, y + k * yy + q * 1.3, .0055), f(k * x - q, y + k * yy, .0055)], V((0, 1, 0)), 'white')
    def lathe_u(s, u0, u1, d, z, r, c, n=6): # a rod along the wall
        for i in range(n): g = lambda k: V((0, math.cos(2 * pi * k / n), math.sin(2 * pi * k / n))); s.poly([V((u0, d, z)) + g(i) * r, V((u1, d, z)) + g(i) * r, V((u1, d, z)) + g(i + 1) * r, V((u0, d, z)) + g(i + 1) * r], [g(i), g(i), g(i + 1), g(i + 1)], c)
        [s.ball(q, d, z, r * 1.9, 'gold', 6) for q in (u0, u1)]
    def lamp(s, u, d, z, k=1.0, post=False): # six panes in an iron cage
        if post: s.lathe(u, d, [(.045, 0), (.045, .03), (.03, .045), (.026, .09), (.032, .10), (.014, .125), (.011, z - .06), (.022, z - .05), (.026, z - .035), (.010, z - .025)], 'pale', 10)
        else: s.box(u - .007, u + .007, 0, d + .008, z + .092, z + .106, 'iron', .003); s.box(u - .012, u + .012, 0, .01, z + .06, z + .13, 'iron', .003); s.lathe(u, d, [(.004, z + .06), (.004, z + .095)], 'iron', 5, smooth=True)
        cc = 'iron' if not post else 'pale2'; s.lathe(u, d, [(.010 * k, z - .034 * k), (.022 * k, z - .02 * k), (.024 * k, z - .012 * k)], cc, 6, .002); s.lathe(u, d, [(.020 * k, z - .012 * k), (.030 * k, z + .036 * k)], Q((1, .84, .5), 'glow'), 6, .001); s.lathe(u, d, [(.042 * k, z + .034 * k), (.038 * k, z + .044 * k), (.012 * k, z + .072 * k), (.0, z + .082 * k)], cc, 6, .002)
        [s.box(-.002, .002, -.002, .002, -.012 * k, .036 * k, cc, 0, o=(u + math.cos(a) * .030 * k, d + math.sin(a) * .030 * k, z)) for a in [pi / 3 * i + pi / 6 * 0 for i in range(6)]]
        if post: s.finial(u, d, z + .078 * k, .55 * k)
    def dormer(s, u, z, w, h, gh, d=0, back=.45, win=True, pin=True, c=None): # a stone gable that breaks through the eave, with its own small roof
        with s.shift(u, d):
            s.wall(-w / 2, w / 2, z - .03, z + h, .03, stones=.3); s.gable(w, gh, .03, z=z + h); [s.poly([(q * w / 2, .03, z - .2), (q * w / 2, -back, z - .2), (q * w / 2, -back, z + h), (q * w / 2, .03, z + h)], V((q, 0, 0)), 'wall') for q in (-1, 1)]
            s.coping(w + .02, gh + .02, z + h, -.03, .055, .034, foot=False, crockets=3); s.cross(0, .012, z + h + gh + .05, .85); run = math.hypot(w / 2 + .03, gh * (1 + .06 / w))
            for q in (-1, 1): s.slope((q * (w / 2 + .03), -back, z + h - gh * .06 / w), (0, 1, 0), (-q * (w / 2), 0, gh), back - .02, run, tw=.09, tl=.085, c=c)
            s.ridge((0, -back, z + h + gh + .012), (0, -.03, z + h + gh + .012), .018)
            if win: s.window(0, z + .02, w * .50, h + gh * .34, .03, hood=False)
            if pin: [s.pinnacle(q * (w / 2 + .012), .02, z - .06, z + h + .06) for q in (-1, 1)]
    def pinnacle(s, x, y, z0, z1, w=.05, h=.10, c='pale'): a = w / 2; s.lathe(x, y, [(a * .3, z0 - .05), (a, z0), (a, z1 - .02), (a + .008, z1 - .012), (a + .008, z1), (a * .8, z1 + .012), (.007, z1 + h)], c, 4, .004); s.cross(x, y, z1 + h, .55, c)
    def shift(s, u, d, z=0): s.T.append(s.T[-1] @ M.Translation((u, d, z))); return s
    def tree(s, x, y, z=0, r=.12, h=.30): # a clipped tree in a stone pot
        s.lathe(x, y, [(.050, z), (.058, z + .012), (.052, z + .022), (.068, z + .075), (.074, z + .078), (.074, z + .092), (.060, z + .092)], 'pale', 12); s.lathe(x, y, [(.058, z + .086), (0, z + .092)], 'soil', 12); s.lathe(x, y, [(.012, z + .08), (.010, z + h)], 'oak2', 7, smooth=True)
        s.hedge(x, y, z + h + r * .8, r)
    def hedge(s, x, y, z, r, n=0): # many small leaves instead of one smooth ball
        s.ball(x, y, z, r * .93, mul(C['leaf'], .78), 10); N = n or int(300 * (r / .12) ** 1.6)
        for i in range(N):
            t = math.acos(1 - 2 * (i + .5) / N); a = pi * (1 + 5 ** .5) * i; e = V((math.cos(a) * math.sin(t), math.sin(a) * math.sin(t), math.cos(t))); u = e.cross(V((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1)))).normalized(); w = e.cross(u); p = V((x, y, z)) + e * r * R.uniform(.93, 1.02); q = r * .15 + .004; k = tint(C[R.choice(('leaf', 'leaf', 'leaf2'))], .035); nn = (e + w * .25).normalized(); s.poly([p - u * q, p + w * q * .55 + e * q * .4, p + u * q, p - w * q * .55], nn, k)
    def clock(s, *a, **k): o = s.ao; s.ao = 0; s.clock_(*a, **k); s.ao = o
    def clock_(s, u, z, r, d=0):
        n = 28; s.poly([(u + r * math.cos(2 * pi * i / n), d + .010, z + r * math.sin(2 * pi * i / n)) for i in range(n)], V((0, 1, 0)), 'white'); s.ring(u, z, r, [(-.012, d + .010), (-.010, d + .022), (0, d + .030), (.012, d + .030), (.018, d + .018), (.018, d - .004)], 'gold', n)
        for i in range(12): a = pi / 6 * i; e = V((math.sin(a), 0, math.cos(a))); f = V((math.cos(a), 0, -math.sin(a))); b = V((u, d + .012, z)); g = .008 if i % 3 == 0 else .004; s.poly([b + e * r * .70 - f * g, b + e * r * .70 + f * g, b + e * r * .88 + f * g, b + e * r * .88 - f * g], V((0, 1, 0)), 'dark')
        for a, l, g in ((-1.05, .48, .009), (.62, .70, .006)): e = V((math.sin(a), 0, math.cos(a))); f = V((math.cos(a), 0, -math.sin(a))); b = V((u, d + .015, z)); s.poly([b - e * r * .12 - f * g, b - e * r * .12 + f * g, b + e * r * l, ], V((0, 1, 0)), 'crest')
        s.ball(u, d + .016, z, .012, 'gold', 6)
