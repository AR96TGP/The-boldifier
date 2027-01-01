# What grows and lies in the grass: bushes, rocks, stones, reeds, ferns, lilies, flowers, mushrooms, logs. python wild.py part parts [folder] [names]   (the trees come from grow.js and trees.py)
import fine, sharp; from village import *; from ornament import E, Z, cos, sin
from sculpt import *; from props import *; from fine import *
PAL.update(rock='#ABA6A6', rock2='#98949A', rock3='#C0B9B2', mosscol='#8FB35F', berry='#D8504E', reed='#8DAF5B', reed2='#A3BE66', reedtop='#8A5B3C', yellow='#F4CB5C', lilac='#B9A2DE', lilac2='#9C82CC', fernc='#93C265', fern2='#79AE52', poppy='#DE4F45', stem='#7DA651', daisy='#FBF6EC', petalw='#F7DDE4', lilypad='#79B765', bark='#8E5A3C', ringa='#E6BE7E', ringb='#C99559')
for f_ in (flower_, leaf_, log_, bush_): setattr(Fine, f_.__name__, f_)
def blades(k, x, y, n=5, h=.07, r_=.02, c=('stem', 'fernc')): # a few blades of grass at the foot of something
    for i in range(n): a = 2.4 * i + R.uniform(-.5, .5); e = E(a); w = E(a + pi / 2) * .0055; o = V((x, y, 0)) + e * r_ * R.random(); q = h * R.uniform(.7, 1.15); k.poly([o - w, o + w, o + e * q * .22 + Z * q * .6 + w * .6, o + e * q * .55 + Z * q, o + e * q * .22 + Z * q * .6 - w * .6], (Z * .9 - e * .5).normalized(), tint(c[i % 2], .03))
def moss(k, parts, faces=170): k.body([('e', p, r, 'mosscol') for p, r in parts], .012, 4, faces)
def bush(n):
    with Fine() as k:
        k.ao = .75; L = ((0, 0, .115, .105), (.115, -.03, .085, .080), (-.105, .02, .080, .078), (.015, .095, .085, .080), (-.02, -.095, .070, .070), (.03, .01, .175, .066)) if n else ((0, 0, .105, .098), (-.095, -.045, .070, .072), (.085, .055, .080, .078), (.05, -.08, .062, .060), (-.03, .01, .165, .058))
        for i, (x, y, z, r) in enumerate(L):
            k.pipe([(x * .1, y * .1, 0), (x * .45 + .008, y * .4, z * .5), (x * .9, y * .9, z)], [.011, .009, .005], 'bark', 5, False); k.ball(x, y, z, r * .74, mul(col('leaf2'), .74), 7, .9)
            k.leafy((x, y, z), r * .95, int(620 * r), (('leaf2', 'leafg', 'leaf') if n else ('leaf', 'leafg', 'leaf2')), .025 + r * .09)
            for j in range(4 if n else 3): # berries, or small white flowers
                a = 2.1 * j + i; t = R.uniform(.5, 1.2); p = V((x, y, z)) + (E(a) * sin(t) + Z * cos(t)) * r * 1.06
                if n: k.ball(*p, .0125, tint('berry', .04), 6); k.ball(*(p + E(a + 1) * .018 - Z * .006), .0105, tint('berry', .04), 5)
                else: k.flower_(p, .017, 'daisy', a)
        blades(k, .12, -.10); blades(k, -.14, -.04, 4)
def rock_(n):
    with Fine() as k:
        k.ao = .8
        if n == 0: rock(k, 0, .02, .34, .27, .30, 'rock', .02, 3); rock(k, .15, -.06, .20, .17, .16, 'rock3', .016, 8); rock(k, -.16, -.07, .17, .16, .12, 'rock2', .016, 12); rock(k, .04, -.15, .085, .075, .055, 'rock3', .01, 5); moss(k, [((-.02, .03, .288), (.095, .075, .020)), ((.05, .06, .270), (.06, .05, .022)), ((-.10, .0, .262), (.045, .045, .022))]); blades(k, .06, -.19, 6, .085); blades(k, -.24, -.12, 5)
        elif n == 1: k.shift(0, .02, 0); rock(k, 0, 0, .25, .22, .46, 'rock2', .02, 4); k.T.pop(); rock(k, .13, -.05, .17, .16, .25, 'rock', .016, 9); rock(k, -.12, -.07, .13, .12, .13, 'rock3', .014, 15); rock(k, .02, -.14, .09, .08, .06, 'rock', .01, 6); moss(k, [((.10, .0, .232), (.075, .06, .022)), ((.055, .045, .225), (.05, .05, .03))]); blades(k, .10, -.16, 6, .09); blades(k, -.17, -.10, 5); k.flower_(V((-.06, -.155, .055)), .018, 'daisy', -1.5); k.pipe([(-.06, -.155, 0), (-.06, -.155, .055)], .002, 'stem', 4, False)
        else: rock(k, 0, 0, .44, .32, .17, 'rock', .02, 5); rock(k, .17, .06, .19, .17, .13, 'rock2', .016, 7); rock(k, -.14, .07, .22, .18, .20, 'rock3', .018, 11); rock(k, -.20, -.12, .10, .09, .06, 'rock2', .01, 2); rock(k, .10, -.17, .07, .065, .045, 'rock3', .009, 13); moss(k, [((.06, -.01, .160), (.10, .07, .014)), ((.13, .04, .150), (.05, .05, .02))]); blades(k, .19, -.13, 6, .08); blades(k, -.10, -.18, 5)
