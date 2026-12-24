# Plants and stones sculpted in one piece: simple shapes are melted together with a voxel remesh, smoothed like wet clay, then made light again
import sys; sys.path.insert(0, '.'); from kit import *; import kit; kit.LIGHT = False
PAL.update(leaf='#86B45C', leaf2='#6FA04F', pine='#5C9A78', pine2='#4B8768', birchleaf='#B9C968', birchleaf2='#9DB455', blossom='#F2B4C0', blossom2='#E699AC', bark='#8E5A3C', bark2='#A56E48', birch='#EFE8DA', birchmark='#7E766F', wood='#E6BE7E', rock='#ABA6A6', rock2='#98949A', rock3='#C0B9B2', mosscol='#8FB35F', berry='#D8504E', lily='#79B765', reed='#8DAF5B', reedtop='#8A5B3C', shroom='#D9604C', yellow='#F4CB5C', lilac='#B9A2DE', fernc='#93C265')
R = kit.R
def melt(m, voxel=.022, smooth=6, tris=900, lump=0):  # everything placed since the last melt becomes one soft piece
    dg = bpy.context.evaluated_depsgraph_get(); new = [o for o in CUR if not o.get('done')]; L = []
    for o in new: me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); q = bpy.data.objects.new('q', me); bpy.context.scene.collection.objects.link(q); L.append(q)
    for o in new: CUR.remove(o); bpy.data.objects.remove(o)
    bpy.ops.object.select_all(action='DESELECT'); [q.select_set(True) for q in L]; bpy.context.view_layer.objects.active = L[0]
    if len(L) > 1: bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; x = o.modifiers.new('r', 'REMESH'); x.mode = 'VOXEL'; x.voxel_size = voxel; x.use_smooth_shade = True; x = o.modifiers.new('s', 'SMOOTH'); x.factor = .55; x.iterations = smooth
    if lump: t = bpy.data.textures.new('n', 'CLOUDS'); t.noise_scale = .16; x = o.modifiers.new('d', 'DISPLACE'); x.texture = t; x.strength = lump; x.mid_level = .5; x.texture_coords = 'GLOBAL'
    x = o.modifiers.new('t', 'TRIANGULATE'); x = o.modifiers.new('dec', 'DECIMATE'); dg = bpy.context.evaluated_depsgraph_get(); n = len(o.evaluated_get(dg).data.polygons); x.ratio = min(1, tris / max(1, n)); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    me.materials.clear(); me.materials.append(mat(m)); [setattr(p, 'material_index', 0) or setattr(p, 'use_smooth', True) for p in me.polygons]; o = bpy.data.objects.new('m', me); bpy.context.scene.collection.objects.link(o); o['done'] = 1; CUR.append(o); return o
def limb(a, b, r0, r1): a, b = Vector(a), Vector(b); d = b - a; o = cyl((a + b) / 2, r0, d.length, 'bark', r2=r1, bevel=0, n=12); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); return o
def trunk(h, r0, r1, lean=(0, 0), roots=5, forks=()):
    limb((0, 0, -.05), (lean[0], lean[1], h), r0, r1); ball((0, 0, .02), r0 * 1.25, 'bark', (1, 1, .8), sub=2)
    for i in range(roots): a = i * 6.283 / roots + R.uniform(-.3, .3); limb((math.cos(a) * r0 * .4, math.sin(a) * r0 * .4, .075), (math.cos(a) * r0 * 2.5, math.sin(a) * r0 * 2.5, -.03), r0 * .5, r0 * .22)
    for x, y, z0, z1 in forks: limb((lean[0] * z0 / h, lean[1] * z0 / h, z0), (x, y, z1), r1 * .8, r1 * .45)
def crown(parts, m, voxel=.03, lump=.03, tris=1000, smooth=5): [ball(p[:3], p[3], m, p[4] if len(p) > 4 else (1, 1, 1), sub=3) for p in parts]; return melt(m, voxel, smooth, tris, lump)
def clumps(L, n):  # small tufts of leaves that sit on the big shapes, so the crown has a lively outline
    out = []
    while len(out) < n:
        p = L[R.randrange(len(L))]; d = Vector((R.gauss(0, 1), R.gauss(0, 1), R.gauss(.25, 1))).normalized(); c = Vector(p[:3]) + d * p[3] * .86
        if all((c - Vector(q[:3])).length > q[3] * .8 for q in L) and all((c - Vector(q[:3])).length > .1 for q in out): out.append((*c, R.uniform(.09, .125)))
        elif R.random() < .02: n -= 1
    return out
