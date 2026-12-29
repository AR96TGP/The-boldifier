# The same guidebook, upright and big, for a phone. python phone.py -> phone.html, then a PDF with Chromium
import re; from cubes import *
W_, H_ = 390, 760; pg = []; toc = []
def fit(svgs, w, h, most=3.0): # the same scale for all of them, so sizes can be compared
    s = [tuple(map(float, re.search(r'width="([\d.]+)" height="([\d.]+)"', q).groups())) for q in svgs]; k = min(most, w / max(a for a, _ in s), h / max(b for _, b in s))
    return [re.sub(r'width="[\d.]+" height="[\d.]+"', f'width="{a * k:.0f}" height="{b * k:.0f}"', q, count=1) for q, (a, b) in zip(svgs, s)]
legend = '<footer><div>' + ''.join(f'<span>{sw(k)}{"Meeting" if k == "meet" else v}</span>' for k, v in FAM.items()) + '</div><b>%d</b></footer>'
def P_(body, cls='', mark=None):
    if mark: toc.append((mark, len(pg) + 1))
    pg.append(f'<section class="{cls}" id="p{len(pg) + 1}">{body}{legend % (len(pg) + 1)}</section>')
big = '<svg class="ar" viewBox="0 0 20 14" width="26" height="19"><path d="M1 7h15M11 2l6 5-6 5" fill="none" stroke="#7a5638" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
P_('@@TOC@@', 'cover')
def how(t, svg, x, w=270, h=250, mark=None): P_(f'<h1>{t}</h1><div class="hero">{fit([svg], w, h, 6)[0]}</div><p class="say">{x}</p>', 'how', mark)
how('1. Before', beside('house', 'tavern', False), 'Every building is made of plain cubes. <b>The colour shows its kind</b>, the two letters show which one it is. Here: a Tavern and a House.', mark='How to read it')
how('2. They merge', beside('house', 'tavern', True), '<b>Stripes in both colours</b> mean that the two became something new. Here: an Inn. Every real merge has a number.')
how('3. On top', tower('garden', 'tavern'), 'On top of each other, the same two become <b>something else</b> than beside each other. This begins with the empire.')
how('How tall?', r3.svg(20), '<b>The wider it is below, the taller it can grow.</b> One house carries a roof garden. A whole block carries a street, and a tower on top of that.', 280, 290)
for f in ('home', 'food', 'craft', 'water', 'meet'): # the buildings, by colour; homes and gardens share a page
    l = [k for k in IDS if B[k][1] == f or f == 'home' and B[k][1] == 'green']
    for i, q in enumerate(chunks(l, 4)): P_(f'<h1>{sw(f)} {FAM[f]}{" and " + sw("green") + " gardens" if f == "home" else ""}</h1><div class="two">' + ''.join(f'<div class="b"><div class="pic">{fit([one(k, 20)], 92 if B[k][4] else 130, 118)[0]}' + (f'<img src="{thumb(B[k][4])}">' if B[k][4] else '') + f'</div><h3>{esc(B[k][0])}</h3><p>{"<em>★ new idea</em>" if B[k][5] else "Letters: " + B[k][2]}</p></div>' for k in q) + '</div>', '', 'All the buildings' if f == 'home' else None)
def merge(c, top):
    n_, a, b, nm, tx = c[:5]; old = not top and c[5]; o = names.get(frozenset((a, b))) if top else None; u, m = fit([tower(a, b), tower(a, b, True)] if top else [beside(a, b, False), beside(a, b, True)], 146, 122)
    return f'<div class="m" id="m{n_}"><div class="pic">{u}{big}{m}</div><h2><b class="k {"old" if old else "new"}">{n_}</b>{esc(nm)}</h2><p class="of">{esc(B[a][0])} <i>{"on top of" if top else "beside"}</i> {esc(B[b][0])}</p>' + (f'<p class="tx">{esc(tx)}</p>' if tx else '') + (f'<p class="alt">Beside each other: {esc(o)}</p>' if o else '') + '</div>'
def run(l, top, t, mark):
    for i, q in enumerate(chunks(l, 3)): P_(f'<h5>{t}</h5>' + ''.join(merge(c, top) for c in q), 'ms', mark if i == 0 else None)
