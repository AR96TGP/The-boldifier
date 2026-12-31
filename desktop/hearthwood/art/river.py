# City Hall in its three sizes, the port, and everything the river people bring. python river.py [name,name]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from recipes import *; import homes, kit, recipes
PAL.update(royal='#7C76B8', royal2='#6B65A6', royal3='#918BC8', royal4='#645EA0', teal='#4FA39B', teal2='#43918A', teal3='#6BB8AE', teal4='#3C857E', shell='#F6EDDC', lilyleaf='#6FB58A', lilypink='#F2A9BC', bark='#8E5A3C', blossom='#F2B4C0', blossom2='#E699AC', reed='#8DAF5B', reedtop='#8A5B3C')
def banner(x, y, z, k=0, m='royal', h=.34):  # cloth on a pole across, side k
    n = len(CUR); beam((0, -.03, 0), (.19, .02, .02), 'timber2', e=.004); put(mesh([(-.075, -.035, 0), (.075, -.035, 0), (.075, -.035, -h), (0, -.035, -h * .8), (-.075, -.035, -h)], [(0, 4, 3), (0, 3, 1), (1, 3, 2)]), m); ball((0, -.04, -h * .36), .032, 'gold', (1, .4, 1), sub=1); turn(n, x, y, z, k * math.pi / 2)
def clock(x, y, z, d, r=.13):
    for k in range(4): n = len(CUR); cyl((0, -d, 0), r + .025, .03, 'gold2', rot=(math.pi / 2, 0, 0), bevel=0, n=16); cyl((0, -d - .013, 0), r, .03, 'white', rot=(math.pi / 2, 0, 0), bevel=0, n=16); beam((0, -d - .033, .035), (.014, .008, r * .65), 'hair3', e=.002); beam((.028, -d - .033, 0), (r * .5, .008, .014), 'hair3', e=.002); turn(n, x, y, z, k * math.pi / 2)
def tower(x, y, z, h, w=.44, kind='royal', face=True, bell=False):  # a square turret that stands on a roof
    if bell: [beam((x + a * w * .42, y + b * w * .42, z + h / 2), (.055, .055, h)) for a in (-1, 1) for b in (-1, 1)]; box((x, y, z + .03), (w, w, .06), 'timber', .01); cyl((x, y, z + h * .6), .085, .15, 'gold', r2=.045, bevel=.01, n=12); ball((x, y, z + h * .46), .025, 'gold2', sub=1)
    else: box((x, y, z + h / 2), (w, w, h), 'cream', 0); [beam((x + a * w / 2, y + b * w / 2, z + h / 2), (.06, .06, h)) for a in (-1, 1) for b in (-1, 1)]; [(beam((x, y + b * w / 2, q), (w + .06, .05, .055)), beam((x + b * w / 2, y, q), (.05, w + .06, .055))) for q in (z + .03, z + h - .02) for b in (-1, 1)]
    if face and not bell: clock(x, y, z + h * .55, w / 2 + .005, w * .29)
    pyramid((x, y), z + h, w / 2 + .03, w * 1.15, kind); ball((x, y, z + h + w * 1.18), .04, 'gold', sub=1)
def board(x, y, a=0.0):  # news for the village
    n = len(CUR); [beam((s * .16, 0, .2), (.035, .035, .4)) for s in (-1, 1)]; box((0, 0, .29), (.36, .03, .2), 'wood2', .01); [box((dx, -.02, .3 + dz), (.085, .01, .1), m, 0, (0, q, 0)) for dx, dz, m, q in ((-.1, .01, 'white', .08), (.02, -.01, 'sack', -.06), (.11, .02, 'white', .03))]; beam((0, 0, .42), (.42, .1, .03), 'royal2'); turn(n, x, y, 0, a)
def yard(l):
    slabs(-.46, 2.46, -.46, .5, 11, 4, 4); board(.28, -.02, .25); lantern(.72, -.36); lantern(1.36, -.36)
    if l < 3: flowerbed(-.36, .36, 5, .1, seed=4); flowerbed(1.98, .36, 5, .1, seed=7); bushy(-.34, -.28); bushy(2.36, -.3)
    beam((2.0, -.1, .13), (.4, .12, .03), 'wood'); [beam((2.0 + s * .14, -.1, .06), (.03, .1, .12)) for s in (-1, 1)]
