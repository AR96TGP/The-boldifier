# The buildings that two others turn into. Each has its own look; (0, 0) is the middle of its ground, the front looks to -y. python recipes.py [name,name]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from homes import *; import homes, kit
PAL.update(red4='#C75B49', blue4='#5277AC', green4='#64896F', thatch4='#C79439', pie='#D79A52', pie2='#B9763A', sail2='#F3E6CC')
def block(H, kind, seed, doors, trim='sh_blue'):  # walls and roofs over any squares, each with its own height; doors: [(square, side)]
    S = list(H); r = B(seed); kit.R.seed(seed); homes.SMOKE.clear()
    for l in range(1, max(H.values()) + 1):
        T = {c for c in S if H[c] >= l}
        for c in sorted(T):
            for k in range(4):
                if add(c, D[k]) not in T: wall(c, k, l, T, H, r, l == 1 and (c, k) in doors, trim)
    roofs(S, H, kind, r)
def slabs(x0, x1, y0, y1, n, m, seed, holes=()):  # paving, a little uneven
    r = B(seed); dx, dy = (x1 - x0) / n, (y1 - y0) / m
    for i in range(n):
        for j in range(m):
            x, y = x0 + dx * (i + .5), y0 + dy * (j + .5)
            if not any(abs(x - a) < b and abs(y - c) < d for a, b, c, d in holes): tile((x + r.uniform(-.01, .01), y + r.uniform(-.01, .01), .012), (dx * .93, dy * .93, .035), r.choice(['cobble', 'cobble2', 'stone3']), (0, 0, r.uniform(-.05, .05)))
def lights(x0, y0, x1, y1, z=.62, n=7):  # lanterns on a string that hangs a little
    p = None
    for i in range(n * 2 + 1):
        t = i / (n * 2); q = Vector((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z - .13 * math.sin(math.pi * t)))
        if p: v = q - p; o = cyl((p + q) / 2, .005, v.length, 'timber2', bevel=0, n=4); o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
        if i % 2: ball((q.x, q.y, q.z - .03), .027, 'glow', sub=1)
        p = q
def post(x, y, h=.66): beam((x, y, h / 2), (.035, .035, h)); ball((x, y, h + .015), .03, 'timber2', sub=1)
def bunting(x0, y0, x1, y1, z=.7, n=9):
    p = None
    for i in range(9):
        t = i / 8; q = Vector((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z - .10 * math.sin(math.pi * t)))
        if p: v = q - p; o = cyl((p + q) / 2, .005, v.length, 'timber2', bevel=0, n=4); o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
        p = q
    for i in range(n): t = (i + .5) / n; q = Vector((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z - .10 * math.sin(math.pi * t))); a = math.atan2(y1 - y0, x1 - x0); put(mesh([(-.035, 0, 0), (.035, 0, 0), (0, 0, -.085), (0, .006, -.02)], [(0, 1, 2), (1, 0, 3), (0, 2, 3), (2, 1, 3)]), ('heart', 'gold', 'cloth1', 'white')[i % 4], q, (0, 0, a))
def longtable(x, y, a=0.0, m='mead'):
    n = len(CUR); beam((0, 0, .145), (.5, .15, .03), 'wood'); [beam((s * .19, 0, .07), (.03, .12, .14)) for s in (-1, 1)]; [beam((0, s * .15, .08), (.48, .07, .025), 'wood2') for s in (-1, 1)]; [beam((t * .17, s * .15, .035), (.03, .05, .07)) for s in (-1, 1) for t in (-1, 1)]
    [(cyl((dx, dy, .185), .021, .05, m, bevel=0, n=7), ball((dx, dy, .212), .02, 'white', (1, 1, .5), sub=1)) for dx, dy in ((-.16, .03), (-.02, -.04), (.13, .02))]; turn(n, x, y, 0, a)
def sign(x, y, z, k, what):  # a board on an arm, side k
    n = len(CUR); beam((0, -.12, 0), (.028, .24, .028)); beam((0, -.17, -.045), (.012, .012, .07), e=.003); what(0, -.17, -.14); turn(n, x, y, z, k * math.pi / 2)
