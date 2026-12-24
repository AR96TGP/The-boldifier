import sys, json; sys.path.insert(0, '.'); from kit import *
bpy.ops.wm.read_factory_settings(use_empty=True)
src = open('scene.py').read(); 
for n in MAKERS:
    o = make(n); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'godot/{n}.glb', export_format='GLB', use_selection=True, export_apply=True); bpy.data.objects.remove(o)
begin(); ROAD = set([(x, 0) for x in range(-6, 7)] + [(0, y) for y in range(-6, 1)])
for (x, y) in ROAD:
    for i in range(3):
        for j in range(3): box((x + (i - 1) * .325 + R.uniform(-.02, .02), y + (j - 1) * .325 + R.uniform(-.02, .02), .005), (R.uniform(.27, .31), R.uniform(.27, .31), .05), R.choice(['path', 'path', 'path2', 'path3']), .024, (0, 0, R.uniform(-.12, .12)), wob=.012)
for _ in range(60):
    x, y = R.uniform(-5, 5), R.uniform(-5, 5)
    if all(abs(x - a) > .6 or abs(y - b) > .6 for a, b in ROAD): (tuft if R.random() < .6 else pebble)(x, y)
bpy.context.view_layer.update(); o = join('road'); bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath='godot/road.glb', export_format='GLB', use_selection=True)
H = math.pi / 2; L = []
def copy(n, x, y, r=0, s=1): L.append([n, x, y, r, s])
a = src.index("for n, x, y, r in (("); b = src.index("cam = bpy.data.cameras"); exec(src[a:b]); json.dump(L, open('godot/layout.json', 'w'))
