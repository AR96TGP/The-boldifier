# The inside of the tavern, seen from your chair, and the people you play with. Their heads, arms, eyelids and mouths are pieces of their own, so they can move. python tavern.py [name,name]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from friends import *; import kit
kit.LIGHT = False
PAL.update(oakw='#B77A48', oakw2='#A96E40', oakw3='#C48753', floor='#9A6440', floor2='#8C5938', floor3='#A66E48', wallc='#F0DDBB', wains='#8E5A38', wains2='#9B6541', felt='#4F7F5B', felt2='#3F6B4B', brass='#D9A441', leather='#8A4F33', leather2='#6F3E28', hatg='#5C9A4C', hatg2='#4A8240', vest='#6E9B4B', vest2='#5C863D', linenw='#F6EAD0', feather='#F3E4CC', hairb='#7A4A30', hairb2='#6A3F29', cheek='#EFA38C', mouth='#8C3730', teeth='#FFF8EC', iris='#3A2A24', ember='#33201A', skin='#F6BE92', skin2='#C98A5E', skin3='#875537', bone='#F8EBD2', flameo='#FF9A3C', bottle='#5E9A86', bottle2='#A85B4B', shawl='#79A871', grey='#D9D6D2', apron='#EFE3CB')
def since(n, s=1.0, x=0, y=0, z=0, a=0.0):  # scale, turn and move everything since n
    for o in CUR[n:]: o.scale = Vector(o.scale) * s; o.location = Vector(o.location) * s
    turn(n, x, y, z, a)
def rbox(c, s, m, b=.012, rot=(0, 0, 0)): return box(c, s, m, b, rot, seg=3)
def tube(P, r, m):
    for a, b in zip(P, P[1:]): bough(a, b, r, r, m)
    for p in P: ball(p, r, m, sub=2)
def mug(x, y, z, s=1.0, a=0.0): n = len(CUR); cyl((0, 0, .06), .045, .12, 'wood', r2=.042, bevel=.006, n=20); [cyl((0, 0, h), .0475, .012, 'iron2', bevel=.002, n=20) for h in (.025, .09)]; ball((0, 0, .122), .043, 'white', (1, 1, .55), lump=.2); ball((.025, -.01, .135), .02, 'white', sub=2); tube([Vector((.045 + .035 * math.sin(t), 0, .062 + .034 * math.cos(t))) for t in [math.pi * i / 7 for i in range(8)]], .008, 'wood2'); since(n, s, x, y, z, a)
def candle(x, y, z, h=.09): cyl((x, y, z + .008), .045, .016, 'brass', bevel=.004, n=20); cyl((x, y, z + .016 + h / 2), .017, h, 'white', bevel=.004, n=14); ball((x + .012, y - .01, z + h * .8), .008, 'white', (1, 1, 2), sub=2); ball((x, y, z + h + .04), .0115, 'flame', (1, 1, 2.0), sub=2)
PAL['flame'] = '#FFE3A0'
# ---- the room: x -2.6 .. 2.6, the back wall at y = 3
def arched_wall(x0, x1, y, top, wx, ww, wz, wh):  # a wall with a round-topped hole
    r = ww / 2; box(((x0 + wx - r) / 2, y, top / 2), (wx - r - x0, .12, top), 'wallc', 0); box(((x1 + wx + r) / 2, y, top / 2), (x1 - wx - r, .12, top), 'wallc', 0); box((wx, y, wz / 2), (ww, .12, wz), 'wallc', 0); n = 16
    for i in range(n): x = -r + ww * (i + .5) / n; h = wz + wh - r + math.sqrt(max(r * r - x * x, 0)); box((wx + x, y, (h + top) / 2), (ww / n + .002, .12, top - h), 'wallc', 0)
    P = [Vector((wx - r, y - .04, wz))] + [Vector((wx + math.cos(a) * r, y - .04, wz + wh - r + math.sin(a) * r)) for a in [math.pi - math.pi * i / 14 for i in range(15)]] + [Vector((wx + r, y - .04, wz))]
    for a, b in zip(P, P[1:]): v = b - a; o = box((a + b) / 2, (v.length + .035, .16, .085), 'timber', .018); o.rotation_euler = (0, -math.atan2(v.z, v.x), 0)
    box((wx, y, wz + wh / 2), (.035, .05, wh), 'timber', .01); box((wx, y, wz + wh * .5), (ww, .05, .035), 'timber', .01); box((wx, y - .1, wz - .03), (ww + .24, .3, .06), 'timber2', .02)