def bread_sign(x, y, z): ball((x, y, z), .075, 'bread', (.5, 1.5, .85)); [box((x - .03, y + d, z + .035), (.02, .012, .05), 'dough', 0, (0, 0, .3)) for d in (-.05, 0, .05)]
def mug_sign(x, y, z): cyl((x, y, z), .05, .1, 'mead', bevel=.008, n=10); ball((x, y, z + .05), .052, 'white', (1, 1, .5), sub=2); cyl((x, y + .07, z), .03, .014, 'timber2', rot=(0, math.pi / 2, 0), bevel=0, n=8)
def fish_sign(x, y, z): ball((x, y, z), .07, 'fish', (.35, 1.5, .8)); box((x, y + .12, z), (.018, .06, .1), 'fish', 0, (.0, 0, 0), .5); ball((x - .022, y - .06, z + .015), .01, 'hair3', sub=1)
def pie(x, y, z, s=1.0): cyl((x, y, z), .05 * s, .03 * s, 'pie2', r2=.06 * s, bevel=.004, n=10); ball((x, y, z + .015 * s), .052 * s, 'pie', (1, 1, .45), sub=2)
def shed(cx, cy, w, d, h, kind, rise=.24, back=True):  # an open roof on posts
    [beam((cx + sx * w / 2, cy + sy * d / 2, h / 2), (.06, .06, h)) for sx in (-1, 1) for sy in (-1, 1)]; [beam((cx, cy + sy * d / 2, h - .02), (w + .06, .05, .06)) for sy in (-1, 1)]; g = Wing('x', cy, cx - w / 2, cx + w / 2, d / 2, rise); n = len(CUR); kit.R.seed(3); g.build(h, [], [], kind, 0)
def centre(w, d):  # the squares were counted from 0, now the middle is the middle
    M = Vector(((w - 1) / 2, (d - 1) / 2, 0)); [setattr(o, 'location', Vector(o.location) - M) for o in CUR]
    for q in homes.SMOKE: q[0] -= M.x; q[1] -= M.y
def millbakery():  # 2 x 2: a stout mill grows out of a bakery
    block({(1, 1): 2, (1, 0): 1}, 'red', 4, [((1, 0), 0)], 'sh_yellow'); x, y = 0, .9
    for i in range(10): a = 2 * math.pi * i / 10; tile((x + math.cos(a) * .43, y + math.sin(a) * .43, .08), (.13, .27, .17), ('stone', 'stone2', 'stone3')[i % 3], (0, 0, a))
    cyl((x, y, .8), .42, 1.5, 'cream', r2=.29, bevel=.03, n=24); [cyl((x, y, z), r, .055, 'timber', bevel=.018, n=24) for z, r in ((.62, .385), (1.12, .34), (1.52, .30))]; cyl((x, y, 1.76), .39, .46, 'red', r2=.05, bevel=.05, n=24); cyl((x, y, 1.55), .4, .05, 'red2', bevel=.02, n=24); ball((x, y, 2.02), .06, 'gold')
    n = len(CUR); window((0, -.36, .74), .14, .19); window((0, -.32, 1.2), .12, .16, 'y', False); turn(n, x, y, 0, 0); n = len(CUR); window((0, -.36, .74), .13, .18); turn(n, x, y, 0, -math.pi / 2); n = len(CUR); window((0, -.36, .74), .13, .18); pile(.2, -.45); turn(n, x, y, 0, math.pi); cyl((x, y - .33, 1.59), .05, .24, 'timber2', rot=(math.pi / 2, 0, 0), n=10)
    ball((.04, .0, .2), .25, 'stone3', (1, .95, 1)); n = len(CUR); slab(.24, .24, -.235, .08, 'stone2', .05); slab(.18, .19, -.25, .09, 'glow', .045); turn(n, .04, .0, 0, 0); chimney((.06, .12, .32), .5, .15); homes.SMOKE.insert(0, [.06, .12, .92])
    awning(1.0, -.5, .5, .74, .26, 'red'); beam((1.0, -.52, .2), (.62, .18, .04), 'wood'); [ball((.76 + i * .12, -.53, .245), .046, 'bread', (1, 1.35, .75), sub=2) for i in range(5)]; sign(1.42, 0, .62, 1, bread_sign); sack(-.32, -.32, 1.1, .2); sack(-.18, -.38, .9, .7); sack(-.36, -.16, .9, 1.1); barrel(.36, -.36, 'white', .8)
