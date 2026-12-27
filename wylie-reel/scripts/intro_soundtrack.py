#!/usr/bin/env python3
"""2027 사업계획발표 인트로의 음악(intro_music.mp3), 효과음(intro_sfx.mp3)을 만든다. 외부 음원 없이 numpy로 합성한다.
사용: python3 scripts/intro_soundtrack.py   (numpy, ffmpeg 필요)
시간은 src/intro/config.ts 와 같은 프레임(30fps) 단위. 음악은 한 박 25프레임(72BPM)이고 장면이 박자에 맞춰 바뀐다:
지하철 출구를 나옴 50(2박) · 거리 150(6박) · 현관 350(14박) · 1층을 나감 525(21박) · 4층 책상에 내려앉음 750(30박) · 다시 날아오름 875(35박) · 새벽 하늘 925(37박) · 제목 975(39박) · 마지막 문구 1050(42박), 1075(43박)"""
import numpy as np
from synth import *

DUR, B = 38.5, 25
N = int(SR * DUR)

# ── 악기 ──
def piano(m, d=4.5, v=.6):  # 현 두 줄이 살짝 어긋나 울리는 피아노. v 세기: 셀수록 밝다
    f0, t = hz(m), t_(d); x = np.zeros(len(t)); T = 3.4 * 2 ** (-(m - 55) / 17)
    for n in range(1, 15):
        f = n * f0 * np.sqrt(1 + 3.5e-4 * n * n)
        if f > 11000: break
        a = np.exp(-(n - 1) * (.62 - .3 * v)) * (.35 + .65 * abs(np.sin(np.pi * n * .13)) / .4) / n ** .3; k = (1 + .32 * (n - 1)) / T
        x += a * (.62 * np.exp(-t * k * 2.6) + .38 * np.exp(-t * k * .75)) * (np.sin(2 * np.pi * f * t + n) + .7 * np.sin(2 * np.pi * f * 1.0007 * t + 2.1 * n))
    h = np.zeros(len(t)); j = int(SR * .06); h[:j] = noise(.06, 90, 900) * np.exp(-t[:j] * 90)
    x = x / np.abs(x).max() + .1 * v * h
    return x * v * np.minimum(1, t / .003) * np.minimum(1, (d - t) / .5)
def strings(ms, d, a=1.2, r=1.4, bright=1500):  # 멀리서 깔리는 현악
    t = t_(d); x = np.zeros(len(t))
    for m in ms:
        for det in (-.0035, .0012, .0041):
            ph = 2 * np.pi * hz(m) * (1 + det) * t + .06 * np.sin(2 * np.pi * (4.7 + 40 * det) * t); x += sum(np.sin(h * ph + det * 900 * h) / h for h in range(1, 9))
    x = band(x, 90, bright); return x / np.abs(x).max() * np.minimum(1, t / a) ** 1.3 * np.minimum(1, (d - t) / r)
def reverb(b, sec=2.8, wet=.3, lo=180, hi=5200):
    n = int(SR * sec); t = np.arange(n) / SR; out = np.zeros_like(b); L = b.shape[1] + n; pre = int(SR * .02)
    for c in range(2):
        ir = band(rng.standard_normal(n), lo, hi) * np.exp(-t * 6.9 / sec); ir = np.r_[np.zeros(pre), ir[:-pre]]; ir /= np.sqrt((ir ** 2).sum())
        out[c] = np.fft.irfft(np.fft.rfft(b[c], L) * np.fft.rfft(ir, L), L)[:b.shape[1]]
    return b + wet * out

# ── 음악 (라장조) ──
mu, st = Track(DUR), Track(DUR)
def P(beat, m, v, d=4.5, pan=None): mu.put(piano(m, d, v), max(0, beat * B + rng.uniform(-.35, .35)), 1, (m - 64) / 90 if pan is None else pan)
D9, Bm, G9, A4, FS, EM = [50, 57, 62, 64, 66], [47, 54, 59, 62, 66], [43, 50, 57, 59, 62], [45, 52, 57, 62, 64], [42, 50, 57, 62, 66], [40, 52, 55, 59, 62]
def roll(beat, ch, v, beats, pat, step=.5):  # 왼손 분산화음
    for i in range(int(beats / step)): P(beat + i * step, ch[pat[i % len(pat)]], v * (1.12 if i == 0 else rng.uniform(.8, .95)), 3.2)
