# The kingdom at the level of the sample palace: the fine kit learns to speak stone. Everything village.py and ornament.py know how to build follows, a few buildings have a plan of their own here.
# python royal.py part parts [folder] [names]   writes models/royal/*.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import village; from village import *; import village, props, fine, friends, recipes, river, buildings, homes, kit, sharp
from sharp import Kit, M
_pal = fine._pal; _pal()
def paint(**m): # one word, one colour, in every kit; the material stays what it was unless it says so: '#hex' or ('#hex', 'material')
    for k, v in m.items():
        h, n = v if isinstance(v, tuple) else (v, k); PAL[k] = h; sharp.C[k] = sharp.rgb(h, n)
STONE = dict(wall=('#959DAA', 'gwall'), wall2=('#A2A9B4', 'gwall'), wall3=('#878F9D', 'gwall'), gwall='#959DAA', pale='#E8DCC8', pale2='#DACBB5', base='#C3BAB0', base2='#B5ADA6', base3='#CEC5BA', oak='#8F4A24', oak2='#7E3F1E', banner=('#EDB336', 'cloth1'), crest=('#2F5FB3', 'cloth1'), pave=('#D3D0CB', 'slab1'), pave2=('#C4C3C2', 'slab2'), pave3=('#DEDAD3', 'slab3'), cobble=('#D3D0CB', 'slab1'), cobble2=('#C4C3C2', 'slab2'), path=('#D3D0CB', 'slab1'), path2=('#C4C3C2', 'slab2'), path3=('#DEDAD3', 'slab3'), bluesail='#5F88C2')
paint(**STONE); PAL.update(slab1='#D3D0CB', slab2='#C4C3C2', slab3='#DEDAD3'); GOLD = Q(sharp.rgb('#E9AE3C'), 'slate') # what was thatch is slate of gold now
class roofed: # ridges, tips and turrets take the colour of the roof they stand on
    def __init__(s, kind): s.kind = kind
    def __enter__(s): s.old = C['ridge'], C['slate']; c = tile_(s.kind); C['slate'] = c; C['ridge'] = mul(c, .86); return c
    def __exit__(s, *a): C['ridge'], C['slate'] = s.old
def tile_(kind): return GOLD if kind in ('thatch', 'hay') else col(kind)
# ---------------------------------------------------------------- the words of the kit
K = {n: getattr(Fine, n) for n in ('wall', 'gable', 'bar', 'bent', 'moulding', 'corbel')}; STON = Kit.window, Kit.door
def WALL(c): return 'wall' if isinstance(c, str) and c in ('cream', 'cream2') else c
def wall_(s, u0, u1, z0, z1, d=0, c='wall', stones=1.0, dark=True):
    c = WALL(c); K['wall'](s, u0, u1, z0, z1, d, c, stones, dark)
    if c == 'wall':
        for _ in range(int((u1 - u0) * (z1 - z0) * 10 + R.random())): u1 - u0 > .22 and z1 - z0 > .2 and s.stones(R.uniform(u0 + .06, u1 - .12), R.uniform(z0 + .05, z1 - .1), d, u0, u1, z1)
def gable_(s, w, h, d=0, c='wall', z=0): o = s.ao; s.ao = .7; K['gable'](s, w, h, d, WALL(c), z); s.ao = o
def bar_(s, u0, u1, z0, z1, d=.016, c='oakm', ch=.005): # beams that lie become a thin course of pale stone, posts and braces are gone
    if c != 'oakm': K['bar'](s, u0, u1, z0, z1, d, c, ch)
    elif u1 - u0 > z1 - z0: s.course(u0, u1, (z0 + z1) / 2, 0, .020, .012, 'pale')
def bent_(s, p0, p1, bow=.03, t=.026, d=.012, c='oakm', n=5): WOODEN[0] and K['bent'](s, p0, p1, bow, t, d, c, n)
WOODEN = [0]
def moulding_(s, u0, u1, z, h=.05, o=.03, c='oakm'): s.course(u0, u1, z, 0, h * .66, o * .8)
def corbel_(s, u, z, w=.03, h=.11, o=.07, d=0, c='oakd'): K['corbel'](s, u, z, w, h, o, d, 'pale2')
def bay_(s, *a, **k): pass
def bricks_(s, *a, **k): pass
def pane_(s, u, z, w, h, d=0, flat=False, two=None, sill=True, flowers=False, shut=None, trim='trim', hood=False): # a pointed window with coloured glass
    s.window(u, z, w * .96, h * 1.10, d, two=two is not False and w > .105, sill=sill, flowers=flowers, hood=hood or (w > .125 and h > .17), dk=1.0 if w > .08 else .7)
    if shut: [s.banner(u + q * (w / 2 + .085), z + h * 1.02, .070, .215, d) for q in (-1, 1)]
def entry_(s, u, z, w, h, steps, porch, kind, lampy):
    s.door(u, z, w * .94, h * 1.10, 0, 0); [s.box(u - w * .74 - i * .035, u + w * .74 + i * .035, -.01, .10 + i * .06, z - .034 * (i + 1), z - .034 * i - .002, ('pale', 'pale2')[i % 2], .006) for i in range(steps)]
    if porch: # a pointed stone hood with a cross
        H = z + h * .80; W = w / 2 + .085; T = z + h * 1.10 + .115; s.sweep([(u - W, H), (u, T), (u + W, H)], [(-.012, -.004), (-.012, .066), (-.004, .073), (.008, .073), (.015, .064), (.015, -.004)], 'pale'); s.cross(u, .040, T + .006, .62); [s.corbel(u + q * (W - .006), H + .004, .026, .06, .060) for q in (-1, 1)]; [s.ball(u + q * W * (1 - f), .070, H + (T - H) * f + .028, .0105, 'pale', 6) for q in (-1, 1) for f in (.25, .5, .75)]
    if lampy: s.lamp(u + w / 2 + (.13 if porch else .09), .055, z + h * .62, 1.05)
