# Every building of the game. The first model is the building, the next ones are only the parts a level adds, so a house really grows.
# One tile is 1 unit, the middle of the ground it stands on is (0, 0), the front looks to -y and +x.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from kit import *; import kit
PAL.update(wheat='#E9C25C', wheat2='#D9AC45', log='#A06B45', wood='#E8C589', wood2='#D9B074', hay='#EBCB6B', fish='#8FB6C9', fish2='#E59A7B', sack='#EADFC4', sack2='#D8C9A6', cobble='#BDB2A3', cobble2='#A99E92', skin='#F2C9A5', skin2='#C98F66', skin3='#8A5A3E', hair='#6B4630', hair2='#D9A551', hair3='#3F3230', boot='#6A4632', sh_red='#D26A5C', sh_blue='#6C8FC4', sh_green='#79A871', sh_yellow='#E5B453', sh_plum='#A07BB0', sh_teal='#5FA6A3', gold='#F0BE4A', gold2='#D99E30', carrot='#EE8A3C', heart='#E2706C', moon='#F4E6B0', leafg='#86B45C', plaster='#EAD7B6', dough='#E7BE82', lilac='#B9A2DE', iron2='#87858F', cloth1='#6C92C6', mead='#E8A93E')
B = random.Random
def shift(dx, dy=0, dz=0):  # moves what was placed since the last begin or mark
    for o in CUR[shift.m:]: o.location = Vector(o.location) + Vector((dx, dy, dz))
    shift.m = len(CUR)
def mark(): shift.m = len(CUR)
shift.m = 0
def room(x, y, w, d, h, rise, kind, foot=.1, over=.07, wall='cream', th=.07):
    footing(x, y, w + .02, d + .02, foot); box((x, y, foot + h / 2 - .02), (w, d, h), wall, .03); timber(x, y, w, d, foot, h); prism((x, y, foot + h - .02), d, w, rise, wall); roof((x, y, foot + h - .02), w, d, rise, kind, over, th)
def roof_y(x, y, z, L, W, rise, kind, over=.07, th=.07):  # a roof whose ridge runs from front to back
    n = len(CUR); roof((0, 0, 0), L, W, rise, kind, over, th); turn(n, x, y, z)
def fence(x0, y0, x1, y1, h=.2):
    L = math.hypot(x1 - x0, y1 - y0); n = max(1, round(L / .28)); a = math.atan2(y1 - y0, x1 - x0)
    for i in range(n + 1): t = i / n; hh = h * F.uniform(.97, 1.08); beam((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, hh / 2), (.046, .046, hh), e=.012, wob=.003); cyl((x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, hh + .010), .030, .026, 'timber2', r2=.008, bevel=0, n=4, rot=(0, 0, a + math.pi / 4))
    n0 = len(CUR)
    for z in (h * .42, h * .78): beam((0, .014, z + F.uniform(-.004, .004)), (L, .020, .030), 'timber2', (0, F.uniform(-.02, .02), 0), .005, .003)
    m = max(2, round(L / .075)); [brick((-L / 2 + L * (i + .5) / m, -.012, h * .5), (.034, h * F.uniform(.74, .90), .014), F.choice(('timber', 'timber', 'timber2')), (math.pi / 2, F.uniform(-.05, .05), 0), .006, .003) for i in range(m) if abs((i + .5) / m * n - round((i + .5) / m * n)) > .12]
    turn(n0, (x0 + x1) / 2, (y0 + y1) / 2, 0, a)
def barrel(x, y, top=None, s=1.0):
    for i in range(10):  # ten bent staves
        a = i * .6283; v = [(math.cos(a + d) * r, math.sin(a + d) * r, z * s) for z, r in ((0, .060 * s), (.055 * s / s, .074 * s), (.145, .074 * s), (.2, .060 * s)) for d in (-.29, .29)]; put(mesh(v, [(k, k + 1, k + 3, k + 2) for k in (0, 2, 4)]), ('timber', 'timber', 'timber2')[i % 3], (x, y, 0))
    cyl((x, y, .186 * s), .059 * s, .012 * s, 'timber2', bevel=0, n=10); [cyl((x, y, z * s), r * s, .016 * s, 'iron', bevel=0, n=12) for z, r in ((.03, .0715), (.075, .0775), (.125, .0775), (.17, .0715))]
    if top: ball((x, y, .2 * s), .056 * s, top, (1, 1, .55))
def crate(x, y, m='carrot', a=0.0):
    n0 = len(CUR); box((0, 0, .06), (.16, .13, .10), 'timber2', 0); [brick((0, sy * .072, .028 + i * .046), (.186, .038, .012), ('timber', 'wood2')[(i + (sy > 0)) % 2], (math.pi / 2, 0, 0 if sy < 0 else math.pi), .003, .002) for i in range(3) for sy in (-1, 1)]; [brick((sx * .088, 0, .028 + i * .046), (.142, .038, .012), 'timber', (math.pi / 2, 0, sx * math.pi / 2), .003, .002) for i in range(3) for sx in (-1, 1)]; [beam((sx * .086, sy * .071, .072), (.018, .018, .144), 'timber2', e=.004) for sx in (-1, 1) for sy in (-1, 1)]; turn(n0, x, y, 0, a); [ball((x + dx, y + dy, .145), .04, m) for dx, dy in ((-.04, -.02), (.045, .0), (0, .035))]
def sack(x, y, s=1.0, a=0.0, m='sack'): box((x, y, .075 * s), (.15 * s, .12 * s, .16 * s), m, .05 * s, (0, 0, a), .8); ball((x, y, .165 * s), .03 * s, 'sack2', (1, 1, .8))
def logs(x, y, n=3, L=.5, r=.055, a=0.0):  # a neat pile
    k = 0
    for row in range(n):
        for i in range(n - row):
            p = (i - (n - row - 1) / 2) * r * 2.05; z = r + row * r * 1.75; c, s = math.cos(a), math.sin(a); X, Y = x - s * p, y + c * p
            cyl((X, Y, z), r, L, 'log', rot=(0, math.pi / 2, a), bevel=.012, n=10); [cyl((X + c * e * (L / 2 + .002), Y + s * e * (L / 2 + .002), z), r * .74, .008, 'wood', rot=(0, math.pi / 2, a), bevel=0, n=10) for e in (-1, 1)]
