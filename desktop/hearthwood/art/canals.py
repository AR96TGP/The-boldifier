# The canals of the kingdom, in pieces: one side of a tile each, written as if it were the front (-y). python canals.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import gothic
if os.environ.get('ERA') == 'empire': import imperial # ERA=empire: the same edges in marble
from gothic import *
PAL.update(deepst='#6F7B86', deepst2='#7D8892', foam='#EAF6F7', ropec='#D9BE8A', hullb='#3E66A8', hullg='#E8B23C')
if gothic.ERA[0] == 'empire': PAL.update(deepst='#BFD9D6', deepst2='#D3E6E2')
def blocks(z0, z1, n, y, d, ms, seed=1): r = B(seed); [box((-.5 + (i + .5) / n, y, (z0 + z1) / 2), (1.0 / n * .985, d, z1 - z0), r.choice(ms), 0) for i in range(n)]
def side_wall(): blocks(-.17, -.02, 4, -.445, .11, ('gwall', 'gwall2', 'gwall3'), 3); blocks(-.36, -.17, 3, -.44, .12, ('deepst', 'deepst2'), 5)
def low_(): # nothing beside it: a low edge, and the grass grows over it
    side_wall(); blocks(-.03, .035, 4, -.435, .14, ('pale', 'pale2'), 7); r = B(4); [tuft(-.42 + i * .17 + r.uniform(-.04, .04), -.515) for i in range(6) if i % 2 == 0 or r.random() < .4]; [ball((x, -.52, .012), .035, 'moss2' if 'moss2' in PAL else 'leaf', (1.7, .8, .45), sub=1) for x in (-.30, .12, .38)]
def quay_(): # a building beside it: a real quay with steps down to the water, posts and a rope
    side_wall(); blocks(-.03, .055, 3, -.43, .17, ('pale', 'pale3'), 9); [box((-.27 + i * .001, -.36 + i * .045, .02 - i * .055), (.24, .07, .06), ('pale2', 'pale3')[i % 2], 0) for i in range(3)]
    for x in (.02, .40): cyl((x, -.40, .10), .034, .13, 'oakb', bevel=0, n=8); cyl((x, -.40, .172), .042, .025, 'gold2', bevel=0, n=8)
    p = None
    for i in range(7):
        t = i / 6; q = Vector((.02 + .38 * t, -.40, .15 - .055 * math.sin(math.pi * t)))
        if p: v = q - p; o = cyl((p + q) / 2, .008, v.length, 'ropec', bevel=0, n=5); o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
        p = q
    plain[0] += 1; crate(-.42, -.43, 'bread', .2); plain[0] -= 1; [setattr(o, 'location', Vector(o.location) + Vector((0, 0, .055))) for o in CUR[-4:]]
def rail_(): # a street beside it: a railing, so nobody falls in
    side_wall(); blocks(-.03, .04, 4, -.435, .14, ('pale', 'pale2'), 11); box((0, -.44, .235), (1.0, .06, .04), 'pale', 0); [cyl((-.5 + (i + .5) / 9, -.44, .13), .016, .18, 'pale2', bevel=0, n=5) for i in range(9)]
