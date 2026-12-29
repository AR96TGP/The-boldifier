# The Royal Palace after the white gothic street. python palace.py out.glb
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sharp; from sharp import *
k = Kit(); E1, E3 = 1.06, 1.52 # how high the walls of the wings and of the great house are
WX, WW, WY = .95, .70, -.68 # a wing: its middle, how wide, where its front stands
def gablefront(w, eave, rise): # end of a wing: coping, a great window, a round one above
    k.wall(-w / 2, w / 2, 0, eave); k.gable(w, rise, z=eave); k.plinth(-w / 2, w / 2); k.coping(w + .05, rise * (w + .05) / w, eave - .02)
def wing(sx):
    x = sx * WX; w = WW; rise = .66; run = math.hypot(w / 2 + .05, rise * (1 + .1 / w))
    with k.at(x, WY, 0, 0): # front
        gablefront(w, E1, rise); k.window(0, .19, .20, .34, hood=True, flowers=True); k.course(-w / 2, w / 2, .60); [k.window(q * .125, .72, .125, .29, flowers=True) for q in (-1, 1)]; k.course(-w / 2, w / 2, E1 - .01, h=.026, o=.014); k.rosette(0, E1 + .20, .085); k.finial(0, 0, E1 + rise + .085, 1.3)
        [k.banner(q * .232, .56, .085, .27) for q in (-1, 1)]
    for s, kk in ((sx, 1 if sx > 0 else 3), (-sx, 3 if sx > 0 else 1)): # the long sides, outside and to the yard
        L = -WY + .06; m = (WY + .06) / 2
        with k.at(x + s * w / 2, m, 0, kk):
            k.wall(-L / 2, L / 2, 0, E1); k.plinth(-L / 2, L / 2); k.course(-L / 2, L / 2, .60); f = 1 if kk == 1 else -1; k.course(-L / 2, L / 2, E1 - .075, h=.03, o=.012)
            if s == sx: k.window(-.17 * f, .19, .15, .30, flowers=True); k.window(.20 * f, .19, .15, .30, flowers=True); k.dormer(-.02 * f, .74, .27, .34, .30, back=.34); k.banner(-.255 * f, .94, .075, .24); k.banner(.215 * f, .94, .075, .24)
            else: k.window(-.20 * f, .19, .14, .29, flowers=True); k.window(-.20 * f, .72, .13, .25); k.window(.12 * f, .72, .13, .25)
        y1 = .30; k.slope((x + s * (w / 2 + .05), WY + .045, E1 - .05 / (w / 2) * rise), (0, 1, 0), (-s * (w / 2), 0, rise), y1 - WY - .05, run, keep=lambda p: not (s == sx and abs(p.y - (m - .02)) < .135 and p.z < E1 + .02 + .30 * (1 - abs(p.y - (m - .02)) / .14)) and not (p.y > .10 and p.z < E3 - .1) and not (p.y > -.03 and abs(p.x) > 1.27), cut=lambda p: p.y > .02 and abs(p.x) > 1.24)
    k.ridge((x, WY + .04, E1 + rise + .022), (x, .28, E1 + rise + .022)); [k.pier(x + s * w / 2, WY, E1 + .10, .115, (.60,), .34) for s in (-1, 1)]
