#!/usr/bin/env python3
"""The sound of "흐름을 바꾸는 한 사람" (composition LeaderFlow) → public/audio/flow.m4a
   cd scripts && python build_audio_flow.py      (numpy, ffmpeg)

No music, no voice, no samples. Four rooms, one per chapter, each cut dead at its end:
  needles  0–210    the red needle ticking as it searches, a click when it settles, then thousands of tiny clicks
                    spreading with the wave — twice
  river    210–420  marbles rolling and dropping over the edge, the gate slamming shut, the river running on, brighter
  chain    420–630  one clack, then a clack for every domino that falls: the tree's own rhythm
  arch     630–810  stone creaking, the keystone whistling down, its impact, three loads landing
the two lines of the naming, and the conclusion: the needles gathering into one arrow and locking.
From 32.0 s on every sample is zero."""
import math, subprocess
from pathlib import Path
import numpy as np
import synth as S
import build_audio as B

TOTAL = 1020                                   # 34 s: this film is longer than the one build_audio was written for
SR, F, rng = S.SR, B.F, np.random.default_rng(21)
N = B.N = SR * TOTAL // 30
SETTLE, TURN, GATE, TIP, KEY, LOADS, END, CLOSE, LOCK = 40, 150, 291, 438, 690, (716, 738, 758), 810, 872, 938

def grains(d, lo, hi, rate=60.0, seed=1):
    """many small hard things touching: band noise whose loudness is itself noise"""
    r = np.random.default_rng(seed); n = int(d * SR); x = S.band(r.standard_normal(n), lo, hi); am = np.abs(S.band(r.standard_normal(n), rate * 0.3, rate * 3)); return x * (0.35 + am / (am.mean() + 1e-9) * 0.65)

def fade(x, a=0.25, b=0.25):
    n = len(x); e = np.ones(n); ia, ib = int(a * SR), int(b * SR); e[:ia] = np.linspace(0, 1, ia); e[n - ib:] = np.linspace(1, 0, ib); return x * e

def needles():
    b = np.zeros((2, N)); P = lambda f, s, g=1.0, p=0.0: B.put(b, f, s, g, p)
    P(0, B.air(0.5, 300, 2000), 0.1)
    for k, f in enumerate((5, 12, 18, 25, 31, 36)): P(f, S.click(0.02, 1500 + 300 * k, 7000), 0.16 + 0.03 * k, (-1) ** k * 0.4)       # searching
    P(SETTLE, S.click(0.05, 700, 5000), 0.8); P(SETTLE, B.sub(58, 0.3), 0.9); P(SETTLE + 1, B.ring(310, 0.5), 0.05)
    for a, b2, n, v in ((50, 138, 260, 1.0), (152, 198, 240, 1.25)):                                                                  # the wave: more needles the farther it has run
        for t in a + (b2 - a) * np.sqrt(rng.random(n)): P(t, S.click(0.012 + 0.012 * rng.random(), 2200, 9000), (0.045 + 0.05 * rng.random()) * v, rng.uniform(-0.85, 0.85))
        P(a, B.air(F(b2 - a), 900, 5200), 0.13 * v); P(a, B.rumble(F(b2 - a) * 0.8, 45, 140, 0.8), 0.22 * v)
    P(TURN, S.click(0.05, 700, 5000), 0.9); P(TURN, B.sub(52, 0.35), 1.1); P(TURN + 1, B.ring(262, 0.5), 0.05)
    P(199, S.whoosh(0.42, 500, 7000), 0.55)
    return B.cut(S.hall(b, 0.18, 1.5), 210, 0.03)

def river():
    b = np.zeros((2, N)); P = lambda f, s, g=1.0, p=0.0: B.put(b, f, s, g, p)
    P(210, fade(grains(F(GATE - 210), 250, 2600, 70, 3), 0.2, 0.05), 0.2); P(210, fade(B.rumble(F(GATE - 210), 40, 150, 0.6), 0.3, 0.05), 0.3)      # rolling
    for f in range(214, GATE - 2, 3): P(f + rng.random() * 3, S.whoosh(0.25 + 0.2 * rng.random(), 2500, 300, up=False), 0.035, rng.uniform(-0.6, 0.6))  # dropping over the edge
    P(268, S.creak(0.45), 0.2, -0.3); P(272, S.riser(0.6), 0.45)
    P(GATE, S.impact(), 1.5); P(GATE, B.sub(44, 0.6), 1.7); P(GATE, B.ring(70, 1.6), 0.28); P(GATE, S.click(0.06, 400, 3000), 0.9)
    P(GATE + 4, fade(grains(F(420 - GATE - 4), 700, 5200, 90, 4), 0.5, 0.3), 0.15); P(GATE + 6, fade(B.sweep(110, 220, F(110), 1.2, 0.4), 0.6, 0.8), 0.06)    # the new course, and the light it runs to
    P(411, S.whoosh(0.3, 3000, 300, up=False), 0.4)
    return B.cut(S.hall(b, 0.2, 1.8), 420, 0.012)

