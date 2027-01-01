# Two small textures that every material of the game is mixed from: noise in a cube (64 x 64 x 64) and a carpet of leaves (1024 x 1024). No photos, all worked out here.
# python grain.py <folder>   then: godot --headless --path . -s art/grain.gd -- <folder>   writes shaders/noise.res and shaders/leaves.res
import numpy as np, sys
out = sys.argv[1]; r = np.random.default_rng(5); N = 64
def value(n):  # soft noise that repeats, n cells wide
    g = r.random((n, n, n)); x = (np.arange(N) + .5) / N * n; i = np.floor(x).astype(int) % n; f = x - np.floor(x); f = f * f * (3 - 2 * f); j = (i + 1) % n; o = g
    for a in range(3): s = [1, 1, 1]; s[a] = N; w = f.reshape(s); o = np.take(o, i, a) * (1 - w) + np.take(o, j, a) * w
    return o
v = np.stack([value(16), value(8) * .55 + value(16) * .29 + value(32) * .16, value(32), value(8)], -1); v.astype('<f2').tofile(out + '/noise.raw')
S, C = 1024, 16; h = np.zeros((S, S)); tone = np.zeros((S, S)); vein = np.zeros((S, S)); Y, X = np.mgrid[0:S, 0:S] / S * C
for cy in range(C):
    for cx in range(C):
        for _ in range(2):
            px, py = cx + r.random(), cy + r.random(); a = r.normal(0, .42); dx = (X - px + C / 2) % C - C / 2; dy = (Y - py + C / 2) % C - C / 2; m = (abs(dx) < 1.5) & (abs(dy) < 1.5); dx, dy = dx[m], dy[m]; L = r.uniform(1.6, 2.2)
            u = dx * np.cos(a) - dy * np.sin(a); w = dx * np.sin(a) + dy * np.cos(a); k = np.clip(w / L + .5, 0, 1); W = 1.55 * k * (1 - k) * (1.35 - .5 * k) + 1e-3; e = np.clip(1 - np.abs(u) / W, 0, 1); q = np.clip(e / .5, 0, 1); q = q * q * (3 - 2 * q); hh = np.where(e > 0, .16 + q * .30 + k * .30 + r.random() * .24, 0)
            H = h[m]; b = hh > H; H[b] = hh[b]; h[m] = H; T = tone[m]; T[b] = r.random(); tone[m] = T; V = vein[m]; V[b] = (np.clip(1 - np.abs(u) / W / .16, 0, 1) * np.clip((1 - k) * 2, 0, 1))[b]; vein[m] = V
(np.stack([h, tone, vein, np.ones_like(h)], -1) * 255).clip(0, 255).astype('u1').tofile(out + '/leaves.raw'); print(h.min(), h.mean(), (h == 0).mean())
