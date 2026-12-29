import sys, json; sys.path.insert(0, '.'); from nature import *; seed = int(sys.argv[1]); half = 8
bpy.ops.wm.read_factory_settings(use_empty=True); kw = dict(export_format='GLB', use_selection=True)
def out(o): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'godot-nature/{o.name}.glb', **kw)
for n in NAT: o = make(n); out(o); bpy.data.objects.remove(o)
L = Land(seed, half); begin(); L.ground(); L.rocks(); bpy.context.view_layer.update(); o = join('land'); out(o); P = scatter(L, half); fl = []
while len(fl) < 60:
    x, y = kit.R.uniform(-5, 5), kit.R.uniform(-5, 5); w = float(L.water(x, y))
    if .1 < w < 1.2 and float(L.cliff(x, y)) < -.4: fl.append([x, y, kit.R.uniform(.15, .55)])
json.dump(dict(things=P, flies=fl), open('godot-nature/layout.json', 'w'))
