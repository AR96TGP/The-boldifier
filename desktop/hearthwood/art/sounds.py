# sounds.py <folder with mp3s>: cuts silence, sets the loudness, makes loops without a seam, writes ../sounds/*.ogg
import sys, os, subprocess, numpy as np
src = sys.argv[1]; out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../sounds'); SR = 44100
LOOPS = ['city', 'falls', 'river', 'birds', 'crickets', 'village', 'tavern', 'feast', 'wind']; TUNES = ['empire', 'win', 'lose', 'friends', 'wonder', 'newland', 'clouds'] # tunes keep their own dynamics
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').reshape(-1, 2).copy()
def save(k, a): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'libvorbis', '-q:a', '4', f'{out}/{k}.ogg'], input=a.astype('<f4').tobytes(), check=True)
for f in sorted(os.listdir(src)):
    if not f.endswith('.mp3'): continue
    k = f[:-4]; a = load(f'{src}/{f}'); rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12); note = ''
    if k in LOOPS:
        n = int(1.5 * SR); t = np.linspace(0, 1, n)[:, None]; b = a[n // 8:-n // 8]; body = b[n:].copy(); body[-n:] = body[-n:] * np.sqrt(1 - t) + b[:n] * np.sqrt(t); a = body; a *= .056 / rms(a); a = np.tanh(a * 1.4) / 1.4
    elif k.startswith('music_'): a *= .10 / rms(a); a = np.clip(a, -.98, .98); m = SR // 2; a[:m] *= np.linspace(0, 1, m)[:, None]; m = SR * 4; a[-m:] *= np.linspace(1, 0, m)[:, None]
    elif k in TUNES: q = np.where(np.abs(a).max(1) > .01)[0]; a = a[max(0, q[0] - 100):q[-1] + 1]; a *= .8 / np.abs(a).max(); m = min(len(a) // 4, SR // 2); a[-m:] *= np.linspace(1, 0, m)[:, None]
    else:
        e = np.abs(a).max(1); w = np.convolve(e, np.ones(220) / 220, 'same'); on = np.argmax(w > w.max() * (.025 if not k.startswith('drop') else .22)); a = a[max(0, on - 200):]; e = np.abs(a).max(1); q = np.where(np.convolve(e, np.ones(441) / 441, 'same') > e.max() * .004)[0]; a = a[:min(len(a), q[-1] + 2000)]; a = np.tanh(a / np.abs(a).max() * (2.6 if rms(a) / np.abs(a).max() < .09 else 1.2)); a *= .8 / np.abs(a).max(); m = min(len(a) // 3, 2500); a[-m:] *= np.linspace(1, 0, m)[:, None]; a[:60] *= np.linspace(0, 1, 60)[:, None]; note = f'peak at {np.argmax(np.abs(a).max(1)) / SR:.2f}'
    save(k, a); print(f'{k:16} {len(a) / SR:6.2f} s  rms {20 * np.log10(rms(a)):6.1f} dB  {note}')