def room():
    q = B(3)
    for i in range(26): x = -2.6 + .2 * (i + .5); [box((x, y, -.02), (.194, 1.32, .04), q.choice(['floor', 'floor2', 'floor3']), .008) for y in (-.95 + (i % 2) * .4, .38 + (i % 2) * .4, 1.71 + (i % 2) * .4, 3.04 + (i % 2) * .4)]
    arched_wall(-2.6, 2.6, 3.06, 2.7, 1.12, 1.1, .98, 1.2)
    for s in (-1, 1): box((s * 2.66, 1, 1.35), (.12, 4.4, 2.7), 'wallc', 0)
    for i in range(27): x = -2.6 + 5.2 * (i + .5) / 27; (box((x, 2.975, .42), (.186, .05, .84), q.choice(['wains', 'wains2']), .012) if abs(x + .95) > .78 else None)
    for s in (-1, 1): [box((s * 2.575, -.9 + .19 * i, .42), (.05, .184, .84), q.choice(['wains', 'wains2']), .012) for i in range(21)]; box((s * 2.55, 1, .87), (.1, 4.2, .07), 'timber', .02)
    box((1.25, 2.95, .87), (2.7, .1, .07), 'timber', .02); box((-2.2, 2.95, .87), (.9, .1, .07), 'timber', .02)
    for x in (-2.5, -1.86, .2, 2.05, 2.5): box((x, 2.97, 1.35), (.13, .1, 2.7), 'timber', .025)
    box((0, 2.96, 2.38), (5.2, .12, .15), 'timber', .03); [bough((s, 2.95, 1.75), (s + d, 2.95, 2.32), .045, .045, 'timber') for s, d in ((.24, .3), (2.02, -.3))]
    for i in range(6): box((0, -.8 + i * .78, 2.62), (5.3, .17, .2), 'timber2', .03)
    box((0, 1, 2.76), (5.3, 4.4, .06), 'wains', 0)
def hearth():  # the fire that gives the tavern its name
    X, Y = -.95, 2.82; q = B(5)
    for s in (-1, 1):
        for k in range(8): [box((X + s * (.5 + .1 * (j - .5) * 2), Y + .02, .09 + k * .165), (.195, .42, .155), q.choice(['stone', 'stone2', 'stone3']), .035, (0, 0, q.uniform(-.03, .03))) for j in (0, 1)]
    for i in range(9): a = math.pi * i / 8; box((X + math.cos(a) * .47, Y - .03, 1.02 + math.sin(a) * .3), (.2, .42, .2), q.choice(['stone', 'stone3', 'stone2']), .035, (0, -a + math.pi / 2, 0))
    for k in range(7):
        z = 1.42 + k * .17; w = .66 - .05 * k; m = 5; [box((X - w + 2 * w * (j + .5) / m, Y + .1, z), (2 * w / m * .97, .36, .162), q.choice(['stone', 'stone2', 'stone3']), .035, (0, 0, q.uniform(-.02, .02))) for j in range(m)]
    box((X, Y - .06, 1.36), (1.56, .52, .09), 'timber2', .025); box((X, Y + .22, .6), (.9, .06, 1.3), 'ember', 0); box((X, Y - .05, .03), (1.5, .8, .07), 'stone2', .02); [mug(X + x, Y - .12, 1.405, 1.0, a) for x, a in ((-.5, .4), (-.36, 1.2))]; candle(X + .52, Y - .12, 1.405); n = len(CUR); barrel(0, 0, None, 1); since(n, .9, X + .22, Y - .14, 1.405)
    for x, y, a in ((-.16, .02, .35), (.14, .04, -.3), (0, -.03, 0)): cyl((X + x, Y + y, .15 + .05 * (a == 0)), .06, .5, 'log', rot=(math.pi / 2, .1, math.pi / 2 + a), bevel=.01, n=14)
    for x, y, h, r in ((0, 0, .5, .13), (-.15, .03, .36, .1), (.16, .02, .4, .1), (.06, -.07, .27, .075), (-.08, -.08, .24, .07)): ball((X + x, Y + y, .24 + h * .4), r, 'fire', (1, .8, h / r * .55), lump=.12); ball((X + x, Y + y - .05, .2 + h * .28), r * .6, 'flame', (1, .8, h / r * .5), sub=2)
    n = len(CUR); logs(0, 0, 4, .5, .075, 0); since(n, 1.1, X + 1.0, Y - .02, 0, 1.4)
PAL['fire'] = '#FFA040'
def stool(x, y): cyl((x, y, .43), .17, .05, 'oakw', bevel=.014, n=24); [bough((x + math.cos(a) * .1, y + math.sin(a) * .1, .42), (x + math.cos(a) * .15, y + math.sin(a) * .15, 0), .022, .022, 'timber2') for a in (.6, 2.2, 3.7, 5.3)]
def bar():  # the counter on the right, barrels and bottles behind it
    q = B(7); [box((1.72, .95 + i * .19, .5), (.06, .184, .98), q.choice(['wains', 'wains2', 'oakw2']), .012) for i in range(9)]; box((1.86, 1.7, 1.02), (.5, 1.85, .07), 'oakw', .022); mug(1.8, 1.25, 1.055, 1, .5); mug(1.88, 1.42, 1.055, 1, 2.0); mug(1.78, 2.2, 1.055, 1, 1.0); candle(1.84, 1.8, 1.055, .12)
    for z in (1.5, 1.92): box((2.47, 1.6, z), (.24, 2.2, .045), 'timber2', .012)
    for i in range(9): y = .75 + i * .22; m = ('bottle', 'bottle2', 'honey', 'bottle')[i % 4]; cyl((2.46, y, 1.6), .042, .15, m, bevel=.012, n=16); cyl((2.46, y, 1.71), .016, .08, m, bevel=.004, n=12); cyl((2.46, y, 1.755), .018, .02, 'wood', bevel=.003, n=10)
    for i in range(6): mug(2.46, .8 + i * .3, 1.945, .95, 2.6)
    for y, z in ((.9, .3), (1.5, .3), (1.2, .78)):
        n = len(CUR); cyl((0, 0, 0), .26, .56, 'timber', rot=(0, math.pi / 2, 0), bevel=.03, n=26); [cyl((x, 0, 0), .272, .045, 'iron2', rot=(0, math.pi / 2, 0), bevel=.006, n=26) for x in (-.2, .2)]; cyl((-.285, 0, 0), .21, .02, 'wood', rot=(0, math.pi / 2, 0), bevel=.004, n=26); since(n, 1, 2.3, y + .1, z)