def oak(k):
    A = [dict(l=(.03, -.02), a=[(0, 0, .62, .24), (.2, -.08, .52, .17), (-.05, .14, .56, .2), (.06, -.16, .47, .13)], b=[(-.2, -.02, .5, .18), (.02, .02, .78, .15), (.2, .13, .45, .13)]), dict(l=(-.05, .02), a=[(-.06, 0, .66, .22), (.16, .04, .6, .2), (-.18, .1, .5, .16)], b=[(.02, -.17, .5, .15), (-.24, -.08, .46, .13), (.05, .05, .84, .14)]), dict(l=(.05, .04), a=[(.03, .02, .55, .27, (1.15, 1.05, .85)), (-.2, -.05, .5, .18)], b=[(.24, .02, .47, .16), (.05, -.2, .46, .13), (-.08, .08, .72, .17)])][k]
    trunk(.42, .062, .042, A['l'], 5, [(.16, -.05, .25, .46), (-.15, .02, .22, .44)]); melt('bark', .016, 5, 260); L = A['a'] + A['b']; crown(L + clumps(L, 5), 'leaf', .018, 0, 1000, 3)
def pine(k):
    trunk(.26, .05, .04, (0, 0), 4); melt('bark', .016, 4, 240); H = ((.13, .3, .3), (.31, .245, .28), (.48, .185, .26), (.64, .12, .27)) if k == 0 else ((.12, .25, .34), (.33, .215, .32), (.53, .165, .3), (.71, .115, .3), (.87, .07, .2))
    for i, (z, q, h) in enumerate(H):  # skirts with a wavy hem that hangs a little
        n, v, f = 21, [], []; ph = R.uniform(0, 6); prof = ((.0, 1.0), (.03, 1.04), (.12, .93), (.35, .66), (.62, .37), (.85, .14), (1.0, .0)); ox, oy = R.uniform(-.012, .012), R.uniform(-.012, .012)
        for zz, rr in prof:
            for j in range(n): a = 6.283 * j / n; w = 1 + (.085 * math.sin(7 * a + ph) + .04 * math.sin(3 * a + ph * 2)) * (1 - zz); drop = -.045 * (1 - zz) ** 3 * (.5 + .5 * math.sin(7 * a + ph)); v.append((math.cos(a) * q * rr * w + ox, math.sin(a) * q * rr * w + oy, z + zz * h + drop))
        for s in range(len(prof) - 1): f += [(s * n + j, s * n + (j + 1) % n, (s + 1) * n + (j + 1) % n, (s + 1) * n + j) for j in range(n)]
        v.append((ox, oy, z + .07)); f += [((j + 1) % n, j, len(v) - 1) for j in range(n)]; o = put(mesh(v, f), ('pine2', 'pine')[i % 2]); o['done'] = 1
def birch():
    limb((0, 0, -.05), (.03, 0, .4), .04, .034); limb((.03, 0, .38), (.01, .02, .78), .034, .02); limb((.03, 0, .42), (.13, -.03, .62), .02, .012); melt('birch', .014, 3, 300); [setattr(box((.03 * z / .4 + .031 * math.cos(a), .031 * math.sin(a), z), (.024, .034, .013), 'birchmark', .005, (0, 0, a)), 'name', 'k') for a, z in ((-1, .16), (-.2, .27), (-.6, .39), (-1.5, .33), (.3, .5))]; [o.__setitem__('done', 1) for o in CUR]
    L = [(.02, 0, .84, .17, (1, 1, 1.25)), (.13, -.05, .66, .13), (-.1, .04, .7, .14), (-.03, -.11, .6, .1), (.03, .03, 1.0, .1), (.14, .07, .78, .1)]; crown(L + clumps(L, 3), 'birchleaf', .017, 0, 700, 3)
def blossom():
    trunk(.3, .055, .038, (.03, 0), 5, [(.18, -.05, .2, .42), (-.17, .03, .18, .42), (.03, .13, .22, .42)]); melt('bark', .016, 4, 420); L = [(.02, 0, .56, .2), (.21, -.06, .47, .15), (-.19, .04, .48, .16), (.04, -.17, .43, .12), (.02, .17, .5, .14), (-.06, .02, .7, .12)]; crown(L + clumps(L, 5), 'blossom', .018, 0, 900, 3)