def planks(x, y, n=4, L=.5, a=0.0):
    for k in range(n): [box((x - math.sin(a) * dy, y + math.cos(a) * dy, .035 + k * .042), (L, .1, .032), ('wood', 'wood2')[(k + j) % 2], .008, (0, 0, a)) for j, dy in enumerate((-.055, .055))]
def flowerbed(x, y, n=4, dx=.09, dy=0.0, seed=1):
    r = B(seed)
    for i in range(n): X, Y = x + i * dx + r.uniform(-.015, .015), y + i * dy + r.uniform(-.025, .025); h = r.uniform(.07, .11); cyl((X, Y, h / 2), .006, h, 'leaf2', bevel=0, n=3); bloom((X, Y, h), .034, r.choice(['rose', 'white', 'pumpkin', 'lilac', 'gold']), (F.uniform(-.4, .4), F.uniform(-.6, .1), 1)); leaves([((X, Y, .02 + h * .2 * q), (math.cos(q * 2.1), math.sin(q * 2.1), .5)) for q in range(4)], ('leafg', 'leaf2'), .022)
def bushy(x, y, s=1.0): clump((x, y, .07 * s), .11 * s, ('leafg', 'ivy2')); clump((x + .09 * s, y - .03 * s, .05 * s), .075 * s, ('leaf', 'leafg'))
def flag(x, y, z, m='thatch', h=.26): cyl((x, y, z + h / 2), .012, h, 'timber2', bevel=0, n=8); box((x + .085, y, z + h - .05), (.16, .014, .09), m, .006)
def awning(x, y, z, w, d=.24, a='red', b='white'):
    n = max(4, round(w / .075)); [box((x - w / 2 + w / n * (i + .5), y, z), (w / n * .98, d, .028), (a, b)[i % 2], .01, (.42, 0, 0)) for i in range(n)]
def table(x, y, m='mead'):
    cyl((x, y, .13), .1, .026, 'wood2', bevel=.008, n=14); cyl((x, y, .06), .022, .12, 'timber', bevel=0); [cyl((x + dx, y + dy, .16), .02, .045, m, bevel=.004, n=8) for dx, dy in ((-.04, .01), (.045, -.02))]
    for a in (.4, 2.5, 4.6): cyl((x + math.cos(a) * .165, y + math.sin(a) * .165, .04), .036, .08, 'timber', bevel=.01)
# ---- homes: 2 by 1
def cottage1(k): cottage(k); shift(-.42); flowerbed(.2, -.33, 6, .11, seed=len(k)); fence(.12, -.44, .92, -.44, .17); fence(.92, -.44, .92, .4, .17)
def cottage2(k):
    X = .22; footing(X, .06, .5, .52, .09); box((X, .06, .24), (.5, .5, .34), 'cream', .03); timber(X, .06, .5, .5, .08, .34); prism((X, .06, .4), .5, .5, .17, 'cream'); roof((X, .06, .4), .5, .5, .17, k, .05, .07); chimney((X + .06, .17, .5), .34, .17); window((X + .26, .06, .18), .13, .15, 'x'); window((X, -.2, .17), .15, .15)
def cottage3(k):
    x, y = -.54, .05; box((x, y, .97), (.32, .32, .38), 'cream', .03); timber(x, y, .32, .32, .8, .34); window((x, y - .175, .9), .12, .16, 'y', False); window((x + .175, y, .9), .12, .16, 'x', False); cyl((x, y, 1.33), .28, .36, 'red' if k == 'thatch' else k, r2=.03, bevel=.04, n=4, rot=(0, 0, math.pi / 4)); flag(x, y, 1.46, 'gold')
    box((.7, -.12, .2), (.36, .44, .3), 'cream', .03); footing(.7, -.12, .37, .45, .08); timber(.7, -.12, .36, .44, .07, .28); box((.7, -.12, .37), (.46, .54, .05), 'timber', .02); fence(.52, -.35, .88, -.35, .14); [setattr(o, 'location', Vector(o.location) + Vector((0, 0, .39))) for o in CUR[-4:]]
    window((.89, -.12, .15), .13, .15, 'x', False); lantern(.02, -.42); [ball((.6 + i * .09, -.02, .43), .05, ('leafg', 'rose', 'leafg')[i]) for i in range(3)]
# ---- food
def cab(x, y): ball((x, y, .15), .078, 'cabbage', (1, 1, .85), lump=.25); [ball((x + math.cos(q) * .055, y + math.sin(q) * .055, .125), .06, 'cabbage2', (1, .7, .6), (0, 0, q)) for q in (.3, 2.4, 4.5)]
def pumpk(x, y): ball((x, y, .145), .072, 'pumpkin', (1.1, 1.1, .82), lump=.3); cyl((x, y, .21), .012, .05, 'leaf2', bevel=0, n=6)
def carrots(x, y): [ball((x + math.cos(a) * .025, y + math.sin(a) * .025, .15), .035, 'leafg', (.5, .5, 1.6), (math.sin(a) * -.5, math.cos(a) * .5, 0)) for a in (0, 2.1, 4.2)]
def field(gate=True):
    box((0, 0, .015), (1.86, 1.86, .07), 'soil', .03); fence(-.94, -.94, -.28, -.94); fence(.1, -.94, .94, -.94); fence(.94, -.94, .94, .94); fence(-.94, .94, .94, .94); fence(-.94, -.94, -.94, .94)
def veg1():
    field()
    for r, (x0, x1) in enumerate(((-.72, .74), (-.72, .74), (-.72, .74), (.2, .74))):
        y = -.68 + r * .33; box(((x0 + x1) / 2, y, .065), (x1 - x0 + .16, .19, .07), 'soil2', .035); n = round((x1 - x0) / .21); [(cab, pumpk, carrots, cab)[r](x0 + (x1 - x0) * j / n, y) for j in range(n + 1)]
    X, Y = -.46, .5; box((X, Y, .26), (.5, .5, .44), 'timber', .03); prism((X, Y, .46), .5, .5, .24, 'timber'); roof((X, Y, .46), .5, .5, .24, 'thatch', .07, .07); door((X, Y - .25, .06), .17, .27)