UP = [0, 1, 2, 3, 4, 3, 2, 1]
# 접는다: 올라가는 세 음 → 날아오른다
for q, m, v in [(.25, 69, .3), (.9, 74, .34), (1.45, 76, .36)]: P(q, m, v)
# 2~14박: 거리를 난다
for q, ch in [(2, D9), (6, Bm), (10, G9)]: roll(q, ch, .3, 4, UP)
for q, m, v in [(2, 78, .55), (3.5, 76, .4), (4, 74, .45), (5, 69, .38), (6, 78, .52), (7.5, 76, .4), (8, 81, .52), (9.5, 78, .4), (10, 83, .55), (11, 81, .45), (12, 78, .48), (13, 76, .45)]: P(q, m, v)
# 14~21박: 1층 라운지. 음이 가까워지고 화음이 따뜻해진다
for q, ch, n in [(14, FS, 2), (16, G9, 2), (18, Bm, 1), (19, A4, 2)]: roll(q, ch, .34, n, UP[:4])
for q, m, v in [(14, 78, .55), (14.5, 74, .4), (15, 69, .42), (15.5, 74, .4), (16, 79, .55), (16.5, 78, .42), (17, 74, .45), (18, 78, .52), (18.5, 81, .48), (19, 76, .52), (20, 73, .45), (20.5, 76, .45)]: P(q, m, v)
# 21~26박: 건물을 따라 솟아오른다. 촘촘해지며 커진다
for q, ch, n in [(21, Bm, 1.5), (22.5, A4, 1.5), (24, G9, 1), (25, A4, 1)]: roll(q, ch, .4 + (q - 21) * .035, n, [0, 1, 2, 4, 3, 2], .25)
for q, m, v in [(21, 78, .55), (21.75, 81, .56), (22.5, 81, .6), (23.25, 85, .6), (24, 86, .66), (24.75, 88, .64), (25.25, 90, .7)]: P(q, m, v)
# 26~30박: 4층. 가늘어지다가 책상에 닿으며 멈춘다
for q, m, v in [(25.75, 55, .5), (25.75, 62, .42), (25.75, 71, .45), (26.5, 86, .42), (27, 83, .4), (27.6, 78, .38), (28, 52, .36), (28, 59, .3), (28.2, 79, .38), (28.9, 78, .34), (29.5, 76, .3)]: P(q, m, v)
P(30.05, 74, .26, 5)
# 32~35박: 새벽. 처음의 세 음이 한 옥타브 위에서 돌아온다
for q, m, v in [(32, 81, .3), (33, 86, .34), (34, 88, .38), (34.5, 90, .4)]: P(q, m, v)
for q, m in [(33, 57), (34, 59)]: P(q, m, .25)
# 35~43박: 다시 날아오른다 → 하늘 → 제목 → 마지막 문구
roll(35, G9, .48, 2, [0, 1, 2, 4, 3, 2, 3, 4], .25); roll(37, A4, .52, 2, [0, 1, 2, 4, 3, 2, 3, 4], .25)
for q, m, v in [(35, 90, .64), (35, 78, .5), (36, 88, .55), (36.5, 86, .52), (37, 88, .66), (37, 76, .5), (38, 90, .6), (38.5, 85, .55)]: P(q, m, v)
for i, m in enumerate([43, 50, 55, 59, 62, 66, 71, 74, 79, 83]): P(39 + i * .035, m, .56 if i in (0, 9) else .44, 3.6)  # 제목: 아직 끝나지 않은 화음
roll(40, G9, .34, 1, [2, 3, 4, 3], .25); roll(41, A4, .42, 1, [0, 2, 3, 4], .25)
for q, m, v in [(40.5, 86, .42), (41, 85, .48), (41.5, 88, .56)]: P(q, m, v, 3)
for i, m in enumerate([38, 45, 50, 57, 62, 66, 69, 74, 78, 86]): P(42 + i * .03, m, .66 if i in (0, 9) else .54, 4.4)  # Redesign!
for i, m in enumerate([50, 57, 66, 74, 81, 90]): P(43 + i * .03, m, .62 if i == 5 else .5, 4)  # Go Great
for q, m, v in [(44, 86, .3), (44.5, 93, .24)]: P(q, m, v, 3)
for q, n, ch, g, a in [(6, 4.6, [50, 57, 66], .07, 2), (10, 4.6, [55, 59, 62], .09, 1.2), (14, 4.4, [54, 57, 62], .11, 1), (18, 3.4, [54, 59, 62], .11, .8), (21, 1.9, [54, 59, 66], .15, .5), (22.5, 1.9, [57, 61, 64], .19, .5), (24, 2.4, [59, 62, 67], .24, .5), (25.9, 3.6, [55, 62], .09, .3), (32.5, 2.9, [57, 64], .07, 1.8), (35, 2.5, [55, 59, 62, 66], .25, .25), (37, 2.5, [57, 61, 64, 69], .29, .4), (39, 2.2, [55, 59, 62, 66], .26, .3), (41, 1.3, [57, 61, 64, 69], .28, .3), (42, 4.2, [50, 57, 62, 66, 69], .33, .25)]:
    st.put(strings(ch, n * B / FPS, a, min(1.5, n * .3), 1300 + 5000 * g), q * B, g, 0)
