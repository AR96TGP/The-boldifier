# Decorations of the kingdom. python royaldeco.py [name,name]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from gothic import *; import gothic, deco
from deco import blooms
PAL.update(lionst='#C9C3B8', lionst2='#A89F92', lionst3='#B9AF9F', steel='#A9B4C2', steel2='#7F8B9C', waterc='#7CC4D8', topi='#5E9A45', topi2='#73AE52')
def step_(r=.17, h=.16): box((0, 0, .025), (r * 2.4, r * 2.4, .05), 'gwall3', 0); box((0, 0, .05 + h / 2), (r * 1.8, r * 1.8, h), 'gwall', 0); box((0, 0, .06 + h), (r * 2.05, r * 2.05, .035), 'pale', 0); return .077 + h
def royalbanner(): # a tall pole, a golden cloth with the blue crest, moving a little
    box((0, 0, .03), (.20, .20, .06), 'gwall3', 0); box((0, 0, .075), (.13, .13, .04), 'pale', 0); cyl((0, 0, .60), .019, 1.05, 'pale', bevel=0, n=8); finial(0, 0, 1.12, 1.3); cyl((0, -.035, 1.03), .013, .34, 'gold2', rot=(0, math.pi / 2, 0), bevel=0, n=7); [ball((s * .175, -.035, 1.03), .02, 'gold', sub=1) for s in (-1, 1)]
    pts = lambda i, j: (-.145 + .29 * i / 6, -.045 - .012 * math.sin(i * 1.3 + j * .5) * j / 5, 1.02 - .095 * j - (.085 * (1 - abs(i - 3) / 3) if j == 5 else 0)); put(mesh([pts(i, j) for j in range(6) for i in range(7)], [(j * 7 + i + 7, j * 7 + i + 8, j * 7 + i + 1, j * 7 + i) for j in range(5) for i in range(6)]), 'goldc')
    v = [(-.075, .10), (.075, .10), (.075, -.01), (0, -.10), (-.075, -.01)]; put(mesh([(x, -.064, .80 + z) for x, z in v], [(0, 4, 3, 2, 1)]), 'crest'); ball((0, -.068, .82), .028, 'gold', (1, .3, 1), sub=2); [ball((x, -.068, .855), .014, 'gold', (1, .3, 1), sub=1) for x in (-.03, 0, .03)]
def lion(): # sitting, very proud, with a shield and a big round mane
    z = step_(.16, .13); a, b = 'lionst', 'lionst2'; ball((0, .06, z + .13), .12, a, (.85, 1.0, 1.05), sub=4); ball((0, -.03, z + .20), .095, a, (.90, .85, 1.25), sub=4); [ball((s * .085, .07, z + .065), .066, a, (.7, 1.25, .95), sub=3) for s in (-1, 1)]; [cyl((s * .052, -.10, z + .09), .030, .18, a, bevel=.01, n=12) for s in (-1, 1)]; [ball((s * .052, -.125, z + .022), .036, a, (1, 1.3, .7), sub=2) for s in (-1, 1)]
    h = z + .38; [ball((math.cos(t) * .108, -.055 - .012 * (i % 2), h + math.sin(t) * .108), .050, (b, 'lionst3')[i % 2], (1, .75, 1), sub=2) for i, t in enumerate([k * math.tau / 13 + .2 for k in range(13)])]; ball((0, -.02, h), .118, b, (1, .8, 1), sub=3)
    ball((0, -.095, h), .082, a, (1, .75, .98), sub=4); [ball((s * .021, -.160, h - .030), .027, 'pale', (1, .8, .8), sub=2) for s in (-1, 1)]; ball((0, -.150, h - .052), .020, a, (1, .8, .8), sub=2); box((0, -.158, h + .012), (.030, .03, .055), a, .01); ball((0, -.184, h - .006), .014, 'hair3', (1.4, .7, .8), sub=2); [ball((s * .034, -.156, h + .024), .0105, 'hair3', sub=2) for s in (-1, 1)]; [ball((s * .036, -.158, h + .044), .014, b, (1.5, .5, .5), sub=1) for s in (-1, 1)]; [ball((s * .078, -.075, h + .088), .026, a, (1, .6, 1), sub=2) for s in (-1, 1)]
    p = None
    for k in range(7): # the tail lies round him, with a tuft
        t = k / 6; q = Vector((.02 + .15 * math.sin(t * 2.2), .17 - .12 * t * t, z + .025 + .01 * t)); p and (lambda v, c: setattr(cyl(c, .014, v.length * 1.2, a, bevel=0, n=7), 'rotation_euler', v.to_track_quat('Z', 'Y').to_euler()))(q - p, (p + q) / 2); p = q
    ball((.165, .035, z + .035), .030, b, (.8, 1.3, .8), sub=2); cyl((0, -.03, h + .150), .055, .03, 'gold', bevel=0, n=12); [cyl((math.cos(t) * .05, -.03 + math.sin(t) * .05, h + .178), .014, .035, 'gold', r2=.002, bevel=0, n=5) for t in [k * math.tau / 6 for k in range(6)]]
    put(mesh([(x, -.172, z + .115 + y) for x, y in ((-.050, .06), (.050, .06), (.050, -.02), (0, -.08), (-.050, -.02))], [(0, 4, 3, 2, 1), (0, 1, 2, 3, 4)]), 'goldc'); put(mesh([(x, -.176, z + .118 + y) for x, y in ((-.032, .042), (.032, .042), (.032, -.012), (0, -.052), (-.032, -.012))], [(0, 4, 3, 2, 1), (0, 1, 2, 3, 4)]), 'crest')