def hall1():  # Village Hall: a friendly house with a bell
    block({(0, 1): 1, (1, 1): 2, (2, 1): 1}, 'royal', 11, [((1, 1), 0)], 'sh_yellow'); yard(1); tower(1.0, 1.0, 1.60, .40, .36, bell=True); banner(.72, .56, 1.0, 0, h=.26); banner(1.28, .56, 1.0, 0, h=.26)
def hall2():  # Town Hall: taller, with a clock
    block({(0, 1): 2, (1, 1): 3, (2, 1): 2}, 'royal', 12, [((1, 1), 0)], 'sh_yellow'); yard(2); tower(1.0, 1.0, 1.9, .82, .48); banner(.72, .55, 1.42, 0); banner(1.28, .55, 1.42, 0); banner(-.26, .57, .98, 0, 'gold2', .28); banner(2.26, .57, .98, 0, 'gold2', .28); [beam((1 + s * .3, .36, .3), (.05, .05, .6)) for s in (-1, 1)]; beam((1, .42, .6), (.76, .32, .05), 'royal2')
def hall3():  # City Hall: two wings round a yard, and a tower you see from everywhere
    block({(0, 1): 3, (1, 1): 3, (2, 1): 3, (0, 0): 2, (2, 0): 2}, 'royal', 13, [((1, 1), 0)], 'sh_yellow'); slabs(.52, 1.48, -.46, .52, 4, 4, 4); X, Y = 1.0, .0
    tower(1.0, 1.0, 1.75, 1.05, .56); [tower(x, 1.0, 1.86, .26, .24, face=False, bell=False) for x in (0, 2)]; banner(.70, .54, 1.42, 0); banner(1.30, .54, 1.42, 0); [banner(x, -.44, .98, 0, 'gold2', .3) for x in (-.28, 2.28)]; [flag(x, 1.0, 2.36, 'gold', .2) for x in (0, 2)]
    cyl((X, Y - .05, .06), .2, .12, 'stone', bevel=.02, n=16); cyl((X, Y - .05, .125), .16, .02, 'water', bevel=0, n=16); cyl((X, Y - .05, .2), .035, .2, 'stone3', bevel=0, n=10); ball((X, Y - .05, .33), .055, 'gold', sub=2); lantern(.62, -.4); lantern(1.3, -.4); flowerbed(.62, .38, 2, .1, seed=4); flowerbed(1.3, .38, 2, .1, seed=6)
def deck(x0, x1, y0, y1, z=.05, legs=True):  # boards along x
    m = max(2, round((y1 - y0) / .13)); [beam(((x0 + x1) / 2, y0 + (y1 - y0) / m * (i + .5), z), (x1 - x0, (y1 - y0) / m * .9, .035), ('wood2', 'wood2', 'timber')[i % 3]) for i in range(m)]
    if legs: [cyl((x, y, z - .19), .035, .42, 'timber2', bevel=0, n=8) for x in (x0 + .05, x1 - .05) for y in (y0 + .06, y1 - .06)]
def rowboat(x, y, a=0.0, z=0.0, m='teal', oars=False):  # a proper little hull, long in y
    n = len(CUR); P = [(-.46, .02), (-.34, .11), (-.1, .16), (.14, .155), (.34, .1), (.46, .02)]; v = []; f = []
    for y_, w in P: b = .55; v += [(-w, y_, .13 + .05 * abs(y_) * 2), (-w * b, y_ * .86, .0), (w * b, y_ * .86, .0), (w, y_, .13 + .05 * abs(y_) * 2)]
    for i in range(5): o = i * 4; f += [(o, o + 4, o + 5, o + 1), (o + 1, o + 5, o + 6, o + 2), (o + 2, o + 6, o + 7, o + 3)]
    o = put(mesh(v, f), m); s = o.modifiers.new('t', 'SOLIDIFY'); s.thickness = .028; s.offset = 0; [beam((0, q, .1), (.24, .06, .02), 'wood') for q in (-.16, .1)]; put(mesh([(-.09, -.32, .035), (.09, -.32, .035), (.1, .3, .035), (-.1, .3, .035)], [(0, 1, 2, 3)]), 'wood2')
    for i in range(5):
        for s_ in (-1, 1): p, q = Vector((s_ * P[i][1], P[i][0], .135 + .1 * abs(P[i][0]))), Vector((s_ * P[i + 1][1], P[i + 1][0], .135 + .1 * abs(P[i + 1][0]))); u = q - p; o = cyl((p + q) / 2, .014, u.length + .01, 'shell', bevel=0, n=6); o.rotation_euler = u.to_track_quat('Z', 'Y').to_euler()
    if oars: [(cyl((s_ * .27, -.02, .1), .009, .42, 'wood', rot=(0, s_ * 1.95, 0), bevel=0, n=6), box((s_ * .46, -.02, .025), (.12, .05, .012), 'wood', 0, (0, s_ * .38, 0))) for s_ in (-1, 1)]
    turn(n, x, y, z, a)