def veg2():  # water for the beds: a pump, a trough, and a long gutter
    cyl((.6, .66, .2), .17, .34, 'timber', bevel=.03); [cyl((.6, .66, z), .178, .03, 'iron', bevel=.005) for z in (.1, .3)]; cyl((.6, .66, .365), .145, .02, 'water', bevel=0); cyl((.3, .66, .22), .03, .36, 'timber2', bevel=.008); box((.3, .6, .36), (.04, .2, .03), 'iron', .01); [box((-.845, -.35, .13), (.1, .9, .05), 'timber2', .015), box((-.845, -.35, .152), (.06, .86, .02), 'water', .004)]; crate(.0, .68, 'carrot'); crate(.02, .47, 'cabbage', .3)
def veg3():  # a glass house where the shed looks out, and a scarecrow
    X, Y = .2, .62; [box((X + dx, Y + dy, .62), (.03, .03, .3), 'white', .006) for dx, dy in ()]
    box((-.46, .5, .98), (.24, .24, .34), 'cream', .03); timber(-.46, .5, .24, .24, .84, .3); cyl((-.46, .5, 1.27), .22, .24, 'red', r2=.02, bevel=.03, n=4, rot=(0, 0, math.pi / 4)); window((-.46, .375, .9), .1, .14, 'y', False); flag(-.46, .5, 1.36, 'leafg', .2)
    x, y = .33, -.18; cyl((x, y, .26), .018, .5, 'timber2', bevel=0); cyl((x, y, .37), .014, .34, 'timber2', rot=(0, math.pi / 2, .3), bevel=0); box((x, y, .36), (.15, .09, .17), 'sh_blue', .035, (0, 0, .3)); ball((x, y, .5), .062, 'sack'); cyl((x, y, .55), .1, .02, 'thatch2', bevel=.006); cyl((x, y, .59), .055, .08, 'thatch', r2=.035, bevel=.015)
def fishing1():
    box((-.42, .08, .05), (.92, .74, .08), 'timber2', .02); [cyl((x, y, .0), .035, .16, 'timber', bevel=.01) for x in (-.85, .0) for y in (-.27, .43)]; mark(); room(0, 0, .56, .5, .42, .24, 'blue', .02, .08, 'plaster'); door((-.1, -.26, .04), .16, .27); window((.12, -.26, .16), .12, .14, 'y', False); window((.29, 0, .16), .13, .15, 'x', False); shift(-.46, .14, .08)
    for y in (-.2, .3): cyl((.24, y, .22), .022, .44, 'timber', bevel=0)
    cyl((.24, .05, .42), .014, .54, 'timber2', rot=(math.pi / 2, 0, 0), bevel=0); [(ball((.24, -.12 + i * .11, .33), .042, ('fish', 'fish2', 'fish', 'fish2')[i], (.45, .7, 1.6)), box((.24, -.12 + i * .11, .255), (.012, .05, .04), ('fish', 'fish2', 'fish', 'fish2')[i], .004)) for i in range(4)]; barrel(.05, -.36, 'fish')
def boat(x, y, a=0.0, sail=False):
    n = len(CUR); ball((0, 0, .1), .14, 'timber', (2.1, 1, .75)); box((0, 0, .17), (.7, .34, .12), 'cream', .05); box((0, 0, .2), (.52, .2, .1), 'timber2', .04); [box((q, 0, .24), (.05, .27, .025), 'wood', .008) for q in (-.12, .12)]; turn(n, x, y, 0, a)
def fishing2(): boat(.62, -.06, 1.35); crate(.3, -.36, 'fish'); [cyl((x, .42, .15), .02, .3, 'timber', bevel=0) for x in (.42, .9)]; box((.66, .42, .27), (.52, .02, .14), 'sack2', .008)
def fishing3(): x, y = -.46, .14; box((x, y, .9), (.26, .26, .34), 'white', .03); [box((x, y, z), (.275, .275, .05), 'red', .015) for z in (.82, .95)]; cyl((x, y, 1.11), .15, .1, 'glow', bevel=.02, n=12); cyl((x, y, 1.23), .21, .16, 'red', r2=.02, bevel=.03, n=12); barrel(-.14, -.4, 'fish2'); lantern(.42, -.42)
def wheat(x, y, r): h = r.uniform(.22, .28); cyl((x, y, .04 + h / 2), .028, h, 'wheat2', r2=.045, bevel=0, n=5); ball((x + r.uniform(-.01, .01), y, .06 + h), .052, 'wheat', (.95, .95, 1.5), (r.uniform(-.2, .2), r.uniform(-.2, .2), 0))
def farm1():
    field(); r = B(4)
    for i in range(12):
        for j in range(8):
            x, y = -.8 + i * .145, -.8 + j * .15
            if not (x < -.05 and y > .1) and not (-.32 < x < .14 and y < -.6): wheat(x + r.uniform(-.02, .02), y + r.uniform(-.02, .02), r)
    X, Y = -.48, .52; box((X, Y, .28), (.6, .52, .46), 'red2', .03); [box((X + dx, Y - .265, .28), (.035, .03, .46), 'white', .008) for dx in (-.29, .29)]; prism((X, Y, .5), .52, .6, .26, 'red2'); roof((X, Y, .5), .6, .52, .26, 'thatch', .06, .07); box((X, Y - .265, .2), (.28, .03, .34), 'timber', .01); [box((X, Y - .285, .2), (.4, .02, .03), 'white', .006, (0, a, 0)) for a in (.88, -.88)]; box((X, Y - .27, .5), (.12, .03, .1), 'timber2', .01)
def bale(x, y, z=0.0, a=0.0): cyl((x, y, .11 + z), .11, .17, 'hay', rot=(math.pi / 2, 0, a), bevel=.03, n=14); cyl((x, y, .11 + z), .06, .176, 'thatch2', rot=(math.pi / 2, 0, a), bevel=.0, n=12)
def farm2(): bale(-.72, .1, 0, .2); bale(-.5, .08, 0, -.1); bale(-.6, .09, .17, .1); bale(-.26, .12, 0, .5); sack(-.08, .3); sack(-.02, .46, .9, .4)
def farm3():  # a tall silo beside the barn
    cyl((.02, .68, .5), .19, .96, 'plaster', bevel=.03, n=18); [cyl((.02, .68, z), .197, .04, 'timber', bevel=.01, n=18) for z in (.2, .55, .9)]; cyl((.02, .68, 1.08), .25, .24, 'blue', r2=.03, bevel=.04, n=18); ball((.02, .68, 1.21), .035, 'gold'); box((-.48, .52, .88), (.17, .17, .16), 'white', .02); cyl((-.48, .52, 1.02), .16, .14, 'blue', r2=.02, bevel=.02, n=4, rot=(0, 0, math.pi / 4))
