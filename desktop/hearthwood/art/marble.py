# The new buildings of the empire, and what they become together. (0, 0) is the middle of the first tile, the front looks to -y. python marble.py [name,name]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import imperial, gothic; from imperial import *; from friends import *; from river import *; from recipes import *; from homes import *; from gothic import *; from imperial import dome, ribs, column, cyl0
PAL.update(purp='#8C3F86', shineflame='#FF9238', waterc='#8FD0E0', leather='#8A4F33', ember='#33201A', brass='#D9A441', pony1='#B9794A', pony2='#8A5A3A', grape='#7A4C9E', grape2='#5D3A80', orange='#F39A2E', orange2='#E4842A', cork='#C99A66', glassa='#7FD0D8', glassb='#E07A9B', glassc='#F4C95A', paper='#F4E7C8', bookr='#B8473F', bookb='#3F6FAF', bookg='#4F8F5E', velvet='#A33A4B', velvet2='#8C2F40', copper='#D07F4C', copper2='#B4663A', mosa='#3E8FA8', mosb='#E8B84A', hotw='#8FDCE0', wingo='#F08A3C', wingb='#5AA0E0', wingy='#F6D04D', shinepink='#F28BA8', shineteal='#6FD9CF', shinegold='#FFC94F')
V = lambda i, x, y, z=-.09, a=0: ((lambda n: (villager(*VILL[i]), turn(n, x, y, z, a)))(len(CUR)))
from buildings import turn as _turn
def turn(n, x, y, z, a=0): _turn(n, x, y, z, a)
def hall(x, y, w, d, h, z=0): box((x, y, z + h / 2), (w, d, h), 'gwall', 0); box((x, y, z + .04), (w + .07, d + .07, .08), 'pale3', 0); box((x, y, z + h - .02), (w + .08, d + .08, .05), 'pale', 0)
def front(x, y, w, h, n, z=0, r=.04): [column(x - w / 2 + w * i / (n - 1), y, z, h, r) for i in range(n)]; box((x, y, z + h + .03), (w + .16, .16, .07), 'gwall2', 0); box((x, y, z + h + .08), (w + .2, .2, .035), 'pale', 0)
def gable_(x, y, w, d, z, rise, kind): # a temple roof, open to the front
    put(mesh([(x - w / 2, y - d / 2 + .02, z), (x + w / 2, y - d / 2 + .02, z), (x, y - d / 2 + .02, z + rise), (x - w / 2, y + d / 2 - .02, z), (x + w / 2, y + d / 2 - .02, z), (x, y + d / 2 - .02, z + rise)], [(0, 1, 2), (5, 4, 3)]), 'gwall2')
    a = math.atan2(rise, w / 2); L = math.hypot(rise, w / 2) + .07; k = max(4, round(d / .13)); r = max(3, round(L / .13))
    for s in (-1, 1):
        n = len(CUR); box((L / 2 - .03, 0, -.02), (L, d + .06, .03), kind + '2', 0)
        for i in range(k):
            for j in range(r): shingle(((j + .5) * L / r - .03, -d / 2 - .03 + (d + .06) * (i + .5) / k, .01), ((d + .06) / k * .98, L / r * 1.2, .035), kind + kit.R.choice(['', '', '2', '3']), (0, .07, math.pi / 2))
        for o in CUR[n:]: o.matrix_world = Matrix.Translation((x, y, z + rise + .02)) @ Matrix.Rotation(0 if s > 0 else math.pi, 4, 'Z') @ Matrix.Rotation(a, 4, 'Y') @ o.matrix_basis.copy(); o.location, o.rotation_euler = o.matrix_world.to_translation(), o.matrix_world.to_euler()
        for e in (-1, 1): box((x + s * w / 4 * 1.04, y + e * (d / 2 + .02), z + rise / 2 + .0), (L, .05, .06), 'gold', 0, (0, s * a, 0))
    box((x, y, z + rise + .045), (.06, d + .08, .05), 'gold', 0); finial(x, y - d / 2, z + rise + .05, 1.1)
def win(x, y, z, w=.14, h=.2, k=0, b=False): n = len(CUR); hwindow((0, 0, 0), w, h, 'y', b); turn(n, x, y, z, k * math.pi / 2)
def doorway(x, y, k=0, w=.2, h=.34): n = len(CUR); kit.door((0, 0, 0), w, h); turn(n, x, y, .07, k * math.pi / 2)
def round_tree(x, y, s=1.0, m='leafg', fruit='orange', z=0): cyl((x, y, z + .16 * s), .025 * s, .32 * s, 'timber2', r2=.02 * s, bevel=0, n=6); ball((x, y, z + .42 * s), .17 * s, m, (1, 1, .95), lump=.12, sub=2); r = B(int(x * 91 + y * 37) & 255); [ball((x + math.cos(a) * .15 * s, y + math.sin(a) * .15 * s, z + (.36 + r.random() * .16) * s), .026 * s, fruit, sub=1) for a in [i * 1.05 + r.random() for i in range(6)]] if fruit else None
def grapes(x, y, z, s=1.0): [ball((x + dx * s, y + dy * s, z - dz * s), .02 * s, ('grape', 'grape2')[i % 2], sub=1) for i, (dx, dy, dz) in enumerate(((-.018, 0, 0), (.018, 0, 0), (0, .016, .005), (0, -.01, .028), (.008, .005, .05)))]
def vinerow(x0, x1, y, h=.26, seed=1):
    n = max(2, round((x1 - x0) / .3)); r = B(seed); [cyl((x0 + (x1 - x0) * i / n, y, h / 2), .014, h, 'timber2', bevel=0, n=5) for i in range(n + 1)]; m = round((x1 - x0) / .095)
    for i in range(m): x = x0 + (x1 - x0) * (i + .5) / m; ball((x, y + r.uniform(-.02, .02), h * .82 + r.uniform(-.02, .02)), r.uniform(.05, .065), ('leaf', 'leaf2', 'leafg')[i % 3], (1, .9, .8), sub=1); (grapes(x, y - .055, h * .66, 1.1) if i % 2 == 0 else None)
def pergola(x0, x1, y0, y1, h=.56, seed=2):
    for x in (x0, x1): [column(x, y, 0, h, .03) for y in (y0, y1)]
    [box(((x0 + x1) / 2, y, h + .02), (x1 - x0 + .14, .035, .04), 'wood', 0) for y in (y0, y1)]; n = max(3, round((x1 - x0) / .14)); [box((x0 + (x1 - x0) * i / n, (y0 + y1) / 2, h + .055), (.028, y1 - y0 + .14, .03), 'wood2', 0) for i in range(n + 1)]
    r = B(seed)
    for i in range(int((x1 - x0) * (y1 - y0) * 38) + 6): x, y = r.uniform(x0 - .05, x1 + .05), r.uniform(y0 - .05, y1 + .05); ball((x, y, h + .09), r.uniform(.05, .08), ('leaf', 'leaf2', 'leafg')[i % 3], (1, 1, .5), sub=1); (grapes(x, y, h - .02, 1.2) if i % 3 == 0 else None)