def tips(s, w, h, z, d, k=1.0): s.finial(0, d, z + h + .045, 1.25 * k)
def barge_(s, w, h, z, d, c='oakm', deep=.05): # the stone edge above the roof
    if c != 'oakm': return BARGE(s, w, h, z, d, c, deep)
    f = 1 if w > .55 else .74; s.coping(w, h, z + .012, d - .066 * f, d + .006, .040 * f, foot=w > .3); s.finial(0, d - .03, z + h + .05 * f, 1.2 * f)
BARGE = Fine.barge
def truss_(s, w, h, z=0, win=True): # the triangle: a round window with stone petals
    s.gable(w, h, 0, 'wall', z); s.course(-w / 2, w / 2, z - .004, 0, .030, .016); r = min(.085, h * .17, w * .13)
    if h > .22: s.rosette(0, z + h * .36, r, 0, 6 if r > .05 else 4)
def attic_(s, u, z, w=.19, h=.13, gh=.13, back=.3, kind='roof'): # a pointed window that looks out of the roof
    with s.shift(u, 0), roofed(kind) as c:
        gh = gh * 1.35; s.wall(-w / 2, w / 2, z - .10, z + h, 0, 'cream', stones=0); s.gable(w, gh, 0, 'cream', z + h); [s.poly([(q * w / 2, 0, z - .12), (q * w / 2, -back, z - .12), (q * w / 2, -back, z + h), (q * w / 2, 0, z + h)], V((q, 0, 0)), 'wall3') for q in (-1, 1)]; run = math.hypot(w / 2 + .02, gh * (1 + .04 / w))
        for q in (-1, 1): s.slope((q * (w / 2 + .02), -back, z + h - gh * .04 / w), (0, 1, 0), (-q * (w / 2), 0, gh), back - .02, run, tw=.066, tl=.062, c=c)
        s.ridge((0, -back, z + h + gh + .012), (0, -.02, z + h + gh + .012), .013); s.coping(w + .03, gh * (1 + .03 / w), z + h - .004, -.030, .024, .024, foot=False); s.cross(0, -.003, z + h + gh + .030, .62); s.pane(0, z + .010, w * .52, h + gh * .22, 0, two=False)
        [s.lathe(q * (w / 2 + .002), .004, [(.004, z - .10), (.013, z - .075), (.013, z + h - .01), (.018, z + h), (.018, z + h + .008), (.012, z + h + .016), (.0, z + h + .075)], 'pale', 4, .002) for q in (-1, 1)]
def stack_(s, x, y, z0, z1, w=.105, pots=2): # a chimney of cut stone with a pale head
    a = w / 2; s.lathe(x, y, [(a, z0), (a, z1 - .06)], 'wall', 4, .003); s.lathe(x, y, [(a + .004, z1 - .075), (a + .013, z1 - .066), (a + .013, z1 - .048), (a + .003, z1 - .038), (a + .003, z1 - .010), (a + .020, z1 + .006), (a + .020, z1 + .026), (a - .010, z1 + .038)], 'pale', 4, .004); m = z0 + (z1 - z0) * .45; s.lathe(x, y, [(a + .001, m - .014), (a + .009, m - .008), (a + .009, m + .008), (a + .001, m + .016)], 'pale2', 4, .003)
    for i in range(pots): xx = x + (i - (pots - 1) / 2) * w * .50; s.lathe(xx, y, [(.020, z1 + .03), (.018, z1 + .075), (.024, z1 + .080), (.024, z1 + .092), (.012, z1 + .092)], 'wall3', 10); s.poly([(xx + .013 * math.cos(pi / 4 * q), y + .013 * math.sin(pi / 4 * q), z1 + .0925) for q in range(8)], V((0, 0, 1)), 'iron')
def bay_window_(s, u, z, w, h, o): # an oriel of stone: three tall lights under a small roof
    a = w / 2; q = a - o * .8; P = [(-a, 0), (-q, o), (q, o), (a, 0)]; H = z + h
    for i in range(3):
        (x0, y0), (x1, y1) = P[i], P[i + 1]; e = V((x1 - x0, y1 - y0)); L = e.length; e /= L; n = V((-e.y, e.x)); s.T.append(s.T[-1] @ M(((e.x, n.x, 0, u + (x0 + x1) / 2), (e.y, n.y, 0, (y0 + y1) / 2), (0, 0, 1, 0), (0, 0, 0, 1))))
        s.box(-L / 2, L / 2, -.02, 0, z, H, 'pale', 0); s.course(-L / 2 - .004, L / 2 + .004, z + .012, 0, .022, .012); s.course(-L / 2 - .004, L / 2 + .004, z + h * .30, 0, .020, .014); s.course(-L / 2 - .004, L / 2 + .004, H - .008, 0, .024, .014); m = 2 if i == 1 else 1; W = (L - .02) / m; [s.window(-L / 2 + .01 + W * (j + .5), z + h * .37, W * .62, h * .53, .001, two=False, sill=False, dk=.55) for j in range(m)]; s.T.pop()
    s.poly([(u + x, y, z) for x, y in P], V((0, 0, -1)), 'pale2'); [s.corbel(u + g * q * .8, z - .002, .024, .075, o * .9) for g in (-1, 1)]; k = .125; ov = .016
    T = [(-a - ov, 0), (-q - ov * .5, o + ov), (q + ov * .5, o + ov), (a + ov, 0)]
    with roofed(KIND[0]) as c:
        for i in range(3):
            (x0, y0), (x1, y1) = T[i], T[i + 1]; A, B_ = V((u + x0, y0, H)), V((u + x1, y1, H)); C0, D0 = V((u + x0 * .5, 0, H + k)), V((u + x1 * .5, 0, H + k)); s.poly([A, B_, D0, C0], (B_ - A).cross(C0 - A) * (1 if (B_ - A).cross(C0 - A).z > 0 else -1), mul(c, .85)); rows = 4
            for r in range(rows):
                t0, t1 = r / rows, min(1, (r + 1.4) / rows); p0, p1, q0, q1 = A.lerp(C0, t0), B_.lerp(D0, t0), A.lerp(C0, t1), B_.lerp(D0, t1); L = (p1 - p0).length; m = max(1, round(L / .055)); eu = (p1 - p0).normalized() if L > 1e-5 else V((1, 0, 0))
                for j in range(m): p = p0.lerp(p1, (j + .5) / m); e = q0.lerp(q1, (j + .5) / m) - p; s.tile(p, eu, e.normalized(), L / m * .98, e.length, s.slate(c), (q1 - q0).length / m, .008)
