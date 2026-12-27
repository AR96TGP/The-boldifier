# The guidebook of cubes: which buildings react with each other in the empire. python cubes.py  -> cubes.html, then cubes.pdf with Chromium
import os, html, math
H = os.path.dirname(os.path.abspath(__file__)); GAME = os.path.join(H, '..', '..', 'hearthwood')
COL = dict(home='#F3C433', food='#74B843', craft='#98A2AE', water='#4AA3DC', green='#EC86AE', meet='#DB5142', stone='#E9DEC6', road='#C9B996', canal='#8FD3EA')
FAM = dict(home='Homes', food='Food', craft='Crafts', water='Water', green='Gardens', meet='Meeting places')
F = .28 # fields and gardens are flat
# id: name, family, code, cells [(x, y, height)], icon, new
def box(w, d, h): return [(x, y, h) for x in range(w) for y in range(d)]
B = {
 'house': ('House', 'home', 'Ho', box(1, 1, 1), 'house_1', 0),
 'veg': ('Vegetable Farm', 'food', 'Ve', box(2, 2, F), 'veg_1', 0), 'farm': ('Wheat Farm', 'food', 'Wh', box(2, 2, F), 'farm_1', 0), 'fishing': ('Fishing Hut', 'food', 'Fi', box(2, 1, 1), 'fishing_1', 0),
 'windmill': ('Windmill', 'food', 'Wi', [(0, 0, 3), (1, 0, F)], 'windmill_1', 0), 'bakery': ('Bakery', 'food', 'Ba', box(2, 1, 1), 'bakery_1', 0), 'greenhouse': ('Greenhouse', 'food', 'Gr', box(2, 2, 1), 'greenhouse_1', 0), 'beekeeper': ('Beekeeper', 'food', 'Be', [(0, 0, 1), (1, 0, 1), (0, 1, F), (1, 1, F)], 'beekeeper_1', 0),
 'vineyard': ('Vineyard', 'food', 'Vi', box(2, 2, F), None, 1),
 'barn': ('Barn', 'craft', 'Bn', box(2, 2, 2), 'barn_1', 0), 'lumber': ('Lumber Camp', 'craft', 'Lu', [(0, 0, 1), (1, 0, F)], 'lumber_1', 0), 'quarry': ('Stone Quarry', 'craft', 'Qu', [(0, 0, 1), (1, 0, F), (0, 1, F), (1, 1, F)], 'quarry_1', 0), 'sawmill': ('Sawmill', 'craft', 'Sa', box(2, 1, 1), 'sawmill_1', 0), 'smithy': ('Smithy', 'craft', 'Sm', [(0, 0, 2), (1, 0, 1), (0, 1, 1), (1, 1, F)], 'smithy_1', 0), 'boatbuilder': ('Boat Builder', 'craft', 'Bo', [(0, 0, 2), (1, 0, 1), (0, 1, F), (1, 1, F)], 'boatbuilder_1', 0),
 'glass': ('Glassblower', 'craft', 'Gl', [(0, 0, 2), (1, 0, 1)], None, 1),
 'well': ('Village Well', 'water', 'We', box(1, 1, .6), 'well_1', 0), 'bathhouse': ('Bath House', 'water', 'Bh', [(0, 0, 2), (1, 0, 2), (0, 1, F), (1, 1, F)], 'bathhouse_1', 0),
 'aqueduct': ('Aqueduct', 'water', 'Aq', box(3, 1, 2), None, 1),
 'garden': ('Flower Garden', 'green', 'Ga', box(1, 1, F), 'garden_1', 0), 'orchard': ('Orange Grove', 'green', 'Or', box(2, 2, .6), None, 1),
 'market': ('Market', 'meet', 'Ma', [(0, 0, 1), (1, 0, F), (0, 1, F), (1, 1, F)], 'market_1', 0), 'tavern': ('Tavern', 'meet', 'Ta', box(2, 2, 2), 'tavern_1', 0), 'teahouse': ('Tea House', 'meet', 'Te', [(0, 0, 1), (1, 0, F), (0, 1, F), (1, 1, F)], 'teahouse_1', 0),
 'library': ('Library', 'meet', 'Li', box(2, 2, 2), None, 1), 'theatre': ('Theatre', 'meet', 'Th', [(0, 0, 2), (1, 0, 1), (2, 0, F), (0, 1, 2), (1, 1, 1), (2, 1, F)], None, 1)}
