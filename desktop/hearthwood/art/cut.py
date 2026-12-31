# Cuts the painted sheets from Magnific into icons, buttons and portraits. python cut.py <folder with the sheets>
import sys, os, numpy as np; from PIL import Image; from scipy import ndimage as nd
src = sys.argv[1]; only = sys.argv[2].split(',') if len(sys.argv) > 2 else None  # only these sheets
want = lambda k: not only or k in only; home = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); os.makedirs(home + '/ui', exist_ok=True)
SMALL = {'S1': [['people', 'joy', 'gold', 'food', 'wood', 'stone', 'planks'], ['bread', 'wheat', 'flour', 'sun', 'moon', 'book', 'gear']],
    'S2': [['road', 'clear', 'move', 'safe', 'law'], ['boat', 'p_lantern', 'p_bread', 'p_flowers', 'fiddle'], ['yes', 'lock', 'heart0', 'turn', 'no'], ['c_homes', 'c_food', 'c_crafts', 'c_village', 'tea']],
    'S3': [['w_millbakery', 'w_inn', 'w_farmstead', 'w_beergarden'], ['w_townsquare', 'w_bakershouse', 'w_piekitchen', 'w_timberyard'], ['w_teagarden', 'w_harbour', 'w_guest', 'w_fisher']],
    'S6': [['camera', 'skylight', 'star', 'star0'], ['harvest', 'drum', 'box', 'purse'], ['w_merchant', 'frame', 'pennants', 'brush']],
    'S7': [['map_river', 'map_forest', 'map_mountain', 'pigeon'], ['letter', 'compass', 'plan', 'shooting']],
    'S11': [['w_gardener', 'w_woodcutter', 'w_digger'], ['w_mason', 'w_barnkeeper', 'w_sawyer'], ['w_miller', 'w_trader', 'w_innkeeper']],
    'S12': [['e_seeds', 'e_axe', 'e_pick'], ['e_shovel', 'e_hammer', 'e_pin'], ['e_drop', 'e_wind', 'e_post']],
    'S13': [['w_scout', 'w_stargazer', 'w_bather', 'w_mushroom'], ['w_bees', 'w_guard', 'w_actor', 'w_pony'], ['w_orchard', 'w_miner', 'w_child', 'w_pilot']],
    'S14': [['e_glow', 'e_apple', 'e_feather'], ['spyglass', 'cloud', 'newland'], ['e_hive', 'note', 'bucket']],
    'S9': [['acorn', 'f_fox', 'dice', 'paint'], ['pearl', 'amber', 'crystal', 'shelf']],
    'S8': [['w_goldenmill', 'w_farmersmarket', 'w_stonecutter', 'w_forester'], ['w_rosefountain', 'w_nightmarket', 'w_orchidhouse', 'w_gingerbread'], ['w_sculptor', 'w_hotspringinn', 'w_forest', 'w_mountain']]}
BIG = [['house_1', 'veg_1', 'fishing_1', 'farm_1'], ['windmill_1', 'bakery_1', 'lumber_1', 'quarry_1'], ['sawmill_1', 'well_1', 'market_1', 'tavern_1'], ['garden_1', 'bench_1', 'home_corner_1', 'home_zig_2'], ['home_ell_3', 'home_manor_4', 'millbakery_1', 'inn_1'], ['farmstead_1', 'beergarden_1', 'townsquare_1', 'bakershouse_1'], ['piekitchen_1', 'timberyard_1', 'hall_1', 'hall_2'], ['hall_3', 'port_1', 'embassy_1', 'teahouse_1'], ['boatbuilder_1', 'teagarden_1', 'harbour_1', None],
    ['embassy_forest_1', 'greenhouse_1', 'beekeeper_1', 'embassy_mountain_1'], ['smithy_1', 'bathhouse_1', 'goldenmill_1', 'farmersmarket_1'], ['stonecutter_1', 'forester_1', 'rosefountain_1', 'nightmarket_1'], ['orchidhouse_1', 'gingerbread_1', 'sculptor_1', 'hotspringinn_1'], ['elder_3', 'moonfountain_3', 'startower_3', 'elder_1'], ['barn_1', 'd_balloon', 'd_swing', 'd_goldacorn'], ['find_oak_1', 'find_stones_1', 'find_spring_1', 'find_glow_1'], ['find_bees_1', 'find_tower_1', 'find_stage_1', 'find_ponies_1'], ['find_orchard_1', 'find_crystals_1', 'find_giant_1', 'find_balloon_1']]