def windmill1():
    mark(); n = 9
    for i in range(n): a = 2 * math.pi * i / n; box((math.cos(a) * .35, math.sin(a) * .35, .07), (.13, .24, .14), ('stone', 'stone2', 'stone3')[i % 3], .035, (0, 0, a))
    cyl((0, 0, .62), .34, 1.06, 'cream', r2=.23, bevel=.03, n=22); [cyl((0, 0, z), r, .05, 'timber', bevel=.018, n=22) for z, r in ((.55, .31), (1.14, .25))]; cyl((0, 0, 1.32), .32, .36, 'red', r2=.06, bevel=.05, n=22); ball((0, 0, 1.53), .055, 'thatch'); door((0, -.325, .1), .18, .31); window((0, -.27, .7), .12, .16, 'y', False); cyl((0, -.27, 1.12), .045, .24, 'timber2', rot=(math.pi / 2, 0, 0)); shift(-.42, .05); sack(-.02, -.3); sack(.12, -.36, .9, .5); fence(.2, .42, .92, .42, .17); bushy(.72, .2)
def sails():  # turns by itself in the game, round (0, 0, 0)
    ball((0, -.05, 0), .062, 'timber')
    for k in range(4):
        a = k * math.pi / 2; d = Vector((math.cos(a), 0, math.sin(a))); s = Vector((-math.sin(a), 0, math.cos(a))); r = (0, -a, 0); box(d * .3, (.6, .035, .04), 'timber', .01, r); box(d * .36 + s * .08, (.44, .022, .14), 'sail', .01, r); [box(d * q + s * .08 + Vector((0, -.016, 0)), (.02, .016, .14), 'timber2', .004, r) for q in (.2, .36, .52)]
def windmill2(): room(.38, .06, .6, .52, .34, .2, 'red'); door((.3, -.21, .08), .17, .26); window((.69, .06, .18), .13, .15, 'x', False); sack(.52, -.32, 1, .3); sack(.66, -.3, .9)
def windmill3(): x, y = .56, .08; cyl((x, y, .72), .16, .5, 'stone3', bevel=.03, n=14); [cyl((x, y, z), .168, .035, 'timber', bevel=.01, n=14) for z in (.6, .9)]; cyl((x, y, 1.06), .22, .22, 'red', r2=.02, bevel=.03, n=14); flag(x, y, 1.14, 'white', .22); barrel(.88, -.32, 'sack'); lantern(.1, -.44)
def bakery1(): mark(); bakery(); shift(-.44); bushy(.78, .24); fence(.62, .42, .94, .42, .17); fence(.94, -.1, .94, .42, .17)
def bakery2():
    room(.42, .1, .5, .56, .36, .2, 'red'); x, y = .42, -.24; ball((x, y + .04, .2), .17, 'stone3', (1, .8, 1)); arch((x, y - .1, .1), .17, .17, .05, 'glow', 'y', .01); chimney((.5, .24, .56), .42, .19); window((.68, .1, .17), .13, .15, 'x', False); planks(.78, -.3, 2, .26, .3)
def bakery3(): x, y = -.44, 0; box((x + .1, y, 1.06), (.34, .34, .34), 'cream', .03); timber(x + .1, y, .34, .34, .9, .32); window((x + .1, y - .185, .97), .13, .16, 'y', False); window((x + .285, y, .97), .13, .16, 'x', False); cyl((x + .1, y, 1.36), .3, .32, 'red', r2=.03, bevel=.04, n=4, rot=(0, 0, math.pi / 4)); ball((x + .1, y, 1.55), .07, 'bread', (1.5, .9, .8)); table(.84, -.06, 'bread'); lantern(.16, -.43)
# ---- crafts
def lumber1():
    [cyl((x, y, .27), .035, .54, 'log', bevel=.01) for x in (-.84, -.1) for y in (-.28, .32)]; roof((-.47, .02, .52), .78, .64, .24, 'green', .06, .06); box((-.47, .3, .27), (.72, .04, .44), 'wood2', .015); logs(-.5, .1, 3, .52, .058); logs(.5, .16, 3, .62, .075); cyl((.3, -.28, .09), .1, .18, 'log', bevel=.02); cyl((.3, -.28, .183), .078, .01, 'wood', bevel=0); box((.33, -.28, .27), (.022, .022, .24), 'wood', .005, (0, .5, 0)); box((.27, -.28, .19), (.11, .025, .07), 'iron2', .01, (0, .5, 0)); [ball((.55 + i * .07, -.34 + (i % 2) * .05, .015), .025, 'wood', (1.4, .7, .5)) for i in range(4)]
def lumber2(): mark(); [box((dx, s * .1, .13), (.035, .035, .3), 'timber', .01, (s * .5, 0, 0)) for dx in (-.16, .16) for s in (-1, 1)]; cyl((0, 0, .24), .055, .56, 'log', rot=(0, math.pi / 2, 0), n=10); shift(.74, -.24); logs(.5, .16, 1, .001, .001); box((-.47, -.34, .02), (.7, .16, .04), 'wood2', .012); planks(-.6, -.36, 3, .34, 0); barrel(-.24, -.38)
def lumber3(): x, y = -.47, .05; box((x, y, .82), (.42, .34, .3), 'log', .03); [box((x, y, .72 + i * .09), (.44, .36, .03), 'timber', .01) for i in range(3)]; window((x, y - .19, .76), .13, .16, 'y', False); window((x + .22, y, .76), .13, .16, 'x', False); prism((x, y, .95), .34, .42, .17, 'log'); roof((x, y, .95), .42, .34, .17, 'green', .06, .06); chimney((x - .12, y + .08, 1.02), .24, .12); lantern(.12, -.42)
def quarry1():
    r = B(3); box((0, 0, .02), (1.8, 1.8, .06), 'cobble', .03)
    for x, y, w, d, h in ((-.5, .55, .7, .6, .55), (.1, .62, .6, .5, .42), (-.68, .0, .44, .6, .36), (.55, .6, .4, .5, .26), (-.3, .2, .4, .34, .24)): box((x, y, h / 2), (w, d, h), r.choice(['stone', 'stone2', 'stone3']), .07, (0, 0, r.uniform(-.1, .1)), .88, .03)
    [box((x, y, z), (.2, .18, .15), m, .025, (0, 0, a)) for x, y, z, a, m in ((.5, -.5, .1, .1, 'stone3'), (.72, -.46, .1, -.2, 'stone'), (.6, -.48, .25, .3, 'stone3'), (.42, -.72, .1, .6, 'stone2'), (-.1, -.2, .1, .4, 'stone3'))]; box((-.52, -.62, .16), (.34, .24, .15), 'timber', .03); [cyl((-.52 + dx, -.62 + s * .14, .1), .085, .04, 'timber2', rot=(math.pi / 2, 0, 0), n=12, bevel=.01) for dx in (0,) for s in (-1, 1)]; [box((-.52 + dx, -.62, .26), (.13, .13, .1), 'stone', .03, (0, 0, dx * 3)) for dx in (-.08, .08)]; [box((-.3 + i * .0, -.62 + s * .07, .14), (.28, .025, .025), 'wood', .006) for i in (0,) for s in (-1, 1)]