IDS = list(B)
# ---- beside each other
TODAY = [('windmill', 'bakery', 'Mill Bakery'), ('house', 'tavern', 'Inn'), ('house', 'veg', 'Farmstead'), ('tavern', 'garden', 'Beer Garden'), ('market', 'well', 'Town Square'), ('house', 'bakery', "Baker's House"), ('fishing', 'bakery', 'Pie Kitchen'), ('lumber', 'sawmill', 'Timber Yard'), ('windmill', 'farm', 'Golden Mill'), ('market', 'veg', "Farmers' Market"), ('house', 'quarry', 'Stonecutter'), ('house', 'lumber', "Forester's Lodge"), ('well', 'garden', 'Rose Fountain'), ('market', 'tavern', 'Night Market'), ('teahouse', 'garden', 'Tea Garden'), ('boatbuilder', 'fishing', 'Harbour'), ('greenhouse', 'garden', 'Orchid House'), ('beekeeper', 'bakery', 'Gingerbread House'), ('smithy', 'quarry', "Sculptor's Yard"), ('bathhouse', 'tavern', 'Hot Spring Inn')]
SIDE = [('house', 'windmill', 'Mill House', 'A home that slowly turns its roof into the wind.'), ('house', 'fishing', 'Stilt House', 'It stands with its feet in the water.'), ('house', 'greenhouse', 'Glass Veranda', 'A living room full of plants.'), ('house', 'beekeeper', 'Honey Cottage', 'Beehives in the walls, honey on the table.'), ('house', 'boatbuilder', 'Houseboat', 'A home that swims on your canals.'), ('house', 'glass', 'Lantern House', 'The whole house shines at night.'), ('house', 'vineyard', 'Wine Estate', 'Grapes grow right up to the door.'), ('house', 'library', "Scholar's House", 'Books on every step of the stairs.'),
 ('farm', 'barn', 'Granary', 'A round store that never gets empty.'), ('farm', 'tavern', 'Brewery', 'From the field into the mug.'), ('veg', 'greenhouse', 'Glass Farm', 'Long glass halls over the rows.'), ('veg', 'tavern', 'Garden Kitchen', 'You pick it, they cook it.'), ('fishing', 'tavern', 'Harbour Tavern', 'Nets on the walls, soup on the fire.'), ('fishing', 'market', 'Fish Market', 'Loud, wet and always full.'), ('bakery', 'market', 'Bread Hall', 'One long table, a hundred breads.'), ('bakery', 'teahouse', 'Cake House', 'The windows alone make you hungry.'),
 ('windmill', 'sawmill', 'Wind Saw', 'The wind cuts the wood.'), ('windmill', 'well', 'Wind Pump', 'The wind lifts water out of the ground.'), ('beekeeper', 'garden', 'Butterfly Garden', 'Hundreds of wings.'), ('beekeeper', 'tavern', 'Mead Hall', 'A long hall with golden light.'), ('lumber', 'garden', 'Tree Nursery', 'Small trees in rows, and big ones for sale.'), ('quarry', 'bathhouse', 'Rock Baths', 'Warm pools cut into the stone.'), ('quarry', 'garden', 'Rock Garden', 'Raked stones and one perfect tree.'), ('smithy', 'market', 'Copper Lane', 'Pots, bells and hammers everywhere.'),
 ('smithy', 'sawmill', 'Cart Maker', 'Wheels, wagons and one golden coach.'), ('smithy', 'glass', 'Clockmaker', 'A big clock with figures that come out.'), ('glass', 'garden', 'Crystal Garden', 'Glass flowers between the real ones.'), ('glass', 'market', 'Lamp Bazaar', 'Coloured lamps from end to end.'), ('vineyard', 'tavern', 'Wine Cellar', 'A stair down, and barrels in the dark.'), ('vineyard', 'barn', 'Wine Press', 'Everybody jumps on the grapes.'), ('aqueduct', 'garden', 'Water Garden', 'Little streams between the flowers.'), ('aqueduct', 'bathhouse', 'Great Baths', 'Pool after pool under one roof.'),
 ('aqueduct', 'sawmill', 'Water Saw', 'A big wheel does all the work.'), ('library', 'teahouse', 'Reading Room', 'The quietest place in the city.'), ('library', 'garden', 'Healing Garden', 'Herbs, and a book about every one.'), ('theatre', 'tavern', 'Music Hall', 'Singing until late at night.'), ('theatre', 'market', 'Fairground', 'Something turns, something swings.'), ('theatre', 'garden', 'Garden Stage', 'The seats are hedges.'), ('teahouse', 'market', 'Spice Bazaar', 'You smell it three streets away.'), ('boatbuilder', 'market', 'Floating Market', 'The stalls are boats.'), ('orchard', 'house', 'Orange Court', 'A white yard with orange trees.'), ('orchard', 'bakery', 'Marmalade Kitchen', 'Orange peel in the air.')]
# ---- on top: (above, below, name, what)
TOP = [('greenhouse', 'bathhouse', 'Steam Jungle', 'Warm steam rises, and strange fruit grows.'), ('house', 'bakery', 'Warm Rooms', 'The oven below heats every bed.'), ('house', 'tavern', 'Balcony Inn', 'Rooms that look down into the music.'), ('house', 'market', 'Merchant House', 'He lives above everything he sells.'), ('house', 'aqueduct', 'Arch Houses', 'Homes on the arches, water between them.'), ('house', 'library', 'Study Tower', 'One lamp burns up there all night.'), ('house', 'barn', 'Hayloft Home', 'The best sleep in the empire.'), ('house', 'smithy', "Master's House", 'You feel every hammer in the floor.'),
 ('garden', 'house', 'Roof Garden', 'Flowers where the smoke used to be.'), ('garden', 'tavern', 'Sun Terrace', 'Tables between roses, high above the street.'), ('garden', 'market', 'Green Hall', 'The market gets a roof of flowers.'), ('garden', 'library', 'Quiet Garden', 'For thinking, and for nothing else.'), ('garden', 'garden', 'Hanging Garden', 'It grows down as well as up.'), ('garden', 'aqueduct', 'Green Aqueduct', 'Ivy and flowers over every arch.'), ('orchard', 'bathhouse', 'Orange Terrace', 'Oranges fall into the pool.'), ('orchard', 'market', 'Orange Market', 'You pick your own from above.'),
 ('veg', 'house', 'Kitchen Roof', 'Dinner grows on top of the house.'), ('veg', 'tavern', "Cook's Roof", 'The cook climbs up for the salad.'), ('farm', 'barn', 'Wheat Roof', 'A golden field in the sky.'), ('beekeeper', 'house', 'Honey Roof', 'The bees have the best view.'), ('beekeeper', 'garden', 'Bee Tower', 'All the flowers are right below.'), ('beekeeper', 'bakery', 'Honey Bakery', 'It drips straight into the dough.'), ('vineyard', 'house', 'Vine House', 'Grapes hang past the windows.'), ('vineyard', 'tavern', 'Wine Pergola', 'You reach up and eat.'),
 ('aqueduct', 'house', 'Rain House', 'Water runs down the walls like rain.'), ('aqueduct', 'farm', 'Rain Fields', 'It rains whenever you like.'), ('aqueduct', 'smithy', 'Water Hammer', 'Falling water lifts the biggest hammer.'), ('aqueduct', 'garden', 'Waterfall Garden', 'It falls from pool to pool.'), ('aqueduct', 'market', 'Cool Market', 'You walk in through a curtain of water.'), ('bathhouse', 'smithy', 'Forge Baths', 'The fire below makes the water hot.'), ('bathhouse', 'house', 'Sky Bath', 'You swim above the roofs.'), ('bathhouse', 'quarry', 'Cliff Baths', 'Hot water over cold stone.'),
 ('glass', 'market', 'Glass Arcade', 'A long glass roof, and light in every colour.'), ('glass', 'garden', 'Butterfly Dome', 'A glass dome over the flowers.'), ('glass', 'bakery', 'Twin Ovens', 'One fire for bread and for glass.'), ('library', 'market', 'Map Room', 'Every traveller leaves a map.'), ('library', 'theatre', 'Story Tower', 'What is played below is written above.'), ('library', 'teahouse', 'Tea Library', 'One book, one cup.'), ('theatre', 'tavern', 'Balcony Theatre', 'The actors shout down for their beer.'), ('theatre', 'quarry', 'Stone Theatre', 'The seats are cut into the rock.'),
 ('teahouse', 'garden', 'Garden Pavilion', 'Tea above the flowers.'), ('teahouse', 'aqueduct', 'Bridge Tea House', 'Boats and streets pass below you.'), ('tavern', 'house', 'Rooftop Tavern', 'The highest beer in the city.'), ('tavern', 'boatbuilder', "Captain's Deck", 'It looks like a ship, and feels like one.'), ('market', 'aqueduct', 'Bridge Market', 'Stalls on both sides, water in the middle.'), ('windmill', 'house', 'Tower Mill', 'More wind up there, so more flour.'), ('windmill', 'well', 'Wind Fountain', 'The more wind, the higher the water.'), ('windmill', 'barn', 'Grain Tower', 'Grain goes up, flour comes down.'), ('smithy', 'quarry', 'Mountain Forge', 'Fire on top of the rock.'), ('bakery', 'house', 'Morning Bakery', 'The smell goes down to everybody.')]
