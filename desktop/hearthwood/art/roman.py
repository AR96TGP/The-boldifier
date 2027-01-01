# The empire at the level of the sample palace: the stone kit of the kingdom learns Roman. White marble, honey stone, gold domes, round arches, columns, low roofs with barrel tiles.
# python roman.py part parts [folder] [names]   writes models/empire/*.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import royal; from royal import *; import royal, fine, sharp, village, props, homes, buildings, recipes, river, friends
from royal import new, paint; _pal = fine._pal; cos, sin = math.cos, math.sin; E = lambda a: V((cos(a), sin(a), 0)); Z = V((0, 0, 1))
MARBLE = dict(wall=('#F5ECDD', 'gwall'), wall2=('#FBF4E8', 'gwall'), wall3=('#E4D8C5', 'gwall'), gwall='#EDE5D8', gwall2='#F4EEE3', gwall3='#D9CDBA', pale=('#E3C08A', 'pale'), pale2=('#D6AE74', 'pale2'), pale3=('#C89C62', 'pale2'), base='#DCC9A8', base2='#D2BD99', base3='#E4D4B8', marble=('#FDF7EC', 'gwall'), marble2=('#EAE1D2', 'gwall'), oak='#8A4B2A', oak2='#7A3F22',
    banner=('#8C3F86', 'cloth1'), crest=('#F2BE45', 'cloth1'), pave=('#E6DCCB', 'slab1'), pave2=('#DACDB8', 'slab2'), pave3=('#EFE7DA', 'slab3'), cobble=('#E6DCCB', 'slab1'), cobble2=('#DACDB8', 'slab2'), goldd=('#FFD468', 'gold'), goldr=('#F4B94A', 'gold2'), gold=('#FFD468', 'gold'), gold2=('#F4B94A', 'gold2'))
paint(**MARBLE); sharp.JEWEL[:] = [sharp.rgb(h, 'stained') for h in ('#2F5E9E', '#3B74B4', '#2A4F8C', '#4A8AC4', '#33689F', '#3F7DB8')]
royal.STEEP, royal.SMALL = .74, 1.05
def arch(w, h, n=6, sharp=1.12): r = w / 2; f = max(0, h - r); l = [(-r * cos(pi * i / (2 * n)), f + r * sin(pi * i / (2 * n))) for i in range(2 * n + 1)]; return [(-r, 0)] + l + [(r, 0)]
def half(w, h, z, sharp=1.12): r = w / 2; f = h - r; return r if z <= f else math.sqrt(max(0, r * r - (z - f) ** 2))
Kit.arch = staticmethod(arch); Kit.half = staticmethod(half)
def window(s, u, z, w, h, d=0, two=True, sill=True, flowers=False, hood=False, c='pale', dk=1.0): # a round arch of cut stone with a keystone, blue panes, a fan on top
    P = lambda l, du=0, dz=0: [(u + x + du, z + y + dz) for x, y in l]; e = .018 if w > .1 else .013; A = s.arch(w, h, 5); f = h - w / 2; g = .0050 if w > .1 else .0038
    s.glass(u, z, w, h, d + .006); s.sweep(P(A), [(-.001, d + .004), (-.001, d + .020 * dk), (e * .4, d + .026 * dk), (e * 1.1, d + .026 * dk), (e * 1.3, d + .034 * dk), (e * 1.7, d + .030 * dk), (e * 1.7, d - (.004 if dk == 1 else .02))], c)
    bar = lambda a, b: s.sweep(P([a, b]), [(-g, d + .004), (-g, d + .016), (g, d + .016), (g, d + .004)], 'marble', tube=True)
    bar((0, 0), (0, f)); bar((-w / 2, f), (w / 2, f)); w > .1 and [bar((0, f), (sin(a) * w * .47, f + cos(a) * w * .47)) for a in (-.75, 0, .75)]; f > .12 and bar((-w / 2, f * .5), (w / 2, f * .5))
    q = e * 1.7; k = w * .085 + .006; s.poly_ = None; s.box(u - k, u + k, d - .01, d + .046 * dk, z + h - .004, z + h + q + .014, 'pale2', .004)
    if w > .09: [s.box(u + g_ * (w / 2 + e * .85) - e * 1.05, u + g_ * (w / 2 + e * .85) + e * 1.05, d - .01, d + .042 * dk, z + f - .012, z + f + .008, 'marble', .003) for g_ in (-1, 1)]
    if hood: # a small cornice that stands on two brackets
        H = z + h + q + .016; W = w / 2 + .050; s.sweep([(u - W, H), (u + W, H)], [(0, d - .004), (0, d + .030), (.010, d + .034), (.014, d + .054), (.026, d + .058), (.032, d + .044), (.034, d - .004)], 'marble', tube=True)
    if sill: s.box(u - w / 2 - .038, u + w / 2 + .038, d - .01, d + .054, z - .028, z - .002, 'marble', .006); [s.box(u + g_ * w * .40 - .012, u + g_ * w * .40 + .012, d - .01, d + .036, z - .052, z - .028, c, .005) for g_ in (-1, 1)]
    if flowers:
        n = max(4, round(w / .030))
        for i in range(n): x = u + w * 1.05 * ((i + .5) / n - .5); s.ball(x, d + .042 + R.uniform(-.006, .006), z + .012, .017, tint(C[R.choice(('leaf', 'leaf2'))]), 6); s.ball(x + .006, d + .050, z + .026 + R.uniform(-.004, .006), .0125, R.choice(('rose', 'white', 'orange', 'rose')), 6)
        s.leafy((u - w * .4, d + .055, z - .025), .022, 9); s.leafy((u + w * .35, d + .055, z - .035), .020, 8)
