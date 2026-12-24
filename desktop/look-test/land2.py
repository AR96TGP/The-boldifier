# The land of one village from one random number: flat grass, a wandering river, a lake with bays. Writes fields the Godot shaders read,
# so every shoreline is a smooth curve at any zoom, and a list of what grows where.
import numpy as np, json, sys, math
seed, out = int(sys.argv[1]), sys.argv[2]; r = np.random.default_rng(seed); HALF, N = 10.0, 512
g = np.linspace(-HALF, HALF, N); X, Y = np.meshgrid(g, g)
def waves(freqs, n=3): return [(r.normal(0, 1, 2) * f, r.uniform(0, 7), 1 / f ** .75) for f in freqs for _ in range(n)]
def noise(w, x, y): s = sum(a * np.sin(k[0] * x + k[1] * y + p + .9 * np.sin(k[1] * x * .7 - k[0] * y * .7 + p * 2)) for k, p, a in w); return s / (sum(a * a for _, _, a in w) ** .5)
WB, WS, WF, WM = waves((.55, .9)), waves((1.6, 2.6)), waves((.4, .7)), waves((.5, .9, 1.4))
smin = lambda a, b, k: (lambda h: b * (1 - h) + a * h - k * h * (1 - h))(np.clip(.5 + .5 * (b - a) / k, 0, 1))
# the river: its direction drifts instead of following a sine, and it is never the same width twice
side = r.integers(0, 4); ang = [-math.pi / 2, math.pi / 2, 0, math.pi][side] + r.uniform(-.25, .25); d0 = np.array([math.cos(ang), math.sin(ang)]); p = -d0 * HALF * 1.25 + np.array([-d0[1], d0[0]]) * r.uniform(-2.5, 2.5)
pts, a, turn = [], ang, 0.0
for i in range(520): turn = turn * .94 + r.normal(0, .024); turn += .014 * math.sin(ang - a); a += np.clip(turn, -.13, .13); pts.append(p.copy()); p = p + np.array([math.cos(a), math.sin(a)]) * .085
P = np.array(pts); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None]; wd = .44 + .14 * np.interp(np.arange(len(P)), np.linspace(0, len(P), 16), r.normal(0, 1, 16)); wd = np.clip(wd, .27, .75)
D = np.full(X.shape, 1e9); I = np.zeros(X.shape, int)
for i in range(len(P)): q = np.hypot(X - P[i, 0], Y - P[i, 1]) - wd[i]; m = q < D; D[m] = q[m]; I[m] = i
mid = np.argmin(np.hypot(P[:, 0], P[:, 1]) + np.abs(np.arange(len(P)) - 150) * .003); c = P[mid]
L = np.full(X.shape, 1e9)   # the lake: a few pools that flowed together
for k in range(int(r.integers(3, 6))): o = c + r.normal(0, 1.15, 2) * (k > 0); e = r.uniform(.75, 1.35) * (1.15 if k == 0 else 1); s = r.uniform(.75, 1.3); L = smin(L, np.hypot((X - o[0]) * s, (Y - o[1]) / s) - e, .55)
F = smin(D, L, .5) + .10 * noise(WB, X, Y) + .035 * noise(WS, X, Y)
if r.random() < .55: o = c + r.normal(0, .35, 2); F = -smin(-F, np.hypot(X - o[0], Y - o[1]) - .3 - .05 * noise(WS, X, Y), .2)
if r.random() < .6:
    for _ in range(40):
        o = r.uniform(-6, 6, 2)
        if np.min(np.hypot(*(P - o).T)) > 2.6: F = smin(F, smin(np.hypot(X - o[0], Y - o[1]) - .5, np.hypot(X - o[0] - .5, Y - o[1] - .2) - .36, .3) + .05 * noise(WS, X, Y), .1); break