def wheel_lamp(x, y, z):
    N = 20; [bough((x + math.cos(a) * .42, y + math.sin(a) * .42, z), (x + math.cos(a + 2 * math.pi / N) * .42, y + math.sin(a + 2 * math.pi / N) * .42, z), .028, .028, 'timber') for a in [2 * math.pi * i / N for i in range(N)]]; [bough((x - math.cos(a) * .42, y - math.sin(a) * .42, z), (x + math.cos(a) * .42, y + math.sin(a) * .42, z), .02, .02, 'timber2') for a in (.3, .3 + math.pi / 2)]; [bough((x + math.cos(a) * .38, y + math.sin(a) * .38, z), (x, y, z + .5), .006, .006, 'iron') for a in (.3, 1.87, 3.44, 5.0)]
    [candle(x + math.cos(a) * .42, y + math.sin(a) * .42, z + .025, .07) for a in [math.pi / 3 * i + .3 for i in range(6)]]
def round_table(x, y): cyl((x, y, .7), .46, .055, 'oakw', bevel=.018, n=34); cyl((x, y, .35), .06, .7, 'timber2', bevel=.01, n=16); cyl((x, y, .03), .24, .05, 'timber2', bevel=.015, n=20)
def garland(): wire2 = [Vector((-2.5 + 4.6 * i / 24, 2.88, 2.28 - .16 * abs(math.sin(math.pi * i / 8)))) for i in range(25)]; tube(wire2, .006, 'timber2'); [ball(p + Vector((0, -.01, -.03)), .035, ('ivy', 'leafg', 'ivy2')[i % 3], (1, .7, 1.1), lump=.2) for i, p in enumerate(wire2)]; [ball(p + Vector((0, -.05, -.05)), .024, ('heart', 'gold', 'rose')[i % 3], sub=2) for i, p in enumerate(wire2[::2])]
def picture(x, z, w, h): y = 2.95; box((x, y, z), (w, .04, h), 'timber2', .012); box((x, y - .022, z), (w - .07, .01, h - .07), 'cloth1', 0); box((x, y - .029, z - h * .2), (w - .07, .006, h * .4 - .03), 'leaf', 0); ball((x + w * .1, y - .03, z - h * .02), h * .11, 'leafg', (1, .15, 1), sub=2); ball((x - w * .2, y - .03, z + h * .18), h * .07, 'gold', (1, .15, 1), sub=2)
# ---- our table
def table():
    q = B(2); [rbox((0, -.44 + i * .147, .72), (1.78, .144, .05), ('oakw', 'oakw3', 'oakw2')[i % 3], .012) for i in range(7)]; [rbox((x, 0, .67), (.09, .94, .06), 'timber2', .015) for x in (-.66, .66)]; [rbox((x, y, .33), (.09, .09, .66), 'timber2', .02) for x in (-.66, .66) for y in (-.36, .36)]
    [cyl((x, y, .7455), .011, .003, 'iron', bevel=0, n=12) for x in (-.66, .66) for y in [-.44 + i * .147 for i in range(7)]]
    o = cyl((0, -.035, .7475), .25, .008, 'felt', bevel=.003, n=48); o.scale = (1.38, .60, 1); o = cyl((0, -.035, .7465), .265, .007, 'brass', bevel=.002, n=48); o.scale = (1.37, .62, 1)
PIECE = []
def piece(name): PIECE.append((name, len(CUR)))  # from here on it belongs to this piece
def street(y, n_, side):  # a little wooden street with five places
    Z = .745; rbox((0, y, Z + .011), (.80, .155, .022), 'oakw3' if side < 0 else 'timber', .009); rbox((0, y - .058 , Z + .024), (.76, .024, .006), 'stone3', .002)
    [rbox((-.30 + i * .15, y - .058, Z + .0275), (.002, .022, .002), 'stone2', 0) for i in range(5)]
    for i in range(5):
        x = -.30 + i * .15; rbox((x, y + .016, Z + .0235), (.128, .104, .005), 'leaf' if i < n_ else 'wood2', .002)
        if i >= n_: [rbox((x + dx, y + .016 + dy, Z + .027), (w, d, .002), 'timber2', 0) for dx, dy, w, d in ((0, .04, .09, .004), (0, -.04, .09, .004), (.045, 0, .004, .084), (-.045, 0, .004, .084))]
def coins(x, y, z, k, s=1.0):
    q = B(k)
    for i in range(k): o = cyl((x + q.uniform(-.004, .004), y + q.uniform(-.004, .004), z + .004 + i * .0075), .024 * s, .007, ('gold', 'gold2')[i % 2], bevel=.002, n=24)