def quarry2():  # a wooden crane
    x, y = .3, .05; box((x, y, .07), (.36, .36, .08), 'timber2', .02); box((x, y, .55), (.08, .08, 1.0), 'timber', .02); box((x + .22, y - .22, 1.02), (.07, .84, .07), 'timber', .02, (0, 0, .78)); box((x + .1, y - .1, .84), (.045, .4, .045), 'timber2', .01, (.75, 0, .78)); cyl((x + .46, y - .46, .8), .008, .4, 'iron', bevel=0, n=6); box((x + .46, y - .46, .56), (.2, .2, .15), 'stone3', .025, (0, 0, .4)); cyl((x, y - .08, .35), .07, .12, 'timber2', rot=(math.pi / 2, 0, 0), n=12)
def quarry3(): x, y = -.5, .55; box((x, y, .74), (.44, .38, .36), 'cream', .03); timber(x, y, .44, .38, .56, .36); prism((x, y, .9), .38, .44, .2, 'cream'); roof((x, y, .9), .44, .38, .2, 'blue', .06, .06); door((x, y - .19, .56), .14, .24); window((x + .225, y, .64), .12, .14, 'x', False); [box((-.12 + i * .09, .06 - i * .085, .3 - i * .055), (.24, .1, .06), 'wood', .012, (0, 0, .78)) for i in range(5)]; lantern(-.1, -.8); barrel(-.84, -.3)
def sawmill1():
    mark(); room(0, 0, .74, .58, .42, .26, 'green', .1, .07, 'wood2'); door((-.18, -.3, .1), .17, .29); window((.16, -.3, .22), .14, .16, 'y', False); chimney((-.2, .12, .66), .3, .14); shift(-.48, .1); box((.42, .0, .12), (.66, .34, .05), 'timber', .015); [box((.42 + dx, dy, .05), (.05, .05, .12), 'timber2', .01) for dx in (-.28, .28) for dy in (-.13, .13)]; cyl((.42, .0, .2), .17, .022, 'iron2', rot=(math.pi / 2, 0, 0), bevel=0, n=16); cyl((.22, .0, .2), .055, .34, 'log', rot=(0, math.pi / 2, 0), n=10); planks(.62, -.36, 4, .5); logs(-.55, -.36, 2, .4, .05)
def sawmill2(): x, y = .5, .34; [box((x + dx, y, .3), (.06, .07, .56), 'timber', .02) for dx in (-.28, .28)]; roof((x, y - .1, .56), .66, .56, .2, 'green', .06, .06); [box((x + dx, y - .5, .28), (.05, .05, .56), 'timber', .015) for dx in (-.28, .28)]; planks(.78, .22, 6, .3, math.pi / 2)
def sawmill3():  # a great wheel on the side
    x, y = -.93, .1; cyl((x, y, .36), .33, .09, 'timber2', rot=(0, math.pi / 2, 0), n=16, bevel=.01); cyl((x, y, .36), .25, .1, 'wood2', rot=(0, math.pi / 2, 0), n=16, bevel=.01); cyl((x, y, .36), .06, .16, 'iron', rot=(0, math.pi / 2, 0), n=12, bevel=.01); [box((x, y + math.cos(a) * .34, .36 + math.sin(a) * .34), (.13, .03, .1), 'timber', .008, (a - math.pi / 2, 0, 0)) for a in [i * .785 for i in range(8)]]; X, Y = -.4, .1; box((X, Y, .83), (.3, .3, .26), 'wood2', .03); window((X, Y - .165, .76), .12, .15, 'y', False); window((X + .16, Y, .76), .12, .15, 'x', False); cyl((X, Y, 1.06), .26, .24, 'green', r2=.03, bevel=.03, n=4, rot=(0, 0, math.pi / 4)); flag(X, Y, 1.14, 'gold', .2)
# ---- village
def well2():
    r = B(5)
    for i in range(14): a = 6.283 * i / 14; box((math.cos(a) * .39, math.sin(a) * .39, .015), (.13, .15, .045), r.choice(['cobble', 'cobble2', 'stone3']), .015, (0, 0, a))
    flowerbed(-.42, -.42, 3, .08, seed=2); flowerbed(.28, -.42, 3, .08, seed=5); flowerbed(-.42, .42, 3, .08, seed=7); lantern(.38, .38)
def stall(x, y, m, goods, a=0.0):
    n = len(CUR); box((0, 0, .15), (.5, .26, .05), 'wood2', .012); box((0, 0, .08), (.46, .22, .12), 'timber', .015); [cyl((dx, dy, .28), .016, .56, 'timber2', bevel=0) for dx in (-.24, .24) for dy in (-.14, .14)]; awning(0, 0, .55, .58, .38, m); [ball((-.18 + i * .09, -.03 + (i % 2) * .06, .2), .042, goods[i % len(goods)]) for i in range(5)]; turn(n, x, y, 0, a)
def market1(): 
    r = B(8); [box((-.72 + i * .36 + r.uniform(-.02, .02), -.72 + j * .36 + r.uniform(-.02, .02), .012), (.32, .32, .035), r.choice(['cobble', 'cobble2', 'stone3']), .02, (0, 0, r.uniform(-.06, .06))) for i in range(5) for j in range(5)]; stall(-.5, .46, 'red', ('carrot', 'cabbage')); stall(.5, .46, 'blue', ('bread', 'dough')); crate(-.84, .1, 'carrot'); crate(-.8, -.1, 'cabbage', .3); barrel(.84, .1, 'heart')