def wall_(): side_wall(); blocks(-.03, .012, 4, -.435, .14, ('pale3', 'pale2'), 7) # under a bridge
def post_(): box((.435, -.435, .0), (.15, .15, .16), 'pale', 0); box((.435, -.435, -.19), (.14, .14, .34), 'gwall3', 0); box((.435, -.435, .09), (.12, .12, .05), 'pale2', 0); ball((.435, -.435, .14), .045, 'pale', sub=2) # the corner between the front and the right side
def inner_(): box((.44, -.44, -.17), (.12, .12, .38), 'gwall2', 0); box((.44, -.44, .012), (.135, .135, .05), 'pale', 0) # where two arms meet, the corner looks into the water
def spring_(): # here the water comes from: a gothic arch, a lion's round mouth, and a basin. The water itself falls in the game
    box((0, -.40, .19), (.74, .16, .46), 'gwall', 0); [[box((s * .37, -.40, .07 * i - .0), (.11 - .02 * (i % 2), .19 - .02 * (i % 2), .068), ('pale', 'pale2')[i % 2], 0) for i in range(7)] for s in (-1, 1)]
    put(mesh([(-.37, -.47, .42), (.37, -.47, .42), (0, -.47, .82), (-.37, -.33, .42), (.37, -.33, .42), (0, -.33, .82)], [(0, 1, 2), (5, 4, 3), (1, 4, 5, 2), (3, 0, 2, 5)]), 'gwall'); [box((s * .195, -.40, .635), (.06, .20, .55), 'pale', 0, (0, -s * .747, 0)) for s in (-1, 1)]; finial(0, -.40, .87, 1.5); [pinnacle(s * .37, -.40, .47, 'crest', .10, .05) for s in (-1, 1)]
    n = len(CUR); slab(.40, .50, .0, 0, 'pale', .03); slab(.30, .42, .0, .01, 'gwall3', .036); cyl((0, -.045, .27), .085, .05, 'gold2', rot=(math.pi / 2, 0, 0), bevel=0, n=14); cyl((0, -.06, .27), .05, .05, 'hair3', rot=(math.pi / 2, 0, 0), bevel=0, n=12); [ball((math.cos(a) * .092, -.05, .27 + math.sin(a) * .092), .026, 'gold', sub=1) for a in [j * math.pi / 4 for j in range(8)]]; turn(n, 0, -.33, .02, math.pi)
    [box((s * .27, -.24, .03), (.10, .22, .07), 'pale', 0) for s in (-1, 1)]; cloth_n = len(CUR); cloth(0, 0, .06, .20); turn(cloth_n, .0, -.33, .60, math.pi)
def hump(x): return .12 * (1 + math.cos(2 * math.pi * x))
def under(x): return -.12 + .27 * math.sqrt(max(0, 1 - (x / .365) ** 2)) if abs(x) < .365 else -.37
def arch_bridge(): # the street runs from left to right, the boats go through below
    n = 16; xs = [-.5 + i / n for i in range(n + 1)]; xs = sorted(set(xs + [-.365, .365]))
    for a, b in zip(xs, xs[1:]):
        m = (a + b) / 2; ua, ub = (under(a), under(b)) if abs(m) < .365 else (-.37, -.37); v = [(a, -.5, ua), (b, -.5, ub), (b, -.5, hump(b) - .02), (a, -.5, hump(a) - .02), (a, .5, ua), (b, .5, ub), (b, .5, hump(b) - .02), (a, .5, hump(a) - .02)]
        put(mesh(v, [(0, 1, 2, 3), (5, 4, 7, 6), (4, 5, 1, 0)]), ('gwall', 'gwall2')[int(m * 8 + 9) % 2])
    r = B(6); k = 5
    for i in range(k):
        a, b = -.5 + i / k, -.5 + (i + 1) / k
        for j in range(-1 if i % 2 else 0, 3):
            y0, y1 = -.5 + (j + (.5 if i % 2 else 0)) / 3, -.5 + (j + 1 + (.5 if i % 2 else 0)) / 3; y0, y1 = max(-.5, y0 + .008), min(.5, y1 - .008); xa, xb = a + .008, b - .008; q = [xa, (xa + xb) / 2, xb]
            put(mesh([(x, y, hump(x) + .008) for x in q for y in (y0, y1)], [(0, 2, 3, 1), (2, 4, 5, 3)]), r.choice(('slab1', 'slab2', 'slab3')))
    put(mesh([(x, y, hump(x) - .004) for x in xs for y in (-.5, .5)], [(2 * i, 2 * i + 2, 2 * i + 3, 2 * i + 1) for i in range(len(xs) - 1)]), 'gwall3')