def things():  # what lies around: the bet, a cup for the dice, something to drink
    Z = .745; cyl((.56, .0, Z + .02), .078, .04, 'timber', r2=.118, bevel=.008, n=36); tube([Vector((.56 + .116 * math.cos(a), .116 * math.sin(a), Z + .046)) for a in [2 * math.pi * i / 30 for i in range(31)]], .0085, 'timber2')
    mug(-.70, .24, Z, 1.0, 2.4); mug(.77, -.30, Z, 1.05, .2); candle(-.66, .02, Z, .085)
    n = len(CUR); cyl((0, 0, .06), .046, .12, 'leather', r2=.056, bevel=.008, n=26); cyl((0, 0, .112), .058, .014, 'leather2', bevel=.004, n=26); cyl((0, 0, .02), .049, .012, 'leather2', bevel=.003, n=26); cyl((0, 0, .1195), .048, .004, 'hair3', bevel=0, n=26); since(n, 1, .60, -.24, Z, .3)
def die(): box((0, 0, 0), (1, 1, 1), 'bone', .17, seg=4)
def token(): cyl((0, 0, .5), .5, 1, 'timber', bevel=.12, n=36); cyl((0, 0, 1.0), .43, .06, 'wood', bevel=.02, n=36)
# ---- people, half as big as life and twice as round
def face(z, r, skin, brow, look_=(0, 0), smile=1.0, open_=True, old=False):  # without a mouth, see mouths()
    f = -r * .93
    for s in (-1, 1): ball((s * r * .36, f + .012, z + r * .10), r * .165, 'white', (1, .45, 1.18), sub=3); ball((s * r * .36 + look_[0] * r, f - r * .035, z + r * .09 + look_[1] * r), r * .108, 'iris', (1, .45, 1.15), sub=3); ball((s * r * .36 + look_[0] * r + r * .035, f - r * .085, z + r * .145), r * .028, 'white', sub=2); ball((s * r * .60, f + r * .20, z - r * .20), r * .17, 'cheek', (1, .30, .72), sub=2); ball((s * r * .99, .01, z + r * .02), r * .17, skin, (.55, .8, 1.15), sub=2)
    for s in (-1, 1): tube([Vector((s * r * (.20 + .11 * i), f + .002 + .010 * i, z + r * (.40 + (.09 - .045 * abs(i - 1.4)) * 1.0))) for i in range(4)], r * .040, brow)
    ball((0, f - r * .06, z - r * .10), r * .125, skin, (1, .95, .9), sub=3)
    FACE[:] = [z, r, f, skin]
FACE = []
def mouths(smile_open=True, up=0.0):  # four of them: only one shows at a time
    z, r, f, skin = FACE; z += up * r; piece('smile')
    if smile_open:
        N = 12; w = r * .34; h = r * .27; P = [(w * math.cos(math.pi + math.pi * i / N), h * math.sin(math.pi + math.pi * i / N)) for i in range(N + 1)]; k = len(P); y0 = f + r * .055; put(mesh([(x, -.012 + .22 * x * x / r, zz) for x, zz in P] + [(x, .04, zz) for x, zz in P], [tuple(range(k)), tuple(reversed(range(k, 2 * k)))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]), 'mouth', (0, y0 - .006, z - r * .34)); box((0, y0 - .014, z - r * .385), (w * 1.55, .012, r * .075), 'teeth', .004)
    else: tube([Vector((r * .32 * t, f + r * (.045 + .10 * t * t), z - r * (.45 - .13 * t * t))) for t in [-1 + i / 5 for i in range(11)]], r * .028, 'mouth')
    piece('calm'); tube([Vector((r * .24 * t, f + r * (.045 + .10 * t * t), z - r * (.43 - .05 * t * t))) for t in [-1 + i / 5 for i in range(11)]], r * .026, 'mouth')
    piece('sad'); tube([Vector((r * .24 * t, f + r * (.045 + .10 * t * t), z - r * (.38 + .10 * t * t))) for t in [-1 + i / 5 for i in range(11)]], r * .028, 'mouth')
    piece('oh'); ball((0, f + r * .06, z - r * .44), r * .13, 'mouth', (.85, .4, 1.1), sub=3)
    z -= up * r; piece('lids'); [(ball((s * r * .36, f + .006, z + r * .10), r * .185, skin, (1.02, .56, 1.16), sub=3), tube([Vector((s * r * .36 + r * .15 * t, f - r * .072 + r * .03 * t * t, z + r * (.03 + .05 * t * t))) for t in (-1, -.5, 0, .5, 1)], r * .014, 'iris')) for s in (-1, 1)]