gy, gx = np.gradient(F, g, g); d = F / np.maximum(np.hypot(gx, gy), .55); K = np.exp(-np.linspace(-2, 2, 7) ** 2); K /= K.sum()
blur = lambda A: np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3, 'edge'), K, 'valid'), 0, np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3, 'edge'), K, 'valid'), 1, A))
d = blur(d); ss = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
roll = .035 * noise(WF, X, Y) * ss((d - .15) / 1.0); depth = .2 + .34 * ss(-L / .8 + .1); Z = roll - depth * ss((.13 - d) / .75) - .05 * ss((.1 - d) / .22) + .03 * ss(1 - np.abs(d - .2) / .2)
calm = ss(1.0 + L / .35 * -1 + .2); sp = np.clip(.42 / np.maximum(wd[I], .2) * .42, .3, 1.1) * (1 - .82 * np.clip(calm, 0, 1)) * (D < .35); FX, FY = blur(blur(T[I, 0] * sp)), blur(blur(T[I, 1] * sp))
np.stack([d, FX, -FY, Z], -1).astype('<f4').tofile(out + '/field.bin')
# ---- what grows where
at = lambda A, x, y: float(A[min(N - 1, max(0, round((y + HALF) / (2 * HALF) * (N - 1))))][min(N - 1, max(0, round((x + HALF) / (2 * HALF) * (N - 1))))]); forest, meadow, reedy = noise(WM, X, Y), noise(waves((.6, 1.0)), X, Y), noise(waves((1.1, 1.7)), X, Y); u = r.uniform; things, big = [], []
def add(n, x, y, s=1.0, z=None, tilt=0): things.append([n, round(x, 3), round(y, 3), round(at(Z, x, y) if z is None else z, 3), round(u(0, 6.283), 2), round(s, 2), round(tilt, 2)])
def far(x, y, q): return all((x - a) ** 2 + (y - b) ** 2 > (q + c) ** 2 for a, b, c in big)
M = HALF - .3
for _ in range(5200):
    x, y = u(-M, M, 2); f, dd = at(forest, x, y), at(d, x, y)
    if dd < .32 or not far(x, y, .27): continue
    if f > .35 or (f > -.1 and u() < .025) or (u() < .006): n = ['pine_a', 'pine_b'][r.integers(2)] if (f > .85 and u() < .85) or u() < .22 else r.choice(['oak_a', 'oak_b', 'oak_c', 'oak_a', 'birch_a', 'blossom_a', 'oak_b']); big.append((x, y, .2)); add(n, x, y, u(.8, 1.25), tilt=u(-.05, .05))
for _ in range(3000):   # stones and reeds follow the water, in groups
    x, y = u(-M, M, 2); dd = at(d, x, y); q = at(reedy, x, y)
    if -.16 < dd < .16 and q < -.55 and far(x, y, .04): add(r.choice(['stone_a', 'stone_b', 'stone_c']), x, y, u(.35, 1.1), tilt=u(-.2, .2)); big.append((x, y, .05))
    elif -.2 < dd < .02 and q > .45 and far(x, y, .03): add(r.choice(['reed_a', 'reed_b']), x, y, u(.75, 1.2)); big.append((x, y, .035))
    elif dd < -.42 and at(calm, x, y) > .8 and q > .1 and u() < .3 and far(x, y, .2): add('lily', x, y, u(.8, 1.25), z=-.082); big.append((x, y, .17))
for _ in range(2600):
    x, y = u(-M, M, 2); dd, f, m = at(d, x, y), at(forest, x, y), at(meadow, x, y)
    if dd < .2 or not far(x, y, .13): continue
    k = u()
    if m > .7 and k < .5: add(['fl_white', 'fl_yellow', 'fl_lilac', 'fl_red'][int((at(reedy, x, y) + 3) * .9) % 4], x, y, u(.8, 1.2)); big.append((x, y, .01))
    elif k < .05: add(r.choice(['bush_a', 'bush_b']), x, y, u(.8, 1.3)); big.append((x, y, .16))
    elif k < .075: add(r.choice(['rock_a', 'rock_b', 'rock_c']), x, y, u(.6, 1.35)); big.append((x, y, .2)); [add('stone_' + 'abc'[r.integers(3)], x + u(-.32, .32), y + u(-.32, .32), u(.3, .7)) for _ in range(3)]
    elif k < .09 and f > -.2: add(r.choice(['log_a', 'stump_a']), x, y, u(.85, 1.15)); big.append((x, y, .2))
    elif k < .12 and f > .2: add('shroom', x, y, u(.8, 1.2)); big.append((x, y, .03))
    elif k < .15: add('fern', x, y, u(.8, 1.3)); big.append((x, y, .06))
gr = []
for _ in range(26000):
    x, y = u(-M, M, 2); dd = at(d, x, y); c0 = .35 + .3 * at(meadow, x, y) + (.5 if dd < .45 else 0)
    if dd > .07 and u() < c0: gr.append([round(x, 3), round(y, 3), round(at(Z, x, y), 3), round(u(0, 6.283), 2), round(u(.6, 1.25) * (1.25 if dd < .35 else 1), 2)])
fl = []
while len(fl) < 90:
    x, y = u(-7, 7, 2)
    if .02 < at(d, x, y) < 1.1: fl.append([round(x, 2), round(y, 2), round(u(.12, .5), 2), round(u(0, 6), 2)])
json.dump(dict(half=HALF, n=N, things=things, grass=gr, flies=fl), open(out + '/layout.json', 'w')); print(seed, len(things), 'things', len(gr), 'tufts', 'water', round((d < 0).mean() * 100), '%')
