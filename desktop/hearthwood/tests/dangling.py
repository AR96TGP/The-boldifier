# finds an "else" that Godot would give to the wrong "if": one written after a line that holds two of them
import re, sys, glob
bad = 0
for p in glob.glob('scripts/*.gd') + glob.glob('tests/*.gd'):
    L = open(p).read().split('\n')
    for i, l in enumerate(L[:-1]):
        s = l.strip(); n = L[i + 1]; ind = lambda x: len(x) - len(x.lstrip('\t'))
        if re.match(r'(if|elif|for|while|match)\b', s) and re.match(r'(else|elif)\b', n.strip()) and ind(n) == ind(l) and re.search(r'[:;] (if|for|while)\b[^;]*?: ', re.sub(r'"[^"]*"', '""', s)): bad += 1; print(f'{p}:{i + 1}: {s[:150]}')
sys.exit(bad > 0)
