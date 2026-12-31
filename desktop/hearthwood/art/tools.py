# What you hold, dig and mend while you earn a new building, drawn by hand. The same places and sizes as efforts.py. python tools.py part parts [folder] [names]
import folk; from folk import *
PAL.update(pinred='#E4574A', pinyellow='#F4B93E', pinblue='#4E93D8', pingreen='#69B65A', damp='#6B4A30')
def lump(k, p, s, m): k.rock(p[0], p[1], s * 1.9, s * 1.7, s * 1.35, m, soft=s * .18, z=p[2] - s * .55)
def clods(k, n, r, z=.0, m=('soil', 'soil2'), s=.05): [lump(k, (cos(a) * r * q, sin(a) * r * q, z + s * .3), s * R.uniform(.6, 1.15), m[i % 2]) for i, a in enumerate([2 * pi * j / n + R.uniform(-.1, .1) for j in range(n)]) for q in [R.uniform(.92, 1.12)]]
def pin():
    with Fine() as k: k.pipe([(0, 0, 0), (.003, 0, .3), (0, 0, .59)], [.019, .017, .015], 'timber', 9); k.lathe(0, 0, [(.021, .565), (.024, .575), (.020, .590), (.0, .598)], 'gold2', 10); clods(k, 6, .035, 0, s=.028); [k.pipe([(cos(t) * .0195, sin(t) * .0195, .2 + .004 * t) for t in [2 * pi * i / 10 for i in range(26)]], .0035, 'rope' if 'rope' in PAL else 'sack', 5)]
def blades():
    with Fine() as k:
        for i, m in enumerate(('pinred', 'pinyellow', 'pinblue', 'pingreen')):
            a = i * pi / 2; c, s = cos(a), sin(a); p = lambda x, y, z: V((x * c - z * s, y, x * s + z * c)); G = lambda u, v: p(.232 * u, -.085 * sin(pi * v) * (1 - u * .55) * (.35 + .65 * u) - .004, .195 * v * u + .012 * sin(pi * u) * (1 - v)) # folded paper, bulging where the wind sits
            for u in range(5):
                for v in range(5):
                    q = [G((u + a_) / 5, (v + b_) / 5) for a_, b_ in ((0, 0), (1, 0), (1, 1), (0, 1))]; q = q[1:] if u == 0 else q; n = (q[1] - q[0]).cross(q[2] - q[0]).normalized(); n = n if n.y < 0 else -n; k.poly(q, n, mul(col(m), 1.03 - .05 * (v == 4))); k.poly([w + V((0, .006, 0)) for w in q], -n, mul(col(m), .78))
            k.pipe([G(t / 6, 1) for t in range(1, 7)], .0045, mul(col(m), .85), 5); k.pipe([p(0, .010, 0), p(.225, .008, .004)], [.0075, .005], 'wood', 6)
        k.pipe([(0, .08, 0), (0, -.035, 0)], .012, 'timber2', 9); k.pipe([(0, -.030, 0), (0, -.052, 0), (0, -.062, 0)], [.030, .026, .010], 'gold', 12)
def pole():
    with Fine() as k: k.pipe([(0, 0, 0), (.004, 0, .36), (0, 0, .71)], [.021, .018, .016], 'timber', 9); k.lathe(0, 0, [(.020, .700), (.026, .706), (.018, .714), (.030, .728), (.032, .742), (.020, .762), (.0, .770)], 'gold', 12); clods(k, 8, .045, 0, s=.032); [k.pipe([(cos(t) * .020, sin(t) * .020, z + .003 * t) for t in [2 * pi * i / 10 for i in range(22)]], .0038, 'sack', 5) for z in (.52, .66)]; k.leafy((.05, -.02, .0), .03, 6)
def cloth():
    with Fine() as k:
        n = 14; g = lambda t, v: V((.36 * t, .034 * sin(t * 5.5 + v * .5) * (.3 + t), (.11 * (1 - t * .55)) * v)); m = lambda t: col('white') if .28 < t < .42 else col('pinred')
        for i in range(n):
            for j in range(4):
                q = [g((i + a_) / n, -1 + (j + b_) / 2) for a_, b_ in ((0, 0), (1, 0), (1, 1), (0, 1))]; w = (q[1] - q[0]).cross(q[2] - q[0]).normalized(); w = w if w.y < 0 else -w; k.poly(q, w, mul(m((i + .5) / n), .97 + .06 * ((i + j) % 2))); k.poly([a + V((0, .006, 0)) for a in q], -w, mul(m((i + .5) / n), .80))
        [k.pipe([g(i / 7, s) for i in range(8)], .0042, 'gold2', 5) for s in (-1, 1)]; k.pipe([(0, 0, -.115), (0, 0, .115)], .007, 'sack', 6); [k.pipe([(-.018, -.004, z), (.004, -.002, z)], .005, 'sack', 5) for z in (-.09, .09)]; k.pipe([g(1, 0), g(1, 0) + V((.030, -.004, -.012)), g(1, 0) + V((.034, -.002, -.05))], [.004, .006, .002], 'gold', 5)