NEVER = {'quarry': 'digs', 'lumber': 'needs trees', 'fishing': 'needs water', 'boatbuilder': 'needs water'} # these stay on the ground
BARE = {'windmill'} # nothing goes on top of its sails
A6 = list(FAM)
S2 = {('home', 'home'): 'They join into one bigger home.', ('home', 'food'): 'A door from the kitchen into the field.', ('home', 'craft'): 'A shared shed, and tools on the wall.', ('home', 'water'): 'Steps down to the water, washing on a line.', ('home', 'green'): 'Roses climb up the wall.', ('home', 'meet'): 'Little lights across the street.', ('food', 'food'): 'The fence between them goes: one big field.', ('food', 'craft'): 'One yard for both, with a cart.', ('food', 'water'): 'Small ditches bring water to the rows.', ('food', 'green'): 'Hedges full of berries.', ('food', 'meet'): 'A stall sells what grows there.', ('craft', 'craft'): 'One crane works for both.', ('craft', 'water'): 'A water wheel turns at the side.', ('craft', 'green'): 'Pretty pieces of work stand in the grass.', ('craft', 'meet'): 'You can watch them work from the street.', ('water', 'water'): 'They flow together into one pool.', ('water', 'green'): 'A pond with lilies.', ('water', 'meet'): 'A fountain with seats around it.', ('green', 'green'): 'One park, and the paths find each other.', ('green', 'meet'): 'Tables under the trees.', ('meet', 'meet'): 'The ground between them becomes a square.'}
T2 = {('home', 'home'): 'A stair outside, and a new front door.', ('home', 'food'): 'A house on stilts above the field.', ('home', 'craft'): 'A balcony to look into the workshop.', ('home', 'water'): 'A house that is a bridge.', ('home', 'green'): 'Pillars, and the garden goes on below.', ('home', 'meet'): 'Balconies with a view of the fun.',
 ('food', 'home'): 'Beds of salad and a ladder.', ('food', 'food'): 'Two fields, like big steps.', ('food', 'craft'): 'Ropes and baskets go up and down.', ('food', 'water'): 'It waters itself.', ('food', 'green'): 'Fruit hangs down between the flowers.', ('food', 'meet'): 'It goes straight to the kitchen.',
 ('craft', 'home'): 'A workshop under the roof, with big windows.', ('craft', 'food'): 'A slide sends things down into the yard.', ('craft', 'craft'): 'A lift between two floors of work.', ('craft', 'water'): 'A wheel hangs down into the water.', ('craft', 'green'): 'A bright loft between the trees.', ('craft', 'meet'): 'Sparks and noise above the crowd.',
 ('water', 'home'): 'A small pool on the roof.', ('water', 'food'): 'Water runs down into every row.', ('water', 'craft'): 'Falling water turns a wheel below.', ('water', 'water'): 'A waterfall.', ('water', 'green'): 'Drops fall from leaf to leaf.', ('water', 'meet'): 'A curtain of water beside the door.',
 ('green', 'home'): 'A green roof.', ('green', 'food'): 'Flowers along the edge, and bees below.', ('green', 'craft'): 'Ivy grows down over the workshop.', ('green', 'water'): 'A garden that swims.', ('green', 'green'): 'It hangs down in long green curtains.', ('green', 'meet'): 'A terrace with plants and chairs.',
 ('meet', 'home'): 'Stairs for guests, and lights on the roof.', ('meet', 'food'): 'A wooden deck above the field.', ('meet', 'craft'): 'A gallery to watch from.', ('meet', 'water'): 'A stage on the water.', ('meet', 'green'): 'A pavilion above the flowers.', ('meet', 'meet'): 'Two floors, one big party.'}
def thumb(k): # small pictures, so the document stays small
    import base64, io; from PIL import Image
    m = Image.open(f'{GAME}/icons/royal/{k}.png').resize((150, 150), Image.LANCZOS); f = io.BytesIO(); m.save(f, 'PNG'); return 'data:image/png;base64,' + base64.b64encode(f.getvalue()).decode()
# ---- drawing: x goes down to the right, y down to the left, z up
C30, S30 = math.cos(math.pi / 6), .5
pats = {}
def paint(c): # one colour, or stripes of two
    if isinstance(c, str): return COL.get(c, c)
    a, b = c; k = 'p_%s_%s' % (a, b)
    ca, cb = COL[a], COL[b]
    if a == b: cb = mix(ca, '#ffffff', .52)
    pats[k] = f'<pattern id="{k}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><rect width="7" height="7" fill="{ca}"/><rect width="3.5" height="7" fill="{cb}"/></pattern>'; return f'url(#{k})'