Kit.window = window
def tile_(s, p, eu, ev, w, l, c, top=None, thick=.013): # a barrel tile: half a pipe, a little wider below, with a dark mouth
    n = eu.cross(ev).normalized(); n = n if n.z > 0 else -n; top = w if top is None else top; m = 5; a, b = w * .47, top * .43; hi = w * .34; F = lambda t, r, y, u: p + ev * y + eu * (-cos(t) * r) + n * (sin(t) * hi * u + thick * .25)
    A = [F(pi * i / m, a, 0, 1) for i in range(m + 1)]; B_ = [F(pi * i / m, b, l, .80) for i in range(m + 1)]; N = [(-eu * cos(pi * i / m) + n * sin(pi * i / m) * 1.3).normalized() for i in range(m + 1)]
    for i in range(m): s.poly([A[i], A[i + 1], B_[i + 1], B_[i]], [N[i], N[i + 1], N[i + 1], N[i]], [mul(c, .95 if j < 2 else 1.02) for j in range(4)])
    s.poly(A, -ev, mul(c, .62))
Kit.tile_ = tile_
def slope(s, p0, eu, ev, L, run, keep=None, tw=.105, tl=.098, c=None, cut=None): # one side of a roof: straight lines of barrel tiles
    p0, eu, ev = V(p0), V(eu).normalized(), V(ev).normalized(); n = eu.cross(ev); n = n if n.z > 0 else -n; tw *= .82; tl *= 1.30; k = max(2, round(L / tw)); tw = L / k; rows = max(2, round(run / tl)); tl = run / rows
    A, B = max(1, round(L / .1)), max(1, round(run / .1)); q = lambda x, y: p0 + eu * L * x / A + ev * run * y / B; under = mul(col(c or 'slate'), .74); o = s.ao; s.ao = .5
    for i in range(A):
        for j in range(B): cut and cut(q(i + .5, j + .5)) or s.poly([q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], n, under)
    s.ao = o
    for r in range(rows):
        for j in range(k):
            p = p0 + eu * tw * (j + .5) + ev * (tl * r - .010)
            if keep and not keep(p + ev * tl * .5): continue
            s.tile(p, eu, ev, tw * 1.0, tl * 1.12, s.slate(c))
