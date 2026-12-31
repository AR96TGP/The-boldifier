# The twelve places behind the clouds, each one drawn by hand at the level of fine.py. The middle is (0, 0), the front looks to -y. python places.py part parts [folder] [names]   (needs the grown trees: node grow.js <folder>, TREES=<folder>)
import json, wild, finds, ornament; from wild import *; from props import *; import props, buildings
PAL.update(finds.PAL); PAL.update(treebark='#6E3F2C', birchbark='#E9E1D2', rope='#C9A877', mud='#8A6547', mud2='#76543B', gill='#F3E6D2', hill1='#5E6FB0', hill2='#48589A', nightsky='#2F3C78', petal='#F6B3C4', straw2='#D9B25E'); P = lambda a, r: (cos(a) * r, sin(a) * r)
for f_ in (rock, pipe, disc, wheel_ := ornament.wheel): setattr(Fine, f_.__name__, f_)
TREES = os.environ.get('TREES', '/tmp/t/oak'); _tree = {}
def grown(name, x, y, z, s, a=0.0, bare=False, wood=1500, green=1.0): # one of the grown trees, light enough. gives back places on the leaves for fruit
    from mathutils.kdtree import KDTree
    d = _tree.get(name) or _tree.setdefault(name, json.load(open(f'{TREES}/{name}.json'))); n = len(d['kind']); ca, sa = cos(a), sin(a)
    def w(q, m=1.0): X, Y, Z_ = q[0] * m, -q[2] * m, q[1] * m; return (X * ca - Y * sa, X * sa + Y * ca, Z_)
    W = [w(d['pos'][i * 3:i * 3 + 3], s) for i in range(n)]; N = [w(d['nor'][i * 3:i * 3 + 3]) for i in range(n)]; T = [d['idx'][i:i + 3] for i in range(0, len(d['idx']), 3)]; out = []
    for kind, m in ((0, 'birchbark' if 'birch' in name else 'treebark'), (1, 'needle' if 'pine' in name else 'leaf')):
        if kind and bare: continue
        ids = [i for i in range(n) if d['kind'][i] == kind]; at = {i: j for j, i in enumerate(ids)}; me = bpy.data.meshes.new(m); f = [tuple(at[i] for i in t) for t in T if d['kind'][t[0]] == kind]; me.from_pydata([W[i] for i in ids], [], f); me.materials.append(mat(m)); srgb = lambda c: 12.92 * c if c <= .0031308 else 1.055 * c ** (1 / 2.4) - .055
        me.attributes.new('soft', 'FLOAT', 'POINT'); me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT').data.foreach_set('color', [v for i in ids for v in (*[srgb(max(0, min(1, q))) for q in d['col'][i * 3:i * 3 + 3]], 1.0)]); A, B_ = me.uv_layers.new(name='UVMap'), me.uv_layers.new(name='UV2'); me.polygons.foreach_set('use_smooth', [True] * len(f))
        if kind == 0:
            for l in me.loops: q = d['tex'][ids[l.vertex_index] * 3:][:3]; A.data[l.index].uv = (q[0] * s + .5, 1 - (q[1] * s + .5)); B_.data[l.index].uv = (q[2] * s + .5, 0)
        o = bpy.data.objects.new('g', me); bpy.context.scene.collection.objects.link(o); k_ = o.modifiers.new('d', 'DECIMATE'); k_.ratio = min(1, wood / len(f) if kind == 0 else green); dg = bpy.context.evaluated_depsgraph_get(); q = bpy.data.objects.new('g', bpy.data.meshes.new_from_object(o.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)); bpy.context.scene.collection.objects.link(q); bpy.data.objects.remove(o)
        t = KDTree(len(ids)); [t.insert(W[i], i) for i in ids]; t.balance(); q.data.normals_split_custom_set_from_vertices([N[t.find(v.co)[1]] for v in q.data.vertices]); q.location = (x, y, z); CUR.append(q); kind and out.extend((V(W[i]) + V((x, y, z)), V(N[i])) for i in ids)
    return out
def apples(L, n, seed, r=.034): # they hang under and beside the tufts, never on top
    q = B(seed); got = []; k = Fine(); k.open = 1; k.ao = .4
    for _ in range(4000):
        p, e = L[q.randrange(len(L))]
        if -.75 < e.z < .25 and all((p - g).length > r * 3.4 for g in got): got.append(p); props.apple(k, *(p + e * r * .35 - Z * r * .5), r, q.choice(('apple', 'apple', 'heart')))
        if len(got) >= n: break
    k.open = 0; fine.emit(k)
def meadow(seed, r0=1.12, r1=1.46, n=30, skip=lambda x, y: False): # grass, daisies, ferns and small stones, so the place grows out of the ground
    q = B(seed)
    with Fine() as k:
        k.ao = .5
        for i in range(n):
            a = 2 * pi * (i + q.uniform(-.4, .4)) / n; x, y = P(a, q.uniform(r0, r1)); u = q.random()
            if skip(x, y): continue
            if u < .46: blades(k, x, y, q.randint(5, 8), q.uniform(.06, .10), .03)
            elif u < .66: blades(k, x, y, 4, .05, .03); [(k.flower_(p, .019, c, j), k.pipe([(p.x, p.y, 0), p], .0022, 'stem', 4, False)) for j in range(3) for c in [q.choice(('daisy', 'yellow', 'lilac', 'rose'))] for p in [V((x + q.uniform(-.05, .05), y + q.uniform(-.05, .05), q.uniform(.05, .10)))]]
            elif u < .82: k.leafy((x, y, .02), .055, 16, ('fernc', 'fern2', 'leaf'), .030)
            else: k.rock(x, y, q.uniform(.07, .13), q.uniform(.06, .11), q.uniform(.04, .08), q.choice(('stone', 'stone3', 'rock3')), .009, q.randint(0, 999)); blades(k, x + .05, y - .04, 4, .05)
def paving(pts, seed=1): # flat stones one after the other
    q = B(seed)
    with Fine() as k: k.ao = .6; [(k.rock(x, y, q.uniform(.17, .23), q.uniform(.13, .18), .05, q.choice(('stone', 'stone2', 'stone3')), .010, q.randint(0, 999), -.012), blades(k, x + .10, y + .05, 3, .045)) for x, y in pts]
def ivy(k, path, w=.05, n=9, c=('ivy', 'ivy2', 'leafg')): # a stem with leaves; path: places on the wall with the way the wall looks
    k.pipe([p for p, _ in path], [.010 * (1 - .6 * i / len(path)) for i in range(len(path))], 'timber2', 5, False)
    for (p, e), (p1, e1) in zip(path, path[1:]):
        for i in range(n):
            t = R.random(); s = e.cross(Z).normalized(); o = p.lerp(p1, t) + s * R.uniform(-w, w) + Z * R.uniform(-w, w) * .6 + e * R.uniform(.004, .022); q = R.uniform(.016, .028); u = (Z * R.uniform(-1, .2) + s * R.uniform(-.8, .8)).normalized(); v = e.cross(u).normalized(); k.poly([o, o + u * q * .8 + v * q * .8, o + u * q * 2, o + u * q * .8 - v * q * .8], (e + Z * .4).normalized(), tint(R.choice(c), .03))
def hanging(x, y, z0, z, s=1.0): # a lantern on a string
    n0 = len(CUR); lamp(0, 0, 0); [setattr(o, 'scale', (1.25 * s,) * 3) for o in CUR[n0:]]; turn(n0, x, y, z, 0)
    with Fine() as k: k.pipe([(x, y, z + .10 * s), (x, y, z0)], .0035, 'rope', 4, False)
def swing(): # it hangs from (0, 0)
    with Fine() as k:
        k.ao = .3
        for y in (-.13, .13): k.pipe([(0, y, 0), (.003, y, -.5), (-.003, y, -1.0), (0, y, -1.40)], .0085, 'rope', 6, False); [k.lathe(0, y, [(.0, z - .02), (.015, z - .010), (.015, z + .010), (.0, z + .02)], 'rope', 7, smooth=True) for z in (-1.425, -1.30, -.02)]
        [k.box(x - .030, x + .030, -.18, .18, -1.415, -1.388, tint(c, .02), .005) for x, c in ((-.034, 'wood2'), (.034, 'wood'))]
def oak(ivy_=False): # older than every story: a door between the roots, lanterns, a swing
    grown('elder', 0, 0, 0, 2.7, .30, False, 5200, .8); meadow(4, 1.15, 1.46, 34); n = len(CUR); props.door((0, -.475, .10), .25, .42); props.window((0, -.335, .72), .16, .2); turn(n, 0, 0, 0, 0)
    with Fine() as k:
        k.box(-.16, .16, -.60, -.40, .0, .095, 'stone3', .012); k.box(-.19, .19, -.70, -.52, .0, .055, 'stone2', .010); k.box(-.22, .22, -.80, -.62, .0, .022, 'stone3', .008); k.lathe(.30, -.74, [(.0, .0), (.030, .0), (.042, .05), (.045, .055), (.036, .057)], 'pot', 10); k.leafy((.30, -.74, .075), .042, 16); [k.flower_(V((.30 + dx, -.74 + dy, .115)), .018, c, dx * 40) for dx, dy, c in ((-.02, -.02, 'rose'), (.022, 0, 'daisy'), (0, .025, 'yellow'))]
        for a in (2.2, 4.2, 5.4): x, y = P(a, .56); [k.lathe(x + cos(b) * .05, y + sin(b) * .05, [(.0, z), (.034 - .004 * j, z + .006), (.030 - .004 * j, z + .014), (.0, z + .018)], tint('ringa', .03), 11) for j, (b, z) in enumerate(((0, .26), (1, .31), (2.4, .36)))]
        if ivy_: q = B(2); [ivy(k, [(V(P(a + .5 * t + .15 * sin(9 * t), (.44 - .10 * t if t < .9 else .36 + .3 * (t - .9)) + .02) + (.05 + 1.35 * t,)), E(a + .5 * t)) for t in [i / 9 for i in range(10)]], .10, 26) for a in (3.6, 4.35, 5.1, 5.9, .4, 1.4, 2.4)]; [k.leafy(P(q.uniform(0, 6.28), q.uniform(.55, 1.2)) + (.03,), .11, 30, ('ivy', 'ivy2', 'leafg'), .035) for _ in range(20)]
    [hanging(*P(a, r), 1.75, z) for a, r, z in ((.75, .92, 1.10), (1.9, .84, 1.2), (3.0, .95, 1.05), (4.05, .92, 1.18), (5.1, .80, 1.10))]; paving([(.05, -1.0), (-.04, -1.22), (.06, -1.44)], 3); [shroom(*P(a, r), s, m) for a, r, s, m in ((2.4, 1.12, 1.2, 'cap'), (2.55, 1.24, .8, 'cap'), (3.5, 1.18, 1.0, 'cap2'), (3.62, 1.08, .6, 'cap2'))]