def chain():
    b = np.zeros((2, N)); P = lambda f, s, g=1.0, p=0.0: B.put(b, f, s, g, p)
    P(424, S.creak(0.28), 0.12); P(431, S.whoosh(0.22, 400, 2400), 0.18)
    P(TIP, S.click(0.045, 500, 4200), 0.75); P(TIP, B.sub(70, 0.16), 0.45)
    ds = []                                                                    # the same tree as in the picture: a clack per domino, at the frame it falls
    def grow(dist, depth):
        L = 8 * 0.8 ** depth; n = round(L / 0.36); ds.extend(dist + 0.36 * (k + 0.5) for k in range(n))
        if depth < 8: grow(dist + L, depth + 1); grow(dist + L, depth + 1)
    grow(0, 0)
    for d in ds:
        f = TIP + d / 0.21; many = 1 + (f - TIP) / 40
        if rng.random() < 1 / many: P(f + rng.random(), S.click(0.014 + 0.012 * rng.random(), 900 + 900 * rng.random(), 6500), (0.1 + 0.08 * rng.random()) * many ** 0.55, rng.uniform(-0.8, 0.8))
    P(500, fade(B.rumble(F(606 - 500), 38, 130, 1.4), 0.6, 0.15), 0.42); P(520, fade(grains(F(604 - 520), 1500, 7000, 120, 6), 1.2, 0.1), 0.07)
    P(621, S.whoosh(0.32, 2600, 250, up=False), 0.45)
    return B.cut(S.hall(b, 0.22, 2.0), 630, 0.02)

def arch():
    b = np.zeros((2, N)); P = lambda f, s, g=1.0, p=0.0: B.put(b, f, s, g, p)
    P(632, fade(B.rumble(F(KEY - 632), 32, 110, 1.6), 0.4, 0.02), 0.55)
    for f, g in ((636, 0.16), (650, 0.2), (664, 0.26)): P(f, S.creak(0.5), g, rng.uniform(-0.5, 0.5))
    for f in 636 + 44 * rng.random(30): P(f + 6, B.stone(0.03 + 0.04 * rng.random()), 0.1 + 0.12 * rng.random(), rng.uniform(-0.7, 0.7))
    P(KEY - 22, B.sweep(1500, 150, F(22), 1.8, 0.2), 0.16); P(KEY - 22, B.air(F(22), 500, 4000), 0.12)
    P(KEY, S.impact(), 1.9); P(KEY, B.sub(40, 0.85), 2.0); P(KEY, B.ring(54, 1.9), 0.32); P(KEY, S.click(0.06, 400, 3000), 1.0); P(KEY + 3, S.rustle(0.8, 1500, 7000), 0.16)
    for k, f in enumerate(LOADS):
        P(f - 13, B.sweep(600, 120, F(13), 1.6, 0.2), 0.07); P(f, B.sub(52 - 5 * k, 0.55), 1.15 + 0.25 * k); P(f, S.impact(), 0.5 + 0.12 * k); P(f + 3, S.creak(0.45 + 0.1 * k), 0.14 + 0.05 * k, 0.25 * (k - 1)); P(f + 4, B.ring(66 - 6 * k, 1.0), 0.06 + 0.03 * k)
    P(770, fade(B.rumble(F(808 - 770), 34, 100, 1.0), 0.8, 0.05), 0.4); P(796, S.riser(0.42), 0.4)
    return B.cut(S.hall(b, 0.26, 2.6), END, 0.008)

def ending():
    b = np.zeros((2, N)); B.put(b, 816, B.sub(60, 0.25), 0.55); B.put(b, 831, B.sub(46, 0.5), 1.0); B.put(b, 831, S.click(0.04, 500, 3000), 0.3)
    P = lambda f, s, g=1.0, p=0.0: B.put(b, f, s, g, p)
    for t in CLOSE + 8 + (LOCK - CLOSE - 8) * np.sqrt(rng.random(300)): P(t, S.click(0.012 + 0.012 * rng.random(), 2000, 9000), 0.05 + 0.05 * rng.random(), rng.uniform(-0.85, 0.85))      # the needles coming in
    P(CLOSE + 6, B.air(F(LOCK - CLOSE - 6), 700, 5000), 0.16); P(CLOSE + 10, fade(B.rumble(F(LOCK - CLOSE - 10), 40, 140, 1.6), 0.5, 0.03), 0.4); P(LOCK - 12, S.riser(0.4), 0.35)
    P(898, B.sub(64, 0.2), 0.35); P(914, B.sub(56, 0.25), 0.45)
    P(LOCK, S.impact(), 1.5); P(LOCK, B.sub(42, 0.7), 1.8); P(LOCK, S.click(0.05, 600, 4000), 0.8); P(LOCK + 1, B.ring(58, 1.2), 0.2)
    return B.cut(S.hall(b, 0.16, 1.4), 959, 0.06)

def main():
    out = B.ROOT / "public/audio"; out.mkdir(parents=True, exist_ok=True)
    mix = needles() + river() + chain() + arch() + ending(); wav = out / "flow.wav"; g = 0.5 / np.abs(mix).max()
    for _ in range(3):                                          # loudness first, then the ceiling; repeated until both hold
        total = np.tanh(mix * g / 0.74) * 0.74;   # the ceiling leaves room for what AAC adds on top total[:, int((TOTAL / 30 - 2.03) * SR):] = 0.0
        S.save(wav, total); i, p = S.lufs(wav); g *= 10 ** ((-14.0 - i) / 20)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", str(out / "flow.m4a")], check=True)
    print(f"flow: {i:.1f} LUFS integrated, true peak {p:.1f} dBTP; last 2 s: max |x| = {np.abs(total[:, int((TOTAL / 30 - 2) * SR):]).max():.1f}")
    wav.unlink()

if __name__ == "__main__":
    main()