Kit.slope = slope; RIDGE = Kit.ridge; Kit.ridge = lambda s, a, b, r=.024, c='gold': RIDGE(s, a, b, r * .92, 'goldd')
def acro(s, x, y, z, k=1.0): s.lathe(x, y, [(.024 * k, z - .02 * k), (.024 * k, z + .008 * k), (.014 * k, z + .014 * k), (.022 * k, z + .030 * k), (.023 * k, z + .042 * k), (.014 * k, z + .060 * k), (.0, z + .092 * k)], 'goldd', 9, smooth=True) # a golden bud
Kit.acro = acro; Kit.cross = lambda s, x, y, z, k=1.0, c='pale': acro(s, x, y, z, k * 1.1)
def coping(s, w, h, z=0, d0=-.05, d1=.045, lift=.055, foot=True, crockets=0, c='pale'): # the golden edge of a gable, on a honey moulding
    t = lift; s.sweep([(-w / 2, z), (0, z + h), (w / 2, z)], [(-.034, d0), (-.034, d1 - .014), (-.022, d1 - .010), (-.016, d1), (t * .30, d1 + .002), (t * .30, d0)], 'marble', tube=True)
    s.sweep([(-w / 2, z), (0, z + h), (w / 2, z)], [(t * .28, d1 - .030), (t * .28, d1 + .006), (t * .46, d1 + .011), (t * .62, d1 + .006), (t * .70, d1 - .006), (t * .70, d1 - .030)], 'goldd', tube=True); s.sweep([(-w / 2, z), (0, z + h), (w / 2, z)], [(t * .28, d0), (t * .28, d1 - .028), (t * .52, d1 - .030), (t * .52, d0)], 'marble', tube=True)
    if foot: [acro(s, q * (w / 2 - .004), (d0 + d1) / 2, z + t * .62, .95) for q in (-1, 1)]
Kit.coping = coping
def sun(s, u, z, r, d=0, rays=12): # the golden sun of the empire
    s.ball(u, d + .004, z, r * .50, 'goldd', 13, 1.0); o = V((u, d + .006, z)); g = lambda a, q, y=0: o + V((cos(a) * q, y, sin(a) * q))
    for i in range(rays):
        a = 2 * pi * i / rays; q = r * (1.0 if i % 2 == 0 else .78); w = pi / rays * .62; T = g(a, q, 0); M_ = g(a, r * .62, .008 + r * .06); [s.poly([g(a - w * e, r * .50), M_, T], V((0, 1, 0)) + (g(a - pi / 2 * e, 1) - o) * .5, ('goldd', 'goldr')[e > 0]) for e in (-1, 1)]
def banner_(s, u, z, w=.10, h=.27, d=0): # purple cloth with a golden edge and the sun of the empire
    s.lathe_u(u - w / 2 - .022, u + w / 2 + .022, d + .038, z, .0065, 'goldr'); a = w / 2; e = d + .034; f = lambda x, y, o=0: (u + x, e + .006 * math.sin(y / h * 7) * (y / h) + o, z - y); b = h * .84
    for i in range(6): y0, y1 = b * i / 6, b * (i + 1) / 6; s.poly([f(-a, y0), f(a, y0), f(a, y1), f(-a, y1)], V((0, 1, .1)), 'banner'); [s.poly([f(q * a, y0, .0015), f(q * (a - .009), y0, .0015), f(q * (a - .009), y1, .0015), f(q * a, y1, .0015)], V((0, 1, 0)), 'goldr') for q in (-1, 1)]
    for q in (-1, 1): s.poly([f(q * a, b), f(0, b), f(0, h), f(q * a, h * .88)], V((0, 1, 0)), 'banner'); s.poly([f(q * a, h * .88, .0015), f(0, h, .0015), f(0, h - .012, .0015), f(q * a, h * .88 - .012, .0015)], V((0, 1, 0)), 'goldr')
    s.sun(u, z - h * .42, w * .36, e + .005, 10)
Kit.banner_ = banner_
def rosette(s, u, z, r, d=0, petals=6, c='pale'): # where the kingdom had a round window: a honey ring with a sun
    s.poly([(u + r * cos(2 * pi * i / 24), d + .004, z + r * sin(2 * pi * i / 24)) for i in range(24)], V((0, 1, 0)), 'wall3'); f = .018 if r > .06 else .010
    s.ring(u, z, r, [(-.002, d + .002), (-.002, d + .014), (f * .5, d + .024), (f, d + .026), (f * 1.3, d + .016), (f * 1.3, d - .004)], 'pale', 26 if r > .06 else 18); sun(s, u, z, r * .86, d)
