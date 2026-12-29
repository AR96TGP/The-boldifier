# one picture with every building at every level, to look at them together
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from buildings import *
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.world = bpy.data.worlds.new('w'); begin(); box((0, 0, -.1), (80, 80, .2), 'grass', 0); bpy.context.view_layer.update(); join('g'); rt, up = Vector((1, 1, 0)).normalized(), Vector((-1, 1, 0)).normalized()
rows = [[('cottage0', 1), ('cottage1', 2), ('cottage2', 3), ('fishing', 1), ('fishing', 2), ('fishing', 3)], [('veg', 1), ('veg', 3), ('farm', 1), ('farm', 3), ('market', 1), ('market', 3)], [('windmill', 1), ('windmill', 3), ('bakery', 1), ('bakery', 2), ('bakery', 3), ('lumber', 1), ('lumber', 3)], [('quarry', 1), ('quarry', 3), ('sawmill', 1), ('sawmill', 3), ('tavern', 1), ('tavern', 3)], [('well', 1), ('well', 2), ('garden', 1), ('bench', 1), ('villager_0', 0), ('villager_1', 0), ('villager_2', 0), ('villager_4', 0), ('bridge', 0)]]
for j, row in enumerate(rows):
    for i, (n, lv) in enumerate(row):
        begin(); shift.m = 0; kit.R.seed(5)
        if lv == 0: SHAPES[n]()
        for q in range(1, lv + 1): shift.m = len(CUR); SHAPES[f'{n}_{q}']()
        if n == 'windmill': k = len(CUR); sails(); turn(k, -.42, -.35, 1.12, 0)
        bpy.context.view_layer.update(); o = join(f'{n}{lv}'); w = 13.2 / len(row); o.location = rt * ((i - (len(row) - 1) / 2) * w) + up * ((1.9 - j) * 3.0 + (.5 if j == 4 else 0))
d = Vector((1, -1, .98)).normalized(); cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 15; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); co.location = Vector((0, 0, .4)) + d * 40; co.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); S.camera = co
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.4; sun.angle = .12; sun.color = (1, .9, .76); so = bpy.data.objects.new('s', sun); S.collection.objects.link(so); so.rotation_euler = Vector((-.55, -.75, .95)).to_track_quat('Z', 'Y').to_euler()
S.world.use_nodes = True; bg = S.world.node_tree.nodes.get('Background') or S.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.62, .74, .95, 1); bg.inputs[1].default_value = .75
S.render.engine = 'CYCLES'; S.cycles.samples = 12; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.resolution_x, S.render.resolution_y = 2000, 1300; S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = -.15; S.render.filepath = sys.argv[1]; bpy.ops.render.render(write_still=True)