def arm(a, b, c, sleeve, skin, cuff, r=.052): a, b, c = map(Vector, (a, b, c)); bough(a, b, r * 1.08, r, sleeve); ball(b, r * 1.05, sleeve, sub=3); bough(b, c, r, r * .78, sleeve); ball(a, r * 1.2, sleeve, sub=3); d = (c - b).normalized(); bough(c - d * .012, c + d * .022, r * .92, r * .92, cuff)
def palm(c, a, skin, side=1): n = len(CUR); ball((0, -.02, .0), .042, skin, (1, 1.12, .62), sub=3); [(bough((dx, -.045, .002), (dx * 1.15, -.088 - .006 * (i in (1, 2)), -.012), .0125, .0115, skin), ball((dx * 1.15, -.088 - .006 * (i in (1, 2)), -.012), .012, skin, sub=2)) for i, dx in enumerate((-.027, -.009, .009, .027))]; bough((-.03 * side, -.015, 0), (-.055 * side, -.045, -.008), .0135, .012, skin); ball((-.055 * side, -.045, -.008), .0125, skin, sub=2); turn(n, *c, a)
def torso(m, w=.17, top=1.03): cyl((0, .0, .82), w * 1.16, .44, m, r2=w * .80, bevel=.07, n=30); ball((0, 0, top), w * .84, m, (1, .82, .5), sub=3)
def fiddler():
    skin = 'skin'; z, r = 1.255, .172; piece('body'); torso('linenw'); [box((s * .098, -.115, .83), (.13, .085, .40), 'vest', .036, (-.15, s * .06, s * .42)) for s in (-1, 1)]; [tube([Vector((s * (.043 + .004 * i), -.176 + .010 * i, .66 + .075 * i)) for i in range(6)], .0075, 'gold') for s in (-1, 1)]; cyl((0, .012, .80), .196, .40, 'vest', r2=.15, bevel=.05, n=30).scale = (1, .93, 1); [tube([Vector((s * .036, -.178 + .02 * i, .70 + .066 * i)) for i in range(5)], .0085, 'gold') for s in (-1, 1)]; [ball((0, -.176 + .016 * i, .72 + .06 * i), .0095, 'gold2', sub=2) for i in range(4)]
    cyl((0, -.006, 1.075), .064, .07, skin, bevel=.01, n=18); [box((s * .05, -.075, 1.075), (.085, .03, .05), 'linenw', .013, (.45, s * .5, s * .35)) for s in (-1, 1)]
    piece('head'); ball((0, 0, z), r, skin, (1, .96, 1.03), sub=4); ball((0, -.03, z - .075), r * .70, skin, (1, .95, .8), sub=3); face(z, r, skin, 'hairb2', (.015, -.035)); q = B(4)
    ball((0, .035, z + r * .16), r * 1.06, 'hairb', (1.0, .90, 1.0), lump=.05, sub=4)
    for s in (-1, 1):
        for i, (x, y, top_, low, w) in enumerate(((.93, -.34, .42, -.16, .13), (.98, -.04, .36, -.46, .18), (.94, .30, .32, -.66, .21), (.78, .62, .3, -.78, .24), (.44, .86, .3, -.84, .27))):
            A = Vector((s * x * r, y * r, z + top_ * r)); C = Vector((s * (x + .10 + .05 * (i % 2)) * r, (y - .02) * r, z + low * r)); M_ = (A + C) / 2 + Vector((s * .035 * r * (1 + i % 2), 0, 0)); ball(A, w * r, ('hairb', 'hairb2')[i % 2], sub=3); bough(A, M_, w * r, w * r * 1.08, ('hairb', 'hairb2')[i % 2]); ball(M_, w * r * 1.08, ('hairb', 'hairb2')[i % 2], sub=3); bough(M_, C, w * r * 1.05, w * r * .42, ('hairb', 'hairb2')[i % 2]); ball(C, w * r * .42, ('hairb', 'hairb2')[i % 2], sub=2)
    for i, (x, dx, l) in enumerate(((-.50, -.22, .25), (-.24, -.16, .20), (.02, .13, .17), (.28, .2, .21), (.52, .24, .27))): A = Vector((x * r, -r * (.92 - .5 * x * x), z + r * .66)); C = A + Vector((dx * r, -r * .04, -l * r * .75)); bough(A, C, r * .12, r * .06, ('hairb', 'hairb2')[i % 2]); ball(C, r * .06, ('hairb', 'hairb2')[i % 2], sub=2)
    n = len(CUR); o = cyl((0, 0, 0), .262, .02, 'hatg', bevel=.008, n=40); o.scale = (1.0, 1.08, 1); [setattr(v, 'co', Vector((v.co.x, v.co.y, v.co.z + .9 * v.co.x ** 2 * (1.25 if v.co.x > 0 else .85)))) for v in o.data.vertices]; cyl((0, .01, .075), .172, .16, 'hatg', r2=.118, bevel=.035, n=36); cyl((0, .01, .052), .1665, .040, 'leather', r2=.1530, bevel=.006, n=36); ball((0, .0, .15), .105, 'hatg2', (1.1, .85, .32), sub=3)
    P = [Vector((.13 + .05 * t - .0 * t, -.09 + .06 * t, .03 + .30 * t - .10 * t * t)) + Vector((.16 * t * t, .05 * t, 0)) for t in [i / 9 for i in range(10)]]; tube(P, .0045, 'wood')
    N = len(P); L = [p + Vector((-.038 * math.sin(math.pi * min(1, (i + .6) / N)) * (1 - i / N * .3), 0, .018 * (1 - i / N))) for i, p in enumerate(P)]; R_ = [p + Vector((.030 * math.sin(math.pi * min(1, (i + .6) / N)), 0, -.022 * (1 - i / N))) for i, p in enumerate(P)]
    for side, m in ((L, 'feather'), (R_, 'white')):
        o = put(mesh([tuple(p) for p in P] + [tuple(p) for p in side], [(i, i + 1, N + i + 1, N + i) for i in range(N - 1)]), m); q_ = o.modifiers.new('t', 'SOLIDIFY'); q_.thickness = .010; q_.offset = 0; w_ = o.modifiers.new('b', 'BEVEL'); w_.width = .004; w_.segments = 2
    ball((.13, -.112, .03), .017, 'gold', sub=2); [setattr(o, 'rotation_euler', o.rotation_euler) for o in CUR[n:]]; M = Matrix.Translation((.0, .012, z + r * .80)) @ Euler((.10, -.13, 0)).to_matrix().to_4x4()
    for o in CUR[n:]: bpy.context.view_layer.update(); o.matrix_world = M @ o.matrix_world
    mouths(); piece('arm_l'); arm((-.17, .0, 1.0), (-.29, -.13, .82), (-.235, -.36, .782), 'linenw', skin, 'gold2'); palm((-.225, -.392, .775), .15, skin, -1); piece('arm_r'); arm((.17, .0, 1.0), (.315, -.10, .86), (.262, -.30, .90), 'linenw', skin, 'gold2'); n = len(CUR); ball((0, -.02, 0), .043, skin, (1, 1, .9), sub=3); [tube([Vector((dx, -.035, .02)), Vector((dx * .8, -.075, .012)), Vector((dx * .5, -.085, -.022))], .0118, skin) for dx in (-.026, -.009, .009, .026)]; tube([Vector((-.03, -.02, -.02)), Vector((-.035, -.055, -.038)), Vector((-.01, -.078, -.04))], .0125, skin); turn(n, .255, -.325, .905, -.35)