Kit.sun = sun; Kit.rosette = rosette
def dome(s, x, y, z, r, tall=1.0, c='goldd', ribs=10, lantern=True, fin=1.0, m=6): # beaten gold in panels, with ribs, a little lantern on top
    n = ribs * 3; P = lambda i, j, q=1.0: V((x, y, z)) + E(2 * pi * i / n) * (r * q * cos(pi / 2 * j / m)) + Z * (r * tall * q * sin(pi / 2 * j / m)); top_ = m - (1 if lantern else 0); o = s.ao; s.ao = .16
    for j in range(top_):
        for i in range(n):
            f = 1.0 if i % 3 == 1 else .965; q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)] if j < m - 1 else [(i, j), (i + 1, j), (i, m)]; s.poly([P(*a) for a in q], [((P(*a) - V((x, y, z))) * 1.0).normalized() for a in q], mul(tint(c, .012), f))
        j and j < m - 1 and s.lathe(x, y, [(r * cos(pi / 2 * j / m) + .001, z + r * tall * sin(pi / 2 * j / m) - .004), (r * cos(pi / 2 * j / m) + .005, z + r * tall * sin(pi / 2 * j / m)), (r * cos(pi / 2 * j / m) - .002, z + r * tall * sin(pi / 2 * j / m) + .006)], 'goldr' if c == 'goldd' else 'goldd', n) if r > .2 else None
    for k_ in range(ribs): s.pipe([P(k_ * 3, j / 2, 1.012) for j in range(top_ * 2 + 1)], max(.006, r * .032), 'goldr' if c == 'goldd' else 'goldd', 5, False)
    s.ao = o; s.lathe(x, y, [(r + .004, z - r * .09), (r + r * .09, z - r * .07), (r + r * .09, z - r * .02), (r + r * .04, z + r * .015), (r, z + r * .03)], 'pale', max(20, n))
    zz = z + r * tall
    if lantern: q = r * .20; s.lathe(x, y, [(q * 1.5, zz - r * .10), (q * 1.5, zz - r * .02), (q * 1.05, zz), (q * .92, zz + q * 1.2), (q * 1.35, zz + q * 1.35), (q * 1.35, zz + q * 1.55)], 'marble', 12); r > .2 and [s.pipe([V((x, y, zz + q * .1)) + E(a) * q * .97, V((x, y, zz + q * 1.1)) + E(a) * q * .90], q * .24, 'stained', 4) for a in [i * pi / 3 for i in range(6)]]; s.lathe(x, y, [(q * 1.25 * cos(i * pi / 10), zz + q * 1.52 + q * 1.35 * sin(i * pi / 10)) for i in range(5)] + [(.0, zz + q * 2.9)], c, 12, smooth=True); zz += q * 2.8
    s.finial(x, y, zz, .9 * fin * max(.55, min(1.6, r / .22)))
Kit.dome = dome
def cone(s, x, y, z, r, h, c=None, tw=.075, fin=1.2): s.lathe(x, y, [(r * .92, z - .02), (r * .92, z + .03)], 'marble', 22); dome(s, x, y, z + .045, r * .93, 1.0, 'goldd', 8 if r < .2 else 12, r > .16, fin * .8)
def spire(s, x, y, z, w, h, c=None, n=4, tw=.09, hips='pale', fin=2.0): # a drum with round windows under a golden dome
    r = w * .455; k = 8; H = w * .30; s.lathe(x, y, [(r * 1.02, z), (r * 1.02, z + .03), (r * .94, z + .045), (r * .94, z + H * .5), (r * .94, z + H - .03), (r * 1.0, z + H - .02), (r * 1.0, z + H)], 'wall', 24)
    for i in range(k):
        a = 2 * pi * (i + .5) / k
        with s.spin(x, y, a): s.window(0, z + .055, r * .26, H - .095, r * .94 + .001, two=False, sill=False, dk=.6)
        e = E(2 * pi * i / k); s.lathe(x + e.x * r * .97, y + e.y * r * .97, [(r * .075, z + .045), (r * .066, z + .06), (r * .058, z + H - .04), (r * .085, z + H - .022)], 'marble', 9)
    dome(s, x, y, z + H + r * .09, r * .98, 1.02, 'goldd', 10 if r > .15 else 8, True, fin * .7)
