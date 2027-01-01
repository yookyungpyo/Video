#!/usr/bin/env python3
"""The sound of the film → public/audio/mix.m4a   (python scripts/build_audio.py; needs numpy and ffmpeg)

No music, no voice, no samples: impacts, air, footsteps, stone and silence, synthesised (scripts/synth.py) and placed by
frame. Three stretches, each in its own room and each cut dead at its end: up to the fork (frame 300), up to the
silence after the bridge breaks (515), up to the last sentence (840). From 28.0 s on every sample is zero."""
import subprocess
from pathlib import Path
import numpy as np
import synth as S

ROOT = Path(__file__).resolve().parent.parent
SR, FPS, TOTAL = S.SR, 30, 900
N = SR * TOTAL // FPS
rng = np.random.default_rng(9)
F = lambda f: f / FPS
LEAD = 2048              # the encoder puts one AAC priming block in front of the sound; the track is cut by that much
DECIDE, STEP, CUT, SNAP, LAND, LEADER = 186, 348, 510, 541, 639, 745

def put(buf, f, sig, gain=1.0, pan=0.0):
    i = int(round(F(f) * SR))
    if i < 0 or i >= N: return
    sig = np.asarray(sig)[: N - i]
    buf[0, i:i + len(sig)] += sig * gain * (1 - max(0, pan) * 0.6); buf[1, i:i + len(sig)] += sig * gain * (1 + min(0, pan) * 0.6)

def sweep(f0, f1, d, shape=1.0, a=0.02):
    n = int(d * SR); t = np.linspace(0, 1, n)
    return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t ** shape) / SR) * np.minimum(1, t / a) * np.sin(np.pi * t) ** 0.5

def sub(f0=46, d=0.55):
    """weight: a low thud with a knock in the middle of it, so that it is there on a phone speaker too"""
    n = int(1.4 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f0 + 60 * np.exp(-t / 0.03)) / SR) * S.env(n, 0.004, d) + 0.5 * np.sin(2 * np.pi * np.cumsum(2.6 * f0 + 90 * np.exp(-t / 0.02)) / SR) * S.env(n, 0.002, d * 0.3) + S.band(rng.standard_normal(n), 300, 2400) * S.env(n, 0.001, 0.03) * 0.5

def rumble(d, lo=38, hi=130, shape=1.0):
    n = int(d * SR); t = np.linspace(0, 1, n)
    return (S.band(rng.standard_normal(n), lo, hi) * 2.2 + S.band(rng.standard_normal(n), hi * 1.5, hi * 4) * 0.5) * np.sin(np.pi * t ** shape) ** 1.2

def air(d, lo=1200, hi=7000):
    n = int(d * SR); t = np.linspace(0, 1, n)
    return S.band(rng.standard_normal(n), lo, hi) * np.sin(np.pi * t) ** 1.5

def stone(d=0.05):
    n = int(0.3 * SR); t = np.arange(n) / SR; f = 300 + 900 * rng.random()
    return (np.sin(2 * np.pi * f * t) * 0.6 + S.band(rng.standard_normal(n), 500, 5000)) * np.exp(-t / d)

def ring(f0=62, d=2.2):
    """a large piece of metal, struck: partials that do not line up"""
    n = int(d * 2.2 * SR); t = np.arange(n) / SR
    return sum(np.sin(2 * np.pi * f0 * r * t + 6 * rng.random()) * np.exp(-t / (d / (1 + 0.5 * i))) * (0.8 ** i) for i, r in enumerate((1, 2.76, 5.4, 8.93))) * np.minimum(1, t / 0.004)

def steps(buf, a, b, dens0, dens1, gain):
    """a crowd walking: single footsteps, thin at first, thick at the end"""
    f = a
    while f < b:
        u = (f - a) / (b - a); put(buf, f, S.step(), gain * (0.5 + rng.random()), rng.uniform(-0.8, 0.8)); f += rng.exponential(1 / (dens0 + (dens1 - dens0) * u))