def bush(k): crown([(0, 0, .1, .15, (1.1, 1, .9)), (.14, -.03, .08, .11), (-.13, .02, .07, .11), (.02, .12, .08, .1)] if k else [(0, 0, .11, .13), (-.1, -.05, .07, .1), (.09, .06, .09, .1)], ('leaf', 'leaf2')[k], .02, .03, 520); [ball((.15 * math.cos(a), -.03 + .13 * math.sin(a), .12 + .05 * math.sin(a * 2.3)), .019, 'berry', sub=1) for a in (3.4, 4.0, 4.6, 5.2, 5.8, .1)] if k else None; [o.__setitem__('done', 1) for o in CUR]
def rock(k):
    S = [[(0, 0, .1, .19, (1.15, .95, .85)), (.09, .05, .16, .13, (1, 1, 1.1)), (-.13, -.05, .05, .12, (1.1, 1, .8))], [(0, 0, .12, .16, (.9, .85, 1.35)), (.1, -.05, .06, .13, (1.1, 1, .8))], [(0, 0, .05, .2, (1.3, 1, .6)), (.13, .03, .07, .12, (1, 1, .9)), (-.08, .04, .1, .1)]][k]
    for x, y, z, q, s in [(*p, (1, 1, 1))[:5] for p in S]: box((x, y, z), (q * 1.55 * s[0], q * 1.55 * s[1], q * 1.5 * s[2]), 'rock', q * .3, (R.uniform(-.25, .25), R.uniform(-.25, .25), R.uniform(0, 3)), .74, q * .16, 3)
    melt(('rock', 'rock2', 'rock3')[k], .02, 9, 420, .025)
    if k != 1: x = ball((.0, .04, .2 if k == 0 else .115), .1, 'mosscol', (1.2, .9, .28), lump=.3); melt('mosscol', .016, 4, 160)
def stone(k): q = (.1, .085, .075)[k]; box((0, 0, q * .25), (q * (1.7, 1.3, 2.1)[k], q * 1.35, q * (1, 1.3, .8)[k]), 'rock', q * .4, (.1, -.1, k), .72, q * .22, 3); melt(('rock3', 'rock', 'rock2')[k], .014, 8, 130, .012)
def blade(x, y, h, lean, ang, m, w=.011, n=4):
    v, f = [], []
    for i in range(n + 1): t = i / n; q = w * (1 - t) ** .7; cx = x + math.cos(ang) * lean * t * t; cy = y + math.sin(ang) * lean * t * t; z = h * t * (1 - .12 * t * lean / max(h, .01)); px, py = -math.sin(ang) * q, math.cos(ang) * q; v += [(cx - px, cy - py, z - .01), (cx + px, cy + py, z - .01)]
    for i in range(n): f.append((2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2))
    return put(mesh(v, f), m)
def tuft2(): [blade(R.uniform(-.03, .03), R.uniform(-.03, .03), R.uniform(.055, .11), R.uniform(.015, .055), i * 6.283 / 6 + R.uniform(-.4, .4), 'blade', n=2) for i in range(5)]
def reed(k):
    for i in range(6 + k * 2): a = i * 2.4; q = .018 * i ** .7; blade(math.cos(a) * q, math.sin(a) * q, R.uniform(.24, .4) + .05, R.uniform(.03, .13), a, 'reed', .012, 5)
    for i in range(2 + k): a = i * 2.2 + k; x, y, h = .05 * math.cos(a), .05 * math.sin(a), R.uniform(.34, .44); limb((x, y, -.1), (x * 1.4, y * 1.4, h), .0055, .004); CUR[-1].data.materials.clear(); CUR[-1].data.materials.append(mat('reed')); ball((x * 1.38, y * 1.38, h - .03), .0165, 'reedtop', (1, 1, 2.7), sub=2)
def fern():
    for i in range(7):
        a = i * .9 + R.uniform(-.2, .2); L = R.uniform(.14, .2); [blade(math.cos(a) * L * t, math.sin(a) * L * t, .012 + .001, .045 * (1.25 - t), a + s * 1.05, 'fernc', .01, 2).location.__setitem__(2, .11 * math.sin(t * 2.6) + .01) for t in (.2, .36, .52, .68, .84) for s in (-1, 1)]; blade(0, 0, .08, L, a, 'fernc', .007, 4)