Kit.cone, Kit.spire = cone, spire
def column(s, x, y, z0, z1, r=.036, c='marble', leaves=True): # base, a shaft with a belly and grooves, a capital with leaves
    h = z1 - z0; s.lathe(x, y, [(r * 1.55, z0), (r * 1.55, z0 + r * .55)], 'pale2', 4, .003); s.lathe(x, y, [(r * 1.42, z0 + r * .5), (r * 1.48, z0 + r * .8), (r * 1.2, z0 + r * 1.1), (r * 1.25, z0 + r * 1.3), (r * 1.02, z0 + r * 1.5)], 'pale', 14); a, b = z0 + r * 1.5, z1 - r * 2.5; m = max(2, round((b - a) / .10)); n = 10
    f = lambda t: r * (1 - .14 * t ** 1.8); P = lambda i, t: V((x, y, a + (b - a) * t)) + E(2 * pi * i / (n * 2)) * f(t) * (1.0 if i % 2 == 0 else .90)
    for j in range(m):
        for i in range(n * 2):
            q = [(i, j / m), (i + 1, j / m), (i + 1, (j + 1) / m), (i, (j + 1) / m)]; e = [E(2 * pi * u / (n * 2)) for u, _ in q]; s.poly([P(*u) for u in q], e, [mul(col(c), 1.0 if u % 2 == 0 else .90) for u, _ in q])
    t = r * .86; s.lathe(x, y, [(t, b - .004), (t * 1.18, b + r * .15), (t * 1.18, b + r * .35), (t * 1.0, b + r * .5), (t * 1.10, b + r * 1.2), (t * 1.55, b + r * 2.0)], 'pale', 12); s.lathe(x, y, [(r * 1.35, b + r * 1.95), (r * 1.55, b + r * 2.1), (r * 1.55, b + r * 2.5)], 'pale2', 4, .003)
    if leaves:
        for i in range(8): a_ = i * pi / 4; e = E(a_); w = E(a_ + pi / 2); o = V((x, y, b + r * .5)); s.poly([o + e * t * 1.02 - w * r * .30, o + e * t * 1.02 + w * r * .30, o + e * t * 1.5 + w * r * .22 + Z * r * 1.0, o + e * t * 1.85 + Z * r * 1.25, o + e * t * 1.5 - w * r * .22 + Z * r * 1.0], (e - Z * .2).normalized(), 'pale')
Kit.column = column
def turret(s, x, y, z, h, r=.12, roof=.5, c='wall', lights=(0, 1, 2, 3, 4), hang=.26, off=0): # a small round temple that grows out of a corner
    s.lathe(x, y, [(.0, z - hang), (.020, z - hang + .012), (.030, z - hang + .030), (.018, z - hang + .046), (r * .45, z - hang * .55), (r * .55, z - hang * .45), (r * .82, z - hang * .20), (r * .90, z - hang * .10), (r + .014, z - .012), (r + .024, z), (r + .024, z + .016), (r * .80, z + .024)], 'pale', 20); s.lathe(x, y, [(r * .66, z + .02 + (h - .05) * i / 4) for i in range(5)], 'stained', 12)
    s.lathe(x, y, [(r * .92, z + .02), (r * .92, z + .10), (r * .98, z + .108), (r * .98, z + .122), (r * .70, z + .124)], 'marble', 18); [column(s, x + cos(a) * r * .84, y + sin(a) * r * .84, z + .122, z + h - .045, .0125, leaves=False) for a in [off + i * pi / 4 for i in range(8)]]
    s.lathe(x, y, [(r * .70, z + h - .048), (r * .98, z + h - .046), (r * .98, z + h - .024), (r * 1.10, z + h - .016), (r * 1.12, z + h), (r * .9, z + h + .006)], 'marble', 20); dome(s, x, y, z + h + .016, r * .98, 1.05, 'goldd', 8, True, .9)
Kit.turret = turret
def rail(s, u0, u1, d, z, h=.12, posts=True, c='marble'): # turned balusters under a broad handrail
    L = u1 - u0; n = max(1, round(L / .050)); w = L / n; s.box(u0, u1, d - .019, d + .019, z + h - .020, z + h, 'marble', .005); s.box(u0, u1, d - .016, d + .016, z, z + .014, 'pale', .004); a, b = z + .014, z + h - .020; H = b - a
    for i in range(n): s.lathe(u0 + w * (i + .5), d, [(.0105, a), (.0060, a + H * .14), (.0115, a + H * .36), (.0100, a + H * .50), (.0048, a + H * .78), (.0090, a + H * .92), (.0100, b)], 'marble', 8, smooth=True)
