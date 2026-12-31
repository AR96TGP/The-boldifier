# python3 tests/sounds.py : every sound the scripts ask for is there and has a loudness, and no file lies around unused
import re, glob, os, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
code = ''.join(open(f).read() for f in glob.glob('scripts/*.gd')); snd = open('scripts/sound.gd').read()
have = {os.path.basename(f)[:-4] for f in glob.glob('sounds/*.ogg')}; loud = set(re.findall(r'"(\w+)": [\d.]+', snd[snd.index('const LOUD'):snd.index('const QUIET')]))
want = set()
for m in re.finditer(r'(?:sound\.|\b)(play|soon|rise|rarely)(?=\(([^\n]*))', code): want |= {w for w in re.findall(r'"(\w+)"', m.group(2)[:110]) if w in have | loud}
for m in re.finditer(r'sound\.(?:play|rise)\("(\w+)"', code): want.add(m.group(1))
for m in re.finditer(r'sound\.soon\([^,]+, "(\w+)"', code): want.add(m.group(1))
want |= set(re.findall(r': "(\w+)"', snd[snd.index('const PUT'):snd.index('const LOOPS')]))
for m in re.finditer(r'"(b_\w+)"', snd): want.add(m.group(1))
want |= {w for f in ['scripts/efforts.gd'] for w in re.findall(r'"(?:sound|last)": "(\w+)"', open(f).read())}
want |= set(re.findall(r'loud := "(\w+)"', code))
want |= set(re.findall(r'"(\w+)": ', snd[snd.index('const LOOPS'):snd.index('const QUIET')])) | {'music_' + k for k in re.findall(r'"(\w+)": ', re.search(r'const PAUSE.*', snd).group(0))} | set(re.findall(r'"(music_\w+[a-z])"', snd))
bad = [f'no file: {k}' for k in want - have] + [f'no loudness: {k}' for k in want - loud if not k.startswith('music_')] + [f'never played: {k}' for k in have - want]
print('\n'.join(bad) or f'ALL GOOD, {len(have)} sounds'); sys.exit(bool(bad))