def parapet(): # only where the bridge ends, on the front side
    n = 8; xs = [-.5 + i / n for i in range(n + 1)]
    for a, b in zip(xs, xs[1:]): v = [(x, y, hump(x) + z) for x in (a, b) for y in (-.5, -.42) for z in (-.01, .13)]; put(mesh(v, [(0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3)]), 'pale'); v = [(x, y, hump(x) + z) for x in (a, b) for y in (-.515, -.405) for z in (.13, .155)]; put(mesh(v, [(0, 4, 5, 1), (2, 3, 7, 6), (1, 5, 7, 3)]), 'pale2')
    for x in (-.45, .45): box((x, -.46, .11), (.10, .12, .26), 'pale', 0); ball((x, -.46, .275), .045, 'gold', sub=2)
    m = 14; ring_ = [(math.cos(math.pi * a / m), math.sin(math.pi * a / m)) for a in range(m + 1)] # one clean band of stones along the arch
    for i, ((c, h), (c2, h2)) in enumerate(zip(ring_, ring_[1:])): put(mesh([(x * f, y, -.12 + .27 * z * (1 if f == .365 else 1.0) + (z * .045 if f != .365 else 0)) for y in (-.515, -.47) for x, z in ((c, h), (c2, h2)) for f in (.365, .42)], [(0, 1, 3, 2), (0, 2, 6, 4), (1, 5, 7, 3)]), ('pale', 'pale2')[i // 2 % 2])
def punt(k): # long and narrow, with a golden tip
    n = 9; top_, bot = [], []
    for i in range(n): t = i / (n - 1) * 2 - 1; w = .115 * (1 - abs(t) ** 2.6) + .012; up = .055 + .10 * abs(t) ** 3; top_.append((w, t * .36, up)); bot.append((w * .6, t * .31, -.03 + .05 * abs(t) ** 3))
    v = [(s * w, y, z) for ring_ in (top_, bot) for s in (-1, 1) for w, y, z in ring_]; f = []
    for i in range(n - 1): f += [(i, i + 1, 2 * n + i + 1, 2 * n + i), (n + i, 3 * n + i, 3 * n + i + 1, n + i + 1), (2 * n + i, 2 * n + i + 1, 3 * n + i + 1, 3 * n + i)]
    o = put(mesh(v, f), 'hullb'); box((0, 0, .012), (.13, .50, .012), 'oakb2', 0); [ball((0, s * .365, .175), .024, 'hullg', (1, .8, 1.6), sub=1) for s in (-1, 1)]; [box((0, y, .045), (.19, .035, .014), 'oakb', 0) for y in (-.12, .10)]
    plain[0] += 1; m = len(CUR); villager(*(('sh_blue', 'skin2', 'hair3', 1), ('white', 'skin', 'hair', 1))[k]); turn(m, 0, .20, .02, 0)
    if k: crate(0, -.03, 'carrot'); crate(0, -.19, 'cabbage', .3); [setattr(o, 'location', Vector(o.location) + Vector((0, 0, .015))) for o in CUR[-8:]]
    else: m = len(CUR); villager('sh_plum', 'skin', 'hair2', 3); turn(m, 0, -.10, .02, 0)
    plain[0] -= 1; o = cyl((.12, .20, .20), .008, .60, 'oakb', bevel=0, n=5, rot=(.35, .15, 0))
def dock(): # 1 x 1: where a street and a canal meet
    slabs(-.5, .5, -.5, .5, 5, 5, 3); [beam((x, y, .30), (.055, .055, .60), 'pale') for x in (-.34, .34) for y in (-.12, .36)]; n = len(CUR); g = GWing('x', .12, -.34, .34, .25, .17); g.build(.58, [], [], 'blue', 0)
    plain[0] += 1; crate(-.24, .22, 'carrot'); crate(-.05, .27, 'bread', .3); barrel(.20, .24, 'mead'); sack(.26, .02, .9, .4); plain[0] -= 1; lantern(.40, -.38); beam((-.38, -.36, .36), (.04, .04, .72), 'oakb'); beam((-.24, -.36, .70), (.32, .035, .035), 'oakb'); cyl((-.12, -.36, .55), .006, .28, 'iron', bevel=0, n=5); plain[0] += 1; box((-.12, -.36, .36), (.15, .13, .11), 'timber', .02); plain[0] -= 1; flag(.34, .12, .86, 'gold', .2)
PARTS = dict(canal_low=low_, canal_quay=quay_, canal_rail=rail_, canal_wall=wall_, canal_post=post_, canal_inner=inner_, canal_spring=spring_, canal_bridge=arch_bridge, canal_para=parapet, canal_boat_0=lambda: punt(0), canal_boat_1=lambda: punt(1), dock_1=dock)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); tot = {}
    for k, f in PARTS.items(): begin(); shift.m = 0; kit.R.seed(5); f(); tot[k] = save(k, out_(k))
    print('triangles', tot)