def inn():  # 3 x 2: a tall house round a yard, with a coach arch
    block({(0, 1): 3, (1, 1): 3, (2, 1): 2, (0, 0): 2}, 'blue', 7, [((1, 1), 0), ((0, 0), 1)], 'sh_red'); slabs(.52, 2.46, -.46, .56, 7, 4, 3); longtable(1.05, -.02, .2); longtable(1.75, .1, -.15); lantern(.72, -.4); lantern(2.3, -.4); lights(.45, -.38, 2.36, -.38, .72, 6); post(2.36, -.38, .74); post(.62, -.42, .74); sign(1.42, .6, .92, 0, mug_sign); barrel(2.28, .42, 'mead'); barrel(2.12, .46); barrel(2.2, .3, None, .85); flowerbed(1.0, -.42, 6, .1, seed=4)
    n = len(CUR); beam((0, 0, .16), (.42, .24, .1), 'timber'); [cyl((dx, s * .14, .1), .09, .03, 'timber2', rot=(math.pi / 2, 0, 0), n=12, bevel=0) for dx in (-.13, .13) for s in (-1, 1)]; ball((-.08, 0, .27), .1, 'sack'); ball((.09, .02, .26), .085, 'cloth1'); [beam((.33, s * .06, .12), (.26, .02, .02)) for s in (-1, 1)]; turn(n, 2.16, -.12, 0, 1.2)
def farmstead():  # 3 x 2: grandmother's farmhouse with its own field
    block({(0, 1): 2, (1, 1): 1}, 'thatch', 9, [((0, 1), 0)], 'sh_green'); box((.98, .02, .02), (2.86, .9, .06), 'soil', .02); box((2.05, 1.0, .02), (.8, .9, .06), 'soil', .02)
    for r, f in enumerate((cab, pumpk, carrots)): y = -.3 + r * .27; beam((1.28, y, .06), (2.1, .16, .06), 'soil2'); [f(.36 + j * .23, y) for j in range(9)]
    [wheat(1.78 + i * .14, .72 + j * .15, B(i * 9 + j)) for i in range(5) for j in range(5)]; fence(-.45, -.45, -.12, -.45); fence(.14, -.45, 2.45, -.45); fence(2.45, -.45, 2.45, 1.45); fence(1.5, 1.45, 2.45, 1.45); fence(-.45, -.45, -.45, .5)
    x, y = -.12, .1; cyl((x, y, .19), .045, .38, 'log', bevel=0, n=10); [ball((x + dx, y + dy, z), q, 'leafg', lump=.15) for dx, dy, z, q in ((0, 0, .5, .2), (.12, -.06, .42, .13), (-.13, .03, .43, .14))]; [ball((x + .19 * math.cos(t), y - .1 + .1 * math.sin(t), .47 + .09 * math.sin(t * 2.3)), .028, 'heart', sub=1) for t in (2.6, 3.5, 4.2, 5.0, 5.8)]; crate(.18, .4, 'pumpkin'); crate(.4, .42, 'cabbage', .3); bale(1.55, .5, 0, .2); [(ball((a, b, .06), .045, 'white', (1.25, 1, 1)), ball((a + .05, b, .105), .026, 'white', sub=1), ball((a + .055, b, .13), .012, 'heart', sub=1), box((a + .08, b, .105), (.02, .012, .012), 'gold2', 0)) for a, b in ((-.3, -.25), (-.16, -.34), (.02, -.2))]