def face(k, i0, x, z): # how far the front of a stone is at this place
    best = None
    for f in k.f[i0:]:
        p = [k.v[i] for i in f]; ins = False
        for a, b in zip(p, p[1:] + p[:1]):
            if (a[2] > z) != (b[2] > z) and x < (b[0] - a[0]) * (z - a[2]) / (b[2] - a[2]) + a[0]: ins = not ins
        if ins:
            n = (V(p[1]) - V(p[0])).cross(V(p[2]) - V(p[0]))
            if abs(n.y) > 1e-9: y = p[0][1] - (n.x * (x - p[0][0]) + n.z * (z - p[0][2])) / n.y; best = y if best is None else min(best, y)
    return best
SIGNS = ([[(-.06, .10), (0, .16), (.06, .10)], [(0, .16), (0, -.12)], [(-.05, -.02), (.05, -.02)]], [[(cos(t) * .065, sin(t) * .065) for t in [i * pi / 7 for i in range(15)]], [(0, .065), (0, .15)], [(0, -.065), (0, -.15)]], [[(.07 * (1 - t / 13) * cos(t), .07 * (1 - t / 13) * sin(t) + .02) for t in [i * .5 for i in range(24)]], [(-.07, -.11), (.07, -.11)]], [[(-.055, .13), (.055, .02), (-.055, -.02), (.055, -.13)], [(-.065, .02), (-.065, -.02)]])
def stones(): # they lean towards each other, and each has a sign that glows
    meadow(6, 1.22, 1.48, 30)
    for i in range(7):
        a = 2 * pi * i / 7 + .25; h = (1.15, .92, 1.28, .98, 1.18, .88, 1.05)[i]; n = len(CUR)
        with Fine() as k:
            k.ao = .8; i0 = len(k.f); k.rock(0, 0, .37 - .03 * (i % 3), .25, h * 1.06, ('stonew', 'stone3', 'stonew2')[i % 3], .022, i * 7 + 2, -.03); s = h * .56
            for L in SIGNS[i % 4]:
                Q_ = []
                for (x0, z0), (x1, z1) in zip(L, L[1:]): m = max(1, int(math.hypot(x1 - x0, z1 - z0) / .025)); Q_ += [(x0 + (x1 - x0) * j / m, z0 + (z1 - z0) * j / m) for j in range(m)]
                Q_.append(L[-1]); pts = [(x, face(k, i0, x, s + z), s + z) for x, z in Q_]; pts = [(x, y - .001, z) for x, y, z in pts if y is not None]; j0 = len(k.f); len(pts) > 1 and k.pipe(pts, .0095, 'shine', 5)
            k.rock(.17, -.08, .13, .11, .09, 'stone2', .010, i + 40); k.rock(-.18, .04, .10, .10, .07, 'stone3', .010, i + 50); blades(k, -.13, -.13, 7, .11, .04); blades(k, .10, -.15, 5, .08, .03); blades(k, 0, .15, 6, .10, .05)
            k.body([('e', (0, .01, h * .985), (.085, .070, .030), 'mosscol'), ('e', (.06, .02, h * .95), (.05, .06, .035), 'mosscol'), ('e', (-.05, .05, h * .93), (.05, .05, .05), 'mosscol')], .012, 5, 260); i % 2 and ivy(k, [(V((.10 - .05 * t, -.135 + .02 * t, h * .55 * t)), V((.2, -1, 0)).normalized()) for t in (0, .33, .66, 1)], .035, 7)
        turn(n, *P(a, 1.0), 0, a + pi / 2 + pi)
    with Fine() as k: # an old floor in the middle, and the small stone that starts the song
        k.ao = .7; q = B(5); disc(k, 0, 0, .012, .58, 'stone2', 28)
        for r, m in ((.12, 1), (.30, 8), (.49, 13)):
            for i in range(m): a = 2 * pi * i / m + r; k.box(-(pi * r / m if m > 1 else .10) + .006, (pi * r / m if m > 1 else .10) - .006, -.085, .085, .0, .046 + q.uniform(-.005, .005), tint(q.choice(('stonew', 'stone3', 'stonew2')), .02), .010, ax=(E(a + pi / 2), E(a), Z), o=tuple(E(a) * (r if m > 1 else 0)))
        k.lathe(0, 0, [(.055, .045), (.050, .06), (.032, .07), (.030, .09)], 'stone3', 12); k.ball(0, 0, .125, .055, 'shine', 14); [blades(k, *P(q.uniform(0, 6.28), .56), 5, .06, .03) for _ in range(9)]
def folded(k, x, y, z, c, w=.11, d=.10, n=3): # towels
    for i in range(n): k.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, z + i * .020, z + i * .020 + .019, tint(c, .02), .008)
def bucket(k, x, y, z=0, s=1.0, c='wood', fill='water'): k.lathe(x, y, [(.050 * s, z), (.060 * s, z + .095 * s), (.054 * s, z + .095 * s), (.050 * s, z + .07 * s)], c, 14); [k.lathe(x, y, [(r * s, z + h * s), (r * s + .003, z + (h + .012) * s)], 'iron', 14) for r, h in ((.0535, .022), (.0585, .068))]; disc(k, x, y, z + .078 * s, .052 * s, fill, 14); k.pipe([(x + .058 * s * cos(t), y, z + (.09 + .075 * sin(t)) * s) for t in [pi * i / 8 for i in range(9)]], .004 * s, 'iron', 5, False)
def spring(mud=False): # steam, warm stones and a bench for the towels
    meadow(9, 1.2, 1.46, 26, lambda x, y: x > .7 and abs(y) < .35)
    for x, y, r, s, n in ((-.08, -.04, .74, 5, 17), (.98, .72, .3, 7, 7)):
        pool(x, y, r, s, n); n0 = len(CUR)
        with Fine() as k:
            k.ao = 0; [disc(k, x + dx * r, y, .1095 + i * .0015, r * q, c, 24) for i, (q, c, dx) in enumerate(((.80, 'hot2', .03), (.52, 'hot3', .06)))]
            if mud: k.ao = .4; q = B(int(r * 100)); k.body([('e', (x + cos(a) * r * u, y + sin(a) * r * u, .075), (r * w, r * w * .9, .055), c) for a, u, w, c in [(q.uniform(0, 6.28), .55 * (i > 0), q.uniform(.34, .5), ('mud', 'mud2')[i % 2]) for i in range(9)]], .022, 6, 1400); [k.rock(x + cos(a) * r * .5, y + sin(a) * r * .5, .13, .11, .10, 'stone2', .012, int(a * 9), .09) for a in (.6, 2.8, 4.4)]
    with Fine() as k:
        k.ao = .75 # the rocks where the warm water comes out
        for x, y, w, d, h, c, s in ((-.82, .78, .58, .52, .66, 'stone3', 3), (-.42, 1.06, .48, .42, .50, 'stone', 8), (.06, 1.02, .40, .34, .30, 'stone2', 12), (-1.10, .42, .34, .32, .30, 'stone', 15), (1.12, -.58, .34, .30, .24, 'stone3', 21), (-.62, .62, .34, .28, .34, 'stone2', 33)): k.rock(x, y, w, d, h, c, .024, s)
        k.body([('e', (-.80, .84, .64), (.17, .14, .05), 'mosscol'), ('e', (-.68, .92, .58), (.12, .12, .06), 'mosscol'), ('e', (-.95, .74, .57), (.09, .12, .05), 'mosscol')], .016, 5, 420); k.body([('e', (-.40, 1.05, .485), (.13, .12, .035), 'mosscol'), ('e', (-.32, 1.12, .45), (.09, .09, .04), 'mosscol')], .016, 5, 260)
        if not mud:
            for i in range(4): x = -.585 + .030 * i; k.pipe([(x + .02, .56, .345), (x, .475, .335), (x - .004, .440, .26), (x - .006, .425, .11)], [.016, .017, .015, .020], mul(col('hot'), 1.08 + .05 * (i % 2)), 6, False)
            [k.ball(-.55 + .035 * cos(i * 2.4) * (1 + i % 3), .41 + .03 * sin(i * 2.4) * (1 + i % 2), .112, .016 + .006 * (i % 3), 'white', 8, .5) for i in range(9)]
        for y in (-.10, .26): k.box(.86, 1.02, y - .025, y + .025, 0, .155, 'oakm', .006)
        for i in range(3): k.box(.835 + i * .066, .835 + i * .066 + .060, -.22, .38, .155, .180, tint(('wood', 'wood2')[i % 2], .02), .006)
        folded(k, .93, -.12, .181, 'linen'); folded(k, .93, .06, .181, 'cloth1' if 'cloth1' in PAL else 'linen', n=2); folded(k, .935, .24, .181, 'heart', n=3); bucket(k, 1.16, .06, 0, 1.0); bucket(k, 1.10, -.10, 0, .75, 'wood2', 'white')
        for x, y in ((-.22, -.16), (.04, .10), (.30, -.30), (-.36, .24)): mud or [k.leaf_((x, y, .116), (cos(b), sin(b), h), (0, 0, 1), l, l * .5, c, .22) for n_, l, h, c in ((7, .050, .3, 'petalw'), (5, .034, 1.1, 'daisy')) for b in [2 * pi * j / n_ + h for j in range(n_)]]
    [lantern(x, y) for x, y in ((-.9, -.9), (.72, 1.2))]; reeds(.62, .46, 7, 3); reeds(-1.02, .1, 5, 5); paving([(.62, -.86), (.78, -1.08), (.66, -1.32)], 4); fern_at(-.35, .82 + .5, 1.1); fern_at(1.25, .45, 1.0)