def lily():
    for x, y, q, rot in ((0, 0, .13, .4), (.21, -.07, .095, 2), (-.12, -.17, .085, 4)):  # a pad with its notch, the rim turned up a little
        n = 22; v = [(x, y, .004)] + [(x + math.cos(rot + .22 + i * (6.283 - .44) / n) * q * (1 + .03 * math.sin(i * 1.7)), y + math.sin(rot + .22 + i * (6.283 - .44) / n) * q, .012) for i in range(n + 1)]; put(mesh(v, [(0, i + 1, i + 2) for i in range(n)]), 'lily')
    for k, (m, q, h) in enumerate((('blossom2', .042, .03), ('blossom', .026, .05))): [ball((.03 + q * math.cos(a + k * .4), .01 + q * math.sin(a + k * .4), h), .024, m, (1.35, .55, .5), (0, -.7 - k * .3, a + k * .4), sub=2) for a in [i * 1.047 for i in range(6)]]
    ball((.03, .01, .045), .014, 'yellow', sub=1)
def flowers(m):
    for x, y, h in ((0, 0, .11), (.07, .04, .085), (-.06, .05, .1), (.03, -.07, .075)):
        blade(x, y, h, .02, x * 40, 'leaf2', .005, 2); cx = x + math.cos(x * 40) * .02; cy = y + math.sin(x * 40) * .02; [ball((cx + .017 * math.cos(a), cy + .017 * math.sin(a), h), .0125, m, (1.15, .8, .45), (0, 0, a), sub=1) for a in [i * 1.257 for i in range(5)]]; ball((cx, cy, h + .005), .009, 'yellow' if m != 'yellow' else 'reedtop', sub=1)
def shroom():
    for x, y, q in ((0, 0, 1.0), (.085, -.03, .7), (-.055, -.06, .55)): cyl((x, y, .035 * q), .024 * q, .09 * q, 'white', r2=.016 * q, bevel=.004, n=12); o = ball((x, y, .078 * q), .056 * q, 'shroom', (1, 1, .72), sub=3); [setattr(v, 'co', Vector((v.co.x, v.co.y, max(v.co.z, -.006 * q)))) for v in o.data.vertices]; [ball((x + .036 * q * math.cos(a), y + .036 * q * math.sin(a), .104 * q), .0085 * q, 'white', (1, 1, .6), sub=1) for a in (-2.2, -1, .2, 1.6)]
def loga(): limb((-.27, 0, .07), (.27, .02, .065), .074, .066); limb((.06, 0, .1), (.12, -.05, .2), .026, .018); ball((-.1, .02, .05), .078, 'bark', (1.3, 1, 1), sub=2); melt('bark', .015, 4, 420, .012); [cyl((x, y, z), .05, .02, 'wood', rot=(0, math.pi / 2, .04), bevel=.004) for x, y, z in ((-.268, 0, .07), (.268, .02, .065))]; [o.__setitem__('done', 1) for o in CUR]; ball((-.06, .0, .13), .07, 'mosscol', (1.8, 1, .4), lump=.3); melt('mosscol', .016, 4, 160)
def stump(): trunk(.16, .085, .075, (0, 0), 6); melt('bark', .015, 4, 420, .01); cyl((0, 0, .152), .062, .02, 'wood', bevel=.005); [o.__setitem__('done', 1) for o in CUR]; ball((.07, -.05, .05), .045, 'mosscol', (1, 1, .8), lump=.3); melt('mosscol', .014, 3, 120)
PAL['blade'] = '#94BD62'
SHAPES = dict(oak_a=lambda: oak(0), oak_b=lambda: oak(1), oak_c=lambda: oak(2), pine_a=lambda: pine(0), pine_b=lambda: pine(1), birch_a=birch, blossom_a=blossom, bush_a=lambda: bush(0), bush_b=lambda: bush(1), rock_a=lambda: rock(0), rock_b=lambda: rock(1), rock_c=lambda: rock(2), stone_a=lambda: stone(0), stone_b=lambda: stone(1), stone_c=lambda: stone(2), grass=tuft2, reed_a=lambda: reed(0), reed_b=lambda: reed(1), fern=fern, lily=lily, fl_white=lambda: flowers('white'), fl_yellow=lambda: flowers('yellow'), fl_lilac=lambda: flowers('lilac'), fl_red=lambda: flowers('berry'), shroom=shroom, log_a=loga, stump_a=stump)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); tot = {}
    for i, (n, f) in enumerate(SHAPES.items()):
        R.seed(i + 5); begin(); f(); bpy.context.view_layer.update(); o = join(n); tot[n] = sum(len(p.vertices) - 2 for p in o.data.polygons); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'../models/{n}.glb', export_format='GLB', use_selection=True); bpy.data.objects.remove(o)
    print('triangles', tot)
