# The parts of houses of any shape, for scripts/mason.gd: every block of a house looks at its neighbours and picks one of these.
# python blocks.py [name,name]   writes models/royal/m_*.glb. The front looks to -y, the middle of the tile is (0, 0), a story starts at z = 0.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gothic
if os.environ.get('ERA') == 'empire': import imperial # ERA=empire makes the same parts in marble
from gothic import *
W = .39; H0, H1, F = .54, .45, .1; r_ = kit.R; PARTS = {}
def at_x(n, dx): [setattr(o, 'location', Vector(o.location) + Vector((dx, 0, 0))) for o in CUR[n:]]
def wall_(h, ground): # one unit wide, stretched to what is needed
    def f():
        box((0, -W + .03, h / 2), (1, .06, h), 'gwall', 0); box((0, -W + .012, h - .018), (1, .055, .03), 'gwall2', 0)
        for x, z in ((-.33, .12), (.28, .33), (.36, .08)): put(mesh([(x - .06, -W - .003, z), (x + .06, -W - .003, z), (x + .06, -W - .003, z + .05), (x - .06, -W - .003, z + .05)], [(0, 1, 2, 3)]), ('gwall2', 'gwall3')[x > 0])
        if ground: [tile((-1 / 3 + i / 3, -W, -F / 2), (1 / 3 * .985, .125, F), ('pale3', 'pale2', 'pale3')[i], (0, 0, 0)) for i in range(3)]
    return f
def corner(h, ground):
    def f():
        quoin(W, -W, 0, h, 5, .105)
        if ground: box((W, -W, -F / 2), (.14, .14, F), 'pale3', 0)
        if ground and BUTT[0]: [box((W - .03 + a, -W - .05 + b, .05), (.085, .09, .30) if not a else (.09, .085, .30), 'pale2', 0, taper=.6) for a, b in ((0, 0), (.08, .08))]
    return f
def ground(i):
    def f():
        y = -W; z = .03
        if i == 1: hwindow((0, y, z), .15, .18); homes.ivy(y, -.04, .42, .29, r_)
        elif i == 2: hwindow((-.10, y, z), .14, .18); n = len(CUR); cloth(y, .40); at_x(n, .19)
        elif i == 3: hwindow((0, y, z), .16, .20)
        elif i == 4: [hwindow((s * .16, y, z), .12, .18) for s in (-1, 1)]
        elif i == 5: hwindow((.05, y, z), .15, .19); homes.ivy(y, -.04, .30, -.27, r_); [ball((-.30 + j * .07, y - .05, -.03), .045, ('leafg', 'ivy2')[j % 2], sub=1) for j in range(3)]
        elif i == 6: hwindow((0, y, z), .15, .18); [(box((s * .27, y - .05, -.04), (.12, .1, .1), 'pale3', 0), ball((s * .27, y - .05, .05), .065, 'leafg', sub=1), ball((s * .27, y - .07, .10), .03, 'rose', sub=1)) for s in (-1, 1)]
    return f
def upper(i):
    def f():
        y = -W
        if i == 1: [hwindow((s * .15, y, .10), .12, .17) for s in (-1, 1)]
        elif i == 2: # a stone balcony
            slab(.20, .36, y + .02, .05, 'pale', .055); slab(.14, .31, y + .012, .05, 'glow', .056); panes(lambda d, q, s=0: (s, y - d, .05 + q), .14, .31, .046, 'y'); box((0, y - .085, .035), (.40, .18, .04), 'pale2', 0)
            box((0, y - .165, .19), (.41, .03, .03), 'pale', 0); [box((-.18 + j * .072, y - .165, .11), (.022, .022, .13), 'pale2', 0) for j in range(6)]; [box((s * .19, y - .09, .19), (.03, .15, .03), 'pale', 0) for s in (-1, 1)]; [box((s * .13, y - .05, -.02), (.04, .09, .08), 'pale2', 0) for s in (-1, 1)]
        elif i == 3: hwindow((0, y, .10), .14, .19); [(lambda n: (cloth(y, .37), at_x(n, s * .245)))(len(CUR)) for s in (-1, 1)]
        elif i == 4: hwindow((0, y, .11), .16, .20)
        elif i == 5: hwindow((0, y, .12), .13, .17, 'y', False); homes.ivy(y, -.02, .34, .24, r_)
    return f
def door_():
    y = -W; kit.door((0, y, -.01), .19, .33); [box((0, y - .075 - i * .06, -.025 - i * .04), (.30 + i * .05, .09, .05), 'pale2', 0) for i in range(2)]
    beam((.21, y - .07, .37), (.014, .1, .014), 'hair3', e=.002); box((.21, y - .115, .31), (.055, .055, .075), 'glow', 0); cyl((.21, y - .115, .36), .05, .04, 'gwall3', r2=.01, bevel=0, n=6)
