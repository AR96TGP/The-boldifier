import sys, time; sys.path.insert(0, '.'); from kit import *; t0 = time.time()
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
if not S.world: S.world = bpy.data.worlds.new('w')
M = {n: make(n) for n in MAKERS}; print('models', round(time.time() - t0, 1), 's', {n: len(o.data.polygons) for n, o in M.items()})
def copy(n, x, y, r=0, s=1): o = bpy.data.objects.new(n, M[n].data); S.collection.objects.link(o); o.location = (x, y, 0); o.rotation_euler = (0, 0, r); o.scale = (s,) * 3; return o
for o in M.values(): o.location = (100, 100, 0); o.hide_render = True
begin(); box((0, 0, -.1), (40, 40, .2), 'grass', 0); ROAD = [(x, 0) for x in range(-6, 7)] + [(0, y) for y in range(-6, 1)]
for (x, y) in set(ROAD):
    for i in range(3):
        for j in range(3): box((x + (i - 1) * .325 + R.uniform(-.02, .02), y + (j - 1) * .325 + R.uniform(-.02, .02), .005), (R.uniform(.27, .31), R.uniform(.27, .31), .05), R.choice(['path', 'path', 'path2', 'path3']), .024, (0, 0, R.uniform(-.12, .12)), wob=.012)
for _ in range(60):
    x, y = R.uniform(-5, 5), R.uniform(-5, 5)
    if all(abs(x - a) > .6 or abs(y - b) > .6 for a, b in ROAD): (tuft if R.random() < .6 else pebble)(x, y)
bpy.context.view_layer.update(); join('ground')
H = math.pi / 2
for n, x, y, r in (('house', -1.02, 1.02, 0), ('cottage', 1.0, 1.0, H), ('bakery', 2.05, 1.0, 0), ('house_red', 3.15, 1.05, 0), ('cottage_green', -2.05, 1.0, H), ('cottage_red', -3.1, 1.0, 0), ('windmill', 1.1, -1.15, 0), ('farm', -1.6, -1.6, 0), ('well', -.0, 1.05, 0), ('cottage', 2.2, -1.0, 0), ('house', 3.2, -1.1, H), ('cottage_green', 1.0, -2.2, 0)): copy(n, x, y, r)
for x, y in ((.58, .62), (-.55, -.62), (2.75, -.6)): copy('lantern', x, y)
for i, (x, y) in enumerate([(-3.4, -1.0), (-3.0, -2.3), (-3.9, -1.9), (.1, 2.2), (.9, 2.4), (-.9, 2.3), (1.8, 2.2), (2.7, 2.3), (-2, 2.3), (-3, 2.2), (3.6, 2.2), (2.2, -2.2), (3.1, -2.1), (2.6, -3), (1.3, -3.1), (-1.1, -3.1), (-2.1, -3.2), (4.1, .9), (4.2, -1.2), (-4.3, .9), (-4.2, 2), (4, -2.3), (0, 3), (1.4, 3.1), (-1.5, 3.2), (.62, -2.9), (4.4, 2.1), (2.1, 3.2)]): copy(('oak', 'pine')[i % 3 == 0 or i % 5 == 1], x, y, i * 1.3, .85 + (i * 7 % 5) * .08)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 7.0; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); d = Vector((1, -1, .98)).normalized(); co.location = Vector((.35, .0, .35)) + d * 30; co.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); S.camera = co
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.6; sun.angle = .12; sun.color = (1, .9, .74); so = bpy.data.objects.new('s', sun); S.collection.objects.link(so); so.rotation_euler = Vector((-.55, -.75, .95)).to_track_quat('Z', 'Y').to_euler()
S.world.use_nodes = True; bg = S.world.node_tree.nodes.get('Background') or S.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.62, .74, .95, 1); bg.inputs[1].default_value = .75
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = int(sys.argv[2]) if len(sys.argv) > 2 else 24; S.cycles.use_denoising = True; S.cycles.max_bounces = 5
S.render.resolution_x, S.render.resolution_y = (1600, 900); S.render.resolution_percentage = int(sys.argv[1]) if len(sys.argv) > 1 else 60; S.view_settings.view_transform = 'Standard'; S.view_settings.look = 'None'; S.view_settings.exposure = -.15
S.render.filepath = '//render.png'; bpy.ops.render.render(write_still=True); print('done', round(time.time() - t0, 1), 's')
