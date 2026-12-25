# A small clay kit for Hearthwood: soft blocks, puffy roofs, rounded tiles. One tile of the game is 1 unit.
import bpy, bmesh, math, random
from mathutils import Vector, Matrix, Euler
R = random.Random(7)
def srgb(h): h = h.lstrip('#'); f = lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4; return tuple(f(int(h[i:i+2], 16) / 255) for i in (0, 2, 4)) + (1,)
PAL = dict(cream='#F3E3C6', timber='#A8653A', timber2='#8E5230', stone='#A9A29C', stone2='#8F8A8C', stone3='#C1B8AC', thatch='#E3B75A', thatch2='#D3A248', thatch3='#F0CB72', red='#D9735A', red2='#CB6450', red3='#E58A6C', blue='#6C92C6', blue2='#5E84BA', blue3='#82A6D4', green='#7FA98A', green2='#70997C', green3='#93BB9C', grass='#A2BF70', grass2='#93B262', soil='#8A5E42', soil2='#9B6C4C', leaf='#7FAE5C', leaf2='#6D9E54', pine='#5C9774', pine2='#4E8665', cabbage='#A9CF6A', cabbage2='#8DBB58', door='#8A5230', glow='#FFD27A', sail='#FBF3E2', water='#6DB2D6', pumpkin='#E88B3A', rose='#EE9BAA', path='#CDB692', path2='#BFA582', path3='#D9C5A3', bread='#D08B45', white='#FBF6EA', iron='#6C6A74')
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
def begin(): CUR.clear()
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
def arch(c, w, h, d, m, face='y', bevel=.02):  # a round-topped slab for doors and windows
    n = 9; pts = [(-w / 2, 0), (w / 2, 0)] + [(math.cos(math.pi * i / n) * w / 2, h - w / 2 + math.sin(math.pi * i / n) * w / 2) for i in range(n + 1)]; k = len(pts)
    v = [(x, -d / 2, z) for x, z in pts] + [(x, d / 2, z) for x, z in pts]; f = [tuple(range(k)), tuple(reversed(range(k, 2 * k)))] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)]
    return put(mesh(v, f), m, c, (0, 0, math.pi / 2 if face == 'x' else 0), bevel)
def door(c, w, h, face='y'):
    out = -1 if face == 'y' else 1; q = lambda a: (c[0], c[1] + out * a, c[2]) if face == 'y' else (c[0] + out * a, c[1], c[2])
    arch(q(.0), w + .09, h + .05, .07, 'timber', face, .025); arch(q(.025), w, h, .06, 'door', face, .015); k = q(.065); ball((k[0] + (w * .28 if face == 'y' else 0), k[1] + (0 if face == 'y' else w * .28), k[2] + h * .45), .018, 'thatch', sub=2)
def window(c, w, h, face='y', box_=True):
    out = 1 if face == 'x' else -1; face = face[0]; q = lambda a, z=0: (c[0], c[1] + out * a, c[2] + z) if face == 'y' else (c[0] + out * a, c[1], c[2] + z)
    arch(q(0, -.02), w + .08, h + .06, .06, 'timber', face, .022); arch(q(.022), w, h, .045, 'glow', face, .012)
    s = (.02, .03, h) if True else 0; box(q(.04, h / 2), (.022, .022, h * .95), 'timber', .008); box(q(.04, h * .48), (w, .022, .022) if face == 'y' else (.022, w, .022), 'timber', .008)
    if box_:
        box(q(.07, -.035), (w + .1, .09, .07) if face == 'y' else (.09, w + .1, .07), 'timber2', .025)
        for i in (-1, 0, 1): k = q(.08, .015); ball((k[0] + (i * w * .36 if face == 'y' else 0), k[1] + (0 if face == 'y' else i * w * .36), k[2]), .034, ('rose', 'white', 'pumpkin')[i + 1], sub=2)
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
                    box(Vector(c) + mid + Vector((x, 0, 0)) + d + n * .06, (w, tl * 1.35, .055), kind + R.choice(['', '', '2', '3']), .024, (ang + (.13 if s < 0 else -.13), R.uniform(-.03, .03), R.uniform(-.03, .03)))
    box(Vector(c) + Vector((0, 0, rise + th * .95)), (LL + .06, .11, .1), 'timber', .035)
def timber(cx, cy, w, d, z0, h, lean=True):  # beams round a box of w by d
    t = .075
    for sx in (-1, 1):
        for sy in (-1, 1): box((cx + sx * w / 2, cy + sy * d / 2, z0 + h / 2), (t, t, h), 'timber', .022)
    for z in (z0 + .03, z0 + h - .02):
        for sy in (-1, 1): box((cx, cy + sy * d / 2, z), (w + t, t * .95, t), 'timber', .022)
        for sx in (-1, 1): box((cx + sx * w / 2, cy, z), (t * .95, d + t, t), 'timber', .022)
def footing(cx, cy, w, d, h=.11):
    for ax, n, L, D in (('x', max(3, round(w / .2)), w, d), ('y', max(3, round(d / .2)), d, w)):
        for s in (-1, 1):
            for i in range(n):
                p = -L / 2 + L / n * (i + .5); c = (cx + p, cy + s * D / 2, h / 2) if ax == 'x' else (cx + s * D / 2, cy + p, h / 2); q = L / n * .97; box(c, (q, .11, h * R.uniform(.9, 1.1)) if ax == 'x' else (.11, q, h * R.uniform(.9, 1.1)), R.choice(['stone', 'stone2', 'stone3']), .03)
def chimney(c, h=.34, w=.15): box((c[0], c[1], c[2] + h / 2), (w, w, h), 'stone', .03, taper=.94); box((c[0], c[1], c[2] + h), (w + .06, w + .06, .07), 'stone2', .025); cyl((c[0], c[1], c[2] + h + .06), .05, .08, 'red2', bevel=.015)
def tuft(x, y): [ball((x + dx, y + dy, .03), .035, 'leaf', (.45, .45, 1.5), (tx, ty, 0), sub=2) for dx, dy, tx, ty in ((0, 0, 0, 0), (.03, .01, .1, .5), (-.03, 0, 0, -.5))]
def pebble(x, y, r=.04): ball((x, y, r * .3), r, R.choice(['stone3', 'path3', 'stone']), (1.2, 1, .7), (0, 0, R.uniform(0, 3)), sub=2)
def lantern(x, y): cyl((x, y, .22), .022, .44, 'timber2', bevel=.006, n=10); box((x + .05, y, .43), (.15, .035, .035), 'timber2', .012); box((x + .1, y, .355), (.065, .065, .085), 'glow', .018); box((x + .1, y, .405), (.085, .085, .025), 'iron', .01)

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