def market2(): stall(-.52, -.42, 'gold', ('rose', 'lilac', 'white')); stall(.52, -.42, 'green', ('fish', 'fish2')); sack(-.1, .7); sack(.06, .72, .9, .4); crate(.86, -.76, 'gold')
def market3():
    x, y = 0, .04; [cyl((x + dx, y + dy, .36), .035, .72, 'timber', bevel=.01) for dx in (-.2, .2) for dy in (-.2, .2)]; box((x, y, .8), (.52, .52, .2), 'cream', .03); timber(x, y, .52, .52, .72, .2); cyl((x, y, 1.08), .46, .36, 'red', r2=.05, bevel=.05, n=4, rot=(0, 0, math.pi / 4)); box((x, y, 1.3), (.16, .16, .16), 'cream', .02); cyl((x, y, 1.44), .16, .16, 'red', r2=.02, bevel=.02, n=4, rot=(0, 0, math.pi / 4)); flag(x, y, 1.5, 'gold', .24); [cyl((x + a, y - .275 * (1 - b) , .8), .085, .02, 'white', rot=(math.pi / 2, 0, 0), n=14, bevel=.004) for a, b in ((0, 0),)]; box((x, y - .29, .82), (.012, .01, .06), 'timber2', 0); box((x + .02, y - .29, .8), (.045, .01, .012), 'timber2', 0); ball((x, y, .08), .1, 'pumpkin', (1.1, 1.1, .8), lump=.3)
def tavern1():
    mark(); footing(0, 0, 1.0, .84); box((0, 0, .34), (.98, .82, .5), 'plaster', .03); timber(0, 0, .98, .82, .1, .5); box((0, 0, .8), (1.06, .9, .42), 'cream', .03); timber(0, 0, 1.06, .9, .6, .42); prism((0, 0, 1.0), .9, 1.06, .42, 'cream'); roof((0, 0, 1.0), 1.06, .9, .42, 'blue', .08); door((-.2, -.42, .1), .22, .35); window((.2, -.42, .26), .17, .19); window((.5, 0, .26), .17, .19, 'x'); [window((dx, -.46, .72), .15, .18) for dx in (-.32, 0, .32)]; [window((.54, dy, .72), .15, .18, 'x') for dy in (-.2, .2)]; chimney((-.3, .2, 1.22), .34, .18); shift(-.36, .4)
    box((-.88, -.13, .62), (.03, .03, .03), 'timber', 0); box((-.76, -.16, .56), (.03, .2, .03), 'timber', .008); cyl((-.76, -.22, .44), .075, .05, 'mead', rot=(0, math.pi / 2, 0), n=14, bevel=.01); barrel(.26, -.0); barrel(.26, .18); barrel(.4, .1, 'mead'); [box((-.55 + i * .02, -.2 - i * .16, .012), (.3, .14, .035), 'cobble', .015, (0, 0, .1 * (i % 2))) for i in range(4)]
def tavern2(): table(-.02, -.42); table(.44, -.3); table(.26, -.72); lantern(.74, -.6); lantern(-.24, -.78); fence(-.3, -.92, .92, -.92, .16); fence(.92, -.92, .92, -.12, .16); flowerbed(-.86, -.86, 4, .09, seed=9)
def tavern3():
    x, y = .56, .5; footing(x, y, .56, .62, .1); box((x, y, .38), (.54, .6, .58), 'plaster', .03); timber(x, y, .54, .6, .1, .58); box((x, y, .9), (.58, .64, .44), 'cream', .03); timber(x, y, .58, .64, .68, .42); window((x + .28, y, .24), .16, .19, 'x'); window((x, y - .31, .24), .16, .19); window((x + .3, y, .82), .15, .18, 'x'); window((x, y - .33, .82), .15, .18); cyl((x, y, 1.36), .5, .56, 'blue', r2=.03, bevel=.05, n=4, rot=(0, 0, math.pi / 4)); flag(x, y, 1.6, 'gold')
def garden1():
    r = B(6); fence(-.42, -.42, .42, -.42, .13); fence(-.42, .42, .42, .42, .13); [ball((x, y, .1), q, 'leafg', lump=.2) for x, y, q in ((-.24, .22, .13), (.24, .24, .12), (.0, .3, .1))]
    for i in range(26): x, y = r.uniform(-.34, .34), r.uniform(-.34, .12); h = r.uniform(.07, .13); cyl((x, y, h / 2), .007, h, 'leaf2', bevel=0, n=5); ball((x, y, h), .036, ('rose', 'white', 'gold', 'lilac', 'heart')[int((x + .34) / .137) % 5], (1, 1, .75))
    [ball((x, y, .2), .035, 'rose') for x, y in ((-.28, .14), (-.2, .13), (.2, .15), (.3, .17), (0, .22))]
def bench1():
    box((0, .05, .15), (.52, .17, .035), 'wood', .012); box((0, .13, .26), (.52, .03, .13), 'wood', .012); [box((dx, .07, .08), (.04, .17, .15), 'timber', .012) for dx in (-.2, .2)]; lantern(.34, .16); bushy(-.36, .18, .9); [box((-.2 + i * .2, -.24, .01), (.17, .2, .03), ('cobble', 'cobble2', 'stone3')[i], .015, (0, 0, i * .1)) for i in range(3)]
def bridge():  # runs along x, the water is below
    [box((-.45 + i * .1, 0, .05), (.092, .66, .05), ('wood2', 'timber')[0 if i % 3 else 1], .014) for i in range(10)]; [box((0, s * .3, .0), (1.0, .07, .08), 'timber2', .015) for s in (-1, 1)]; [box((dx, s * .33, .16), (.06, .06, .3), 'timber', .02) for dx in (-.46, .0, .46) for s in (-1, 1)]; [box((0, s * .33, .28), (1.0, .045, .045), 'timber', .014) for s in (-1, 1)]; [cyl((0, s * .26, -.25), .045, .5, 'timber2', bevel=0) for s in (-1, 1)]