for q, g in [(21, .16), (24, .22), (35, .3), (37, .3), (39, .34), (41, .26), (42, .5)]:  # 아래에서 받쳐 주는 낮은 울림
    t = t_(2.6); st.put(sine({21: 61.7, 24: 49, 35: 49, 37: 55, 39: 49, 41: 55, 42: 36.7}[q] * (1 + .25 * np.exp(-t * 30)), t) * np.exp(-t * 1.7) * np.minimum(1, t / .02), q * B, g)
m = reverb(mu.b * .5, 3.0, .34) + reverb(st.b, 2.6, .3)

# ── 효과음 ──
fx = Track(DUR)
def crease(d=.34, p=1.0):  # 종이를 접어 누르는 소리: 잘게 부서지는 바스락
    n = int(SR * d); g = np.zeros(n); u = np.linspace(0, 1, n)
    for q in np.sort(rng.beta(1.5, 2.2, 46)) * d * .92:
        i = int(q * SR); L = min(int(SR * rng.uniform(.002, .009)), n - i); g[i:i+L] += rng.uniform(.25, 1) * np.exp(-np.arange(L) / (L / 3.5))
    return band(rng.standard_normal(n) * g, 1300 * p, 8200) * 1.6 + .16 * noise(d, 900 * p, 4200) * np.sin(np.pi * u ** .6) ** 2
def pat():  # 종이가 책상에 닿는 소리
    t = t_(.22); return .8 * noise(.22, 240, 1500) * np.exp(-t * 48) + .4 * noise(.22, 1700, 7000) * np.exp(-t * 34) + .35 * sine(170, t) * np.exp(-t * 50)
def throw(d):  # "휙"
    n = int(SR * d); u = np.linspace(0, 1, n); g = np.exp(-((u - .32) / .13) ** 2); return noise(d, 260, 1100) * np.sin(np.pi * u ** .6) ** 2 * .6 + noise(d, 1100, 4800) * g
def air(d, lo=220, hi=1300, seed=0.):  # 비행기 곁을 스치는 바람
    t = t_(d); return noise(d, lo, hi) * (.6 + .25 * np.sin(1.3 * t + seed) + .15 * np.sin(2.9 * t + 2 * seed))
def city(d): x = band(rng.standard_normal(int(SR * d)), 45, 380); x /= np.abs(x).max(); return x + .08 * noise(d, 600, 2600)
def passby(d, f=82):  # 옆 차로를 지나가는 차
    t = t_(d); u = t / d; e = np.exp(-((u - .5) / .17) ** 2); ph = 2 * np.pi * np.cumsum(f * (1.07 - .14 / (1 + np.exp(-(u - .5) * 22)))) / SR
    return (band(np.tanh(2 * np.sin(ph)), 50, 340) * .5 + noise(d, 160, 1500) * .7) * e
def curve(keys): f, v = np.array(keys, float).T; return np.interp(np.arange(N) / SR * FPS, f, v)
def bed(x, keys, pan=0): x = x[:N] * curve(keys)[:len(x)]; fx.b[0, :len(x)] += x * min(1, 1 - pan); fx.b[1, :len(x)] += x * min(1, 1 + pan)

bed(city(DUR), [(0, 0), (12, .13), (320, .13), (362, .03), (505, .03), (545, .1), (630, .08), (668, .012), (740, .005), (800, .006), (900, .02), (930, .07), (1060, .06), (1148, 0)])
bed(air(DUR), [(0, 0), (48, 0), (70, .05), (150, .075), (330, .06), (365, .012), (510, .012), (545, .09), (620, .13), (655, .02), (735, 0), (874, 0), (895, .03), (928, .11), (985, .07), (1060, .04), (1148, 0)])
for q, g, p in [(2, .5, .9), (9, .42, 1.1), (16, .55, 1.0)]: fx.put(crease(.34, p), q, g * .36, .1)
fx.put(throw(.9), 28, .34, .1)
fx.put(passby(3.6), 78, .1, -.45); fx.put(passby(3.2, 74), 214, .12, .5)
fx.put(slide(.8), 342, .07)
fx.put(throw(1.0), 516, .13, -.1); fx.put(slide(3.4), 535, .17)
fx.put(pat(), 749, .36); fx.put(crease(.3, 1.1), 751, .07)
for q, g in [(836, .03), (844, .045), (852, .06)]: fx.put(crease(.22, 1.2), q, g, .05)  # 바람이 들어 날개가 바르르 떤다
fx.put(throw(1.0), 858, .4, -.05)
fx.put(slide(.7), 1082, .06, .3)  # 형광펜을 긋는다
fx.b = reverb(fx.b, 1.2, .16, 250, 4500)

tail = np.minimum(1, (N - np.arange(N)) / (SR * 1.1)) ** 1.5
save(m * tail, "intro_music.mp3", -17, .72); save(fx.b * tail, "intro_sfx.mp3", -24, .42)
print("ok")