def gate(h): # one block wide, open below; the street goes through
    def f():
        w, t = .70, h - .07; p = lancet(w, t, 6)[2:]; p = [(w / 2, 0)] + p + [(-w / 2, 0)]; p = [(-w / 2, 0)] + list(reversed(p[1:-1])) + [(w / 2, 0)]; y0, y1 = -W - .02, -W + .10
        for m, q, y, d in (('gwall', 1.0, y0 + .02, .10), ('pale', None, y0 - .02, .05)): # the wall with its hole, and a pale band round the arch
            for (xa, za), (xb, zb) in zip(p, p[1:]):
                if q: oa, ob = [((-.5 if x < 0 else .5) if z < 1e-6 else x, h if z > 1e-6 else 0) for x, z in ((xa, za), (xb, zb))]
                if q and za < 1e-6: put(mesh([(-.5, y, 0), (xa, y, 0), (xb, y, zb), (xb, y, h), (-.5, y, h)], [(0, 1, 2, 3, 4)]), m)
                elif q and zb < 1e-6: put(mesh([(.5, y, 0), (xb, y, 0), (xa, y, za), (xa, y, h), (.5, y, h)], [(4, 3, 2, 1, 0)]), m)
                elif q: put(mesh([(xa, y, za), (xb, y, zb), (xb, y, h), (xa, y, h)], [(0, 1, 2, 3)]), m)
                L = math.hypot(xb - xa, zb - za); a = math.atan2(zb - za, xb - xa)
                if q: put(mesh([(xa, y, za), (xb, y, zb), (xb, y1, zb), (xa, y1, za)], [(0, 3, 2, 1)]), 'pale3')
                else: box(((xa + xb) / 2 - math.sin(a) * .03, y + .02, (za + zb) / 2 + math.cos(a) * .03), (L * 1.06, d, .07), 'pale', 0, (0, -a, 0))
        for o in CUR: [setattr(q, 'use_smooth', False) for q in o.data.polygons]
        box((0, y0 - .02, t + .035), (.09, .07, .13), 'pale2', 0, taper=1.25); [box((s * .44, y0, .06), (.11, .11, .12), 'pale3', 0) for s in (-1, 1)]; box((0, y0 + .01, h - .015), (1, .06, .03), 'gwall2', 0)
    return f
# tiles for half a block: x is -.25 .. .25 along the eaves, z goes 0 (eaves) .. 1 up the slope, -y looks out of the roof
def tiles(cut):
    def f():
        rows, k = (4, 4) if ROUND[0] else (5, 3); tw, tl = .5 / k, 1 / rows
        put(mesh([(-.25, 0, 0), (.25, 0, 0), (.25, 0, 1), (-.25, 0, 1)], [(0, 1, 2, 3)]), 'roof4')
        for i in range(rows):
            for j in range(k + (i % 2 if not ROUND[0] else 0)):
                a = -.25 + tw * (j - (.5 if i % 2 and not ROUND[0] else 0)); b = a + tw * .97; a, b = max(a, -.25), min(b, .25); z0, z1 = tl * i, min(1, tl * (i + 1.02)); kind = 'roof' + r_.choice(['', '', '2', '3']); o0, o1 = -.052, -.012
                if ROUND[0]: # barrel tiles
                    c, w = (a + b) / 2, (b - a) / 2; put(mesh([(c + w * x, y + (0 if e else -.012), z) for z, e in ((z0, 0), (z1, 1)) for x, y in ((-1, -.004), (-.5, -.05), (.5, -.05), (1, -.004))], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 2, 1, 0)]), kind); continue
                put(mesh([(a, o0, z0), (b, o0, z0), (b, o1, z1), (a, o1, z1), (a, 0, z0), (b, 0, z0)], [(0, 1, 2, 3), (4, 5, 1, 0)]), kind)
        if cut: # a hip or a valley takes one corner away
            import bmesh
            n = {'a': (1, -1), 'b': (-1, -1), 'c': (-1, 1), 'd': (1, 1)}[cut] # what stays: low and right, low and left, high and left, high and right
            for o in CUR:
                bm = bmesh.new(); bm.from_mesh(o.data); no = Vector((n[0] * 2, 0, n[1])); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, .5), plane_no=no, clear_inner=True); bm.to_mesh(o.data); bm.free()
            for o in list(CUR):
                if not len(o.data.polygons): CUR.remove(o); bpy.data.objects.remove(o)
        for o in CUR: [setattr(q, 'use_smooth', False) for q in o.data.polygons]
    return f
