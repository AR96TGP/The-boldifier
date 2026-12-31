# A small clay kit for Hearthwood: soft blocks, puffy roofs, rounded tiles. One tile of the game is 1 unit.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler
R = random.Random(7); F = random.Random(11) # F only for the fine parts, so the old dice stay the same
def srgb(h): h = h.lstrip('#'); f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4; return tuple(f(int(h[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)
PAL = dict(cream='#F3E3C6', timber='#A8653A', timber2='#8E5230', stone='#A9A29C', stone2='#8F8A8C', stone3='#C1B8AC', thatch='#E3B75A', thatch2='#D3A248', thatch3='#F0CB72', red='#D9735A', red2='#CB6450', red3='#E58A6C', blue='#6C92C6', blue2='#5E84BA', blue3='#82A6D4', green='#7FA98A', green2='#70997C', green3='#93BB9C', grass='#A2BF70', grass2='#93B262', soil='#8A5E42', soil2='#9B6C4C', leaf='#7FAE5C', leaf2='#6D9E54', pine='#5C9774', pine2='#4E8665', cabbage='#A9CF6A', cabbage2='#8DBB58', door='#8A5230', glow='#FFD27A', sail='#FBF3E2', brick='#C98A68', brick2='#B87A5C', leafg='#86B45C', ivy='#7DA957', ivy2='#94BD63', lilac='#B9A2DE', gold='#F0BE4A', water='#6DB2D6', pumpkin='#E88B3A', rose='#EE9BAA', path='#CDB692', path2='#BFA582', path3='#D9C5A3', bread='#D08B45', white='#FBF6EA', iron='#6C6A74')
MATS = {}
def mat(n):
    if n in MATS: return MATS[n]
    m = bpy.data.materials.new(n); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = srgb(PAL[n]); b.inputs['Roughness'].default_value = .62
    m.diffuse_color = srgb(PAL[n])
    if n == 'glow': b.inputs['Emission Color'].default_value = srgb('#FFC45E'); b.inputs['Emission Strength'].default_value = 1.6
    elif n[:5] == 'shine': b.inputs['Emission Color'].default_value = srgb(PAL[n]); b.inputs['Emission Strength'].default_value = .5
    elif n == 'water': b.inputs['Roughness'].default_value = .18
    MATS[n] = m; return m
CUR = []
LIGHT = True
def begin():
    CUR.clear(); old = [m for m in bpy.data.meshes if not m.users]
    if old: bpy.data.batch_remove(old) # thousands of small parts make Blender slow
def put(me, m, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0, seg=3, sub=0):
    seg = 2 if bevel >= .03 else 1
    o = bpy.data.objects.new('p', me); bpy.context.scene.collection.objects.link(o); o.location = loc; o.rotation_euler = rot; me.materials.append(mat(m))
    for p in me.polygons: p.use_smooth = True
    if bevel: x = o.modifiers.new('b', 'BEVEL'); x.width = bevel; x.segments = seg; o['b'] = 1; x.limit_method = 'ANGLE'; x.angle_limit = .6; x.harden_normals = False
    if sub: x = o.modifiers.new('s', 'SUBSURF'); x.levels = x.render_levels = sub
    CUR.append(o); return o
def mesh(v, f): me = bpy.data.meshes.new('m'); me.from_pydata(v, [], f); me.update(); return me
def box(c, s, m, bevel=.03, rot=(0, 0, 0), taper=1.0, wob=0, seg=3):
    x, y, z = (a / 2 for a in s); t = taper
    v = [(-x, -y, -z), (x, -y, -z), (x, y, -z), (-x, y, -z), (-x * t, -y * t, z), (x * t, -y * t, z), (x * t, y * t, z), (-x * t, y * t, z)]
    if wob: v = [tuple(a + R.uniform(-wob, wob) for a in q) for q in v]
    return put(mesh(v, [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), m, c, rot, min(bevel, min(s) * .48), seg)
def cyl(c, r, h, m, r2=None, bevel=.02, n=20, rot=(0, 0, 0)):
    if LIGHT and n == 20: n = 8 if r < .05 else (12 if r < .15 else 18)
    r2 = r if r2 is None else r2; v = [(math.cos(a) * q, math.sin(a) * q, z) for q, z in ((r, -h / 2), (r2, h / 2)) for a in [2 * math.pi * i / n for i in range(n)]]
    return put(mesh(v, [tuple(reversed(range(n))), tuple(range(n, 2 * n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]), m, c, rot, bevel, 3)
def ball(c, r, m, s=(1, 1, 1), rot=(0, 0, 0), lump=0, sub=3):
    if LIGHT: sub = min(sub, 1 if r < .06 else 2)
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=r); k = [Vector((R.uniform(-1, 1), R.uniform(-1, 1), R.uniform(-1, 1))).normalized() for _ in range(9)]
    for v in bm.verts:
        d = v.co.normalized(); v.co *= 1 + lump * (max(d.dot(q) for q in k) - .75); v.co = Vector((v.co.x * s[0], v.co.y * s[1], v.co.z * s[2]))
    me = bpy.data.meshes.new('b'); bm.to_mesh(me); bm.free(); return put(me, m, c, rot)
def prism(c, w, d, h, m, bevel=.02):  # gable wall: triangle in the yz plane, d long in x
    y, x = w / 2, d / 2; return put(mesh([(-x, -y, 0), (-x, y, 0), (-x, 0, h), (x, -y, 0), (x, y, 0), (x, 0, h)], [(0, 2, 1), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)]), m, c, bevel=bevel)
# ---------------------------------------------------------------- the fine parts (0.11): everything small enough to look at up close
def turn(n, x, y, z, a=math.pi / 2):
    M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(a, 4, 'Z')
    for o in CUR[n:]: m = M @ (Matrix.Translation(o.location) @ o.rotation_euler.to_matrix().to_4x4()); o.location = m.to_translation(); o.rotation_euler = m.to_euler()
def beam(c, s, m='timber', rot=(0, 0, 0), e=.014, wob=.0):  # a timber with soft edges along its length only; wob: cut by hand, never quite straight
    k = max(range(3), key=lambda i: s[i]); i, j = [q for q in range(3) if q != k]; a, b, l = s[i] / 2, s[j] / 2, s[k] / 2; e = min(e, a * .6, b * .6); ring = [(a, b - e), (a - e, b), (-a + e, b), (-a, b - e), (-a, -b + e), (-a + e, -b), (a - e, -b), (a, -b + e)]; v = []; n = max(2, min(5, 2 + round(l * 2 / .17))) if wob else 2
    for t in range(n):
        dx, dy, g = (F.uniform(-wob, wob), F.uniform(-wob, wob), 1 + F.uniform(-wob, wob) * 6) if 0 < t < n - 1 else (0, 0, 1)
        for p, q in ring: w = [0, 0, 0]; w[i], w[j], w[k] = p * g + dx + F.uniform(-wob, wob) * .5, q * g + dy + F.uniform(-wob, wob) * .5, -l + 2 * l * t / (n - 1); v.append(tuple(w))
    f = [(t * 8 + q, t * 8 + (q + 1) % 8, t * 8 + 8 + (q + 1) % 8, t * 8 + 8 + q) for t in range(n - 1) for q in range(8)] + [tuple(reversed(range(8))), tuple(range(n * 8 - 8, n * 8))]; f = f if k != 1 else [tuple(reversed(q)) for q in f]
    return put(mesh(v, f), m, c, rot)
def brick(c, s, m, rot=(0, 0, 0), e=.012, wob=.004):  # a stone or a board in a wall: five faces, no bottom, corners never quite the same
    x, y, z = s[0] / 2, s[1] / 2, s[2] / 2; e = min(e, x * .5, y * .5); u = lambda: F.uniform(-wob, wob); v = [(a * x + u(), b * y, -z) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))] + [(a * (x - e) + u(), b * (y - e) + u(), z + u()) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    return put(mesh(v, [(4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]), m, c, rot)
def stones(x0, x1, y, h, m=('stone', 'stone2', 'stone3'), row=.062, d=.05):  # dry stones in rows along a wall that looks to -y
    n = max(1, round(h / row)); q = h / n
    for r in range(n):
        x = x0 - (F.uniform(0, .04) if r % 2 else 0)
        while x < x1 - .02:
            w = F.uniform(.07, .14); a, b = max(x, x0), min(x + w, x1); b = x1 if x1 - b < .035 else b; dd = d + F.uniform(-.008, .012); hh = q * F.uniform(.90, 1.02); brick(((a + b) / 2, y - dd / 2, q * (r + .5)), (b - a - .006, hh, dd), F.choice(m), (math.pi / 2, 0, F.uniform(-.03, .03))); x = b
def leaves(pts, m=('leafg',), r=.03):  # pts: place and which way it looks; every leaf is folded along the middle
    by = {}
    for p, n in pts:
        n = Vector(n).normalized(); t = Vector((F.uniform(-1, 1), F.uniform(-1, 1), -1.1)); t = (t - n * t.dot(n)); t = t.normalized() if t.length > .05 else Vector((1, 0, 0)); s = n.cross(t); q = r * F.uniform(.75, 1.3); p = Vector(p); v, f = by.setdefault(F.choice(m), ([], [])); k = len(v)
        v += [p, p + t * q + s * q * .52 - n * q * .10, p + t * q * 2.1 + n * q * .10, p + t * q - s * q * .52 - n * q * .10, p + t * q + n * q * .22]; f += [(k, k + 1, k + 4), (k + 1, k + 2, k + 4), (k + 2, k + 3, k + 4), (k + 3, k, k + 4)]
    return [put(mesh([tuple(a) for a in v], f), m_) for m_, (v, f) in by.items()]
def ring(c, r, s=(1, 1, 1), n=20):  # places on a ball for leaves, evenly
    o = []
    for i in range(n): z = 1 - (i + .5) / n * 1.7; a = i * 2.4 + F.uniform(-.3, .3); q = math.sqrt(max(0, 1 - z * z)); d = Vector((math.cos(a) * q, math.sin(a) * q, z)); o.append((Vector(c) + Vector((d.x * r * s[0], d.y * r * s[1], d.z * r * s[2])), d + Vector((0, 0, .25))))
    return o
def clump(c, r, m=('leafg', 'ivy2'), s=(1, 1, 1), n=None, leaf=None):  # a small bush: dark inside, leaves all round
    ball(c, r * .88, m[0], s, lump=.15, sub=1); leaves(ring(c, r * .88, s, n or max(14, int(r * 330))), m, leaf or max(.016, r * .30))
def bloom(c, r, m, out=(0, 0, 1)):  # five petals and a heart
    o = Vector(out).normalized(); a = o.orthogonal().normalized(); b = o.cross(a); w = F.uniform(0, 6); v, f = [Vector(c) - o * r * .25], []
    for i in range(5):
        for d, q, h in ((-.30, .85, .18), (.30, .85, .18)): t = w + i * 1.2566 + d; v.append(Vector(c) + (a * math.cos(t) + b * math.sin(t)) * r * q + o * r * h)
        k = 1 + i * 2; f.append((0, k, k + 1))
    put(mesh([tuple(p) for p in v], f), m); ball(Vector(c) + o * r * .06, r * .30, 'gold' if m != 'gold' and 'gold' in PAL else 'white', sub=1)
def shingle(c, s, m, rot, low=1):  # a roof tile with a round lower end; low says which way down is
    x, y, z = s[0] / 2, s[1] / 2, s[2] / 2; e = .010; p = [(-x, -y), (x, -y), (x, y * .62), (x * .62, y * .94), (-x * .62, y * .94), (-x, y * .62)]; k = len(p); g = F.uniform(.93, 1.04)
    v = [(a, b * low * g, -z) for a, b in p] + [((a - math.copysign(e, a)), (b * g - (e if b > 0 else 0)) * low, z) for a, b in p]; f = [tuple(range(k, 2 * k))] + [(i, i + 1, k + i + 1, k + i) for i in range(1, k - 1)] + [(0, 1, k + 1, k)] * 0 + [(k - 1, 0, k, 2 * k - 1)]
    return put(mesh(v, f if low > 0 else [tuple(reversed(q)) for q in f]), m, c, rot)
def ridge(L, z, m, x0=0, y=0, w=.062, axis_caps=True):  # round caps along the top, each one lying over the next
    n = max(2, round(L / .115)); q = L / n
    for i in range(n):
        v = []; r0, r1 = w * F.uniform(.96, 1.05), w * .88; tilt = F.uniform(-.004, .004)
        for x, r in ((-q * .56, r0), (q * .56, r1)): v += [(x, math.cos(a) * r, math.sin(a) * r * .95 - w * .35 + tilt) for a in [math.pi * (-.08 + 1.16 * k / 5) for k in range(6)]]
        put(mesh(v, [(k, k + 1, 7 + k, 6 + k)[::-1] for k in range(5)] + [tuple(range(6)), tuple(reversed(range(6, 12)))]), m if isinstance(m, str) else F.choice(m), (x0 - L / 2 + q * (i + .5), y, z))
def finial(x, y, z, m='timber2'): beam((x, y, z), (.034, .034, .15), m, e=.008); ball((x, y, z + .085), .024, m, (1, 1, 1.25), sub=1)
def peg(x, y, z, r=.010): put(mesh([(math.cos(a) * r, -.004, math.sin(a) * r) for a in [k * 1.2566 for k in range(5)]] + [(0, -.009, 0)], [(k, (k + 1) % 5, 5) for k in range(5)]), 'timber2', (x, y, z))
def arch(c, w, h, d, m, face='y', bevel=.02):  # a round-topped slab for doors and windows
    n = 9; pts = [(-w / 2, 0), (w / 2, 0)] + [(math.cos(math.pi * i / n) * w / 2, h - w / 2 + math.sin(math.pi * i / n) * w / 2) for i in range(n + 1)]; k = len(pts)
    v = [(x, -d / 2, z) for x, z in pts] + [(x, d / 2, z) for x, z in pts]; f = [tuple(range(k)), tuple(reversed(range(k, 2 * k)))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]
    return put(mesh(v, f), m, c, (0, 0, math.pi / 2 if face == 'x' else 0), bevel)
def slab(w, h, y, z, m, d=.05, n=5):  # a round-topped door or window, only the sides you can see
    p = [(-w / 2, 0), (w / 2, 0)] + [(math.cos(math.pi * i / n) * w / 2, h - w / 2 + math.sin(math.pi * i / n) * w / 2) for i in range(n + 1)]; k = len(p); v = [(x, y - d, z + q) for x, q in p] + [(x, y, z + q) for x, q in p]
    o = put(mesh(v, [tuple(range(k))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]), m); [setattr(q, 'use_smooth', False) for q in o.data.polygons]; return o
def frame(w, h, y, z, m, t=.034, d=.05, n=6):  # posts and a bent beam round a door or a window, with a real edge inside
    P = lambda q: [(-w / 2 - q, 0), (-w / 2 - q, h - w / 2)] + [(-math.cos(math.pi * i / n) * (w / 2 + q), h - w / 2 + math.sin(math.pi * i / n) * (w / 2 + q)) for i in range(1, n)] + [(w / 2 + q, h - w / 2), (w / 2 + q, 0)]
    a, b, c_ = P(t), P(t * .5), P(0); k = len(a); v = [(x, y, z + q) for x, q in a] + [(x, y - d * .82, z + q) for x, q in a] + [(x, y - d, z + q) for x, q in b] + [(x, y - d * .82, z + q) for x, q in c_] + [(x, y - d * .2, z + q) for x, q in c_]
    return put(mesh(v, [(r * k + i, (r + 1) * k + i, (r + 1) * k + i + 1, r * k + i + 1)[::-1] for r in range(4) for i in range(k - 1)]), m)
FACE = {'y': 0, 'x': math.pi / 2, 'x-': -math.pi / 2}
def door(c, w, h, face='y'):  # boards, two iron bands, a ring to knock with, a worn step
    n0 = len(CUR); slab(w, h, .0, 0, 'door', .030); frame(w, h, .015, -.01, 'timber', .042, .068)
    for i in range(1, 4): x = -w / 2 + w * i / 4; t = h - w / 2 + math.sqrt(max(0, (w / 2) ** 2 - x * x)); brick((x, -.031, t / 2), (.007, t * .97, .004), 'timber2', (math.pi / 2, 0, 0), .001, 0)
    for q in (.24, .62): brick((-w * .06, -.036, h * q), (w * .80, .020, .010), 'iron', (math.pi / 2, 0, 0), .003, .001); [ball((-w * .36 + i * w * .28, -.042, h * q), .007, 'iron', sub=1) for i in range(3)]
    cyl((w * .30, -.042, h * .42), .021, .008, 'iron', rot=(math.pi / 2, 0, 0), bevel=0, n=8); cyl((w * .30, -.044, h * .42), .012, .009, 'door', rot=(math.pi / 2, 0, 0), bevel=0, n=8); beam((0, -.055, h + .012), (.045, .03, .06), 'timber2', e=.006)
    turn(n0, *c, FACE[face])
def window(c, w, h, face='y', box_=True):  # small panes, a sill on two brackets, and real flowers in the box
    n0 = len(CUR); slab(w, h, .012, 0, 'glow', .030); frame(w, h, .015, -.012, 'timber', .036, .066); t = h - w / 2
    beam((0, -.024, h * .5), (.016, .018, h * .97), 'timber', e=.004); beam((0, -.024, t), (w, .018, .016), 'timber', e=.004); beam((0, -.022, t * .5), (w, .014, .012), 'timber', e=.003)
    beam((0, -.045, -.022), (w + .11, .072, .030), 'timber2', e=.008, wob=.002); [beam((s * w * .38, -.036, -.058), (.026, .046, .050), 'timber2', (.35, 0, 0), .006) for s in (-1, 1)]
    if box_:
        L = w + .07; brick((0, -.104, .012), (L, .056, .012), 'wood2' if 'wood2' in PAL else 'timber', (math.pi / 2, 0, 0), .003, .002); [brick((s * L / 2, -.075, .012), (.056, .056, .010), 'timber2', (math.pi / 2, 0, s * math.pi / 2), .002, 0) for s in (-1, 1)]; beam((0, -.072, .030), (L - .01, .05, .012), 'soil', e=.002)
        k = max(4, round(L / .038)); xs = [-L / 2 + L * (i + .5) / k for i in range(k)]; leaves([((x + F.uniform(-.01, .01), -.085 + F.uniform(-.02, .016), .045 + F.uniform(-.004, .016)), (F.uniform(-.5, .5), -1, F.uniform(.1, .9))) for x in xs for _ in range(3)], ('leafg', 'ivy2'), .017); cs = F.sample(['rose', 'white', 'pumpkin', 'lilac', 'gold'], 2)
        [bloom((x, -.098 + F.uniform(-.016, .012), .062 + F.uniform(-.006, .016)), F.uniform(.019, .024), cs[i % 2], (F.uniform(-.3, .3), -.8, .9)) for i, x in enumerate(xs)]
    turn(n0, *c, FACE[face])
def roof(c, L, W, rise, kind, over=.1, th=.09, cols=None):  # ridge along x, c is the middle at the top of the walls
    a = math.atan2(rise, W / 2); run = math.hypot(W / 2 + over, (W / 2 + over) * math.tan(a)); LL = L + over * 2
    for s in (-1, 1):
        rx = s * -a if s < 0 else -a; ang = a if s < 0 else -a; mid = Vector((0, s * (W / 2 + over) / 2, rise - (W / 2 + over) / 2 * math.tan(a)))
        n = Vector((0, s * math.sin(a), math.cos(a)))
        if kind == 'thatch':
            # straw in three soft layers, each lying on the one below
            for q in range(3):
                u = run * (.5 - (q + .5) / 3); ln = run / 3 + .1; d = Vector((0, s * math.cos(a), -math.sin(a))) * (u + .02)
                box(Vector(c) + mid + d + n * th * (.42 + q * .16), (LL - q * .035, ln, th * 1.5), ('thatch2', 'thatch', 'thatch3')[q], .06, (ang + (.07 if s < 0 else -.07), 0, 0), seg=5)
        else:
            box(Vector(c) + mid + n * .015, (LL - .05, run - .03, .05), kind + '2', .015, (ang, 0, 0)); rows = max(3, round(run / .125)); k = cols or max(3, round(LL / .17)); tw, tl = LL / k, run / rows
            for r in range(rows):
                u = -run / 2 + tl * (r + .5); d = Vector((0, -s * math.cos(a), math.sin(a))) * -u; d = Vector((0, s * math.cos(a), -math.sin(a))) * u
                for j in range(k + (r % 2)):
                    x = -LL / 2 + tw * (j + (.5 if r % 2 == 0 else 0)); w = tw * .97
                    if r % 2 and j in (0, k): w = tw * .5; x += tw * .25 * (1 if j == 0 else -1)
                    shingle(Vector(c) + mid + Vector((x, 0, 0)) + d + n * (.06 + F.uniform(-.004, .006)), (w, tl * 1.42, .042), kind + R.choice(['', '', '2', '3']), (ang + (.13 if s < 0 else -.13), R.uniform(-.03, .03), R.uniform(-.03, .03)), s)
    if kind == 'thatch': beam(Vector(c) + Vector((0, 0, rise + th * 1.05)), (LL + .06, .10, .085), 'timber', e=.026, wob=.004); [beam(Vector(c) + Vector((x, s * .075, rise + th * .72)), (.022, .17, .022), 'timber2', (s * -a, 0, 0), .005) for s in (-1, 1) for x in [-LL / 2 + LL * (i + .5) / 4 for i in range(4)]]
    else:
        k0 = len(CUR); ridge(LL + .03, c[2] + rise + th * .95, (kind + '2', kind + '3'), c[0], c[1])
    for s in (-1, 1): # the ends of the rafters under the eaves
        m_ = max(2, round(L / .17)); [brick(Vector(c) + Vector((-L / 2 + L * (i + .5) / m_, s * (W / 2 + over * .45), -over * .45 * math.tan(a) - .035)), (.034, .11, .04), 'timber2', (-s * a, 0, 0), .003, .001) for i in range(m_)]
    for s in (-1, 1): finial(c[0] + s * (LL / 2 - .02), c[1], c[2] + rise + th * .9)
def timber(cx, cy, w, d, z0, h, lean=True):  # beams round a box of w by d, held by wooden pegs
    t = .075
    for sx in (-1, 1):
        for sy in (-1, 1): beam((cx + sx * w / 2, cy + sy * d / 2, z0 + h / 2), (t, t, h), e=.018, wob=.003)
    for z in (z0 + .03, z0 + h - .02):
        for sy in (-1, 1): beam((cx, cy + sy * d / 2, z), (w + t, t * .95, t), e=.018, wob=.003)
        for sx in (-1, 1): beam((cx + sx * w / 2, cy, z), (t * .95, d + t, t), e=.018, wob=.003)
        for a, L, D in ((0, w, d), (math.pi / 2, d, w), (math.pi, w, d), (-math.pi / 2, d, w)): n0 = len(CUR); [peg(s * L / 2 + o, -D / 2 - t * .49, z + q) for s in (-1, 1) for o, q in ((-.012, .012), (.012, -.012))]; turn(n0, cx, cy, 0, a)
def footing(cx, cy, w, d, h=.11):
    for a, L, D in ((0, w, d), (math.pi / 2, d, w), (math.pi, w, d), (-math.pi / 2, d, w)): n0 = len(CUR); stones(-L / 2 - .045, L / 2 + .045, -D / 2 + .01, h, row=.055, d=.055); turn(n0, cx, cy, 0, a)
def chimney(c, h=.34, w=.15):  # laid stone by stone, a little crooked
    x, y, z = c; box((x, y, z + h / 2 - .02), (w * .9, w * .9, h), 'stone2', 0); n = max(3, round((h + .06) / .058)); q = (h + .06) / n
    for r in range(n):
        g = w * (1.04 - .06 * r / n)
        for k in range(4): n0 = len(CUR); t = g * F.uniform(.36, .64); [brick((a, -g / 2 + .004, 0), (l - .005, q * F.uniform(.88, 1), F.uniform(.028, .038)), F.choice(('stone', 'stone', 'stone2', 'stone3', 'brick')), (math.pi / 2, 0, 0), .009, .003) for a, l in ((-g / 2 + t / 2, t), (t / 2, g - t))]; turn(n0, x, y, z - .06 + q * (r + .5), k * math.pi / 2)
    box((x, y, z + h + .012), (w + .055, w + .055, .036), 'stone3', .012); box((x, y, z + h - .022), (w + .025, w + .025, .03), 'stone2', .008); cyl((x, y, z + h + .068), .042, .09, 'red2', r2=.034, bevel=0, n=10); cyl((x, y, z + h + .108), .046, .018, 'red', bevel=0, n=10); cyl((x, y, z + h + .1185), .030, .004, 'iron', bevel=0, n=10)
def tuft(x, y): leaves([((x + F.uniform(-.03, .03), y + F.uniform(-.03, .03), F.uniform(.05, .09)), (math.cos(a), math.sin(a), .35)) for a in [i * .7 for i in range(9)]], ('leaf', 'leafg'), .026)
def pebble(x, y, r=.04): ball((x, y, r * .3), r, R.choice(['stone3', 'path3', 'stone']), (1.2, 1, .7), (0, 0, R.uniform(0, 3)), sub=2)
def lamp(x, y, z):  # a small iron lantern: glass, four bars, a pointed hat and a hook
    box((x, y, z), (.05, .05, .072), 'glow', .0); [brick((x + a * .027, y + b * .027, z), (.010, .010, .078), 'iron', (0, 0, 0), .002, 0) for a in (-1, 1) for b in (-1, 1)]; cyl((x, y, z - .042), .042, .012, 'iron', bevel=0, n=4, rot=(0, 0, math.pi / 4)); cyl((x, y, z + .055), .052, .034, 'iron', r2=.010, bevel=0, n=4, rot=(0, 0, math.pi / 4)); cyl((x, y, z + .083), .006, .03, 'iron', bevel=0, n=5)
def lantern(x, y): cyl((x, y, .22), .022, .44, 'timber2', bevel=.006, n=10); box((x + .05, y, .43), (.15, .035, .035), 'timber2', .012); lamp(x + .1, y, .355)

# ---------------------------------------------------------------- buildings, each standing on z = 0 around (0, 0)
def cottage(roofk='thatch'):
    footing(0, 0, .72, .62); box((0, 0, .34), (.7, .6, .5), 'cream', .03); timber(0, 0, .7, .6, .1, .5); prism((0, 0, .58), .6, .7, .29, 'cream'); roof((0, 0, .58), .7, .6, .29, roofk, .07); window((-.36, 0, .27), .15, .17, 'x-'); box((-.375, 0, .66), (.05, .06, .24), 'timber', .018); door((-.14, -.31, .1), .17, .29); window((.17, -.31, .24), .13, .16); window((.36, 0, .24), .14, .16, 'x'); chimney((.17, .13, .74)); box((.375, 0, .66), (.05, .06, .24), 'timber', .018); tuft(.43, -.36); pebble(-.4, -.37)
def house(roofk='blue'):
    footing(0, 0, .8, .74); box((0, 0, .32), (.78, .72, .46), 'cream', .03); timber(0, 0, .78, .72, .1, .46); box((0, 0, .74), (.84, .78, .4), 'cream', .03); timber(0, 0, .84, .78, .55, .4); prism((0, 0, .94), .78, .84, .38, 'cream'); roof((0, 0, .94), .84, .78, .38, roofk, .07); [window((-.43, 0, z), .16, .17, 'x-') for z in (.26, .68)]
    door((-.17, -.37, .1), .19, .32); window((.18, -.37, .26), .15, .17); window((.4, .02, .26), .15, .17, 'x'); window((-.2, -.4, .68), .14, .17); window((.2, -.4, .68), .14, .17); window((.43, .0, .68), .16, .17, 'x'); chimney((-.2, .16, 1.14), .3); arch((.44, 0, 1.0), .12, .15, .05, 'glow', 'x', .015); tuft(-.44, -.44)
def bakery():
    footing(0, 0, .8, .7); box((0, 0, .37), (.78, .68, .56), 'cream', .03); timber(0, 0, .78, .68, .1, .56); prism((0, 0, .64), .68, .78, .33, 'cream'); roof((0, 0, .64), .78, .68, .33, 'red', .06); door((-.2, -.35, .1), .17, .3); chimney((-.12, .14, .82), .42, .2)
    window((.4, .02, .26), .16, .17, 'x', False); arch((.14, -.345, .22), .3, .24, .05, 'timber', 'y', .02); arch((.14, -.36, .24), .25, .19, .05, 'glow', 'y', .012)
    box((.14, -.43, .2), (.38, .16, .045), 'timber2', .018)
    for i in range(3): ball((.03 + i * .11, -.44, .245), .045, 'bread', (1, 1.35, .75), sub=2)
    for i in range(6): box((-.03 + i * .068, -.45, .5), (.066, .24, .03), ('red', 'white')[i % 2], .012, (.45, 0, 0))
    cyl((.52, -.28, .1), .07, .2, 'timber', r2=.06, bevel=.02); ball((.52, -.28, .2), .06, 'white', (1, 1, .6), sub=2); box((.4, .0, .76), (.04, .22, .14), 'timber', .02); ball((.43, 0, .76), .055, 'bread', (.5, 1.3, .9), sub=2)
def windmill():
    n = 9
    for i in range(n): a = 2 * math.pi * i / n; box((math.cos(a) * .37, math.sin(a) * .37, .07), (.13, .25, .14), R.choice(['stone', 'stone2', 'stone3']), .035, (0, 0, a))
    cyl((0, 0, .58), .36, .98, 'cream', r2=.25, bevel=.03, n=28); [cyl((0, 0, z), r, .05, 'timber', bevel=.018, n=28) for z, r in ((.55, .325), (1.06, .27))]
    cyl((0, 0, 1.24), .34, .36, 'red', r2=.06, bevel=.05, n=28); ball((0, 0, 1.45), .055, 'thatch', sub=2)
    door((0, -.345, .1), .18, .31); c = Vector((.3, 0, 1.0)); cyl(c - Vector((.03, 0, 0)), .045, .22, 'timber2', rot=(0, math.pi / 2, 0)); ball(c + Vector((.1, 0, 0)), .06, 'timber', sub=2)
    for k in range(4):
        a = .45 + k * math.pi / 2; d = Vector((0, math.cos(a), math.sin(a))); s = Vector((0, -math.sin(a), math.cos(a))); box(c + Vector((.1, 0, 0)) + d * .36, (.035, .72, .04), 'timber', .012, (a, 0, 0)); box(c + Vector((.095, 0, 0)) + d * .42 + s * .085, (.025, .52, .15), 'sail', .012, (a, 0, 0))
        for q in (.24, .42, .6): box(c + Vector((.112, 0, 0)) + d * q + s * .085, (.018, .02, .15), 'timber2', .006, (a, 0, 0))
    box((-.42, -.32, .09), (.17, .14, .18), 'white', .06); box((-.27, -.42, .08), (.16, .13, .16), 'white', .06, (0, 0, .4))
def farm():  # 2 by 2
    box((0, 0, .02), (1.84, 1.84, .1), 'soil', .045)
    for r in range(5):
        y = -.72 + r * .36; box((-.05 if r < 3 else .28, y, .085), (1.6 if r < 3 else .95, .2, .09), 'soil2', .045)
        for j in range(7 if r < 3 else 4):
            x = -.75 + j * .235 if r < 3 else -.08 + j * .235
            if r % 2 == 0:
                ball((x, y, .165), .085, 'cabbage', (1, 1, .8), lump=.25)
                for a in range(4): q = a * 1.57 + r; ball((x + math.cos(q) * .055, y + math.sin(q) * .055, .145), .07, 'cabbage2', (1, .7, .7), (0, 0, q), sub=2)
            else: ball((x, y, .165), .072, 'pumpkin', (1.1, 1.1, .82), lump=.3); cyl((x, y, .235), .013, .05, 'leaf2', bevel=.004, n=8)
    X, Y = -.52, .5; box((X, Y, .26), (.46, .5, .44), 'timber', .03); prism((X, Y, .46), .5, .46, .24, 'timber'); roof((X, Y, .46), .46, .5, .24, 'thatch', .07, .07); door((X + .235, Y - .05, .06), .17, .27, 'x')
    for s in (-1, 1):
        for i in range(8):
            for ax in (0, 1):
                p = -.91 + i * .26; c = (p, s * .93, .13) if ax == 0 else (s * .93, p, .13)
                if ax == 0 and s < 0 and i in (3, 4): continue
                box(c, (.06, .055, .26), 'timber', .024)
        box((s * .93, 0, .16), (.035, 1.8, .045), 'timber2', .014); 
        if s > 0: box((0, .93, .16), (1.8, .035, .045), 'timber2', .014)
        else: box((-.56, -.93, .16), (.72, .035, .045), 'timber2', .014); box((.56, -.93, .16), (.72, .035, .045), 'timber2', .014)
def well():
    for z, n in ((.07, 9), (.19, 9)):
        for i in range(n): a = 2 * math.pi * (i + (z > .1) * .5) / n; box((math.cos(a) * .2, math.sin(a) * .2, z), (.09, .15, .125), R.choice(['stone', 'stone2', 'stone3']), .032, (0, 0, a))
    cyl((0, 0, .2), .17, .03, 'water', bevel=.002)
    for s in (-1, 1): box((s * .21, 0, .38), (.055, .06, .42), 'timber', .02)
    cyl((0, 0, .48), .026, .42, 'timber2', rot=(0, math.pi / 2, 0), n=12); cyl((.0, 0, .36), .05, .08, 'timber', r2=.058, bevel=.012, n=14); roof((0, 0, .56), .4, .34, .17, 'blue', .05, .05, 4)
def oak(s=1.0):
    cyl((0, 0, .16 * s), .075 * s, .36 * s, 'timber2', r2=.055 * s, bevel=.02)
    for x, y, z, r, m in ((0, 0, .56, .3, 'leaf'), (.19, -.1, .46, .19, 'leaf'), (-.19, .05, .47, .2, 'leaf2'), (.05, .18, .5, .19, 'leaf2'), (-.06, -.17, .44, .17, 'leaf')): ball((x * s, y * s, z * s), r * s, m, lump=.22)
def pine(s=1.0):
    cyl((0, 0, .08 * s), .055 * s, .2 * s, 'timber2', bevel=.015)
    for z, r, h in ((.27, .27, .3), (.47, .21, .28), (.66, .14, .27)): cyl((0, 0, z * s), r * s, h * s, 'pine', r2=.025 * s, bevel=.05 * s, n=18)
def join(name):
    dg = bpy.context.evaluated_depsgraph_get(); bm_o = []
    for o in CUR:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(q); bm_o.append(q)
    for o in list(CUR): bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in bm_o]; bpy.context.view_layer.objects.active = bm_o[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name; CUR.clear(); return o
MAKERS = dict(cottage=cottage, cottage_red=lambda: cottage('red'), cottage_green=lambda: cottage('green'), house=house, house_red=lambda: house('red'), bakery=bakery, windmill=windmill, farm=farm, well=well, oak=oak, pine=pine, lantern=lambda: lantern(0, 0))
def make(n):
    begin(); MAKERS[n](); bpy.context.view_layer.update(); return join(n)