def amphora(x, y, s=1.0, m='terra'): ball((x, y, .10 * s), .07 * s, m, (1, 1, 1.35), sub=2); cyl((x, y, .20 * s), .028 * s, .08 * s, m + '2', r2=.036 * s, bevel=0, n=8)
def basin(x, y, w, d, m='water', z=.05): box((x, y, z / 2), (w + .12, d + .12, z), 'gwall' if z > .1 else 'pale', 0); box((x, y, z + .004), (w, d, .012), m, 0); [box((x + s * (w / 2 + .03), y, z + .02), (.06, d + .12, .04), 'gwall2', 0) for s in (-1, 1)]; [box((x, y + s * (d / 2 + .03), z + .02), (w + .12, .06, .04), 'gwall2', 0) for s in (-1, 1)]
def books(x, y, z, w, k=0, seed=1): # a row of books
    n0 = len(CUR); r = B(seed); p = -w / 2
    while p < w / 2 - .02: t = r.uniform(.018, .032); box((p + t / 2, 0, r.uniform(.05, .065)), (t * .92, .05, r.uniform(.09, .12)), r.choice(['bookr', 'bookb', 'bookg', 'goldc', 'leather']), 0); p += t
    turn(n0, x, y, z, k * math.pi / 2)
def butterfly(x, y, z, m, a=0.0): n = len(CUR); [put(mesh([(0, -.03, 0), (s * .075, -.055, .045), (s * .085, .02, .055), (0, .03, 0)], [(0, 1, 2, 3)]), m) for s in (-1, 1)]; cyl((0, 0, 0), .006, .07, 'hair3', rot=(math.pi / 2, 0, 0), bevel=0, n=4); turn(n, x, y, z, a)
def lampion(x, y, z, m, s=1.0): ball((x, y, z), .045 * s, m, (1, 1, 1.2), sub=2); cyl((x, y, z + .055 * s), .022 * s, .016 * s, 'gold2', bevel=0, n=6); cyl((x, y, z - .055 * s), .018 * s, .014 * s, 'gold2', bevel=0, n=6)
def cypress(x, y, h=.7): cyl((x, y, .04), .02, .08, 'timber2', bevel=0, n=5); ball((x, y, .06 + h / 2), h / 2, 'pine', (.26, .26, 1), sub=2)
SHINES = ('shiner', 'shineb', 'shineg', 'shiney', 'shinepink', 'shineteal')
# ---- the six new ones
def vineyard(): # 2 x 2: rows of vines, a press under a pergola
    box((.5, .5, .01), (1.9, 1.9, .03), 'soil', 0); [vinerow(-.32, 1.32, -.28 + i * .30, seed=i) for i in range(3)]; hall(.02, 1.10, .74, .62, .56); gable_(.02, 1.10, .86, .70, .56, .20, 'thatch'); doorway(.02, .78); win(-.36, 1.10, .24, k=3); win(.02, 1.42, .24, k=2)
    pergola(.62, 1.34, .92, 1.36); barrel(.80, 1.10, 'grape', 1.15); barrel(1.12, 1.18, None, .9); amphora(.56, .78, 1.1); amphora(.42, .72, .85, 'pot' if 'pot2' in PAL else 'terra'); V(1, 1.02, .82, -.09, .3)
def glass(): # 2 x 1: a round furnace with a dome, and a table full of colours
    slabs(-.46, 1.46, -.46, .46, 8, 4, 3); cyl((.02, .06, .26), .34, .52, 'gwall', bevel=0, n=16); cyl((.02, .06, .52), .38, .05, 'pale', bevel=0, n=16); dome(.02, .06, .54, .33, 'copper'); ribs(.02, .06, .54, .33, 8, 'copper2'); cyl((.02, .06, .92), .07, .22, 'gwall2', bevel=0, n=8); cyl((.02, .06, 1.03), .09, .03, 'pale', bevel=0, n=8)
    n = len(CUR); arch((0, 0, 0), .26, .30, .06, 'pale'); arch((0, -.012, 0), .19, .25, .06, 'glow'); turn(n, .02, -.29, .08); [column(x, y, 0, .60, .036) for x in (.58, 1.36) for y in (-.34, .34)]; roof((.97, 0, .62), .94, .86, .20, 'blue')
    beam((.97, -.12, .22), (.62, .22, .03), 'wood'); [beam((.97 + s * .25, -.12, .10), (.04, .18, .2), 'wood2') for s in (-1, 1)]; [ball((.74 + i * .115, -.12, .285), .042, SHINES[i], (1, 1, 1.25), sub=2) for i in range(5)]; [cyl((.74 + i * .115, -.12, .345), .014, .05, SHINES[i], bevel=0, n=6) for i in range(5)]
    [ball((.72 + i * .17, .30, .50), .04, SHINES[(i + 2) % 6], sub=1) for i in range(4)]; V(3, .50, -.30, -.09, -.8); crate(1.30, -.36, 'pane', .3)
def aqueduct(): # 3 x 1: three round arches and water on top, falling into a basin
    for i in range(3):
        for s in (-1, 1):
            n = len(CUR); w, h = .66, .74; p = lancet(w, h, 5)[2:]; p = [(w / 2, 0)] + p + [(-w / 2, 0)]; Y = s * .2
            for (xa, za), (xb, zb) in zip(p, p[1:]):
                if abs(xa - xb) > 1e-5: put(mesh([(xa, Y, za), (xb, Y, zb), (xb, Y, .96), (xa, Y, .96)], [(0, 1, 2, 3) if s * (xb - xa) < 0 else (3, 2, 1, 0)]), 'gwall')
                if s > 0: put(mesh([(xa, -.2, za), (xb, -.2, zb), (xb, .2, zb), (xa, .2, za)], [(0, 1, 2, 3)]), 'pale2')
                L = math.hypot(xb - xa, zb - za); a = math.atan2(zb - za, xb - xa); box(((xa + xb) / 2 - math.sin(a) * .03, Y, (za + zb) / 2 + math.cos(a) * .03 * -1 + .06 * math.cos(a)), (L * 1.05, .06, .06), 'pale', 0, (0, -a, 0))
            turn(n, i, 0, 0, 0)
    for i in range(4): box((-.5 + i, 0, .48), (.34, .40, .96), 'gwall', 0) if i in (1, 2) else box((-.415 if i == 0 else 2.415, 0, .48), (.17, .40, .96), 'gwall', 0); x = -.5 + i if i in (1, 2) else (-.415 if i == 0 else 2.415); box((x, 0, .05), (.40 if i in (1, 2) else .23, .48, .1), 'pale3', 0); box((x, 0, .42), (.38 if i in (1, 2) else .21, .45, .05), 'pale', 0)
    box((1, 0, .98), (3.0, .50, .06), 'pale', 0); [box((1, s * .20, 1.07), (3.0, .08, .14), 'gwall2', 0) for s in (-1, 1)]; box((1, 0, 1.075), (3.0, .32, .03), 'water', 0); [ball((-.5 + i, s * .2, 1.17), .04, 'gold', sub=1) for i in range(1, 3) for s in (-1, 1)]
    basin(1, -.36, .5, .14); [cyl((1 + dx, -.27, .55), .022, 1.02, 'waterc', bevel=0, n=5) for dx in (-.05, 0, .05)]; [homes.ivy(-.215, .3, .5, x, B(5)) for x in (.0 + .5, 1.5)]
