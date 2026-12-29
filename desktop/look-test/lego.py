import sys; sys.path.insert(0, '.'); from kit import *
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.world = S.world or bpy.data.worlds.new('w')
# parts that click onto the same house, one set for each level
def p2():  # a side room with an oven
    footing(.62, .06, .46, .5, .09); box((.62, .06, .24), (.46, .48, .34), 'cream', .03); timber(.62, .06, .46, .48, .08, .34); prism((.62, .06, .4), .48, .46, .17, 'cream'); roof((.62, .06, .4), .46, .48, .17, 'red', .05, .07); chimney((.7, .16, .5), .34, .17); window((.86, .06, .18), .13, .15, 'x')
def p3():  # a shop front
    box((.62, -.34, .17), (.42, .16, .045), 'timber2', .018); [box((.62 + s * .17, -.34, .08), (.045, .12, .16), 'timber', .015) for s in (-1, 1)]; [ball((.49 + i * .09, -.35, .215), .042, 'bread', (1, 1.3, .75), sub=2) for i in range(4)]; [box((.44 + i * .072, -.34, .42), (.07, .3, .03), ('red', 'white')[i % 2], .012, (.4, 0, 0)) for i in range(6)]
    [box((.62 + s * .2, -.46, .2), (.03, .03, .4), 'timber', .01) for s in (-1, 1)]; cyl((.98, -.3, .1), .07, .2, 'timber', r2=.06, bevel=.02); ball((.98, -.3, .2), .06, 'white', (1, 1, .6), sub=2); box((-.42, -.34, .1), (.18, .16, .2), 'timber', .03); [ball((-.46 + i * .08, -.34, .22), .04, 'pumpkin', sub=2) for i in (0, 1)]
def p4():  # a little tower and lights
    box((-.12, .05, .95), (.3, .3, .34), 'cream', .03); timber(-.12, .05, .3, .3, .8, .3); window((-.12, -.115, .88), .12, .15, 'y', False); window((.045, .05, .88), .12, .15, 'x', False); cyl((-.12, .05, 1.3), .27, .34, 'red', r2=.03, bevel=.04, n=4, rot=(0, 0, math.pi / 4)); cyl((-.12, .05, 1.52), .012, .26, 'timber2', bevel=.002, n=8); box((-.05, .05, 1.58), (.15, .015, .09), 'thatch', .006)
    lantern(-.5, -.52); [(cyl((.16 + i * .1, -.6 + .03 * (i % 2), .05), .008, .11, 'leaf2', bevel=0, n=6), ball((.16 + i * .1, -.6 + .03 * (i % 2), .115), .036, ('rose', 'white', 'pumpkin', 'rose', 'white')[i], (1, 1, .75), sub=2)) for i in range(5)]
    for i in range(4): box((-.16 + (i % 2) * .05, -.5 - i * .15, .008), (.24, .13, .04), 'path', .02, (0, 0, .1 * (i % 2)))
def level(n): cottage('red'); [f() for f in (p2, p3, p4)[:n - 1]]
begin(); box((0, 0, -.1), (60, 60, .2), 'grass', 0); bpy.context.view_layer.update(); join('g'); d = Vector((1, -1, .98)).normalized(); side = Vector((1, 1, 0)).normalized()
for n in range(1, 5): begin(); level(n); bpy.context.view_layer.update(); o = join(f'L{n}'); o.location = side * ((n - 2.5) * 1.62) + Vector((-.25, .25, 0)) * .6
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = 7.0; co = bpy.data.objects.new('c', cam); S.collection.objects.link(co); co.location = Vector((0, 0, .42)) + d * 30; co.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); S.camera = co
sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 3.4; sun.angle = .12; sun.color = (1, .9, .76); so = bpy.data.objects.new('s', sun); S.collection.objects.link(so); so.rotation_euler = Vector((-.55, -.75, .95)).to_track_quat('Z', 'Y').to_euler()
bg = S.world.node_tree.nodes.get('Background') or S.world.node_tree.nodes.new('ShaderNodeBackground'); bg.inputs[0].default_value = (.62, .74, .95, 1); bg.inputs[1].default_value = .75
S.render.engine = 'CYCLES'; S.cycles.samples = 32; S.cycles.use_denoising = True; S.cycles.max_bounces = 4; S.render.resolution_x, S.render.resolution_y = 1600, 560; S.view_settings.view_transform = 'Standard'; S.view_settings.exposure = -.15; S.render.filepath = '//lego.png'; bpy.ops.render.render(write_still=True)
