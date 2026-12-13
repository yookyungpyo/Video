#!/usr/bin/env python3
"""dying-company — the music, the effects and the subtitle file. Everything is synthesized here (no samples, no outside
music — nothing to license). The pulse is 120 BPM: one beat = 0.5 s = 15 frames; every cue comes from
src/data/timeline.json, the same file the film reads, so sound and motion cannot drift apart.

Run from dying-company/:   python scripts/build_audio.py     (Python 3 + numpy; ffmpeg comes with Remotion)

Writes  public/audio/track.mp4     the finished mix, exactly as long as the film
        audio/bgm.m4a · sfx.m4a    stems
        subtitles.srt

The arrangement:  0–3 s    a low impact on the first frame and a harder one on '망하는'; a drone in D, a slow pulse
                  3–7 s    whispering; the first crack
                  7–12 s   a clock ticks on every beat; it stops while the picture stands still, then a crack
                  12–16 s  the pulse doubles; a cold bell and counting clicks for the chart
                  16–20 s  three falling beeps and a power-down: the battery is empty
                  20–25 s  footsteps on every beat, a crowd that gets louder, cracks one after the other, a long rise
                  25–30 s  everything stops at once. No music: only the building — creaks, cracks, falling pieces
"""
import glob
import json
import os
import shutil
import subprocess
import sys
import tempfile
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000


def find_ffmpeg():
    for pat in ("ffmpeg", "ffmpeg.exe"):
        for h in sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", pat))):
            return h
    return shutil.which("ffmpeg") or sys.exit("ffmpeg not found (run npm install)")


FFMPEG = find_ffmpeg()


def encode(x, path):
    """mono → the same signal on both channels, written as stereo here (letting ffmpeg upmix would cost 3 dB)"""
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        with wave.open(w, "w") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(np.repeat((np.clip(x, -1, 1) * 32767).astype(np.int16), 2).tobytes())
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", w, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-f", "mp4", path], check=True)


def srt(tl):
    fps = tl["fps"]
    ts = lambda f: "%02d:%02d:%02d,%03d" % (f // (3600 * fps), f // (60 * fps) % 60, f // fps % 60, round(f % fps * 1000 / fps))
    clean = lambda s: s.replace("{", "").replace("}", "")
    out, k = [], 0
    for s in tl["scenes"]:
        lines = s["caption"]
        for i, l in enumerate(lines):                          # lines add up on screen, as in the film
            k += 1
            out.append(f"{k}\n{ts(l['at'])} --> {ts(lines[i + 1]['at'] if i + 1 < len(lines) else s['to'])}\n" + "\n".join(clean(x["text"]) for x in lines[: i + 1]) + "\n")
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))