def mix(a, b, t): A = [int(a[i:i + 2], 16) for i in (1, 3, 5)]; Z = [int(b[i:i + 2], 16) for i in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(round(p + (q - p) * t) for p, q in zip(A, Z))
class Pic:
    def __init__(s): s.q = []; s.t = []
    def cube(s, x, y, z, h, c, w=1.0, d=1.0, code='', edge=True): s.q.append((x, y, z, h, c, w, d, code, edge))
    def cells(s, l, c, x0=0, y0=0, z0=0, code=''):
        tall = max(h for _, _, h in l)
        for i, (x, y, h) in enumerate(l):
            k = 0
            while h - k > 1e-6: g = min(1, h - k); s.cube(x0 + x, y0 + y, z0 + k, g, c, code=code if code and k + g >= h - 1e-6 and (x, y, h) == next(q for q in l if q[2] == tall) else ''); k += g
    def svg(s, U=15, pad=3, width=None, height=None):
        P = lambda x, y, z: ((x - y) * C30 * U, (x + y) * S30 * U - z * U * .98); pts = []; out = []
        for x, y, z, h, c, w, d, code, edge in sorted(s.q, key=lambda q: (q[2] + .001 * 0, q[0] + q[1], q[0])) if False else order(s.q):
            f = paint(c); T = [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)]; L = [T[3], T[2], P(x + w, y + d, z), P(x, y + d, z)]; R = [T[2], T[1], P(x + w, y, z), P(x + w, y + d, z)]; pts += T + L + R
            st = 'stroke="#3b2a20" stroke-opacity=".55" stroke-width=".55" stroke-linejoin="round"' if edge else ''
            for poly, sh in ((T, 0), (L, .13), (R, .27)):
                p = ' '.join('%.2f,%.2f' % q for q in poly); out.append(f'<polygon points="{p}" fill="{f}" {st}/>' + (f'<polygon points="{p}" fill="#2a1a30" fill-opacity="{sh}"/>' if sh else '<polygon points="%s" fill="#fff" fill-opacity=".12"/>' % p))
            if code: m = P(x + w / 2, y + d / 2, z + h); out.append(f'<g transform="matrix({C30:.3f},.5,-{C30:.3f},.5,{m[0]:.2f},{m[1]:.2f})"><text text-anchor="middle" y="{U * .23:.2f}" font-size="{U * .66:.1f}" class="cd">{code}</text></g>')
        x0 = min(p[0] for p in pts) - pad; x1 = max(p[0] for p in pts) + pad; y0 = min(p[1] for p in pts) - pad; y1 = max(p[1] for p in pts) + pad; w, h = x1 - x0, y1 - y0
        return f'<svg viewBox="{x0:.1f} {y0:.1f} {w:.1f} {h:.1f}" width="{w:.1f}" height="{h:.1f}">{"".join(out)}</svg>'
def order(q): # what is behind or below comes first
    n = len(q); after = [[] for _ in q]; need = [0] * n; E = 1e-6
    for i in range(n):
        for j in range(n):
            if i == j: continue
            a, b = q[i], q[j] # a before b?
            if a[0] + a[5] <= b[0] + E or a[1] + a[6] <= b[1] + E or a[2] + a[3] <= b[2] + E:
                if not (b[0] + b[5] <= a[0] + E or b[1] + b[6] <= a[1] + E or b[2] + b[3] <= a[2] + E): after[i].append(j); need[j] += 1
    left = set(range(n)); out = []
    while left:
        free = [i for i in left if need[i] == 0] or list(left); i = min(free, key=lambda i: (q[i][0] + q[i][1] + q[i][2], q[i][2])); left.discard(i); out.append(q[i])
        for j in after[i]: need[j] -= 1
    return out
def size(l): return max(x for x, _, _ in l) + 1, max(y for _, y, _ in l) + 1
def one(k, U=15): p = Pic(); p.cells(B[k][3], B[k][1], code=B[k][2]); return p.svg(U)
def beside(a, b, merged, U=19): # a behind on the left, b in front on the right
    vol = lambda k: (max(h for _, _, h in B[k][3]), len(B[k][3]))
    if vol(a) < vol(b): a, b = b, a # the lower one stands in front, so you see both
    A, Z = B[a][3], B[b][3]; wa, da = size(A); wb, db = size(Z); p = Pic(); fa, fb = B[a][1], B[b][1]; o = da - db if da > db else 0; Z = [(x, y + o, h) for x, y, h in Z]
    if not merged: p.cells(A, fa, code=B[a][2]); p.cells(Z, fb, wa, 0, code=B[b][2]); return p.svg(U)
    W, D = wa + wb, max(da, db); have = {(x, y): h for x, y, h in A}; have.update({(x + wa, y): h for x, y, h in Z}); l = [(x, y, have.get((x, y), F)) for x in range(W) for y in range(D)]; p.cells(l, (fa, fb)); return p.svg(U)
def tower(a, b, merged=False, fams=None, U=13): # a on top of b
    A, Z = (B[a][3], B[b][3]) if not fams else fams; fa, fb = (B[a][1], B[b][1]) if not fams else (a, b); ca, cb = ('', '') if fams else (B[a][2], B[b][2]); wa, da = size(A); wb, db = size(Z)
    if b == 'house' or (fams and wb * db == 1): Z = box(max(wa, 1), max(da, 1), 1); wb, db = size(Z) # a joined home, as wide as what it carries
    top = max(h for _, _, h in Z); flat = min(h for _, _, h in Z); W, D = max(wa, wb), max(da, db); p = Pic(); two = (fa, fb); p.cells(Z, two if merged else fb, code='' if merged else cb); z = math.ceil(top - 1e-6)
    if flat < z - 1e-6 or wa > wb or da > db: # posts and a platform of stone
        have = {(x, y): h for x, y, h in Z}
        for x, y in ((0, 0), (W - 1, 0), (0, D - 1), (W - 1, D - 1)):
            h = have.get((x, y), 0)
            if h < z: ox = .06 if x == 0 else .72; oy = .06 if y == 0 else .72; p.cube(x + ox, y + oy, h, z - h, 'stone', .22, .22)
        p.cube(0, 0, z, .16, two if merged else 'stone', W, D); z += .16
    p.cells(A, two if merged else fa, 0, 0, z, code='' if merged else ca); return p.svg(U)
