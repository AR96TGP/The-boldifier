# The pictures of the document "Hearthwood: the empire". python document.py OUT  -> OUT/*.html, then PNG with Chromium
import sys; from cubes import *
O = sys.argv[1]; Y, Y2, GR, TILE, FL = '#F3C433', '#E3A32A', '#CFDDA6', '#C9573F', '#E9DEC6'
class Pic2(Pic): # with tilted roofs, always drawn last because nothing stands on them
    def __init__(s): super().__init__(); s.roofs = []
    def ground(s, x, y, w, d, z=0): s.cube(x, y, z - .12, .12, GR, w, d)
    def flat(s, x, y, w, d, z, c=TILE, i=.55, h=.42): s.roofs.append((x, y, w, d, z, i, h, c, '#D9CFB9'))
    def pointed(s, x, y, w, d, z, h=1.0): s.roofs.append((x, y, w, d, z, min(w, d) / 2, h, TILE, TILE))
    def svg(s, U=20, pad=6):
        v = super().svg(U, pad); P = lambda x, y, z: '%.2f,%.2f' % ((x - y) * C30 * U, (x + y) * S30 * U - z * U * .98); o = ''
        st = 'stroke="#3b2a20" stroke-opacity=".55" stroke-width=".55" stroke-linejoin="round"'; hi = 0
        for x, y, w, d, z, i, h, c, t in s.roofs:
            a = [(x, y, z), (x + w, y, z), (x + w, y + d, z), (x, y + d, z)]; b = [(x + i, y + i, z + h), (x + w - i, y + i, z + h), (x + w - i, y + d - i, z + h), (x + i, y + d - i, z + h)]
            for q, col, sh in (((a[0], a[1], b[1], b[0]), c, .05), ((a[0], a[3], b[3], b[0]), c, .0), (b, t, 0), ((a[3], a[2], b[2], b[3]), c, .08), ((a[2], a[1], b[1], b[2]), c, .24)):
                p = ' '.join(P(*k) for k in q); o += f'<polygon points="{p}" fill="{col}" {st}/>' + (f'<polygon points="{p}" fill="#2a1a30" fill-opacity="{sh}"/>' if sh else '')
            hi = max(hi, h * U)
        if s.roofs: # room above for the roof
            m = re.search(r'viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)" width="([\d.]+)" height="([\d.]+)"', v); q = [float(k) for k in m.groups()]; v = v.replace(m.group(0), f'viewBox="{q[0]:.1f} {q[1] - hi:.1f} {q[2]:.1f} {q[3] + hi:.1f}" width="{q[4]:.1f}" height="{q[5] + hi:.1f}"')
        return v.replace('</svg>', o + '</svg>')
import re
def put(p, l, c, h, z=0): [p.cells([(x, y, h)], c, 0, 0, z) for x, y in l]
def pic(f): p = Pic2(); f(p); return p
def snake(p): p.ground(-1, -1, 9, 7); put(p, [(0, y) for y in range(5)] + [(1, 4), (2, 4)] + [(3, y) for y in range(5)] + [(4, 0), (5, 0)] + [(6, y) for y in range(5)], Y, 1)
def ring(p):
    p.ground(-1, -1, 8, 9); r = [(x, y) for x in range(6) for y in range(6) if x in (0, 5) or y in (0, 5)]; put(p, [q for q in r if q != (2, 5)], Y, 2); p.cube(2, 5, 1.1, .9, Y); p.cells([(2, y, .08) for y in range(1, 8)], 'road'); p.cells([(1, 2, F), (4, 2, F)], 'green'); p.cells([(1, 3, .5)], 'water')