def loggia_(s, u, z, w, h, deep=.10): s.balcony(u, z + .004, w * .92, .105); s.window(u, z + .006, w * .46, h * 1.12, 0, sill=False, hood=True)
Fine.wall, Fine.gable, Fine.bar, Fine.bent, Fine.moulding, Fine.corbel, Fine.bay, Fine.bricks, Fine.pane, Fine.entry_, Fine.barge, Fine.truss, Fine.attic, Fine.stack, Fine.bay_window, Fine.loggia = wall_, gable_, bar_, bent_, moulding_, corbel_, bay_, bricks_, pane_, entry_, barge_, truss_, attic_, stack_, bay_window_, loggia_
LATHE = Kit.lathe
def lathe_(s, x, y, prof, c, n=4, *a, **k): # long smooth pieces get rings, so a dark corner stays in its corner
    if n <= 8 and not isinstance(c, list):
        P = [prof[0]]
        for (r0, z0), (r1, z1) in zip(prof, prof[1:]):
            L = z1 - z0
            if L > .14 and min(r0, r1) > .012: m = max(1, round((L - .05) / .09)); P += [(r0 + (r1 - r0) * t, z0 + L * t) for t in [(.025 + (L - .05) * i / m) / L for i in range(m + 1)]]
            P.append((r1, z1))
        prof = P
    LATHE(s, x, y, prof, c, n, *a, **k)
Fine.lathe = lathe_
class wood: # sheds, stalls and carts stay wood
    def __enter__(s): WOODEN[0] += 1
    def __exit__(s, *a): WOODEN[0] -= 1
def new(old, f): # everywhere the old one was handed on to
    here = os.path.dirname(os.path.abspath(__file__))
    for m in list(sys.modules.values()):
        if getattr(m, '__file__', None) and os.path.dirname(os.path.abspath(m.__file__)) == here and m.__name__ != '__main__' or m is sys.modules[__name__]:
            for k, v in list(vars(m).items()):
                if v is old and k[:4] != 'OLD_': setattr(m, k, f)
def tip(k, x, y, z, w=.074, h=.21, kind='roof', c='pale', down=.10): # a small spire on a corner
    a = w / 2; r = tile_(kind); k.lathe(x, y, [(a, z - down), (a, z + .012), (a + .011, z + .024), (a + .011, z + .040), (a + .002, z + .048)], c, 4, .004); k.lathe(x, y, [(a + .006, z + .046), (a + .004, z + .056), (a * .5, z + .046 + h * .48), (.006, z + .046 + h)], r, 4, .003); k.finial(x, y, z + .046 + h, .72)
def pier_(k, x, y, z0, z1, w=.082, foot=False): # a corner of cut stone
    a = w / 2; lo = z0 + (.13 if foot else 0); hi = z1 - .040; m = max(1, round((hi - lo - .04) / .09)); P = [(a + .030, z0), (a + .030, z0 + .085), (a + .008, z0 + .118), (a, lo)] if foot else [(a, lo)]
    P += [(a, lo + .02 + (hi - lo - .04) * i / m) for i in range(m + 1)] + [(a, hi), (a + .010, z1 - .028), (a + .010, z1 - .008), (a, z1)]; k.lathe(x, y, P, 'pale', 4, .005)
def framed_(k, L, z0, z1, opens=(), style='up', deep=(0, 0)):
    a = L / 2; k.wall(-a, a, z0, z1, 0, 'cream'); k.course(-a, a, z0 + .012, 0, .030, .018); k.course(-a, a, z1 - .016, 0, .026, .014); pier_(k, a - .004, -.004, z0 - .06, z1, .078)
    for m, w, f in opens: f and f(k)
new(village.framed, framed_); framed = framed_
def masonry_(k, u0, u1, z0, z1, d=.012, c=None, h=.045, ends=(0, 0)): # big stones, cut straight
    k.box(u0, u1, -.02, .002, z0, z1, 'base2', 0, skip=((1, -1),)); n = max(1, round((z1 - z0) / .062)); h = (z1 - z0) / n
    for r in range(n):
        x = u0; 
        while x < u1 - .004: L = R.uniform(.10, .19); x2 = x + L if u1 - x - L > .06 else u1; k.box(x + .001, x2 - .001, -.012, d + .004, z0 + h * r + .001, z0 + h * (r + 1) - .001, tint(R.choice(('base', 'base2', 'base3')), .012), .006, skip=((1, -1),)); x = x2
new(village.masonry, masonry_)
def lid_(k, w, d, h, rise, kind, keep=None, ov=.05, ol=.0, tw=.078, deep=.030): # a small roof: slates, a stone edge, a spire on every corner
    if WOODEN[0] or w < .34 or d < .30: return shedroof(k, w, d, h, rise, kind, keep, tw)
    rise *= 1.22 if rise / d > .45 else 1.4; H = d / 2; ov = .045; run = math.hypot(H + ov, rise * (1 + ov / H)); t = rise / H
    with roofed(kind) as c:
        [k.slope((-w / 2 + .02, g * (H + ov), h + .012 - t * ov), (1, 0, 0), (0, -g * H, rise), w - .04, run, keep, tw=tw, tl=tw * .94, c=c) for g in (-1, 1)]; k.ridge((-w / 2, 0, h + rise + .030), (w / 2, 0, h + rise + .030), .020)
        for a, q in ((-1, 3), (1, 1)):
            with k.at(a * w / 2, 0, 0, q): k.gable(d, rise, 0, 'cream', h); k.rosette(0, h + rise * .36, min(.075, rise * .17), 0, 6 if rise > .3 else 4); k.barge(2 * (H + ov * .7), rise * (1 + ov * .7 / H), h - t * ov * .7 + .006, .030)
        [tip(k, a * (w / 2 - .004), b * (H - .004), h + .03, .074, .20, kind) for a in (-1, 1) for b in (-1, 1)]