esc = html.escape; num = {}; cards_side = []; cards_top = []; n = 0
for a, b, nm in TODAY: n += 1; num[('s', frozenset((a, b)))] = (n, 1); cards_side.append((n, a, b, nm, '', 1))
for a, b, nm, tx in SIDE: n += 1; num[('s', frozenset((a, b)))] = (n, 0); cards_side.append((n, a, b, nm, tx, 0))
for a, b, nm, tx in TOP: n += 1; num[('t', a, b)] = (n, 0); cards_top.append((n, a, b, nm, tx))
names = {frozenset((c[1], c[2])): c[3] for c in cards_side}
assert len(num) == n and all(a in B and b in B for _, a, b, *_ in cards_side + cards_top) and not any(a in NEVER or b in BARE for _, a, b, *_ in cards_top), 'wrong data'
sw = lambda c: f'<i class="sw" style="background:{COL[c]}"></i>'
arrow = '<svg class="ar" viewBox="0 0 20 14" width="17" height="12"><path d="M1 7h15M11 2l6 5-6 5" fill="none" stroke="#7a5638" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
pages = []
TURN = '<h2>Your turn</h2><p class="lead">Write down numbers, that is enough. Three things help me most:</p><div class="three"><div class="ex"><h3>Which are boring?</h3><p>If you would not smile when you find it by accident, it goes out.</p></div><div class="ex"><h3>Which do you love?</h3><p>Those get the most time, and the prettiest models.</p></div><div class="ex"><h3>What is missing?</h3><p>A pair that should be something, a building, or a whole scene.</p></div></div>'
foot = '<div class="leg">' + ''.join(f'<span>{sw(k)}{v}</span>' for k, v in FAM.items()) + f'<span><i class="sw st"></i>striped: the two have merged</span></div>'
def page(title, lead, body, cls=''): pages.append(f'<section class="{cls}"><h1>{title}</h1><p class="lead">{lead}</p>{body}<footer>{foot}<b>{len(pages) + 1}</b></footer></section>')
def chunks(l, k): return [l[i:i + k] for i in range(0, len(l), k)]
# 1: how to read it
def ex(p, h, t): return f'<div class="ex"><div class="pic">{p}</div><h3>{h}</h3><p>{t}</p></div>'
r = Pic(); r.cells(box(1, 1, 1), 'home'); r.cells(box(1, 1, F), 'green', 0, 0, 1)
r2 = Pic(); r2.cells(box(2, 2, 2), 'home'); r2.cells(box(1, 1, 1), 'home', 0, 0, 2); r2.cells([(1, 0, F), (0, 1, F), (1, 1, F)], 'road', 0, 0, 2)
r3 = Pic(); r3.cells(box(4, 4, 2), 'home'); r3.cells([(x, y, F) for x in range(4) for y in range(4) if x > 1 or y > 1], 'road', 0, 0, 2); r3.cells(box(2, 2, 2), 'meet', 0, 0, 2); r3.cells(box(1, 1, 2), 'meet', 0, 0, 4)
page('The guidebook of cubes', 'How buildings could react with each other in the empire. Everything here is a suggestion. Cross out what is boring.', '<div class="three">' +
 ex(beside('house', 'tavern', False, 24), '1. Before', 'Every building is made of plain cubes. The colour shows its kind, the two letters show which building it is. Its ground is as big as in the game; the heights are my guess.') +
 ex(beside('house', 'tavern', True, 24), '2. A real merge', 'Stripes in both colours: the two became something new, with its own name and its own look. These are rare and special. Every one has a number and a picture.') +
 ex(tower('garden', 'tavern', U=26), '3. On top', 'The same two give something different on top than beside each other. This is new and begins with the empire.') + '</div><h2>And everything else?</h2><p class="lead">Two buildings without a number still react a little, by themselves, like the edges of your canals. What happens depends only on their two colours, so there are just a few rules to remember. The twenty merges of today stay as they are. Everything new here would begin with the empire.</p><h2>How tall? The wider it is below, the taller it can grow</h2><div class="three low">' +
 ex(r.svg(24), 'One house', 'It carries a roof garden.') + ex(r2.svg(21), 'Four houses together', 'They carry one more house, with a path around it.') + ex(r3.svg(11.5), 'A whole block', 'It carries a street, and a tower on top of that. About 12 stories is the most.') + '</div>', 'first')
# 2: every building
page('All the buildings', 'Twenty that the game already has, all in the look of the empire by then. Six are new ideas for the empire, marked with a star.', '<div class="all">' + ''.join(f'<div class="b"><div class="pic">{one(k, 16)}' + (f'<img src="{thumb(v[4])}">' if v[4] else '') + f'</div><h4>{"<em>★</em> " if v[5] else ""}{esc(v[0])}</h4><p>{sw(v[1])}{FAM[v[1]]} · {v[2]}</p></div>' for k, v in B.items()) + '</div>')
# 3: the table beside
def table(kind):
    h = '<table class="mx"><tr><th></th>' + ''.join(f'<th class="v" style="background:{COL[B[k][1]]}"><span>{esc(B[k][0])}</span></th>' for k in IDS) + '</tr>'
    for i, a in enumerate(IDS):
        h += f'<tr><th style="background:{COL[B[a][1]]}">{esc(B[a][0])}</th>'
        for j, b in enumerate(IDS):
            if kind == 's':
                if j < i: h += '<td class="no"></td>'; continue
                q = num.get(('s', frozenset((a, b))))
            else:
                if a in NEVER or b in BARE: h += '<td class="x">–</td>'; continue
                q = num.get(('t', a, b))
            h += f'<td class="{"old" if q[1] else "new"}">{q[0]}</td>' if q else '<td>·</td>'
        h += '</tr>'
    return h + '</table>'
