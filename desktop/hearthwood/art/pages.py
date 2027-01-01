# python3 art/pages.py <folder with the pictures of tests/pages.gd> : makes guide/<id>.jpg, all of them 1792 by 672 or the same shape
import os, sys
from PIL import Image
src = sys.argv[1]; out = os.path.join(os.path.dirname(__file__), "..", "guide"); os.makedirs(out, exist_ok=True)
# from the whole window of 1600 by 900: left, top, width. The height follows
CROP = {"help": (350, 560, 896), "laws": (462, 165, 1075), "places": (340, 440, 1200), "join": (400, 235, 900), "book": (150, 112, 1300)}
pic = lambda k: Image.open(os.path.join(src, k + ".png")).convert("RGB")
def save(k, im): im.save(os.path.join(out, k + ".jpg"), quality=88, optimize=True); print(k, im.size)
have = [f[:-4] for f in sorted(os.listdir(src)) if f.endswith(".png")]
for k in have:
    if k.startswith("steps"): continue
    im = pic(k)
    if CROP.get(k): x, y, w = CROP[k]; h = w * 3 // 8; y = min(y, im.height - h); im = im.crop((x, y, x + w, y + h))
    save(k, im)
if "steps1" in have: # four ages side by side
    im = Image.new("RGB", (1792, 672), (150, 106, 52))
    for i, k in enumerate([1, 4, 10, 12]): q = pic("steps%d" % k).resize((448, 672), Image.LANCZOS); im.paste(q.crop((0, 0, 448 if i == 3 else 444, 672)), (448 * i, 0))
    save("steps", im)
