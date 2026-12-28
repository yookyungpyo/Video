#!/usr/bin/env python3
"""길 안내 릴스의 효과음(route_sfx.mp3), 배경 리듬(route_music.mp3), 음성 음량 정리(route_narr.mp3)를 만든다.
사용: python3 scripts/route_soundtrack.py   (numpy, ffmpeg 필요)
시간은 src/route/config.ts 와 같은 프레임(30fps) 단위. 걷기(WALK)나 번호 시간을 바꾸면 여기 숫자도 맞춘다."""
import numpy as np
from synth import *

DUR = 20.0
N = int(SR * DUR)
VOICE = [(2, 98), (109, 188), (193, 231), (238, 271), (314, 348), (370, 406), (409, 442), (468, 503), (505, 528)]  # 말하는 구간(음악을 낮춘다)
RAMPS = [(264, 302), (343, 380)]  # 빠르게 넘어가는 구간

# ── 재료 ──
def ding(f0, d=1.5):  # 번호가 뜨는 "딩"
    t = t_(d); return sum(a * sine(f0 * m, t) * np.exp(-t * k) for m, a, k in [(1, 1, 3.4), (2, .45, 6), (3.01, .22, 10), (5.4, .1, 22)]) * np.minimum(1, t / .0015) * np.minimum(1, (d - t) / .3)
def step(p):  # 발소리
    t = t_(.12); return noise(.12, 260 * p, 2300 * p) * np.exp(-t * 62) + .8 * sine(105 * p, t) * np.exp(-t * 44)
def whoosh(d):  # 휙 넘어가는 바람
    n = int(SR * d); k = np.linspace(0, 1, n); lo, mid, hi = noise(d, 120, 500), noise(d, 500, 1700), noise(d, 1700, 6500); g = np.exp(-((k - .5) / .2) ** 2)
    return (lo * .7 + mid * g + hi * g ** 2 * .6) * np.sin(np.pi * k) ** 1.5
def street(d, bright=1.0):  # 거리 소리: 낮은 울림과 차 지나가는 소리
    x = band(rng.standard_normal(int(SR * d)), 45, 420); x /= np.abs(x).max(); t = t_(d)
    return x * (.7 + .3 * np.sin(1.9 * t + 1) * np.sin(.83 * t)) + .1 * bright * noise(d, 600, 2600)
def busstop():  # 버스가 서는 소리: 엔진이 낮아지고 "치익"
    t = t_(2.1); f = 78 - 34 * np.clip(t / 1.6, 0, 1); eng = np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f) / SR)) * (1 - .55 * np.clip(t / 1.7, 0, 1)); eng = band(eng + .5 * noise(2.1, 50, 300), 40, 420) * env(2.1, .5, .5)
    x = np.zeros(int(SR * 2.75)); x[:len(eng)] += .55 * eng; h = noise(.62, 2300, 8500) * env(.62, .015, .5) ** 1.6; k = int(SR * 1.95); x[k:k+len(h)] += .5 * h; return x

# 걷는 거리(config.ts의 WALK와 같은 값)로 발이 닿는 프레임을 구한다
WALK = [(105, -2.4), (150, 3.6), (190, 7.6), (264, 14), (302, 41), (343, 45.5), (380, 74), (436, 81.5), (572, 107.6)]
def steps(per=2.6, cap=.15):
    f, v = np.array(WALK, float).T; k = np.diff(v) / np.diff(f); s = np.r_[k[0], np.minimum(k[:-1], k[1:]), 0]
    def at(x):
        i = min(len(k) - 1, max(0, np.searchsorted(f, x, "right") - 1)); h = f[i+1] - f[i]; t = min(1, max(0, (x - f[i]) / h))
        return (2*t**3 - 3*t**2 + 1) * v[i] + (t**3 - 2*t*t + t) * h * s[i] + (3*t*t - 2*t**3) * v[i+1] + (t**3 - t*t) * h * s[i+1]
    p, out, nxt = 0, [], np.pi / 2
    for x in range(105, 572):
        q = p + min(cap, at(x + 1) - at(x)) * per
        while q >= nxt: out.append(x + (nxt - p) / (q - p)); nxt += np.pi
        p = q
    return out