def fiddle(): n = len(CUR); [ball((0, 0, z), r, 'bread', (1, .36, 1.02), sub=4) for z, r in ((.12, .118), (.29, .092))]; ball((0, 0, .205), .07, 'bread', (1, .4, 1.1), sub=3); box((0, -.045, .44), (.032, .022, .34), 'hair3', .006); box((0, -.05, .20), (.035, .012, .3), 'hair3', .004); ball((0, -.03, .635), .026, 'timber', (.9, 1, 1), sub=2); [cyl((s * .032, -.035, .59 + .02 * s), .007, .045, 'hair3', rot=(0, math.pi / 2, 0), bevel=.002, n=10) for s in (-1, 1)]; box((0, -.052, .15), (.06, .014, .022), 'wood', .004); [tube([Vector((s * .05, -.044, .13)), Vector((s * .042, -.045, .17)), Vector((s * .05, -.044, .205))], .004, 'hair3') for s in (-1, 1)]
def guest(shirt, skin, hair, hat=None, old=False, up=False):
    z, r = 1.22, .16; torso(shirt, .175); cyl((0, 0, 1.05), .06, .07, skin, bevel=.01, n=16); ball((0, 0, z), r, skin, (1, .96, 1.03), sub=3); ball((0, -.025, z - .07), r * .7, skin, (1, .95, .8), sub=3); face(z, r, skin, hair, (0, 0)); mouths(not old); k_ = [n for n, _ in PIECE].index('calm'); [bpy.data.objects.remove(o) for o in CUR[PIECE[k_][1]:]]; del CUR[PIECE[k_][1]:]; PIECE.clear()
    ball((0, .045, z - r * .02), r * 1.04, hair, (1.0, .84, 1.02), lump=.05, sub=3)
    ball((0, .03, z + r * .42), r * .93, hair, (1, .95, .72), sub=3)
    if old: ball((0, .03, z + r * 1.22), r * .40, hair, sub=3); cyl((0, .0, .93), .262, .28, 'shawl', r2=.135, bevel=.06, n=26)
    cyl((0, .01, .55), .19, .22, shirt, bevel=.05, n=26); [(bough((s * .085, -.03, .52), (s * .11, -.30, .50), .072, .062, 'boot'), ball((s * .11, -.30, .50), .062, 'boot', sub=3), bough((s * .11, -.30, .50), (s * .11, -.31, .12), .058, .05, 'boot'), ball((s * .11, -.35, .06), .062, 'timber2', (1, 1.6, .85), sub=3)) for s in (-1, 1)]
    if hat == 'straw': cyl((0, 0, z + r * .62), .25, .022, 'thatch2', bevel=.008, n=30); cyl((0, 0, z + r * .62 + .06), .14, .11, 'thatch', r2=.11, bevel=.03, n=26)
    if hat == 'cap': ball((0, .01, z + r * .55), r * .98, 'white', (1, 1, .62), sub=3)
    if hat == 'red': ball((0, .01, z + r * .48), r * 1.03, 'heart', (1, 1, .85), sub=3); cyl((0, .0, z + r * .42), r * 1.04, .045, 'white', bevel=.016, n=24)
    arm((-.17, 0, 1.0), (-.27, -.14, .84), (-.16, -.34, .80), shirt, skin, 'linenw'); palm((-.155, -.36, .79), .2, skin, -1)
    if up: arm((.17, 0, 1.0), (.29, -.12, .95), (.23, -.24, 1.13), shirt, skin, 'linenw'); ball((.225, -.25, 1.15), .042, skin, sub=3); mug(.215, -.29, 1.11, 1, -.4)
    else: arm((.17, 0, 1.0), (.27, -.14, .84), (.16, -.34, .80), shirt, skin, 'linenw'); palm((.155, -.36, .79), -.2, skin, 1)