def villager(shirt, skin, hair, hat):
    [box((s * .035, 0, .035), (.045, .06, .07), 'boot', .015) for s in (-1, 1)]; cyl((0, 0, .125), .075, .14, shirt, r2=.05, bevel=.022, n=12); [ball((s * .072, -.012, .125), .024, shirt, (1, 1, 1.9), (0, s * .35, 0)) for s in (-1, 1)]; [ball((s * .088, -.02, .085), .018, skin) for s in (-1, 1)]; ball((0, 0, .245), .066, skin); ball((0, .012, .262), .069, hair, (1, .95, .85)); ball((0, -.03, .235), .05, skin); [ball((s * .022, -.076, .245), .008, 'hair3') for s in (-1, 1)]
    if hat == 1: cyl((0, .005, .29), .1, .016, 'thatch2', bevel=.005, n=14); cyl((0, .005, .32), .055, .055, 'thatch', r2=.042, bevel=.014, n=12)
    elif hat == 2: ball((0, .03, .3), .055, 'white', (1.1, 1, .7))
    elif hat == 3: ball((0, .06, .24), .04, hair)
VILL = [('sh_red', 'skin', 'hair', 0), ('sh_blue', 'skin2', 'hair3', 1), ('sh_green', 'skin', 'hair2', 3), ('sh_yellow', 'skin3', 'hair3', 0), ('sh_plum', 'skin', 'hair', 2), ('sh_teal', 'skin2', 'hair', 3), ('white', 'skin3', 'hair3', 1), ('sh_red', 'skin2', 'hair3', 2)]
SHAPES = dict(veg_1=veg1, veg_2=veg2, veg_3=veg3, fishing_1=fishing1, fishing_2=fishing2, fishing_3=fishing3, farm_1=farm1, farm_2=farm2, farm_3=farm3, windmill_1=windmill1, windmill_2=windmill2, windmill_3=windmill3, sails=sails, bakery_1=bakery1, bakery_2=bakery2, bakery_3=bakery3, lumber_1=lumber1, lumber_2=lumber2, lumber_3=lumber3, quarry_1=quarry1, quarry_2=quarry2, quarry_3=quarry3, sawmill_1=sawmill1, sawmill_2=sawmill2, sawmill_3=sawmill3, well_1=well, well_2=well2, market_1=market1, market_2=market2, market_3=market3, tavern_1=tavern1, tavern_2=tavern2, tavern_3=tavern3, garden_1=garden1, bench_1=bench1, bridge=bridge)
for i, k in enumerate(('thatch', 'red', 'blue')): SHAPES[f'cottage{i}_1'] = lambda k=k: cottage1(k); SHAPES[f'cottage{i}_2'] = lambda k=k: cottage2('red' if k == 'thatch' else k); SHAPES[f'cottage{i}_3'] = lambda k=k: cottage3(k)
for i, v in enumerate(VILL): SHAPES[f'villager_{i}'] = lambda v=v: villager(*v)
# ---- every side is worth looking at: what stands at the back (2) and on the left (3), written as if it were the front
def side(cx, cy, dist, k, f): n = len(CUR); f(-dist); turn(n, cx, cy, 0, k * math.pi / 2)
def vine(x, y, h, seed=1): r = B(seed); [ball((x + r.uniform(-.07, .07), y - .02, .06 + h * i / 8), r.uniform(.035, .055), r.choice(['leafg', 'leaf2']), (1, .5, 1), sub=1) for i in range(9)]
def pile(x, y, n=3): [cyl((x + (i - (n - j - 1) / 2) * .072, y - .06, .04 + j * .062), .034, .1, 'log', rot=(math.pi / 2, 0, 0), n=8, bevel=0) for j in range(n) for i in range(n - j)]
def veg1b(): side(-.46, .5, .25, 2, lambda y: (window((.0, y, .2), .13, .16), pile(-.38, y))); side(-.46, .5, .25, 3, lambda y: (window((0, y, .2), .13, .16), vine(.19, y, .3)))
def fishing1b(): side(-.46, .14, .25, 2, lambda y: (window((.08, y, .24), .13, .16), box((-.14, y - .03, .34), (.03, .03, .4), 'timber2', .008, (0, .3, 0)))); side(-.46, .14, .28, 3, lambda y: (window((0, y, .24), .13, .16), barrel(.2, y - .06, None, .7)))
def farm1b(): side(-.48, .52, .26, 2, lambda y: (box((0, y, .2), (.24, .03, .32), 'timber', .01), [box((0, y - .02, .2), (.36, .02, .03), 'white', .006, (0, a, 0)) for a in (.9, -.9)], [box((dx, y - .005, .28), (.035, .03, .46), 'white', .008) for dx in (-.29, .29)])); side(-.48, .52, .3, 3, lambda y: [window((x, y, .22), .11, .14) for x in (-.12, .12)])
def windmill1b(): side(-.42, .05, .27, 2, lambda y: (window((0, y, .7), .12, .16), pile(.0, y - .1), vine(.2, y - .02, .4))); side(-.42, .05, .29, 3, lambda y: window((0, y, .45), .12, .16))
def windmill2b(): side(.38, .06, .26, 2, lambda y: (window((.1, y, .18), .13, .16), sack(-.14, y - .08, .8)))
def bakery1b(): side(-.44, 0, .34, 2, lambda y: (door((.16, y, .1), .16, .28), window((-.16, y, .24), .14, .17), pile(-.16, y - .02))); side(-.44, 0, .39, 3, lambda y: (window((0, y, .26), .15, .18), vine(.24, y, .42)))
def bakery2b(): side(.42, .1, .28, 2, lambda y: (window((0, y, .18), .14, .16), barrel(.2, y - .06, 'sack', .7)))
def lumber1b(): side(-.47, .02, .30, 2, lambda y: ([box((dx, y - .015, .3), (.03, .02, .3), 'timber', .006, (0, a, 0)) for dx, a in ((-.2, .35), (-.08, -.2))], box((-.26, y - .025, .42), (.1, .02, .07), 'iron2', .01, (0, .35, 0)), pile(.18, y - .01)))
def quarry1b(): side(0, 0, .82, 2, lambda y: (crate(.5, y + .05, 'stone3'), bushy(-.55, y + .1), sack(.28, y + .02)))
def sawmill1b(): side(-.48, .1, .29, 2, lambda y: (window((-.17, y, .24), .14, .17), window((.17, y, .24), .14, .17))); side(-.48, .1, .37, 3, lambda y: (window((0, y, .24), .14, .17), pile(.2, y)))
def tavern1b(): side(-.36, .4, .41, 2, lambda y: (door((.2, y, .1), .19, .32), window((-.2, y, .26), .16, .19), barrel(.38, y - .08, 'mead', .8), [window((dx, y - .04, .72), .15, .18) for dx in (-.32, 0, .32)])); side(-.36, .4, .49, 3, lambda y: (window((0, y, .26), .16, .19), vine(.3, y, .7), [window((dx, y - .04, .72), .15, .18) for dx in (-.2, .2)]))
def tavern3b(): side(.56, .5, .3, 2, lambda y: (window((0, y, .24), .15, .19), window((0, y - .02, .82), .14, .18)))
for k_, f_ in dict(veg_1=veg1b, fishing_1=fishing1b, farm_1=farm1b, windmill_1=windmill1b, windmill_2=windmill2b, bakery_1=bakery1b, bakery_2=bakery2b, lumber_1=lumber1b, quarry_1=quarry1b, sawmill_1=sawmill1b, tavern_1=tavern1b, tavern_3=tavern3b).items(): SHAPES[k_] = (lambda a=SHAPES[k_], b=f_: (a(), b()))
for k_ in [k_ for k_ in SHAPES if k_.startswith('cottage')]: del SHAPES[k_]  # the homes are in homes.py now
for k_ in [k_ for k_ in SHAPES if k_[-2:] in ('_2', '_3') and not k_.startswith('villager')]: del SHAPES[k_]  # since 0.3 nothing has levels any more: buildings transform, see recipes.py
# ---- little things for the icons
def coin(): [cyl((dx, dy, .05 + i * .075), .24, .07, 'gold' if i % 2 == 0 else 'gold2', bevel=.02, n=22) for i, (dx, dy) in enumerate(((0, 0), (.03, .02), (-.02, .01), (.02, -.02)))]; cyl((-.02, -.02, .33), .16, .02, 'gold2', bevel=.005, n=20)
def i_food(): cyl((0, 0, .13), .24, .24, 'timber', r2=.3, bevel=.03, n=18); [ball(p, .13, m, lump=.2) for p, m in (((-.13, -.08, .3), 'cabbage'), ((.13, -.1, .3), 'pumpkin'), ((0, .13, .33), 'heart'))]; [ball((.02 + i * .06, -.2 + i * .02, .33), .045, 'carrot', (.8, .8, 2.2), (.5, .3, 0)) for i in range(2)]
def i_wheat():
    r = B(2)
    for i in range(9): a = i * .7; x, y = math.cos(a) * .1, math.sin(a) * .1; cyl((x * .8, y * .8, .2), .018, .4, 'wheat2', bevel=0, n=6, rot=(-y * 1.6, x * 1.6, 0)); ball((x * 1.7, y * 1.7, .47), .06, 'wheat', (.9, .9, 1.9), (-y * 1.8, x * 1.8, 0))
    cyl((0, 0, .2), .1, .07, 'red', bevel=.02, n=14)