def dug(k, water=False):
    k.lathe(0, 0, [(.200, .034), (.180, .040), (.160, .020), (.120, .008), (.0, .006)], 'damp', 22); clods(k, 15, .205, .012, s=.056); clods(k, 9, .255, 0, s=.030); [lump(k, (.33 + cos(a) * .05 * i / 4, .08 + sin(a) * .05 * i / 4, .035 + .02 * (i < 2)), .055, ('soil2', 'soil')[i % 2]) for i, a in enumerate([2.4 * j for j in range(8)])]
    k.pipe([(.30, .10, .06), (.345, .16, .38)], .0105, 'wood', 8); k.pipe([(.310, .175, .385), (.380, .150, .385)], .0095, 'wood', 7); k.poly([(.268, .070, .075), (.330, .060, .080), (.318, .040, -.0), (.290, .034, -.02), (.262, .048, .0)], V((-.2, -1, .3)).normalized(), 'iron2'); k.poly([(.268, .078, .075), (.330, .068, .080), (.318, .048, -.0), (.290, .042, -.02), (.262, .056, .0)][::-1], V((.2, 1, -.3)).normalized(), 'iron2')
    if water: k.lathe(0, 0, [(.166, .024), (.0, .027)], 'water', 22); [k.pipe([(x + cos(t) * r, y + sin(t) * r, .028) for t in [2 * pi * i / 14 for i in range(15)]], .0035, 'foam' if 'foam' in PAL else 'white', 4, False) for x, y, r in ((.02, .01, .035), (.02, .01, .068), (-.07, .05, .025))]; [k.ball(x, y, z, r, 'water', 8) for x, y, z, r in ((.02, .01, .040, .024), (.035, .0, .066, .012), (.008, .02, .080, .009), (-.07, .05, .036, .014))]
def hole():
    with Fine() as k: dug(k)
def spring():
    with Fine() as k: dug(k, True)
def post():
    with Fine() as k:
        for x, y, h in ((-.12, .05, .455), (.12, .05, .470), (0, -.10, .440)): k.pipe([(x, y, -.25), (x + .004, y, .1), (x, y, h)], [.053, .051, .047], 'timber', 11); k.lathe(x, y, [(.050, h - .035), (.054, h - .028), (.054, h - .012), (.049, h - .006)], 'iron2', 12); k.lathe(x, y, [(.046, h), (.030, h + .012), (.0, h + .016)], 'wood', 11)
        ring_ = lambda z, o: [(cos(a) * r, sin(a) * r * .98, z + o * sin(a * 2)) for a in [2 * pi * i / 24 for i in range(25)] for r in [.170 + .012 * cos(3 * a - .5 * pi)]]
        [k.pipe(ring_(z, .004), .0145, ('sack', 'sack2' if 'sack2' in PAL else 'sack')[i % 2], 7, False) for i, z in enumerate((.285, .312, .339))]; k.pipe([(.10, -.14, .31), (.13, -.18, .27), (.12, -.185, .19)], [.012, .012, .010], 'sack', 7); [k.pipe([(.12, -.185, .195), (.12 + d, -.19, .16)], [.006, .002], 'sack', 4) for d in (-.012, 0, .012)]
def boat():
    n = len(CUR); rowboat(0, 0, 0, .06, 'wood2'); turn(n, 0, 0, 0, .5)
    with Fine() as k:
        k.ao = .1; k.poly([(.150 + cos(a) * .012, -.05 + cos(a) * r - .0, .14 + sin(a) * r * .8) for i, a in enumerate([2 * pi * j / 11 for j in range(11)]) for r in [(.075, .045)[i % 2]]], V((1, -.4, .2)).normalized(), 'soil')
        for i in range(3): k.box(-.57 + .03 * i, -.15 + .03 * i, .06 + .02 * i, .14 + .02 * i, .015 + .035 * i, .045 + .035 * i, ('timber', 'wood', 'timber2')[i], .006)
        k.pipe([(.24, .22, .02), (.30, .16, .02)], .010, 'wood', 7); k.box(.285, .325, .125, .165, .0, .045, 'iron2', .006); clods(k, 4, .06, 0, ('wood', 'wood2'), .02); k.leafy((.28, .28, .0), .05, 9)
def seeds():
    with Fine() as k:
        k.ao = .12; q = B(9); k.lathe(0, 0, [(.36, .0), (.34, .018), (.0, .022)], 'damp', 20)
        for i in range(13):
            a = i * 2.4; r = .05 + .26 * (i / 13); x, y, h = cos(a) * r, sin(a) * r, .2 + .14 * q.random(); k.pipe([(x * .9, y * .9, 0), (x * .95, y * .95, h * .5), (x, y, h)], [.007, .006, .005], 'leafg', 5); m = ('gold', 'pumpkin', 'white')[i % 3]; T = V((cos(a) * .35, sin(a) * .35 - .25, 1)).normalized(); u = T.cross(V((1, 0, 0))).normalized(); w = T.cross(u); c = V((x, y, h))
            [k.leaf_(tuple(c + d * .012), tuple(d + T * .25), tuple(T), .042, .026, tint(m, .03), .15) for b in [2 * pi * j / 8 for j in range(8)] for d in [u * cos(b) + w * sin(b)]]; k.ball(*(c + T * .006), .0165, 'timber2' if m != 'white' else 'gold', 8, .7); [k.leaf_((x * .95, y * .95, h * f), (cos(b), sin(b), .6), (0, 0, 1), .070, .024, ('leafg', 'leaf2')[j], .2) for j, (f, b) in enumerate(((.30, a + 1), (.52, a + 3.6)))]
EFFORTS = {'e_' + k: (f, 1, 1) for k, f in dict(pin=pin, blades=blades, pole=pole, cloth=cloth, hole=hole, spring=spring, post=post, boat=boat, seeds=seeds, hive=lambda: props.hive(0, 0, 1.3)).items()}
if __name__ == '__main__': fine.make(EFFORTS)
