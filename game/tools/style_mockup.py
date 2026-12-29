"""Procedural 16-bit isometric pixel-art showcase scene for a medieval city builder.
Everything is drawn pixel-by-pixel / with flat polygons at native resolution,
then upscaled with nearest-neighbour so pixels stay crisp."""
import math, random
import numpy as np
from PIL import Image, ImageDraw

W, H, SCALE = 560, 350, 3
OX, OY = 280, 74
N = 15
CLIFF = 26
random.seed(7)

def P(x, y, z=0):
    return (int(round(OX + (x - y) * 16)), int(round(OY + (x + y) * 8 - z)))

def hsh(x, y, s=0):
    n = (x * 374761393 + y * 668265263 + s * 1442695041) & 0xffffffff
    n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return ((n ^ (n >> 16)) & 0xffff) / 65535.0

def vnoise(x, y, s=0):
    xi, yi = math.floor(x), math.floor(y)
    xf, yf = x - xi, y - yi
    xf = xf * xf * (3 - 2 * xf); yf = yf * yf * (3 - 2 * yf)
    a = hsh(xi, yi, s); b = hsh(xi + 1, yi, s); c = hsh(xi, yi + 1, s); d = hsh(xi + 1, yi + 1, s)
    return (a + (b - a) * xf) * (1 - yf) + (c + (d - c) * xf) * yf

# ---------------------------------------------------------------- palette
OUT = (38, 28, 36)
GRASS = [(58, 104, 48), (74, 124, 52), (92, 146, 58), (116, 168, 66), (146, 190, 80)]
DIRT = [(122, 90, 60), (150, 114, 74), (174, 138, 92), (196, 162, 112)]
COB = [(92, 88, 92), (124, 120, 120), (150, 146, 140), (176, 172, 162)]
WATER = [(36, 70, 132), (48, 92, 162), (62, 118, 188), (96, 156, 214), (168, 214, 238), (226, 244, 250)]
SOIL = [(92, 62, 44), (112, 78, 52), (134, 96, 62)]
WHEAT = [(178, 136, 52), (214, 174, 72), (238, 206, 104), (250, 230, 150)]
CABB = [(52, 112, 60), (84, 150, 70), (130, 186, 88)]
CLIFFC = [(64, 44, 40), (88, 60, 46), (112, 80, 56), (138, 102, 70), (96, 92, 96), (126, 120, 120)]
PLASTER = [(236, 224, 192), (204, 188, 156), (170, 152, 124)]
TIMBER = [(98, 64, 42), (72, 46, 32)]
STONE = [(196, 192, 180), (164, 160, 152), (130, 126, 124), (100, 96, 100)]
ROOF_RED = [(214, 102, 68), (180, 70, 50), (142, 50, 42), (106, 36, 36)]
ROOF_BLUE = [(108, 140, 198), (76, 102, 160), (56, 74, 124), (40, 52, 92)]
ROOF_SLATE = [(132, 136, 156), (100, 104, 126), (76, 78, 100), (56, 56, 76)]
THATCH = [(226, 192, 112), (196, 158, 86), (160, 122, 62), (124, 92, 50)]
WOOD = [(176, 124, 74), (140, 94, 56), (104, 68, 42), (76, 50, 34)]
LEAF = [(30, 70, 44), (44, 98, 52), (66, 128, 58), (98, 160, 70), (142, 194, 90)]
PINE = [(24, 60, 48), (36, 86, 62), (54, 114, 74), (82, 142, 88)]
GLASS = [(40, 48, 78), (90, 120, 170), (250, 226, 140)]

# ---------------------------------------------------------------- map
# G grass, R road, P plaza/cobble, W water, B bridge(water+sprite), H wheat, C cabbage, S soil
rows = [
    "GGGGGRGGGGGGWWG",
    "GPPPGRGGGGGGWWG",
    "GPPPGRGGGGGGWWG",
    "GPPPGRGGGGGGWWG",
    "GGPGGRGGGGGGWWG",
    "GGPGPPPPGGGWWGG",
    "RRRRPPPPRRRBBRR",
    "GGGGPPPPGGGWWGG",
    "GGGGPPPPGGGWWGG",
    "HHCCGRGGGGGWWGG",
    "HHCCGRGGGGWWGGG",
    "SSHHGRGGGGWWGGG",
    "SSHHGRGGGGWWGGG",
    "SSHHGRGGGGWWGGG",
    "GGGGGRGGGGWWGGG",
]
def T(tx, ty):
    if 0 <= tx < N and 0 <= ty < N:
        return rows[ty][tx]
    return None
def is_water(c):
    return c in ('W', 'B')

# ---------------------------------------------------------------- canvas: sky
img = np.zeros((H, W, 3), dtype=np.uint8)
BAYER = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]
SKY = [(70, 120, 196), (84, 136, 206), (100, 152, 216), (118, 168, 224), (138, 184, 230), (160, 200, 236), (182, 216, 240), (204, 228, 244)]
for y in range(H):
    t = y / (H - 1) * (len(SKY) - 1)
    i = int(t); f = t - i
    for x in range(W):
        th = (BAYER[y % 4][x % 4] + 0.5) / 16
        c = SKY[min(i + (1 if f > th else 0), len(SKY) - 1)]
        img[y, x] = c

sky_img = Image.fromarray(img)
sd = ImageDraw.Draw(sky_img)
def cloud(cx, cy, s):
    blobs = [(-14, 0, 7), (-6, -5, 9), (5, -7, 10), (15, -2, 8), (22, 2, 6), (-20, 3, 5)]
    for dx, dy, r in blobs:
        r = r * s
        sd.ellipse([cx + dx * s - r, cy + dy * s - r + 3, cx + dx * s + r, cy + dy * s + r + 3], fill=(196, 218, 240))
    for dx, dy, r in blobs:
        r = r * s
        sd.ellipse([cx + dx * s - r, cy + dy * s - r, cx + dx * s + r, cy + dy * s + r], fill=(244, 248, 252))
    for dx, dy, r in blobs[1:3]:
        r = r * s * 0.55
        sd.ellipse([cx + dx * s - r - 2, cy + dy * s - r - 2, cx + dx * s + r - 2, cy + dy * s + r - 2], fill=(255, 255, 255))
cloud(70, 60, 1.0); cloud(470, 44, 0.8); cloud(520, 270, 1.1); cloud(40, 300, 0.7); cloud(180, 330, 0.6)
for bx, by in [(118, 44), (127, 40), (134, 47), (420, 96), (428, 92)]:
    sd.point([(bx - 2, by - 1), (bx - 1, by), (bx, by), (bx + 1, by), (bx + 2, by - 1)], fill=(52, 60, 84))
img = np.array(sky_img)

# ---------------------------------------------------------------- ground shader
def inv(sx, sy):
    a = (sx + 0.5 - OX) / 16.0
    b = (sy + 0.5 - OY) / 8.0
    return (b + a) / 2.0, (b - a) / 2.0

def dist_to(fx, fy, pred):
    """distance from point to nearest tile satisfying pred among 3x3 neighbourhood"""
    tx, ty = int(math.floor(fx)), int(math.floor(fy))
    best = 9.0
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            c = T(tx + dx, ty + dy)
            if c is not None and pred(c):
                x0, y0 = tx + dx, ty + dy
                ddx = max(x0 - fx, 0, fx - (x0 + 1))
                ddy = max(y0 - fy, 0, fy - (y0 + 1))
                best = min(best, math.hypot(ddx, ddy))
    return best