def orchard(): # 2 x 2: orange trees in marble pots, round a small fountain
    box((.5, .5, .008), (1.92, 1.92, .03), 'grass2', 0); [box((.5, y, .02), (1.8, .16, .02), 'slab1', 0) for y in (.5,)]; box((.5, .5, .021), (.16, 1.8, .02), 'slab1', 0); [round_tree(x, y, 1.15) for x in (-.18, 1.18) for y in (-.18, .32, .74, 1.2)]
    basin(.5, .5, .30, .30); cyl((.5, .5, .16), .03, .2, 'gwall2', bevel=0, n=8); cyl((.5, .5, .26), .10, .03, 'pale', bevel=0, n=10); ball((.5, .5, .30), .04, 'gold', sub=1); fence(-.44, 1.44, 1.44, 1.44, .18); fence(-.44, -.44, .30, -.44, .18); fence(.70, -.44, 1.44, -.44, .18); fence(-.44, -.44, -.44, 1.44, .18); fence(1.44, -.44, 1.44, 1.44, .18)
    crate(.76, .1, 'orange', .2); crate(.22, -.14, 'orange', -.3); V(2, .44, .06, -.09, .5)
def library(): # 2 x 2: a cube with a glass dome, columns in front and an owl on the roof
    slabs(-.46, 1.46, -.46, 1.46, 7, 7, 5); hall(.5, .66, 1.46, 1.32, .98); [win(.5 + s * .52, .0, .20, .15, .24) for s in (-1, 1)]; [win(-.23, .66 + j, .30, .15, .26, 3) for j in (-.36, 0, .36)]; [win(1.23, .66 + j, .30, .15, .26, 1) for j in (-.36, 0, .36)]; [win(.5 + j, 1.32, .30, .15, .26, 2) for j in (-.42, 0, .42)]
    front(.5, -.20, .62, .74, 4); gable_(.5, -.08, .84, .34, .84, .20, 'blue'); doorway(.5, .0, w=.22, h=.42); [box((.5, -.30 - i * .06, .05 - i * .02), (.86 + i * .06, .1, .05), 'pale2', 0) for i in range(2)]; [column(.5 + a * .72, .66 + b * .65, 0, .94, .045) for a in (-1, 1) for b in (-1, 1)]
    cyl0((.5, .72, 1.06), .50, .14, 'gwall2', bevel=0, n=20); cyl0((.5, .72, 1.14), .53, .04, 'pale', bevel=0, n=20); dome(.5, .72, 1.16, .47, 'pane', n=16, rings=5); ribs(.5, .72, 1.16, .47, 8, 'gold'); finial(.5, .72, 1.64, 1.8)
    for a in (-1, 1): X = .5 + a * .62; ball((X, .12, 1.06), .06, 'gwall2', (1, 1, 1.4), sub=2); ball((X, .11, 1.15), .048, 'gwall2', sub=2); [ball((X + b * .02, .066, 1.16), .012, 'gold', sub=1) for b in (-1, 1)]
    n = len(CUR); beam((0, 0, .16), (.34, .17, .03), 'wood'); [beam((s * .13, 0, .07), (.03, .13, .14), 'wood2') for s in (-1, 1)]; books(-.04, 0, .17, .2, 0, 4); turn(n, 1.18, -.26, 0, .2); V(5, .02, -.28, -.09, .6)