def fern_at(x, y, s=1.0): n0 = len(CUR); wild.fern(); scaled(n0, s); turn(n0, x, y, 0, x * 5)
def scaled(n0, s):
    for o in CUR[n0:]: o.location = V(o.location) * s; o.scale = V(o.scale) * s
def lampshroom(k, x, y, s, m, lean=0.0, n=20): # a hat that shines, white gills below, a skirt round the foot
    e = V((lean, 0, 0)); h = .47 * s; k.pipe([(x - lean * .8, y, -.01), (x - lean * .2, y, h * .30), (x + lean * .1, y, h * .65), (x, y, h * 1.02)], [.095 * s, .066 * s, .056 * s, .062 * s], 'white', 12, False); k.lathe(x, y, [(.052 * s, h * .80), (.100 * s, h * .66), (.108 * s, h * .64), (.056 * s, h * .76)], 'gill', 16)
    r = .275 * s; pr = [(.86, -.02), (.97, -.015), (1.0, .06), (.96, .20), (.84, .36), (.64, .50), (.38, .60), (.14, .64), (.0, .645)]; k.lathe(x, y, [(r * a, h + r * b) for a, b in pr], m, n)
    for i in range(n * 2): a, b = pi * i / n, pi * (i + .5) / n; k.poly([(x + .055 * s * cos(a), y + .055 * s * sin(a), h * 1.01), (x + r * .93 * cos(a), y + r * .93 * sin(a), h - .012 * s), (x + r * .93 * cos(b), y + r * .93 * sin(b), h + .010 * s), (x + .055 * s * cos(b), y + .055 * s * sin(b), h * 1.03)], (E((a + b) / 2 + pi / 2) - Z).normalized(), 'gill' if i % 2 else 'white')
    for i in range(11): a = 2.4 * i + x; t = .22 + 1.0 * (i / 11) ** .5; rr, zz = r * sin(t) * 1.0, h + r * .645 * cos(t) ** .8 if cos(t) > 0 else h; k.ball(x + rr * cos(a), y + rr * sin(a), zz, R.uniform(.018, .036) * s, 'white', 8, .5)
def glow(): # a ring you only believe in at night
    meadow(12, 1.28, 1.48, 28)
    with Fine() as k:
        k.ao = .6; q = B(4); k.body([('e', (cos(a) * .36 * u, sin(a) * .36 * u, .0), (.30, .28, .035), 'mosscol') for a, u in [(i * 1.047, 1) for i in range(6)] + [(0, 0)]], .022, 5, 900)
        for i in range(9): a = 2 * pi * i / 9; x, y = P(a, 1.02); s = (1.0, .62, .84, .55, 1.12, .7, .9, .58, .78)[i]; m = ('shineteal', 'shinerose', 'shineblue')[i % 3]; lampshroom(k, x, y, s, m, .03 * sin(i * 3)); [lampshroom(k, x + cos(b) * .19 * s, y + sin(b) * .19 * s, s * w, ('shineteal', 'shinerose', 'shineblue')[(i + j) % 3], 0, 12) for j, (b, w) in enumerate(((a + 2.4, .34), (a - 1.1, .26)))]; blades(k, x + .08, y - .10, 7, .10, .04); k.leafy((x - .11 * s, y + .06, .03), .06, 14, ('fernc', 'fern2'), .03)
        for i in range(11): x, y = P(q.uniform(0, 6.28), q.uniform(.34, .66)); lampshroom(k, x, y, q.uniform(.20, .30), ('shineteal', 'shineblue', 'shinerose')[i % 3], 0, 10)
        for a in (.8, 2.9, 5.0): x, y = P(a, .47); c = V((x, y, 0)); k.lathe(x, y, [(.092, 0), (.080, .03), (.078, .12)], 'log', 13); [k.lathe(x, y, [(r_, .11), (r_, z)], cc, 13) for r_, z, cc in ((.070, .1212, 'ringa'), (.050, .1220, 'ringb'), (.044, .1228, 'ringa'), (.022, .1236, 'ringb'), (.016, .1244, 'ringa'))]; [k.pipe([tuple(c + E(b) * .06 + Z * .04), tuple(c + E(b) * .13 + Z * .0)], [.024, .010], 'log', 6) for b in (a, a + 2, a + 4)]
def bees(): # everything hums
    meadow(15, 1.24, 1.48, 24); [hive(x, y, 1.9) for x, y in ((-.45, .5), (.15, .72), (.75, .45))]; grown('blossom_a', 1.18, .98, 0, 1.12, 2.2, False, 1100, .8); q = B(3)
    with Fine() as k:
        k.ao = .45
        for x, y in ((-.45, .5), (.15, .72), (.75, .45)): k.lathe(x, y, [(.13, .70), (.155, .715), (.06, .80), (.0, .815)], 'thatch', 14, smooth=True); k.box(x - .27, x + .27, y - .25, y + .25, 0, .012, 'soil', .01); [blades(k, x + dx, y + dy, 6, .08, .04) for dx, dy in ((-.26, -.2), (.27, -.1), (.1, -.28))]
        for i in range(74): # a real meadow of flowers, not rows
            x, y = q.uniform(-1.22, 1.22), q.uniform(-1.22, .28)
            if x * x + y * y > 1.62 or (-.40 < x < .75 and -.22 < y < .22) or (abs(x - .1) < .13 and y < -.2): continue
            c = ('daisy', 'lilac', 'rose', 'yellow', 'poppy', 'lilac2')[int(3 + 2.9 * sin(x * 2.3 + y * 3.1)) % 6]; h = q.uniform(.07, .14); k.leafy((x, y, .015), .040, 8, ('stem', 'fern2', 'leaf'), .024)
            for j in range(4): p = V((x + q.uniform(-.045, .045), y + q.uniform(-.045, .045), h * q.uniform(.75, 1.15))); k.pipe([(p.x, p.y, 0), p], .0024, 'stem', 4, False); k.flower_(p, .023, c, q.uniform(0, 6))
        k.box(-.27, .27, -.13, .13, .205, .228, 'wood', .006); [k.box(-.27, .27, -.13 + .088 * i + .002, -.13 + .088 * i + .084, .226, .236, tint(('wood', 'wood2', 'wood')[i], .02), .004) for i in range(3)]; [k.pipe([(a * .22, b * .09, .21), (a * .25, b * .115, 0)], [.014, .011], 'oakm', 7) for a in (-1, 1) for b in (-1, 1)]; k.box(-.21, .21, -.012, .012, .085, .105, 'oakm', .003)
        for i, s in ((0, 1.0), (1, .85), (2, 1.0)): x = -.15 + i * .135; k.lathe(x, .02 * (i % 2), [(.034 * s, .237), (.046 * s, .25), (.047 * s, .30), (.036 * s, .325)], 'honey', 14); k.lathe(x, .02 * (i % 2), [(.040 * s, .320), (.050 * s, .325), (.052 * s, .335), (.0, .356)], ('white', 'heart', 'sh_blue')[i], 14); k.lathe(x, .02 * (i % 2), [(.0385 * s, .318), (.0385 * s, .323)], 'rope', 12)
        k.pipe([(.20, -.07, .245), (.21, .06, .250)], .006, 'oakl', 6); k.lathe(.198, -.085, [(.0, .238), (.016, .243), (.018, .252), (.0, .262)], 'oakl', 9, smooth=True); k.ball(.20, -.08, .240, .020, 'honey', 8, .25)
        bucket(k, -.62, -.02, 0, 1.0, 'wood', 'honey')
    paving([(.10, -.42), (.06, -.66), (.12, -.90), (.05, -1.14), (.11, -1.38)], 7)
def drum(k, z0, z1, r0, r1, rows, n, cs, th=.05, holes=(), seed=1): # a round wall of cut stones that gets slimmer
    q = B(seed); k.lathe(0, 0, [(r0 - .012, z0), (r1 - .012, z1)], 'joint' if 'joint' in PAL else 'stone2', 32)
    for j in range(rows):
        t = (j + .5) / rows; r = r0 + (r1 - r0) * t; z = z0 + (z1 - z0) * j / rows; h = (z1 - z0) / rows; m = n
        for i in range(m):
            a = 2 * pi * (i + (j % 2) * .5) / m; w = pi * r / m
            if any(abs((a - ha + pi) % (2 * pi) - pi) < hw and hz0 < z + h / 2 < hz1 for ha, hw, hz0, hz1 in holes): continue
            k.box(-w + .003, w - .003, -th, q.uniform(-.004, .009), z + .002, z + h - .002, tint(q.choice(cs), .025), .010, ax=(E(a + pi / 2) * -1, E(a), Z), o=tuple(E(a) * r))