def shedroof(k, w, d, h, rise, kind, keep, tw): # over open posts: only slates and a thin edge
    H = d / 2; ov, ol = .06, .05; run = math.hypot(H + ov, rise * (1 + ov / H)); L = w + 2 * ol
    with roofed(kind) as c:
        [k.slope((-L / 2, g * (H + ov), h + .012 - rise * ov / H), (1, 0, 0), (0, -g * H, rise), L, run, keep, tw=tw, tl=tw * .94, c=c) for g in (-1, 1)]; k.ridge((-L / 2, 0, h + rise + .030), (L / 2, 0, h + rise + .030), .018)
        for a, q in ((-1, 3), (1, 1)):
            with k.at(a * w / 2, 0, 0, q): W = 2 * (H + ov * .8); r = rise * (1 + ov * .8 / H); z = h - rise * ov * .8 / H; k.sweep([(-W / 2, z), (0, z + r), (W / 2, z)], [(-.020, ol - .014), (-.020, ol + .010), (.010, ol + .010), (.010, ol - .014)], 'pale', tube=True); k.finial(0, ol, z + r + .02, .8)
BOX = Kit.box
def box_(s, u0, u1, d0, d1, z0, z1, c, *a, **k): # corner posts of a hut are stone
    if c in ('oakm', 'oakd', 'white') and not WOODEN[0] and z1 - z0 > .3 and abs(u1 - u0) < .06 and abs(d1 - d0) < .06: c = 'pale'
    BOX(s, u0, u1, d0, d1, z0, z1, c, *a, **k)
Fine.box = box_; village.EDGES = 0; OLD_boards = village.boards
def boards_(k, u0, u1, z0, top_, c=('oakl', 'oakm', 'timber'), w=.046, holes=(), d=.0): # walls of a hut: stone. Doors and small things stay boards
    if not callable(top_): return OLD_boards(k, u0, u1, z0, top_, c, w, holes, d)
    n = max(2, round((u1 - u0) / .055)); W = (u1 - u0) / n; o = k.ao; k.ao = .7
    for i in range(n):
        a, b = u0 + W * i, u0 + W * (i + 1); lo = max([z0] + [h[3] for h in holes if a + W / 2 > h[0] and a + W / 2 < h[1] and h[1] - h[0] > .25 and h[2] - z0 < .05]); ta, tb = top_(a), top_(b); m = max(1, round((max(ta, tb) - lo) / .07)); [k.poly([(a, 0, lo + (ta - lo) * j / m), (b, 0, lo + (tb - lo) * j / m), (b, 0, lo + (tb - lo) * (j + 1) / m), (a, 0, lo + (ta - lo) * (j + 1) / m)], V((0, 1, 0)), 'wall') for j in range(m)]
    k.ao = o; [k.stones(R.uniform(u0 + .04, u1 - .12), R.uniform(z0 + .08, z0 + .3), 0, u0, u1, z0 + .36) for _ in range(2)]
new(village.boards, boards_)
def straw_(k, w, d, h, rise, ov, ol): lid_(k, w, d, h, rise / 1.22, 'thatch')
new(props.straw, straw_)
LID = props.lid; new(props.lid, lid_); lid = lid_
def open_roof_(k, w, d, h, rise, kind, keep=None):
    for a in (-1, 1):
        for b in (-1, 1): x, y = a * w / 2, b * d / 2; k.lathe(x, y, [(.042, 0), (.042, .035), (.030, .055), (.021, .062), (.020, h - .055), (.034, h - .035), (.034, h - .012)], 'pale', 8, .003)
    [k.box(-w / 2 - .04, w / 2 + .04, b * d / 2 - .020, b * d / 2 + .020, h - .020, h + .012, 'pale2', .005) for b in (-1, 1)]; [k.box(a * w / 2 - .018, a * w / 2 + .018, -d / 2, d / 2, h - .020, h + .010, 'pale2', .005) for a in (-1, 1)]
    for a, q in ((-1, 3), (1, 1)):
        with k.at(a * w / 2, 0, 0, q): k.gable(d, rise, .002, 'pale2', h); k.rosette(0, h + rise * .34, min(.05, rise * .16), .002, 4) if rise > .2 else None
    with wood(): lid_(k, w, d, h, rise, kind, keep)