def theatre(): # 3 x 2: half a circle of steps, a stage with columns and a red curtain
    slabs(-.46, 2.46, -.46, 1.46, 10, 6, 6); X, Y = 1.0, .05
    for k in range(5):
        r0 = .56 + k * .17; h = .10 + k * .11; m = 18
        for i in range(m): a = math.pi * (i + .5) / m; w = math.pi * (r0 + .17) / m * 1.03; box((X + math.cos(a) * (r0 + .085), Y + math.sin(a) * (r0 + .085), h / 2), (.175, w, h), ('gwall', 'gwall2')[k % 2] if i not in (6, 12) else 'pale2', 0, (0, 0, a))
    for i in range(13): a = math.pi * i / 12; x, y = X + math.cos(a) * 1.38, Y + math.sin(a) * 1.36; column(x, y, 0, .92, .035); a2 = math.pi * (i + 1) / 12; (lambda p, q: box(((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, .95), (math.hypot(q[0] - p[0], q[1] - p[1]) + .06, .10, .07), 'pale', 0, (0, 0, math.atan2(q[1] - p[1], q[0] - p[0]))))((x, y), (X + math.cos(a2) * 1.38, Y + math.sin(a2) * 1.36)) if i < 12 else None
    box((X, -.16, .06), (1.10, .56, .12), 'wood', 0); box((X, -.16, .125), (1.14, .60, .02), 'wood2', 0); [column(X + s * .52, -.38, .12, .62, .04) for s in (-1, 1)]; [column(X + s * .52, .06, .12, .62, .04) for s in (-1, 1)]; box((X, -.16, .77), (1.24, .62, .06), 'pale', 0); gable_(X, -.16, 1.24, .60, .80, .20, 'red')
    for s in (-1, 1): [cyl((X + s * (.44 - i * .055), -.36, .43), .035, .60, ('velvet', 'velvet2')[i % 2], bevel=0, n=6) for i in range(3)]
    V(0, X - .16, -.24, .04, .3); V(3, X + .18, -.20, .04, -.4); [V(i % 6, X + math.cos(a) * r, Y + math.sin(a) * r, z - .09, a + math.pi * 1.5) for i, (a, r, z) in enumerate(((.8, .66, .10), (1.5, .66, .10), (2.3, .83, .21), (1.1, 1.0, .32), (1.9, 1.0, .32)))]
# ---- and what they become
def millhouse(): # 2 x 2
    cyl0((1.02, .96, .62), .40, 1.24, 'gwall', r2=.30, bevel=0, n=18); cyl0((1.02, .96, .05), .46, .10, 'pale3', bevel=0, n=18); cyl0((1.02, .96, 1.24), .35, .05, 'pale', bevel=0, n=18); dome(1.02, .96, 1.26, .31, 'blue'); ribs(1.02, .96, 1.26, .31, 8, 'gold2'); finial(1.02, .96, 1.58, 1.4); block({(0, 1): 2, (0, 0): 1}, 'thatch', 4, [((0, 0), 0)]); win(1.02, .60, .56, .13, .2); win(1.42, .96, .30, .13, .2, 1)
    slabs(.52, 1.46, -.46, .44, 4, 4, 3); flowerbed(1.30, -.30, 4); sack(.70, .24, 1.0, .3); sack(.88, .30, .9, 1.2); bushy(.66, -.36); fence(1.44, -.44, 1.44, .5, .16)
def p_millsails(): # what turns is a model of its own
    ball((0, 0, 0), .045, 'gold', sub=2)
    for k in range(4): a = .5 + k * math.pi / 2; d = Vector((math.cos(a), 0, math.sin(a))); s = Vector((-math.sin(a), 0, math.cos(a))); box(d * .27, (.52, .028, .026), 'oakb', 0, (0, -a, 0)); box(d * .32 + s * .06, (.38, .012, .11), 'white', 0, (0, -a, 0))
def lanternhouse(): # 2 x 2: everything shines
    block({(0, 0): 2, (1, 0): 1, (0, 1): 1}, 'royal', 9, [((0, 0), 0)]); slabs(.52, 1.46, .52, 1.46, 4, 4, 3); r = B(3)
    for i, (x, y, z) in enumerate(((-.46, -.42, .9), (.46, -.46, .92), (.62, -.46, .52), (1.0, -.46, .56), (1.42, -.44, .5), (-.46, .1, .55), (-.46, .6, .5), (-.46, 1.2, .48))): lampion(x, y, z, SHINES[i % 6], 1.15)
    column(1.0, 1.0, 0, .62, .04); ball((1.0, 1.0, .76), .13, 'shiney', sub=2); [cyl((1.0, 1.0, .76), .135, .02, 'gold2', rot=(math.pi / 2, 0, i * math.pi / 3), bevel=0, n=12) for i in range(3)]; [round_tree(x, y, .8, fruit=None) for x, y in ((.70, 1.32), (1.34, .72))]; [lampion(x, y, .34, m, .8) for x, y, m in ((.70, 1.18, 'shiner'), (1.22, .72, 'shineb'))]
def wineestate(): # 3 x 2
    block({(0, 1): 2, (1, 1): 2, (0, 0): 1}, 'thatch', 7, [((1, 1), 0)]); pergola(.66, 1.42, -.30, .34, .58, 4); [vinerow(1.70, 2.38, -.30 + i * .28, seed=i + 9) for i in range(6)]; table(1.04, .02, 'grape'); [amphora(x, y, 1.1) for x, y in ((.62, .44), (1.50, .46))]; barrel(1.52, -.40, 'grape'); V(1, .84, -.38, -.09, .2); V(4, 1.30, -.40, -.09, -.2); cypress(-.40, -.42, .6) if 0 else None
def scholar(): # 2 x 2: a house, and a round tower full of books
    block({(0, 1): 2, (1, 1): 2, (1, 0): 1}, 'blue', 11, [((0, 1), 0)]); cyl0((.0, .0, .02), .5, .04, 'slab1', bevel=0, n=16); cyl0((.02, .02, .74), .29, 1.48, 'gwall', bevel=0, n=16); [cyl0((.02, .02, z), .32, .045, 'pale', bevel=0, n=16) for z in (.55, 1.02, 1.48)]; dome(.02, .02, 1.50, .27, 'pane', n=14); ribs(.02, .02, 1.50, .27, 8, 'gold'); finial(.02, .02, 1.78, 1.3)
    [win(.02 + math.cos(a) * .285, .02 + math.sin(a) * .285, z, .11, .19, a / (math.pi / 2) + 1) for a in (-1.57, -2.4, 3.14, -.6) for z in (.18, .66, 1.12)]; books(-.30, -.40, 0, .2, 0, 3); cyl((.42, -.38, .10), .07, .2, 'pale2', bevel=0, n=8); ball((.42, -.38, .28), .085, 'blue', sub=2); cyl((.42, -.38, .28), .10, .012, 'gold2', rot=(.5, .3, 0), bevel=0, n=14)
def orangecourt(): # 3 x 2: a white court with trees
    block({(0, 1): 2, (1, 1): 1, (2, 1): 2, (0, 0): 1}, 'red', 5, [((1, 1), 0)]); slabs(.52, 2.46, -.46, .54, 8, 4, 4); [round_tree(x, y, .98) for x, y in ((.78, .26), (.78, -.26), (2.22, .26), (2.22, -.26))]; basin(1.5, -.05, .42, .22); cyl((1.5, -.05, .14), .025, .16, 'gwall2', bevel=0, n=6); ball((1.5, -.05, .24), .035, 'gold', sub=1)
    [box((1.5 + s * .50, .1, .10), (.12, .3, .04), 'pale', 0) for s in ()]; fence(.6, -.44, 1.2, -.44, .17); fence(1.8, -.44, 2.44, -.44, .17); crate(1.15, .34, 'orange', .2); V(2, 1.86, .20, -.09, .8)
def granary(): # 3 x 2: three round stores with domes, wheat beside them
    slabs(-.46, 1.5, .4, 1.46, 8, 4, 3)
    for x, h, r in ((-.02, .95, .38), (.86, 1.20, .42)): cyl0((x, .94, h / 2), r, h, 'gwall', bevel=0, n=18); [cyl0((x, .94, z), r + .025, .05, 'pale', bevel=0, n=18) for z in (.04, h * .5, h)]; dome(x, .94, h + .02, r * .97, 'thatch', n=16); ribs(x, .94, h + .02, r * .97, 8, 'gold2'); finial(x, .94, h + r + .02, 1.4); doorway(x, .94 - r, w=.17, h=.30); win(x, .94 - r - .0, h * .62, .11, .16)
    beam((.42, .82, .85), (.44, .12, .03), 'wood'); [beam((1.56, .7, z), (.03, .3, .02), 'wood2') for z in (.1, .2)]; r = B(4); box((1.0, -.02, .02), (2.9, .84, .06), 'soil', 0); [wheat(-.36 + i * .135, -.36 + j * .15, r) for i in range(21) for j in range(5) if not (i < 6 and j < 2)]
    box((2.02, .95, .02), (.9, .9, .06), 'soil', 0); [wheat(1.70 + i * .14, .62 + j * .16, r) for i in range(6) for j in range(5)]; [sack(-.30 + i * .15, -.30, 1.0, i * .7) for i in range(3)]; V(1, .16, -.30, .0, .3)
def brewery(): # 3 x 2: copper kettles and a long table
    block({(0, 1): 2, (1, 1): 2, (2, 1): 1}, 'green', 13, [((1, 1), 0)]); slabs(-.46, 2.46, -.46, .54, 11, 4, 4)
    for x in (-.14, .42): cyl0((x, .10, .16), .20, .26, 'copper', bevel=0, n=14); dome(x, .10, .29, .20, 'copper', n=14); cyl0((x, .10, .56), .035, .18, 'copper2', bevel=0, n=8); cyl0((x, .10, .28), .215, .03, 'copper2', bevel=0, n=14); [box((x + dx, .10, .015), (.05, .3, .05), 'pale3', 0) for dx in (-.12, .12)]
    beam((.14, .10, .64), (.56, .035, .035), 'copper2'); longtable(1.36, -.12, 0); longtable(1.98, .12, 0); [barrel(2.28, -.34 + i * .0, 'mead') for i in range(1)]; barrel(2.10, -.36, None, .9); sign(1.40, .6, .92, 0, mug_sign); lights(.72, -.42, 2.42, -.42, .78, 8); [post(x, -.42, .78) for x in (.72, 2.42)]; V(0, 1.2, -.34, -.09, .1); V(4, 1.70, .26, -.09, -.6); V(5, .14, -.24, -.09, .2)
def breadhall(): # 3 x 2: an open hall, one long table
    slabs(-.46, 2.46, -.46, 1.46, 10, 6, 3)
    for y in (-.22, 1.22): front(1, y, 2.7, .70, 8)
    for x in (-.35, 2.35): [column(x, y, 0, .70, .04) for y in (.26, .74)]
    n = len(CUR); gable_(0, 0, 1.68, 2.8, 0, .34, 'red'); turn(n, 1, .5, .80, math.pi / 2); beam((1, .30, .20), (2.2, .30, .035), 'wood'); [beam((.1 + i * .6, .30, .09), (.05, .24, .18), 'wood2') for i in range(4)]
    [ball((.02 + i * .15, .24 + (i % 2) * .12, .25), .055, ('bread', 'dough', 'choc' if 'choc' in PAL else 'bread')[i % 3], (1.3, .8, .7), sub=1) for i in range(14)]; cyl0((-.12, .92, .20), .22, .40, 'pale3', bevel=0, n=12); dome(-.12, .92, .40, .22, 'terra', n=12); n = len(CUR); slab(.18, .2, 0, .06, 'glow', .02); turn(n, -.12, .70, .02)
    [sack(2.1 + i * .13, .98, 1.0, i) for i in range(2)]; [V(i, x, y, -.09, a) for i, x, y, a in ((0, .4, -.04, .2), (2, 1.3, -.02, -.2), (4, 2.0, .0, .1), (5, .7, .62, 3.1))]; [flag(x, -.22, 1.02, 'royal', .26) for x in (-.35, 2.35)]
def cakehouse(): # 3 x 2: it looks like a cake itself
    X, Y = .5, .5; slabs(1.0, 2.46, -.46, 1.46, 6, 7, 3)
    for r, z, h, m in ((.84, 0, .52, 'gwall'), (.60, .52, .42, 'shell' if 'shell' in PAL else 'gwall2'), (.36, .94, .34, 'gwall')): cyl0((X, Y, z + h / 2), r, h, m, bevel=0, n=24); cyl0((X, Y, z + h), r + .05, .07, 'icing', bevel=0, n=24); k = int(r * 26); [ball((X + math.cos(a) * (r + .035), Y + math.sin(a) * (r + .035), z + h - .055 - (i % 3) * .018), .042, 'icing', (1, 1, 1.5), sub=1) for i, a in enumerate([2 * math.pi * j / k for j in range(k)])]
    [ball((X + math.cos(a) * .72, Y + math.sin(a) * .72, .60), .055, ('heart', 'rose')[i % 2], sub=1) for i, a in enumerate([2 * math.pi * j / 14 for j in range(14)])]; [ball((X + math.cos(a) * .48, Y + math.sin(a) * .48, 1.02), .045, 'orange', sub=1) for a in [2 * math.pi * j / 10 for j in range(10)]]; ball((X, Y, 1.42), .13, 'heart', sub=2); cyl((X + .02, Y, 1.58), .01, .14, 'leaf2', rot=(0, .3, 0), bevel=0, n=5)
    doorway(X, Y - .84, w=.22, h=.36); [win(X + math.cos(a) * .835, Y + math.sin(a) * .835, .15, .15, .2, a / (math.pi / 2) + 1, False) for a in (-.7, .1, .9, 2.2, 3.1, -2.4)]; [win(X + math.cos(a) * .595, Y + math.sin(a) * .595, .60, .13, .18, a / (math.pi / 2) + 1) for a in (-1.57, -.3, .9, 2.2, 3.5)]
    [teatable(x, y) for x, y in ((1.80, -.05), (2.05, .72))]; [round_tree(x, y, .8, fruit='rose') for x, y in ((2.32, -.32), (1.52, 1.28), (2.32, 1.28))]; pie(1.80, -.05, .24) if 0 else None; lights(1.45, -.42, 2.42, -.42, .7, 6); [post(x, -.42, .7) for x in (1.45, 2.42)]; V(2, 1.50, .22, -.09, .4)
def marmalade(): # 2 x 2
    block({(0, 1): 2, (1, 1): 1}, 'thatch', 6, [((0, 1), 0)]); slabs(-.46, 1.46, -.46, .54, 7, 4, 3); [round_tree(x, y, .95) for x, y in ((-.28, -.24), (1.30, .22))]; cyl0((.72, -.02, .12), .20, .18, 'copper', bevel=0, n=14); cyl0((.72, -.02, .215), .18, .015, 'orange', bevel=0, n=14); cyl0((.72, -.02, .205), .215, .03, 'copper2', bevel=0, n=14); [ball((.72 + math.cos(a) * .15, -.02 + math.sin(a) * .15, .02), .035, 'ember', sub=1) for a in (0, 1.3, 2.6, 3.9, 5.2)]
    beam((.18, -.30, .18), (.52, .18, .03), 'wood'); [beam((.18 + s * .2, -.30, .08), (.03, .14, .16), 'wood2') for s in (-1, 1)]; [(cyl((-.02 + i * .1, -.30, .235), .032, .08, 'orange', bevel=0, n=8), cyl((-.02 + i * .1, -.30, .285), .034, .02, 'gold2', bevel=0, n=8)) for i in range(5)]; crate(1.12, -.32, 'orange', .3); crate(.40, .30, 'orange', -.2); V(0, .74, .30, -.09, 0); steam(.72, -.02, .3, 3, 2)
def windpump(): # 2 x 2: a light tower with many small sails, and a pool
    basin(.80, .70, 1.0, 1.1); slabs(-.46, .2, -.46, 1.46, 3, 7, 2); X, Y = -.02, .12
    for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): bough((X + a * .30, Y + b * .30, 0), (X + a * .11, Y + b * .11, 1.30), .035, .025, 'oakb')
    [box((X, Y, z), (w * 2 + .05, w * 2 + .05, .035), 'oakb2', 0) for z, w in ((.45, .235), (.88, .175), (1.31, .12))]; dome(X, Y, 1.33, .13, 'blue'); finial(X, Y, 1.47, 1.0); cyl((X, Y, .65), .035, 1.3, 'gwall2', bevel=0, n=8)
    cyl((X, Y - .1, 1.22), .03, .2, 'gwall2', rot=(math.pi / 2, 0, 0), bevel=0, n=8); beam((.24, .30, .40), (.40, .08, .05), 'pale2', (0, .22, 0)); cyl((.42, .30, .20), .03, .30, 'waterc', bevel=0, n=6); lilies(.95, .9, .06, 6, 3, .3); [ball((x, y, .08), .035, 'white', (1.3, .8, .8), sub=1) for x, y in ((.6, .5), (1.05, .45))]; reeds(1.2, 1.18, 6, 2); round_tree(1.24, -.24, .85, fruit=None); V(1, .36, -.28, -.09, .4); [bushy(x, -.32) for x in (.72, .94)]