side_n = len(IDS) * (len(IDS) + 1) // 2; top_n = (len(IDS) - len(NEVER)) * (len(IDS) - len(BARE))
page('Beside each other: every pair', f'{side_n} pairs. A number is a real merge, and you find its picture on the next pages. <b class="k old">1</b> the game has it today. <b class="k new">21</b> it is new. A dot is a small reaction.', table('s'), 'mxp')
def fam_card(a, b, t, top):
    p = Pic(); X = {'home': box(1, 1, 1), 'food': box(1, 1, F), 'craft': box(1, 1, 1), 'water': box(1, 1, .5), 'green': box(1, 1, F), 'meet': box(1, 1, 1)}
    if top: s = tower(a, b, fams=(X[a], X[b] if b != 'home' else box(1, 1, 1)), U=17)
    else: p.cells(X[a], a); p.cells(X[b], b, 1, 0); s = p.svg(17)
    return f'<div class="s"><div class="pic">{s}</div><div><h4>{sw(a)}{FAM[a]} {"on" if top else "and"} {sw(b)}{FAM[b].lower()}</h4><p>{t}</p></div></div>'
page('Beside each other: the small reactions', 'What every pair with a dot does. It happens by itself, and nobody has to ask for it.', '<div class="small">' + ''.join(fam_card(a, b, S2[(a, b)], 0) for i, a in enumerate(A6) for b in A6[i:]) + '</div>')
def card(c, top): 
    n_, a, b, nm, tx = c[:5]; old = not top and c[5]; o = names.get(frozenset((a, b))) if top else None
    pic = (tower(a, b, U=18) + arrow + tower(a, b, True, U=18)) if top else (beside(a, b, False) + arrow + beside(a, b, True))
    return f'<div class="c"><div class="pic">{pic}</div><h4><b class="k {"old" if old else "new"}">{n_}</b> {esc(nm)}</h4><p class="of">{esc(B[a][0])} {"on top of" if top else "+"} {esc(B[b][0])}</p><p>{esc(tx)}' + (f' <i>Beside: {esc(o)}.</i>' if o else '') + '</p></div>'
l = chunks([c for c in cards_side if c[5]], 20)
for i, q in enumerate(l): page('Beside each other: what the game has today', 'These twenty stay exactly as they are.', '<div class="cards five">' + ''.join(card(c, 0) for c in q) + '</div>')
l = chunks([c for c in cards_side if not c[5]], 15)
for i, q in enumerate(l): page(f'Beside each other: new merges, {i + 1} of {len(l)}', 'Left the two buildings, right what they become.', '<div class="cards">' + ''.join(card(c, 0) for c in q) + '</div>')
page('On top of each other: every pair', f'{top_n} pairs. Read it like this: the row is on top, the column is below. A number is a real merge, a dot a small reaction. A line means it can\'t be: the Quarry, the Lumber Camp, the Fishing Hut and the Boat Builder stay on the ground, and nothing goes on top of a Windmill.', table('t'), 'mxp')
page('On top of each other: the small reactions', 'What every pair with a dot does. Above and below are never the same.', '<div class="small six">' + ''.join(fam_card(a, b, T2[(a, b)], 1) for a in A6 for b in A6) + '</div>')
l = chunks(cards_top, 15 if len(cards_top) % 15 == 0 or len(cards_top) % 15 > 6 else 17)
l = chunks(cards_top, 15)
for i, q in enumerate(l): page(f'On top of each other: merges, {i + 1} of {len(l)}', 'Left the two buildings, right what they become. The pale stone is a platform with pillars: it comes by itself where something needs to stand.', '<div class="cards">' + ''.join(card(c, 1) for c in q) + '</div>' + (TURN if i == len(l) - 1 else ''))
# scenes
def sc(f, U=11): p = Pic(); f(p); return p.svg(U * 2.15)
def plat(p, x, y, w, d, z, legs=True): p.cube(x, y, z, .2, 'stone', w, d)
def s1(p): # a wide platform with a street
    for x, y, c in ((0, 0, 'home'), (1, 0, 'home'), (2, 0, 'meet'), (3, 0, 'home'), (4, 0, 'craft'), (5, 0, 'home'), (0, 3, 'home'), (1, 3, 'food'), (2, 3, 'home'), (3, 3, 'home'), (4, 3, 'meet'), (5, 3, 'home')): p.cells(box(1, 1, 2), c, x, y)
    p.cells([(x, y, .1) for x in range(6) for y in (1, 2)], 'road'); plat(p, 0, 0, 6, 4, 2); p.cells([(x, y, .12) for x in range(6) for y in (1, 2)], 'road', 0, 0, 2.2)
    for x, c, h in ((0, 'home', 1), (1, 'meet', 2), (2, 'home', 1), (4, 'home', 2), (5, 'green', F)): p.cells(box(1, 1, h), c, x, 0, 2.2)
    for x, c, h in ((0, 'green', F), (2, 'home', 1), (3, 'green', F), (5, 'home', 1)): p.cells(box(1, 1, h), c, x, 3, 2.2)
def s2(p): # homes over a canal
    p.cells([(x, 1, .12) for x in range(7)], 'canal'); p.cells([(x, 0, .3) for x in range(7)], 'stone'); p.cells([(x, 2, .3) for x in range(7)], 'stone')
    for x in (2, 3, 4): p.cells(box(1, 1, 1), 'home', x, 0, .3); p.cells(box(1, 1, 1), 'home', x, 2, .3); p.cells(box(1, 1, 1), ('home', 'water'), x, 1, 1.3); p.cells(box(1, 1, 1), 'home', x, 0, 1.3)
    p.cells(box(1, 1, 1), 'home', 3, 1, 2.3)
def s3(p): # a courtyard
    for x in range(4):
        for y in range(4): p.cells(box(1, 1, .12 if 0 < x < 3 and 0 < y < 3 else (1 if (x == 3 or y == 3) else 2)), 'road' if 0 < x < 3 and 0 < y < 3 else 'home', x, y)
    p.cells(box(1, 1, .5), 'water', 1, 1, .12); p.cells(box(1, 1, F), 'green', 2, 2, .12)