def stone_(n):
    with Fine() as k: k.ao = .8; w, d, h, c = ((.17, .14, .09, 'rock3'), (.12, .115, .11, 'rock'), (.18, .12, .065, 'rock2'))[n]; rock(k, 0, 0, w, d, h, c, .014, 3 + n * 4); rock(k, w * .55, -d * .45, w * .42, d * .45, h * .5, ('rock', 'rock3', 'rock3')[n], .008, 6 + n); blades(k, -w * .45, -d * .45, 4, .055)
def reed(n):
    with Fine() as k:
        k.ao = .35
        for i in range(15 + n * 4): # long leaves that break over at the top
            a = 2.4 * i + R.uniform(-.3, .3); q = .013 * i ** .6; h = R.uniform(.24, .42); lean = R.uniform(.03, .13); e, w = E(a), E(a + pi / 2); o = e * q - Z * .05; at = lambda t: o + e * lean * t ** 2.2 + Z * (h * (t - .24 * max(0, t - .55) ** 1.5 * lean * 14)); c = tint(('reed', 'reed2')[i % 2], .035); T = (0, .35, .68, 1); W_ = (.0070, .0085, .0060, .0)
            for t0, t1, w0, w1 in zip(T, T[1:], W_, W_[1:]): p = [at(t0) - w * w0, at(t0) + w * w0, at(t1) + w * w1] + ([at(t1) - w * w1] if w1 else []); k.poly(p, (Z * .6 - e).normalized(), mul(c, .82 + .26 * t1))
        for i in range(3 + n): a = 2.1 * i + n; x, y = .035 * cos(a), .035 * sin(a); h = R.uniform(.34, .47); X, Y = x * 1.7, y * 1.7; k.pipe([(x, y, -.05), (x * 1.2, y * 1.2, h * .5), (X, Y, h)], .0036, 'reed2', 5, False); k.lathe(X, Y, [(.004, h - .062), (.0125, h - .056), (.0140, h - .035), (.0130, h - .008), (.004, h)], tint('reedtop', .03), 9); k.pipe([(X, Y, h), (X, Y, h + .028)], [.0028, .0], 'reed2', 4, False)
def fern():
    with Fine() as k:
        k.ao = .4
        for i in range(9): # every frond is a bow with small leaves that get shorter
            a = 2 * pi * i / 9 + R.uniform(-.2, .2); L = R.uniform(.15, .21) * (1 if i % 3 else .72); H = R.uniform(.09, .13) * (1 if i % 3 else 1.5); e, w = E(a), E(a + pi / 2); at = lambda t: e * L * t + Z * (H * sin(t * 2.45) + .004); c = tint(('fernc', 'fern2')[i % 2], .03); k.pipe([at(t) for t in (0, .33, .66, 1)], [.0036, .003, .002, .0], 'fern2', 4, False)
            for j in range(8):
                t = .20 + .10 * j; p = at(t); d = (at(t + .03) - at(t - .03)).normalized(); l = .062 * (1.10 - t) ** .8; up = w.cross(d).normalized(); up = up if up.z > 0 else -up
                for g in (-1, 1): q = (w * g + d * .55 - up * .18).normalized(); s = q.cross(up).normalized() * l * .19; k.poly([p, p + q * l * .45 + s, p + q * l, p + q * l * .45 - s], up, mul(c, .92 + .22 * t))
        for a in (.6, 2.9): p = E(a) * .025; k.pipe([p, p * 1.2 + Z * .05, p * 1.3 + Z * .075, p * 1.9 + Z * .083, p * 2.0 + Z * .068], [.005, .0045, .004, .0036, .003], 'fernc', 6) # a young one, still curled up