run([c for c in cards_side if c[5]], 0, 'Beside · in the game today', 'Merges of today (1 to 20)'); run([c for c in cards_side if not c[5]], 0, 'Beside · new', 'New merges, beside (21 to 62)'); run(cards_top, 1, 'On top · new', 'New merges, on top (63 to 112)')
def s9(p): # the road climbs by itself
    for x in range(6): p.cells(box(1, 1, 2), ('home', 'food', 'home', 'home', 'craft', 'home')[x], x, 0); p.cells(box(1, 1, 2), ('home', 'home', 'meet', 'home', 'home', 'home')[x], x, 1)
    plat(p, 0, 0, 6, 2, 2); p.cells([(x, 1, .1) for x in range(6)], 'road', 0, 0, 2.2); p.cells([(0, 0, 1), (1, 0, 1), (4, 0, 1)], 'home', 0, 0, 2.2); p.cells([(2, 0, F), (3, 0, F), (5, 0, F)], 'green', 0, 0, 2.2)
    for i in range(6): p.cube(1, 2 + i / 6, 0, 2.3 - i * .38, 'stone', 1, 1 / 6)
    p.cells([(x, 3, .1) for x in range(7)], 'road'); p.cube(4.15, 2.02, 0, 2.9, 'stone', .7, .7); p.cells([(4, 2, .1)], 'road') if False else None; p.cells(box(1, 1, 1), 'home', 0, 4); p.cells(box(1, 1, F), 'green', 4, 4)
SCN = [(s9, 'The road climbs by itself', 'You draw one line. Where there is room, a wide stair appears. Where it is tight, a small tower with a stair inside.')] + [(f, t, x) for f, t, x, _ in SC]
for i, (f, t, x) in enumerate(SCN): P_(f'<h1>{esc(t)}</h1><div class="hero">{fit([sc(f, 12)], 350, 400, 9)[0]}</div><p class="say">{esc(x)}</p>', 'how', 'Bigger scenes' if i == 0 else None)
def small(l, top, t, mark):
    for i, q in enumerate(chunks(l, 6)): P_(f'<h1>{t}</h1>' + ''.join(re.sub('class="s"', 'class="r"', fam_card(a, b, (T2 if top else S2)[(a, b)], top)) for a, b in q), '', mark if i == 0 else None)
small([(a, b) for i, a in enumerate(A6) for b in A6[i:]], 0, 'Small things, beside', 'Small reactions, beside'); small([(a, b) for a in A6 for b in A6], 1, 'Small things, on top', 'Small reactions, on top')
# every building with all its merges: what the two big tables say
def row_(q, txt): return f'<a href="#m{q[0]}"><b class="k {"old" if q[1] else "new"}">{q[0]}</b>{txt}</a>'
nm = {c[0]: c[3] for c in cards_side + cards_top}; blocks = []
for k in IDS:
    parts = [('Beside', [row_(v, f'{esc(B[next(iter(p[1] - {k}))][0])} <i>{esc(nm[v[0]])}</i>') for p, v in num.items() if p[0] == 's' and k in p[1]]), ('Carries', [row_(v, f'{esc(B[p[1]][0])} <i>{esc(nm[v[0]])}</i>') for p, v in num.items() if p[0] == 't' and p[2] == k]), ('Stands on', [row_(v, f'{esc(B[p[2]][0])} <i>{esc(nm[v[0]])}</i>') for p, v in num.items() if p[0] == 't' and p[1] == k])]
    h = [('h', f'<h2>{sw(B[k][1])}{esc(B[k][0])}</h2>', 40)]
    for t, l in parts:
        if l: h += [('t', f'<h6>{t}</h6>', 25)] + [('a', x, 25) for x in l]
    blocks.append(h)
cur = ''; left = 0; first = True
def flush():
    global cur, first
    if cur: P_('<h5>Every building and its merges</h5><div class="ix">' + cur + '</div>', '', 'Every building and its merges' if first else None); first = False; cur = ''
ROOM = 640; left = ROOM
for h in blocks:
    t = sum(x[2] for x in h) + 14
    if t > left and (t <= ROOM or left < 160): flush(); left = ROOM
    for i, (c, x, z) in enumerate(h):
        if left < z + (25 if c != 'a' else 0): flush(); left = ROOM; cur += h[0][1].replace('</h2>', ' <small>goes on</small></h2>') if c != 'h' else ''; left -= 40 if c != 'h' else 0
        cur += x; left -= z
    left -= 14