def lilies(x, y, z=.0, n=4, seed=1, r_=.2):
    r = B(seed)
    for i in range(n): a = i * 2.4; q = r_ * (.4 + .6 * r.random()); cyl((x + math.cos(a) * q, y + math.sin(a) * q, z + .006), .06 + .02 * r.random(), .01, 'lilyleaf', bevel=0, n=9); (ball((x + math.cos(a) * q, y + math.sin(a) * q, z + .03), .028, 'lilypink', (1, 1, .8), sub=1) if i % 2 == 0 else None)
def glowball(x, y, z, s=1.0): ball((x, y, z), .05 * s, 'glow', (1, 1, 1.15), sub=1); cyl((x, y, z + .06 * s), .025 * s, .02, 'timber2', bevel=0, n=8); cyl((x, y, z - .058 * s), .022 * s, .012, 'timber2', bevel=0, n=8)
def reeds(x, y, n=5, seed=1): r = B(seed); [(cyl((x + r.uniform(-.07, .07), y + r.uniform(-.05, .05), h / 2), .008, h, 'reed', bevel=0, n=5), ball((x, y, h), .001, 'reedtop', sub=1)) for h in [r.uniform(.2, .36) for _ in range(n)]]
def port():  # 2 x 1: a boat house, and a jetty that reaches over the water
    n = len(CUR); block({(0, 0): 1}, 'blue', 5, [((0, 0), 1)], 'sh_red'); deck(.5, 1.46, -.46, .44, .06, False); deck(.28, .74, -1.4, -.46, .06); [cyl((x, y, .1), .035, .3, 'timber2', bevel=.008, n=8) for x, y in ((.27, -1.36), (.75, -1.36), (.27, -.62), (.75, -.62))]
    lantern(.64, -1.3); crate(.72, .2, 'cabbage', .2); crate(.98, .3, 'bread'); barrel(1.3, .28, 'fish'); barrel(1.34, .08); sack(.74, -.02, 1, .4); beam((1.3, -.3, .5), (.05, .05, .9)); beam((1.08, -.3, .92), (.56, .045, .045), 'timber2'); cyl((.84, -.3, .76), .006, .3, 'sack2', bevel=0, n=5); box((.84, -.3, .57), (.16, .14, .13), 'wood2', .015); flag(1.3, -.3, .95, 'heart', .24)
def embassy():  # 3 x 2: a round-shouldered house in teal, a lily pond, and lanterns
    block({(0, 1): 2, (1, 1): 2, (2, 1): 1}, 'teal', 14, [((1, 1), 0)], 'lilypink'); deck(-.46, 2.46, -.46, -.18, .05, False); slabs(.6, 1.4, -.16, .5, 3, 3, 5)
    for X, Y in ((0.02, .16), (2.0, .14)): cyl((X, Y, .02), .3, .05, 'stone3', bevel=.015, n=18); cyl((X, Y, .045), .26, .02, 'water', bevel=0, n=18); lilies(X, Y, .055, 5, int(X) + 2, .19)
    tower(1.0, 1.0, 1.36, .3, .36, 'teal', face=False); [cyl((1.0, .815 - q * .003, 1.53), .085 - q * .03, .02, m, rot=(math.pi / 2, 0, 0), bevel=0, n=12) for q, m in ((0, 'lilyleaf'), (1, 'lilypink'))]; [banner(x, .56, 1.0, 0, 'teal', .3) for x in (.5,)]
    [beam((x, -.36, .4), (.04, .04, .76)) for x in (-.42, .66, 1.36, 2.42)]
    for a, b in ((-.42, .66), (1.36, 2.42)):
        for i in range(4): t = (i + .5) / 4; glowball(a + (b - a) * t, -.36, .66 - .1 * math.sin(math.pi * t), .8)
        p = None
        for i in range(9):
            t = i / 8; q = Vector((a + (b - a) * t, -.36, .76 - .1 * math.sin(math.pi * t)))
            if p: v = q - p; o = cyl((p + q) / 2, .005, v.length, 'timber2', bevel=0, n=4); o.rotation_euler = v.to_track_quat('Z', 'Y').to_euler()
            p = q
    reeds(.42, .34, 6, 2); reeds(2.4, .4, 6, 5)