def pave(): [box((x, y, .02), (.245, .245, .05), m, 0) for x, y, m in ((-.125, -.125, 'slab1'), (.125, -.125, 'slab3'), (-.125, .125, 'slab2'), (.125, .125, 'slab1'))]
def bar(m, w, h): return lambda: box((0, 0, h / 2), (1, w, h), m, 0) # one long, stretched
def rose_(): n = len(CUR); rose(0, 0, 1, .10); turn(n, 0, 0, 0, -math.pi / 2)
def dormer(): # sits on a slope, looks to the front; its foot is the eaves
    y = -.30; h = .30; box((0, y + .25, .22), (.26, .5, .36), 'gwall', 0); hwindow((0, y, .13), .12, .17, 'y', False); prism((0, y + .25, .40), .30, .5, .17, 'gwall') if 0 else None
    for s in (-1, 1): a = math.atan2(.22, .17); o = box((s * .095, y + .24, .50), (.27, .58, .035), 'roof' + ('2' if s > 0 else ''), 0, (0, s * a, 0)); box((s * .095, y - .055, .50), (.28, .035, .05), 'pale', 0, (0, s * a, 0))
    put(mesh([(-.14, y - .002, .39), (.14, y - .002, .39), (0, y - .002, .59)], [(0, 1, 2)]), 'gwall'); finial(0, y - .05, .62, .8)
def turret_(): turret(0, 0, 0, .50, 'roof')
def small_window(): hwindow((0, 0, 0), .10, .15, 'y', False)
def mast(): flag(0, 0, 0, 'gold', .34)
def rail(): # on the edge of a floor, one block wide
    y = -.47; box((0, y, .235), (1, .065, .04), 'pale', 0); box((0, y, .03), (1, .06, .05), 'pale3', 0); [cyl((-.42 + i * .12, y, .13), .022, .17, 'pale2', bevel=0, n=6) for i in range(8)]
    box((-.5, y, .15), (.09, .09, .30), 'pale', 0); ball((-.5, y, .335), .04, 'gold', sub=1)
def lip(): # the edge of a floor: a course of pale stone on small brackets
    box((0, -.455, -.06), (1, .15, .12), 'pale', 0); box((0, -.42, -.18), (1, .12, .13), 'gwall2', 0); [box((-.375 + i * .25, -.455, -.17), (.07, .13, .10), 'pale2', 0, taper=1.35) for i in range(4)]
def post(): cyl((0, 0, .5), .13, 1, 'pale2', bevel=0, n=8) # stretched to its height
def capital(): box((0, 0, -.06), (.44, .44, .12), 'pale', 0); box((0, 0, -.17), (.30, .30, .12), 'pale2', 0, taper=1.4); cyl((0, 0, -.25), .155, .04, 'pale', bevel=0, n=8)
def base(): box((0, 0, .05), (.40, .40, .10), 'pale3', 0); cyl((0, 0, .13), .17, .06, 'pale', bevel=0, n=8)
def step(): # one step of a stair, .72 wide, one deep and one high, stretched
    box((0, 0, .5), (.74, 1, 1), 'pale2', 0); box((0, 0, 1.0), (.76, 1.04, .02), 'pale', 0)
def cheek(): box((0, 0, .5), (.09, 1, 1), 'gwall2', 0); box((0, 0, 1.0), (.12, 1.02, .05), 'pale', 0) # the wall beside the steps
def spire(): # the roof of a stair tower
    pyramid((0, 0), 0, .33, .42, 'roof')
PARTS.update(rail=rail, lip=lip, post=post, capital=capital, base=base, step=step, cheek=cheek, spire=spire, wall_1=wall_(H0, True), wall_2=wall_(H1, False), corner_1=corner(H0, True), corner_2=corner(H1, False), door=door_, gate_1=gate(F + H0), gate_2=gate(F + H0 + H1), gate_3=gate(F + H0 + 2 * H1), tiles=tiles(''), tiles_a=tiles('a'), tiles_b=tiles('b'), tiles_c=tiles('c'), tiles_d=tiles('d'),
    pave=pave, ridge=bar(RIDGE[0] or 'roof2', .07, .06), cope=bar(EDGE[0], .075, .085), eave=bar('pale2', .05, .045), rose=rose_, lancet=small_window, dormer=dormer, turret=turret_, finial=lambda: finial(0, 0, .03, 1.25), pinnacle=lambda: pinnacle(0, 0, 0, 'roof'), chimney=lambda: chimney((0, 0, -.25), .55), mast=mast)
for i_ in range(1, 7): PARTS['ground_%d' % i_] = ground(i_)
for i_ in range(1, 6): PARTS['upper_%d' % i_] = upper(i_)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); only = sys.argv[1].split(',') if len(sys.argv) > 1 else None; tot = {}
    for i_, (k_, f_) in enumerate(PARTS.items()):
        if only and k_ not in only: continue
        kit.R.seed(i_ + 11); begin(); shift.m = 0; f_(); tot[k_] = save('m_' + k_, out_('m_' + k_))
    print('triangles', tot)