def build():
    tl = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json"), encoding="utf-8"))
    srt(tl)
    FPS = tl["fps"]
    total_s = tl["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(30)
    sc = {s["n"]: s for s in tl["scenes"]}
    t0 = lambda n: sc[n]["from"] / FPS
    ct = lambda n, name: sc[n]["cues"][name] / FPS
    B = 60.0 / tl["bpm"]
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    tt = lambda d: np.arange(int(d * SR)) / SR
    FZ0, FZ1 = (f / FPS for f in tl["freeze"])
    breaks = sorted({st[0] for c in tl["cracks"] for st in c["stages"]})        # the frames on which the screen cracks

    def add(buf, at, sig, g=1.0):
        i0 = int(round(at * SR))
        if i0 < 0:
            sig, i0 = sig[-i0:], 0
        if i0 < len(buf):
            i1 = min(len(buf), i0 + len(sig))
            buf[i0:i1] += g * sig[: i1 - i0]

    noise = lambda d: rng.uniform(-1, 1, max(2, int(d * SR)))

    def band(x, lo, hi):
        X = np.fft.rfft(x)
        f = np.fft.rfftfreq(len(x), 1 / SR)
        X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
        return np.fft.irfft(X, len(x))

    def lane(points):
        ts_, vs = zip(*points)
        return np.interp(T, ts_, vs)

    def room(x, wet=0.3):
        out = x.copy()
        for delay, g in ((0.043, 0.5), (0.079, 0.42), (0.127, 0.34), (0.191, 0.26), (0.283, 0.18), (0.397, 0.12), (0.541, 0.07), (0.713, 0.04)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    # ---- instruments ----------------------------------------------------------------------------------------
    def kick(hard=1.0):
        t = tt(0.42)
        f = 46 + (150 + 60 * hard) * np.exp(-26 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.exp(-(8.5 - 2 * hard) * t)
        c = band(noise(0.02), 1500, 7000)[: int(0.012 * SR)]
        x[: len(c)] += 0.6 * hard * c * np.linspace(1, 0, len(c)) ** 2
        return np.tanh(x * (1.2 + 0.8 * hard)) / 1.3
    def hat(d=0.06, open_=False):
        t = tt(0.3 if open_ else d)
        return band(noise(len(t) / SR), 6500, 15000)[: len(t)] * np.exp(-(9 if open_ else 55) * t) * 1.6
    def bass(m, d=0.22, vel=1.0):                               # round, with overtones (phone speakers)
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.55 * np.sin(2 * np.pi * 2 * f * t) + 0.3 * np.sin(2 * np.pi * 3 * f * t) + 0.16 * np.sin(2 * np.pi * 4 * f * t)
        return np.tanh(x * 1.3) * np.minimum(1, t / 0.005) * np.clip((d - t) / 0.03, 0, 1) * np.exp(-2.5 * t) * vel / 1.6
    def pad(notes, d, bright=0.5):
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.005, 0.0, 0.006):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + m * h + det * 900) / h ** (2.5 - 0.8 * bright) for h in (1, 2, 3, 4, 5))
        a_ = min(0.8, 0.35 * d)
        env = np.minimum(1, t / a_) * np.clip((d - t) / a_, 0, 1)
        return band(out / (3.4 * len(notes)) * env, 140, 1800 + 3200 * bright)
    def bell(m, d=2.0):
        t = tt(d)
        f = hz(m)
        return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-(1.4 + 1.1 * r) * t) for r, a in ((1, 1.0), (2.0, 0.35), (3.01, 0.18), (4.2, 0.08))) * np.minimum(1, t / 0.004) / 1.5
    def click(f=1500):
        t = tt(0.07)
        x = 0.7 * np.sin(2 * np.pi * f * t) * np.exp(-75 * t)
        n_ = band(noise(0.05), 1800, 7000)[: int(0.022 * SR)]
        x[: len(n_)] += 1.1 * n_ * np.linspace(1, 0, len(n_)) ** 2
        return x
    def tick():
        n_ = band(noise(0.05), 2500, 8000)[: int(0.016 * SR)]
        return n_ * np.linspace(1, 0, len(n_)) ** 2
    def air(d=0.5, lo=400, hi=5000):
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.4
    def riser(d=1.3, f0=55.0, f1=150.0, hiss=0.3):
        t = tt(d)
        f = f0 * (f1 / f0) ** (t / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph)) * (t / d) ** 2 + hiss * band(noise(d), 400, 9000)[: len(t)] * (t / d) ** 2.5
        return x * np.clip((d - t) / 0.02, 0, 1) / 1.6
    def boom(depth=1.0):
        t = tt(1.6)
        f = 44 + 70 * np.exp(-14 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.exp(-(3.4 - depth) * t) * np.minimum(1, t / 0.004) / 1.5
    def shock():                                               # the shock wave: a burst of air that falls
        t = tt(0.9)
        n_ = noise(0.9)[: len(t)]
        lo = band(n_, 150, 1200) * np.exp(-5 * t)
        hi = band(n_, 1200, 9000) * np.exp(-11 * t)
        return (lo + 0.8 * hi) * np.minimum(1, t / 0.004) * 1.8
    def glide(d=0.5, f0=440.0, f1=880.0):
        t = tt(d)
        f = f0 * (f1 / f0) ** (t / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.3 * np.sin(2 * ph)) * np.sin(np.pi * t / d) ** 1.2 / 1.4
    def crack(st=1.0, d=0.5):                                  # something hard gives way: a snap, a run of small clicks, a dull knock
        t = tt(d)
        env = np.exp(-95 * t)
        for _ in range(int(6 + 10 * st)):
            tj = 0.012 + rng.uniform() ** 1.6 * (d - 0.1)
            env += (0.25 + 0.6 * rng.uniform()) * (1 - tj / d) * np.where(t >= tj, np.exp(-(170 + 220 * rng.uniform()) * np.maximum(t - tj, 0)), 0)
        hi = band(noise(d), 1700, 9000)[: len(t)] * env * 1.7
        lo = band(noise(d), 70, 420)[: len(t)] * np.exp(-14 * t) * 2.0 + np.sin(2 * np.pi * (72 * t + 2.0 * (1 - np.exp(-30 * t)))) * np.exp(-16 * t) * 0.8
        return hi + st * lo * np.minimum(1, t / 0.002)

    def whisper(d=0.8, lo=1700.0, hi=6500.0):                  # a voice without a voice: breath cut into syllables
        t = tt(d)
        n_ = noise(d)
        x = band(n_, lo, hi)[: len(t)] * 0.8 + band(n_, 500, 1400)[: len(t)] * 0.45
        env = np.zeros(len(t))
        k = max(2, int(d / 0.13))
        for j in range(k):
            c_ = (j + 0.5) * d / k + rng.uniform(-0.02, 0.02)
            env += (0.45 + 0.55 * rng.uniform()) * np.exp(-0.5 * ((t - c_) / (0.03 + 0.02 * rng.uniform())) ** 2)
        return x * env

    def tock(f=2100.0):                                        # the clock
        t = tt(0.09)
        x = np.sin(2 * np.pi * f * t) * np.exp(-85 * t) + 0.4 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-140 * t)
        n_ = band(noise(0.03), 2500, 9000)[: int(0.008 * SR)]
        x[: len(n_)] += 0.9 * n_ * np.linspace(1, 0, len(n_)) ** 2
        return x * 0.8

    def beep(f=880.0, d=0.13):                                 # the battery warning
        t = tt(d)
        x = np.tanh(3 * np.sin(2 * np.pi * f * t)) * 0.6 + 0.3 * np.sin(2 * np.pi * 2 * f * t)
        return band(x * np.minimum(1, t / 0.004) * np.clip((d - t) / 0.02, 0, 1), 300, 5000) * 0.7

    def footstep(v=0.0):
        t = tt(0.2)
        thud = np.sin(2 * np.pi * ((92 + 8 * v) * t + 0.9 * (1 - np.exp(-40 * t)))) * np.exp(-27 * t)
        n_ = noise(0.2)[: len(t)]
        return thud + 0.55 * band(n_, 700, 3500) * np.exp(-70 * t) + 0.14 * band(n_, 2000, 6000) * np.exp(-24 * t) * (t > 0.02)

    def murmur(d):                                             # many angry voices, none of them a word
        t = tt(d)
        out = np.zeros(len(t))
        for v in range(8):
            fc = 320 * 2 ** (rng.uniform() * 2.1)
            x = band(noise(d), fc * 0.75, fc * 1.45)[: len(t)]
            env = np.zeros(len(t))
            c_ = rng.uniform(0, 0.2)
            while c_ < d:
                env += (0.3 + 0.7 * rng.uniform()) * np.exp(-0.5 * ((t - c_) / (0.04 + 0.05 * rng.uniform())) ** 2)
                c_ += 0.14 + 0.16 * rng.uniform()
            out += x * env * (1.2 if v % 3 == 0 else 0.8)
        return out / 2.4

    def creak(d=1.4, r0=13.0, r1=42.0, pitch=1.0):             # the building under load: a train of small knocks through a hollow body
        n = int(d * SR)
        x = np.zeros(n)
        c_ = 0.0
        while c_ < d - 0.03:
            x[int(c_ * SR)] = 0.5 + 0.5 * rng.uniform()
            c_ += (0.8 + 0.4 * rng.uniform()) / (r0 + (r1 - r0) * np.sin(np.pi * c_ / d) ** 1.5)
        g_ = tt(0.035)
        grain = sum(a_ * np.sin(2 * np.pi * f * pitch * g_) * np.exp(-dec * g_) for f, a_, dec in ((180, 1.0, 90), (410, 0.7, 120), (760, 0.45, 160), (1330, 0.2, 220)))
        return np.convolve(x, grain)[:n] * np.sin(np.pi * tt(d)[:n] / d) ** 0.8 * 0.6

    def stone():                                               # a small piece lands
        t = tt(0.1)
        return (np.sin(2 * np.pi * (260 + 900 * rng.uniform()) * t) * np.exp(-75 * t) * 0.6 + band(noise(0.1), 800, 4500)[: len(t)] * np.exp(-110 * t)) * 0.8

    # ---- the arrangement (beat k starts at k × 0.5 s) -------------------------------------------------------
    dr, ba, pd, sfx, end = np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N)
    beat = lambda k: k * B
    K = lambda t: int(round(t / B))
    CUT = t0(7)                                                # here everything stops
    # the drone and the held chords: D, darker and wider from scene to scene
    add(pd, -0.1, pad((38, 50, 57, 62), t0(3) + 0.3, 0.2), 0.8)
    add(pd, t0(3) - 0.2, pad((38, 50, 57, 62, 63), t0(4) - t0(3) + 0.4, 0.3), 0.85)
    add(pd, t0(4) - 0.2, pad((38, 50, 56, 62, 65), t0(5) - t0(4) + 0.4, 0.42), 0.95)
    add(pd, t0(5) - 0.2, pad((37, 49, 56, 61, 63), t0(6) - t0(5) + 0.4, 0.38), 0.95)
    add(pd, t0(6) - 0.2, pad((38, 50, 56, 62, 63, 69), CUT - t0(6) + 0.3, 0.55), 1.05)
    add(pd, t0(6) + 1.0, pad((74, 75, 80), CUT - t0(6) - 1.0, 0.8), 0.5)          # a high cluster that will not resolve
    for k in range(K(0), K(CUT)):
        tb = beat(k)
        n = max(m for m in sc if t0(m) <= tb + 1e-6)
        if FZ0 - 0.02 <= tb < FZ1 - 0.02:
            continue                                           # the freeze: nothing is struck
        root = 37 if n == 5 else 38
        if n <= 2:
            if k % 2 == 0:
                add(dr, tb, kick(0.3), 0.6)
                add(ba, tb, bass(root, 0.7, 0.8), 0.75)
        elif n == 3:
            if k % 2 == 0:
                add(dr, tb, kick(0.35), 0.65)
            add(ba, tb, bass(root, 0.4, 0.8), 0.7)
        elif n in (4, 5):
            add(dr, tb, kick(0.45), 0.7)
            for j in range(2):
                add(ba, tb + j * B / 2, bass(root + (12 if j else 0), 0.21, 0.9), 0.7)
                add(dr, tb + j * B / 2 + B / 4, hat(0.035), 0.1 if n == 4 else 0.14)
        else:
            p_ = (tb - t0(6)) / (CUT - t0(6))
            add(dr, tb, kick(0.55 + 0.3 * p_), 0.8)
            for j in range(4):
                add(ba, tb + j * B / 4, bass(root + (12 if j % 2 else 0) + (1 if j == 3 and k % 4 == 3 else 0), 0.11, 0.95), 0.62 + 0.2 * p_)
                add(dr, tb + j * B / 4, hat(0.03), 0.1 + 0.16 * p_)
    add(sfx, CUT - 2.6, riser(2.6, 48, 210, 0.5), 0.95)        # the long rise into the silence
    # S01 — the low impact, and the harder one on '망하는'
    add(sfx, 0.0, boom(1.0), 0.95)
    add(sfx, 0.0, shock(), 0.2)
    sl = ct(1, "slam")
    add(sfx, sl - 0.2, air(0.24, 300, 4000), 0.3)
    add(sfx, sl, boom(1.5), 1.25)
    add(sfx, sl, shock(), 0.45)
    add(sfx, sl, kick(1.0), 0.9)
    add(sfx, ct(1, "flash"), crack(0.8), 0.6)                  # the light runs along the cracks of the building
    add(sfx, ct(1, "flash2"), crack(0.5, 0.35), 0.4)
    # the cuts
    add(sfx, t0(2) - 0.2, air(0.4, 400, 6000), 0.4)
    add(sfx, t0(2), boom(0.3), 0.5)
    add(sfx, t0(3) - 0.2, air(0.42, 600, 8000), 0.45)          # the whip pan
    add(sfx, t0(4) - 0.12, air(0.3, 300, 3000), 0.35)          # the drop
    add(sfx, t0(4), boom(0.6), 0.7)
    add(sfx, t0(5) - 0.2, air(0.45, 800, 9000), 0.4)           # through the chart
    add(sfx, t0(5), bell(86, 1.6), 0.25)
    add(sfx, t0(6) - 0.3, glide(0.3, 180, 70), 0.3)            # the light is gone
    add(sfx, t0(6), boom(0.4), 0.55)
    # S02 — whispering behind a back
    wh = ct(2, "whisper")
    c_, i = wh, 0
    while c_ < t0(3) - 0.5:
        d_ = 0.5 + 0.5 * rng.uniform()
        add(sfx, c_, whisper(d_, *((1700, 6500) if i % 2 == 0 else (2400, 8000))), 0.34 + 0.05 * (i % 3))
        c_ += d_ * (0.55 + 0.3 * rng.uniform())
        i += 1
    add(sfx, ct(2, "pan") - 0.1, air((sc[2]["cues"]["panEnd"] - sc[2]["cues"]["pan"]) / FPS, 250, 2500), 0.22)
    # the cracks on the screen: every one is heard, and they get heavier
    for f in breaks:
        st = 0.55 + 0.6 * f / sc[6]["to"]
        add(sfx, f / FPS, crack(st, 0.4 + 0.2 * st), 0.5 + 0.3 * st)
    # S03 — the clock; it stops while the picture stands still
    for i, k in enumerate(range(K(t0(3)), K(t0(4)))):
        if FZ0 - 0.02 <= beat(k) < FZ1 + 0.02:
            continue
        add(sfx, beat(k), tock(2100 if i % 2 == 0 else 1650), 0.9)
    add(sfx, FZ0, click(700), 0.3)                             # the stop
    add(sfx, FZ1, boom(0.5), 0.6)                              # and on
    # S04 — the chart: counting clicks, a cold bell
    add(sfx, ct(4, "rise") - 0.05, glide((sc[4]["cues"]["riseEnd"] - sc[4]["cues"]["rise"]) / FPS, 160, 520), 0.16)
    gl = ct(4, "glow")
    for i in range(6):
        add(sfx, gl - 0.3 + i * 0.05, click(1100 + 260 * i), 0.3)
    add(sfx, gl, bell(89, 2.0), 0.36)
    add(sfx, gl + 0.07, bell(96, 1.6), 0.2)
    # S05 — the battery: three falling beeps, then it is empty
    for i in range(3):
        td = (sc[5]["cues"]["drain"] + i * sc[5]["cues"]["drainStep"]) / FPS
        add(sfx, td, beep((880, 698, 554)[i]), 0.42)
        add(sfx, td + 0.15, beep((698, 554, 440)[i], 0.1), 0.3)
    add(sfx, t0(6) - 0.5, glide(0.5, 420, 70), 0.34)
    add(sfx, ct(5, "tilt"), glide((sc[5]["cues"]["tiltEnd"] - sc[5]["cues"]["tilt"]) / FPS, 420, 150), 0.14)
    # S06 — footsteps; the ones who stay get louder
    for i, f in enumerate(range(sc[6]["cues"]["step"], sc[6]["to"] - 6, sc[6]["cues"]["stepEvery"])):
        add(sfx, f / FPS, footstep(i % 2), 0.85)
    d6 = CUT - t0(6)
    add(sfx, t0(6), murmur(d6) * (0.12 + 0.88 * (tt(d6) / d6) ** 1.6), 0.95)
    add(sfx, t0(6), band(noise(d6), 40, 160)[: int(d6 * SR)] * (tt(d6) / d6) ** 2, 1.1)      # a rumble under it
    # S07 — only the building
    i7 = int(round(CUT * SR))
    s7 = sc[7]
    add(end, CUT + 0.45, creak(1.6, 10, 30, 0.8), 0.6)         # after almost half a second of nothing
    add(end, s7["cues"]["in"] / FPS + 0.3, crack(0.5, 0.4), 0.3)
    for i in range(5):                                         # a window goes dark: something small gives
        tl_ = (s7["cues"]["lights"] + i * s7["cues"]["lightStep"]) / FPS
        add(end, tl_, crack(0.35 + 0.08 * i, 0.3), 0.3 + 0.03 * i)
    add(end, s7["caption"][1]["at"] / FPS, crack(1.0, 0.6), 0.5)               # '갑자기'
    add(end, s7["caption"][1]["at"] / FPS + 0.25, creak(1.8, 9, 26, 0.7), 0.6)
    add(end, s7["cues"]["hold"] / FPS, creak(1.3, 8, 20, 0.6), 0.5)
    c_ = CUT + 0.7
    while c_ < total_s - 0.9:                                  # pieces keep landing
        add(end, c_, stone(), 0.12 + 0.2 * rng.uniform())
        c_ += 0.18 + 0.7 * rng.uniform()
    # levels: the tension rises scene by scene
    L = lane([(0, 0.58), (t0(2), 0.62), (t0(3), 0.7), (FZ0 - 0.03, 0.74), (FZ0 + 0.03, 0.2), (FZ1 - 0.03, 0.2), (FZ1 + 0.03, 0.8), (t0(4), 0.82), (t0(5), 0.9), (t0(6), 0.98), (CUT, 1.2), (total_s + 1, 1.2)])
    music = (0.95 * dr + 0.8 * ba + 0.6 * room(pd, 0.36)) * L
    fx = 0.62 * room(sfx, 0.3)
    stop = np.ones(N)                                          # 25 s: music and every sound before it end within 6 ms
    stop[i7 - int(0.006 * SR):i7] = np.linspace(1, 0, int(0.006 * SR))
    stop[i7:] = 0
    music, fx = music * stop, fx * stop
    tail = room(room(end, 0.45), 0.3) * 0.62
    fx = fx + tail
    mix = music + fx
    CEIL = 0.92
    out = CEIL * np.tanh(mix * 1.0 / CEIL)
    g_ = np.abs(out) / np.maximum(np.abs(mix), 1e-9)
    music, fx = music * g_, fx * g_
    scale_ = 0.66 / np.abs(out).max()                          # AAC overshoots on the cracks and hits: leave room
    out, music, fx = out * scale_, music * scale_, fx * scale_
    i1 = int(round(total_s * SR))
    fl_ = int(0.5 * SR)
    for x_ in (out, music, fx):
        x_[i1 - fl_:i1] *= np.linspace(1, 0, fl_) ** 1.3
        x_[i1:] = 0
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio"), exist_ok=True)
    encode(out[: i1 + 900], os.path.join(ROOT, "public", "audio", "track.mp4"))
    encode(music[: i1 + 900], os.path.join(ROOT, "audio", "bgm.m4a"))
    encode(fx[: i1 + 900], os.path.join(ROOT, "audio", "sfx.m4a"))
    db = lambda x_: 20 * np.log10(np.sqrt(np.mean(x_ ** 2)) + 1e-9) if len(x_) else -99.0
    print("level scene by scene (RMS dB):   mix   music   effects")
    for n, s in sc.items():
        i, j = int(s["from"] / FPS * SR), int(s["to"] / FPS * SR)
        print(f"  S{n:02d}  {s['from']:4d}–{s['to']:4d}   {db(out[i:j]):6.1f}  {db(music[i:j]):6.1f}  {db(fx[i:j]):6.1f}")
    print(f"freeze {db(out[int(FZ0 * SR) + 2400:int(FZ1 * SR)]):.1f} dB   first 0.4 s after the cut {db(out[i7:i7 + int(0.4 * SR)]):.1f} dB   music after the cut {db(music[i7:]):.1f} dB")
    print(f"first 0.3 s: {db(out[: int(0.3 * SR)]):.1f} dB   peak {np.abs(out).max():.2f}   total {tl['totalFrames']} frames = {total_s:.2f}s")


if __name__ == "__main__":
    build()