new(props.open_roof, open_roof_)
# ---------------------------------------------------------------- the homes
out = lambda l: .400
OLD_out = fine.out; new(fine.out, out)
def wall(c, k_, l, S, H, r, door, trim):
    w = out(l); z0 = FOOT if l == 1 else top(l - 1); h = H0 if l == 1 else H1; a, b = reach(c, k_, -1, S, w), reach(c, k_, 1, S, w); n0 = len(CUR); R.seed(hash((c, k_, l)) % 9999 + 7); hi = H.get(add(c, D[k_]), 0); u = r.random(); z1 = z0 + h; ea, eb = a - (.02 if a == w else 0), b - (.02 if b == w else 0)
    with Fine() as k:
        with k.at(0, -w, 0, 0):
            k.wall(-a, b, z0 - .01, z1, 0, 'cream')
            if l == 1: k.plinth(-a, b, .115, 0, .034)
            else: k.course(-a, b, z0 + .004, 0, .034, .022)
            k.course(-a, b, z1 - .020, 0, .024, .013); g = z0 + (.145 if l == 1 else .105)
            if b == w and l == H[c]: low = max(hi, H.get(add(c, D[(k_ + 1) % 4]), 0)); pier_(k, b - .006, -.006, 0 if low == 0 else top(low) - .02, z1, .088, low == 0); [k.lathe(b - .006, -.006, [(.043, top(m) - .030), (.056, top(m) - .016), (.056, top(m) + .010), (.043, top(m) + .026)], 'pale', 4, .004) for m in range(low + 1, l)]
            if hi >= 1:
                if hi < l - 1: k.window(0, g, .11, .22, two=False)
            elif door == 'shop': k.shop(-.115, FOOT + .10, .31, .25)
            elif door: k.entry(0, FOOT, .185, .345); k.leafy((-.245, .055, .05), .05, 40); k.leafy((-.315, .045, .035), .035, 26); [k.ball(-.245 + R.uniform(-.04, .04), .10, .07 + R.uniform(-.02, .03), .011, 'rose', 6) for _ in range(6)]; l == 1 and k.window(.29 if False else -.27, g + .03, .055, .17, two=False, sill=False)
            elif l == 1 and u < .30: k.window(0, g, .17, .30, hood=True, flowers=True)
            elif l == 1 and u < .55: k.window(-.10, g, .15, .28, hood=True, flowers=True); k.banner(.17, z1 - .07, .085, .27)
            elif l == 1 and u < .78: k.window(-.02, g, .16, .29, hood=True, flowers=True); k.vine(R.choice((-1, 1)) * (min(a, b) - .10), .0, z1 - .06)
            elif l == 1: k.bay_window(0, z0 + .045, .25, .33, .080)
            elif u < .28: [k.window(q * .125, g, .125, .26, flowers=True) for q in (-1, 1)]
            elif u < .50: k.balcony(0, z0 + .055, .30, .110); k.window(0, z0 + .058, .15, .31, sill=False, hood=True)
            elif u < .78: k.window(0, g, .15, .26, flowers=True, hood=True); [k.banner(q * .205, z1 - .075, .075, .24) for q in (-1, 1)]
            else: k.window(0, g, .17, .27, flowers=True); l < H[c] or k.rosette
    turn(n0, c[0], c[1], 0, k_ * math.pi / 2)
new(fine.wall, wall); homes.wall = recipes.wall = wall
STEEP, SMALL = 1.58, 1.9; _w0 = fine._wing
def _init(s, axis, mid, lo, hi, half, rise, *a): # a gable over the door stands on the wall, not in front of it
    w = out(1); f = lambda x: abs(x - round(x)) < 1e-6; g = lambda x: round(x * 1e6) / 1e6
    if half < .45 and f(lo + w + .13): lo += .13
    if half < .45 and f(hi - w - .13): hi -= .13
    _w0(s, axis, mid, lo, hi, half, rise * (STEEP if half > .3 else SMALL), *a)
def build(s, z, others, high, kind, wh):
    _pal(); n0 = len(CUR); ov = .05; run = math.hypot(s.half + ov, s.rise * (1 + ov / s.half)); lo, hi = s.lo + (.03 if s.openlo else 0), s.hi - (.03 if s.openhi else 0); LL = hi - lo; t = s.rise / s.half; inside = lambda x, y: any(abs(x - c[0]) < .5 - .09 and abs(y - c[1]) < .5 - .09 for c in high); R.seed(int(LL * 1000 + s.mid * 77) % 9999); small = s.half < .35
    def keep(p):
        X, Y = s.world(p.x, p.y); mine = s.at(X, Y, .2); return not (any(o.at(X, Y) > mine + .03 and not (mine < .01 and o.rise < s.rise) for o in others) or inside(X, Y))
    def under(p): X, Y = s.world(p.x, p.y); return not any(o.at(X, Y) > s.at(X, Y, .2) + .10 for o in others)
    def mid(X, Y): return any(o.lo + .12 < (X if o.axis == 'x' else Y) < o.hi - .12 and abs((Y if o.axis == 'x' else X) - o.mid) < o.half + .05 for o in others)
    with Fine() as k, roofed(kind) as c:
        for g in (-1, 1): k.slope((lo, g * (s.half + ov), -t * ov), (1, 0, 0), (0, -g * s.half, s.rise), LL, run, keep, tw=.088, tl=.082, c=c, cut=lambda p: not under(p))
        k.ridge((lo, 0, s.rise + .024), (hi, 0, s.rise + .024), .022 if not small else .016)
        for e, op, sg in ((s.lo, s.openlo, -1), (s.hi, s.openhi, 1)):
            if not op: continue
            with k.at(e, 0, 0, 1 if sg > 0 else 3):
                k.gable(2 * s.half, s.rise, 0, 'cream'); W = 2 * (s.half + ov * .5); k.coping(W, s.rise * W / (2 * s.half), -t * ov * .5, -.050 if not small else -.034, .042 if not small else .034, .050 if not small else .034, foot=not small, crockets=0 if not small else 2); k.finial(0, -.004, s.rise + .075, 1.35 if not small else .9)
                if small: k.window(0, s.rise * .06, .11, s.rise * .56, two=True, sill=True)
                else: k.rosette(0, s.rise * .36, .082, 0, 6)
            if not small: [tip(k, e - sg * .006, g * (s.half - .006), -.004, .088, .25, kind) for g in (-1, 1) if not mid(*s.world(e, g * s.half)) and not inside(*s.world(e, g * s.half))]
        if .35 < s.half < .5: # dormers where nothing else is
            for i in range(int(math.floor(s.lo + .5)), int(math.ceil(s.hi - .5)) + 1):
                for g in (-1, 1):
                    v = s.half * .70; X, Y = s.world(i, g * v); q = R.random()
                    if q > .72 or s.rise < .45 or not (s.lo + .2 < i < s.hi - .2) or any(o.at(X + dx, Y + dy) > -1 for o in others for dx in (-.16, .16) for dy in (-.16, .16)) or inside(X, Y): continue
                    with k.at(i, g * v, 0, 0 if g < 0 else 2): k.attic(0, s.rise * (1 - v / s.half) + .03, .17, .135, .12, .30, kind)
    turn(n0, *(s.world(0, 0)), z + .020, 0 if s.axis == 'x' else math.pi / 2)