def pavilion(x, y, r=.4, z=.05, two=True):  # eight posts and a curved teal hat
    cyl((x, y, z), r + .1, .1, 'stone3', bevel=.02, n=16); cyl((x, y, z + .055), r + .05, .02, 'wood', bevel=0, n=16); [cyl((x + math.cos(a) * r, y + math.sin(a) * r, z + .32), .024, .54, 'heart', bevel=0, n=8) for a in [math.pi / 4 * i + .39 for i in range(8)]]
    cyl((x, y, z + .62), r + .2, .16, 'teal2', r2=r * .72, bevel=.02, n=8); cyl((x, y, z + .75), r * .74, .16, 'teal', r2=r * .3 if two is False else r * .5, bevel=.02, n=8)
    if two: cyl((x, y, z + .88), r * .42, .14, 'shell', bevel=0, n=8); cyl((x, y, z + 1.0), r * .78, .14, 'teal2', r2=r * .4, bevel=.02, n=8); cyl((x, y, z + 1.13), r * .42, .16, 'teal', r2=.03, bevel=.02, n=8); ball((x, y, z + 1.25), .05, 'gold', sub=2)
    else: ball((x, y, z + .86), .05, 'gold', sub=2)
    [glowball(x + math.cos(a) * (r + .16), y + math.sin(a) * (r + .16), z + .47, .75) for a in [math.pi / 2 * i + .785 for i in range(4)]]
def teatable(x, y, z=.0, a=0.0):
    n = len(CUR); cyl((0, 0, .13), .13, .025, 'wood', bevel=.006, n=14); cyl((0, 0, .06), .04, .12, 'timber', bevel=0, n=8); ball((.0, .01, .17), .042, 'teal3', (1, 1, .85), sub=2); cyl((.05, .01, .175), .01, .05, 'teal3', rot=(0, 1.0, 0), bevel=0, n=6); ball((0, .01, .207), .012, 'gold', sub=1); [cyl((dx, dy, .155), .018, .025, 'white', bevel=0, n=8) for dx, dy in ((-.07, -.05), (.06, -.06))]; [(cyl((math.cos(q) * .23, math.sin(q) * .23, .035), .06, .07, m, bevel=.012, n=10)) for q, m in ((.6, 'lilypink'), (2.7, 'cloth1'), (4.6, 'gold'))]; turn(n, x, y, z, a)
def teahouse():  # 2 x 2: tea under a round roof by the water
    slabs(-.46, 1.46, -.46, 1.46, 7, 7, 6, [(.62, .72, .5, .5)]); pavilion(.62, .72, .44); teatable(.62, .72, .11, .4); teatable(-.12, -.12, 0, .3); teatable(1.16, -.14, 0, 1.2); reeds(1.38, 1.3, 7, 3); bushy(-.34, 1.3, 1.1); flowerbed(-.36, .62, 2, .09, seed=4); flowerbed(-.36, .8, 2, .09, seed=5); lantern(-.38, -.4); n = len(CUR); beam((0, 0, .3), (.035, .035, .6)); box((0, -.03, .5), (.24, .03, .17), 'teal2', .01); ball((-.01, -.055, .5), .04, 'white', (1, .4, .8), sub=1); cyl((.045, -.055, .505), .008, .035, 'white', rot=(0, 1, 0), bevel=0, n=5); turn(n, .5, -.38, 0, .15)