def knight(): # an old suit of armour that nobody dares to move
    z = step_(.13, .08); [cyl((s * .035, 0, z + .09), .030, .18, 'steel', r2=.036, bevel=0, n=9) for s in (-1, 1)]; [ball((s * .035, -.02, z + .018), .035, 'steel2', (1, 1.5, .6), sub=2) for s in (-1, 1)]; cyl((0, 0, z + .20), .080, .07, 'steel2', r2=.062, bevel=0, n=10); cyl((0, 0, z + .30), .066, .16, 'steel', r2=.088, bevel=.015, n=12); [ball((s * .105, 0, z + .36), .044, 'steel2', sub=2) for s in (-1, 1)]; [cyl((s * .115, -.02, z + .275), .025, .15, 'steel', bevel=0, n=8) for s in (-1, 1)]; [ball((s * .11, -.05, z + .20), .028, 'steel2', sub=2) for s in (-1, 1)]
    ball((0, 0, z + .455), .066, 'steel', (1, 1.05, 1.15)); box((0, -.062, z + .465), (.085, .02, .013), 'hair3', 0); [box((0, -.066, z + .435 - i * .016), (.04, .012, .006), 'hair3', 0) for i in range(2)]; [ball((0, .02 + i * .022, z + .555 - i * i * .009), .027 - i * .002, 'crest', sub=1) for i in range(5)]
    cyl((.125, -.085, z + .30), .011, .66, 'oakb', bevel=0, n=6); cyl((.125, -.085, z + .67), .024, .11, 'steel', r2=.001, bevel=0, n=4); box((.125, -.085, z + .60), (.075, .012, .018), 'gold2', 0); put(mesh([(x - .115, -.098, z + .26 + y) for x, y in ((-.058, .08), (.058, .08), (.058, -.03), (0, -.10), (-.058, -.03))], [(0, 4, 3, 2, 1), (0, 1, 2, 3, 4)]), 'goldc'); put(mesh([(x - .115, -.102, z + .265 + y) for x, y in ((-.034, .045), (.034, .045), (.034, -.02), (0, -.06), (-.034, -.02))], [(0, 4, 3, 2, 1)]), 'crest')
def rosegate(): # a pointed arch full of roses
    for s in (-1, 1): box((s * .30, 0, .04), (.13, .15, .08), 'gwall3', 0); box((s * .30, 0, .31), (.075, .085, .48), 'pale', 0); box((s * .30, 0, .55), (.10, .11, .035), 'pale2', 0); pinnacle(s * .30, 0, .56, 'crest', .085, .045)
    n = 9; R_ = .60
    for s in (-1, 1):
        for i in range(n):
            a = i / n * math.pi / 3; b = (i + 1) / n * math.pi / 3; p = [(s * (R_ * math.cos(t) - .30), R_ * math.sin(t) * .80 + .55) for t in (a, b)]; (x0, z0), (x1, z1) = p; L = math.hypot(x1 - x0, z1 - z0); box(((x0 + x1) / 2, 0, (z0 + z1) / 2), (.055, .075, L * 1.12), ('pale', 'pale2')[i % 2], 0, (0, math.atan2(x1 - x0, z1 - z0), 0))
    finial(0, 0, .97, 1.2); r = B(5)
    for s in (-1, 1):
        for i in range(17):
            t = i / 16; x, z = (s * .30, .08 + t * 1.5 * .32) if t < .62 else (s * (R_ * math.cos((t - .62) / .38 * 1.0) - .30), R_ * math.sin((t - .62) / .38 * 1.0) * .80 + .55); q = (x + r.uniform(-.03, .03), r.choice((-.05, .05)) + r.uniform(-.015, .015), z); ball(q, .036, r.choice(('leafg', 'leaf2')), (1, .7, 1), sub=1); (i % 2 == 0) and ball((q[0], q[1] * 1.45, q[2] + .012), .026, r.choice(('rose', 'white', 'rose', 'heart')), sub=1)