Kit.rail = rail
def tip(k, x, y, z, w=.074, h=.21, kind='roof', c='pale', down=.10): # a golden bud on a small pedestal
    a = w / 2; k.lathe(x, y, [(a, z - down), (a, z + .010), (a + .010, z + .020), (a + .010, z + .034), (a * .6, z + .044)], 'marble', 4, .004); acro(k, x, y, z + .052, w / .058)
new(royal.tip, tip)
def pier_(k, x, y, z0, z1, w=.082, foot=False): # every corner of a wall is a column
    r = w * .46; lo = z0
    if foot: k.lathe(x, y, [(r * 2.0, z0), (r * 2.0, z0 + .085), (r * 1.6, z0 + .115)], 'base', 4, .006); lo = z0 + .11
    L = z1 - lo; m = max(1, round(L / .52)); [column(k, x, y, lo + L * i / m, lo + L * (i + 1) / m, r) for i in range(m)]
new(royal.pier_, pier_)
def fence(x0, y0, x1, y1, h=.2): # a marble balustrade with golden buds
    L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); n = max(1, round(L / .52)); n0 = len(CUR)
    with Fine() as k:
        k.ao = .5
        with k.at(0, 0, 0, 0): k.box(0, L, -.028, .028, 0, .030, 'marble', .006); [k.rail(L * i / n + .024, L * (i + 1) / n - .024, 0, .030, h * .70) for i in range(n)]
        for i in range(n + 1): k.lathe(L * i / n, 0, [(.038, 0), (.038, .035), (.028, .046), (.028, h * .92), (.037, h * .97), (.037, h * 1.04), (.024, h * 1.08)], 'pale', 4, .003); acro(k, L * i / n, 0, h * 1.10, .55)
    buildings.turn(n0, x0, y0, 0, a)
new(royal.fence, fence)
def tile_c(s): return royal.tile_(fine.KIND[0]) if fine.KIND[0] else col('slate')
def pediment(s, u, z, w, h, d, deep, sun_=True): # a small temple roof that stands out of the wall
    s.sweep([(u - w / 2, z), (u + w / 2, z)], [(0, -.01), (0, deep - .016), (.012, deep - .010), (.018, deep), (.034, deep + .004), (.036, -.01)], 'marble', tube=True); q = z + .034; s.poly([(u - w / 2 + .02, deep - .014, q), (u + w / 2 - .02, deep - .014, q), (u, deep - .014, q + h - .01)], V((0, 1, 0)), 'wall')
    L = math.hypot(w / 2, h); c = col(KIND[0] if False else 'goldr'); ev = V((0, 0, 0))
    for g in (-1, 1): # small tiles in the colour of the roof
        c = tile_c(s); A = V((u + g * (w / 2 + .010), 0, q + .002)); ev = (V((u, 0, q + h + .002)) - A).normalized(); s.poly([(u + g * w / 2, -.01, q), (u + g * w / 2, deep, q), (u, deep, q + h), (u, -.01, q + h)], V((g * h, 0, w / 2)), mul(c, .75)); m = max(2, round(deep / .034)); rows = max(2, round(L / .055))
        for r in range(rows): [s.tile(A + V((0, deep * (j + .5) / m, 0)) + ev * (L + .01) * r / rows, V((0, 1, 0)), ev, deep / m, (L + .01) / rows * 1.12, s.slate(c)) for j in range(m)]
    s.sweep([(u - w / 2 - .006, q), (u, q + h), (u + w / 2 + .006, q)], [(-.006, deep - .010), (-.006, deep + .006), (.003, deep + .010), (.011, deep + .005), (.012, deep - .010)], 'goldd', tube=True); sun_ and sun(s, u, q + h * .38, h * .30, deep - .013, 10); [acro(s, a, deep - .01, b + .012, .50) for a, b in ((u, q + h), (u - w / 2, q), (u + w / 2, q))]
Kit.pediment = pediment
def entry_(s, u, z, w, h, steps, porch, kind, lampy):
    s.door(u, z, w * .94, h * 1.10, 0, 0); [s.box(u - w * .80 - i * .035, u + w * .80 + i * .035, -.01, .13 + i * .055, z - .034 * (i + 1), z - .034 * i - .002, ('marble', 'pale')[i % 2], .006) for i in range(steps)]
    if porch: T = z + h * 1.10 + .050; [column(s, u + q * (w * .5 + .052), .090, z - .002, T, .0175) for q in (-1, 1)]; s.pediment(u, T, w + .20, .085, 0, .125)
    if lampy: s.lamp(u + w / 2 + (.155 if porch else .09), .055, z + h * .62, 1.0)
