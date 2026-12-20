import sys
from PIL import Image
ref = Image.open(sys.argv[1]).convert('RGB')
out = sys.argv[2]
K = 3
crops = {'side': (290, 290, 720, 500), 'front': (40, 290, 280, 500), 'back': (730, 290, 966, 500), 'q34': (980, 290, 1306, 500)}
views = sys.argv[3:] or ['side', 'front', 'back', 'q34']
rows = []
for v in views:
    c = crops[v]
    r = ref.crop(c).resize(((c[2] - c[0]) * K, (c[3] - c[1]) * K), Image.LANCZOS)
    m = Image.open(f'{out}/r_{v}.png').convert('RGB').resize(r.size)
    blend = Image.blend(r, m, 0.5)
    row = Image.new('RGB', (r.width * 3, r.height), 'white')
    row.paste(r, (0, 0)); row.paste(m, (r.width, 0)); row.paste(blend, (2 * r.width, 0))
    row.save(f'{out}/cmp_{v}.png')