homes.Wing.__init__ = _init; homes.Wing.build = build
def pyramid(c, z, half, rise, kind): # the spire of a tower, with a small one on every corner
    _pal(); n0 = len(CUR); H = rise * 1.95
    with Fine() as k, roofed(kind) as q:
        k.lathe(0, 0, [(half, -.06), (half + .012, -.045), (half + .040, -.02), (half + .040, .006), (half - .05, .010)], 'pale', 4, .004); k.spire(0, 0, .008, 2 * half - .015, H, q, 4, .085, 'pale', 1.8)
        [tip(k, a * (half + .004), b * (half + .004), .0, .080 if half > .3 else .060, .24 if half > .3 else .17, kind, down=.0) for a in (-1, 1) for b in (-1, 1)]
        for i in range(4):
            with k.at((0, half, 0, -half)[i], (-half, 0, half, 0)[i], 0, i): half > .3 and (k.T.append(k.T[-1] @ M.Translation((0, -.10, 0))), k.attic(0, .05, .17, .17, .13, .20, kind), k.T.pop())
    turn(n0, c[0], c[1], z, 0)
new(fine.pyramid, pyramid)
def chimney(c, h=.34, w=.15):
    _pal(); x, y, z = c
    with Fine() as k: k.stack(x, y, z - .14, z + h + .06, w * .80, 1 if w < .15 else 2)
new(fine.chimney, chimney)
OLD_home = homes.home
def home(shape, n, kind='roof', turns=0, green=False, seed=1):
    S, H, da, front = OLD_home(shape, n, kind, turns, green, seed); a = heart(S)
    if n >= 2: # turrets on the outer corners of the main house
        done = 0
        for dx, dy in ((1, -1), (-1, -1), (1, 1), (-1, 1)):
            if done == (1 if len(S) < 3 else 2) + (n > 3): break
            if (a[0] + dx, a[1]) in S or (a[0], a[1] + dy) in S or (a[0] + dx, a[1] + dy) in S: continue
            l = min(H[a], 3); w = out(l)
            with Fine() as k, roofed(kind) as c: k.turret(a[0] + dx * (w + .008), a[1] + dy * (w + .008), top(l) - .34, .50, .104, .50, off=.35, hang=.24); done += 1
    return S, H, da, front
new(homes.home, home)
def banner(x, y, z, k_=0, m='royal', h=.34):
    _pal(); n = len(CUR)
    with Fine() as k:
        with k.at(0, 0, 0, 0): k.banner(0, 0, .11, h * .92, 0)
    turn(n, x, y, z, k_ * math.pi / 2)
new(fine.banner, banner)
def tower(x, y, z, h, w=.44, kind='royal', face=True, bell=False): # a slim tower of stone, a clock on each side, an open story for the bell
    _pal(); n0 = len(CUR); a = w / 2; R.seed(int(w * 999))
    with Fine() as k:
        for q in range(4):
            with k.at((0, a, 0, -a)[q], (-a, 0, a, 0)[q], 0, q):
                if bell: k.box(-a, a, -.03, .010, -.02, .05, 'pale2', .005); k.rail(-a + .04, a - .04, -.02, .05, .10); P = [(x_, .05 + y_) for x_, y_ in k.arch(w - .09, h * .86, 6)]; k.sweep(P, [(0, -.03), (0, .008), (.012, .014), (.030, .014), (.030, -.03)], 'pale', tube=True); k.box(-a, a, -.04, .012, h * .93, h, 'pale', .004)
                else:
                    k.wall(-a, a, -.25, h, 0, 'cream'); k.course(-a, a, h - .02, 0, .05, .032); k.course(-a, a, .01, 0, .034, .02)
                    if face: r = w * .27; zc = h * .60; k.clock(0, zc, r); zc - r > .34 and k.window(0, .08, .09, min(.28, zc - r - .14), two=False)
                    else: k.window(0, h * .22, w * .30, h * .58, two=w > .3)
        for s in (-1, 1):
            for t in (-1, 1): k.lathe(s * (a - .004), t * (a - .004), [(.032, -.25 if not bell else -.02), (.032, h - .03), (.040, h - .02), (.040, h)], 'pale', 4, .005)
        if bell: k.lathe(0, 0, [(.070, h * .30), (.066, h * .315), (.052, h * .36), (.042, h * .52), (.034, h * .60), (.012, h * .64), (.0, h * .65)], 'gold', 14); k.ball(0, 0, h * .30, .016, 'gold2', 7); k.box(-a, a, -.012, .012, h * .66, h * .72, 'oakd', .003); k.box(-.008, .008, -.008, .008, h * .62, h * .7, 'iron', 0)
    turn(n0, x, y, z, 0); pyramid((x, y), z + h, w / 2 + .012, w * 1.0, kind)
new(fine.tower, tower)
# ---------------------------------------------------------------- small things
def fence(x0, y0, x1, y1, h=.2): # a balustrade of small pointed arches
    L = math.hypot(x1 - x0, y1 - y0); a = math.atan2(y1 - y0, x1 - x0); n = max(1, round(L / .52)); n0 = len(CUR)
    with Fine() as k:
        with k.at(0, 0, 0, 0): k.box(0, L, -.022, .022, 0, .026, 'pale2', .005); [k.rail(L * i / n + .024, L * (i + 1) / n - .024, 0, .024, h * .74) for i in range(n)]
        for i in range(n + 1): k.lathe(L * i / n, 0, [(.034, 0), (.034, .035), (.026, .046), (.026, h * .95), (.035, h * .99), (.035, h * 1.05), (.022, h * 1.10), (.0, h * 1.36)], 'pale', 4, .003)
    turn(n0, x0, y0, 0, a)
new(props.fence, fence)
def lantern(x, y):
    n0 = len(CUR)
    with Fine() as k: k.lamp(0, 0, .46, 1.15, post=True)
    turn(n0, x, y, 0, 0)
