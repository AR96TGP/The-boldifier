# Decorations of the empire. python empiredeco.py [name,name]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from marble import *; from royaldeco import step_
from deco import blooms
PAL.update(bronze='#E3B04B', bronze2='#C48F34', pot3='#CF7B52', pot4='#B9643F')
def emperorbanner():
    box((0, 0, .03), (.22, .22, .06), 'gwall3', 0); cyl((0, 0, .10), .075, .08, 'pale', bevel=0, n=12); cyl((0, 0, .62), .02, 1.05, 'gwall2', bevel=0, n=8); cyl((0, -.035, 1.08), .014, .40, 'gold2', rot=(0, math.pi / 2, 0), bevel=0, n=7); [ball((s * .205, -.035, 1.08), .024, 'gold', sub=1) for s in (-1, 1)]; ball((0, 0, 1.20), .05, 'gold', sub=2); [ball((s * .07, 0, 1.23), .045, 'gold', (1.5, .3, .6), sub=1) for s in (-1, 1)]
    pts = lambda i, j: (-.165 + .33 * i / 6, -.045 - .014 * math.sin(i * 1.3 + j * .6) * j / 5, 1.07 - .115 * j); put(mesh([pts(i, j) for j in range(6) for i in range(7)], [(j * 7 + i + 7, j * 7 + i + 8, j * 7 + i + 1, j * 7 + i) for j in range(5) for i in range(6)]), 'purp'); box((0, -.052, .49), (.34, .02, .03), 'gold', 0); [cyl((-.15 + i * .05, -.052, .45), .012, .06, 'gold2', bevel=0, n=5) for i in range(7)]
    ball((0, -.068, .80), .062, 'gold', (1, .25, 1), sub=2); [box((math.cos(a) * .098, -.064, .80 + math.sin(a) * .098), (.045, .012, .016), 'gold', 0, (0, -a, 0)) for a in [i * math.pi / 5 for i in range(10)]]
def marblecolumn():
    box((0, 0, .035), (.26, .26, .07), 'gwall3', 0); box((0, 0, .09), (.21, .21, .04), 'pale', 0); column(0, 0, .11, .78, .062); box((0, 0, .915), (.20, .20, .04), 'gwall2', 0); r = B(3)
    for i in range(26): t = i / 25; a = t * 9; ball((math.cos(a) * .072, math.sin(a) * .072, .10 + t * .62), .030, r.choice(('leafg', 'leaf2')), (1, 1, 1), sub=1)
    ball((0, 0, .985), .065, 'gold', sub=3)
def orangetree(): cyl((0, 0, .10), .10, .20, 'pot3', r2=.135, bevel=0, n=14); cyl((0, 0, .20), .15, .035, 'pot4', bevel=0, n=14); cyl((0, 0, .216), .12, .012, 'soil', bevel=0, n=12); round_tree(0, 0, .95, z=.18)
def firebowl():
    box((0, 0, .03), (.24, .24, .06), 'gwall3', 0); column(0, 0, .06, .42, .05); cyl((0, 0, .53), .06, .09, 'bronze2', r2=.17, bevel=0, n=14); cyl((0, 0, .585), .18, .03, 'bronze', bevel=0, n=14); cyl((0, 0, .60), .14, .01, 'ember', bevel=0, n=12)
    [ball((x, y, .60 + h * .45), .052 * s, 'shineflame' if s < 1 else 'shinegold', (.9, .9, h * 11), sub=2) for x, y, s, h in ((0, 0, 1.2, .24), (.06, .02, .9, .15), (-.055, .03, .9, .17), (.0, -.06, .8, .13))]
def mosaic():
    cyl((0, 0, .008), .46, .016, 'gwall2', bevel=0, n=28); r = B(6)
    for ring, (n, rr, ms) in enumerate(((24, .41, ('mosa', 'mosa', 'mosb')), (19, .33, ('gwall',)), (15, .255, ('purp', 'mosb')), (10, .175, ('gwall',)), (6, .10, ('mosa',)))): [box((math.cos(a) * rr, math.sin(a) * rr, .018), (.062, rr * math.tau / n * .82, .012), ms[i % len(ms)], 0, (0, 0, a)) for i, a in enumerate([k * math.tau / n for k in range(n)])]
    cyl((0, 0, .02), .055, .014, 'gold', bevel=0, n=10)