def p_pump():
    for k in range(10): a = 2 * math.pi * k / 10; box((math.cos(a) * .27, 0, math.sin(a) * .27), (.30, .012, .12), ('white', 'blue')[k % 2], 0, (.25, -a, 0), .6)
    ball((0, -.02, 0), .05, 'gold', sub=2)
def butterflies(): # 2 x 2: a bright cage of gold, full of wings
    cyl0((.5, .5, .02), .94, .05, 'grass2', bevel=0, n=28); r = B(2); m = 12
    for i in range(m): a = 2 * math.pi * i / m; column(.5 + math.cos(a) * .86, .5 + math.sin(a) * .86, .03, .55, .026)
    [box((.5 + math.cos(a) * .86, .5 + math.sin(a) * .86, .60), (.10, .47, .05), 'pale', 0, (0, 0, a)) for a in [2 * math.pi * (i + .5) / m for i in range(m)]]; ribs(.5, .5, .61, .85, 12, 'gold2', .78); cyl0((.5, .5, 1.26), .12, .05, 'gold2', bevel=0, n=10); butterfly(.5, .5, 1.33, 'wingb', .4)
    [flowerbed(.5 + math.cos(a) * .52, .5 + math.sin(a) * .52, 5, .09, 0, i) for i, a in enumerate((.3, 1.5, 2.8, 4.0, 5.2))]; round_tree(.5, .5, 1.05, fruit='rose'); [butterfly(.5 + math.cos(a) * d, .5 + math.sin(a) * d, z, ('wingo', 'wingb', 'wingy', 'shinepink')[i % 4], a * 2) for i, (a, d, z) in enumerate([(r.uniform(0, 6.28), r.uniform(.2, .8), r.uniform(.35, 1.0)) for _ in range(16)])]; hive(1.32, -.34, .9); V(2, .30, -.40, -.09, .2)