def tower(): # forty years without a holiday
    meadow(18, 1.02, 1.44, 32, lambda x, y: abs(x) < .3 and y < 0)
    with Fine() as k:
        k.ao = .75; C_ = ('stone3', 'stone', 'stonew2', 'stonew'); f = -pi / 2
        for i in range(17): a = 2 * pi * i / 17; abs((a - 3 * pi / 2 + pi) % (2 * pi) - pi) > .30 and k.rock(*P(a, .66), .22, .24, .24, C_[i % 3], .018, i * 5 + 1) # big stones at the foot
        drum(k, 0, 1.80, .575, .485, 17, 19, C_, holes=((f, .235, 0, .50), (f, .16, .88, 1.24), (0, .17, 1.18, 1.52), (pi, .17, .70, 1.02)), seed=5)
        for i in range(18): a = 2 * pi * i / 18; e = E(a); k.box(-.030, .030, -.02, .10, 1.72, 1.80, 'stone2', .008, ax=(E(a + pi / 2) * -1, e, Z), o=tuple(e * .49)); k.box(-.026, .026, -.02, .055, 1.66, 1.73, 'stone3', .008, ax=(E(a + pi / 2) * -1, e, Z), o=tuple(e * .49))
        k.lathe(0, 0, [(.47, 1.795), (.615, 1.80), (.635, 1.815), (.635, 1.845), (.620, 1.86), (.610, 1.93), (.50, 1.94)], 'stonew', 32); disc(k, 0, 0, 1.962, .53, 'stone2', 26)
        for i in range(7): x0 = -.46 + i * .133; w = math.sqrt(max(.01, .50 ** 2 - (x0 + .065) ** 2)); k.box(x0 + .004, x0 + .129, -w, w, 1.955, 1.970, tint(('wood', 'wood2')[i % 2], .02), .004)
        for i in range(9): # battlements, each with a sloping cap
            a = 2 * pi * (i + .5) / 9; ax = (E(a + pi / 2) * -1, E(a), Z); o = tuple(E(a) * .585); [k.box(-.105 + j * .106, -.105 + j * .106 + .103, -.055, .045, 1.925 + g * .10, 1.925 + g * .10 + .098, tint(R.choice(C_), .02), .010, ax=ax, o=o) for g in range(2) for j in range(2)]; k.box(-.118, .118, -.068, .060, 2.123, 2.150, 'stone3', .012, ax=ax, o=o)
        for a in (.78, 2.35, 3.92, 5.5): x, y = P(a, .455); k.lathe(x, y, [(.034, 1.965), (.034, 1.99), (.025, 2.00), (.024, 2.50), (.034, 2.52), (.034, 2.55)], 'oakm', 8); [k.pipe([(x, y, 2.36), tuple(V((x, y, 2.545)) + E(a + s * 1.95) * .16)], [.013, .015], 'oakm', 6) for s in (-1, 1)]
        for i in range(8): a, b = 2 * pi * i / 8, 2 * pi * (i + 1) / 8; k.pipe([P(a, .50) + (2.555,), P(b, .50) + (2.555,)], .022, 'oakm', 7)
        k.pipe([(-.44, 0, 2.55), (.44, 0, 2.55)], .018, 'oakd', 7); k.lathe(0, 0, [(.066, 2.352), (.070, 2.358), (.052, 2.385), (.044, 2.43), (.034, 2.455), (.010, 2.468), (.010, 2.53)], 'gold', 16); k.ball(0, 0, 2.350, .016, 'gold2', 8)
        k.cone(0, 0, 2.56, .66, .56, 'red', .085, 1.6)
        k.at(0, -.565, 0, 0); k.T.pop()
        ivy(k, [(V((cos(a) * r, sin(a) * r, z)), E(a)) for z, a, r in [(.02 + 1.45 * t, -.95 + .5 * t + .14 * sin(7 * t), .60 - .095 * t) for t in [i / 11 for i in range(12)]]], .075, 22); ivy(k, [(V((cos(a) * r, sin(a) * r, z)), E(a)) for z, a, r in [(.02 + 1.0 * t, 2.7 - .4 * t, .60 - .06 * t) for t in [i / 8 for i in range(9)]]], .07, 18)
    n = len(CUR); props.door((0, -.600, .055), .25, .42); props.window((0, -.528, .93), .15, .24); turn(n, 0, 0, 0, 0); n = len(CUR); props.window((0, -.512, 1.23), .14, .22); turn(n, 0, 0, 0, pi / 2); n = len(CUR); props.window((0, -.540, .75), .14, .22); turn(n, 0, 0, 0, -pi / 2)
    with Fine() as k: k.ao = .7; k.box(-.19, .19, -.80, -.60, 0, .050, 'stone3', .012); k.box(-.24, .24, -.90, -.74, 0, .025, 'stone2', .010); bucket(k, .34, -.86, 0, .9); k.pipe([(-.36, -.80, 0), (-.30, -.70, .62)], .009, 'oakl', 6); k.lathe(-.30, -.70, [(.012, .60), (.020, .62), (.014, .66), (.0, .74)], 'steel' if 'steel' in PAL else 'iron2', 6); k.lathe(-.44, -.78, [(.0, .0), (.10, .0), (.10, .01)], 'stone2', 10) if False else None
    flag(0, 0, 3.10, 'heart', .28); barrel(.80, -.50); crate(-.72, -.55, 'stone3', .3); lantern(-.58, -.94); paving([(.02, -1.02), (-.04, -1.22), (.05, -1.42)], 6)
def curtain(k, x0, x1, y, z0, z1, c, tie=None, side=1, folds=5, open_=.0): # heavy cloth in folds, held by a cord
    m = folds * 6; rows = 12; o = k.ao; k.ao = .35; mid = z0 + (z1 - z0) * .42
    def at(i, j):
        u = i / m; t = j / rows; z = z0 + (z1 - z0) * t; pinch = .55 * math.exp(-((z - mid) / .13) ** 2) if tie else 0; w = 1 - pinch - (.12 * (z < mid) if tie else 0); a = x0 if side < 0 else x1; b = x1 if side < 0 else x0; x = a + (b - a) * u * w; return V((x, y + .026 * (1 - pinch * .5) * cos(u * folds * 2 * pi), z))
    for i in range(m):
        for j in range(rows):
            p = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]
            def nn(i_): d = at(min(m, i_ + 1), j) - at(max(0, i_ - 1), j); n = V((d.y, -d.x, 0)).normalized(); return n if n.y < 0 else -n
            for g in (1, -1): k.poly([q - V((0, .002, 0)) * g for q in p], [nn(i) * g, nn(i + 1) * g, nn(i + 1) * g, nn(i) * g], mul(col(c), .90 + .16 * cos((i + .5) / m * folds * 2 * pi + pi)))
    if tie: L = [at(i, int(rows * .42)) for i in range(0, m + 1, 2)]; k.pipe([p + V((0, -.020, 0)) for p in L], .009, 'gold', 6, False); k.lathe(L[0].x + (.02 if side < 0 else -.02), y - .05, [(.004, mid), (.015, mid - .015), (.011, mid - .03), (.018, mid - .09)], 'gold2', 8)
    k.ao = o
def mask(k, x, y, z, r, smile, c): # laughing or crying
    n = 20; F_ = lambda a, q, d: V((x + cos(a) * r * q * (1 if sin(a) > 0 else .92), y - d, z + sin(a) * r * q * (1.0 if sin(a) > 0 else 1.18)))
    for q0, q1, d0, d1 in ((1, .8, 0, .030), (.8, .45, .030, .042), (.45, .0, .042, .046)):
        for i in range(n): a, b = 2 * pi * i / n, 2 * pi * (i + 1) / n; p = [F_(a, q0, d0), F_(b, q0, d0), F_(b, q1, d1), F_(a, q1, d1)]; k.poly(p if q1 else p[:3], [(V((cos(t) * q * .9, -1, sin(t) * q * .9))).normalized() for t, q in ((a, q0), (b, q0), (b, q1), (a, q1))][:4 if q1 else 3], c)
    for s in (-1, 1): k.pipe([(x + s * r * .36 + cos(t) * r * .19, y - .043, z + r * .22 + sin(t) * r * .13 * smile) for t in [pi * i / 6 for i in range(7)]], r * .055, 'hair3', 5)
    k.pipe([(x + cos(t) * r * .48, y - .041, z - r * (.20 if smile > 0 else .62) + sin(t) * r * .34) for t in [(-pi if smile > 0 else 0) + pi * i / 8 for i in range(9)]], [r * .05 + r * .05 * sin(pi * i / 8) for i in range(9)], 'hair3', 6)