def part1():                                                   # 0 – 300: the thought, the ripple, the decision, the movement
    b = np.zeros((2, N)); P = lambda f, s, g=1.0, p=0.0: put(b, f, s, g, p)
    P(0, sub(44, 0.6), 1.5); P(0, S.impact(), 0.8); P(0, S.rustle(0.14, 3000, 9000), 0.7); P(3, S.rustle(0.42, 900, 5000), 0.5)          # the cut
    P(10, S.whoosh(0.9, 2500, 300, up=False), 0.16)
    P(26, S.rustle(0.3, 3500, 9000), 0.2, 0.2); P(42, S.riser(0.28), 0.3); P(50, S.whoosh(0.32, 700, 8000), 0.55, 0.3); P(53, S.whoosh(0.4, 400, 6000), 0.5)
    for k, (f, g) in enumerate(((66, 0.55), (90, 0.75), (120, 1.0))): P(f, sub(70 - 8 * k, 0.35), 0.9 * g); P(f, air(1.3, 500, 3200), 0.22 * g); P(f + 2, rumble(1.2, 50, 160), 0.25 * g)
    for i in range(46): P(70 + 72 * rng.random() ** 0.8, S.click(0.02, 1800, 6000), 0.07 + 0.06 * rng.random(), rng.uniform(-0.7, 0.7))
    P(141, S.riser(0.3), 0.45); P(150, S.click(0.03, 900, 5000), 0.4); P(150, S.whoosh(0.25, 5000, 600, up=False), 0.3)
    P(157, sweep(110, 330, 0.58, 1.6), 0.13); P(157, air(0.55, 600, 3000), 0.16); P(181, S.riser(0.16), 0.3)
    P(DECIDE, S.impact(), 1.2); P(DECIDE, sub(50, 0.5), 1.5); P(DECIDE, S.click(0.05, 600, 4000), 0.8); P(DECIDE + 1, S.whoosh(0.35, 900, 9000), 0.5, 0.4)
    P(203, S.whoosh(0.42, 500, 7000), 0.55)
    steps(b, 212, 262, 0.25, 1.1, 0.16); steps(b, 262, 297, 1.1, 2.6, 0.2)
    P(222, air(1.5, 700, 3600), 0.16, -0.3); P(262, rumble(1.1, 45, 150, 0.7), 0.5); P(262, S.whoosh(0.9, 3000, 400, up=False), 0.28)
    P(288, S.whoosh(0.36, 200, 1800), 0.7); P(289, rumble(0.36, 40, 120, 0.5), 0.8)
    return cut(S.hall(b, 0.16, 1.3), 300)

def part2():                                                   # 300 – 515: the choice, the scale, the possibility, the break
    b = np.zeros((2, N)); P = lambda f, s, g=1.0, p=0.0: put(b, f, s, g, p)
    P(310, S.rustle(0.8, 4000, 9000), 0.035); P(324, S.step(), 0.5); P(324, S.click(0.02, 1200, 4000), 0.12)                                # only his shoe
    P(STEP, sub(42, 0.7), 1.7); P(STEP, S.step(), 0.8); P(STEP, S.impact(), 0.7)
    P(353, S.riser(0.3), 0.5); P(354, S.whoosh(0.4, 300, 9000), 0.6)
    for k, f in enumerate((378, 396, 414)): P(f - 3, S.riser(0.1), 0.2 + 0.1 * k); P(f, S.whoosh(0.5, 6000, 250, up=False), 0.4 + 0.12 * k); P(f, sub(64 - 7 * k, 0.4), 0.8 + 0.25 * k)
    steps(b, 380, 398, 0.6, 1.6, 0.12); steps(b, 398, 448, 1.6, 4.5, 0.1)
    P(430, rumble(1.5, 34, 110), 0.9); P(434, ring(48, 1.6), 0.1); P(423, sub(50, 0.5), 0.9)
    P(450, air(2.0, 1500, 7000), 0.2); P(452, air(1.9, 700, 2600), 0.12); steps(b, 452, 508, 1.4, 1.8, 0.06)
    for f in (462, 478, 494): P(f, ring(420 + rng.random() * 200, 0.5), 0.02, rng.uniform(-0.5, 0.5))
    P(CUT, S.impact(), 1.7); P(CUT, sub(40, 0.7), 1.7); P(CUT, S.click(0.06, 300, 3000), 1.0); P(CUT, S.creak(0.14), 0.35)
    return cut(S.hall(b, 0.22, 2.2), 515, 0.012)