def block(p): p.ground(-.5, -.5, 7, 7); put(p, [(x, y) for x in range(6) for y in range(6)], Y, 2)
def two(p): p.ground(-.5, -.5, 7, 7); put(p, [(x, y) for x in range(6) for y in range(6) if not (x < 3 and y < 3)], Y, 1); put(p, [(x, y) for x in range(3) for y in range(3)], Y2, 3)
def r1(p): p.ground(-.5, -.5, 4, 6); put(p, [(x, y) for x in range(3) for y in range(5)], Y, 2); p.pointed(0, 0, 3, 5, 2, 1.25)
def r2(p): p.ground(-.5, -.5, 6, 6); put(p, [(x, y) for x in range(5) for y in range(5)], Y, 2); p.flat(0, 0, 5, 5, 2)
def r3(p): p.ground(-.5, -.5, 6, 6); put(p, [(x, y) for x in range(5) for y in range(5)], Y, 2); p.cube(0, 0, 2, .2, FL, 5, 5)
def r4(p): r3(p); p.cells([(x, 3, .08) for x in range(5)], 'road', 0, 0, 2.2); p.cells([(0, 0, 1), (1, 0, 1), (0, 1, 1), (1, 1, 1), (0, 2, 1), (1, 2, 1)], Y2, 0, 0, 2.2); p.cells([(3, 1, 2), (4, 1, 2), (3, 2, 2), (4, 2, 2)], 'meet', 0, 0, 2.2); p.cells([(1, 4, F), (3, 4, F)], 'green', 0, 0, 2.2)
def levels(p, G=4): # three grounds, pulled apart
    p.ground(-1, -1, 9, 9); p.cells([(x, 7, .08) for x in range(-1, 8)], 'road'); put(p, [(x, y) for x in range(7) for y in range(7)], Y, 1)
    z = 1 + G; p.cube(0, 0, z, .2, FL, 7, 7); z += .2; p.cells([(x, 5, .08) for x in range(7)] + [(5, y, .08) for y in range(5)], 'road', 0, 0, z); put(p, [(x, y) for x in range(5) for y in range(5)], Y2, 1, z); p.cells([(6, 1, 1), (6, 3, 1), (1, 6, 1)], 'meet', 0, 0, z); p.cells([(6, 2, F), (6, 4, F), (3, 6, F), (4, 6, F)], 'green', 0, 0, z)
    z += 1 + G; p.cube(0, 0, z, .2, FL, 5, 5); z += .2; p.cells([(x, 3, .08) for x in range(5)] + [(3, y, .08) for y in range(3)], 'road', 0, 0, z); p.cells([(1, 1, 3), (1, 2, 2), (2, 1, 2), (2, 2, 1)], 'meet', 0, 0, z); p.cells([(4, 1, 1)], Y, 0, 0, z); p.cells([(4, 2, F), (1, 4, F), (3, 4, F)], 'green', 0, 0, z)
def hill(p): # only houses carry a floor, and everything under one floor is equally high
    p.ground(-1, -1, 11, 11); put(p, [(x, y) for x in range(8) for y in range(8) if (x, y) != (4, 7)], Y, 2); p.cube(4, 7, 1.1, .9, Y); p.cells([(x, 8, .08) for x in range(-1, 10)] + [(4, 7, .08)], 'road')
    p.cube(0, 0, 2, .2, FL, 8, 8); p.cells([(x, 6, .08) for x in range(8)] + [(6, y, .08) for y in range(6)], 'road', 0, 0, 2.2); put(p, [(x, y) for x in range(5) for y in range(5)], Y2, 2, 2.2)
    p.cells([(7, 0, 1), (7, 3, 1), (1, 7, 1), (5, 7, 1)], 'meet', 0, 0, 2.2); p.cells([(7, 1, F), (7, 4, F), (7, 5, F), (2, 7, F), (3, 7, F), (7, 7, F), (0, 7, F)], 'green', 0, 0, 2.2); p.cells([(6, 6, .45)], 'water', 0, 0, 2.28)
    p.cube(0, 0, 4.2, .2, FL, 5, 5); p.cells([(x, 3, .08) for x in range(5)] + [(3, y, .08) for y in range(3)], 'road', 0, 0, 4.4); p.cells([(4, 0, 1), (0, 4, 1)], Y, 0, 0, 4.4); p.cells([(4, 1, F), (4, 2, F), (1, 4, F), (3, 4, F), (4, 4, F)], 'green', 0, 0, 4.4); p.cells([(0, 0, 4), (1, 0, 3), (0, 1, 3), (1, 1, 2)], 'meet', 0, 0, 4.4)
def bridge(p):
    p.ground(0, -1, 12, 7)
    for x, c in ((0, Y), (8, Y2)): put(p, [(x + i, j) for i in range(4) for j in range(4)], c, 3)
    for y in range(-1, 6): p.cells([(5, y, .02), (6, y, .02)], 'canal')
    p.cube(5.2, 3.9, .02, .24, '#9a5b34', .4, .95); p.cells([(x, 4, .08) for x in (0, 1, 2, 3, 4, 7, 8, 9, 10, 11)], 'road'); p.cube(4.8, 4, .3, .12, FL, 2.4, .8) if False else None
    p.cube(0, 0, 3, .2, FL, 4, 4); p.cube(8, 0, 3, .2, FL, 4, 4); p.cube(4, 1, 3, .2, FL, 4, 3); p.cells([(x, 3, .08) for x in range(12)], 'road', 0, 0, 3.2); p.cells([(5, 1, 1), (6, 1, 1), (5, 2, 1), (6, 2, 1)], 'meet', 0, 0, 3.2)
    p.cells([(0, 1, 1), (1, 1, 1), (0, 2, 1), (1, 2, 1), (10, 2, 2), (10, 1, 1), (9, 2, 1)], Y, 0, 0, 3.2); p.cells([(3, 2, F), (8, 2, F), (11, 2, F)], 'green', 0, 0, 3.2)