def stage(): # a cart that opens into a theatre
    meadow(21, 1.22, 1.46, 26, lambda x, y: y < -.6)
    with Fine() as k:
        k.ao = .7; k.box(-.86, .86, .09, 1.02, .245, .335, 'oakm', .010); [k.box(-.85 + .1215 * i, -.85 + .1215 * i + .118, .075, 1.02, .335, .358, tint(('stagew', 'wood', 'wood2')[i % 3], .02), .004) for i in range(14)]
        for i in range(8): x = -.80 + i * .2286; k.box(x - .10, x + .10, .062, .088, .255, .335, tint(('sh_teal', 'gold')[i % 2] if 'sh_teal' in PAL else 'royal', .01), .006) # painted boards along the front
        [k.lathe(-.75 + .25 * i, .058, [(.0, .283), (.018, .286), (.018, .304), (.0, .307)], 'gold', 8, smooth=True) for i in range(7)]
        for x in (-.58, .58): ornament.wheel(k, .0, .0, 0, 0, 'oakm') if False else None
        for x in (-.60, .60):
            for y in (.045, 1.06): ornament.wheel(k, x, y, .17, .17, 'heart', 10, 1, .034, 'gold')
        k.pipe([(0, 1.02, .20), (0, 1.26, .12), (0, 1.40, .02)], [.022, .020, .016], 'oakm', 7); k.pipe([(-.11, 1.40, .03), (.11, 1.40, .03)], .013, 'oakd', 6)
        k.box(-.82, .82, .965, .995, .36, 1.50, 'nightsky', .006) # the painted sky, with hills and a castle
        def hill(c, z, a, w, d): L = [(-.80 + 1.6 * i / 24, z + a * sin(i / 24 * w + d) + a * .4 * sin(i / 24 * w * 2.3)) for i in range(25)]; [k.poly([(x0, .950 - (1 - z) * .035, .36), (x1, .950 - (1 - z) * .035, .36), (x1, .950 - (1 - z) * .035, z1), (x0, .950 - (1 - z) * .035, z0)], V((0, -1, 0)), c) for (x0, z0), (x1, z1) in zip(L, L[1:])]
        k.ao = .2; hill('hill1', .74, .07, 9, 1); hill('hill2', .60, .06, 7, 3); hill('forest2', .48, .03, 12, 0)
        for x, w, h in ((-.44, .10, .30), (-.34, .07, .40), (-.24, .09, .26)): k.box(x - w / 2, x + w / 2, .9385, .9395, .50, .60 + h, 'linen', 0); k.poly([(x - w * .62, .938, .60 + h), (x + w * .62, .938, .60 + h), (x, .938, .60 + h + w * 1.3)], V((0, -1, 0)), 'heart'); k.box(x - .010, x + .010, .9370, .9380, .60 + h * .55, .60 + h * .55 + .035, 'shine', 0)
        q = B(7); [k.lathe_(k_x, k_z) for k_x, k_z in ()]; [star(k, q.uniform(-.7, .7), .958, q.uniform(1.02, 1.38), q.uniform(.013, .026)) for _ in range(16)]; k.ao = .1; moon(k, .20, .955, 1.12, .10)
        k.ao = .7
        for s in (-1, 1): # carved posts with gold rings
            x = s * .845; k.lathe(x, .13, [(.045, .36), (.045, .40), (.030, .41), (.028, .62), (.036, .635), (.028, .65), (.027, 1.38), (.036, 1.395), (.046, 1.43), (.046, 1.47)], ['gold2', 'heart', 'heart', 'gold', 'gold', 'heart', 'gold', 'gold', 'gold2'], 12); k.lathe(x, .98, [(.038, .36), (.026, .40), (.026, 1.44), (.038, 1.47)], 'oakm', 8); k.pipe([(x, .13, 1.46), (x, .98, 1.46)], .024, 'oakm', 7)
            curtain(k, *((-.82, -.42) if s < 0 else (.42, .82)), .15, .37, 1.45, 'curtain', True, s); curtain(k, *((-.80, -.64) if s < 0 else (.64, .80)), .60, .37, 1.45, 'royal', False, s, 3)
        k.box(-.88, .88, .095, .165, 1.44, 1.50, 'oakm', .008)
        for i in range(9): # a valance with gold fringes
            a, b = -.86 + i * .191, -.86 + (i + 1) * .191; L = [(a + (b - a) * t, 1.47 - .15 * sin(pi * t) ** .8) for t in [j / 8 for j in range(9)]]; c = ('curtain', 'gold')[i % 2]; k.ao = .3; [k.poly([(x0, .085 - .012 * sin(pi * j / 8), z0), (x1, .085 - .012 * sin(pi * (j + 1) / 8), z1), (x1, .085, 1.49), (x0, .085, 1.49)], V((0, -1, .1)).normalized(), mul(col(c), .95 + .1 * (j % 2))) for j, ((x0, z0), (x1, z1)) in enumerate(zip(L, L[1:]))]; k.pipe([(x, .080, z) for x, z in L], .0065, 'gold2', 5, False); k.lathe(b, .078, [(.0, 1.46), (.013, 1.45), (.010, 1.43), (.017, 1.385)], 'gold2', 7) if i < 8 else None
        k.ao = .7
    n = len(CUR)
    with Fine() as k: lid(k, 1.72, .98, 1.50, .42, 'royal')
    turn(n, 0, .55, 0, 0)
    with Fine() as k:
        k.ao = .4; k.box(-.24, .24, .012, .034, 1.48, 1.80, 'oakm', .010) if False else None; k.lathe(0, .0, [(.0, 0), (.0, 0)], 'gold', 6) if False else None
        mask(k, -.125, .02, 1.73, .115, 1, 'gold'); mask(k, .125, .035, 1.70, .105, -1, 'linen'); [ornament.ribbon(k, [(s * .22, .01, 1.70), (s * .33, .0, 1.66), (s * .40, .01, 1.70), (s * .50, .0, 1.62)], .04, 'heart') for s in (-1, 1)]; k.pipe([(-.26, .055, 1.52), (.26, .055, 1.52)], .010, 'gold2', 6); [k.pipe([(x, .055, 1.46), (x, .055, 1.80)], .010, 'oakm', 6) for x in (-.125, .125)]
        for i in range(5): x = -.64 + i * .32; k.lathe(x, .095, [(.030, .358), (.036, .372), (.022, .380)], 'gold2', 10); k.ball(x, .095, .402, .025, 'glow', 9)
        k.ao = .7
        for i in range(3): k.box(.90 + .085 * (2 - i), .90 + .085 * (2 - i) + .084, .42, .70, .09 + i * .09, .112 + i * .09, tint('wood', .02), .005) # steps for the actors
        [k.pipe([(.88, y, .33), (1.16, y, .06)], .014, 'oakm', 6) for y in (.44, .68)]
        for x, y in ((-.45, -.58), (.45, -.58), (-.45, -.95), (.45, -.95)): k.box(x - .27, x + .27, y - .066, y + .066, .118, .146, tint('wood', .02), .008); [k.box(x + s * .19 - .018, x + s * .19 + .018, y - .055, y + .055, 0, .12, 'oakm', .006) for s in (-1, 1)]; k.box(x - .19, x + .19, y - .009, y + .009, .055, .075, 'oakm', .003); blades(k, x + .27, y - .06, 5, .06); blades(k, x - .29, y + .05, 4, .05)
        k.box(-1.18, -.94, .22, .42, .0, .13, 'heart', .008); k.pipe([(-1.18, .32, .13), (-.94, .32, .13)], .10, 'heart', 14, True, .62); [k.box(x - .012, x + .012, .212, .428, .0, .135, 'gold2', .003) for x in (-1.13, -.99)] # the chest of costumes
        k.lathe(-1.06, .30, [(.042, .185), (.046, .19), (.046, .215)], 'gold', 12); [k.poly([(-1.06 + .046 * cos(a - .26), .30 + .046 * sin(a - .26), .213), (-1.06 + .046 * cos(a + .26), .30 + .046 * sin(a + .26), .213), (-1.06 + .050 * cos(a), .30 + .050 * sin(a), .245)], E(a), 'gold') for a in [2 * pi * i / 12 for i in range(12)]]
    [lantern(x, y) for x, y in ((-.98, -.2), (.9, -.2))]
def star(k, x, y, z, r): o = k.ao; k.ao = 0; [k.poly([(x, y - .004, z), (x + cos(t - .628) * r * .42, y - .002, z + sin(t - .628) * r * .42), (x + cos(t) * r, y - .002, z + sin(t) * r), (x + cos(t + .628) * r * .42, y - .002, z + sin(t + .628) * r * .42)], V((0, -1, 0)), 'shine') for t in [pi / 2 + 2 * pi * j / 5 for j in range(5)]]; k.ao = o
def moon(k, x, y, z, r):
    A = [(x + cos(t) * r, z + sin(t) * r) for t in [pi * .22 + pi * 1.56 * i / 16 for i in range(17)]]; B_ = [(x + r * .42 + cos(t) * r * .80, z + sin(t) * r * .80) for t in [pi * .30 + pi * 1.40 * i / 16 for i in range(17)]]
    for i in range(16): k.poly([(A[i][0], y, A[i][1]), (A[i + 1][0], y, A[i + 1][1]), (B_[i + 1][0], y - .006, B_[i + 1][1]), (B_[i][0], y - .006, B_[i][1])], V((0, -1, 0)), 'shine')
