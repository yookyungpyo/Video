#!/usr/bin/env python3
"""효과음(sfx.mp3), 배경 리듬(music.mp3), 음성 음량 정리(narr.mp3)를 만든다. 외부 음원 없이 numpy로 합성.
사용: python3 scripts/soundtrack.py   (numpy, ffmpeg 필요)
시간은 src/config.ts 와 같은 프레임(30fps) 단위. 층이나 장면 시간을 바꾸면 여기 숫자도 맞춘다."""
import os, subprocess, tempfile, wave
import numpy as np

SR, FPS, DUR = 48000, 30, 25.0
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "audio")
rng = np.random.default_rng(336)
N = int(SR * DUR)
VOICE = [(1, 96), (104, 182), (215, 283), (292, 378), (412, 479), (527, 599), (645, 719)]  # 말하는 구간(음악을 낮춘다)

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
    def __init__(s): s.b = np.zeros((2, N))
    def put(s, x, frame, g=1.0, pan=0.0):
        i = int(frame / FPS * SR); n = min(len(x), N - i)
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

fx = Track()
# 1. 거리: 버스와 바람, "덜컥"
t = t_(3.6); bus = band(rng.standard_normal(len(t)), 40, 260); bus /= np.abs(bus).max()
bus = (bus + .5 * sine(46, t) + .3 * sine(92.5, t) + .18 * noise(3.6, 400, 1600)) * env(3.6, .05, 1.3); fx.put(bus, 0, .17, -.15)
fx.put(thunk(62, 1.3), 57, .6); fx.put(snap(.6), 58.5, .35, .2); fx.put(thunk(88), 63, .3, -.2); fx.put(slide(.95), 65, .16)
# 2. 라운지
fx.put(murmur(3.9), 95, .15); fx.put(scrape(), 108, .1, -.4); fx.put(scrape(.27), 191, .08, .4)
# 3. 사무실: 키보드, 5층이 밀려 들어와 "착"
f = 212.0
while f < 392:
    if not 280 < f < 308: fx.put(key(), f, rng.uniform(.12, .3), rng.uniform(-.6, .6))
    f += rng.choice([1.6, 2.2, 2.8, 3.4, 7, 13], p=[.24, .26, .2, .14, .1, .06])
fx.put(slide(.7), 284, .17, .4); fx.put(snap(), 305, .5); fx.put(thunk(80), 305, .32)
fx.put(slide(.6), 395, .15, -.4); fx.put(snap(1.08), 413, .4, -.1); fx.put(thunk(84), 413, .26)
fx.put(slide(.6), 401, .13, .4); fx.put(snap(1.18), 420, .42, .1); fx.put(thunk(90), 420, .28)
# 4. 옥상: 바람, 말소리, 잔
w = noise(3.6, 180, 700) * env(3.6, .8, .9) * (1 + .5 * np.sin(2.1 * t_(3.6))); fx.put(w, 412, .06); fx.put(murmur(2.9), 428, .075)
fx.put(switch(), 462, .16, .3)
for q, p, g, a in [(484, 2350, .055, -.3), (487, 2780, .045, -.1), (497, 2050, .045, .35)]: fx.put(clink(p), q, g, a)
# 5. 위에서부터 착착착, 그리고 정적
for i, q in enumerate([510, 514, 518, 522, 526, 530]): fx.put(snap(1.3 - i * .08), q, .36, (-1) ** i * .25); fx.put(thunk(105 - i * 6, .5), q, .17)
# 6. 아래층부터 내려앉고, 아래층부터 켜진다
for i, q in enumerate([634, 639, 644, 649, 653, 658]): fx.put(thunk(66 + i * 5), q, .42 - i * .03, (-1) ** i * .15); fx.put(snap(.85 + i * .05), q, .16)
for i, q in enumerate([666, 672, 678, 684, 690, 696, 700]): fx.put(switch(.9 + i * .05), q, .17, (-1) ** i * .15)
fx.put(switch(.8), 704, .5)
t = t_(.24); buzz = np.sign(sine(120, t)) * noise(.24, 900, 5000) * np.where((t * 30).astype(int) % 6 == 1, .1, 1) * np.exp(-t * 9); fx.put(buzz, 704, .07)
t = t_(1.4); bell = sum(a * sine(f, t) * np.exp(-t * d) for f, a, d in [(587.3, 1, 2.6), (880, .6, 3.2), (1174.7, .4, 4.5)]) * np.minimum(1, t / .006) * np.minimum(1, (1.4 - t) / .3); fx.put(bell, 705, .085)