def great(): # the great house across the back
    x1, y0, y1 = 1.30, .06, .88; rise = .80; D = y1 - y0; ym = (y0 + y1) / 2; run = math.hypot(D / 2 + .05, rise * (1 + .1 / D))
    with k.at(0, y0, 0, 0): k.wall(-x1, x1, 0, E3, stones=.4); k.plinth(-x1, x1); k.course(-x1, x1, E3 - .085, h=.03, o=.012); k.course(-x1, x1, .60); k.course(-x1, x1, 1.10); [k.window(q * .53, 1.20, .10, .22, flowers=True) for q in (-1, 1)]
    with k.at(0, y1, 0, 2): # back: three gables through the eave, two rows of windows
        k.wall(-x1, x1, 0, E3); k.plinth(-x1, x1); k.course(-x1, x1, .60); k.course(-x1, x1, E3 - .085, h=.03, o=.012); k.door(0, .10, .19, .37); k.lamp(.17, .07, .42); [k.window(q, .19, .16, .32, flowers=True) for q in (-.95, -.45, .45, .95)]
        [k.dormer(q, 1.14, .30, .40, .36, back=.42) for q in (-.70, 0, .70)]; [k.window(q, .74, .14, .28) for q in (-1.02, -.35, .35, 1.02)]; [k.window(q, .72, .16, .30, flowers=True) for q in (-.70, .70)]; k.balcony(0, .70, .40); k.window(0, .71, .17, .33); [k.banner(q, 1.44, .09, .28) for q in (-1.02, -.35, .35, 1.02)]; [k.pier(q, .02, 1.02, .08, (.60,), .16, tip='stone') for q in (-.225, .225)]
    for s, kk in ((1, 1), (-1, 3)):
        with k.at(s * x1, ym, 0, kk):
            gablefront(D, E3, rise); f = 1 if kk == 1 else -1; k.course(-D / 2, D / 2, .60); k.course(-D / 2, D / 2, 1.10); k.window(.02 * f, .19, .20, .33, hood=True, flowers=True); k.window(.02 * f, .705, .16, .32); k.balcony(.02 * f, .70, .36); [k.window(q * .17, 1.20, .14, .30, flowers=True) for q in (-1, 1)]; k.rosette(0, E3 + .26, .10); k.finial(0, 0, E3 + rise + .085, 1.5); [k.banner(q * .285, 1.06, .085, .30) for q in (-1, 1)]
    inside = lambda p: abs(p.x) < .30 and .06 < p.y < .84
    for s in (-1, 1):
        def keep(p):
            if inside(p): return False
            if s < 0: return not (abs(p.x) < .30 and p.y < .4)
            for q in (-.70, 0, .70):
                if abs(p.x - q) < .15 and p.z < E3 + .02 + .36 * (1 - abs(p.x - q) / .155): return False
            return True
        k.slope((-x1 + .04, ym + s * (D / 2 + .05), E3 - .05 / (D / 2) * rise), (1, 0, 0), (0, -s * D / 2, rise), 2 * x1 - .08, run, keep)
    for s in (-1, 1): k.ridge((s * (x1 - .03), ym, E3 + rise + .022), (s * .28, ym, E3 + rise + .022), .026)
    for s in (-1, 1): k.pier(s * x1, y1, E3 + .12, .125, (.60, 1.10), .38); k.pier(s * x1, y0, 1.27, .10, (.60, 1.04), 0); k.turret(s * (x1 + .01), y0, 1.50, .42, .115, .52, off=.2)
    for s in (-1, 1): # chimneys
        c, z = s * .80, E3 + .52; k.lathe(c, ym + .13, [(.055, z - .3), (.055, z + .22), (.066, z + .228), (.066, z + .245), (.080, z + .255), (.080, z + .285), (.062, z + .295)], 'pale', 4); [k.lathe(c + q, ym + .13, [(.022, z + .29), (.022, z + .35), (.027, z + .355), (.027, z + .368), (.016, z + .368)], 'wall3', 10) for q in (-.028, .028)]
def gate(): # the middle: a deep door, the great rose, a steep gable
    w, y, top, rise = .74, -.22, 1.70, .78
    with k.at(0, y, 0, 0):
        k.wall(-w / 2, w / 2, 0, top); k.gable(w, rise, z=top); k.plinth(-w / 2, w / 2); k.coping(w + .04, rise * (w + .04) / w, top - .02, crockets=6); k.course(-w / 2, w / 2, .86); k.course(-w / 2, w / 2, top - .03, h=.03, o=.018); k.finial(0, 0, top + rise + .085, 1.7)
        P = k.arch(.30, .56, 8); z = .08; path = [(x_, z + y_) for x_, y_ in P]; n = 6 # the doorway goes in by four steps
        k.sweep(path, [(-.001, .006), (-.001, .030), (.014, .034), (.015, .056), (.030, .060), (.031, .082), (.046, .086), (.047, .110), (.066, .114), (.074, .104), (.074, -.01)], 'pale')
        for i in range(n):
            for j in range(12): z0, z1 = .56 * j / 12, .56 * (j + 1) / 12; a, b = k.half(.30, .56, z0), k.half(.30, .56, z1); q = [(a * (-1 + 2 * i / n), .008, z + z0), (a * (-1 + 2 * (i + 1) / n), .008, z + z0), (b * (-1 + 2 * (i + 1) / n), .008, z + z1), (b * (-1 + 2 * i / n), .008, z + z1)]; k.poly(q if b > 1e-4 else q[:3], V((0, 1, 0)), C[('oak', 'oak2')[i % 2]])
        k.box(-.004, .004, .006, .013, z, z + .54, 'gold2', .002); [k.box(q * .02 if q > 0 else -.125, .125 if q > 0 else -.02, .006, .014, z + t, z + t + .014, 'gold2', .003) for q in (-1, 1) for t in (.09, .30)]; [k.ball(q * .028, .016, z + .22, .011, 'gold', 6) for q in (-1, 1)]
        k.sweep([(-.245, .50), (0, .93), (.245, .50)], [(-.012, 0), (-.012, .108), (-.004, .116), (.010, .116), (.018, .106), (.018, 0)], 'pale'); [k.ball(q * .245 * (1 - f), .108, .50 + .43 * f + .034, .014, 'pale', 6) for q in (-1, 1) for f in (.2, .4, .6, .8)]; k.cross(0, .10, .945, .8) # a pointed hood over it
        [k.pinnacle(q * .262, .075, .06, .60, .055, .12) for q in (-1, 1)]; k.rosette(0, 1.27, .205, petals=10); [k.banner(q * .285, .82 + .66, .09, .34) for q in (-1, 1)]; k.rosette(0, top + .30, .085, petals=6)
        for i in range(3): k.box(-.27 - i * .045, .27 + i * .045, .05, .17 + i * .07, .06 - i * .022 - .02, .08 - i * .022, ('pale', 'pale2', 'pale')[i], .006)
        [k.window(q * .27, 1.07 - .10, .05, .19, two=False, sill=False) for q in (-1, 1) if False]
    for s, kk in ((1, 1), (-1, 3)):
        with k.at(s * w / 2, y + .14, 0, kk): k.wall(-.14, .14, 0, top, stones=.3); k.course(-.14, .14, top - .03, h=.03, o=.018); k.course(-.14, .14, .86)
        run = math.hypot(w / 2 + .03, rise); k.slope((s * (w / 2 + .03), y + .045, top - .03 / (w / 2) * rise), (0, 1, 0), (-s * w / 2, 0, rise), .68, run, keep=lambda p: not (abs(p.x) < .27 and p.y > .20)); k.pier(s * w / 2, y, top + .16, .125, (.86, 1.32), .42)
    k.ridge((0, y + .04, top + rise + .022), (0, .20, top + rise + .022))