def pony(i=0): # small, round and stubborn, a thick mane over the eyes
    c, m, belly = (('pony1', 'mane', 'pony2'), ('pony2', 'mane2', 'mane2'), ('pony3', 'mane2', 'pony1'))[i]
    with Fine() as k:
        k.ao = .55; legs = [('t', [(s * .080, t, .22), (s * .080, t + .008 * (1 if t > 0 else -1), .11), (s * .080, t, .045)], [.058 if t > 0 else .052, .034, .034], c) for s in (-1, 1) for t in (-.135, .15)]
        k.body([('e', (0, .02, .275), (.135, .215, .130), c), ('e', (0, .15, .285), (.128, .115, .128), c), ('e', (0, -.13, .285), (.112, .100, .115), c), ('t', [(0, -.16, .33), (0, -.235, .43), (0, -.285, .505)], [.088, .070, .060], c), ('e', (0, -.325, .525), (.066, .082, .066), c), ('t', [(0, -.36, .515), (0, -.415, .485)], [.054, .046], c), ('e', (0, -.435, .478), (.046, .034, .040), belly)] + legs + [('t', [(s * .040, -.285, .575), (s * .050, -.280, .620)], [.022, .010], c) for s in (-1, 1)], .0085, 6, 2600)
        for s in (-1, 1):
            [k.lathe(s * .080, t, [(.045, 0), (.041, .028), (.037, .045)], 'hair3' if i else 'mane2', 12) for t in (-.135, .15)]; eye(k, (s * .057, -.352, .545), .0125); k.ball(s * .020, -.462, .488, .0065, 'hair3', 6); k.lathe(s * .080, .15, [(.036, .050), (.047, .040), (.050, .020)], m, 10) if i == 2 else None
            k.poly([(s * .034, -.292, .580), (s * .056, -.292, .580), (s * .050, -.288, .610)], V((0, -1, .2)).normalized(), 'pink' if 'pink' in PAL else 'rose')
        k.pipe([(cos(t) * .032, -.452, .470 + .010 * sin(t) * -1) for t in [pi * j / 6 for j in range(7)]], .0022, 'hair3', 4, False)
        L = [(0, -.350, .592), (0, -.300, .600), (0, -.250, .565), (0, -.205, .505), (0, -.165, .440), (0, -.120, .395)] # the mane falls to one side in thick locks
        for j, p in enumerate(L):
            for g in range(2): s = 1 if g else -1; w = .046 if s > 0 else .028; p0 = V(p); k.pipe([p0 + V((0, .012 * g, 0)), p0 + V((s * w, .008, -.012)), p0 + V((s * (w + .022), .016, -.060 - .012 * (j % 2))), p0 + V((s * (w + .012), .010, -.105 if s > 0 else -.075))], [.024, .026, .019, .003], tint(m, .03), 7)
        k.pipe([(0, -.33, .600), (.010, -.385, .585), (.014, -.402, .545)], [.022, .021, .003], tint(m, .03), 7); k.pipe([(-.018, -.33, .600), (-.024, -.380, .582), (-.030, -.395, .552)], [.018, .016, .003], tint(m, .03), 6)
        for j in range(5): a = (j - 2) * .20; k.pipe([(a * .04, .245, .345), (a * .16, .300, .325), (a * .24, .325, .22), (a * .20, .310, .11)], [.024, .026, .024, .003], tint(m, .03), 7)
        if i != 1: # a woven blanket
            q = ('heart', 'royal', 'sh_teal' if 'sh_teal' in PAL else 'royal')[i]; k.ao = .3
            for y0, y1, cc in ((-.065, -.045, 'gold'), (-.045, .045, q), (.045, .065, 'gold')): [k.poly([(sin(a) * .1445, y0, .280 + cos(a) * .1395), (sin(b) * .1445, y0, .280 + cos(b) * .1395), (sin(b) * .1445, y1, .280 + cos(b) * .1395), (sin(a) * .1445, y1, .280 + cos(a) * .1395)], [V((sin(t), 0, cos(t))) for t in (a, b, b, a)], cc) for a, b in [(-1.5 + 3.0 * j / 14, -1.5 + 3.0 * (j + 1) / 14) for j in range(14)]]
def trough(k, x, y, w=.50, d=.20, h=.19): k.box(x - w / 2, x + w / 2, y - d / 2, y + d / 2, .035, .055, 'oakm', .004); [k.box(x - w / 2, x + w / 2, y + s * d / 2 - .014, y + s * d / 2 + .014, .035 + j * .072, .035 + j * .072 + .069, tint(('wood2', 'timber')[j], .02), .006) for s in (-1, 1) for j in range(2)]; [k.box(x + s * w / 2 - .014, x + s * w / 2 + .014, y - d / 2 - .02, y + d / 2 + .02, 0, h + .01, 'oakm', .006) for s in (-1, 1)]; k.poly([(x - w / 2, y - d / 2, h - .035), (x + w / 2, y - d / 2, h - .035), (x + w / 2, y + d / 2, h - .035), (x - w / 2, y + d / 2, h - .035)], Z, 'water')
def ponies(home=True): # the gate is closed now. Mostly
    meadow(24, 1.40, 1.50, 22); [fence(*p, .26) for p in ((-1.3, -1.3, -.3, -1.3), (.3, -1.3, 1.3, -1.3), (-1.3, 1.3, 1.3, 1.3), (-1.3, -1.3, -1.3, 1.3), (1.3, -1.3, 1.3, 1.3))]; shed(.55, .75, 1.1, .75, .62, 'thatch'); [bale(x, y, z, a) for x, y, z, a in ((.30, .85, 0, .1), (.62, .95, 0, -.2), (.46, .90, .19, .1), (.80, .62, 0, 1.2))]
    with Fine() as k:
        k.ao = .6; trough(k, .95, -.65); q = B(6)
        for s, a in ((-1, 0), (1, 0)): x = s * .30; k.lathe(x, -1.3, [(.036, 0), (.030, .02), (.030, .40), (.038, .41), (.038, .43), (.0, .47)], 'oakm', 8)
        k.T.append(k.T[-1] @ M.Translation((-.30, -1.3, 0)) @ M.Rotation(0 if home else -1.9, 4, 'Z')); [k.box(.035, .565, -.012, .012, z, z + .036, tint('wood', .02), .005) for z in (.07, .16, .25)]; [k.box(x, x + .034, -.016, .016, .05, .31, 'oakm', .005) for x in (.05, .52)]; k.bent((.07, .08), (.54, .27), .0, .022, .016); k.T.pop()
        k.pipe([(-.30, -1.3, .60), (.30, -1.3, .60)], .016, 'oakm', 7); [k.pipe([(s * .30, -1.3, .42), (s * .30, -1.3, .62)], .018, 'oakm', 7) for s in (-1, 1)]; k.box(-.17, .17, -1.318, -1.292, .455, .555, 'wood', .008); [k.pipe([(x, -1.305, .555), (x, -1.305, .60)], .003, 'iron', 4, False) for x in (-.12, .12)]
        k.pipe([(cos(t) * .030, -1.322, .506 + sin(t) * .034) for t in [-.9 + (pi + 1.8) * i / 12 for i in range(13)]], .0075, 'iron2', 6) # a horseshoe on the sign
        for i in range(9): x, y = q.uniform(-1.0, -.4), q.uniform(-1.05, -.7); props.apple(k, x, y, .026, .028, 'apple')
        for i in range(26): x, y = q.uniform(-1.15, 1.15), q.uniform(-1.15, 1.1); (x > 0 and y > .3) or blades(k, x, y, 6, .07, .04)
        [k.poly([(x, y, .004), (x + .06 * cos(a), y + .06 * sin(a), .007), (x + .05 * cos(a + .3), y + .05 * sin(a + .3), .006)], Z, tint('hay', .03)) for x, y, a in [(q.uniform(.0, 1.15), q.uniform(.30, 1.1), q.uniform(0, 6)) for _ in range(60)]]
        k.pipe([(1.02, .42, .02), (.98, .40, .55)], .009, 'oakl', 6); [k.pipe([(.98, .40, .55), (.98 + dx, .40, .60), (.98 + dx, .40, .70)], .005, 'iron', 5) for dx in (-.035, 0, .035)] # the fork
    bushy(-1.0, 1.0, 1.2); lantern(-1.12, .45)
def orchard(dry=False): # nobody planted the seventh
    meadow(27, 1.24, 1.46, 26); L = ((-.9, .9, 'oak_a'), (0, 1.0, 'oak_c'), (.92, .85, 'oak_a'), (-1.0, -.05, 'oak_c'), (1.0, -.1, 'oak_b'), (-.9, -.98, 'oak_a'))
    for i, (x, y, n) in enumerate(L): s = (.80, .78, .84)[i % 3] * (1.0 if n != 'oak_b' else .86); l = grown('dry' if dry else n, x, y, 0, s, i * 1.7, False, 900, .62); dry or apples(l, 13, i)
    with Fine() as k:
        k.ao = .6; q = B(9)
        for s in (-1, 1): k.pipe([(.60 + s * .10, -.36, 0), (.76 + s * .075, -.10, 1.02)], .015, 'wood', 7) # the ladder leans into a tree
        [k.pipe([(.60 + .16 * t - .10 + .02 * t, -.36 + .26 * t, 1.02 * t), (.60 + .16 * t + .10 - .02 * t, -.36 + .26 * t, 1.02 * t)], .010, 'wood2', 6) for t in (.12, .27, .42, .57, .72, .87)]
        for i in range(16): x, y = q.uniform(-.7, .8), q.uniform(-.95, .75); dry or props.apple(k, x, y, .026, .028, q.choice(('apple', 'heart')))
        for i in range(26): x, y = q.uniform(-1.0, 1.0), q.uniform(-1.0, 1.0); blades(k, x, y, 6, .07, .04, ('stem', 'fernc') if not dry else ('straw2', 'reed'))
        for a, x, y in ((0, -.28, -.62),): # a basket
            [k.lathe(x, y, [(.085 + .006 * j - .004, .010 + .022 * j), (.092 + .006 * j, .015 + .022 * j), (.092 + .006 * j, .026 + .022 * j), (.085 + .006 * j, .031 + .022 * j)], tint(('wood2', 'timber')[j % 2], .02), 16) for j in range(5)]; disc(k, x, y, .085, .10, 'timber2', 14); k.pipe([(x + cos(t) * .11, y, .10 + sin(t) * .13) for t in [pi * i / 9 for i in range(10)]], .007, 'oakl', 6, False)
            dry or [props.apple(k, x + .05 * cos(b) * r, y + .05 * sin(b) * r, z, .029, 'apple') for b, r, z in ((0, 1, .10), (1.6, 1, .10), (3.1, 1, .10), (4.7, 1, .10), (.8, .5, .135), (3.9, .4, .135))]
    [crate(x, y, m, a) for x, y, m, a in ((0.0, -.5, 'apple', .2), (.32, -.62, 'apple', -.3), (.70, -.90, 'apple', .1))] if not dry else [crate(.32, -.62, 'hay' if 'hay' in PAL else 'wood', -.3)]; barrel(-.38, -.70 + .42, 'water', .85); flowerbed(-.45, .30, 4, .12, seed=3)