Fine.entry_ = entry_; Fine.loggia = lambda s, u, z, w, h, deep=.10: (s.balcony(u, z + .004, w * .92, .105), s.window(u, z + .006, w * .46, h * 1.12, 0, sill=False))
def truss_(s, w, h, z=0, win=True): s.gable(w, h, 0, 'wall', z); s.course(-w / 2, w / 2, z - .004, 0, .034, .022); h > .10 and s.rosette(0, z + h * .36, min(.075, h * .24, w * .13), 0)
Fine.truss = truss_
OLD_lid = royal.lid_
def lid_(k, w, d, h, rise, kind, keep=None, ov=.05, ol=.0, tw=.078, deep=.030): OLD_lid(k, w, d, h, rise * .62, kind, keep, ov, ol, tw, deep)
new(royal.lid_, lid_)
def mill_tower_(kind='red', door=True): # a round tower of marble with a gallery and a golden dome
    with Fine() as k:
        z0, z1, a0, a1 = .10, 1.16, .330, .222; A = lambda z: a0 + (a1 - a0) * (z - z0) / (z1 - z0); k.lathe(0, 0, [(.400, 0), (.400, .05), (.380, .06), (.372, .10), (.345, .135)], 'base', 26); k.ao = .30; k.lathe(0, 0, [(A(z0 + (z1 - z0) * i / 12), z0 + (z1 - z0) * i / 12) for i in range(13)], 'wall', 28); k.ao = 1
        for i in range(24): k.ao = .12; t = i * 2.39996; z = .18 + .84 * ((i * 7) % 24) / 24; k.box(-.042, .042, -.02, .006, z, z + .040, tint(R.choice(('wall2', 'wall3')), .012), .003, ax=(V((-sin(t), cos(t), 0)), V((cos(t), sin(t), 0)), V((0, 0, 1))), o=(A(z + .02) * cos(t) * .994, A(z + .02) * sin(t) * .994, 0), skip=((1, -1),)); k.ao = 1
        for i in range(12): a = 2 * pi * (i + .5) / 12; abs(((a + pi / 2 + pi) % (2 * pi)) - pi) > .45 and column(k, .372 * cos(a), .372 * sin(a), .05, .575, .018)
        k.lathe(0, 0, [(.29, .572), (.392, .575), (.396, .590), (.412, .596), (.416, .612), (.30, .618)], 'marble', 30)
        for i in range(12): # the gallery
            with k.spin(0, 0, 2 * pi * i / 12): k.rail(-.098, .098, .386, .612, .10)
        k.lathe(0, 0, [(A(1.10) - .004, 1.085), (A(1.1) + .016, 1.095), (.250, 1.13), (.272, 1.165), (.276, 1.185), (.262, 1.20)], 'pale', 28)
        for t, z in ((pi * .5, .74), (-pi * .5, .74), (pi, .74), (0, .74)):
            with k.spin(0, 0, t): k.window(0, z, .10, .21, A(z + .1) + .004, two=False, dk=1.0, flowers=t == 0)
        with k.at(0, -A(.25) - .004, 0, 0): (k.entry(0, .13, .165, .31, 3, False, kind, False) if door else k.window(0, .25, .10, .2, two=False))
        dome(k, 0, 0, 1.225, .285, 1.05, 'goldd', 12, True, 1.4); pipe(k, [(0, .10, 1.13), (0, .385, 1.12)], [.034, .030], 'oakd', 10); k.box(-.070, .070, .16, .262, 1.075, 1.20, 'marble', .008)
new(royal.mill_tower_, mill_tower_); new(village.mill_tower, mill_tower_)
if __name__ == '__main__':
    F_ = {k: v for k, v in village.FRIENDS.items() if not k.startswith(royal.PLAIN)}; [d.pop(k) for d in (fine.recipes_, fine.river_) for k in list(d) if k.startswith(royal.PLAIN)]; fine.make({**F_, 'hall_2': royal.LAST['hall_2']})