def rockbaths(): # 3 x 2: warm pools cut into the rock
    r = B(6); [boulder(x, y, s, 'granite' if i % 2 else 'stone', (1, 1, z)) for i, (x, y, s, z) in enumerate(((-.12, 1.10, .42, 1.3), (.55, 1.22, .40, 1.7), (1.22, 1.20, .42, 1.2), (1.86, 1.14, .40, 1.5), (2.24, .72, .28, 1.0), (-.30, .52, .26, .9)))]; slabs(-.46, 2.46, -.46, .20, 11, 3, 4)
    for x, y, w, d, z in ((.32, .56, .74, .52, .30), (1.36, .54, .84, .56, .20), (1.0, -.10, 1.0, .36, .05)): basin(x, y, w, d, 'hotw', z); steam(x, y, z + .12, 4, int(x * 9))
    [cyl((x, .24, .16), .03, .24, 'hotw', bevel=0, n=6) for x in (.60, .66, 1.30, 1.36)]; [column(x, .86, .0, .72, .035) for x in (1.94, 2.40)]; [column(x, .30, .0, .72, .035) for x in (1.94, 2.40)]; box((2.17, .58, .76), (.64, .74, .06), 'pale', 0); roof((2.17, .58, .78), .58, .70, .18, 'teal'); [V(i, x, y, z - .16, a) for i, x, y, z, a in ((3, .24, .56, .28, 0), (4, 1.5, .5, .18, 1), (1, .86, -.1, .02, .4))]; bushy(-.32, -.34); lantern(2.34, -.34)
def clockmaker(): # 2 x 2: a tower with a great clock
    block({(0, 1): 1, (1, 1): 1, (0, 0): 1}, 'blue', 8, [((0, 0), 0)]); hall(1.0, .96, .72, .72, 1.70); [column(1.0 + a * .35, .96 + b * .35, 0, 1.66, .04) for a in (-1, 1) for b in (-1, 1)]; pyramid((1.0, .96), 1.70, .38, .4, 'blue')
    for k in range(4): n = len(CUR); cyl((0, 0, 0), .27, .05, 'gold', rot=(math.pi / 2, 0, 0), bevel=0, n=20); cyl((0, -.015, 0), .23, .05, 'paper', rot=(math.pi / 2, 0, 0), bevel=0, n=20); [box((math.sin(a) * .19, -.042, math.cos(a) * .19), (.018, .01, .04), 'hair3', 0, (0, a, 0)) for a in [i * math.pi / 6 for i in range(12)]]; box((.0, -.046, .07), (.02, .01, .16), 'hair3', 0); box((.05, -.046, -.02), (.12, .01, .022), 'hair3', 0, (0, .4, 0)); ball((0, -.05, 0), .02, 'gold', sub=1); a = k * math.pi / 2; turn(n, 1.0 + math.sin(a) * .365, .96 - math.cos(a) * .365, 1.30, a)
    slabs(.52, 1.46, -.46, .54, 4, 4, 3); doorway(1.0, .60, w=.2, h=.34); box((1.0, .54, .74), (.62, .16, .04), 'pale', 0); [V(i, 1.0 + (j - 1) * .19, .52, .66, 0) for j, i in enumerate((0, 3, 2))]; gears = [(.72, -.18, .12), (.92, -.26, .08)]; [(cyl((x, y, .03), r, .04, 'brass', bevel=0, n=16), [box((x + math.cos(a) * r, y + math.sin(a) * r, .03), (.04, .03, .04), 'brass', 0, (0, 0, a)) for a in [2 * math.pi * i / 10 for i in range(10)]]) for x, y, r in gears]; V(5, 1.24, -.12, -.09, -.6)
def lampbazaar(): # 3 x 2: coloured lamps from end to end
    slabs(-.46, 2.46, -.46, 1.46, 10, 6, 5); r = B(8)
    for x in (-.32, .55, 1.45, 2.32): [column(x, y, 0, .86, .036) for y in (-.32, .5, 1.32)]
    for y in (-.32, .5, 1.32): box((1, y, .90), (2.8, .07, .05), 'pale', 0)
    for i, x in enumerate((-.32, .55, 1.45, 2.32)): box((x, .5, .92), (.07, 1.8, .05), 'pale', 0)
    for i, x in enumerate((.115, 1.0, 1.885)): put(mesh([(x - .40, -.30, .93), (x + .40, -.30, .93), (x + .40, .48, 1.06), (x - .40, .48, 1.06), (x + .40, 1.30, .93), (x - .40, 1.30, .93)], [(0, 1, 2, 3), (3, 2, 4, 5)]), ('goldc', 'teal', 'red')[i]); [put(mesh([(x - .40 + a, -.31, .92), (x - .32 + a, -.31, .92), (x - .36 + a, -.31, .85)], [(0, 1, 2)]), 'gold') for a in [j * .1 for j in range(8)]]
    [lampion(-.32 + i * .24, y, .78 - .05 * (i % 2), SHINES[(i + j) % 6], 1.25) for i in range(12) for j, y in enumerate((-.32, .5, 1.32)) if (i + j) % 2 == 0]
    for x, y, a in ((.1, .86, 0), (1.0, .92, 0), (1.9, .86, 0)): beam((x, y, .20), (.6, .24, .03), 'wood'); beam((x, y, .09), (.52, .18, .18), 'velvet'); [ball((x - .22 + i * .11, y, .265), .038, SHINES[(i + int(x * 5)) % 6], (1, 1, 1.2), sub=1) for i in range(5)]
    [V(i, x, y, -.09, a) for i, x, y, a in ((3, .1, 1.12, 0), (0, .7, .14, 2.6), (2, 1.4, .1, 3.4), (5, 1.9, 1.12, 0))]