PL = [(x, y) for x in range(6) for y in range(5) if x < 2 or y > 2 or (x > 3 and y > 0)]
def plan(n):
    def f(p): p.ground(-1, -1, 8, 7); put(p, PL[:n], Y, 1); put(p, PL[n:], '#FFFFFF', .05)
    return f
CSS = '''*{box-sizing:border-box;margin:0}@font-face{font-family:Al;font-weight:700;src:url(file://FONT/book-700.woff2)}@font-face{font-family:Al;src:url(file://FONT/book-400.woff2)}@font-face{font-family:As;src:url(file://FONT/label-400.woff2)}
body{width:1100px;background:#FBF6EA;color:#3b2a20;padding:26px 30px 30px}.g{display:grid;gap:14px 22px}.c{text-align:center;display:flex;flex-direction:column;justify-content:flex-end;align-items:center}.c svg{display:block;max-width:100%}h3{font:700 27px/1.15 Al;margin-top:14px}p{font:20px/1.25 As;color:#6b5344;margin-top:3px}.big{display:flex;justify-content:center;align-items:center;gap:36px}.lab{position:relative}.lab div{position:absolute;left:0;width:300px}'''.replace('FONT', GAME + '/fonts')
def fit(ps, w, h):
    v = [q.svg(20) for q in ps]; s = [tuple(map(float, re.search(r'width="([\d.]+)" height="([\d.]+)"', q).groups())) for q in v]; k = min(w / max(a for a, _ in s), h / max(b for _, b in s)); return [re.sub(r'width="[\d.]+" height="[\d.]+"', f'width="{a * k:.0f}" height="{b * k:.0f}"', q, count=1) for q, (a, b) in zip(v, s)]
def save(n, body): open(f'{O}/{n}.html', 'w').write(f'<!doctype html><meta charset="utf-8"><style>{CSS}</style><svg width="0" height="0" style="position:absolute"><defs>{"".join(pats.values())}</defs></svg>{body}')
def cards(n, l, cols, w, h): save(n, f'<div class="g" style="grid-template-columns:repeat({cols},1fr)">' + ''.join(f'<div class="c">{v}<h3>{t}</h3><p>{x}</p></div>' for v, (_, t, x) in zip(fit([pic(q[0]) for q in l], w, h), l)) + '</div>')
cards('shapes', [(snake, 'A snake', '19 blocks, one house'), (ring, 'A ring with a gate', 'The road goes through the house'), (block, 'One huge block', '36 blocks, one house'), (two, 'The trick', 'Two houses side by side, not joined')], 2, 430, 300)
cards('roofs', [(r1, '1. Up to 3 wide', 'A pointed roof, nothing goes on it'), (r2, '2. 4 or wider', 'A flat roof with tilted tiles along the edges'), (r3, '3. The stone floor', 'The tiles go, the whole top is yours'), (r4, '4. New ground', 'A street, a tavern, houses, gardens')], 2, 400, 300)
cards('plan', [(plan(0), 'You draw it', 'Chalk lines on the grass'), (plan(11), 'They build it', 'Block by block, while you do other things'), (plan(99), 'It is done', 'One house, exactly your shape')], 3, 320, 230)
save('hill', f'<div class="big">{fit([pic(hill)], 900, 620)[0]}</div>'); save('bridge', f'<div class="big">{fit([pic(bridge)], 1000, 620)[0]}</div>'); save('water', f'<div class="big">{fit([pic(s7)], 900, 520)[0]}</div>')
save('levels', f'<div class="big"><div>{fit([pic(levels)], 620, 860)[0]}</div><div class="lab" style="width:300px;height:860px"><div style="top:150px"><h3>Level 3</h3><p>The top. Here it ends.</p></div><div style="top:400px"><h3>Level 2</h3><p>A stone floor on the house below, and a floor on this one too.</p></div><div style="top:660px"><h3>Level 1</h3><p>The grass, with one wide house.</p></div></div></div>')