def whole_room(): room(); hearth(); bar(); wheel_lamp(.35, 1.75, 2.0); round_table(-1.75, 1.35); mug(-1.62, 1.15, .728); mug(-1.95, 1.3, .728, 1, 2); candle(-1.76, 1.42, .728); stool(-1.35, 1.0); garland(); picture(-1.55 - .62, 1.6, .42, .34); [stool(1.35, y) for y in (1.3, 1.95)]
def hands(sleeve, skin, cuff): piece('arm_l'); arm((-.17, .0, 1.0), (-.29, -.13, .82), (-.235, -.36, .782), sleeve, skin, cuff); palm((-.225, -.392, .775), .15, skin, -1); piece('arm_r'); arm((.17, .0, 1.0), (.29, -.13, .82), (.235, -.36, .782), sleeve, skin, cuff); palm((.225, -.392, .775), -.15, skin, 1)
def skull(z, r, skin, hair, brow): piece('head'); ball((0, 0, z), r, skin, (1, .96, 1.03), sub=4); ball((0, -.03, z - .075), r * .70, skin, (1, .95, .8), sub=3); face(z, r, skin, brow, (.015, -.035)); ball((0, .04, z + r * .10), r * 1.05, hair, (1.0, .87, 1.0), lump=.05, sub=4); cyl((0, -.006, 1.075), .064, .07, skin, bevel=.01, n=18)
def fringe(z, r, hair, L): [(bough(Vector((x * r, -r * (.94 - .5 * x * x), z + r * .74)), Vector(((x + dx) * r, -r * (.97 - .5 * x * x), z + r * (.74 - l))), r * .16, r * .06, hair), ball((x * r, -r * (.94 - .5 * x * x), z + r * .74), r * .16, hair, sub=2)) for x, dx, l in L]
def beard(z, r, m, long=1.0, n=9):  # round the chin, the mouth stays free
    for i in range(n): a = math.pi * (.06 + .88 * i / (n - 1)); x = -math.cos(a) * r * .84; ball((x, -r * .52 - r * .30 * math.sin(a), z - r * .42 - r * .36 * math.sin(a) * long), r * .27, m, (1, .85, 1.15), lump=.10, sub=3)
    ball((0, -r * .72, z - r * (.80 + .20 * long)), r * .40, m, (1.15, .8, 1.0 + .3 * long), lump=.10, sub=3); [ball((s * r * .20, -r * 1.02, z - r * .20), r * .16, m, (1.5, .7, .62), (0, s * .35, 0), lump=.05, sub=3) for s in (-1, 1)]
def ilse():  # Grandmother Ilse, who never cheats. Hardly ever
    skin = 'skin'; z, r = 1.22, .168; piece('body'); torso('timber2'); cyl((0, .0, .92), .268, .30, 'shawl', r2=.135, bevel=.06, n=30); [ball((math.cos(a) * .262, math.sin(a) * .262, .775), .018, 'leaf2', sub=2) for a in [2 * math.pi * i / 26 for i in range(26)]]; cyl((0, -.0, 1.052), .085, .035, 'linenw', bevel=.012, n=24); ball((0, -.165, .97), .02, 'gold', sub=2)
    skull(z, r, skin, 'grey', 'grey'); ball((0, .06, z + r * 1.10), r * .42, 'grey', lump=.10, sub=3); tube([Vector((math.cos(a) * r * .30, .06 + math.sin(a) * r * .30, z + r * .90)) for a in [2 * math.pi * i / 14 for i in range(15)]], .012, 'shawl'); [ball((s * r * .52, -r * .62, z + r * .70), r * .46, 'grey', (1.15, .7, .62), (0, s * .5, 0), sub=3) for s in (-1, 1)]; [ball((s * r * .98, .01, z - r * .22), .014, 'gold', sub=2) for s in (-1, 1)]
    [tube([Vector((s * r * .36 + r * .24 * math.cos(a), -r * 1.02, z + r * .06 + r * .22 * math.sin(a))) for a in [2 * math.pi * i / 18 for i in range(19)]], .0042, 'gold') for s in (-1, 1)]; tube([Vector((-r * .12, -r * 1.04, z + r * .08)), Vector((0, -r * 1.07, z + r * .10)), Vector((r * .12, -r * 1.04, z + r * .08))], .0042, 'gold'); mouths(False); hands('timber2', skin, 'linenw')
def captain():  # the old captain of the river people
    skin = 'skin2'; z, r = 1.245, .172; piece('body'); torso('teal2', .18); [box((s * .06, -.185, .86), (.018, .02, .34), 'gold', .004, (-.15, 0, 0)) for s in (-1, 1)]; [ball((s * .035, -.19 + .014 * i, .74 + .07 * i), .012, 'gold2', sub=2) for i in range(4) for s in (-1, 1)]; cyl((0, .01, 1.055), .10, .06, 'teal4', r2=.085, bevel=.014, n=24)
    skull(z, r, skin, 'white', 'white'); beard(z, r, 'white', 1.0); ball((0, .015, z + r * .60), r * 1.04, 'teal', (1.06, 1.06, .62), sub=4); cyl((0, .01, z + r * .50), r * 1.05, .05, 'teal4', bevel=.012, n=34); box((0, -r * 1.14, z + r * .58), (r * 1.20, .10, .016), 'hair3', .007, (.16, 0, 0)); ball((0, -r * 1.08, z + r * .72), .03, 'gold', (1, .4, 1), sub=2); mouths(False, .03); hands('teal2', skin, 'gold')