def beergarden():  # 3 x 2: a small tavern under a big old tree full of lanterns
    block({(0, 1): 2, (1, 1): 1}, 'blue', 5, [((0, 1), 0), ((1, 1), 0)], 'sh_yellow'); slabs(-.44, 2.44, -.44, .52, 10, 4, 6, [(1.95, .28, .55, .4)]); slabs(1.56, 2.44, .56, 1.44, 3, 3, 8, [(1.95, .3, .85, .3)])
    x, y = 1.98, .86; cyl((x, y, .36), .1, .74, 'log', r2=.07, bevel=.0, n=12); [ball((x + dx, y + dy, z), q, m, lump=.18) for dx, dy, z, q, m in ((0, 0, 1.0, .38, 'leafg'), (.28, -.1, .84, .25, 'leafg'), (-.28, .06, .86, .26, 'leaf2'), (.04, -.28, .82, .23, 'leafg'), (.05, .24, .88, .25, 'leaf2'))]; [ball((x + .36 * math.cos(a), y + .33 * math.sin(a), .62 + .05 * (i % 3)), .034, 'glow', sub=1) for i, a in enumerate([j * .7 for j in range(9)])]; cyl((x, y, .1), .26, .05, 'wood', bevel=.01, n=14); cyl((x, y, .045), .2, .09, 'timber', bevel=0, n=14)
    longtable(.12, .1, .1); longtable(.8, -.08, -.08); longtable(1.46, .12, .15); longtable(2.1, -.12, 0); [post(a, b, .8) for a, b in ((-.42, -.42), (.9, -.42), (2.42, -.42), (2.42, .5))]; lights(-.42, -.42, .9, -.42, .8, 5); lights(.9, -.42, 2.42, -.42, .8, 6); lights(-.42, -.42, .1, .55, .8, 4); lights(.9, -.42, 1.7, .75, .8, 5); lights(2.42, -.42, 2.42, .5, .8, 3); [barrel(a, b, m) for a, b, m in ((1.42, .72, 'mead'), (1.4, .54, None), (1.55, .62, 'mead'))]; flowerbed(-.36, -.34, 4, .08, seed=3); flowerbed(1.2, -.36, 5, .08, seed=6); sign(.3, .6, .66, 0, mug_sign)
def townsquare():  # 3 x 2: fountain, stalls, and a clock tower everyone can see
    slabs(-.46, 2.46, -.46, 1.46, 12, 8, 2, [(0, .4, 1, .4), (1.2, .3, .35, .3)]); block({(0, 1): 1}, 'red', 6, [((0, 1), 0)], 'sh_teal')
    x, y = 0, 1.0; box((x, y, 1.32), (.5, .5, 1.4), 'cream', 0); [beam((x + a * .25, y + b * .25, 1.32), (.065, .065, 1.4)) for a in (-1, 1) for b in (-1, 1)]; [(beam((x, y + b * .25, z), (.56, .055, .06)), beam((x + b * .25, y, z), (.055, .56, .06))) for z in (1.24, 1.98) for b in (-1, 1)]
    for k in range(4): n = len(CUR); cyl((0, -.262, 1.59), .16, .03, 'timber2', rot=(math.pi / 2, 0, 0), bevel=0, n=16); cyl((0, -.275, 1.59), .135, .03, 'white', rot=(math.pi / 2, 0, 0), bevel=0, n=16); beam((0, -.295, 1.63), (.014, .008, .09), 'hair3', e=.002); beam((.03, -.295, 1.59), (.07, .008, .014), 'hair3', e=.002); turn(n, x, y, 0, k * math.pi / 2)
    pyramid((x, y), 2.03, .27, .52, 'red')
    X, Y = 1.2, .35; [tile((X + math.cos(a) * .3, Y + math.sin(a) * .3, .09), (.1, .17, .18), ('stone', 'stone3', 'stone2')[i % 3], (0, 0, a)) for i, a in enumerate([j * .5236 for j in range(12)])]; cyl((X, Y, .13), .28, .03, 'water', bevel=0, n=20); cyl((X, Y, .24), .05, .34, 'stone3', bevel=.01, n=10); cyl((X, Y, .4), .15, .05, 'stone', r2=.17, bevel=.012, n=16); cyl((X, Y, .43), .14, .015, 'water', bevel=0, n=16); ball((X, Y, .49), .05, 'stone3', sub=2); [ball((X + .17 * math.cos(a), Y + .17 * math.sin(a), .3), .02, 'white', (.8, .8, 3), sub=1) for a in (.4, 2, 3.6, 5.2)]
    stall(2.05, 1.1, 'red', ('carrot', 'cabbage')); stall(1.15, 1.15, 'blue', ('bread', 'dough')); stall(2.12, .0, 'gold', ('rose', 'lilac', 'white'), -.5); [post(a, b, .78) for a, b in ((-.4, -.4), (.72, -.4), (2.4, .5))]; bunting(-.4, -.4, .72, -.4, .78, 9); bunting(.72, -.4, 2.4, .5, .78, 13); lantern(1.75, -.4); flowerbed(-.36, .02, 4, .08, seed=12); beam((.2, .12, .13), (.36, .1, .03), 'wood'); [beam((.2 + s * .13, .12, .06), (.03, .09, .12)) for s in (-1, 1)]
