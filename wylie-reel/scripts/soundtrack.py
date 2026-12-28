#!/usr/bin/env python3
"""효과음(sfx.mp3), 배경 리듬(music.mp3), 음성 음량 정리(narr.mp3)를 만든다. 외부 음원 없이 numpy로 합성.
사용: python3 scripts/soundtrack.py   (numpy, ffmpeg 필요)
시간은 src/config.ts 와 같은 프레임(30fps) 단위. 층이나 장면 시간을 바꾸면 여기 숫자도 맞춘다."""
import numpy as np
from synth import *

DUR = 25.0
N = int(SR * DUR)
VOICE = [(1, 96), (104, 182), (215, 283), (292, 378), (412, 479), (527, 599), (645, 719)]  # 말하는 구간(음악을 낮춘다)

fx = Track(DUR)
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
mu = Track(DUR); B = 19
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

save(fx.b, "sfx.mp3", -21.5, .34); save(mu.b, "music.mp3", -25.5, .25)
voice("narr_raw.mp3", "narr.mp3")
print("ok")