def lily():
    with Fine() as k:
        k.ao = .3
        for x, y, r, t0 in ((0, 0, .13, .4), (.21, -.07, .095, 2), (-.12, -.17, .085, 4), (.09, .16, .06, 1)): # a pad with its notch, veins, and a rim that turns up
            m = 18; A = [t0 + .20 + (2 * pi - .40) * j / m for j in range(m + 1)]; c = tint('lilypad', .03); g = lambda a, q, h: V((x, y, h)) + E(a) * r * q * (1 + .03 * sin(3 * a + x * 40))
            for j in range(m): a, b = A[j], A[j + 1]; f = 1.06 if j % 2 else .95; k.poly([(x, y, .007), g(a, .82, .010), g(b, .82, .010)], Z, mul(c, f)); k.poly([g(a, .82, .010), g(a, 1, .017), g(b, 1, .017), g(b, .82, .010)], [(Z - E(q) * .5).normalized() for q in (a, a, b, b)], mul(c, f * 1.07)); k.poly([g(a, 1, .017), g(a, .97, .004), g(b, .97, .004), g(b, 1, .017)], [E(q) for q in (a, a, b, b)], mul(col('fern2'), .8))
        for x, y, s in ((.03, .01, 1.0), (.215, -.06, .62)):
            for n, l, h, c in ((9, .060, .30, 'petalw'), (8, .050, .75, 'petalw'), (6, .036, 1.7, 'daisy')): [k.leaf_((x, y, .018), (cos(b), sin(b), h), (0, 0, 1), l * s, l * .50 * s, c, .22) for b in [2 * pi * j / n + h for j in range(n)]]
            for j in range(7): k.pipe([(x, y, .024), (x + .010 * s * cos(j * .9), y + .010 * s * sin(j * .9), .024 + .024 * s)], .0022, 'yellow', 4)
def stalk(k, x, y, h, a, lean=.02, leaves=2): # a stem with a leaf or two; gives back the top
    p = [V((x, y, -.005)), V((x, y, h * .5)) + E(a) * lean * .3, V((x, y, h)) + E(a) * lean]; k.pipe(p, [.0032, .0028, .0024], 'stem', 4, False)
    for i in range(leaves): b = a + 2.2 + i * 2.6; k.leaf_((x, y, .008 + .012 * i), (cos(b), sin(b), .75), (0, 0, 1), h * .52, .013, 'stem', .15)
    return p[-1]
SPOTS = ((0, 0, .115), (.07, .04, .085), (-.06, .05, .10), (.03, -.07, .075), (-.055, -.045, .06))
def flowers(c):
    with Fine() as k:
        k.ao = .3
        for i, (x, y, h) in enumerate(SPOTS):
            a = i * 2.3 + .5; o = (E(a) * .35 + Z).normalized(); w = o.orthogonal().normalized(); v = o.cross(w)
            if c == 'white': # daisies
                p = stalk(k, x, y, h, a); r = .025 if i < 4 else .019
                for j in range(11): t = 2 * pi * j / 11; e = w * cos(t) + v * sin(t); f = o.cross(e); k.poly([p + e * r * .2, p + e * r * .7 + f * r * .20 + o * r * .12, p + e * r * 1.08 + o * r * .06, p + e * r * .7 - f * r * .20 + o * r * .12], (o + e * .25).normalized(), tint('daisy', .015))
                k.ball(*(p + o * .003), r * .36, 'yellow', 8, .7)
            elif c == 'yellow': # buttercups: small bowls that shine
                p = stalk(k, x, y, h, a); r = .021 if i < 4 else .016
                for j in range(6): t = 2 * pi * j / 6; e = w * cos(t) + v * sin(t); f = o.cross(e); k.poly([p, p + e * r * .75 + f * r * .50 + o * r * .42, p + e * r * 1.0 + o * r * .75, p + e * r * .75 - f * r * .50 + o * r * .42], (o - e * .5).normalized(), tint('yellow', .025))
                k.ball(*(p + o * r * .28), r * .24, 'gold', 6)
            elif c == 'lilac': # bellflowers up a stem
                h *= 1.25; p = stalk(k, x, y, h, a, .012)
                for j in range(7 if i < 4 else 5): t = h * (.98 - .085 * j); q = V((x, y, t)) + E(a) * .012 * (t / h) ** 2; b = j * 2.4 + i; e = (E(b) - Z * .35).normalized(); r = .0065 + .0016 * j; m = q + E(b) * .006; k.pipe([m, m + e * r * 1.2, m + e * r * 2.4], [r * .35, r * .8, r * 1.15], [tint('lilac2', .02), tint('lilac', .02), tint('lilac', .02)], 6, False)
            else: # poppies
                p = stalk(k, x, y, h, a); r = .028 if i < 4 else .020
                for j in range(4):
                    t = 2 * pi * j / 4 + i; e = w * cos(t) + v * sin(t); f = o.cross(e); s = r * (1 if j % 2 else .88); u = o * (r * .10 if j % 2 else 0); k.poly([p + u, p + e * s * .55 + f * s * .72 + o * s * .30 + u, p + e * s * 1.02 + f * s * .42 + o * s * .52 + u, p + e * s * 1.02 - f * s * .42 + o * s * .52 + u, p + e * s * .55 - f * s * .72 + o * s * .30 + u], (o - e * .45).normalized(), tint('poppy', .03))
                k.ball(*(p + o * r * .2), r * .24, 'timber2', 7)
        blades(k, .01, .0, 6, .06, .05)