def i_bread(): ball((0, 0, .16), .2, 'bread', (1.55, 1, .85)); [box((dx, 0, .315), (.04, .22, .03), 'dough', .012, (0, 0, .4)) for dx in (-.14, 0, .14)]
def i_heart(): [ball((s * .11, 0, .34), .15, 'heart', (1, .7, 1)) for s in (-1, 1)]; o = cyl((0, 0, .16), .02, .34, 'heart', r2=.235, bevel=.02, n=20); o.scale = (1, .45, 1)
def i_road(): [box((x, y, .03), (.26, .24, .07), m, .035, (0, 0, a)) for x, y, a, m in ((-.28, .14, .1, 'cobble'), (.0, .17, -.1, 'cobble2'), (.28, .13, .1, 'stone3'), (-.17, -.12, -.1, 'stone3'), (.14, -.12, .1, 'cobble'))]
def i_clear(): box((.0, 0, .34), (.04, .04, .56), 'wood', .012, (0, .5, 0)); box((-.16, 0, .08), (.2, .05, .24), 'iron2', .04, (0, .5, 0)); box((.14, 0, .59), (.05, .05, .16), 'timber', .015, (0, .5 + math.pi / 2, 0))
def i_sun(): ball((0, 0, .3), .2, 'gold'); [ball((math.cos(a) * .3, math.sin(a) * .1, .3 + math.sin(a) * .3), .045, 'thatch3') for a in [i * .785 for i in range(8)]]
def i_moon():
    n = 24; v = []; [v.append((math.cos(a) * q + o, y, .3 + math.sin(a) * q)) for y in (-.05, .05) for q, o in ((.26, 0), (.2, .11)) for a in [.75 + i * 4.78 / n for i in range(n + 1)]]; k = n + 1; f = []
    for i in range(n): f += [(i, k + i, k + i + 1, i + 1), (2 * k + i, 2 * k + i + 1, 3 * k + i + 1, 3 * k + i), (i, i + 1, 2 * k + i + 1, 2 * k + i), (k + i, 3 * k + i, 3 * k + i + 1, k + i + 1)]
    put(mesh(v, f), 'moon')
ICONS = dict(gold=coin, wood=lambda: logs(0, 0, 3, .5, .1, -.9), stone=lambda: [box(c, (.3, .26, .22), m, .05, (0, 0, a)) for c, m, a in (((-.15, 0, .11), 'stone', .1), ((.17, .02, .11), 'stone3', -.2), ((0, 0, .32), 'stone2', .4))], planks=lambda: planks(0, 0, 5, .62, -.9), food=i_food, wheat=i_wheat, flour=lambda: (sack(-.02, 0, 2.6), sack(.3, -.14, 1.5, .4)), bread=i_bread, people=lambda: (villager(*VILL[0]), [setattr(o, 'location', Vector(o.location) + Vector((-.1, .06, 0))) for o in CUR], villager(*VILL[1])), joy=i_heart, road=i_road, clear=i_clear, move=lambda: (box((0, 0, .12), (.36, .3, .22), 'timber', .03), [ball((.0, -.0, .36), .1, 'thatch')], cyl((0, 0, .5), .12, .14, 'thatch', r2=.01, bevel=.01, n=14)), sun=i_sun, moon=i_moon)
def export(names, out):
    tot = {}
    for i, (n, f) in enumerate(names.items()):
        kit.R.seed(i + 3); begin(); shift.m = 0; f(); bpy.context.view_layer.update(); o = join(n); tot[n] = sum(len(p.vertices) - 2 for p in o.data.polygons); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{out}/{n}.glb', export_format='GLB', use_selection=True); bpy.data.objects.remove(o)
    return tot
if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.read_factory_settings(use_empty=True); print('triangles', export(SHAPES, here + '/../models')); print('icons', export({'i_' + k: v for k, v in ICONS.items()}, here + '/../models'))