# ── 배경 리듬: 한 박 19프레임(약 95BPM). 장면이 바뀌는 95·209·399·513·646·703 프레임이 박자에 맞는다 ──
mu = Track(); B = 19
def pluck(f, d=.75):
    t = t_(d); return (sine(f, t) + .42 * sine(2 * f, t) * np.exp(-t * 9) + .16 * sine(4 * f, t) * np.exp(-t * 22)) * np.exp(-t * 6.2) * np.minimum(1, t / .004)
def bass(f, d=.55): t = t_(d); return np.tanh(1.5 * sine(f, t)) * np.exp(-t * 4) * np.minimum(1, t / .008)
def kick(): t = t_(.24); return sine(52 + 70 * np.exp(-t * 42), t) * np.exp(-t * 15)
def shaker(): t = t_(.07); return noise(.07, 4500, 11000) * np.exp(-t * 55)
def pad(fs, d): t = t_(d); return sum(sine(f, t) + .6 * sine(f * 1.004, t) for f in fs) * env(d, .5, .8) / len(fs)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
CH = [(38, [66, 69, 73, 76]), (35, [66, 69, 74, 78]), (43, [66, 71, 74, 78]), (45, [64, 69, 73, 78])]  # Dmaj9 · Bm7 · Gmaj7 · A6
ARP = [0, 2, 1, 3, 2, 1, 3, 2]
for b in range(0, 40):
    fr = b * B; root, ch = CH[(b // 4) % 4]; quiet = 28 <= b < 34; intro = b < 3; night = b >= 24; last = b >= 37
    if b % 4 == 0: mu.put(pad([hz(m) for m in ch], B * 4 / FPS + .7), fr, .05 if not night else .075)
    if last: continue
    if not quiet:
        if b % 2 == 0: mu.put(kick(), fr, .24)
        if b % 4 in (0, 3): mu.put(bass(hz(root)), fr, .15)
        if not intro:
            for h in (0, .5): mu.put(shaker(), fr + h * B, .035 if h else .02, .25)
    for h in (0, .5):
        if quiet and (h or b % 2): continue
        mu.put(pluck(hz(ch[ARP[(b * 2 + int(h * 2)) % 8]] + (12 if night and h else 0))), fr + h * B, .085 if not quiet else .06, -.25 if h else .2)
for i, m in enumerate([50, 57, 62, 66, 69, 73]): mu.put(pluck(hz(m), 1.5) * np.minimum(1, (1.5 - t_(1.5)) / .4), 703 + i * .9, .1, -.3 + i * .12)
tt = np.arange(N) / SR * FPS; duck = np.ones(N)
for a, b in VOICE: duck = np.minimum(duck, 1 - .42 * np.clip((tt - a + 6) / 6, 0, 1) * np.clip((b + 10 - tt) / 10, 0, 1))
mu.b *= duck * np.minimum(1, (N - np.arange(N)) / (SR * .5))

def save(b, name, lufs, peak):
    b = b / max(1e-9, np.abs(b).max()) * .8
    with tempfile.NamedTemporaryFile(suffix=".wav") as f:
        with wave.open(f.name, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((b.T * 32767).astype("<i2").tobytes())
        m = subprocess.run(["ffmpeg", "-hide_banner", "-i", f.name, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
        now = float(m.split("Integrated loudness:")[1].split("I:")[1].split("LUFS")[0])
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", f.name, "-af", f"volume={lufs - now:.2f}dB,alimiter=limit={peak}:attack=2:release=40:level=0", "-b:a", "192k", os.path.join(OUT, name)], check=True)
save(fx.b, "sfx.mp3", -21.5, .34); save(mu.b, "music.mp3", -25.5, .25)
# 음성: 살짝 눌러 고르게 하고 크기를 올린다 (길이는 그대로)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(OUT, "narr_raw.mp3"), "-af", "acompressor=threshold=-20dB:ratio=2.5:attack=6:release=140:makeup=2.2,volume=3.6dB,alimiter=limit=0.7:attack=3:release=60:level=0", "-ar", "48000", "-b:a", "192k", os.path.join(OUT, "narr.mp3")], check=True)
print("ok")