new(props.lantern, lantern)
def post(x, y, h=.66):
    n0 = len(CUR)
    with Fine() as k: k.lathe(0, 0, [(.030, 0), (.030, .03), (.018, .045), (.014, h - .03), (.022, h - .015), (.022, h)], 'pale', 8, .002); k.finial(0, 0, h + .006, .6)
    turn(n0, x, y, 0, 0)
new(props.post, post)
def paved(x0, x1, y0, y1, n, m, seed=1, holes=()): # broad pale slabs
    r = B(seed); dx, dy = (x1 - x0) / n, (y1 - y0) / m
    with Fine() as k:
        for i in range(n):
            for j in range(m):
                x, y = x0 + dx * (i + .5), y0 + dy * (j + .5)
                if not any(abs(x - a) < b and abs(y - c) < d for a, b, c, d in holes): k.box(x - dx / 2 + .003, x + dx / 2 - .003, y - dy / 2 + .003, y + dy / 2 - .003, 0, .026 + r.uniform(-.002, .002), tint(r.choice(('pave', 'pave2', 'pave3')), .01), .006, skip=((2, -1),))
new(recipes.slabs, paved)
def mill_tower_(kind='red', door=True): # round, with buttresses that fly, and a bell of red slates
    with Fine() as k:
        z0, z1, a0, a1 = .10, 1.16, .330, .222; A = lambda z: a0 + (a1 - a0) * (z - z0) / (z1 - z0); k.lathe(0, 0, [(.385, 0), (.385, .10), (.350, .135)], 'base', 24); k.ao = .30; k.lathe(0, 0, [(A(z0 + (z1 - z0) * i / 12), z0 + (z1 - z0) * i / 12) for i in range(13)], 'wall', 28); k.ao = 1
        [k.lathe(0, 0, [(A(z) - .004, z - .024), (A(z) + .016, z - .012), (A(z) + .016, z + .010), (A(z) - .004, z + .024)], 'pale', 28) for z in (.60, 1.12)]; k.lathe(0, 0, [(.225, 1.13), (.262, 1.165), (.268, 1.185), (.262, 1.20)], 'pale', 28)
        for i in range(30): # single stones, a little lighter or darker, on places of their own
            k.ao = .12; t = i * 2.39996; z = .18 + .84 * ((i * 7) % 30) / 30; k.box(-.042, .042, -.02, .007, z, z + .040, tint(R.choice(('wall2', 'wall3')), .012), .003, ax=(V((-math.sin(t), math.cos(t), 0)), V((math.cos(t), math.sin(t), 0)), V((0, 0, 1))), o=(A(z + .02) * math.cos(t) * .994, A(z + .02) * math.sin(t) * .994, 0), skip=((1, -1),)); k.ao = 1
        for i in range(6):
            with k.spin(0, 0, i * pi / 3 + pi / 6):
                k.lathe(0, .455, [(.050, 0), (.050, .07), (.034, .095), (.034, .36), (.043, .372), (.043, .392), (.030, .402), (.0, .50)], 'pale', 4, .004); k.cross(0, .455, .488, .45); k.sweep([(-.016, 0), (.016, 0)], [(.25, .45), (.33, .43), (.41, .375), (.46, .30), (.50, .28), (.52, A(.5) - .02), (.45, A(.5) - .02), (.40, .33), (.36, .37), (.30, .41)][::-1], 'pale2', tube=True)
        for t, z in ((pi * .5, .74), (-pi * .5, .74), (pi, .74), (0, .70)):
            with k.spin(0, 0, t): k.window(0, z, .10, .21, A(z + .1) + .004, two=False, dk=1.0, flowers=t == 0)
        with k.at(0, -A(.25) - .004, 0, 0): (k.entry(0, .13, .165, .31, 3, False, kind, False) if door else k.window(0, .25, .10, .2, two=False))
        with roofed(kind) as c: k.cone(0, 0, 1.195, .33, .56, c, .062, 2.0)
        with k.at(0, 0, 0, 0): pipe(k, [(0, .10, 1.13), (0, .385, 1.12)], [.034, .030], 'oakd', 10); k.box(-.070, .070, .16, .262, 1.075, 1.20, 'pale', .008)
new(village.mill_tower, mill_tower_)
def well(): # the same water under a little gothic roof
    with Fine() as k:
        k.lathe(0, 0, [(.285, 0), (.285, .035), (.262, .045)], 'base', 8, .004); k.lathe(0, 0, [(.225, .04), (.225, .235), (.250, .248), (.250, .278), (.170, .282), (.168, .20)], 'wall', 8, .004); k.lathe(0, 0, [(.226, .228), (.252, .244), (.252, .280), (.166, .283)], 'pale', 8, .004); k.ao = 0; k.lathe(0, 0, [(.172, .238), (.0, .240)], 'water', 14); k.ao = 1
        for q in range(8):
            with k.spin(0, 0, q * pi / 4): k.box(-.075, .075, -.01, .208 + .005, .07, .20, 'wall2', .004) if q % 2 else k.rosette(0, .135, .046, .2095, 4)
        for g in (-1, 1): k.lathe(g * .205, 0, [(.030, .26), (.030, .30), (.021, .315), (.021, .60), (.032, .615), (.032, .64)], 'pale', 4, .003)
        k.lathe_u(-.20, .20, 0, .55, .016, 'oakm', 8); pipe(k, [(.02, 0, .55), (.02, 0, .40)], .004, 'sack2', 5, False); k.lathe(.02, 0, [(.034, .315), (.044, .39), (.038, .39), (.032, .33)], 'oakl', 12); [k.lathe(.02, 0, [(.036 + .008 * t, .33 + .045 * t - .004), (.040 + .008 * t, .33 + .045 * t), (.036 + .008 * t, .33 + .045 * t + .006)], 'iron', 12) for t in (0, 1)]
        with k.shift(0, 0, .05), wood(): shedroof(k, .42, .34, .60, .25, 'blue', None, .062)
        for a, q in ((-1, 3), (1, 1)):
            with k.at(a * .21, 0, 0, q): k.gable(.34, .25, 0, 'wall', .65); k.box(-.17, .17, -.02, .012, .635, .660, 'pale2', .004)