def part3():                                                   # 515 – 840: what is left; the fall; the weight
    b = np.zeros((2, N)); P = lambda f, s, g=1.0, p=0.0: put(b, f, s, g, p)
    for f in (520, 526, 529, 538, 547, 556, 561, 570, 577, 581): P(f + 2 * rng.random(), stone(0.03 + 0.05 * rng.random()), 0.2 + 0.25 * rng.random(), rng.uniform(0.1, 0.8))
    P(518, S.creak(0.5), 0.16, 0.4); P(SNAP, sweep(1100, 240, 0.14, 0.6, 0.002), 0.3, 0.3); P(SNAP, S.click(0.03, 2000, 8000), 0.4, 0.3)
    P(530, rumble(2.0, 30, 80), 0.28)
    P(583, S.whoosh(0.6, 2200, 160, up=False), 0.7); P(586, rumble(0.5, 40, 120, 2.0), 0.5)
    P(604, air(0.5, 300, 1600), 0.14); P(616, sweep(82, 36, 0.78, 1.5, 0.3) , 0.8); P(616, rumble(0.78, 34, 100, 2.2), 1.1)
    P(LAND, S.impact(), 1.8); P(LAND, sub(40, 0.8), 1.9); P(LAND, ring(54, 1.8), 0.3); P(LAND, S.click(0.06, 400, 3000), 0.9); P(LAND + 3, S.whoosh(0.4, 4000, 300, up=False), 0.45)
    arr = [662 + j * 3.4 for j in range(5)] + [681 + j * 1.15 for j in range(20)] + [706 + j * 0.55 for j in range(51)]
    for a in arr: P(a + 5, S.step(), 0.14 + 0.08 * rng.random(), rng.uniform(-0.7, 0.7))
    for k, f in enumerate((664, 690, 716)): P(f, S.creak(0.5 + 0.12 * k), 0.16 + 0.07 * k, 0.2 * (k - 1)); P(f, sub(58 - 5 * k, 0.3), 0.5 + 0.2 * k); P(f + 4, ring(70 - 6 * k, 0.9), 0.05 + 0.03 * k)
    P(662, rumble(2.5, 40, 170, 1.6), 0.55)
    P(735, sub(46, 0.8), 1.4); P(735, ring(50, 1.5), 0.16)
    for i in range(6): P(742 + 2 * i, S.whoosh(0.7, 500, 4000), 0.12, (-1) ** i * 0.7)
    P(LEADER + 2, sub(60, 0.35), 0.7)
    n = int(F(837 - 790) * SR); P(790, (S.band(rng.standard_normal(n), 36, 105) * 2 + S.band(rng.standard_normal(n), 200, 700) * 0.25) * np.linspace(1, 0, n) ** 1.6 * np.minimum(1, np.arange(n) / (0.5 * SR)), 0.34)
    P(812, S.creak(0.4), 0.07)
    return cut(S.hall(b, 0.24, 2.4), 836, 0.06)

def cut(x, frame, fade=0.02):
    i = int(F(frame) * SR); k = int(fade * SR); x = x.copy(); x[:, i - k:i] *= np.linspace(1, 0, k); x[:, i:] = 0; return x

def main():
    out = ROOT / "public/audio"; out.mkdir(parents=True, exist_ok=True)
    mix = part1() + part2() + part3()
    mix = np.concatenate([mix[:, LEAD:], np.zeros((2, LEAD))], axis=1)
    wav = out / "mix.wav"; g = 0.5 / np.abs(mix).max(); target = -14.0
    for _ in range(3):                                          # loudness first, then the ceiling; repeated until both hold
        total = np.tanh(mix * g / 0.82) * 0.82
        total[:, int(27.93 * SR):] = 0.0
        S.save(wav, total); i, p = S.lufs(wav); g *= 10 ** ((target - i) / 20)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", str(out / "mix.m4a")], check=True)
    print(f"mix: {i:.1f} LUFS integrated, true peak {p:.1f} dBTP; last 2 s: max |x| = {np.abs(total[:, int(28 * SR):]).max():.1f}")
    wav.unlink()

if __name__ == "__main__":
    main()