def bakershouse():  # 2 x 2: the shop below, the family above
    block({(0, 1): 3, (1, 1): 2, (0, 0): 2}, 'red', 8, [((0, 0), 0), ((1, 1), 0)], 'sh_teal'); slabs(.5, 1.46, -.46, .54, 4, 4, 5); awning(.0, -.5, .56, .8, .24, 'red'); awning(1.0, .5, .58, .76, .26, 'red'); ball((1.12, -.02, .17), .2, 'stone3', (1, .95, 1)); n = len(CUR); slab(.2, .2, -.19, .07, 'stone2', .05); slab(.15, .16, -.205, .08, 'glow', .045); turn(n, 1.12, -.02, 0, 0); chimney((1.12, .08, .28), .3, .12); homes.SMOKE.insert(0, [1.12, .08, .68])
    beam((.72, -.36, .17), (.44, .18, .04), 'wood'); [beam((.72 + s * .18, -.36, .08), (.03, .15, .16)) for s in (-1, 1)]; [ball((.56 + i * .11, -.36, .215), .043, 'bread', (1, 1.35, .75), sub=2) for i in range(4)]; sign(.42, .0, .74, 1, bread_sign); sack(1.36, .3, .9, .3); barrel(1.34, -.32, 'white', .8); flowerbed(1.02, -.4, 3, .08, seed=5)
def piekitchen():  # 2 x 2: a kitchen on a deck, with pies on every sill
    box((.5, .5, .04), (1.9, 1.9, .07), 'timber2', .015); [beam((.5, -.4 + i * .2, .085), (1.9, .17, .03), ('wood2', 'timber')[i % 4 == 3]) for i in range(10)]; n = len(CUR); block({(0, 1): 2, (1, 1): 1}, 'blue', 3, [((0, 1), 0)], 'sh_yellow'); [setattr(o, 'location', Vector(o.location) + Vector((0, 0, .05))) for o in CUR[n:]]; x = 1.3
    chimney((1.2, .78, .7), .72, .2); homes.SMOKE.insert(0, [1.2, .78, 1.52]); beam((1.0, .42, .3), (.62, .2, .04), 'wood'); [pie(.78 + i * .15, .42, .335, 1.15) for i in range(4)]; awning(1.0, .42, .64, .74, .3, 'cloth1'); [beam((1.0 + s * .34, .3, .33), (.03, .03, .6)) for s in (-1, 1)]; sign(.42, .62, .82, 0, fish_sign)
    for a in (-.32, .42): beam((a, -.28, .32), (.035, .035, .5))
    beam((.05, -.28, .54), (.82, .025, .025), 'timber2'); [(ball((-.2 + i * .125, -.28, .44), .043, ('fish', 'fish2')[i % 2], (.5, .75, 1.6), sub=2), box((-.2 + i * .125, -.28, .365), (.014, .05, .04), ('fish', 'fish2')[i % 2], 0)) for i in range(5)]; barrel(1.3, -.28, 'fish'); barrel(1.14, -.34, 'fish2', .85); crate(.86, -.3, 'fish', .2); lantern(.62, -.36); n = len(CUR); cyl((0, 0, .1), .1, .2, 'timber2', bevel=.0, n=10, rot=(0, 0, 0)); [cyl((0, 0, z), .108, .012, 'sack', bevel=0, n=10) for z in (.06, .1, .14)]; turn(n, -.32, .28, .08, 0)