def crystal(k, x, y, h, r, m, a=0.0, b=0.0, seed=1): # six cut sides that are never the same, a crooked point
    q = B(int(x * 991 + y * 77 + h * 31) + seed); T = M.Translation((x, y, .03)) @ V((1, 0, 0)).to_track_quat('X', 'Z').to_matrix().to_4x4() @ M.Rotation(a, 4, 'X') @ M.Rotation(b, 4, 'Y'); k.T.append(k.T[-1] @ T); o = k.ao; k.ao = .15; n = 6; t0 = q.uniform(0, 1); A = [t0 + 2 * pi * (i + q.uniform(-.16, .16)) / n for i in range(n)]; c = col(m)
    ring_ = lambda f, z, dz=0: [V((cos(t) * r * f, sin(t) * r * f, z + dz * cos(t - t0))) for t in A]; L = [ring_(.86, -.05), ring_(1.0, h * .30), ring_(.93, h * .74, h * .05), ring_(.40, h * .93, h * .02)]; tip = V((r * .10, r * .06, h)); e = .010
    for u in range(3):
        for i in range(n):
            j = (i + 1) % n; p = [L[u][i], L[u][j], L[u + 1][j], L[u + 1][i]]; d = (p[1] - p[0]).normalized(); nn = (p[1] - p[0]).cross(p[3] - p[0]).normalized(); w = min(e, (p[1] - p[0]).length * .18); s = 1 + q.uniform(-.13, .13) + (.10 if u == 2 else 0); p2 = [p[0] + d * w, p[1] - d * w, p[2] - (p[2] - p[3]).normalized() * w, p[3] + (p[2] - p[3]).normalized() * w]; k.poly(p2, nn, mul(c, s))
            g = L[u][(i + 2) % n]; n2 = (g - p[1]).cross(p[2] - p[1]).normalized(); d2 = (g - p[1]).normalized(); d3 = (L[u + 1][(i + 2) % n] - p[2]).normalized(); k.poly([p2[1], p[1] + d2 * w, p[2] + d3 * w, p2[2]], [nn, n2, n2, nn], mul(c, 1.28)) # the light on every edge
    for i in range(n): j = (i + 1) % n; p = [L[3][i], L[3][j], tip]; k.poly(p, (p[1] - p[0]).cross(p[2] - p[0]).normalized(), mul(c, 1.1 + q.uniform(-.1, .15)))
    k.T.pop(); k.ao = o
def crystals(): # they hum when it rains
    meadow(30, 1.24, 1.47, 26)
    with Fine() as k:
        k.ao = .8
        for x, y, w, d, h, c, s in ((-.45, .45, .92, .80, .58, 'stone2', 3), (.35, .55, .98, .86, .66, 'stone', 6), (0, -.15, .84, .66, .36, 'stone3', 9), (-.8, -.3, .46, .42, .30, 'stone', 14), (.9, -.15, .54, .48, .34, 'stone2', 17), (.95, .75, .48, .46, .32, 'stone3', 22), (-1.0, .35, .34, .32, .22, 'stone3', 25), (.40, -.55, .26, .24, .15, 'stone2', 28), (-.35, -.62, .20, .18, .11, 'stone', 31)): k.rock(x, y, w, d, h, c, .028, s)
        for x, y, h, r, m, a, b in ((0.0, .25, 1.5, .17, 'shineblue', -.05, .05), (.28, .2, 1.05, .13, 'crystal', .1, .32), (-.28, .18, 1.15, .14, 'shineblue', .08, -.3), (.05, -.02, .72, .11, 'crystal2', .45, .1), (-.2, .55, .8, .12, 'crystal', -.4, -.15), (.3, .6, .9, .12, 'shineblue', -.35, .25), (-.7, -.15, .5, .08, 'crystal2', .1, -.4), (.82, 0, .55, .09, 'shineblue', .1, .35), (-.65, .6, .5, .08, 'shineblue', -.3, -.4)):
            crystal(k, x, y, h, r, m, a, b); q = B(int(h * 100)); [crystal(k, x + cos(t) * r * 1.35, y + sin(t) * r * 1.35, h * q.uniform(.30, .52), r * q.uniform(.34, .5), ('shineblue', 'crystal', 'crystal2')[j % 3], a - sin(t) * .5, b + cos(t) * .5) for j, t in enumerate((.5, 2.2, 3.7, 5.3))]
        k.body([('e', (-.62, .42, .54), (.17, .15, .04), 'mosscol'), ('e', (-.52, .62, .50), (.15, .13, .05), 'mosscol')], .018, 5, 360); k.body([('e', (.60, .68, .60), (.17, .16, .045), 'mosscol'), ('e', (.72, .55, .52), (.12, .14, .06), 'mosscol')], .018, 5, 360)
        for i, a in enumerate((3.6, 4.2, 4.9, 5.6)): x, y = P(a, 1.12); k.rock(x, y, .14, .12, .09, 'stone', .010, i); i % 2 and crystal(k, x + .09, y - .03, .13, .028, 'shineblue', .2, .3)
        k.pipe([(.60, -.80, .02), (.66, -.78, .36)], .012, 'wood', 7); k.pipe([(.54, -.80, .335), (.60, -.79, .365), (.66, -.78, .37), (.73, -.77, .355), (.79, -.76, .315)], [.003, .013, .017, .013, .003], 'iron2', 7); k.box(-.62, -.34, -1.10, -.92, .055, .16, 'wood2', .008); k.box(-.60, -.36, -1.08, -.94, .15, .163, 'timber2', .002); [ornament.wheel(k, x, -1.12, .055, .055, 'iron2', 6, 1, .018, 'iron') for x in (-.57, -.39)]; [ornament.wheel(k, x, -.90, .055, .055, 'iron2', 6, 1, .018, 'iron') for x in (-.57, -.39)]; [crystal(k, x, y, h, .024, m, a, b) for x, y, h, m, a, b in ((-.55, -1.02, .22, 'shineblue', .3, .4), (-.47, -1.0, .24, 'crystal', -.2, 0), (-.41, -1.03, .22, 'crystal2', .2, -.5))] # a small wagon and a pick
    lantern(-1.0, -.8); barrel(1.1, -.7, 'stone3', .8)
def giant(awake=False): # asleep on his back, a hundred years by now
    meadow(33, 1.26, 1.47, 28); s2, s1, s3 = 'stonew2', 'stonew', 'stone3'
    with Fine() as k:
        k.ao = .8
        A = [('e', (0, .35, .27), (.66, .60, .43), s2), ('e', (0, .62, .30), (.56, .36, .36), s1), ('e', (0, -.02, .25), (.50, .34, .30), s2), ('e', (0, 1.08, .32), (.36, .31, .30), s1), ('e', (0, 1.02, .24), (.30, .30, .22), s1), ('e', (0, .98, .50), (.13, .075, .07), s1), ('t', [(0, 1.10, .58), (0, 1.02, .66), (0, .975, .60)], [.055, .062, .075], s2)]
        for s in (-1, 1): A += [('t', [(s * .54, .62, .34), (s * .78, .34, .22), (s * .80, .06, .17), (s * .86, -.10, .15)], [.19, .155, .130, .115], s1), ('e', (s * .88, -.16, .13), (.13, .15, .10), s2), ('t', [(s * .24, -.02, .25), (s * .34, -.38, .26), (s * .32, -.72, .20)], [.235, .190, .150], s1), ('e', (s * .33, -.86, .20), (.155, .13, .21), s2), ('t', [(s * .33, -.88, .30), (s * .33, -.90, .40)], [.130, .095], s2), ('e', (s * .17, 1.06, .60), (.085, .050, .035), s2), ('e', (s * .35, 1.08, .32), (.065, .09, .10), s1)] + [('t', [(s * .33 + (i - 1.5) * .080, -.90, .40), (s * .33 + (i - 1.5) * .092, -.95, .505 - .022 * i * s)], [.040, .047], s1) for i in range(4)] + [('t', [(s * .88 + (i - 1) * .085, -.24, .13), (s * .88 + (i - 1) * .110, -.37, .09), (s * .88 + (i - 1) * .118, -.45, .045)], [.046, .042, .036], s2) for i in range(3)] + [('t', [(s * .78, -.12, .14), (s * .70, -.22, .09), (s * .69, -.28, .05)], [.050, .042, .034], s2)]
        k.body(A, .018, 4, 11000)
        k.body([('e', (0, .36, .655), (.42, .34, .06), 'mosscol'), ('e', (.18, .16, .60), (.24, .20, .07), 'mosscol'), ('e', (-.22, .52, .62), (.26, .22, .08), 'mosscol'), ('e', (.30, .50, .57), (.20, .22, .09), 'mosscol'), ('e', (-.36, .28, .52), (.18, .20, .10), 'mosscol')], .024, 5, 1300) # a coat of moss
        k.body([('e', (cos(a) * .32, 1.12 + sin(a) * .25, z), (.13, .12, .11), 'mosscol') for a, z in ((.0, .28), (.5, .36), (1.05, .42), (1.57, .44), (2.1, .42), (2.64, .36), (3.14, .28), (1.57, .26), (.8, .24), (2.3, .24))], .024, 5, 1200); [k.body([('e', (s * .56, .66, .50), (.15, .13, .05), 'mosscol'), ('e', (s * .66, .54, .43), (.10, .12, .06), 'mosscol')], .020, 5, 220) for s in (-1, 1)]
        for s in (-1, 1):
            k.body([('e', (s * .15, 1.055, .652), (.082, .042, .026), 'mosscol'), ('e', (s * .20, 1.06, .640), (.045, .035, .026), 'mosscol')], .012, 4, 160)
            if awake: k.ball(s * .150, .995, .585, .046, 'white', 14); k.ball(s * .146, .966, .612, .026, 'hair3', 11); k.ball(s * .146 + .009, .952, .630, .008, 'white', 6)
            else: k.pipe([(s * .15 + cos(t) * .060, .972 + .008 * abs(cos(t)), .590 - sin(t) * .018) for t in [pi * i / 7 for i in range(8)]], .0085, 'stone2', 6)
        L = [(x, .905 + x * x * .9, .455 + (x * x * 3.2 if awake else .010 * cos(x * 20))) for x in [-.13 + .26 * i / 9 for i in range(10)]]; k.pipe(L, [.004] + [.0125] * 8 + [.004], 'stone2', 6)
        if awake: [k.ball(s * .215, .945, .50, .040, 'rose', 10, .5) for s in (-1, 1)]
        for x, y, z in ((-.18, .42, .705), (0, .55, .70), (-.10, .20, .66), (.12, .30, .70), (.36, .36, .60), (-.40, .60, .58), (.22, .05, .56), (-.05, .40, .715)): blades(k, 0, 0, 0); [(k.pipe([(x + dx, y + dy, z - .04), (x + dx, y + dy, z + h)], .0024, 'stem', 4, False), k.flower_(V((x + dx, y + dy, z + h)), .022, c, dx * 90)) for dx, dy, h, c in ((0, 0, .055, 'daisy'), (.035, .02, .035, 'yellow'), (-.02, .035, .045, 'daisy'))]
        [(k.pipe([(1.0 * s * .5, y, z), (1.0 * s * .5 + .01, y - .005, z + .015)], .006, 'stone2', 4)) for s, y, z in ()]
        for i in range(12): a = 2 * pi * i / 12 + .2; x, y = cos(a) * 1.02, .1 + sin(a) * 1.1; blades(k, x, y, 7, .11, .05)
        ivy(k, [(V((-.62 - .10 * t, .02 + .1 * t, .36 - .3 * t)), V((-1, -.4, .5)).normalized()) for t in (0, .5, 1)], .05, 10)
        k.leafy((-.34, 1.10, .50), .05, 12); [k.pipe([(-.40 + .055 * cos(a), 1.20 + .055 * sin(a), .455), (-.40 + .075 * cos(a), 1.20 + .075 * sin(a), .49)], .006, 'timber2', 4) for a in [i * .7 for i in range(9)]]; k.lathe(-.40, 1.20, [(.0, .44), (.055, .45), (.075, .475), (.070, .49), (.045, .465), (.0, .46)], 'timber', 14); [k.ball(-.40 + .022 * cos(a), 1.20 + .022 * sin(a), .478, .018, 'linen', 9, 1.2) for a in (0, 2.1, 4.2)] # a nest in his hair
    grown('oak_c', .27, .40, .64, .50, 1.0, False, 500, .5); fern_at(-1.12, .75, 1.2); fern_at(1.1, .55, 1.0)