def tower():
    x, y, w, z0, z1 = 0, .45, .50, 1.4, 3.22; cl = 2.76
    for q in range(4):
        with k.at(x + (0, w / 2, 0, -w / 2)[q], y + (-w / 2, 0, w / 2, 0)[q], 0, q):
            k.wall(-w / 2, w / 2, z0, z1, stones=.6); k.course(-w / 2, w / 2, 2.52, h=.04, o=.026); k.course(-w / 2, w / 2, z1 - .02, h=.06, o=.045); [k.box(-w / 2 + .055 + i * .065 - .014, -w / 2 + .055 + i * .065 + .014, -.01, .032, z1 - .10, z1 - .05, 'pale2', .005) for i in range(7)]
            k.clock(0, cl + .03, .135); [k.window(j * .082, 2.95, .085, .19, two=False, sill=False) for j in (-1, 0, 1) if j or False]; k.window(0, 2.98, .06, .15, two=False, sill=False)
            if q != 0: k.window(0, 2.14 if q != 2 else 2.14, .14, .30, hood=True)
            # a parapet round the foot of the spire
            k.rail(-w / 2, w / 2, .035, z1 + .02, .10); k.dormer(0, z1 + .10, .14, .16, .17, d=-.07, back=.12, win=False, pin=False); k.window(0, z1 + .13, .065, .17, -.04, two=False, sill=False)
    k.lathe(x, y, [(w / 2 + .055, z1), (w / 2 + .055, z1 + .02), (.1, z1 + .02)], 'pale2', 4)
    for a in (-1, 1):
        for b in (-1, 1): # eight sided corners that end in small spires
            X, Y = x + a * w / 2, y + b * w / 2; r = .062; k.lathe(X, Y, [(r, z0), (r, 2.49), (r + .018, 2.51), (r + .018, 2.53), (r, 2.56), (r, z1 - .08), (r + .012, z1 - .06), (r + .026, z1 - .03), (r + .026, z1 + .02), (r + .002, z1 + .035), (r + .002, z1 + .15), (r + .014, z1 + .165), (r + .014, z1 + .185)], 'pale', 8, .004); k.lathe(X, Y, [(r + .012, z1 + .183), (r - .002, z1 + .205), (r * .6, z1 + .34), (.007, z1 + .50)], 'slate', 8, .002); k.finial(X, Y, z1 + .50, 1.15)
    k.spire(x, y, z1 + .02, w - .04, 1.12, fin=2.3); z = z1 + 1.14 + .36
    k.lathe(x, y, [(.006, z - .12), (.005, z + .20)], 'gold2', 6, smooth=True); k.ball(x, y, z + .205, .013, 'gold', 6) # flag
    for i in range(6): f = lambda t, up: (x + .30 * t, y + .02 * math.sin(t * 6), z + .19 - .015 * math.sin(t * 5) - (0 if up else .115) + (.03 * t if not up else -.02 * t)); k.poly([f(i / 6, 1), f((i + 1) / 6, 1), f((i + 1) / 6, 0), f(i / 6, 0)], V((0, -1, .2)), 'banner' if i != 2 else 'crest')