fx = Track(DUR)
fx.put(street(20) * env(20, .3, 1.8), 0, .085)
# 1. 지도 위로 노란 길이 그려진다
t = t_(2.0); k = np.clip(t / 2, 0, 1); f0 = 300 + 620 * k ** 1.3
fx.put(sine(1, np.cumsum(f0) / SR) * env(2.0, .15, .25) * (.55 + .45 * np.sign(sine(13, t))), 6, .02)
fx.put(slide(2.0), 6, .05)
fx.put(snap(1.1), 0, .08, -.4); fx.put(snap(1.35), 58, .34, .35); fx.put(ding(1174.7, .7), 59, .05, .3)
# 2~5. 발소리, 빠르게 넘어가기, 번호
for i, q in enumerate(steps()):
    ramp = any(a + 4 < q < b - 3 for a, b in RAMPS)
    if not ramp: fx.put(step(rng.uniform(.9, 1.12)), q, (.23 if q < 440 else .23 * max(0, 1 - (q - 440) / 45)) * rng.uniform(.85, 1.1), (-1) ** i * .12)
fx.put(slide(.9), 130, .1, .2)
for a, b in RAMPS: fx.put(whoosh((b - a + 10) / FPS), a - 5, .34, (-1) ** (a > 300) * .15)
for q, f0, g in [(238, 740, .17), (314, 880, .17), (409, 1174.7, .2)]: fx.put(ding(f0), q, g); fx.put(snap(1.05), q, .24)
fx.put(ding(1760, 1.2), 412, .05, .2)
fx.put(busstop(), 268, .3, .45)
# 6. 물러나며 밤이 되고, 4층, 5층, 로고가 켜진다
fx.put(whoosh(1.9), 440, .2)
fx.put(switch(.9), 468, .42, -.15); fx.put(switch(1.05), 489, .42, .15); fx.put(switch(.8), 505, .5)
t = t_(.24); buzz = np.sign(sine(120, t)) * noise(.24, 900, 5000) * np.where((t * 30).astype(int) % 6 == 1, .1, 1) * np.exp(-t * 9); fx.put(buzz, 505, .07)
fx.put(ding(587.3, 2.2), 506, .09); fx.put(ding(1174.7, 2.0), 506, .05)

# ── 배경 리듬: 한 박 19프레임(약 95BPM), 10프레임부터. 장면이 바뀌는 105와 번호가 뜨는 238·314·409, 불이 켜지는 466·504 프레임이 박자에 맞는다 ──
mu = Track(DUR); B, O = 19, 10
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
CH = [(38, [66, 69, 73, 76]), (35, [66, 69, 74, 78]), (43, [66, 71, 74, 78]), (45, [64, 69, 73, 78])]  # Dmaj9 · Bm7 · Gmaj7 · A6
ARP = [0, 2, 1, 3, 2, 1, 3, 2]
mu.put(pad([hz(m) for m in CH[3][1]], 5.6 * B / FPS), 0, .055)
for b in range(0, 27):
    fr = O + b * B; root, ch = CH[((b - 5) // 4) % 4]; intro = b < 5; night = b >= 23; ramp = any(a - 4 <= fr < e - 6 for a, e in RAMPS)
    if b >= 5 and (b - 5) % 4 == 0 and b < 25: mu.put(pad([hz(m) for m in ch], B * 4 / FPS + .7), fr, .05 if not night else .07)
    if not intro and not night and not ramp:
        if b % 2 == 1: mu.put(kick(), fr, .25)
        if b % 4 in (1, 0): mu.put(bass(hz(root)), fr, .15)
        for h in (0, .5): mu.put(shaker(), fr + h * B, .035 if h else .02, .25)
    for h in (0, .5):
        if (intro or night) and h: continue
        mu.put(pluck(hz(ch[ARP[(b * 2 + int(h * 2)) % 8]])), fr + h * B, .055 if intro or night else .085, -.25 if h else .2)
for i, m in enumerate([50, 57, 62, 66, 69, 73, 78]): mu.put(pluck(hz(m), 2.6) * np.minimum(1, (2.6 - t_(2.6)) / .6), 504 + i * .9, .11, -.3 + i * .1)
mu.put(pad([hz(m) for m in CH[0][1]], 3.1), 504, .06)
tt = np.arange(N) / SR * FPS; duck = np.ones(N)
for a, b in VOICE: duck = np.minimum(duck, 1 - .42 * np.clip((tt - a + 6) / 6, 0, 1) * np.clip((b + 10 - tt) / 10, 0, 1))
mu.b *= duck * np.minimum(1, (N - np.arange(N)) / (SR * .5))

save(fx.b, "route_sfx.mp3", -22, .34); save(mu.b, "route_music.mp3", -25.5, .25)
voice("route_narr_raw.mp3", "route_narr.mp3")
print("발소리 프레임:", " ".join(f"{x:.0f}" for x in steps()))