def marblebench(): [box((s * .22, 0, .08), (.07, .17, .16), 'pale', .01) for s in (-1, 1)]; box((0, 0, .18), (.62, .22, .05), 'gwall', .015); [cyl((s * .30, -.0, .235), .035, .22, 'gwall2', rot=(math.pi / 2, 0, 0), bevel=0, n=10) for s in (-1, 1)]; box((.02, 0, .215), (.34, .16, .03), 'purp', .01)
def goldhorse(): # it stands sideways on its stone, one leg up, so you always see that it is a horse
    box((0, 0, .05), (.70, .36, .10), 'gwall3', 0); box((0, 0, .20), (.62, .28, .22), 'gwall', 0); box((0, 0, .325), (.68, .34, .04), 'pale', 0); box((0, -.145, .20), (.34, .02, .11), 'purp', 0); z = .345; a, b = 'bronze', 'bronze2'
    ball((.02, 0, z + .33), .105, a, (1.75, .82, .92), sub=3); ball((.14, 0, z + .34), .102, a, (1, .9, 1), sub=3); ball((-.11, 0, z + .34), .10, a, (1, .88, 1.05), sub=3); bough((-.12, 0, z + .36), (-.23, 0, z + .57), .085, .05, a); ball((-.235, 0, z + .60), .052, a, (1.05, .8, 1), sub=3); bough((-.23, 0, z + .60), (-.335, 0, z + .535), .042, .030, a); ball((-.335, 0, z + .532), .031, a, sub=2); [cyl((-.215, s * .024, z + .665), .015, .06, a, r2=.003, bevel=0, n=5) for s in (-1, 1)]
    [ball((-.19 + i * .028, 0, z + .635 - i * .052), .036, b, (1, .55, 1.15), sub=1) for i in range(6)]; [bough((.16, s * .05, z + .28), (.19, s * .052, z + .13), .042, .024, a) for s in (-1, 1)]; [bough((.19, s * .052, z + .13), (.165, s * .052, z), .024, .022, a) for s in (-1, 1)]; bough((-.12, .05, z + .27), (-.12, .05, z), .034, .022, a); bough((-.12, -.05, z + .28), (-.235, -.05, z + .235), .034, .026, a); bough((-.235, -.05, z + .235), (-.215, -.05, z + .115), .025, .020, a); p = None
    for i in range(6): t = i / 5; q = (.225 + .10 * math.sin(t * 2.4), 0, z + .40 - .30 * t); p and bough(p, q, .038, .032, b); p = q
def victoryarch():
    for s in (-1, 1): box((s * .34, 0, .34), (.24, .26, .68), 'gwall', 0); box((s * .34, 0, .04), (.29, .31, .08), 'pale3', 0); [column(s * .34 + k * .085, -.145, .08, .56, .026) for k in (-1, 1)]; [column(s * .34 + k * .085, .145, .08, .56, .026) for k in (-1, 1)]; box((s * .34, 0, .70), (.30, .36, .05), 'pale', 0)
    p = lancet(.44, .92, 7)[2:]; p = [q for q in p]
    for y in (-.13, .13):
        for (xa, za), (xb, zb) in zip(p, p[1:]):
            if abs(xa - xb) > 1e-5: put(mesh([(xa, y, za), (xb, y, zb), (xb, y, .98), (xa, y, .98)], [(0, 1, 2, 3) if y * (xb - xa) < 0 else (3, 2, 1, 0)]), 'gwall')
            if y > 0: put(mesh([(xa, -.13, za), (xb, -.13, zb), (xb, .13, zb), (xa, .13, za)], [(0, 1, 2, 3)]), 'pale2')
    box((0, 0, 1.0), (1.0, .34, .05), 'pale', 0); box((0, 0, 1.12), (.92, .28, .20), 'gwall2', 0); box((0, 0, 1.235), (1.0, .34, .04), 'pale', 0); box((0, -.146, 1.12), (.42, .02, .11), 'purp', 0); box((0, .146, 1.12), (.42, .02, .11), 'purp', 0); [ball((s * .14 * k, y, 1.12), .026, 'gold', (1, .4, 1), sub=1) for s in (-1, 1) for k in (0, 1) for y in (-.16, .16)]
    [ball((s * .40, 0, 1.30), .05, 'gold', sub=2) for s in (-1, 1)]; [ball((x, 0, 1.33 + .035 * (x == 0)), .06, 'gold', (.8, .8, 1.3), sub=2) for x in (-.11, 0, .11)]; [ball((x, 0, 1.43 + .035 * (x == 0)), .035, 'gold', sub=2) for x in (-.11, 0, .11)]
TABLE_ = dict(emperorbanner=emperorbanner, marblecolumn=marblecolumn, orangetree=orangetree, firebowl=firebowl, mosaic=mosaic, marblebench=marblebench, goldhorse=goldhorse, victoryarch=victoryarch)
if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True); tot = {}
    for k in (sys.argv[1].split(',') if len(sys.argv) > 1 else TABLE_): begin(); shift.m = 0; kit.R.seed(5); TABLE_[k](); tot[k] = save('d_' + k, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'models', 'd_%s.glb' % k))
    print('triangles', tot)
