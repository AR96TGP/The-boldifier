# What you hold, dig and mend while you earn a new building. Each stands around (0, 0), the front looks to -y. python efforts.py [name,name]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from deco import *
PAL.update(pinred='#E4574A', pinyellow='#F4B93E', pinblue='#4E93D8', pingreen='#69B65A', damp='#6B4A30')
def pin(): cyl((0, 0, .3), .017, .6, 'timber', bevel=0, n=8); ball((0, 0, .012), .05, 'soil2', (1, 1, .5), sub=1)
def blades(): # turns round y, its middle is (0, 0, 0)
    for i, m in enumerate(('pinred', 'pinyellow', 'pinblue', 'pingreen')):
        a = i * math.pi / 2; c, s = math.cos(a), math.sin(a); p = lambda x, y, z: (x * c - z * s, y, x * s + z * c)
        v = [p(0, 0, 0), p(.23, 0, .0), p(.23, -.012, .19), p(.115, -.055, .10), p(0, -.03, .0)]; me = mesh(v + [(x, y + .012, z) for x, y, z in v], [(0, 1, 2, 3), (0, 3, 4), (5, 8, 7, 6), (5, 9, 8), (0, 5, 6, 1), (1, 6, 7, 2), (2, 7, 8, 3)]); put(me, m)
    ball((0, -.045, 0), .03, 'gold', sub=2); cyl((0, .03, 0), .012, .09, 'timber2', rot=(math.pi / 2, 0, 0), bevel=0, n=6)
def pole(): cyl((0, 0, .36), .018, .72, 'timber', bevel=0, n=8); ball((0, 0, .735), .032, 'gold', sub=1); ball((0, 0, .012), .055, 'soil2', (1, 1, .5), sub=1)
def cloth(): # hangs from x = 0 to the right, its middle is at the pole
    n = 7; v = []; f = []
    for i in range(n + 1): t = i / n; x = .36 * t; y = .03 * math.sin(t * 5.5); h = .11 * (1 - t * .55); v += [(x, y, h), (x, y, -h)]
    for i in range(n): f += [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2)]
    k = len(v); put(mesh(v + [(x, y + .012, z) for x, y, z in v], f + [tuple(k + q for q in reversed(g)) for g in f]), 'pinred')
def dug(m, z): q = B(3); cyl((0, 0, z), .17, .03, m, bevel=.008, n=18); [ball((math.cos(a) * .2, math.sin(a) * .2, .025), .055 + .02 * q.random(), ('soil', 'soil2')[i % 2], (1, 1, .7), lump=.2, sub=2) for i, a in enumerate([j * .63 for j in range(10)])]; ball((.3, .08, .04), .1, 'soil2', (1.1, .9, .7), lump=.25)
def hole(): dug('damp', .012)
def spring(): dug('water', .022); [ball((x, y, .05), .02, 'water', sub=1) for x, y in ((.03, .02), (-.05, .05), (.01, -.06))]
def post():
    [(cyl((x, y, .1), .05, .7, 'timber', bevel=.012, n=12), ball((x, y, .455), .05, 'timber2', (1, 1, .5), sub=1)) for x, y in ((-.12, .05), (.12, .05), (0, -.1))]
    [cyl((0, 0, z), .175, .03, 'sack', bevel=.01, n=16) for z in (.3, .335)]
def boat(): n = len(CUR); rowboat(0, 0, 0, .06, 'wood2'); turn(n, 0, 0, .5, 1); box((.16, -.05, .14), (.03, .14, .09), 'soil', .01, (0, .2, .5)); plank = [box((-.36 + .03 * i, .1 + .02 * i, .03 + .035 * i), (.42, .08, .03), 'timber', .008, (0, 0, .5 + i * .16)) for i in range(3)]; tuft(.28, .2)
def seeds():
    q = B(9)
    for i in range(13):
        a = i * 2.4; r = .05 + .26 * (i / 13); x, y, h = math.cos(a) * r, math.sin(a) * r, .2 + .14 * q.random(); cyl((x, y, h / 2), .008, h, 'leafg', bevel=0, n=5); m = ('gold', 'pumpkin', 'white')[i % 3]
        [ball((x + math.cos(b) * .032, y + math.sin(b) * .032, h), .02, m, sub=1) for b in (0, 1.26, 2.51, 3.77, 5.03)]; ball((x, y, h + .01), .021, 'timber2', sub=1); ball((x * .8, y * .8, .04), .05, 'leafg', (1, 1, .7), sub=1)
EFFORTS = {k: (f, 1, 1) for k, f in dict(pin=pin, blades=blades, pole=pole, cloth=cloth, hole=hole, spring=spring, post=post, boat=boat, seeds=seeds).items()}
if __name__ == '__main__': recipes.export(EFFORTS, sys.argv[1].split(',') if len(sys.argv) > 1 else EFFORTS, '', 'e_')