def timberyard():  # 2 x 2: from tree to plank in one place
    block({(0, 1): 2}, 'green', 6, [((0, 1), 0)], 'sh_red'); shed(1.0, .92, .92, .86, .66, 'green', .3); beam((1.0, .62, .2), (.86, .3, .05), 'timber'); [beam((1.0 + s * .36, .62, .09), (.05, .24, .18)) for s in (-1, 1)]; cyl((1.0, .62, .27), .2, .022, 'iron2', rot=(math.pi / 2, 0, 0), bevel=0, n=18); cyl((.74, .62, .28), .06, .36, 'log', rot=(0, math.pi / 2, 0), n=10, bevel=0); planks(1.12, 1.12, 7, .56); planks(.8, 1.16, 4, .3, math.pi / 2)
    logs(-.02, .02, 3, .74, .085, .0); planks(1.0, -.2, 6, .62, .12); planks(.62, -.36, 2, .4, -.4); n = len(CUR); [beam((s * .16, 0, .5), (.05, .05, 1.06), 'timber', (0, -s * .17, 0)) for s in (-1, 1)]; beam((0, -.22, 1.04), (.055, .72, .055), 'timber'); cyl((0, -.52, .82), .007, .4, 'iron', bevel=0, n=5); cyl((0, -.52, .6), .055, .42, 'log', rot=(0, math.pi / 2, .5), n=10, bevel=0); turn(n, .62, .22, 0, .75); cyl((1.36, -.36, .09), .1, .18, 'log', bevel=0, n=12); cyl((1.36, -.36, .183), .08, .01, 'wood', bevel=0, n=12); beam((1.38, -.36, .28), (.022, .022, .24), 'wood', (0, .5, 0)); box((1.32, -.36, .2), (.11, .025, .07), 'iron2', 0, (0, .5, 0)); lantern(-.36, .38); [ball((.4 + i * .08, -.12 + (i % 2) * .06, .015), .026, 'wood', (1.4, .7, .5), sub=1) for i in range(4)]
RECIPES = dict(millbakery=(millbakery, 2, 2), inn=(inn, 3, 2), farmstead=(farmstead, 3, 2), beergarden=(beergarden, 3, 2), townsquare=(townsquare, 3, 2), bakershouse=(bakershouse, 2, 2), piekitchen=(piekitchen, 2, 2), timberyard=(timberyard, 2, 2))
def make_it(k): f, w, d = RECIPES[k]; kit.R.seed(5); homes.SMOKE.clear(); f(); centre(w, d)
def export(table, only, end='_1', start=''):
    import json; here = os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.read_factory_settings(use_empty=True); tot = {}; path = f'{here}/../models/recipes.json'; info = json.load(open(path)) if os.path.exists(path) else {}
    for k in only:
        begin(); shift.m = 0; f, w, d = table[k]; kit.R.seed(5); homes.SMOKE.clear(); f(); centre(w, d); info[k] = dict(smoke=[list(q) for q in homes.SMOKE]); bpy.context.view_layer.update(); o = join(start + k + end); tot[k] = sum(len(p.vertices) - 2 for p in o.data.polygons); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{here}/../models/{start}{k}{end}.glb', export_format='GLB', use_selection=True); bpy.data.objects.remove(o)
    json.dump(info, open(path, 'w')); print('triangles', tot)
if __name__ == '__main__': export(RECIPES, sys.argv[1].split(',') if len(sys.argv) > 1 else RECIPES)
