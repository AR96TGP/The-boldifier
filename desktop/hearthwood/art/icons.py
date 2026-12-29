# little pictures of every building at every level, and of every good, for the menus. Run buildings.py first.
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from buildings import *
part, parts = int(sys.argv[1]), int(sys.argv[2]); here = os.path.dirname(os.path.abspath(__file__)); bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.world = bpy.data.worlds.new('w'); d = Vector((1, -1, .98)).normalized()
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); co.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); S.camera = co
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.4; sun.angle = .12; sun.color = (1, .9, .76); so = bpy.data.objects.new('s', sun); S.collection.objects.link(so); so.rotation_euler = Vector((-.35, -.85, .95)).to_track_quat('Z', 'Y').to_euler()
S.world.use_nodes = True; bg = S.world.node_tree.nodes.get('Background') or S.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.72, .8, .95, 1); bg.inputs[1].default_value = .85
S.render.engine = 'CYCLES'; S.cycles.samples = 14; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.film_transparent = True; S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = -.1; S.render.image_settings.color_mode = 'RGBA'; S.render.threads_mode = 'FIXED'; S.render.threads = 2
import homes; MILL = [0]; only = sys.argv[3].split(',') if len(sys.argv) > 3 else None
import recipes; TABLE = dict(recipes.RECIPES); import river; NEW = {k: v for k, v in river.RECIPES.items() if k[-2:] in ('_1', '_2', '_3') and not k.startswith('folk')}; recipes.RECIPES.update(TABLE); import friends; NEW.update({k: v for k, v in friends.FRIENDS.items() if not k.startswith(('folk', 'd_'))}); import finds; NEW.update({k: v for k, v in finds.FINDS.items() if k.startswith('find_')}); import deco; SMALL = {k: v for k, v in deco.DECO.items() if k[:2] == 'd_' and k not in ('d_streettree', 'd_skylight')}; SMALL.update({k: v for k, v in friends.FRIENDS.items() if k[:2] == 'd_'}); recipes.RECIPES.clear(); recipes.RECIPES.update(TABLE); recipes.RECIPES.update(NEW); recipes.RECIPES.update(SMALL)
jobs = [(k + '_1', [lambda k=k: recipes.make_it(k)] + ([lambda: (sails(), turn(MILL[0], -.5, -.12, 1.42, 0))] if k == 'millbakery' else []), 512) for k in TABLE] + [(k, [lambda k=k: recipes.make_it(k)] + ([lambda: (sails(), turn(MILL[0], -1, -.12, 1.42, 0))] if k == 'goldenmill_1' else []), 512) for k in list(NEW) + list(SMALL)] + [(k, [v], 128) for k, v in ICONS.items()] + [('house_1', [lambda: homes.home('one', 1)], 512)] + [(f'home_{k}_{n}', [lambda k=k, n=n: homes.home(k, n)], 256) for k, n in (('corner', 1), ('zig', 2), ('ell', 3), ('manor', 4))]
for n in ('veg', 'fishing', 'farm', 'windmill', 'bakery', 'lumber', 'quarry', 'sawmill', 'well', 'market', 'tavern', 'garden', 'bench'):
    lv = 1
    while f'{n}_{lv}' in SHAPES: jobs.append((f'{n}_{lv}', [SHAPES[f'{n}_{q}'] for q in range(1, lv + 1)] + ([sails] if n == 'windmill' else []), 512)); lv += 1
for name, fs, px in [j for j in jobs if not only or j[0] in only][part::parts]:
    kit.R.seed(5); begin(); shift.m = 0
    for f in fs:
        shift.m = len(CUR); k = len(CUR); MILL[0] = k; f()
        if f is sails: turn(k, -.42, -.35, 1.12, 0)
    bpy.context.view_layer.update(); o = join('x'); inv = co.rotation_euler.to_matrix().transposed(); q = [inv @ v.co for v in o.data.vertices]; x0, x1, y0, y1 = min(p.x for p in q), max(p.x for p in q), min(p.y for p in q), max(p.y for p in q)
    cam.ortho_scale = max(x1 - x0, y1 - y0) * 1.06; co.location = co.rotation_euler.to_matrix() @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0)) + d * 30; S.render.resolution_x = S.render.resolution_y = px; S.render.filepath = f'{here}/../icons/{name}.png'; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o)