def royalfountain():
    n = 8; k = lambda r, z: [(r * math.cos(math.pi / 8 + i * math.pi / 4), r * math.sin(math.pi / 8 + i * math.pi / 4), z) for i in range(n)]
    def ring_(r0, r1, z0, z1, m): v = k(r0, z0) + k(r0, z1) + k(r1, z1) + k(r1, z0); put(mesh(v, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(3) for i in range(n)]), m)
    ring_(.42, .35, 0, .13, 'gwall'); ring_(.44, .335, .13, .165, 'pale'); put(mesh(k(.36, .115), [tuple(range(n))]), 'waterc'); [box((.42 * math.cos(math.pi / 8 + i * math.pi / 4), .42 * math.sin(math.pi / 8 + i * math.pi / 4), .09), (.055, .055, .18), 'pale2', 0, (0, 0, math.pi / 8 + i * math.pi / 4)) for i in range(n)]
    cyl((0, 0, .20), .075, .22, 'gwall2', bevel=0, n=8); cyl((0, 0, .33), .07, .05, 'pale', r2=.20, bevel=0, n=8); cyl((0, 0, .362), .205, .02, 'pale2', bevel=0, n=8); cyl((0, 0, .374), .175, .006, 'waterc', bevel=0, n=8); cyl((0, 0, .46), .045, .18, 'gwall2', bevel=0, n=8); [box((.05 * math.cos(a), .05 * math.sin(a), .47), (.022, .022, .19), 'pale', 0, (0, 0, a)) for a in [i * math.pi / 2 for i in range(4)]]; cyl((0, 0, .66), .075, .22, 'crest', r2=.004, bevel=0, n=8); cyl((0, 0, .555), .082, .02, 'pale', bevel=0, n=8); finial(0, 0, .755, 1.2)
    for i in range(8): # the water falls in small bows
        a = i * math.pi / 4; p = None
        for j in range(6): t = j / 5; q = Vector((math.cos(a) * (.18 + .11 * t), math.sin(a) * (.18 + .11 * t), .375 + .06 * t - .32 * t * t)); p and (lambda v, c: setattr(cyl(c, .011, v.length * 1.15, 'white', bevel=0, n=5), 'rotation_euler', v.to_track_quat('Z', 'Y').to_euler()))(q - p, (p + q) / 2); p = q
def balustrade(): box((0, 0, .03), (.92, .10, .06), 'pale2', 0); box((0, 0, .235), (.92, .085, .04), 'pale', 0); [cyl((x, 0, .135), .017, .17, 'gwall2', r2=.013, bevel=0, n=6) for x in [-.36 + i * .12 for i in range(7)] if abs(abs(x) - .42) > .01]; [(box((x, 0, .15), (.085, .12, .30), 'pale', 0), box((x, 0, .305), (.105, .14, .025), 'pale2', 0), ball((x, 0, .345), .038, 'gold', sub=2)) for x in (-.42,)]
def royallamp(): # three lights on one pole
    box((0, 0, .03), (.19, .19, .06), 'gwall3', 0); box((0, 0, .08), (.13, .13, .05), 'pale', 0); cyl((0, 0, .46), .022, .74, 'pale', bevel=0, n=8); cyl((0, 0, .36), .034, .03, 'gold2', bevel=0, n=8); finial(0, 0, .94, 1.1)
    def light(x, z, s=1.0): box((x, 0, z), (.075 * s, .075 * s, .10 * s), 'glow', 0, taper=1.25); cyl((x, 0, z + .085 * s), .078 * s, .08 * s, 'crest', r2=.008, bevel=0, n=4, rot=(0, 0, math.pi / 4)); box((x, 0, z - .058 * s), (.06 * s, .06 * s, .018), 'gold2', 0)
    light(0, .87); [(light(s * .17, .70, .9), cyl((s * .085, 0, .60), .012, .17, 'pale', rot=(0, math.pi / 2, 0), bevel=0, n=6), cyl((s * .17, 0, .62), .012, .05, 'pale', bevel=0, n=6)) for s in (-1, 1)]
def crownhedge(): # the gardener's masterpiece: a crown of box tree
    box((0, 0, .05), (.40, .40, .10), 'gwall', 0); box((0, 0, .108), (.44, .44, .025), 'pale', 0); [ball((s * .20, t * .20, .15), .026, 'gold', sub=1) for s in (-1, 1) for t in (-1, 1)]; ball((0, 0, .20), .165, 'topi', (1, 1, .75), lump=.05); r = 7
    for i in range(12): a = i * math.pi / 6; ball((.155 * math.cos(a), .155 * math.sin(a), .33), .062, ('topi', 'topi2')[i % 2], (1, 1, 1.2), lump=.08)
    for i in range(6): a = i * math.pi / 3; x, y = .165 * math.cos(a), .165 * math.sin(a); cyl((x, y, .45), .058, .16, 'topi2', r2=.012, bevel=.01, n=8); ball((x, y, .545), .030, ('gold', 'rose')[i % 2], sub=1)
    ball((0, 0, .36), .11, 'crest', (1, 1, .9), sub=3)
TABLE_ = dict(royalbanner=royalbanner, lion=lion, knight=knight, rosegate=rosegate, royalfountain=royalfountain, balustrade=balustrade, royallamp=royallamp, crownhedge=crownhedge)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); tot = {}
    for k in (sys.argv[1].split(',') if len(sys.argv) > 1 else TABLE_): begin(); shift.m = 0; kit.R.seed(5); TABLE_[k](); tot[k] = save('d_' + k, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models', 'd_%s.glb' % k))
    print('triangles', tot)