def clean(a): # no specks: everything that is not part of a real thing goes
    m = a[..., 3] > 70; lab, n = nd.label(nd.binary_dilation(m, iterations=3)); size = nd.sum(m, lab, range(1, n + 1)); keep = np.isin(lab, [i + 1 for i, s in enumerate(size) if s > a.shape[0] * a.shape[1] * .00035]); solid = nd.binary_dilation(m & keep & (nd.uniform_filter(m.astype(float), 7) > .35), iterations=2)
    a = a.copy(); a[..., 3] = np.where(solid, a[..., 3], 0); return a, lab * keep
def things(a, rows, cols): # every blob belongs to the cell its middle lies in
    a, lab = clean(a); h, w = lab.shape; ids = [i for i in np.unique(lab) if i]; mid = nd.center_of_mass(lab > 0, lab, ids); out = {}
    for i, (y, x) in zip(ids, mid): out.setdefault((min(int(y / h * rows), rows - 1), min(int(x / w * cols), cols - 1)), []).append(i)
    for c, l in out.items():
        q = a * 1; q[..., 3] = np.where(np.isin(lab, l), a[..., 3], 0); ys, xs = np.where(q[..., 3] > 40); yield c, Image.fromarray(q[ys.min():ys.max() + 1, xs.min():xs.max() + 1])
