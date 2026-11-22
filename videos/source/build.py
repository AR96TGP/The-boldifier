import re, sys, json, base64, io
import numpy as np
from PIL import Image
D='/tmp/claude-0/-home-user-The-boldifier/e2b210e6-2084-5eb4-937c-65ffa1f7c28a/scratchpad/'
s=open(D+'src/page.svg').read()
defs_glyphs=re.search(r'<defs>.*?\n(<g>\n<g id="glyph-0-0">.*?</g>\n</g>)\n<mask',s,re.S).group(1)
body=s[s.find('</defs>')+7:s.rfind('</svg>')]
elems=re.findall(r'(<g fill="[^"]*" fill-opacity="1">\n(?:<use[^>]*>\n)+</g>|<path [^>]*/>)',body)
lines={}; dates={}; band=None; logo=[]
for e in elems:
    if e.startswith('<path'):
        if band is None: band=e
        else: logo.append(e)
        continue
    y=float(re.search(r' y="([\d.]+)"',e).group(1))
    fill=re.search(r'fill="([^"]*)"',e).group(1)
    x=float(re.search(r' x="([\d.]+)"',e).group(1))
    if x<400: dates.setdefault(round(y),[]).append(e)
    elif y>1200: logo.append(e)
    else: lines.setdefault(round(y),[]).append(e)
def strip_fill(e): return re.sub(r'<g fill="[^"]*" fill-opacity="1">','<g>',e)

NAVY=(8,35,63)   # rgb(3.137%,13.725%,24.705%)
def make_bg(W,H,scale=None,ox=None,oy=None):
    # texture always covers the full canvas: scale to cover, then center-crop
    tex=Image.open(D+'src/img-000.jpg').convert('L').rotate(90,expand=True)
    tw,th=tex.size; sc=max(W/tw,H/th)
    tex=tex.resize((round(tw*sc),round(th*sc)),Image.LANCZOS)
    l=(tex.size[0]-W)//2; t0=(tex.size[1]-H)//2
    canvas=tex.crop((l,t0,l+W,t0+H))
    t=np.asarray(canvas,dtype=np.float32)/255
    n=np.array(NAVY,dtype=np.float32)/255
    scr=1-(1-t[...,None])*(1-n)
    out=n+0.25*(scr-n)
    im=Image.fromarray((out*255+0.5).clip(0,255).astype(np.uint8))
    b=io.BytesIO(); im.save(b,'JPEG',quality=95); return base64.b64encode(b.getvalue()).decode()

def build(name,W,H,oy,bandTop,logoDy,logoScale,bgscale,bgo):
    M=60  # bg margin for drift
    bg=make_bg(W+2*M,H+2*M,bgscale,*bgo)
    date_rows=sorted(dates)[:9]; line_rows=sorted(lines)
    parts=[]
    parts.append(f'<image id="bg" href="data:image/jpeg;base64,{bg}" x="{-M}" y="{-M}" width="{W+2*M}" height="{H+2*M}"/>')
    parts.append(f'<g transform="translate(0,{oy})">')
    for i,y in enumerate(date_rows):
        parts.append(f'<g class="date" data-row="{i}"><g class="in">'+''.join(strip_fill(e) for e in dates[y])+'</g></g>')
    for i,y in enumerate(line_rows):
        row=date_rows.index(min(date_rows,key=lambda d:abs(d-y)))
        parts.append(f'<clipPath id="lc{i}"><rect x="380" y="{y-125}" width="700" height="175"/></clipPath>')
        parts.append(f'<g clip-path="url(#lc{i})"><g class="line" data-row="{row}" data-i="{i}"><g class="in">'+''.join(strip_fill(e) for e in lines[y])+'</g></g></g>')
    parts.append('</g>')
    bpath=re.sub(r'd="[^"]*"',f'd="M 0 {bandTop} L {W} {bandTop} L {W} {H} L 0 {H} Z"',band)
    bpath=re.sub(r'fill="[^"]*"','fill="#11385b"',bpath,count=1)
    parts.append(f'<g id="band">{bpath}</g>')
    cx,cy=540,1250
    parts.append(f'<g id="logoPos" transform="translate({cx},{cy+logoDy}) scale({logoScale}) translate({-cx},{-cy})"><g id="logo">'+''.join(logo)+'</g></g>')
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>{defs_glyphs}</defs>'+'\n'.join(parts)+'</svg>'
    html=f'''<!doctype html><html><head><meta charset="utf-8"><style>html,body{{margin:0;background:#08233f;overflow:hidden}}svg{{display:block}}</style></head><body>{svg}
<script>const CFG={json.dumps(dict(W=W,H=H,bandTop=bandTop))};</script><script src="anim.js"></script></body></html>'''
    open(D+f'build/{name}.html','w').write(html)
    print(name,'dates',date_rows,'lines',line_rows)

build('post_4x5',1080,1350,0,1140,0,1.0,0.7199,(-154+60+0,  -155+60+0))
build('story_9x16',1080,1920,300,1440,1590-1250,1.2,0.84,(-130,-60))