def woodchild():  # somebody from the forest, with a hat that is still growing
    skin = 'skin'; z, r = 1.225, .172; piece('body'); torso('moss', .165); cyl((0, .0, .93), .245, .26, 'leaf2', r2=.13, bevel=.05, n=28); [ball((math.cos(a) * .11, math.sin(a) * .11, 1.04), .034, ('leafg', 'leaf2')[i % 2], (1.1, 1.1, .7), lump=.2, sub=2) for i, a in enumerate([2 * math.pi * i / 11 for i in range(11)])]; ball((0, -.125, 1.02), .022, 'heart', sub=2)
    skull(z, r, skin, 'hairb', 'hairb2'); fringe(z, r, 'hairb', ((-.55, -.16, .34), (-.28, -.1, .26), (0, .1, .24), (.28, .14, .28), (.55, .16, .36))); [(bough((s * r * .95, -.02, z + r * .4), (s * r * 1.04, -.03, z - r * .45), r * .17, r * .08, 'hairb')) for s in (-1, 1)]
    cyl((0, .0, z + r * .60), .25, .035, 'white', r2=.28, bevel=.012, n=40); o = ball((0, .0, z + r * .70), .29, 'cap', (1, 1, .62), sub=4); [setattr(v.co, 'z', max(v.co.z, -.012)) for v in o.data.vertices]; q = B(3); [ball((math.cos(a) * .29 * math.cos(t), math.sin(a) * .29 * math.cos(t), z + r * .70 + .180 * math.sin(t)), .032 + .014 * q.random(), 'white', (1, 1, .55), (0, 0, 0), sub=2) for a, t in ((-1.5, .35), (-.7, .75), (-2.3, .8), (-1.1, 1.2), (0, .4), (3.1, .45), (1.2, .5), (2.1, .9), (.4, 1.0))]; mouths(); hands('moss', skin, 'leaf2')
def oldmountain():  # the strongest player: he has been snowed in for forty winters, with nothing but dice
    skin = 'skin'; z, r = 1.25, .176; piece('body'); torso('night', .19); [tube([Vector((s * .012 - .03 * (i % 2) * s, -.196 + .012 * i, .74 + .05 * i)) for i in range(5)], .010, 'wood') for s in (-1, 1)]; tube([Vector((math.cos(a) * .125, math.sin(a) * .115, 1.05)) for a in [2 * math.pi * i / 16 for i in range(17)]], .036, 'white')
    skull(z, r, skin, 'grey', 'grey'); beard(z, r, 'grey', 1.35); [tube([Vector((s * .045 + .012 * math.sin(i * 1.6) * s, -.17 - .01 * i, z - r * (1.22 + .17 * i))) for i in range(6)], .021, 'grey') for s in (-1, 1)]; [ball((s * .045, -.225, z - r * 2.12), .024, 'heart', sub=2) for s in (-1, 1)]
    ball((0, .01, z + r * .60), r * 1.05, 'heart', (1.03, 1.03, .92), sub=4); cyl((0, .0, z + r * .46), r * 1.09, .06, 'white', bevel=.022, n=36); ball((0, .02, z + r * 1.60), .045, 'white', lump=.2, sub=3); [ball((math.cos(a) * r * 1.05, math.sin(a) * r * 1.05, z + r * .86), .013, 'white', sub=2) for a in [2 * math.pi * i / 14 for i in range(14)]]; mouths(False, .03); hands('night', skin, 'white')
def coin(): cyl((0, 0, .0035), .024, .007, 'gold', bevel=.002, n=24)
def acorn(): ball((0, 0, .032), .026, 'honey', (1, 1, 1.25), sub=3); ball((0, 0, .055), .030, 'timber2', (1, 1, .6), sub=3); cyl((0, 0, .078), .004, .018, 'timber2', bevel=0, n=8)
PEOPLE = dict(fiddler=fiddler, ilse=ilse, captain=captain, woodchild=woodchild, oldmountain=oldmountain)
PARTS = dict(coin=coin, acorn=acorn, room=whole_room, table=lambda: (table(), street(-.345, 0, -1), street(.265, 0, 1), things()), die=die, token=token, fiddle=fiddle, guest_a=lambda: guest('sh_red', 'skin3', 'hair3', None, False, True), guest_b=lambda: guest('sh_blue', 'skin', 'grey', None, True), guest_c=lambda: guest('sh_yellow', 'skin2', 'hair3', 'cap'), guest_d=lambda: guest('slate', 'skin', 'hairb', 'red', False, True))
if __name__ == '__main__':
    out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models'); only = sys.argv[1].split(',') if len(sys.argv) > 1 else list(PARTS) + list(PEOPLE); bpy.ops.wm.read_factory_settings(use_empty=True)
    for k in only:
        begin(); PIECE.clear(); shift.m = 0; kit.R.seed(5); (PARTS.get(k) or PEOPLE[k])(); bpy.context.view_layer.update(); all_ = list(CUR); cuts = PIECE[:] if k in PEOPLE else [(k, 0)]; made = []
        for i, (name, at) in enumerate(cuts): CUR[:] = all_[at:cuts[i + 1][1] if i + 1 < len(cuts) else len(all_)]; made.append(join(name))
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in made]; print(k, sum(len(p.vertices) - 2 for o in made for p in o.data.polygons), [o.name for o in made] if len(made) > 1 else ''); bpy.ops.export_scene.gltf(filepath=f'{out}/t_{k}.glb', export_format='GLB', use_selection=True); [bpy.data.objects.remove(o) for o in made]