def boatbuilder():  # 2 x 2: a hull on the stocks under an open roof
    slabs(-.46, 1.46, -.46, .1, 7, 2, 8); block({(0, 1): 1}, 'teal', 7, [((0, 1), 0)], 'lilypink'); shed(1.0, .62, .9, 1.16, .74, 'teal', .3)
    n = len(CUR); rowboat(0, 0, 0, 0, 'shell'); [setattr(o, 'scale', (1.25, 1.25, 1.3)) or setattr(o, 'location', Vector(o.location) * 1.25) for o in CUR[n:]]; turn(n, 1.0, .58, .16, 0); [beam((1.0, y, .09), (.4, .06, .18), 'timber') for y in (.3, .86)]
    rowboat(.12, -.02, 1.75, .0, 'teal'); planks(1.12, -.3, 5, .6, .1); beam((.62, .12, .15), (.34, .2, .035), 'wood'); [beam((.62 + s * .13, .12, .07), (.03, .16, .14)) for s in (-1, 1)]; box((.58, .1, .19), (.05, .05, .05), 'iron2', .01); beam((.68, .12, .185), (.16, .03, .02), 'timber2', (0, 0, .5)); barrel(1.38, -.06, 'mead', .85); lantern(-.38, -.38); [ball((.5 + i * .09, -.2 + (i % 2) * .07, .015), .026, 'wood', (1.4, .7, .5), sub=1) for i in range(5)]
def teagarden():  # 3 x 2: two round roofs over a pond full of lilies
    slabs(-.46, 2.46, -.46, 1.46, 11, 7, 9, [(.2, .8, .5, .5), (1.4, .55, .62, .5), (2.1, 1.05, .3, .3)]); pavilion(.2, .82, .42); teatable(.2, .82, .11, .4); X, Y = 1.36, .5; cyl((X, Y, .03), .56, .07, 'stone3', bevel=.02, n=22); cyl((X, Y, .065), .5, .02, 'water', bevel=0, n=22); lilies(X, Y, .078, 9, 3, .42)
    n = len(CUR); [beam((0, -.42 + i * .12, .1 + .1 * math.sin(math.pi * (i + .5) / 8)), (.24, .11, .03), 'heart') for i in range(8)]; [beam((s * .12, 0, .3), (.025, .8, .025), 'heart') for s in (-1, 1)]; [beam((s * .12, y, .2), (.025, .025, .22), 'heart') for s in (-1, 1) for y in (-.38, 0, .38)]; turn(n, X + .08, Y, 0, .5)
    x, y = 2.12, 1.06; cyl((x, y, .3), .07, .6, 'bark', r2=.05, bevel=0, n=10, rot=(0, .12, 0)); [ball((x + dx, y + dy, z), q, m, lump=.18) for dx, dy, z, q, m in ((.05, 0, .82, .3, 'blossom'), (.24, -.08, .7, .2, 'blossom2'), (-.2, .04, .72, .22, 'blossom'), (.02, -.2, .68, .18, 'blossom2'))]; [glowball(x + dx, y + dy, .5, .8) for dx, dy in ((-.2, -.16), (.2, -.2), (.02, .22))]; [ball((x + math.cos(i * 1.9) * .3, y + math.sin(i * 1.9) * .28, .035), .018, 'blossom', (1, 1, .4), sub=1) for i in range(9)]
    teatable(-.1, -.14, 0, .3); teatable(.62, -.2, 0, 1.2); teatable(2.12, -.12, 0, 2.1); lantern(-.38, -.4); lantern(1.4, -.38); flowerbed(1.72, 1.36, 3, -.09, seed=5); flowerbed(.86, 1.34, 5, .09, seed=6); reeds(.86, .98, 5, 4); bushy(2.36, .5)