buildings.SHAPES['well_1'] = well
def sails(): # blue cloth on pale frames
    old = {q: C[q] for q in ('oakm', 'oakl', 'sail')}; C['oakm'], C['oakl'], C['sail'] = C['pale'], C['pale'], C['bluesail']; village.sails(); C.update(old)
buildings.SHAPES['sails'] = sails
def bridge(): # runs along x: one broad arch of cut stone, a balustrade, lamps at both ends
    n = 16; up = lambda t: .040 + .100 * math.sin(pi * t); X = lambda t: -.5 + t
    with Fine() as k:
        for i in range(n):
            t0, t1 = i / n, (i + 1) / n; m = 4
            for j in range(m): y0, y1 = -.30 + .60 * j / m, -.30 + .60 * (j + 1) / m; c = tint(R.choice(('pave', 'pave2', 'pave3')), .012); g = .0025; q = [(X(t0) + g, y0 + g, up(t0) + .03), (X(t1) - g, y0 + g, up(t1) + .03), (X(t1) - g, y1 - g, up(t1) + .03), (X(t0) + g, y1 - g, up(t0) + .03)]; k.poly(q, V((-(up(t1) - up(t0)) * n, 0, 1)), c); k.poly([(X(t0), y0, up(t0) + .026), (X(t1), y0, up(t1) + .026), (X(t1), y1, up(t1) + .026), (X(t0), y1, up(t0) + .026)], V((0, 0, 1)), 'base2')
        for g, kk in ((-1, 0), (1, 2)):
            with k.at(0, g * .335, 0, kk):
                lo = lambda t: max(-.32, -.32 + .37 * math.sin(pi * min(1, max(0, (t - .16) / .68))) ** .62) if .16 < t < .84 else -.32
                for i in range(n * 2): t0, t1 = i / n / 2, (i + 1) / n / 2; k.poly([(X(t0), 0, lo(t0)), (X(t1), 0, lo(t1)), (X(t1), 0, up(t1)), (X(t0), 0, up(t0))], V((0, 1, 0)), tint('wall', .012)); k.poly([(X(t0), 0, lo(t0)), (X(t1), 0, lo(t1)), (X(t1), -.36, lo(t1)), (X(t0), -.36, lo(t0))], V(((t0 + t1 - 1) * -1.5, 0, -1)), 'wall3')
                P = [(X(.16 + .68 * i / 20), lo(.16 + .68 * i / 20)) for i in range(21)]; P[0] = (X(.16), -.32); P[-1] = (X(.84), -.32); k.sweep(P, [(-.002, -.02), (-.002, .012), (.004, .018), (.040, .018), (.046, .012), (.046, -.004)], 'pale'); k.sweep([(X(i / n), up(i / n) + .012) for i in range(n + 1)], [(-.020, -.002), (-.016, .016), (.012, .024), (.022, .020), (.022, -.05)], 'pale')
                rr = [(X(i / n), up(i / n) + .205) for i in range(n + 1)]; k.sweep(rr, [(-.014, -.022), (-.014, .022), (.006, .026), (.016, .018), (.016, -.018), (.006, -.026)], 'pale', tube=True); [k.lathe(X((i + .5) / 22), 0, [(.012, up((i + .5) / 22) + .03), (.007, up((i + .5) / 22) + .055), (.011, up((i + .5) / 22) + .10), (.006, up((i + .5) / 22) + .15), (.011, up((i + .5) / 22) + .195)], 'pale2', 8, smooth=True) for i in range(22)]
                for x in (-.455, .455): z = up(x + .5); k.lathe(x, 0, [(.052, z - .12), (.052, z + .05), (.042, z + .065), (.042, z + .235), (.054, z + .250), (.054, z + .270), (.030, z + .285)], 'pale', 4, .005); k.ball(x, 0, z + .315, .034, 'gold', 10)
buildings.SHAPES['bridge'] = bridge
# ---------------------------------------------------------------- the palace, straight from the sample
def palace(): # 3 x 2
    old = {q: C[q] for q in ('ridge', 'slate')}; C['slate'], C['ridge'] = Q(sharp.rgb('#5885CC'), 'slate'), Q(sharp.rgb('#436FB6'), 'slate'); R.seed(11); k = Fine(); k.open = 1; f = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'palace.py'); exec(compile(open(f).read(), f, 'exec'), {'k': k}); k.open = 0; fine.emit(k); C.update(old)
    for o in CUR: o.location = V((1, .5, 0)) + V(o.location)
def hall2(): # the same Town Hall, with a door of stone instead of a porch
    block({(0, 1): 2, (1, 1): 3, (2, 1): 2}, 'royal', 12, [((1, 1), 0)], 'sh_yellow'); river.yard(2); tower(1.0, 1.0, 2.05, .82, .48); [banner(x, .60, 1.42, 0) for x in (.72, 1.28)]; [banner(x, .60, .98, 0, h=.28) for x in (-.28, 2.28)]
LAST = {'hall_4': (palace, 3, 2), 'hall_2': (hall2, *fine.river_['hall_2'][1:])}
def also(f, **m): # the same building, with a few other colours
    def g():
        old = {q: C[q] for q in m}; C.update({q: C[v] for q, v in m.items()}); f(); C.update(old)
    return g
buildings.SHAPES['tavern_1'] = also(buildings.SHAPES['tavern_1'], oakd='pale2')
PLAIN = ('camp', 'folk_', 'boat_', 'startower', 'elder', 'moonfountain') # these never change, or were never of stone
if __name__ == '__main__':
    F_ = {k: v for k, v in village.FRIENDS.items() if not k.startswith(PLAIN)}; [d.pop(k) for d in (fine.recipes_, fine.river_) for k in list(d) if k.startswith(PLAIN)]; fine.make({**F_, **LAST})