def square(im, px, pad=.03):
    s = int(max(im.size) * (1 + pad * 2)); o = Image.new('RGBA', (s, s)); o.paste(im, ((s - im.width) // 2, (s - im.height) // 2)); p = np.asarray(o).astype(float); al = p[..., 3:] / 255; p[..., :3] *= al # colours without a dark or light edge
    r = np.stack([np.asarray(Image.fromarray(p[..., i].astype('f')).resize((px, px), Image.LANCZOS)) for i in range(4)], -1); al = np.clip(r[..., 3:], 1, 255) / 255; r[..., :3] /= al; return Image.fromarray(np.clip(r, 0, 255).astype('uint8'))
if want('S10'): [square(im, 512).save(f"{home}/icons/{(('camp_1', 'p_settlement', 'p_hamlet'), ('p_greattown', 'p_kingdom', 'p_empire'), ('broom', 'worker', 'way'))[r][c]}.png") for (r, c), im in things(np.asarray(Image.open(f'{src}/S10.png').convert('RGBA')), 3, 3)]
CURSORS = [['arrow', 'point', 'open'], ['fist', 'turn', 'hammer'], ['axe', 'no', 'join']]
load = lambda k: np.asarray(Image.open(f'{src}/{k}.png').convert('RGBA'))
for k, names in SMALL.items():
    if not want(k): continue
    for (r, c), im in things(load(k), len(names), len(names[0])): square(im, 320 if k in ('S3', 'S8') or names[r][c][:2] == 'w_' else 192).save(f'{home}/icons/{names[r][c]}.png')
for (r, c), im in things(load('S5'), 3, 3) if want('S5') else (): square(im, 192, .0).save(f'{home}/ui/c_{CURSORS[r][c]}.png')
DECO = [['pot', 'planter', 'crates', 'sign', 'hay', 'barrow', 'fencing', 'hedge', 'lamp'], ['washing', 'scarecrow', 'birdbath', 'flowerarch', 'picnic', 'bunting', 'fox', 'sundial', 'moonlamp'], ['tulipcart', 'organ', 'carousel', 'boot', 'lanterntree', 'harvestcrown', 'maypole', None, None]]
for n, names in enumerate(DECO):
    if not want(f'D{n}'): continue
    for (r, c), im in things(load(f'D{n}'), 3, 3):
        if names[r * 3 + c]: square(im, 320).save(f'{home}/icons/d_{names[r * 3 + c]}.png')
for n, names in enumerate(BIG):
    if not want(f'P{n}'): continue
    for (r, c), im in things(load(f'P{n}'), 2, 2):
        if names[r * 2 + c]: square(im, 512).save(f'{home}/icons/{names[r * 2 + c]}.png')
for (r, c), im in things(load('S4'), 4, 2) if want('S4') else (): im.resize((round(im.width * .36), round(im.height * .36)), Image.LANCZOS).save(f'{home}/ui/' + ('green', 'gold', 'red', 'brown')[r] + ('', '_on')[c] + '.png')
if want('D3'):
    for (r, c), im in things(load('D3'), 2, 2): square(im, 320).save(f"{home}/icons/d_{(('mushroomlamp', 'owl'), ('crystals', 'bigbell'))[r][c]}.png")
if want('D4'):
    for (r, c), im in things(load('D4'), 2, 2): square(im, 320).save(f"{home}/icons/d_{(('gnome', 'cat'), ('bigdice', 'x'))[r][c]}.png")
# the kingdom: nine on a sheet, in the same order as in art/royalphotos.gd
KING = [['house_1', 'home_corner_1', 'home_zig_2', 'home_ell_3', 'home_manor_4', 'veg_1', 'farm_1', 'fishing_1', 'windmill_1'], ['bakery_1', 'barn_1', 'lumber_1', 'quarry_1', 'sawmill_1', 'well_1', 'garden_1', 'bench_1', 'market_1'], ['tavern_1', 'hall_4', 'dock_1', 'port_1', 'embassy_1', 'embassy_forest_1', 'embassy_mountain_1', 'teahouse_1', 'boatbuilder_1'],
    ['millbakery_1', 'inn_1', 'farmstead_1', 'beergarden_1', 'townsquare_1', 'bakershouse_1', 'piekitchen_1', 'timberyard_1', 'teagarden_1'], ['harbour_1', 'greenhouse_1', 'beekeeper_1', 'smithy_1', 'bathhouse_1', 'goldenmill_1', 'farmersmarket_1', 'stonecutter_1', 'forester_1'], ['rosefountain_1', 'nightmarket_1', 'orchidhouse_1', 'gingerbread_1', 'sculptor_1', 'hotspringinn_1', None, None, None],
    ['d_royalbanner', 'd_balustrade', 'd_royallamp', 'd_crownhedge', 'd_lion', 'd_knight', 'd_rosegate', 'd_royalfountain', 'canal']]
for n, names in enumerate(KING):
    if not want(f'K{n}'): continue
    os.makedirs(home + '/icons/royal', exist_ok=True)
    for (r, c), im in things(load(f'K{n}'), 3, 3):
        k = names[r * 3 + c]
        if k in ('windmill_1', 'bakery_1'): _, l = clean(np.asarray(im)); big = np.argmax(np.bincount(l[l > 0])); q = np.asarray(im).copy(); q[..., 3][l != big] = 0; im = Image.fromarray(q); im = im.crop(im.getbbox()) # without the piece of fence far beside it
        if k: square(im, 320 if n == 6 else 512).save(f"{home}/icons/{'' if n == 6 or k in ('hall_4', 'dock_1') else 'royal/'}{k}.png")
if want('W1'): [square(im, 320).save(f'{home}/icons/w_ferry.png') for _, im in things(load('W1'), 1, 1)] # the ferry master
# the empire: new people, every building in marble (the same order as in art/royalphotos.gd)
FOLK = [['millhouse', 'lanternhouse', 'wineestate', 'scholar', 'orangecourt', 'granary', 'brewery', 'breadhall', 'cakehouse'], ['marmalade', 'windpump', 'butterflies', 'rockbaths', 'clockmaker', 'lampbazaar', 'winecellar', 'greatbaths', 'musichall'], ['fairground', 'healing', 'floor', 'vineyard', 'orangegrove', 'glass', 'aqueduct', 'library', 'theatre']]
for n, names in enumerate(FOLK):
    if not want(f'F{n}'): continue
    for (r, c), im in things(load(f'F{n}'), 3, 3): square(im, 320).save(f'{home}/icons/w_{names[r * 3 + c]}.png')
MARBLE = KING[:5] + [KING[5][:6] + ['vineyard_1', 'orchard_1', 'glass_1'], ['aqueduct_1', 'library_1', 'theatre_1', 'millhouse_1', 'lanternhouse_1', 'wineestate_1', 'scholar_1', 'orangecourt_1', 'granary_1'],
    ['brewery_1', 'breadhall_1', 'cakehouse_1', 'marmalade_1', 'windpump_1', 'butterflies_1', 'rockbaths_1', 'clockmaker_1', 'lampbazaar_1'], ['winecellar_1', 'greatbaths_1', 'musichall_1', 'fairground_1', 'healing_1', 'bighouse_1', 'floor_1', 'deck_1', None],
    ['d_emperorbanner', 'd_marblecolumn', 'd_orangetree', 'd_firebowl', 'd_mosaic', 'd_marblebench', 'd_goldhorse', 'd_victoryarch', None]]
for n, names in enumerate(MARBLE):
    if not want(f'M{n}'): continue
    os.makedirs(home + '/icons/empire', exist_ok=True)
    for (r, c), im in things(load(f'M{n}'), 3, 3):
        k = names[r * 3 + c]; old = n < 5 or n == 5 and r * 3 + c < 6 # what a village has already keeps its other pictures
        if k: square(im, 320 if n == 9 else 512).save(f"{home}/icons/{'empire/' if old else ''}{k}.png")