def winecellar(): # 3 x 2: a tavern in the vines, with a stair down to the barrels
    block({(0, 1): 2, (1, 1): 2, (0, 0): 2}, 'red', 15, [((1, 1), 0)]); pergola(1.74, 2.38, -.30, 1.30, .58, 6); [barrel(1.90 + (i % 2) * .30, .90 + (i // 2) * .26, 'grape' if i % 3 == 0 else None, 1.1) for i in range(4)]; slabs(.52, 2.46, -.46, .54, 8, 4, 4, [(.86, -.04, .26, .28)])
    n = len(CUR); box((0, .10, .20), (.52, .40, .40), 'gwall', 0); slab(.34, .32, -.10, .02, 'pale', .03); slab(.26, .27, -.105, .02, 'hair3', .035); gable_(0, .10, .60, .46, .40, .16, 'red'); turn(n, .86, .02, 0); barrel(.66, -.34, 'grape', .85); barrel(1.10, -.36, None, .8)
    [table(x, y, 'grape') for x, y in ((2.06, .02), (2.06, .50))]; V(4, 1.72, -.36, -.09, .3); V(1, 1.30, .22, -.09, -.4); amphora(1.36, -.38, 1.2); amphora(1.52, -.40, .95)
def greatbaths(): # 3 x 2: a big pool under columns, water from the arches
    slabs(-.46, 2.46, -.46, 1.46, 11, 7, 5); basin(1.0, .36, 1.66, .84, 'hotw', .06); [ball((1.0 + a * .5, .36 + b * .25, .07), .05, ('mosa', 'mosb')[(a + b) % 2], (1, 1, .1), sub=1) for a in (-1, 0, 1) for b in (-1, 1)]
    for x in (-.30, 2.30): front(x, .4, .0001, .74, 2) if 0 else [column(x + s * .0, y, 0, .74, .04) for s in (0,) for y in (-.30, .08, .46, .84)]; box((x, .27, .78), (.20, 1.32, .07), 'gwall2', 0); box((x, .27, .83), (.26, 1.38, .035), 'pale', 0)
    hall(1.0, 1.18, 2.7, .50, .92); [win(-.1 + i * .55, .93, .42, .15, .26) for i in range(5)]; [win(-.1 + i * .55, 1.43, .42, .15, .26, 2) for i in range(5)]
    for x, r in ((1.0, .36), (.05, .22), (1.95, .22)): cyl0((x, 1.14, .98), r + .04, .10, 'gwall2', bevel=0, n=18); dome(x, 1.14, 1.03, r, 'teal' if r < .3 else 'gold', n=16); ribs(x, 1.14, 1.03, r, 8, 'gold2'); finial(x, 1.14, 1.04 + r, 1.2)
    [(ball((x, .90, .34), .06, 'gold', sub=1), cyl((x, .84, .20), .022, .28, 'hotw', bevel=0, n=5)) for x in (.45, 1.0, 1.55)]; steam(.6, .3, .2, 5, 2); steam(1.4, .4, .2, 5, 7); [V(i, x, y, z, a) for i, x, y, z, a in ((3, .7, .3, -.14, .5), (0, 1.35, .45, -.14, -.6), (2, 1.0, -.32, -.09, .2))]; [round_tree(x, -.34, .8, fruit=None) for x in (.12, 1.88)]
def musichall(): # 3 x 2
    hall(1.0, .72, 2.4, 1.36, 1.0); [column(1.0 + a * 1.18, .72 + b * .66, 0, .96, .05) for a in (-1, 1) for b in (-1, 1)]; front(1.0, -.20, 1.2, .82, 6); gable_(1.0, -.02, 1.44, .46, .92, .26, 'royal'); n = len(CUR); gable_(0, 0, 1.44, 2.4, 0, .36, 'royal'); turn(n, 1.0, .74, 1.0, math.pi / 2); [doorway(1.0 + s * .24, .04, w=.2, h=.42) for s in (-1, 1)]; [win(1.0 + s * .85, .04, .44, .17, .30) for s in (-1, 1)]
    [win(-.20, .72 + j, .42, .17, .30, 3) for j in (-.36, .36)]; [win(2.20, .72 + j, .42, .17, .30, 1) for j in (-.36, .36)]; [win(1.0 + j, 1.40, .42, .17, .30, 2) for j in (-.8, 0, .8)]; [box((1.0, -.34 - i * .05, .05 - i * .02), (1.5 + i * .08, .1, .05), 'pale2', 0) for i in range(2)]; [cloth_at(1.0 + s * .62, .035, .86, .34) for s in (-1, 1)]
    n = len(CUR); cyl((0, 0, .0), .012, .34, 'gold', bevel=0, n=6); ball((-.05, 0, -.16), .07, 'gold', (1.2, .5, .9), sub=2); box((.05, 0, .13), (.10, .02, .05), 'gold', 0, (0, .5, 0)); turn(n, 1.0, -.27, 1.40); [lampion(1.0 + (i - 2.5) * .24, -.20, .66, SHINES[i % 6], .9) for i in range(6)]; V(3, .10, -.32, -.09, .3); V(0, 1.96, -.32, -.09, -.3); lantern(-.32, -.36); lantern(2.32, -.36)
def fairground(): # 3 x 2: a carousel, a wheel, and bunting everywhere
    slabs(-.46, 2.46, -.46, 1.46, 11, 7, 6); X, Y = .28, .66; cyl0((X, Y, .035), .66, .07, 'gold', bevel=0, n=24)
    for y in (.50, .88): [bough((1.78 + s * .36, y, 0), (1.78, y, .80), .025, .02, 'oakb') for s in (-1, 1)]
    cyl((1.78, .69, .80), .05, .44, 'gold', rot=(math.pi / 2, 0, 0), bevel=0, n=10); n = len(CUR); stall(0, 0, 'red', ('white', 'heart')); turn(n, 1.26, -.18, 0, 0); [post(x, y, .9) for x, y in ((-.42, -.42), (1.0, -.42), (2.42, -.42))]; bunting(-.42, -.42, 1.0, -.42, .92, 10); bunting(1.0, -.42, 2.42, -.42, .92, 10); V(2, .22, -.28, -.09, .3); V(5, .66, -.24, -.09, -.4); V(0, 2.1, -.2, -.09, -.2)
def p_merry():
    X = Y = 0; cyl0((0, 0, .09), .62, .05, 'wood', bevel=0, n=24); cyl0((0, 0, .42), .09, .74, 'gwall2', bevel=0, n=10); k = 12
    for i in range(k): a, b = 2 * math.pi * i / k, 2 * math.pi * (i + 1) / k; put(mesh([(X + math.cos(a) * .68, Y + math.sin(a) * .68, .80), (X + math.cos(b) * .68, Y + math.sin(b) * .68, .80), (X, Y, 1.14)], [(0, 1, 2)]), ('red', 'white')[i % 2]); ball((X + math.cos(a) * .67, Y + math.sin(a) * .67, .78), .03, SHINES[i % 6], sub=1)
    finial(X, Y, 1.16, 1.8)
    for i in range(6): # ponies
        a = 2 * math.pi * i / 6; n = len(CUR); z = .30 + .05 * (i % 2); cyl((0, 0, .45), .012, .70, 'gold', bevel=0, n=5); ball((0, 0, z), .075, ('white', 'pony1', 'pony2')[i % 3], (.8, 1.5, .8), sub=2); ball((0, -.13, z + .09), .045, ('white', 'pony1', 'pony2')[i % 3], (.8, 1.2, 1.1), sub=1); [cyl((sx * .035, sy * .07, z - .09), .012, .12, 'white', bevel=0, n=4) for sx in (-1, 1) for sy in (-1, 1)]; box((0, 0, z + .06), (.09, .08, .03), 'velvet', 0); turn(n, X + math.cos(a) * .44, Y + math.sin(a) * .44, 0, a)
def p_wheel():
    for y in (-.17, .17): [bough((math.cos(a) * .56, y, math.sin(a) * .56), (math.cos(b) * .56, y, math.sin(b) * .56), .018, .018, 'gold2') for a, b in [(2 * math.pi * i / 16, 2 * math.pi * (i + 1) / 16) for i in range(16)]]; [bough((0, y, 0), (math.cos(a) * .56, y, math.sin(a) * .56), .011, .011, 'pale') for a in [2 * math.pi * i / 8 for i in range(8)]]
    [cyl((math.cos(a) * .56, 0, math.sin(a) * .56), .012, .36, 'gold2', rot=(math.pi / 2, 0, 0), bevel=0, n=5) for a in [2 * math.pi * i / 8 for i in range(8)]]
def p_seat(m='red'): box((0, 0, -.09), (.15, .24, .10), m, .02); [box((0, s * .115, -.03), (.02, .012, .07), 'gold2', 0) for s in (-1, 1)]
def healing(): # 2 x 2: herbs in beds, a pavilion with books in the middle
    slabs(-.46, 1.46, -.46, 1.46, 7, 7, 7); X = .5; cyl0((X, .62, .05), .46, .10, 'pale2', bevel=0, n=20); [column(X + math.cos(a) * .38, .62 + math.sin(a) * .38, .10, .60, .032) for a in [2 * math.pi * (i + .5) / 6 for i in range(6)]]; cyl0((X, .62, .74), .47, .07, 'gwall2', bevel=0, n=20); cyl0((X, .62, .785), .50, .03, 'pale', bevel=0, n=20); dome(X, .62, .80, .43, 'green', n=18); ribs(X, .62, .80, .43, 8, 'gold2'); finial(X, .62, 1.24, 1.6)
    box((X, .70, .20), (.26, .12, .22), 'wood2', 0); books(X, .68, .31, .22, 0, 6); [ball((X + math.cos(a) * .1, .62 + math.sin(a) * .1 - .2, .11), .02, 'rose', sub=1) for a in ()]; r = B(5)
    for x, y, w, d, m in ((-.22, -.18, .36, .40, 'lilac'), (1.22, -.18, .36, .40, 'leaf2'), (-.28, .62, .24, .60, 'leafg'), (1.28, .62, .24, .60, 'white'), (.5, 1.30, 1.3, .20, 'rose')): box((x, y, .05), (w + .06, d + .06, .10), 'pale', 0); box((x, y, .10), (w, d, .03), 'soil', 0); [ball((x + r.uniform(-.45, .45) * w, y + r.uniform(-.45, .45) * d, .15 + r.uniform(0, .04)), r.uniform(.028, .045), m if q % 3 else 'leaf', (1, 1, 1.3), sub=1) for q in range(int(w * d * 170))]
    V(5, .5, -.26, -.09, .2); amphora(.16, -.34, .9); amphora(.86, -.36, 1.0)
NEW = dict(vineyard=(vineyard, 2, 2), glass=(glass, 2, 1), aqueduct=(aqueduct, 3, 1), orchard=(orchard, 2, 2), library=(library, 2, 2), theatre=(theatre, 3, 2),
    millhouse=(millhouse, 2, 2), lanternhouse=(lanternhouse, 2, 2), wineestate=(wineestate, 3, 2), scholar=(scholar, 2, 2), orangecourt=(orangecourt, 3, 2), granary=(granary, 3, 2), brewery=(brewery, 3, 2), breadhall=(breadhall, 3, 2), cakehouse=(cakehouse, 3, 2), marmalade=(marmalade, 2, 2),
    windpump=(windpump, 2, 2), butterflies=(butterflies, 2, 2), rockbaths=(rockbaths, 3, 2), clockmaker=(clockmaker, 2, 2), lampbazaar=(lampbazaar, 3, 2), winecellar=(winecellar, 3, 2), greatbaths=(greatbaths, 3, 2), musichall=(musichall, 3, 2), fairground=(fairground, 3, 2), healing=(healing, 2, 2))
PARTS = dict(p_millsails=p_millsails, p_pump=p_pump, p_merry=p_merry, p_wheel=p_wheel, p_seat_0=p_seat, p_seat_1=lambda: p_seat('blue'), p_seat_2=lambda: p_seat('green'), p_seat_3=lambda: p_seat('thatch'))
if __name__ == '__main__':
    import json, traceback
    bpy.ops.wm.read_factory_settings(use_empty=True); only = sys.argv[1].split(',') if len(sys.argv) > 1 else None; tot, bad = {}, []; F_ = out_('new')[:-4] + '.json'; facts = json.load(open(F_)) if os.path.exists(F_) else {}
    for i, (k, (f, w, d)) in enumerate(NEW.items()):
        if only and k not in only: continue
        begin(); shift.m = 0; kit.R.seed(i + 21); homes.SMOKE.clear()
        try: f()
        except Exception: bad.append(k); traceback.print_exc(limit=-2); [bpy.data.objects.remove(o) for o in list(CUR)]; CUR.clear(); continue
        recipes.centre(w, d); facts[k + '_1'] = dict(smoke=[list(q) for q in homes.SMOKE]); tot[k] = save(k + '_1', out_(k + '_1'))
    for k, f in PARTS.items():
        if not only or k in only: begin(); shift.m = 0; kit.R.seed(3); f(); tot[k] = save(k, out_(k))
    json.dump(facts, open(F_, 'w')); print('triangles', tot, 'BAD', bad)