def grass_col(sx, sy, fx, fy):
    v = vnoise(fx * 1.6, fy * 1.6, 3) * 0.7 + vnoise(fx * 5, fy * 5, 4) * 0.3
    i = 1 if v < 0.38 else (2 if v < 0.62 else 3)
    r = hsh(sx // 2, sy, 11)
    if r < 0.13: i -= 1
    elif r > 0.93: i += 1
    return GRASS[max(0, min(4, i))]

ground = np.zeros((H, W), dtype=bool)
for sy in range(H):
    for sx in range(W):
        fx, fy = inv(sx, sy)
        if not (0 <= fx < N and 0 <= fy < N):
            continue
        ground[sy, sx] = True
        jx = (vnoise(sx / 3.0, sy / 3.0, 21) - 0.5) * 0.22
        jy = (vnoise(sx / 3.0, sy / 3.0, 22) - 0.5) * 0.22
        gx, gy = min(max(fx + jx, 0), N - 0.001), min(max(fy + jy, 0), N - 0.001)
        tx, ty = int(gx), int(gy)
        c = T(tx, ty)
        r = hsh(sx, sy, 5)
        if is_water(c):
            d = dist_to(fx, fy, lambda k: not is_water(k))
            d += (vnoise(sx / 2.5, sy / 2.5, 9) - 0.5) * 0.1
            if d < 0.05:
                col = WATER[5] if r > 0.35 else WATER[4]
            elif d < 0.12:
                col = WATER[3] if r > 0.25 else WATER[2]
            elif d < 0.42:
                col = WATER[2]
            else:
                col = WATER[1]
            # ripples
            ph = (sx + (sy // 3) * 7 + int(fy * 8) * 5) % 19
            if sy % 3 == 0 and ph < 4 and hsh(sx // 5, sy // 3, 8) > 0.45 and d > 0.12:
                col = WATER[3] if ph < 3 else WATER[4]
            if hsh(sx, sy, 99) > 0.996 and d > 0.15:
                col = WATER[5]
        elif c == 'R':
            v = vnoise(fx * 6, fy * 6, 13)
            i = 1 if v < 0.45 else 2
            if r < 0.08: i = 0
            elif r > 0.95: i = 3
            # wheel ruts
            along_x = T(tx, ty) == 'R' and ty == 6
            q = (fy % 1) if along_x else (fx % 1)
            if 0.3 < q < 0.36 or 0.64 < q < 0.7:
                i = max(0, i - 1)
            col = DIRT[i]
        elif c == 'P':
            u, v2 = gx * 5, gy * 5
            row = math.floor(v2)
            u += 0.5 * (row % 2)
            if (u % 1) < 0.13 or (v2 % 1) < 0.16:
                col = COB[0]
            else:
                b = hsh(int(math.floor(u)), row, 17)
                col = COB[1] if b < 0.3 else (COB[2] if b < 0.8 else COB[3])
                if (v2 % 1) > 0.84 and (u % 1) > 0.2:
                    col = COB[3] if b > 0.3 else COB[2]
        elif c == 'H':
            q = (fy * 5) % 1
            if q < 0.6:
                i = 1 if r < 0.4 else 2
                if r > 0.9: i = 3
                if q < 0.12: i = 0
                col = WHEAT[i]
            else:
                col = SOIL[0] if r < 0.5 else SOIL[1]
        elif c == 'C':
            qx, qy = (fx * 4) % 1, (fy * 4) % 1
            dd = math.hypot(qx - 0.5, (qy - 0.5) * 1.2)
            if dd < 0.36:
                col = CABB[2] if (qx < 0.45 and qy < 0.45) else CABB[1]
                if dd > 0.3: col = CABB[0]
            else:
                col = SOIL[1] if r < 0.6 else SOIL[2]
        elif c == 'S':
            q = (fy * 6) % 1
            col = SOIL[0] if q < 0.45 else (SOIL[2] if r < 0.3 else SOIL[1])
        else:
            col = grass_col(sx, sy, fx, fy)
            dw = dist_to(fx, fy, is_water)
            if dw < 0.07:
                col = (84, 98, 58) if r < 0.6 else (104, 112, 70)
        img[sy, sx] = col

# grass decorations: tufts and flowers
def put(x, y, c):
    if 0 <= x < W and 0 <= y < H and ground[y, x]:
        img[y, x] = c
for i in range(1400):
    sx, sy = random.randrange(W), random.randrange(H)
    if not ground[sy, sx]:
        continue
    fx, fy = inv(sx, sy)
    if T(int(fx), int(fy)) != 'G' or dist_to(fx, fy, lambda k: k != 'G') < 0.15:
        continue
    k = random.random()
    if k < 0.62:
        put(sx - 1, sy - 1, GRASS[4]); put(sx + 1, sy - 1, GRASS[3]); put(sx, sy, GRASS[0]); put(sx - 1, sy, GRASS[1]); put(sx + 1, sy, GRASS[1])
    elif k < 0.8:
        c = random.choice([(250, 246, 230), (250, 214, 90), (232, 120, 160), (170, 160, 240)])
        put(sx, sy, c); put(sx, sy + 1, GRASS[0])
    elif k < 0.86:
        put(sx, sy, (150, 146, 140)); put(sx + 1, sy, (120, 116, 116)); put(sx, sy + 1, (92, 88, 92)); put(sx - 1, sy, (176, 172, 162))

# ---------------------------------------------------------------- cliffs & waterfall
for sx in range(W):
    # left-front face (y = N), t along x
    t = (sx + 0.5 - OX) / 16.0 + N
    if 0 <= t <= N:
        base = OY + (t + N) * 8
        depth = CLIFF + int(vnoise(t * 2.3, 0, 31) * 10) + (4 if hsh(sx // 3, 1, 32) > 0.7 else 0)
        for k in range(0, depth):
            sy = int(base) + k
            if sy >= H or ground[min(sy, H - 1), sx]:
                continue
            fall = 10.08 < t < 11.92
            r = hsh(sx, sy, 41)
            if fall:
                stripe = (sx * 3 + (k // 2) * 5 + int(hsh(sx, 0, 3) * 7)) % 9
                col = WATER[5] if stripe < 2 else (WATER[4] if stripe < 5 else WATER[3])
                if t < 10.25 or t > 11.75: col = WATER[2]
                if k > depth - 5: col = WATER[5] if r > 0.4 else WATER[4]
            else:
                if k < 2:
                    col = GRASS[1] if k == 0 else GRASS[0]
                elif k < 3 and r > 0.4:
                    col = GRASS[0]
                else:
                    band = vnoise(t * 1.5, k / 5.0, 33)
                    i = 3 if band > 0.62 else (2 if band > 0.38 else 1)
                    if k > depth - 6: i = max(0, i - 1)
                    if k > depth - 3: i = 0
                    col = CLIFFC[i]
                    if hsh(int(t * 3), k // 3, 34) > 0.86 and 4 < k < depth - 4:
                        col = CLIFFC[5] if r > 0.5 else CLIFFC[4]
            img[sy, sx] = col
    # right-front face (x = N), t along y
    t = N - (sx + 0.5 - OX) / 16.0
    if 0 <= t <= N:
        base = OY + (N + t) * 8
        depth = CLIFF + int(vnoise(t * 2.3, 5, 31) * 10) + (4 if hsh(sx // 3, 2, 32) > 0.7 else 0)
        for k in range(0, depth):
            sy = int(base) + k
            if sy >= H or ground[min(sy, H - 1), sx]:
                continue
            r = hsh(sx, sy, 42)
            if k < 2:
                col = GRASS[0]
            else:
                band = vnoise(t * 1.5, k / 5.0, 35)
                i = 2 if band > 0.6 else (1 if band > 0.35 else 0)
                if k > depth - 4: i = 0
                col = CLIFFC[i]
                if hsh(int(t * 3), k // 3, 36) > 0.86 and 4 < k < depth - 4:
                    col = CLIFFC[4]
            img[sy, sx] = col
# waterfall mist
for i in range(160):
    t = random.uniform(9.6, 12.4)
    x, y = P(t, N)
    y += CLIFF + random.randint(2, 16)
    x += random.randint(-6, 6)
    if 0 <= x < W and 0 <= y < H:
        img[y, x] = WATER[5] if random.random() < 0.6 else WATER[4]

base_img = Image.fromarray(img)

# ---------------------------------------------------------------- shadows
shadow = Image.new('L', (W, H), 0)
shd = ImageDraw.Draw(shadow)
def shadow_rect(x0, y0, x1, y1, h):
    s = h / 22.0
    pts = [P(x0, y0), P(x1 + s, y0 - s * 0.3), P(x1 + s, y1 - s * 0.3), P(x1, y1), P(x0, y1)]
    shd.polygon(pts, fill=1)
def shadow_blob(x, y, rx, ry, ox=3):
    sx, sy = P(x, y)
    shd.ellipse([sx - rx + ox, sy - ry, sx + rx + ox, sy + ry], fill=1)

# ---------------------------------------------------------------- sprites
sprites = []  # (key, fn, overlay_fn)
def add(key, fn, overlay=None, outline=True):
    sprites.append((key, fn, overlay, outline))

def poly(d, pts, col):
    d.polygon([P(*p) for p in pts], fill=col)
def ln(d, a, b, col):
    d.line([P(*a), P(*b)], fill=col)

def box(d, x0, y0, x1, y1, z0, z1, top, left, right):
    poly(d, [(x0, y1, z0), (x1, y1, z0), (x1, y1, z1), (x0, y1, z1)], left)
    poly(d, [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)], right)
    if top:
        poly(d, [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)], top)

def stone_box(d, x0, y0, x1, y1, z0, z1, pal=STONE, top=True):
    box(d, x0, y0, x1, y1, z0, z1, pal[0] if top else None, pal[1], pal[2])
    # brick courses
    for k, z in enumerate(range(z0 + 4, z1, 4)):
        ln(d, (x0, y1, z), (x1, y1, z), pal[2])
        ln(d, (x1, y0, z), (x1, y1, z), pal[3])
    for k, z in enumerate(range(z0, z1 - 1, 4)):
        off = 0.14 if k % 2 else 0.0
        u = x0 + 0.1 + off
        while u < x1 - 0.05:
            ln(d, (u, y1, z + 1), (u, y1, min(z + 3, z1 - 1)), pal[2]); u += 0.28
        u = y0 + 0.1 + off
        while u < y1 - 0.05:
            ln(d, (x1, u, z + 1), (x1, u, min(z + 3, z1 - 1)), pal[3]); u += 0.28
    ln(d, (x1, y1, z0), (x1, y1, z1), pal[0])

def merlons(d, x0, y0, x1, y1, z, pal=STONE, sz=0.13, step=0.26):
    # back edges first, then front edges
    u = x0
    while u < x1 - 0.02:
        box(d, u, y0, min(u + sz, x1), y0 + sz, z, z + 3, pal[0], pal[1], pal[2]); u += step
    u = y0 + step
    while u < y1 - 0.02:
        box(d, x0, u, x0 + sz, min(u + sz, y1), z, z + 3, pal[0], pal[1], pal[2]); u += step
    u = y0
    while u < y1 - 0.02:
        box(d, x1 - sz, u, x1, min(u + sz, y1), z, z + 3, pal[0], pal[1], pal[2]); u += step
    u = x0
    while u < x1 - 0.02:
        box(d, u, y1 - sz, min(u + sz, x1), y1, z, z + 3, pal[0], pal[1], pal[2]); u += step

def pyramid(d, x0, y0, x1, y1, z, h, pal, o=0.08):
    x0 -= o; y0 -= o; x1 += o; y1 += o
    ax, ay = (x0 + x1) / 2, (y0 + y1) / 2
    A = (ax, ay, z + h)
    poly(d, [(x0, y0, z), (x1, y0, z), A], pal[2])
    poly(d, [(x0, y0, z), (x0, y1, z), A], pal[2])
    poly(d, [(x1, y0, z), (x1, y1, z), A], pal[2])
    poly(d, [(x0, y1, z), (x1, y1, z), A], pal[1])
    # tile rows
    for k in range(1, 5):
        f = k / 5.0
        ln(d, (x0 + (ax - x0) * f, y1 + (ay - y1) * f, z + h * f), (x1 + (ax - x1) * f, y1 + (ay - y1) * f, z + h * f), pal[2])
        ln(d, (x1 + (ax - x1) * f, y0 + (ay - y0) * f, z + h * f), (x1 + (ax - x1) * f, y1 + (ay - y1) * f, z + h * f), pal[3])
    ln(d, (x1, y1, z), A, pal[0])
    ln(d, (x0, y1, z), (x1, y1, z), pal[3])
    ln(d, (x1, y0, z), (x1, y1, z), pal[3])

def window(d, face, a, b, z, w=0.17, h=5, lit=False, box_flower=False):
    """face 'L' -> plane y=b, a is x; face 'R' -> plane x=b, a is y"""
    def q(u, zz):
        return (u, b, zz) if face == 'L' else (b, u, zz)
    poly(d, [q(a, z), q(a + w, z), q(a + w, z + h), q(a, z + h)], TIMBER[1])
    poly(d, [q(a + 0.05, z + 1), q(a + w - 0.04, z + 1), q(a + w - 0.04, z + h - 1), q(a + 0.05, z + h - 1)], GLASS[2] if lit else GLASS[0])
    if not lit:
        x, y = P(*q(a + 0.07, z + h - 2))
        d.point((x, y), fill=GLASS[1])
    if box_flower:
        for i in range(3):
            x, y = P(*q(a + 0.03 + i * 0.06, z))
            d.point((x, y), fill=(220, 70, 90) if i != 1 else (250, 200, 80))
            d.point((x, y + 1), fill=(60, 120, 50))

def door(d, face, a, b, w=0.2, h=8, col=WOOD[2]):
    def q(u, zz):
        return (u, b, zz) if face == 'L' else (b, u, zz)
    poly(d, [q(a - 0.03, 0), q(a + w + 0.03, 0), q(a + w + 0.03, h + 1), q(a - 0.03, h + 1)], TIMBER[1])
    poly(d, [q(a, 0), q(a + w, 0), q(a + w, h), q(a, h)], col)
    x, y = P(*q(a + w - 0.05, h / 2))
    d.point((x, y), fill=(230, 200, 90))

def gable_roof(d, x0, y0, x1, y1, zw, zr, pal, ridge='x', o=0.1, wall=PLASTER):
    if ridge == 'x':
        ym = (y0 + y1) / 2
        poly(d, [(x0 - o, y0 - o, zw), (x1 + o, y0 - o, zw), (x1 + o, ym, zr), (x0 - o, ym, zr)], pal[2])
        poly(d, [(x1, y0, zw), (x1, y1, zw), (x1, ym, zr)], wall[1])
        ln(d, (x1, ym - 0.02, zr - 3), (x1, ym - 0.02, zw), TIMBER[0])
        poly(d, [(x0 - o, ym, zr), (x1 + o, ym, zr), (x1 + o, y1 + o, zw), (x0 - o, y1 + o, zw)], pal[1])
        n = max(2, int((zr - zw) / 3))
        for k in range(1, n):
            f = k / n
            yy = y1 + o - (y1 + o - ym) * f; zz = zw + (zr - zw) * f
            ln(d, (x0 - o, yy, zz), (x1 + o, yy, zz), pal[2])
            # staggered ticks
            u = x0 - o + (0.12 if k % 2 else 0.24)
            while u < x1 + o - 0.05:
                ln(d, (u, yy, zz), (u, yy + (y1 - ym) / n * 0.8, zz - (zr - zw) / n * 0.8), pal[2]); u += 0.25
        ln(d, (x0 - o, ym, zr), (x1 + o, ym, zr), pal[0])
        ln(d, (x0 - o, y1 + o, zw), (x1 + o, y1 + o, zw), pal[3])
        ln(d, (x1 + o, y1 + o, zw), (x1 + o, ym, zr), pal[3])
        ln(d, (x1 + o, ym, zr), (x1 + o, y0 - o, zw), pal[3])
    else:
        xm = (x0 + x1) / 2
        poly(d, [(x0 - o, y0 - o, zw), (xm, y0 - o, zr), (xm, y1 + o, zr), (x0 - o, y1 + o, zw)], pal[1])
        poly(d, [(x0, y1, zw), (x1, y1, zw), (xm, y1, zr)], wall[0])
        ln(d, (xm, y1, zr - 3), (xm, y1, zw), TIMBER[0])
        poly(d, [(xm, y0 - o, zr), (x1 + o, y0 - o, zw), (x1 + o, y1 + o, zw), (xm, y1 + o, zr)], pal[2])
        n = max(2, int((zr - zw) / 3))
        for k in range(1, n):
            f = k / n
            xx = x1 + o - (x1 + o - xm) * f; zz = zw + (zr - zw) * f
            ln(d, (xx, y0 - o, zz), (xx, y1 + o, zz), pal[3])
            u = y0 - o + (0.12 if k % 2 else 0.24)
            while u < y1 + o - 0.05:
                ln(d, (xx, u, zz), (xx + (x1 - xm) / n * 0.8, u, zz - (zr - zw) / n * 0.8), pal[3]); u += 0.25
        ln(d, (xm, y0 - o, zr), (xm, y1 + o, zr), pal[0])
        ln(d, (x1 + o, y0 - o, zw), (x1 + o, y1 + o, zw), pal[3])
        ln(d, (x0 - o, y1 + o, zw), (xm, y1 + o, zr), pal[3])
        ln(d, (xm, y1 + o, zr), (x1 + o, y1 + o, zw), pal[3])

def timber_walls(d, x0, y0, x1, y1, z0, z1, floors=1):
    box(d, x0, y0, x1, y1, z0, z1, None, PLASTER[0], PLASTER[1])
    fh = (z1 - z0) / floors
    for f in range(floors + 1):
        z = int(z0 + f * fh) if f < floors else z1
        ln(d, (x0, y1, z), (x1, y1, z), TIMBER[0])
        ln(d, (x1, y0, z), (x1, y1, z), TIMBER[1])
    for u in np.arange(x0, x1 + 0.01, 0.5 if x1 - x0 > 1 else (x1 - x0) / 2):
        ln(d, (u, y1, z0), (u, y1, z1), TIMBER[0])
    for u in np.arange(y0, y1 + 0.01, 0.5 if y1 - y0 > 1 else (y1 - y0) / 2):
        ln(d, (x1, u, z0), (x1, u, z1), TIMBER[1])
    # braces on right face
    ln(d, (x1, y0, z0), (x1, y0 + min(0.4, (y1 - y0) / 2), z0 + fh), TIMBER[1])

smoke_list = []
def house(x0, y0, x1, y1, floors=1, roof=ROOF_RED, ridge='x', chimney=True, lit=False):
    wall_h = 3 + 12 * floors
    depth = (y1 - y0) if ridge == 'x' else (x1 - x0)
    rh = int(depth * 11) + 3
    shadow_rect(x0, y0, x1, y1, wall_h + rh)
    cx = (x0 + x1) / 2; cy = (y0 + y1) / 2
    def fn(d):
        stone_box(d, x0, y0, x1, y1, 0, 3)
        timber_walls(d, x0, y0, x1, y1, 3, wall_h, floors)
        # door + windows on left (front) face
        dw = 0.2
        door(d, 'L', x0 + (x1 - x0) * 0.25, y1, h=8)
        for f in range(floors):
            zb = 6 + f * 12 if f else 6
            xs = [x0 + (x1 - x0) * 0.62] if f == 0 else [x0 + (x1 - x0) * 0.2, x0 + (x1 - x0) * 0.62]
            if x1 - x0 > 1.2 and f == 0:
                xs.append(x0 + (x1 - x0) * 0.82 - 0.1)
            for xw in xs:
                window(d, 'L', xw, y1, zb if f == 0 else 3 + 12 * f + 3, lit=lit and f == 0, box_flower=(f == floors - 1))
        for f in range(floors):
            for yw in ([y0 + (y1 - y0) * 0.4] if y1 - y0 < 1.2 else [y0 + 0.25, y0 + (y1 - y0) - 0.45]):
                window(d, 'R', yw, x1, 6 + f * 12)
        if chimney:
            if ridge == 'x':
                chx, chy = x0 + (x1 - x0) * 0.25, y0 + (y1 - y0) * 0.3
            else:
                chx, chy = x0 + (x1 - x0) * 0.3, y0 + (y1 - y0) * 0.25
            stone_box(d, chx, chy, chx + 0.16, chy + 0.16, wall_h, wall_h + rh + 2)
        gable_roof(d, x0, y0, x1, y1, wall_h, wall_h + rh, roof, ridge)
        if chimney:
            # visible part of chimney above front slope
            stone_box(d, chx, chy, chx + 0.16, chy + 0.16, wall_h + rh - 4, wall_h + rh + 3)
            smoke_list.append(P(chx + 0.08, chy + 0.08, wall_h + rh + 4))
    add(cx + cy, fn)

def tree(x, y, size=1.0, kind='oak'):
    shadow_blob(x, y, int(6 * size), int(3 * size))
    sx, sy = P(x, y)
    rnd = random.Random(int(x * 1000 + y * 7))
    def fn(d):
        if kind == 'oak':
            d.rectangle([sx - 1, sy - 7, sx + 1, sy], fill=WOOD[2])
            d.point((sx - 1, sy - 6), fill=WOOD[1]); d.point((sx - 1, sy - 3), fill=WOOD[1])
            r = 7 * size
            cy = sy - 9 - 6 * size
            blobs = [(0, 0, r)] + [(rnd.uniform(-r * 0.7, r * 0.7), rnd.uniform(-r * 0.6, r * 0.4), r * rnd.uniform(0.45, 0.65)) for _ in range(5)]
            for bx, by, br in blobs:
                d.ellipse([sx + bx - br, cy + by - br, sx + bx + br, cy + by + br], fill=LEAF[1])
            for bx, by, br in blobs:
                d.ellipse([sx + bx - br * 0.85 - 1, cy + by - br * 0.85 - 1, sx + bx + br * 0.75 - 1, cy + by + br * 0.75 - 1], fill=LEAF[2])
            for bx, by, br in blobs:
                if bx < 1 and by < 1:
                    d.ellipse([sx + bx - br * 0.6 - 2, cy + by - br * 0.6 - 2, sx + bx + br * 0.3 - 2, cy + by + br * 0.3 - 2], fill=LEAF[3])
            d.ellipse([sx - r * 0.5 - 2, cy - r * 0.6 - 1, sx - r * 0.1 - 2, cy - r * 0.2 - 1], fill=LEAF[4])
            for i in range(int(14 * size)):
                px, py = sx + rnd.uniform(-r, r), cy + rnd.uniform(-r, r)
                if (px - sx) ** 2 + (py - cy) ** 2 < (r * 0.9) ** 2:
                    d.point((int(px), int(py)), fill=LEAF[0] if px > sx else LEAF[3])
            if rnd.random() < 0.3:  # apples
                for i in range(3):
                    d.point((int(sx + rnd.uniform(-r * 0.6, r * 0.6)), int(cy + rnd.uniform(-r * 0.3, r * 0.6))), fill=(220, 60, 50))
        else:
            d.rectangle([sx - 1, sy - 4, sx, sy], fill=WOOD[3])
            hgt = 22 * size
            tiers = 3
            for i in range(tiers):
                top = sy - hgt + i * hgt * 0.24
                base = sy - 3 - (tiers - 1 - i) * hgt * 0.17
                w = (4 + i * 2.6) * size
                d.polygon([(sx, top), (sx + w, base), (sx - w, base)], fill=PINE[2])
                d.polygon([(sx, top), (sx + w, base), (sx + 1, base)], fill=PINE[1])
                d.line([(sx - w + 1, base), (sx - 1, base)], fill=PINE[1])
                d.line([(sx - 1, top + 2), (sx - w * 0.6, base - 1)], fill=PINE[3])
    add(x + y, fn)

def person(x, y, shirt, hair=(70, 44, 30), carry=None):
    shadow_blob(x, y, 2, 1, ox=1)
    sx, sy = P(x, y)
    def fn(d):
        d.point([(sx - 1, sy - 1), (sx + 1, sy - 1), (sx - 1, sy - 2), (sx + 1, sy - 2)], fill=(60, 48, 60))
        d.rectangle([sx - 1, sy - 5, sx + 1, sy - 3], fill=shirt)
        d.point((sx - 1, sy - 5), fill=tuple(min(255, c + 40) for c in shirt))
        d.rectangle([sx - 1, sy - 7, sx, sy - 6], fill=(236, 188, 148))
        d.point([(sx - 1, sy - 8), (sx, sy - 8), (sx + 1, sy - 7)], fill=hair)
        if carry == 'sack':
            d.rectangle([sx + 1, sy - 8, sx + 2, sy - 5], fill=(210, 190, 140))
        elif carry == 'spear':
            d.line([(sx + 2, sy - 11), (sx + 2, sy - 1)], fill=WOOD[2])
            d.point((sx + 2, sy - 12), fill=(220, 220, 230))
    add(x + y + 0.01, fn)

# ---- castle (tiles 1..4)
def castle():
    t = 0.38
    towers = [(1.4, 1.4), (3.6, 1.4), (1.4, 3.6), (3.6, 3.6)]
    shadow_rect(1.0, 1.0, 4.0, 4.0, 30)
    def tower(cx, cy):
        def fn(d):
            stone_box(d, cx - t, cy - t, cx + t, cy + t, 0, 36)
            window(d, 'L', cx - 0.08, cy + t, 22, w=0.13, h=5)
            window(d, 'R', cy - 0.08, cx + t, 22, w=0.13, h=5)
            pyramid(d, cx - t, cy - t, cx + t, cy + t, 36, 18, ROOF_BLUE)
        def ov(d):
            ax, ay = P(cx, cy, 54)
            d.line([(ax, ay - 7), (ax, ay)], fill=WOOD[3])
            d.rectangle([ax + 1, ay - 7, ax + 4, ay - 5], fill=(200, 40, 50))
            d.point((ax + 4, ay - 5), fill=(150, 30, 40)); d.point((ax + 2, ay - 6), fill=(250, 210, 80))
        add(cx + cy, fn, ov)
    def wall(x0, y0, x1, y1, gate=False):
        def fn(d):
            stone_box(d, x0, y0, x1, y1, 0, 22)
            merlons(d, x0, y0, x1, y1, 22)
            if gate:
                gx = (x0 + x1) / 2
                poly(d, [(gx - 0.22, y1, 0), (gx + 0.22, y1, 0), (gx + 0.22, y1, 11), (gx + 0.12, y1, 14), (gx - 0.12, y1, 14), (gx - 0.22, y1, 11)], STONE[3])
                poly(d, [(gx - 0.17, y1, 0), (gx + 0.17, y1, 0), (gx + 0.17, y1, 10), (gx + 0.09, y1, 12), (gx - 0.09, y1, 12), (gx - 0.17, y1, 10)], (40, 30, 34))
                for u in np.arange(gx - 0.14, gx + 0.16, 0.07):
                    ln(d, (u, y1, 1), (u, y1, 11), (96, 90, 96))
                for z in (3, 6, 9):
                    ln(d, (gx - 0.16, y1, z), (gx + 0.16, y1, z), (96, 90, 96))
                # banners
                for bx in (gx - 0.42, gx + 0.3):
                    poly(d, [(bx, y1 + 0.01, 19), (bx + 0.13, y1 + 0.01, 19), (bx + 0.13, y1 + 0.01, 9), (bx + 0.065, y1 + 0.01, 7), (bx, y1 + 0.01, 9)], (176, 40, 52))
                    ln(d, (bx + 0.065, y1 + 0.01, 16), (bx + 0.065, y1 + 0.01, 11), (240, 200, 80))
        add((x0 + x1) / 2 + (y0 + y1) / 2, fn)
    def keep():
        x0, y0, x1, y1 = 2.0, 2.0, 3.0, 3.0
        def fn(d):
            stone_box(d, x0, y0, x1, y1, 0, 52)
            merlons(d, x0, y0, x1, y1, 52, sz=0.14, step=0.25)
            for z in (14, 30):
                window(d, 'L', 2.2, y1, z, w=0.13, h=6); window(d, 'L', 2.65, y1, z, w=0.13, h=6)
                window(d, 'R', 2.42, x1, z, w=0.13, h=6)
            window(d, 'L', 2.42, y1, 42, w=0.13, h=5, lit=True)
            # stair turret
            stone_box(d, 2.72, 2.72, 3.12, 3.12, 0, 60)
            pyramid(d, 2.72, 2.72, 3.12, 3.12, 60, 12, ROOF_BLUE, o=0.05)
        def ov(d):
            ax, ay = P(2.3, 2.3, 55)
            d.line([(ax, ay - 14), (ax, ay)], fill=WOOD[3])
            pts = [(ax + 1, ay - 14), (ax + 9, ay - 12), (ax + 1, ay - 9)]
            d.polygon(pts, fill=(60, 90, 180))
            d.line([(ax + 1, ay - 10), (ax + 6, ay - 11)], fill=(40, 60, 130))
            d.point((ax + 3, ay - 12), fill=(250, 220, 90))
        add(5.0, fn, ov)
    for cx, cy in towers:
        tower(cx, cy)
    wall(1.4, 1.25, 3.6, 1.55)
    wall(1.25, 1.4, 1.55, 3.6)
    wall(3.45, 1.4, 3.75, 3.6)
    wall(1.4, 3.45, 3.6, 3.75, gate=True)
    keep()
castle()

# ---- church
def church():
    x0, y0, x1, y1 = 6.35, 1.3, 8.45, 2.6
    shadow_rect(x0, y0, 9.4, y1, 50)
    def nave(d):
        stone_box(d, x0, y0, x1, y1, 0, 18, pal=STONE)
        for u in (6.6, 7.1, 7.6, 8.05):
            poly(d, [(u, y1, 5), (u + 0.13, y1, 5), (u + 0.13, y1, 12), (u + 0.065, y1, 14), (u, y1, 12)], TIMBER[1])
            poly(d, [(u + 0.03, y1, 6), (u + 0.1, y1, 6), (u + 0.1, y1, 12), (u + 0.03, y1, 12)], (80, 60, 140))
            x, y = P(u + 0.06, y1, 10); d.point((x, y), fill=(230, 90, 80)); d.point((x, y - 2), fill=(250, 210, 90))
        gable_roof(d, x0, y0, x1, y1, 18, 34, ROOF_SLATE, 'x', wall=STONE)
    add((x0 + x1) / 2 + (y0 + y1) / 2, nave)
    def tower(d):
        a0, b0, a1, b1 = 8.45, 1.45, 9.35, 2.45
        stone_box(d, a0, b0, a1, b1, 0, 44)
        door(d, 'L', 8.78, b1, w=0.24, h=10, col=WOOD[1])
        poly(d, [(8.72, b1, 30), (9.08, b1, 30), (9.08, b1, 38), (8.9, b1, 41), (8.72, b1, 38)], (40, 30, 34))
        x, y = P(8.9, b1, 33); d.ellipse([x - 2, y - 3, x + 2, y + 1], fill=(220, 180, 70)); d.point((x, y - 1), fill=(150, 110, 40))
        window(d, 'R', 1.85, a1, 30, w=0.16, h=8)
        pyramid(d, a0, b0, a1, b1, 44, 30, ROOF_SLATE, o=0.06)
    def ov(d):
        ax, ay = P(8.9, 1.95, 74)
        d.line([(ax, ay - 7), (ax, ay)], fill=(230, 190, 80)); d.line([(ax - 2, ay - 5), (ax + 2, ay - 5)], fill=(230, 190, 80))
    add(8.9 + 1.95, tower, ov)
church()

# ---- windmill
def windmill(x, y):
    s = 0.34
    shadow_rect(x - s, y - s, x + s, y + s, 50)
    def fn(d):
        stone_box(d, x - s, y - s, x + s, y + s, 0, 6)
        box(d, x - s + 0.03, y - s + 0.03, x + s - 0.03, y + s - 0.03, 6, 30, None, PLASTER[0], PLASTER[1])
        for z in (6, 18, 30):
            ln(d, (x - s, y + s - 0.03, z), (x + s - 0.03, y + s - 0.03, z), TIMBER[0])
        door(d, 'L', x - 0.1, y + s - 0.03, h=8)
        window(d, 'R', y - 0.06, x + s - 0.03, 20, w=0.13, h=4)
        gable_roof(d, x - s, y - s, x + s, y + s, 30, 42, THATCH, 'y')
        hx, hy = P(x, y + s + 0.1, 34)
        for k in range(4):
            a = math.radians(25 + k * 90)
            ex, ey = hx + math.cos(a) * 19, hy + math.sin(a) * 19
            px, py = -math.sin(a), math.cos(a)
            sail = [(hx + math.cos(a) * 5 + px * 1, hy + math.sin(a) * 5 + py * 1), (ex + px * 1, ey + py * 1),
                    (ex + px * 5, ey + py * 5), (hx + math.cos(a) * 5 + px * 5, hy + math.sin(a) * 5 + py * 5)]
            d.polygon(sail, fill=(236, 226, 200))
            for f in (0.45, 0.7):
                d.line([(hx + (ex - hx) * f + px, hy + (ey - hy) * f + py), (hx + (ex - hx) * f + px * 5, hy + (ey - hy) * f + py * 5)], fill=(180, 164, 136))
            d.line([(hx, hy), (ex, ey)], fill=WOOD[2])
        d.ellipse([hx - 2, hy - 2, hx + 2, hy + 2], fill=WOOD[3])
    add(x + y, fn)
windmill(6.5, 12.4)

# ---- barn
def barn(x0, y0, x1, y1):
    shadow_rect(x0, y0, x1, y1, 26)
    def fn(d):
        box(d, x0, y0, x1, y1, 0, 14, None, (168, 64, 48), (130, 48, 40))
        for u in np.arange(x0 + 0.1, x1, 0.12):
            ln(d, (u, y1, 0), (u, y1, 14), (146, 54, 44))
        for u in np.arange(y0 + 0.1, y1, 0.12):
            ln(d, (x1, u, 0), (x1, u, 14), (110, 40, 36))
        # big door with X
        a, b = x0 + 0.35, x0 + 0.85
        poly(d, [(a, y1, 0), (b, y1, 0), (b, y1, 11), (a, y1, 11)], (236, 226, 200))
        poly(d, [(a + 0.05, y1, 1), (b - 0.05, y1, 1), (b - 0.05, y1, 10), (a + 0.05, y1, 10)], (150, 56, 44))
        ln(d, (a + 0.05, y1, 1), (b - 0.05, y1, 10), (236, 226, 200)); ln(d, (a + 0.05, y1, 10), (b - 0.05, y1, 1), (236, 226, 200))
        gable_roof(d, x0, y0, x1, y1, 14, 26, THATCH, 'y', wall=[(168, 64, 48), (130, 48, 40)])
        # hay bales
    add((x0 + x1) / 2 + (y0 + y1) / 2, fn)
    for i, (hx, hy) in enumerate([(x1 + 0.25, y1 - 0.2), (x1 + 0.3, y1 - 0.55)]):
        def hb(d, hx=hx, hy=hy):
            box(d, hx - 0.14, hy - 0.12, hx + 0.14, hy + 0.12, 0, 5, THATCH[0], THATCH[1], THATCH[2])
            ln(d, (hx - 0.14, hy + 0.12, 2), (hx + 0.14, hy + 0.12, 2), THATCH[3])
        add(hx + hy, hb)
barn(7.25, 11.2, 8.75, 12.6)

# ---- well, stalls, bridge, fences, carts
def well(x, y):
    shadow_rect(x - 0.22, y - 0.22, x + 0.22, y + 0.22, 14)
    def fn(d):
        stone_box(d, x - 0.22, y - 0.22, x + 0.22, y + 0.22, 0, 6)
        poly(d, [(x - 0.15, y - 0.15, 6), (x + 0.15, y - 0.15, 6), (x + 0.15, y + 0.15, 6), (x - 0.15, y + 0.15, 6)], WATER[1])
        for px, py in ((x - 0.2, y - 0.02), (x + 0.2, y - 0.02)):
            ln(d, (px, py, 6), (px, py, 16), WOOD[2])
        gable_roof(d, x - 0.26, y - 0.24, x + 0.26, y + 0.2, 15, 21, ROOF_RED, 'x', o=0.03, wall=[WOOD[1], WOOD[2]])
    add(x + y, fn)
well(6.0, 7.0)

def stall(x0, y0, x1, y1, stripe, goods):
    def fn(d):
        box(d, x0, y0 + 0.2, x1, y1, 0, 5, WOOD[1], WOOD[1], WOOD[2])
        for gx in np.arange(x0 + 0.06, x1 - 0.05, 0.1):
            for gy in (y0 + 0.35, y1 - 0.12):
                px, py = P(gx, gy, 6)
                c = goods[int(gx * 10 + gy * 3) % len(goods)]
                d.point([(px, py), (px + 1, py)], fill=c); d.point((px, py - 1), fill=tuple(min(255, v + 40) for v in c))
        for px, py in ((x0, y1), (x1, y1), (x1, y0)):
            ln(d, (px, py, 0), (px, py, 13), WOOD[3])
        n = 6
        for i in range(n):
            a = x0 - 0.05 + (x1 - x0 + 0.1) * i / n; b = x0 - 0.05 + (x1 - x0 + 0.1) * (i + 1) / n
            c = stripe if i % 2 == 0 else (240, 232, 214)
            poly(d, [(a, y0 - 0.05, 15), (b, y0 - 0.05, 15), (b, y1 + 0.08, 11), (a, y1 + 0.08, 11)], c)
        for i in range(n):
            a = x0 - 0.05 + (x1 - x0 + 0.1) * i / n; b = x0 - 0.05 + (x1 - x0 + 0.1) * (i + 1) / n
            c = tuple(int(v * 0.8) for v in (stripe if i % 2 == 0 else (240, 232, 214)))
            poly(d, [(a, y1 + 0.08, 11), (b, y1 + 0.08, 11), (b, y1 + 0.08, 9), (a, y1 + 0.08, 9)], c)
    add((x0 + x1) / 2 + (y0 + y1) / 2, fn)
stall(4.25, 7.3, 4.95, 7.9, (196, 54, 54), [(220, 60, 50), (240, 180, 60), (120, 180, 70)])
stall(6.9, 5.15, 7.6, 5.75, (58, 92, 170), [(200, 170, 120), (170, 110, 60), (236, 220, 180)])
stall(6.95, 7.55, 7.65, 8.15, (64, 140, 70), [(230, 90, 120), (250, 200, 80), (190, 70, 160)])

def bridge():
    x0, x1, y0, y1 = 10.85, 13.15, 6.12, 6.88
    def fn(d):
        box(d, x0, y0, x1, y1, 0, 3, WOOD[0], WOOD[2], WOOD[3])
        for u in np.arange(x0 + 0.12, x1, 0.14):
            ln(d, (u, y0, 3), (u, y1, 3), WOOD[1])
        for px in np.arange(x0, x1 + 0.01, (x1 - x0) / 4):
            ln(d, (px, y0, 3), (px, y0, 9), WOOD[2])
        ln(d, (x0, y0, 8), (x1, y0, 8), WOOD[1])
        for px in np.arange(x0, x1 + 0.01, (x1 - x0) / 4):
            ln(d, (px, y1, 0), (px, y1, 9), WOOD[3])
        ln(d, (x0, y1, 8), (x1, y1, 8), WOOD[0])
        ln(d, (x0, y1, 7), (x1, y1, 7), WOOD[2])
    add(12.0 + 6.5, fn)
bridge()

def fence(ax, ay, bx, by):
    L = math.hypot(bx - ax, by - ay)
    n = max(1, int(L / 0.5))
    for i in range(n):
        p0 = (ax + (bx - ax) * i / n, ay + (by - ay) * i / n)
        p1 = (ax + (bx - ax) * (i + 1) / n, ay + (by - ay) * (i + 1) / n)
        def fn(d, p0=p0, p1=p1):
            ln(d, (p0[0], p0[1], 2), (p1[0], p1[1], 2), WOOD[1])
            ln(d, (p0[0], p0[1], 5), (p1[0], p1[1], 5), WOOD[0])
            for p in (p0, p1):
                ln(d, (p[0], p[1], 0), (p[0], p[1], 7), WOOD[2])
        add((p0[0] + p1[0]) / 2 + (p0[1] + p1[1]) / 2 + 0.3, fn)
fence(0.05, 8.95, 4.0, 8.95)
fence(3.95, 9.0, 3.95, 14.9)

def logs(x, y):
    def fn(d):
        for i, (dx, z) in enumerate([(0, 0), (0.2, 0), (0.4, 0), (0.1, 4), (0.3, 4)]):
            a = x + dx
            box(d, a, y - 0.4, a + 0.17, y, z, z + 4, WOOD[0], WOOD[1], WOOD[2])
            px, py = P(a + 0.085, y, z + 2)
            d.point((px, py), fill=(220, 180, 120)); d.point((px + 1, py), fill=(200, 150, 100))
    add(x + y, fn)

# ---------------------------------------------------------------- place town
house(8.15, 4.15, 9.85, 5.75, floors=2, roof=ROOF_RED, ridge='x')
house(8.2, 7.2, 9.05, 8.85, floors=1, roof=ROOF_BLUE, ridge='y', lit=True)
house(9.3, 7.3, 10.15, 8.15, floors=1, roof=ROOF_RED, ridge='x', chimney=False)
house(3.1, 7.2, 3.9, 8.85, floors=2, roof=ROOF_BLUE, ridge='y')
house(0.2, 7.2, 1.85, 8.0, floors=1, roof=ROOF_RED, ridge='x')
house(1.95, 7.25, 2.8, 8.1, floors=1, roof=THATCH, ridge='x', chimney=False)
house(6.25, 3.2, 7.85, 4.8, floors=1, roof=ROOF_RED, ridge='x')
house(3.2, 5.15, 3.95, 5.85, floors=1, roof=THATCH, ridge='y', chimney=False)
house(6.25, 9.2, 7.1, 10.85, floors=1, roof=ROOF_BLUE, ridge='y', lit=True)
house(4.1, 10.15, 4.9, 11.85, floors=1, roof=THATCH, ridge='y')
house(13.2, 7.25, 14.6, 8.1, floors=1, roof=THATCH, ridge='x')
house(9.25, 1.6, 10.1, 3.2, floors=2, roof=ROOF_RED, ridge='y')
logs(13.3, 8.85)

occupied = set()
for (tx, ty) in [(a, b) for a in range(1, 4) for b in range(1, 4)]:
    occupied.add((tx, ty))
for t in [(6, 1), (7, 1), (8, 1), (9, 1), (9, 2), (6, 2), (7, 2), (8, 2), (8, 4), (9, 4), (8, 5), (9, 5), (8, 7), (8, 8), (9, 7),
          (3, 7), (3, 8), (0, 7), (1, 7), (2, 7), (6, 3), (7, 3), (6, 4), (7, 4), (3, 5), (6, 9), (6, 10), (4, 10), (4, 11),
          (13, 7), (14, 7), (13, 8), (9, 3), (10, 8), (7, 11), (8, 11), (7, 12), (8, 12), (6, 12), (10, 7), (9, 8), (3,9),(3,10)]:
    occupied.add(t)

# forest on east bank + scattered trees
for ty in range(N):
    for tx in range(N):
        c = T(tx, ty)
        if c != 'G' or (tx, ty) in occupied:
            continue
        east = tx >= 13 or (tx >= 12 and ty >= 10)
        if east and ty in (6,):
            continue
        p = 0.0
        if east: p = 0.95
        elif tx == 0 or ty == 0: p = 0.35
        elif tx >= 10: p = 0.35
        else: p = 0.12
        if T(tx, ty + 1) == 'R' or T(tx + 1, ty) == 'R' or T(tx - 1, ty) == 'R' or T(tx, ty - 1) == 'R':
            p *= 0.4
        if random.random() < p:
            cnt = 2 if east and random.random() < 0.6 else 1
            for k in range(cnt):
                x = tx + random.uniform(0.25, 0.75); y = ty + random.uniform(0.25, 0.75)
                kind = 'pine' if (east and random.random() < 0.75) or random.random() < 0.15 else 'oak'
                tree(x, y, random.uniform(0.8, 1.15), kind)
# trees near castle & bushes
for (x, y) in [(0.5, 0.6), (0.6, 2.2), (0.4, 4.6), (4.5, 0.5), (4.6, 2.6), (4.4, 4.4), (1.3, 5.3)]:
    tree(x, y, random.uniform(0.85, 1.1), 'oak')

# people
people = [(5.5, 2.0, (180, 60, 60)), (5.4, 4.3, (60, 90, 170), None), (6.4, 6.3, (200, 170, 60)), (4.6, 6.6, (120, 60, 140)),
          (5.6, 8.0, (60, 130, 80)), (7.4, 6.6, (180, 100, 50)), (8.5, 6.4, (90, 90, 150)), (10.3, 6.5, (170, 60, 60)),
          (12.0, 6.5, (200, 190, 160)), (5.5, 10.5, (150, 110, 70)), (5.4, 13.2, (90, 140, 160)), (1.0, 10.4, (200, 160, 90)),
          (2.6, 12.0, (110, 80, 60)), (2.6, 5.0, (150, 150, 170)), (2.3, 4.4, (150, 150, 170)), (13.8, 6.6, (120, 90, 60)),
          (3.5, 6.5, (190, 80, 120)), (6.9, 7.0, (70, 110, 70))]
for i, pp in enumerate(people):
    x, y, c = pp[0], pp[1], pp[2]
    carry = 'spear' if (2 <= x <= 2.7 and 4 <= y <= 5.1) else ('sack' if i % 4 == 1 else None)
    person(x, y, c, hair=random.choice([(70, 44, 30), (200, 150, 70), (40, 30, 30), (150, 70, 40)]), carry=carry)

# ---------------------------------------------------------------- apply shadows on ground
sh = np.array(shadow) > 0
arr = np.array(base_img).astype(np.int32)
mask = sh & ground
arr[mask] = (arr[mask] * np.array([0.66, 0.7, 0.82])).astype(np.int32)
frame = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).convert('RGBA')

# selection cursor on ground (tile 10,8)
cd = ImageDraw.Draw(frame)
def tile_outline(tx, ty, col):
    pts = [P(tx, ty), P(tx + 1, ty), P(tx + 1, ty + 1), P(tx, ty + 1)]
    for i in range(4):
        a, b = pts[i], pts[(i + 1) % 4]
        cd.line([a, (a[0] + (b[0] - a[0]) * 0.3, a[1] + (b[1] - a[1]) * 0.3)], fill=col)
        cd.line([b, (b[0] + (a[0] - b[0]) * 0.3, b[1] + (a[1] - b[1]) * 0.3)], fill=col)
tile_outline(10, 8, (250, 236, 120))
gp = Image.new('RGBA', (W, H), (0, 0, 0, 0))
ImageDraw.Draw(gp).polygon([P(10, 8), P(11, 8), P(11, 9), P(10, 9)], fill=(140, 255, 140, 60))
frame = Image.alpha_composite(frame, gp)

# ---------------------------------------------------------------- composite sprites with outline
sprites.sort(key=lambda s: s[0])
for key, fn, ov, outline in sprites:
    layer = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    fn(d)
    if outline:
        a = np.array(layer)
        m = a[:, :, 3] > 0
        dil = m.copy()
        dil[1:, :] |= m[:-1, :]; dil[:-1, :] |= m[1:, :]; dil[:, 1:] |= m[:, :-1]; dil[:, :-1] |= m[:, 1:]
        e = dil & ~m
        a[e] = (*OUT, 255)
        layer = Image.fromarray(a)
    if ov:
        ov(ImageDraw.Draw(layer))
    frame = Image.alpha_composite(frame, layer)

# smoke
sm = ImageDraw.Draw(frame)
for (x, y) in smoke_list:
    for k in range(4):
        r = 1.6 + k * 0.7
        cx = x + int(math.sin(k * 1.3) * 1.5) + k
        cy = y - 2 - k * 4
        a = 200 - k * 45
        sm.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(206, 210, 222, a))
        sm.ellipse([cx - r, cy - r, cx + r - 1, cy + r - 1], fill=(240, 240, 244, a))

# ghost building at tile (10,8)
ghost = Image.new('RGBA', (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(ghost)
x0, y0, x1, y1 = 10.15, 8.15, 10.85, 8.85
gc = [(170, 255, 170, 150), (120, 220, 130, 150), (90, 190, 110, 150)]
box(gd, x0, y0, x1, y1, 0, 14, None, gc[0], gc[1])
poly(gd, [(x0 - 0.08, (y0 + y1) / 2, 23), (x1 + 0.08, (y0 + y1) / 2, 23), (x1 + 0.08, y1 + 0.08, 14), (x0 - 0.08, y1 + 0.08, 14)], gc[0])
poly(gd, [(x1, y0, 14), (x1, y1, 14), (x1, (y0 + y1) / 2, 23)], gc[2])
ga = np.array(ghost); m = ga[:, :, 3] > 0
dil = m.copy(); dil[1:, :] |= m[:-1, :]; dil[:-1, :] |= m[1:, :]; dil[:, 1:] |= m[:, :-1]; dil[:, :-1] |= m[:, 1:]
ga[dil & ~m] = (220, 255, 220, 255)
frame = Image.alpha_composite(frame, Image.fromarray(ga))

# ---------------------------------------------------------------- pixel font + UI
FONT = {
 'A': [".#.", "#.#", "###", "#.#", "#.#"], 'B': ["##.", "#.#", "##.", "#.#", "##."], 'C': [".##", "#..", "#..", "#..", ".##"],
 'D': ["##.", "#.#", "#.#", "#.#", "##."], 'E': ["###", "#..", "##.", "#..", "###"], 'F': ["###", "#..", "##.", "#..", "#.."],
 'G': [".##", "#..", "#.#", "#.#", ".##"], 'H': ["#.#", "#.#", "###", "#.#", "#.#"], 'I': ["###", ".#.", ".#.", ".#.", "###"],
 'J': ["..#", "..#", "..#", "#.#", ".#."], 'K': ["#.#", "#.#", "##.", "#.#", "#.#"], 'L': ["#..", "#..", "#..", "#..", "###"],
 'M': ["#.#", "###", "###", "#.#", "#.#"], 'N': ["##.", "#.#", "#.#", "#.#", "#.#"], 'O': [".#.", "#.#", "#.#", "#.#", ".#."],
 'P': ["##.", "#.#", "##.", "#..", "#.."], 'Q': [".#.", "#.#", "#.#", "##.", ".##"], 'R': ["##.", "#.#", "##.", "#.#", "#.#"],
 'S': [".##", "#..", ".#.", "..#", "##."], 'T': ["###", ".#.", ".#.", ".#.", ".#."], 'U': ["#.#", "#.#", "#.#", "#.#", "###"],
 'V': ["#.#", "#.#", "#.#", "#.#", ".#."], 'W': ["#.#", "#.#", "###", "###", "#.#"], 'X': ["#.#", "#.#", ".#.", "#.#", "#.#"],
 'Y': ["#.#", "#.#", ".#.", ".#.", ".#."], 'Z': ["###", "..#", ".#.", "#..", "###"],
 '0': ["###", "#.#", "#.#", "#.#", "###"], '1': [".#.", "##.", ".#.", ".#.", "###"], '2': ["##.", "..#", ".#.", "#..", "###"],
 '3': ["##.", "..#", ".#.", "..#", "##."], '4': ["#.#", "#.#", "###", "..#", "..#"], '5': ["###", "#..", "##.", "..#", "##."],
 '6': [".##", "#..", "###", "#.#", "###"], '7': ["###", "..#", ".#.", ".#.", ".#."], '8': ["###", "#.#", "###", "#.#", "###"],
 '9': ["###", "#.#", "###", "..#", "##."], ',': ["...", "...", "...", ".#.", "#.."], ' ': ["...", "...", "...", "...", "..."],
 ':': ["...", ".#.", "...", ".#.", "..."], '/': ["..#", "..#", ".#.", "#..", "#.."], '+': ["...", ".#.", "###", ".#.", "..."],
 '.': ["...", "...", "...", "...", ".#."], '-': ["...", "...", "###", "...", "..."],
}
ui = ImageDraw.Draw(frame)
def text(x, y, s, col=(250, 240, 210), shadow=(30, 20, 24)):
    cx = x
    for ch in s.upper():
        g = FONT.get(ch, FONT[' '])
        for r, row in enumerate(g):
            for c, v in enumerate(row):
                if v == '#':
                    if shadow: ui.point((cx + c + 1, y + r + 1), fill=shadow)
                    ui.point((cx + c, y + r), fill=col)
        cx += 4
    return cx

def panel(x0, y0, x1, y1):
    ui.rectangle([x0, y0, x1, y1], fill=(30, 20, 24))
    ui.rectangle([x0 + 1, y0 + 1, x1 - 1, y1 - 1], fill=(190, 150, 70))
    ui.rectangle([x0 + 2, y0 + 2, x1 - 2, y1 - 2], fill=(110, 72, 46))
    ui.rectangle([x0 + 3, y0 + 3, x1 - 2, y1 - 2], fill=(84, 54, 36))
    ui.line([(x0 + 3, y0 + 3), (x1 - 3, y0 + 3)], fill=(130, 88, 56))
    for xx in range(x0 + 6, x1 - 3, 9):  # wood grain
        ui.point((xx, y0 + 4 + (xx // 9) % max(1, (y1 - y0 - 7))), fill=(96, 62, 40))

def icon(kind, x, y):
    if kind == 'gold':
        ui.ellipse([x, y, x + 6, y + 6], fill=(150, 100, 30)); ui.ellipse([x, y, x + 5, y + 5], fill=(240, 196, 60))
        ui.ellipse([x + 1, y + 1, x + 4, y + 4], fill=(214, 160, 40)); ui.point((x + 2, y + 1), fill=(255, 240, 160))
    elif kind == 'wood':
        for i, (dx, dy) in enumerate([(0, 3), (3, 3), (1.5, 0)]):
            ui.rectangle([x + dx, y + dy, x + dx + 3, y + dy + 3], fill=WOOD[2])
            ui.rectangle([x + dx + 1, y + dy + 1, x + dx + 2, y + dy + 2], fill=(220, 180, 120))
    elif kind == 'stone':
        ui.polygon([(x, y + 6), (x + 1, y + 2), (x + 3, y), (x + 6, y + 2), (x + 6, y + 6)], fill=STONE[2])
        ui.polygon([(x + 1, y + 5), (x + 2, y + 2), (x + 3, y + 1), (x + 5, y + 3), (x + 4, y + 5)], fill=STONE[1])
        ui.point((x + 3, y + 2), fill=STONE[0])
    elif kind == 'food':
        ui.line([(x + 3, y), (x + 3, y + 6)], fill=WHEAT[0])
        for k in range(3):
            ui.point([(x + 2, y + 1 + k * 2), (x + 4, y + 1 + k * 2)], fill=WHEAT[2])
        ui.point((x + 3, y), fill=WHEAT[3])
    elif kind == 'pop':
        ui.rectangle([x + 2, y, x + 4, y + 2], fill=(236, 188, 148)); ui.rectangle([x + 1, y + 3, x + 5, y + 6], fill=(80, 120, 190))
    elif kind == 'heart':
        ui.polygon([(x, y + 1), (x + 1, y), (x + 3, y + 2), (x + 5, y), (x + 6, y + 1), (x + 3, y + 5)], fill=(220, 60, 70))
        ui.point((x + 1, y + 1), fill=(255, 160, 160))

# top bar
panel(0, 0, W - 1, 15)
xx = 7
for kind, val, col in [('gold', '1,250', (250, 220, 100)), ('wood', '340', (250, 240, 210)), ('stone', '185', (250, 240, 210)),
                       ('food', '520', (250, 240, 210)), ('pop', '86/120', (250, 240, 210)), ('heart', '92', (160, 240, 150))]:
    icon(kind, xx, 4)
    xx = text(xx + 10, 5, val, col) + 10
text(W - 128, 5, 'SPRING  YEAR 3', (250, 240, 210))
# speed buttons
for i in range(3):
    bx = W - 40 + i * 11
    ui.rectangle([bx, 3, bx + 9, 12], fill=(30, 20, 24)); ui.rectangle([bx + 1, 4, bx + 8, 11], fill=(150, 110, 60) if i != 1 else (220, 180, 80))
    if i == 0:
        ui.rectangle([bx + 3, 6, bx + 3, 9], fill=(40, 26, 26)); ui.rectangle([bx + 6, 6, bx + 6, 9], fill=(40, 26, 26))
    else:
        for k in range(i):
            ox = bx + 3 + k * 3 - (1 if i == 2 else 0)
            ui.polygon([(ox, 5), (ox + 2, 7), (ox, 9)], fill=(40, 26, 26))
text(W // 2 - 16, 5, 'OAKHAVEN', (250, 220, 120))

# bottom toolbar
bw, gap, nb = 20, 3, 7
tw = nb * bw + (nb - 1) * gap + 10
tx0 = (W - tw) // 2; ty0 = H - 29
panel(tx0, ty0, tx0 + tw, H - 3)
for i in range(nb):
    bx = tx0 + 5 + i * (bw + gap); by = ty0 + 5
    sel = (i == 0)
    ui.rectangle([bx, by, bx + bw - 1, by + bw - 3], fill=(30, 20, 24))
    ui.rectangle([bx + 1, by + 1, bx + bw - 2, by + bw - 4], fill=(250, 220, 100) if sel else (150, 140, 130))
    ui.rectangle([bx + 2, by + 2, bx + bw - 3, by + bw - 5], fill=(86, 80, 88) if not sel else (110, 90, 60))
    ui.line([(bx + 2, by + 2), (bx + bw - 3, by + 2)], fill=(120, 112, 118) if not sel else (150, 120, 70))
    cx, cy = bx + bw // 2, by + (bw - 2) // 2
    if i == 0:  # house
        ui.rectangle([cx - 4, cy - 1, cx + 4, cy + 5], fill=PLASTER[0]); ui.polygon([(cx - 6, cy), (cx, cy - 6), (cx + 6, cy)], fill=ROOF_RED[1])
        ui.rectangle([cx - 1, cy + 2, cx + 1, cy + 5], fill=WOOD[2])
    elif i == 1:  # farm
        for k in range(4):
            ui.line([(cx - 5, cy - 4 + k * 3), (cx + 5, cy - 4 + k * 3)], fill=WHEAT[1 + (k % 2)])
            ui.line([(cx - 5, cy - 3 + k * 3), (cx + 5, cy - 3 + k * 3)], fill=SOIL[1])
    elif i == 2:  # lumber
        ui.ellipse([cx - 5, cy - 6, cx + 5, cy + 3], fill=LEAF[2]); ui.ellipse([cx - 4, cy - 6, cx + 1, cy - 1], fill=LEAF[3])
        ui.rectangle([cx - 1, cy + 2, cx + 1, cy + 6], fill=WOOD[2])
    elif i == 3:  # tower
        ui.rectangle([cx - 3, cy - 3, cx + 3, cy + 6], fill=STONE[1]); ui.polygon([(cx - 4, cy - 3), (cx, cy - 8), (cx + 4, cy - 3)], fill=ROOF_BLUE[1])
        ui.rectangle([cx - 1, cy, cx, cy + 2], fill=(40, 30, 34))
    elif i == 4:  # road
        ui.polygon([(cx - 7, cy + 1), (cx, cy - 3), (cx + 7, cy + 1), (cx, cy + 5)], fill=DIRT[2]); ui.point([(cx - 2, cy + 1), (cx + 2, cy)], fill=DIRT[0])
    elif i == 5:  # market
        ui.rectangle([cx - 5, cy + 1, cx + 5, cy + 5], fill=WOOD[1])
        for k in range(5):
            ui.rectangle([cx - 6 + k * 2 + (1 if k else 0), cy - 4, cx - 5 + k * 2 + 1, cy], fill=(196, 54, 54) if k % 2 == 0 else (240, 232, 214))
    elif i == 6:  # demolish
        ui.line([(cx - 4, cy - 4), (cx + 4, cy + 4)], fill=(230, 70, 60)); ui.line([(cx - 4, cy + 4), (cx + 4, cy - 4)], fill=(230, 70, 60))
        ui.line([(cx - 3, cy - 4), (cx + 4, cy + 3)], fill=(180, 40, 40)); ui.line([(cx - 4, cy + 3), (cx + 3, cy - 4)], fill=(180, 40, 40))

# tooltip above ghost
gx_, gy_ = P(10.5, 8.5, 30)
tx_, ty_ = gx_ + 14, gy_ - 6
panel(tx_, ty_, tx_ + 52, ty_ + 15)
e = text(tx_ + 5, ty_ + 5, 'COTTAGE')
icon('gold', e + 1, ty_ + 4)
text(e + 9, ty_ + 5, '50', (250, 220, 100))

# minimap (top right under bar)
mx0, my0 = W - 62, 20
panel(mx0, my0, mx0 + 58, my0 + 34)
for ty in range(N):
    for tx in range(N):
        c = T(tx, ty)
        col = {'G': GRASS[2], 'R': DIRT[2], 'P': COB[2], 'W': WATER[2], 'B': WOOD[1], 'H': WHEAT[2], 'C': CABB[1], 'S': SOIL[2]}[c]
        if (tx, ty) in occupied: col = ROOF_RED[1]
        if c == 'G' and (tx >= 13 or (tx >= 12 and ty >= 10)): col = PINE[1]
        px = mx0 + 29 + (tx - ty) * 1.7
        py = my0 + 4 + (tx + ty) * 0.87
        ui.rectangle([int(px), int(py), int(px) + 1, int(py)], fill=col)
vx, vy = mx0 + 29 + (10 - 8) * 1.7, my0 + 4 + 18 * 0.87
ui.rectangle([int(vx) - 1, int(vy) - 1, int(vx) + 2, int(vy) + 1], outline=(255, 255, 255))

out = frame.convert('RGB')
out.save('style_mockup_native.png')
out.resize((W * SCALE, H * SCALE), Image.NEAREST).save('style_mockup.png')
print('ok')