def air(): # everything that sways in the wind
    n0 = len(CUR); ornament.balloon(); scaled(n0, 2.28)
    with Fine() as k:
        k.ao = .3
        for a in (.6, 2.2, 3.9, 5.4): e = E(a); k.pipe([e * .27 + Z * .36, e * .60 + Z * .20, e * .92 + Z * .09, e * 1.1 + Z * .055], .0085, 'rope', 6, False)
def balloon(): # tied down, for now
    meadow(36, 1.2, 1.46, 28)
    with Fine() as k:
        k.ao = .7; q = B(8); disc(k, 0, 0, .004, .50, 'soil', 26) if False else None
        for i in range(8): x0 = -.36 + i * .09; k.box(x0 + .003, x0 + .087, -.36 + .02 * (i % 2), .36 - .02 * ((i + 1) % 2), 0, .030, tint(('wood', 'wood2')[i % 2], .025), .006) # a wooden floor to land on
        for a in (.6, 2.2, 3.9, 5.4): x, y = P(a, 1.1); k.pipe([(x + cos(a) * .05, y + sin(a) * .05, .15), (x, y, .05), (x - cos(a) * .03, y - sin(a) * .03, -.02)], [.024, .021, .012], 'oakm', 7); [k.ring_(0) for _ in ()]; k.lathe(x + cos(a) * .012, y + sin(a) * .012, [(.026, .052), (.034, .060), (.026, .070)], 'rope', 9); blades(k, x + .05, y - .05, 6, .08)
        k.pipe([(.92, .72, 0), (.92, .72, .95)], [.020, .012], 'oakm', 8); n = 8
        for i in range(5): # the wind sock
            r0, r1 = .068 - .008 * i, .068 - .008 * (i + 1); p0, p1 = V((.93 + i * .075, .72, .90 - .012 * i * i)), V((.93 + (i + 1) * .075, .72, .90 - .012 * (i + 1) ** 2)); k.pipe([p0, p1], [r0, r1], Q(col(('heart', 'linen')[i % 2]), 'cloth1'), 12, False)
        k.pipe([(.93, .72 + .069 * cos(t), .90 + .069 * sin(t)) for t in [2 * pi * i / 14 for i in range(15)]], .005, 'iron', 5, False)
        for x, y, s in ((-.52, -.60, 1.0), (-.36, -.72, .9), (-.60, -.78, .85)): props.sack(x, y, .8 * s) if False else None
        for i in range(5): t = q.uniform(0, 6); x, y = -.75 + .13 * (i % 3), -.62 - .11 * (i // 3); k.body([('e', (x, y, .055), (.055, .052, .062), 'sack'), ('t', [(x, y, .10), (x, y, .135)], [.018, .015], 'sack2')], .012, 3, 240); k.lathe(x, y, [(.021, .108), (.025, .114), (.021, .120)], 'rope', 9)
        k.box(.40, .62, .78, .80, 0, .0, 'wood', 0) if False else None; k.lathe(-.70, .92, [(.0, .0), (.15, .0), (.15, .045), (.14, .055), (.11, .055), (.11, .10), (.10, .11), (.0, .11)], 'rope', 18) # a coil of rope
        for i in range(3): k.box(.50 + i * .10, .60 + i * .10 - .004, -.50, -.22, .0, .075 * (3 - i) - .0, tint('wood2', .02), .006) if False else None
    crate(-.65, .55, 'sack', .4); barrel(.75, .35); lantern(.8, -.7); paving([(.02, -.62), (-.05, -.86), (.06, -1.1), (-.02, -1.34)], 9)
def bird():
    with Fine() as k:
        k.ao = .2; k.body([('e', (0, .005, 0), (.034, .062, .034), 'white'), ('e', (0, -.055, .018), (.026, .028, .026), 'white'), ('t', [(0, .05, .0), (0, .105, .006)], [.022, .010], 'stone3')], .007, 4, 420); k.pipe([(0, -.078, .016), (0, -.108, .010)], [.009, .001], 'gold', 6); [k.ball(s * .021, -.066, .026, .005, 'hair3', 6) for s in (-1, 1)]
        for s in (-1, 1): # feathers, not paddles
            for i in range(6): a = -.2 + i * .30; r = (.155, .165, .150, .125, .095, .070)[i]; o = V((s * .022, -.010 + i * .009, .016)); e = V((s * cos(a), sin(a) * .9, .42 * cos(a))).normalized(); w = V((-s * sin(a) * .9, cos(a), 0)).normalized() * .015; k.poly([o - w * .6, o + e * r * .7 - w, o + e * r, o + e * r * .7 + w, o + w * .6], V((0, 0, 1)), tint(('white', 'linen', 'stone3')[i % 3] if i < 3 else 'white', .01))
        [k.poly([(0, .085, .006), (x - .012, .150, .004), (x + .012, .152, .004)], Z, 'stone3') for x in (-.024, 0, .024)]
def bee():
    with Fine() as k:
        k.ao = .1; pr = [(.0, -.030), (.010, -.027), (.017, -.018), (.020, -.006), (.020, .006), (.017, .018), (.010, .027), (.0, .034)]; cs = ['hair3', 'honey', 'honey', 'hair3', 'honey', 'hair3', 'honey']
        for (r0, y0), (r1, y1), c in zip(pr, pr[1:], cs): k.pipe([(0, y0, 0), (0, y1, 0)], [r0, r1], c, 9, False)
        [k.ball(s * .009, -.026, .005, .005, 'white', 5) for s in (-1, 1)]; [k.pipe([(s * .005, -.028, .008), (s * .010, -.040, .016)], .0012, 'hair3', 4) for s in (-1, 1)]
        for s in (-1, 1): [k.poly([(0, y, .016), (s * .020, y - .010, .030), (s * .038, y - .002, .034), (s * .034, y + .012, .032), (s * .016, y + .010, .024)], Z, 'white') for y in (-.004, .010)]
def eglow():
    with Fine() as k: k.ao = .4; lampshroom(k, 0, 0, .42, 'shineteal', .01, 14); lampshroom(k, .12, -.05, .28, 'shineblue', 0, 12); lampshroom(k, -.10, -.07, .25, 'shinerose', 0, 12); blades(k, .05, .05, 6, .07)
ALL = {'find_oak_1': lambda: oak(True), 'find_oak_2': oak, 'oak_swing': swing, 'find_stones_1': stones, 'find_spring_1': lambda: spring(True), 'find_spring_2': spring, 'find_glow_1': glow, 'find_bees_1': bees, 'find_tower_1': tower, 'find_stage_1': stage, 'find_ponies_1': lambda: ponies(False), 'find_ponies_2': ponies, 'find_orchard_1': lambda: orchard(True), 'find_orchard_2': orchard, 'find_crystals_1': crystals, 'find_giant_1': giant, 'find_giant_2': lambda: giant(True), 'find_balloon_1': balloon, 'balloon_air': air, 'bird': bird, 'bee': bee, 'e_glow': eglow, 'e_hive': lambda: hive(0, 0, 1.3)}
ALL.update({f'pony_{i}': (lambda i=i: pony(i)) for i in range(3)})
if __name__ == '__main__': fine.GROUND[0] = not (len(sys.argv) > 4 and set(sys.argv[4].split(',')) <= {'oak_swing', 'balloon_air', 'bird', 'bee'}); fine.make({k: (f, 1, 1) for k, f in ALL.items()})