def s4(p): # where two canals meet
    for i in range(7): p.cells([(i, 3, .12)], 'canal'); (i != 3) and p.cells([(3, i, .12)], 'canal')
    p.cells(box(2, 2, 2), ('meet', 'water'), 1, 1); p.cells([(0, 2, .3), (1, 0, .3), (2, 0, .3), (0, 1, .3)], 'stone'); p.cells(box(1, 1, 1), 'home', 5, 1); p.cells(box(1, 1, 2), 'home', 5, 0); p.cells(box(1, 1, 1), 'home', 1, 5); p.cells(box(1, 1, F), 'green', 5, 5)
    p.cube(4.1, 3.35, .12, .22, '#9a5b34', .7, .3); p.cube(3.35, 4.3, .12, .22, '#9a5b34', .3, .7)
def s5(p): # the hill
    n = 7
    for x in range(n):
        for y in range(n): p.cells(box(1, 1, 2), ('home', 'home', 'craft', 'home', 'food', 'home', 'meet')[(x * 3 + y * 5) % 7], x, y) if x in (n - 1,) or y in (n - 1,) or x == 0 or y == 0 else None
    p.cube(1, 1, 0, 2, 'home', 5, 5, edge=False) if False else None
    plat(p, 0, 0, n, n, 2); p.cells([(x, y, .1) for x in range(n) for y in range(n) if x == n - 1 or y == n - 1], 'road', 0, 0, 2.2)
    for x in range(5):
        for y in range(5):
            if x == 4 or y == 4: p.cells(box(1, 1, 1 + (x + y) % 2), ('home', 'meet', 'home', 'green', 'home')[(x * 2 + y) % 5], x, y, 2.2)
    p.cells([(5, 1, F), (5, 3, F), (1, 5, F), (3, 5, F)], 'green', 0, 0, 2.2)
    plat(p, 0, 0, 5, 5, 4.2); p.cells([(x, y, .1) for x in range(5) for y in range(5) if x in (3, 4) or y in (3, 4)], 'road', 0, 0, 4.4); p.cells([(3, 3, .5)], 'water', 0, 0, 4.5)
    p.cells([(4, 0, 1), (4, 2, F), (0, 4, 1), (2, 4, F)], 'green', 0, 0, 4.5); p.cells([(2, 0, 2), (2, 1, 1), (2, 2, 1), (1, 2, 1), (0, 2, 2)], 'home', 0, 0, 4.4); p.cells(box(2, 2, 3), 'meet', 0, 0, 4.4); p.cells(box(1, 1, 3), 'meet', 0, 0, 7.4)
def s6(p): # a bridge between two towers
    p.cells(box(2, 2, 5), 'home'); p.cells(box(2, 2, 5), 'meet', 6, 0); p.cells([(x, y, .1) for x in range(2, 6) for y in (0, 1)], 'road'); plat(p, 2, 0, 4, 2, 4); p.cells([(2, 0, F), (3, 0, F), (4, 0, F), (5, 0, F)], 'green', 0, 0, 4.2); p.cells(box(1, 1, F), 'green', 0, 0, 5); p.cells(box(1, 1, 2), 'meet', 6, 0, 5)
def s7(p): # water from level to level
    p.cells(box(2, 4, 4), 'home'); p.cells([(2, y, 2) for y in range(4)], 'home'); p.cells([(3, y, 1) for y in range(4)], 'stone'); p.cells([(0, 0, 1), (0, 1, 1), (0, 2, 1), (0, 3, 1)], 'water', 0, 0, 4); p.cells([(1, 1, .15), (1, 2, .15)], 'canal', 0, 0, 4); p.cube(2, 1, 2, 2.15, 'canal', .12, 2); p.cells([(2, 1, .15), (2, 2, .15)], 'canal', 0, 0, 2); p.cube(3, 1, 1, 1.15, 'canal', .12, 2); p.cells([(3, 1, .15), (3, 2, .15)], 'canal', 0, 0, 1); p.cells([(2, 0, F), (2, 3, F)], 'green', 0, 0, 2); p.cells([(3, 0, F), (3, 3, F)], 'green', 0, 0, 1); p.cube(4, 1, 0, 1.15, 'canal', .12, 2); p.cells([(4, y, .12) for y in range(4)], 'canal')
def s8(p): # a market under arches, a garden above
    for x in (0, 2, 4):
        for y in (0, 2): p.cube(x + .3, y + .3, 0, 2, 'stone', .4, .4)
    p.cells([(x, y, .1) for x in range(5) for y in range(3)], 'road'); [p.cells(box(1, 1, .7), 'meet', x, 1, .1) for x in (0, 2, 4)]; plat(p, 0, 0, 5, 3, 2); p.cells([(x, y, .6 if (x + y) % 3 == 0 else F) for x in range(5) for y in (0, 2)], 'green', 0, 0, 2.2); p.cells([(x, 1, .1) for x in range(5)], 'road', 0, 0, 2.2)
