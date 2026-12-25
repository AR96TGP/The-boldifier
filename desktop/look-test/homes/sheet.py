# sheet.py out.png <what> : pictures of many homes together
import sys; from homes import *
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.world = bpy.data.worlds.new('w'); out_, what = sys.argv[1], sys.argv[2]; begin(); box((0, 0, -.1), (90, 90, .2), 'grass', 0); bpy.context.view_layer.update(); join('g'); rt, up = Vector((1, 1, 0)).normalized(), Vector((-1, 1, 0)).normalized()
if what == 'shapes': rows = [[(k, n, 0, 1) for k in ks] for n, ks in ((1, ('one', 'two', 'line', 'corner')), (1, ('long', 'manor', 'wing')), (1, ('ell', 'ell2', 'zig', 'zag')))]; W, gap, scale = 15.5, 4.1, 17
elif what == 'stories': rows = [[(k, n, 0, 1) for n in (1, 2, 3, 4)] for k in sys.argv[3].split(',')]; W, gap, scale = 15.5, 4.9, 17
elif what == 'turns': rows = [[(k, int(sys.argv[4]), t, 1) for t in range(4)] for k in sys.argv[3].split(',')]; W, gap, scale = 15.5, 4.9, 17
i0 = 0
for j, row in enumerate(rows):
    for i, (k, n, t, g) in enumerate(row):
        begin(); shift.m = 0; q = list(SHAPES).index(k); cx, cy = home(k, n, KINDS[q], t, True, q + 3); bpy.context.view_layer.update(); o = join(f'{k}{n}{t}'); o.location = rt * ((i - (len(row) - 1) / 2) * W / len(row)) + up * (((len(rows) - 1) / 2 - j) * gap * 1.72 / 1.4) - Vector((cx, cy, 0)); i0 += sum(len(p.vertices) - 2 for p in o.data.polygons)
print('triangles', i0); d = Vector((1, -1, .98)).normalized(); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = scale; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); co.location = Vector((0, 0, .4)) + d * 40; co.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); S.camera = co
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.4; sun.angle = .12; sun.color = (1, .9, .76); so = bpy.data.objects.new('s', sun); S.collection.objects.link(so); so.rotation_euler = Vector((-.55, -.75, .95)).to_track_quat('Z', 'Y').to_euler()
S.world.use_nodes = True; bg = S.world.node_tree.nodes.get('Background') or S.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.62, .74, .95, 1); bg.inputs[1].default_value = .75
S.render.engine = 'CYCLES'; S.cycles.samples = 12; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.resolution_x, S.render.resolution_y = 1900, int(1900 / scale * (len(rows) * gap * .72 + 1.2)); S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = -.15; S.render.filepath = out_; bpy.ops.render.render(write_still=True)
