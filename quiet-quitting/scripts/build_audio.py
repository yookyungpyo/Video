#!/usr/bin/env python3
"""Synthesise the two independent sound tracks of the film (nothing is downloaded — every sound is made here).

    python scripts/build_audio.py          (numpy; ffmpeg comes with Remotion)

    assets/audio/bgm.m4a   music: electronic pulse → thinning rhythm → warm "all is well" pad → silence → drone → riser → tail
    assets/audio/sfx.m4a   effects: whooshes on camera moves, cut ticks, the bass hit of the reversal, cracks, debris,
                           rumble, shockwave, impacts, the last low hit
    assets/audio/*.wav     the same, uncompressed (replace these or the .m4a files to change the sound)

Both tracks are exactly as long as the film and are mixed by Remotion (src/Film.tsx); each can be switched off
(props `bgm` / `sfx`, see README).  All times come from src/config/timeline.json (scene starts and the `cues`).
"""
import glob
import json
import os
import shutil
import subprocess
import sys
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000


def find_ffmpeg():
    for pat in ("ffmpeg", "ffmpeg.exe"):
        for h in sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", pat))):
            return h
    return shutil.which("ffmpeg") or sys.exit("ffmpeg not found (run npm install)")


def write(x, name):
    """stereo float [-1, 1] (N, 2) → wav + m4a"""
    out = os.path.join(ROOT, "assets", "audio")
    os.makedirs(out, exist_ok=True)
    w = os.path.join(out, name + ".wav")
    with wave.open(w, "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run([find_ffmpeg(), "-loglevel", "error", "-y", "-i", w, "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-f", "mp4", os.path.join(out, name + ".m4a")], check=True)


def build():
    tl = json.load(open(os.path.join(ROOT, "src", "config", "timeline.json"), encoding="utf-8"))
    S = {s["n"]: s for s in tl["scenes"]}
    C = tl["cues"]
    total = tl["scenes"][-1]["to"]
    N = int(round(total * SR))
    T = np.arange(N) / SR
    rng = np.random.default_rng(71)
    B = 0.5                                             # 120 bpm
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    tt = lambda d: np.arange(int(d * SR)) / SR
    noise = lambda d: rng.uniform(-1, 1, max(2, int(d * SR)))

    def add(buf, at, sig, g=1.0, pan=0.0):
        """mono sig into the stereo buffer; pan −1 (left) … +1 (right)"""
        i0 = int(round(at * SR))
        if i0 < 0:
            sig, i0 = sig[-i0:], 0
        if i0 >= len(buf):
            return
        i1 = min(len(buf), i0 + len(sig))
        l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        buf[i0:i1, 0] += g * l * 1.414 * sig[: i1 - i0]
        buf[i0:i1, 1] += g * r * 1.414 * sig[: i1 - i0]

    def band(x, lo, hi, order=4):
        X = np.fft.rfft(x)
        f = np.fft.rfftfreq(len(x), 1 / SR)
        X *= 1 / (1 + (lo / np.maximum(f, 1)) ** order) / (1 + (f / hi) ** order)
        return np.fft.irfft(X, len(x))

    def lane(points):
        ts_, vs = zip(*points)
        return np.interp(T, ts_, vs)

    def room(x, wet=0.3, long=False):
        out = x.copy()
        taps = ((0.043, 0.5), (0.079, 0.42), (0.127, 0.34), (0.191, 0.26), (0.283, 0.18), (0.397, 0.12), (0.541, 0.07), (0.713, 0.04))
        if long:
            taps += ((0.93, 0.05), (1.21, 0.035), (1.57, 0.025), (2.03, 0.015))
        for delay, g in taps:
            i = int(delay * SR)
            if i < len(x):
                out[i:] += wet * g * x[:-i]
        return out

    # ---- instruments ----------------------------------------------------------------------------------------
    def kick(hard=1.0, d=0.42):
        t = tt(d)
        f = 46 + (150 + 60 * hard) * np.exp(-26 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.exp(-(8.5 - 2 * hard) * t)
        c = band(noise(0.02), 1500, 7000)[: int(0.012 * SR)]
        x[: len(c)] += 0.6 * hard * c * np.linspace(1, 0, len(c)) ** 2
        return np.tanh(x * (1.2 + 0.8 * hard)) / 1.3

    def hat(d=0.05):
        t = tt(d)
        return band(noise(len(t) / SR), 6500, 15000)[: len(t)] * np.exp(-60 * t) * 1.6

    def rim():
        t = tt(0.09)
        return (np.sin(2 * np.pi * 1750 * t) * 0.6 + band(noise(0.09), 2500, 9000)[: len(t)] * 0.7) * np.exp(-75 * t)

    def pulse(m, d=0.12, bright=0.6, vel=1.0):         # the short synth note of the opening
        t = tt(d)
        f = hz(m)
        x = sum(np.sin(2 * np.pi * f * k * t) / k * (bright ** (k - 1)) for k in range(1, 7))
        return np.tanh(x * 1.2) * np.minimum(1, t / 0.003) * np.exp(-(14 + 10 * (1 - bright)) * t) * vel / 1.4

    def bass(m, d=0.24, vel=1.0):
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.55 * np.sin(2 * np.pi * 2 * f * t) + 0.3 * np.sin(2 * np.pi * 3 * f * t) + 0.16 * np.sin(2 * np.pi * 4 * f * t)
        return np.tanh(x * 1.3) * np.minimum(1, t / 0.005) * np.clip((d - t) / 0.03, 0, 1) * np.exp(-3.5 * t) * vel / 1.6

    def pad(notes, d, bright=0.35, attack=0.5, release=0.8, drift=0.4):
        t = tt(d)
        x = np.zeros(len(t))
        for i, m in enumerate(notes):
            f = hz(m)
            for det in (-0.06, 0.05):
                ph = 2 * np.pi * (f * 2 ** (det / 12)) * t + i * 1.3 + det * 40
                x += np.sin(ph) + bright * 0.5 * np.sin(2 * ph) + bright * 0.25 * np.sin(3 * ph)
        x *= (1 + drift * 0.15 * np.sin(2 * np.pi * 0.23 * t)) / (len(notes) * 2.2)
        return x * np.minimum(1, t / attack) * np.clip((d - t) / release, 0, 1)

    def drone(m, d, grit=0.5, wob=0.13):
        t = tt(d)
        f = hz(m)
        x = sum(np.sin(2 * np.pi * f * k * t * (1 + 0.002 * np.sin(2 * np.pi * wob * t + k))) / k ** (1.6 - grit * 0.6) for k in range(1, 9))
        x += 0.5 * np.sin(2 * np.pi * f * 0.5 * t)
        return np.tanh(x * 0.9) / 1.6

    def whoosh(d=0.6, lo=300, hi=5000, peak=0.6, rise=True):
        """filtered noise that swells and falls; peak = where the swell tops (0–1)"""
        t = tt(d)
        n_ = noise(d)[: len(t)]
        k = t / d
        env = np.where(k < peak, (k / peak) ** 2.2, ((1 - k) / (1 - peak)) ** 1.6)
        a = band(n_, lo, lo * 3) * (1 - k if rise else k) + band(n_, hi / 3, hi) * (k if rise else 1 - k)
        return a * env * 2.2

    def boom(d=1.6, f0=38, hard=1.0):
        t = tt(d)
        f = f0 + 70 * hard * np.exp(-18 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph) + 0.12 * np.sin(4 * ph)) * np.exp(-2.6 * t / (d / 1.6))
        thud = band(noise(0.12), 60, 900)[: int(0.1 * SR)]
        x[: len(thud)] += 1.3 * hard * thud * np.linspace(1, 0, len(thud)) ** 2
        return np.tanh(x * (1.5 + hard)) / 1.25

    def crack(d=0.5, sharp=1.0):
        """concrete giving way: a snap, then a run of small dry clicks"""
        t = tt(d)
        x = np.zeros(len(t))
        snap = band(noise(0.06), 900, 9000)[: int(0.05 * SR)]
        x[: len(snap)] += 1.4 * sharp * snap * np.exp(-90 * tt(0.05)[: len(snap)])
        n_clicks = int(26 * d * (0.6 + sharp))
        for at in np.sort(rng.uniform(0.02, d * 0.9, n_clicks)):
            L = int(rng.uniform(0.002, 0.012) * SR)
            c = band(noise(0.03), rng.uniform(500, 2500), rng.uniform(4000, 11000))[:L] * np.linspace(1, 0, L) ** 2
            i = int(at * SR)
            x[i:i + L] += c[: len(x[i:i + L])] * rng.uniform(0.3, 1.0) * (1 - at / d) ** 0.7
        low = band(noise(d), 70, 380)[: len(t)] * np.exp(-7 * t)
        return x + 0.8 * low

    def rubble(d=1.2, dense=1.0):
        t = tt(d)
        x = np.zeros(len(t))
        for at in np.sort(rng.uniform(0, d * 0.85, int(22 * d * dense))):
            L = int(rng.uniform(0.01, 0.05) * SR)
            f0 = rng.uniform(140, 900)
            c = band(noise(0.08), f0, f0 * 5)[:L] * np.exp(-np.linspace(0, 6, L))
            i = int(at * SR)
            x[i:i + L] += c[: len(x[i:i + L])] * rng.uniform(0.25, 0.9)
        return x

    def rumble(d, lo=28, hi=110):
        return band(noise(d + 0.1), lo, hi, 6)[: int(d * SR)] * 6.0

    def tick():
        t = tt(0.03)
        return (band(noise(0.03), 2500, 12000)[: len(t)] * 0.8 + np.sin(2 * np.pi * 2300 * t) * 0.5) * np.exp(-160 * t)

    # ========================================================================================================
    bgm = np.zeros((N, 2))
    sfx = np.zeros((N, 2))
    t1, t2, t3, t4, t5, t6, t7, t8, t9, t10 = (S[n]["from"] for n in range(1, 11))

    # ---- MUSIC ----------------------------------------------------------------------------------------------
    # A (scenes 1–3): a confident corporate pulse — D minor, 120 bpm
    mono = np.zeros(N)
    arp = [62, 69, 65, 72, 62, 69, 67, 74]
    roots = [38, 38, 34, 36]                                 # D  D  Bb  C  (one bar each)
    energy = lane([(0, 0.85), (0.4, 1), (t4, 1), (t4 + 0.9, 0.55), (t4 + 1.8, 0.3), (C["freeze4"], 0.12), (C["freeze4"] + 0.01, 0), (total, 0)])
    perc = lane([(0, 1), (t4 - 0.05, 1), (t4, 0.5), (t4 + 0.9, 0.2), (t4 + 1.7, 0), (total, 0)])
    step = B / 4
    for i in range(int((C["freeze4"] - 0.0) / step)):
        at = i * step
        e, p = energy[int(at * SR)], perc[int(at * SR)]
        bar = int(at / (4 * B))
        if i % 2 == 0:
            add_m = pulse(arp[(i // 2) % 8] + (12 if (i // 2) % 16 >= 12 else 0), 0.16, 0.45 + 0.3 * e, 0.42 * e)
            mono[int(at * SR): int(at * SR) + len(add_m)] += add_m[: N - int(at * SR)]
        if i % 4 in (0, 3) or (i % 16 == 10):
            b_ = bass(roots[bar % 4], 0.2, 0.75 * e)
            mono[int(at * SR): int(at * SR) + len(b_)] += b_[: N - int(at * SR)]
        if i % 4 == 0 and p > 0.02:
            add(bgm, at, kick(0.55), 0.62 * p)
        if i % 4 == 2 and p > 0.02:
            add(bgm, at, hat(), 0.16 * p, pan=0.3)
        if i % 8 == 4 and p > 0.3:
            add(bgm, at, rim(), 0.3 * p, pan=-0.25)
        if i % 2 == 1 and p > 0.5:
            add(bgm, at, hat(0.03), 0.07 * p, pan=-0.3)
    mono = room(mono, 0.22)
    # the rhythm drains away through scene 4 (a low-pass closing): done by cross-fading to a filtered copy
    dull = band(mono, 20, 700)
    k = lane([(0, 0), (t4, 0), (t4 + 2.2, 1), (total, 1)])
    mono = mono * (1 - k) + dull * k * 1.2
    add(bgm, 0, mono, 0.9)
    air = pad([62, 69, 74, 77], t4 + 0.6, 0.3, 0.05, 1.2) * lane([(0, 0.5), (t4 - 2, 0.6), (t4 + 0.6, 0), (total, 0)])[: int((t4 + 0.6) * SR)]
    add(bgm, 0, room(air, 0.4), 0.4)

    # B (scene 4): a low drone creeps in under the thinning rhythm
    dr = drone(26, t5 - t4 + 0.4, 0.3) * np.interp(tt(t5 - t4 + 0.4), [0, 1.2, C["freeze4"] - t4, t5 - t4, t5 - t4 + 0.4], [0, 0.35, 0.8, 0.5, 0])
    add(bgm, t4, band(dr, 30, 420), 0.55)

    # C (scene 5): everything is fine — a warm major pad, a soft pulse far away
    L5 = t6 - t5
    warm = pad([53, 57, 60, 65, 69], L5 + 0.05, 0.3, 0.9, 0.06) + 0.5 * pad([41, 48], L5 + 0.05, 0.2, 1.2, 0.06)
    add(bgm, t5, room(warm, 0.35), 0.62)
    for i in range(int(L5 / B)):
        add(bgm, t5 + i * B, pulse([65, 69, 72, 69][i % 4] + 12, 0.3, 0.3, 0.16), 1.0, pan=0.4 * (-1) ** i)
    # scene 6, before the hit: one thin held tone, then nothing at all
    hold = np.sin(2 * np.pi * hz(86) * tt(C["silence"] - t6)) * np.interp(tt(C["silence"] - t6), [0, 0.03, C["silence"] - t6 - 0.06, C["silence"] - t6], [0, 1, 0.7, 0]) * 0.05
    add(bgm, t6, hold, 1.0)

    # D (from the hit): dark drone, a slow pulse like a heart, rising pressure
    L = t9 - C["hit"]
    td = tt(L)
    d1 = band(drone(26, L, 0.75), 28, 900) * np.interp(td, [0, 0.4, 2, L - 3, L], [0, 0.5, 0.7, 0.95, 1.0])
    d2 = band(drone(32, L, 0.8, 0.31), 60, 1400) * np.interp(td, [0, t7 - C["hit"], t8 - C["hit"], L], [0, 0.1, 0.4, 0.75])     # the tritone
    hi = pad([86, 87, 93], L, 0.2, 2.5, 0.3) * np.interp(td, [0, 2, L], [0, 0.18, 0.5])
    add(bgm, C["hit"], d1, 0.62)
    add(bgm, C["hit"], d2, 0.33, pan=-0.2)
    add(bgm, C["hit"], room(hi, 0.4), 0.22, pan=0.25)
    for i in range(int((t9 - t7) / 1.0)):
        at = t7 + i * 1.0
        g = 0.4 + 0.5 * i / max(1, (t9 - t7))
        add(bgm, at, kick(0.25, 0.5), 0.55 * g)
        add(bgm, at + 0.28, kick(0.15, 0.4), 0.38 * g)
    # the riser into scene 9
    Lr = t9 - C["riser"]
    tr = tt(Lr)
    kr = tr / Lr
    ph = 2 * np.pi * np.cumsum(hz(50) * 2 ** (kr * 1.6)) / SR
    ris = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3.01 * ph)) * kr ** 2 * 0.35 + band(noise(Lr), 800, 9000)[: len(tr)] * kr ** 3 * 1.3
    add(bgm, C["riser"], ris, 0.7)

    # E (scene 9): after the impact — cold, wide, almost empty
    L9 = t10 - t9
    cold = pad([50, 57, 64, 69, 76], L9 + 0.3, 0.25, 0.3, 0.3)
    add(bgm, t9, room(cold, 0.45, True), 0.5)
    add(bgm, t9, band(drone(26, L9, 0.6), 28, 500) * np.interp(tt(L9), [0, 0.2, L9 - 0.3, L9], [0, 0.8, 0.9, 0.6]), 0.55)
    for i in range(int(L9 / 1.0)):
        add(bgm, t9 + 0.5 + i * 1.0, kick(0.25, 0.5), 0.5)
        add(bgm, t9 + 0.78 + i * 1.0, kick(0.15, 0.4), 0.34)

    # F (scene 10): swell to the last line, then only the tail
    Lf = C["last"] - t10
    sw = band(drone(26, Lf, 0.8), 28, 1100) * np.interp(tt(Lf), [0, 0.3, Lf], [0.6, 0.7, 1.0]) + pad([62, 65, 69, 76], Lf, 0.4, 0.4, 0.05) * np.interp(tt(Lf), [0, Lf], [0.3, 1.0])
    add(bgm, t10, sw, 0.6)
    tail = pad([38, 50, 57, 62, 65], total - C["last"], 0.2, 0.02, 3.2) * np.exp(-0.75 * tt(total - C["last"]))
    add(bgm, C["last"], room(tail, 0.5, True), 0.6)

    # ---- EFFECTS --------------------------------------------------------------------------------------------
    # scene 1: crane up, portal into the window
    add(sfx, 0.12, whoosh(1.0, 180, 3800, 0.45), 0.62, pan=-0.2)
    add(sfx, C["portal"] - 0.25, whoosh(0.75, 250, 8000, 0.78), 0.85)
    add(sfx, t2 - 0.02, boom(0.7, 52, 0.5), 0.5)
    # scene 2: the dolly, its hard stop, the pillar wipe
    add(sfx, t2 + 0.1, whoosh(1.6, 200, 2600, 0.3, False), 0.34, pan=0.3)
    add(sfx, C["stop2"], tick(), 0.5)
    add(sfx, C["stop2"], boom(0.35, 70, 0.3), 0.3)
    add(sfx, t3 - 0.4, whoosh(0.55, 150, 2500, 0.7), 0.72, pan=0.35)
    # scene 3: push-in, whip pan
    add(sfx, t3 + 0.02, whoosh(0.7, 250, 4500, 0.25, False), 0.48)
    add(sfx, t4 - 0.3, whoosh(0.5, 500, 9000, 0.6), 0.8, pan=-0.3)
    # scene 4: three cuts, each heavier and slower; then everything stops
    for i, at in enumerate(C["faces4"]):
        add(sfx, at, tick(), 0.55)
        add(sfx, at, boom(0.5, 60 - 6 * i, 0.35), 0.3 + 0.08 * i)
    add(sfx, C["freeze4"], boom(1.4, 40, 0.55), 0.62)
    # scene 5: nothing — the advert is perfect
    # scene 6: freeze, rewind, 0.3 s of nothing, the hit; then the lights go out one after the other
    add(sfx, C["freeze6"], tick(), 0.6)
    rw = whoosh(C["silence"] - C["freeze6"] - 0.04, 400, 7000, 0.85)[::-1]
    add(sfx, C["freeze6"] + 0.03, rw, 0.42)
    big = boom(2.6, 32, 1.0)
    add(sfx, C["hit"], room(big, 0.25), 1.0)
    add(sfx, C["hit"], band(noise(0.5), 60, 2500)[: int(0.4 * SR)] * np.exp(-9 * tt(0.4)), 0.6)
    for i, at in enumerate(C["lights6"]):
        add(sfx, at, boom(0.5, 75 - 8 * i, 0.25), 0.36, pan=(-0.5, 0.4, -0.1, 0.5)[i % 4])
        add(sfx, at, tick(), 0.25, pan=(-0.5, 0.4, -0.1, 0.5)[i % 4])
    # scene 7: out of the office, down the wall, through the ground; the first cracks
    add(sfx, t7 - 0.12, whoosh(0.8, 300, 7000, 0.2, False), 0.6)
    add(sfx, C["descend"], whoosh(C["ground"] - C["descend"] + 0.5, 90, 1500, 0.75), 0.5)
    add(sfx, C["ground"], boom(1.2, 36, 0.6), 0.6)
    add(sfx, C["ground"], rubble(0.9, 0.7), 0.22)
    Lq = t9 - C["ground"]
    add(sfx, C["ground"], rumble(Lq) * np.interp(tt(Lq), [0, 0.6, t8 - C["ground"], C["shock"] - C["ground"], C["shock"] - C["ground"] + 0.5, Lq - 0.2, Lq], [0, 0.25, 0.4, 0.65, 1.0, 0.6, 0]), 0.42)
    for i, at in enumerate(C["cracks7"]):
        add(sfx, at, crack(0.6 + 0.15 * i, 0.7 + 0.15 * i), 0.4 + 0.07 * i, pan=(-0.2, 0.3, 0.0)[i % 3])
        add(sfx, at + 0.25, rubble(0.7, 0.5), 0.2, pan=(0.3, -0.3, 0.1)[i % 3])
    # scene 8: into the crack; it tears open in every direction; shockwave
    add(sfx, t8 - 0.3, whoosh(0.6, 200, 6000, 0.55), 0.6)
    add(sfx, t8, boom(1.3, 40, 0.8), 0.72)
    for i, at in enumerate(C["cracks8"]):
        add(sfx, at, crack(0.75, 1.0), 0.5, pan=(-0.4, 0.4, -0.1, 0.25)[i % 4])
        add(sfx, at + 0.2, rubble(1.0, 0.9), 0.26, pan=(0.4, -0.4, 0.2, -0.2)[i % 4])
    add(sfx, C["shock"], room(boom(2.4, 30, 1.0), 0.3), 0.95)
    add(sfx, C["shock"], whoosh(1.1, 120, 5000, 0.08, False), 0.5)
    add(sfx, C["shock"] + 0.3, rubble(2.2, 1.2), 0.34)
    # scene 9: the pull-back lands on the whole picture
    add(sfx, t9 - 0.25, whoosh(0.9, 250, 6500, 0.3, False), 0.55)
    add(sfx, t9, room(boom(2.8, 30, 1.0), 0.3, True), 1.0)
    add(sfx, t9 + 0.1, rubble(1.4, 0.6), 0.2)
    add(sfx, C["title9"], boom(0.9, 50, 0.4), 0.4)
    # scene 10: the zoom-out, the red flare, the last line
    add(sfx, t10 - 0.2, whoosh(1.1, 200, 6000, 0.22, False), 0.55)
    add(sfx, t10, room(boom(2.2, 34, 0.9), 0.3), 0.85)
    add(sfx, C["flare10"], crack(0.9, 1.1), 0.42)
    add(sfx, C["flare10"] + 0.1, rubble(1.6, 0.8), 0.24)
    for at, g in ((C["end1"], 0.3), (C["end2"], 0.5)):
        add(sfx, at, boom(0.8, 46, 0.4), g)
    last = room(boom(4.0, 27, 1.0), 0.4, True)
    add(sfx, C["last"], last, 1.0)
    add(sfx, C["last"], band(noise(0.6), 50, 1800)[: int(0.5 * SR)] * np.exp(-8 * tt(0.5)), 0.5)

    # ---- silence where the film is silent, levels, fades ------------------------------------------------------
    gate = lane([(0, 1), (C["silence"] - 0.02, 1), (C["silence"], 0), (C["hit"] - 0.004, 0), (C["hit"], 1), (total, 1)])
    bgm *= gate[:, None]
    sfx *= gate[:, None]
    bgm[:, 0], bgm[:, 1] = band(bgm[:, 0], 24, 17000), band(bgm[:, 1], 24, 17000)
    sfx[:, 0], sfx[:, 1] = band(sfx[:, 0], 22, 17000), band(sfx[:, 1], 22, 17000)
    fade = lane([(0, 0), (0.03, 1), (total - 1.6, 1), (total - 0.05, 0), (total, 0)])
    bgm *= (fade * gate)[:, None]          # the gate once more: the filter above smears a little sound into the silence
    sfx *= (fade * gate)[:, None]
    # levels: fixed gains, then a soft ceiling so the two tracks together never clip
    bgm *= 0.62 / max(1e-9, np.percentile(np.abs(bgm), 99.9))
    sfx *= 0.8 / max(1e-9, np.abs(sfx).max())
    soft = lambda x: np.tanh(x * 1.15) / np.tanh(1.15)
    bgm, sfx = soft(bgm) * 0.56, soft(sfx) * 0.72
    write(bgm, "bgm")
    write(sfx, "sfx")
    mixp = np.abs(bgm + sfx).max()
    rms = lambda x, a, b: 20 * np.log10(max(1e-9, np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean())))
    print(f"length {total:.2f} s   peak bgm {np.abs(bgm).max():.2f}  sfx {np.abs(sfx).max():.2f}  mix {mixp:.2f}")
    for n in range(1, 11):
        a, b = S[n]["from"], S[n]["to"]
        print(f"  scene {n:2d}  bgm {rms(bgm, a, b):6.1f} dB   sfx {rms(sfx, a, b):6.1f} dB")
    print(f"  silence {C['silence']:.2f}–{C['hit']:.2f} s: mix {rms(bgm + sfx, C['silence'] + 0.01, C['hit'] - 0.01):6.1f} dB")


if __name__ == "__main__":
    build()