def harbour():  # 3 x 2: a lighthouse, a boat house, and boats along the jetty
    deck(-.46, 2.46, -.46, .5, .06, False); block({(1, 1): 2, (2, 1): 1}, 'teal', 9, [((1, 1), 0)], 'sh_red'); deck(.74, 1.26, -1.42, -.46, .06); [cyl((x, y, .1), .035, .3, 'timber2', bevel=.008, n=8) for x, y in ((.73, -1.38), (1.27, -1.38), (.73, -.66), (1.27, -.66))]; rowboat(.46, -.98, .06, -.1, 'red'); rowboat(1.56, -1.02, -.08, -.1, 'teal')
    x, y = .02, .98; cyl((x, y, .1), .42, .2, 'stone', bevel=.03, n=18); [cyl((x, y, .2 + .3 * i + .15), .33 - .035 * i, .3, ('white', 'heart')[i % 2], r2=.33 - .035 * (i + 1), bevel=0, n=20) for i in range(5)]; cyl((x, y, 1.73), .24, .05, 'timber', bevel=.01, n=18); cyl((x, y, 1.87), .12, .24, 'glow', bevel=0, n=12); [beam((x + math.cos(a) * .14, y + math.sin(a) * .14, 1.87), (.02, .02, .24), 'iron', e=.003) for a in [math.pi / 3 * i for i in range(6)]]; cyl((x, y, 2.08), .23, .2, 'red', r2=.03, bevel=.02, n=18); ball((x, y, 2.2), .035, 'gold', sub=1); n = len(CUR); kit.door((0, -.4, .02), .18, .3); turn(n, x, y, 0, 0); n = len(CUR); window((0, -.3, .85), .1, .14, 'y', False); turn(n, x, y, 0, 0)
    for a in (1.72, 2.4): beam((a, .26, .32), (.035, .035, .54))
    beam((2.06, .26, .57), (.76, .025, .025), 'timber2'); [(ball((1.8 + i * .125, .26, .47), .043, ('fish', 'fish2')[i % 2], (.5, .75, 1.6), sub=2), box((1.8 + i * .125, .26, .395), (.014, .05, .04), ('fish', 'fish2')[i % 2], 0)) for i in range(5)]; barrel(2.3, -.3, 'fish'); barrel(2.14, -.36, 'fish2', .85); crate(1.9, -.3, 'fish', .2); lantern(.64, -.38); lantern(1.14, -1.32); crate(-.3, .1, 'cabbage', .3); sack(-.1, .12, 1, .4); flag(2.42, -.38, .06, 'teal', .8)
def folk(k, hat=True):  # the river people: teal clothes, a hat made of a lily leaf, a little light
    shirt, skin, hair = (('teal', 'skin3', 'hair3'), ('teal3', 'skin', 'hair2'), ('lilypink', 'skin2', 'hair3'))[k]; villager(shirt, skin, hair, 0); cyl((0, .0, .305), .135, .02, 'lilyleaf', r2=.12, bevel=.004, n=14); cyl((0, 0, .33), .1, .04, 'lilyleaf', r2=.02, bevel=.004, n=14); ball((.05, -.04, .345), .03, 'lilypink', (1, 1, .8), sub=1); beam((.11, -.05, .17), (.012, .012, .2), 'timber2', e=.002); ball((.11, -.085, .2), .026, 'glow', sub=1)
def boat_own():  # yours: a red boat with two of the village
    rowboat(0, 0, 0, 0, 'red', True); n = len(CUR); villager(*VILL[1]); turn(n, 0, .1, .06, math.pi); n = len(CUR); villager(*VILL[3]); turn(n, 0, -.17, .06, 0); crate(0, .3, 'bread'); [setattr(o, 'location', Vector(o.location) + Vector((0, 0, .04))) for o in CUR[-6:]]
def boat_river():  # theirs: a teal boat with a round roof and a lantern
    rowboat(0, 0, 0, 0, 'teal', True); [beam((a * .1, y, .27), (.018, .018, .28), 'timber2', e=.003) for a in (-1, 1) for y in (.0, .28)]; cyl((0, .14, .43), .2, .07, 'lilyleaf', r2=.1, bevel=.01, n=12); ball((0, .14, .485), .035, 'lilypink', (1, 1, .8), sub=1); n = len(CUR); folk(0); turn(n, 0, -.18, .06, 0); beam((0, -.43, .28), (.018, .018, .26), 'timber2', e=.003); glowball(0, -.45, .37, .8)
RECIPES.clear(); RECIPES.update(hall_1=(hall1, 3, 2), hall_2=(hall2, 3, 2), hall_3=(hall3, 3, 2), port_1=(port, 2, 1), embassy_1=(embassy, 3, 2), teahouse_1=(teahouse, 2, 2), boatbuilder_1=(boatbuilder, 2, 2), teagarden_1=(teagarden, 3, 2), harbour_1=(harbour, 3, 2), boat_own=(boat_own, 1, 1), boat_river=(boat_river, 1, 1), folk_0=(lambda: folk(0), 1, 1), folk_1=(lambda: folk(1), 1, 1), folk_2=(lambda: folk(2), 1, 1))
if __name__ == '__main__': recipes.export(RECIPES, sys.argv[1].split(',') if len(sys.argv) > 1 else RECIPES, '')
