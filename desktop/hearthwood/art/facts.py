# python facts.py: puts the facts of a full run together (run.py, folders v, r, e and f under NEW): where smoke comes out, how high every part is
import json, glob, os; here = os.path.dirname(os.path.abspath(__file__)) + '/../models/'; NEW = os.environ.get('NEW', '/tmp/N')
def all_(fs, n):
    out = {}
    for f in fs: [out.update(json.load(open(p))) for p in sorted(glob.glob(f'{NEW}/{f}/{n}_[0-9]*.json'))]
    return out
for to, fs in (('', 'v'), ('royal/', 'r'), ('empire/', 'ef')):
    for n in ('homes', 'recipes'):
        p = f'{here}{to}{n}.json'; old = json.load(open(p)) if os.path.exists(p) else {}; new = all_(fs, n)
        for k, q in new.items(): old[k] = q; b = k[:-2]; (k[-2:] == '_1' and b in old) and old.update({b: q})
        json.dump(old, open(p, 'w')); print(to + n, len(old), 'of them new', len(new))