def yard():
    nx, ny = 7, 6; x0, x1, y0, y1 = -.60, .60, -1.0, -.22
    for i in range(nx):
        for j in range(ny): a, b = (x1 - x0) / nx, (y1 - y0) / ny; k.box(x0 + a * i + .003, x0 + a * (i + 1) - .003, y0 + b * j + .003, y0 + b * (j + 1) - .003, 0, .022, tint(C[R.choice(('pave', 'pave2', 'pave3'))], .01), .005, skip=((2, -1),))
    y = -.62; k.lathe(0, y, [(.20, .02), (.20, .05), (.185, .06), (.185, .105), (.20, .115), (.20, .135), (.170, .135), (.166, .10)], 'pale', 8, .005); k.ao = 0; k.lathe(0, y, [(.172, .108), (.0, .110)], 'water', 8); k.ao = 1; k.lathe(0, y, [(.05, .10), (.05, .13), (.022, .15), (.018, .21), (.030, .23), (.085, .255), (.092, .268), (.080, .27)], 'pale', 14); k.ao = 0; k.lathe(0, y, [(.082, .264), (0, .266)], 'water', 14); k.ao = 1; k.lathe(0, y, [(.016, .26), (.012, .30), (.024, .315), (.010, .33)], 'pale', 9); k.finial(0, y, .33, 1.0)
    for s in (-1, 1): # a low railing with a way in between
        with k.at(s * .41, -.94, 0, 0): k.box(-.17, .20, -.03, .03, .0, .06, 'base', .006); k.rail(-.14, .17, 0, .06, .13)
        k.pier(s * .24 if s > 0 else -.24, -.94, .26, .075, (), 0, base=False); k.ball(s * .24, -.94, .285, .03, 'gold', 10); k.tree(s * .47, -.36, .02, .085, .22); k.lamp(s * .47, -.80, .44, 1.15, post=True)
    for x, y in ((1.42, -.50), (1.42, -.14), (-1.42, -.50), (-1.42, -.14), (.76, -.82), (.95, -.82), (1.14, -.82), (-.76, -.82), (-.95, -.82), (-1.14, -.82), (1.42, .30), (1.42, .66), (-1.42, .30), (-1.42, .66), (-1.12, .99), (1.12, .99), (.70, .99), (-.70, .99)): k.hedge(x, y, .05, .062)
wing(1); wing(-1); great(); gate(); tower(); yard()
# ---- one mesh, and the soft shadows in its corners
import bpy, numpy as np, time
bpy.ops.wm.read_factory_settings(use_empty=True); me = bpy.data.meshes.new('palace'); me.from_pydata([tuple(q) for q in k.v], [], k.f); me.validate(clean_customdata=False)
for n, c in (('stone', 1), ('stained', 1), ('glow', 1)): m = bpy.data.materials.new(n); m.use_nodes = True; me.materials.append(m)
me.polygons.foreach_set('material_index', k.m); me.polygons.foreach_set('use_smooth', [True] * len(k.f)); me.normals_split_custom_set_from_vertices([tuple(q) for q in k.n]); o = bpy.data.objects.new('palace', me); sc = bpy.context.scene; sc.collection.objects.link(o)
ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca; me.color_attributes.render_color_index = 0
sc.render.engine = 'CYCLES'; sc.cycles.samples = int(os.environ.get('AO', '24')); sc.world = bpy.data.worlds.new('w'); sc.world.light_settings.distance = .30; sc.render.bake.target = 'VERTEX_COLORS'; bpy.context.view_layer.objects.active = o; o.select_set(True)
bpy.ops.mesh.primitive_plane_add(size=12); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
t = time.time(); bpy.ops.object.bake(type='AO'); a = np.zeros(len(me.vertices) * 4, np.float32); ca.data.foreach_get('color', a); ao = np.clip(a.reshape(-1, 4)[:, 0], 0, 1); print('shadows', round(time.time() - t, 1), 's, middle', ao.mean())
q = np.clip(ao * 1.35, 0, 1)[:, None] ** .8; q = 1 - (1 - q) * np.array(k.k)[:, None]; low = np.array([.52, .49, .58]); f = low + (1 - low) * q; s = np.array(k.c)[:, :3]; mt = np.zeros(len(k.v), int)
for g, mm in zip(k.f, k.m): mt[list(g)] = mm
f[mt > 0] = 1; s = np.clip(s * f, 0, 1); lin = np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4); a = np.ones((len(s), 4), np.float32); a[:, :3] = lin; ca.data.foreach_set('color', a.ravel())
print('triangles', sum(len(g) - 2 for g in k.f)); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=os.path.abspath(sys.argv[1]), export_format='GLB', use_selection=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True)