flush()
P_('<h1>Your turn</h1><p class="say">Just write me numbers:</p><div class="m q"><h2>Which are boring?</h2><p class="tx">If you would not smile when you find it, it goes out.</p></div><div class="m q"><h2>Which do you love?</h2><p class="tx">Those get the most time.</p></div><div class="m q"><h2>What is missing?</h2><p class="tx">A pair, a building, or a whole scene.</p></div>', 'how', 'Your turn')
pg[0] = pg[0].replace('@@TOC@@', f'<h1>The guidebook of cubes</h1><p class="say">How buildings could react with each other in the empire. All of it is only a suggestion.</p><div class="hero">{fit([sc(s5, 9)], 260, 250, 9)[0]}</div><nav>' + ''.join(f'<a href="#p{n}">{t}<b>{n}</b></a>' for t, n in toc) + '</nav>')
css2 = '''@page{size:%dpx %dpx;margin:0}*{box-sizing:border-box;margin:0;padding:0}@font-face{font-family:Al;font-weight:400;src:url(file://FONT/book-400.woff2)}@font-face{font-family:Al;font-weight:700;src:url(file://FONT/book-700.woff2)}@font-face{font-family:As;src:url(file://FONT/label-400.woff2)}@font-face{font-family:Asb;src:url(file://FONT/label-700.woff2)}
body{font:18px Al,serif;color:#3b2a20;-webkit-print-color-adjust:exact;print-color-adjust:exact;width:%dpx}section{width:%dpx;height:%dpx;padding:22px 18px 0;position:relative;overflow:hidden;background:#FBF6EA;break-after:page}h1{font:700 30px/1.1 Al;margin-bottom:12px}h1 .sw{width:22px;height:22px;border-radius:5px;vertical-align:-1px}h2{font:700 24px/1.15 Al}h3{font:700 20px/1.1 Al}h4{font:700 17px/1.2 Al}h5{font:15px As;color:#8a6a4c;margin:-6px 0 7px}h6{font:14px/25px As;color:#8a6a4c;height:25px}
footer{position:absolute;left:18px;right:18px;bottom:10px;display:flex;justify-content:space-between;font:11.5px As;color:#8a7360}footer span{margin-right:9px}footer .sw{width:9px;height:9px}.sw{display:inline-block;width:14px;height:14px;border-radius:3px;margin-right:4px;border:1px solid #0003}.cd{font-family:Asb;fill:#2b1c14}a{color:inherit;text-decoration:none}
.say{font-size:21px;line-height:1.35}.hero{display:flex;align-items:center;justify-content:center;background:#fffdf7;border:1px solid #eadfc8;border-radius:16px;min-height:300px;margin:6px 0 20px;padding:12px 0}.how h1{font-size:34px}.how .hero{min-height:430px}.how .hero+.say{font-size:22px}.cover .hero{min-height:0;background:none;border:0;margin:6px 0 10px;padding:0}.cover .say{font-size:18px}nav a{display:flex;justify-content:space-between;font-size:17.5px;line-height:29px;border-bottom:1px solid #e6dac3}nav b{font:16px/29px As;color:#8a6a4c}
.two{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.b{background:#fffdf7;border:1px solid #eadfc8;border-radius:14px;padding:10px 6px;text-align:center;height:296px;display:flex;flex-direction:column}.b .pic{flex:1;display:flex;flex-direction:column-reverse;align-items:center;justify-content:center;gap:4px}.b img{width:112px;height:104px;object-fit:contain}.b .pic svg{max-height:96px}.b p{font:14px As;color:#8a7360;margin-top:3px}em{font-style:normal;color:#b97f0c}
.m{background:#fffdf7;border:1px solid #eadfc8;border-radius:14px;padding:6px 14px 0;height:222px;margin-bottom:8px}.m .pic{display:flex;align-items:center;justify-content:space-between;height:124px;margin-bottom:3px}.ar{flex:none}.k{font:17px/1 Asb;border-radius:5px;padding:2px 7px;margin-right:8px;display:inline-block;vertical-align:2px}.old{background:#8a6a4c;color:#fff}.new{background:#E8A71E;color:#2b1c14}.of{font:15px/1.25 As;color:#6b5344}.of i{color:#a08468;font-style:normal}.tx{font-size:16.5px;line-height:1.15;margin-top:2px}.alt{font:13px/1.2 As;color:#a08468}.q{height:auto;padding:16px 16px 18px;margin-top:14px}.q .tx{font-size:19px}
.r{display:flex;gap:14px;align-items:center;background:#fffdf7;border:1px solid #eadfc8;border-radius:14px;padding:5px 14px;height:103px;margin-bottom:8px}.r .pic{width:104px;flex:none;display:flex;justify-content:center}.r svg{height:88px;width:auto;max-width:104px}.r p{font-size:19px;line-height:1.2;margin-top:3px}.r h4{font:15px As;color:#6b5344}.r h4 .sw{width:12px;height:12px}
.ix h2{font-size:22px;height:40px;padding-top:9px}.ix small{font:14px As;color:#a08468}.ix a{display:block;font:17px/25px As;height:25px;white-space:nowrap}.ix a i{font:italic 17px/25px Al;color:#8a6a4c;margin-left:6px}.ix .k{font-size:13px;padding:2px 5px;min-width:32px;text-align:center;vertical-align:1px}''' % (W_, H_, W_, W_, H_)
open(os.path.join(H, 'phone.html'), 'w').write(f'<!doctype html><html lang="en"><meta charset="utf-8"><title>The guidebook of cubes</title><style>{css2.replace("FONT", GAME + "/fonts")}</style><svg width="0" height="0" style="position:absolute"><defs>{"".join(pats.values())}</defs></svg>' + ''.join(pg))
print('phone:', len(pg), 'pages', toc)