SC = [(s1, 'A street on top of a street', 'Twelve houses carry a wide platform. The old street below stays open, with lanterns, and a new one begins above it.', 11), (s5, 'The city as a hill', 'Three levels, wide below and narrow on top. One place is the highest, and you choose which.', 9), (s2, 'Homes over a canal', 'Houses on both sides, and one row on top of the water. Boats go through below.', 12), (s4, 'Where two canals meet', 'The tavern gets steps down to the water, and boats stop there.', 12), (s3, 'A courtyard', 'Houses all around a small square. It becomes a quiet yard with a fountain.', 15), (s6, 'A bridge between towers', 'Two tall places, and a green bridge between them.', 10), (s7, 'Water from level to level', 'An aqueduct on top, and the water falls down to your canal.', 12.5), (s8, 'A market under arches', 'Pillars, stalls in the shade, and a garden on the roof.', 13)]
for i, q in enumerate(chunks(SC, 4)): page(f'Bigger scenes, {i + 1} of 2', 'Not only pairs: whole places that grow out of a few simple cubes.', '<div class="scenes">' + ''.join(f'<div class="sc"><div class="pic">{sc(f, U)}</div><h3>{esc(t)}</h3><p>{esc(x)}</p></div>' for f, t, x, U in q) + '</div>')
css = '''@page{size:297mm 210mm;margin:0}*{box-sizing:border-box;margin:0;padding:0}@font-face{font-family:Al;font-weight:400;src:url(file://FONT/book-400.woff2)}@font-face{font-family:Al;font-weight:700;src:url(file://FONT/book-700.woff2)}@font-face{font-family:As;src:url(file://FONT/label-400.woff2)}@font-face{font-family:Asb;src:url(file://FONT/label-700.woff2)}
body{font:11pt Al,serif;color:#3b2a20;-webkit-print-color-adjust:exact;print-color-adjust:exact}section{width:297mm;height:210mm;padding:11mm 13mm 0;position:relative;overflow:hidden;background:#FBF6EA;page-break-after:always;display:flex;flex-direction:column}h1{font:700 22pt Al}h2{font:700 14pt Al;margin-top:5mm}h3{font:700 13pt Al;margin-top:1.5mm}h4{font:700 10.6pt Al;line-height:1.15}.lead{font-size:11.5pt;color:#6b5344;margin:.6mm 0 3mm;max-width:245mm;line-height:1.3}
footer{position:absolute;left:13mm;right:13mm;bottom:5mm;display:flex;justify-content:space-between;font:9pt As;color:#6b5344;border-top:.3mm solid #e2d5bc;padding-top:1.6mm}.leg span{margin-right:5mm}.sw{display:inline-block;width:3mm;height:3mm;border-radius:.6mm;margin-right:1.2mm;vertical-align:-.4mm;border:.2mm solid #0003}.st{background:repeating-linear-gradient(45deg,#F3C433 0 .7mm,#DB5142 .7mm 1.4mm)}
.pic{display:flex;align-items:flex-end;justify-content:center;gap:2mm}.cd{font-family:Asb;fill:#2b1c14}.three{display:grid;grid-template-columns:repeat(3,1fr);gap:7mm}.ex{background:#fff9;border:.3mm solid #eadfc8;border-radius:3mm;padding:3mm 5mm}.ex .pic{height:35mm}.ex p{font-size:10.6pt;line-height:1.3}.low .ex .pic{height:33mm}
.all{display:grid;grid-template-columns:repeat(7,1fr);gap:2.6mm}.b{background:#fff9;border:.3mm solid #eadfc8;border-radius:2.4mm;padding:2mm;text-align:center}.b .pic{height:21mm;gap:1mm}.b img{height:16mm}.b p{font:8.6pt As;color:#6b5344}em{font-style:normal;color:#d49a1c}
.mx{border-collapse:collapse;font:8.4pt As;margin-top:0}.mx td{width:8.6mm;height:5mm;text-align:center;border:.2mm solid #e4d8c0;color:#a08c74;background:#fffdf7}.mx th{font:8.4pt As;text-align:left;padding:0 1.5mm;border:.2mm solid #fff8;white-space:nowrap;color:#2b1c14}.mx .v{height:25mm;vertical-align:bottom;padding:1mm 0}.mx .v span{writing-mode:vertical-rl;transform:rotate(180deg)}.mx .no{background:none;border:0}.mx td.old,.k.old{background:#8a6a4c;color:#fff;font-family:Asb}.mx td.new,.k.new{background:#E8A71E;color:#2b1c14;font-family:Asb}.mx .x{background:#efe6d3;color:#c5b698}.k{font:9pt Asb;border-radius:1mm;padding:.2mm 1.4mm}
.small{display:grid;grid-template-columns:repeat(3,1fr);gap:2.4mm 5mm}.s{display:flex;gap:3mm;align-items:center;background:#fff9;border:.3mm solid #eadfc8;border-radius:2.4mm;padding:1.4mm 3mm;height:20.4mm}.s .pic{width:20mm;flex:none}.s p{font-size:10pt;line-height:1.2}.s h4 .sw{margin-right:1mm}.six{grid-template-columns:repeat(4,minmax(0,1fr));gap:2mm 2.6mm}.six .s{height:16.6mm;padding:1mm 2mm;gap:2mm}.six .s .pic{width:12mm}.six .s svg{max-height:15mm;width:auto}.six h4{font-size:9pt}.six p{font-size:9pt}
.cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:2.6mm}.c{position:relative;background:#fff9;border:.3mm solid #eadfc8;border-radius:2.4mm;padding:2mm 2.4mm;height:52mm;display:flex;flex-direction:column}.c .k{font-weight:400;vertical-align:.2mm}.c .pic{height:27mm;gap:1mm;align-items:center;margin-bottom:1mm}.c svg{max-width:23mm;max-height:27mm;height:auto}.c .ar{flex:none}.c p{font-size:9.6pt;line-height:1.2}.c .of{font:8.6pt As;color:#8a7360}.c i{color:#8a6a4c}.five .c{height:39.5mm}.five .c .pic{height:24mm}.five .c svg{max-height:23.5mm;width:auto}
.scenes{display:grid;grid-template-columns:1fr 1fr;gap:4mm}.sc{background:#fff9;border:.3mm solid #eadfc8;border-radius:3mm;padding:3mm 6mm;height:77mm}.sc .pic{height:55mm;align-items:center}.sc svg{max-height:55mm;width:auto}.sc p{font-size:10.6pt;line-height:1.25}'''.replace('FONT', GAME + '/fonts')
open(os.path.join(H, 'cubes.html'), 'w').write(f'<!doctype html><meta charset="utf-8"><title>The guidebook of cubes</title><style>{css}</style><svg width="0" height="0" style="position:absolute"><defs>{"".join(pats.values())}</defs></svg>' + ''.join(pages))
print(len(pages), 'pages', side_n, 'beside', top_n, 'on top', len(SIDE), 'new beside', len(TOP), 'new on top')
