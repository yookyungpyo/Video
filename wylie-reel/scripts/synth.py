"""두 릴스가 함께 쓰는 소리 재료. 외부 음원 없이 numpy로 합성한다. (numpy, ffmpeg 필요)"""
import os, subprocess, tempfile, wave
import numpy as np

SR, FPS = 48000, 30
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "audio")
rng = np.random.default_rng(336)

def t_(d): return np.arange(int(SR * d)) / SR
def band(x, lo, hi):  # 주파수 대역만 남긴다
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1)) ** 6) / (1 + (f / hi) ** 6)
    return np.fft.irfft(X * g, len(x))
def noise(d, lo, hi):
    x = band(rng.standard_normal(int(SR * d)), lo, hi); return x / (np.abs(x).max() + 1e-9)
def env(d, a, r): t = t_(d); return np.minimum(1, t / a) * np.minimum(1, (d - t) / r)
def sine(f, t): return np.sin(2 * np.pi * f * t)

class Track:
    def __init__(s, dur): s.b = np.zeros((2, int(SR * dur)))
    def put(s, x, frame, g=1.0, pan=0.0):
        i = int(frame / FPS * SR); n = min(len(x), s.b.shape[1] - i)
        if n > 0: s.b[0, i:i+n] += x[:n] * g * min(1, 1 - pan); s.b[1, i:i+n] += x[:n] * g * min(1, 1 + pan)

# ── 효과음 재료 ──
def thunk(f0=70, bright=1.0):  # 층이 닿는 소리
    t = t_(.42); return (sine(f0 * (1 + 1.1 * np.exp(-t * 45)), t) * np.exp(-t * 13) + bright * .45 * noise(.42, 700, 4200) * np.exp(-t * 85) + .22 * sine(f0 * 5.3, t) * np.exp(-t * 38))
def snap(p=1.0):  # "착"
    t = t_(.16); return noise(.16, 1300 * p, 6500 * p) * np.exp(-t * 62) + .55 * sine(420 * p, t) * np.exp(-t * 48) + .5 * sine(140 * p, t) * np.exp(-t * 34)
def switch(p=1.0):  # "딸깍"
    t = t_(.09); a = noise(.09, 2200 * p, 8500) * np.exp(-t * 190) + .5 * sine(1350 * p, t) * np.exp(-t * 130); x = np.zeros(int(SR * .13)); x[:len(a)] += .55 * a; k = int(SR * .038); x[k:k+len(a)] += a[:len(x)-k]; return x
def slide(d, up=True):  # 미끄러지는 바람
    n = int(SR * d); lo = noise(d, 250, 900); hi = noise(d, 900, 3600); k = np.linspace(0, 1, n); k = k if up else 1 - k
    return (lo * (1 - k) + hi * k) * np.sin(np.pi * np.linspace(0, 1, n) ** .8) ** 2
def clink(f=2300):  # 잔 부딪치는 소리
    t = t_(.9); return sum(a * sine(f * m, t) * np.exp(-t * dc) for m, a, dc in [(1, 1, 8), (1.52, .6, 11), (2.31, .45, 15), (3.18, .25, 22)]) * np.minimum(1, t / .001)
def key():
    t = t_(.05); p = rng.uniform(.8, 1.25); return noise(.05, 1500 * p, 6000) * np.exp(-t * 150) + .6 * sine(230 * p, t) * np.exp(-t * 110)
def murmur(d):  # 웅성거림: 여러 목소리의 음절 덩어리
    out = np.zeros(int(SR * d))
    for v in range(9):
        f0 = rng.uniform(105, 225); p = rng.uniform(0, .3)
        while p < d - .3:
            L = rng.uniform(.09, .22); t = t_(L); f = f0 * rng.uniform(.88, 1.15) * (1 - .1 * t / L); F1, F2 = rng.uniform(320, 750), rng.uniform(950, 2100)
            ph = 2 * np.pi * np.cumsum(f) / SR; x = sum(np.sin(h * ph) / h ** .6 * (np.exp(-((h * f0 - F1) / 130) ** 2) + .4 * np.exp(-((h * f0 - F2) / 220) ** 2)) for h in range(1, 16))
            x *= np.sin(np.pi * t / L) ** 1.3 * rng.uniform(.4, 1); i = int(p * SR); n = min(len(x), len(out) - i); out[i:i+n] += x[:n]; p += L + (rng.uniform(.25, 1.1) if rng.random() < .22 else rng.uniform(0, .05))
    out = band(out, 180, 1500); k = int(SR * .021); wet = out.copy(); wet[k:] += .5 * out[:-k]; wet[3*k:] += .35 * out[:-3*k]
    return wet / np.abs(wet).max() * env(d, .3, .5)
def scrape(d=.38):  # 의자 끄는 소리
    t = t_(d); w = np.sign(sine(118 + 30 * np.sin(9 * t), t)) * .5 + .5; return band(noise(d, 260, 2400) * (.35 + .65 * w), 220, 2000) * env(d, .05, .12)

# ── 악기 ──
def pluck(f, d=.75):
    t = t_(d); return (sine(f, t) + .42 * sine(2 * f, t) * np.exp(-t * 9) + .16 * sine(4 * f, t) * np.exp(-t * 22)) * np.exp(-t * 6.2) * np.minimum(1, t / .004)
def bass(f, d=.55): t = t_(d); return np.tanh(1.5 * sine(f, t)) * np.exp(-t * 4) * np.minimum(1, t / .008)
def kick(): t = t_(.24); return sine(52 + 70 * np.exp(-t * 42), t) * np.exp(-t * 15)
def shaker(): t = t_(.07); return noise(.07, 4500, 11000) * np.exp(-t * 55)
def pad(fs, d): t = t_(d); return sum(sine(f, t) + .6 * sine(f * 1.004, t) for f in fs) * env(d, .5, .8) / len(fs)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)

def save(b, name, lufs, peak):
    b = b / max(1e-9, np.abs(b).max()) * .8
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        with wave.open(f.name, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b.T * 32767).astype("<i2").tobytes())
        m = subprocess.run(["ffmpeg", "-hide_banner", "-i", f.name, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
        now = float(m.split("Integrated loudness:")[1].split("I:")[1].split("LUFS")[0])
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", f"volume={lufs - now:.2f}dB,alimiter=limit={peak}:attack=2:release=40:level=0", "-b:a", "192k", os.path.join(OUT, name)], check=True)
def voice(src, dst):  # 살짝 눌러 고르게 하고 크기를 올린다 (길이는 그대로)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(OUT, src), "-af", "acompressor=threshold=-20dB:ratio=2.5:attack=6:release=140:makeup=2.2,volume=3.6dB,alimiter=limit=0.7:attack=3:release=60:level=0", "-ar", "48000", "-b:a", "192k", os.path.join(OUT, dst)], check=True)