def shroom_():
    with Fine() as k: k.ao = .6; blades(k, .05, .05, 5, .06); blades(k, -.03, -.09, 4, .05)
    n0 = len(CUR); shroom(0, 0, .78); shroom(.085, -.03, .52); shroom(-.055, -.06, .42)
def loga():
    with Fine() as k:
        k.ao = .75; k.log_((-.27, 0, .068), (.27, .02, .064), .070, 'log', 15); k.log_((.06, .0, .10), (.125, -.055, .195), .024, 'log', 9); k.log_((-.14, .03, .09), (-.17, .085, .165), .016, 'log', 7); moss(k, [((-.09, .0, .128), (.105, .055, .020)), ((.01, .01, .128), (.05, .045, .018)), ((-.17, -.03, .110), (.05, .035, .022))], 240)
        for x, r in ((.12, .030), (.16, .024), (.09, .020)): k.lathe(x, -.060, [(.0, .058 + x * .2), (r, .064 + x * .2), (r * .96, .071 + x * .2), (.0, .078 + x * .2)], tint('ringa', .03), 12) # shelves of mushrooms on the side
        blades(k, -.22, -.09, 6, .08); blades(k, .22, -.07, 5, .07); blades(k, .02, .10, 5, .08); k.leafy((.27, -.06, .02), .035, 7, ('fernc', 'fern2'), .02)
def stump():
    with Fine() as k:
        k.ao = .75; k.body([('t', [(0, 0, -.02), (0, 0, .035), (0, 0, .065)], [.088, .080, .066], 'bark')] + [('t', [(cos(a) * .045, sin(a) * .045, .062), (cos(a) * .115, sin(a) * .115, .016), (cos(a + .2) * .175, sin(a + .2) * .175, -.012)], [.036, .026, .012], 'bark') for a in (.3, 1.5, 2.6, 3.9, 5.2)], .010, 5, 900)
        k.log_((0, 0, .055), (.004, 0, .165), .076, 'bark', 15)
        moss(k, [((.07, -.055, .055), (.040, .038, .045)), ((.085, -.04, .02), (.045, .04, .03))], 130); blades(k, -.10, -.09, 6, .08); blades(k, .15, .03, 5, .07); k.flower_(V((-.11, .04, .07)), .018, 'daisy', 2); k.pipe([(-.11, .04, 0), (-.11, .04, .07)], .002, 'stem', 4, False)
    n0 = len(CUR); shroom(-.02, -.125, .32)
ALL = {'bush_a': lambda: bush(0), 'bush_b': lambda: bush(1), 'fern': fern, 'lily': lily, 'shroom': shroom_, 'log_a': loga, 'stump_a': stump, 'reed_a': lambda: reed(0), 'reed_b': lambda: reed(1), 'fl_white': lambda: flowers('white'), 'fl_yellow': lambda: flowers('yellow'), 'fl_lilac': lambda: flowers('lilac'), 'fl_red': lambda: flowers('red')}
ALL.update({f'rock_{c}': (lambda i=i: rock_(i)) for i, c in enumerate('abc')}); ALL.update({f'stone_{c}': (lambda i=i: stone_(i)) for i, c in enumerate('abc')})
MORE = {k: (f, 0, 0) for k, f in ALL.items()}
if __name__ == '__main__': fine.make(MORE)
