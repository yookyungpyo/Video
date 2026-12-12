#!/usr/bin/env python3
"""2027 — Quietly, Fearlessly: the sound track. Everything is synthesized here (no samples, no outside music —
nothing to license). 120 bpm: a beat is 0.5 s = 30 frames at 60 fps; every event below sits on a frame of the film.

Run from quietly-fearlessly-2027/:   python scripts/build_audio.py      (Python 3 + numpy; ffmpeg comes with Remotion)
Writes  public/audio/track.mp4     the mix, stereo, exactly 22 s
        audio/stems/*.m4a          the five sections on their own (arrival+loud · calm · quiet · drop · ending)

The arc   0.0  sub bass and a heartbeat, a hairline of light        9.0  one tick per step; kick, bass, hats, chords
          0.5  the slit opens · 1.0 the 6 becomes a 7 (impact)            are added word by word (KEEP · PROMISES · MYSELF)
          2.4  the charge → 3.0  LOUD: stabs on every eighth       13.0  everything stops — almost silence, QUIETLY
          4.0  hard stop: silence, then one calm note              15.5  the drop: FEARLESSLY — the loudest moment
          6.0  through the tunnel: one pass on every eighth        18.0  the light converges; 2027, a major chord,
          7.5  the camera stops, the layers fall away                    a long reverberation
Sections are cut hard where the picture stops hard (4.0 s, 13.0 s): the reverberation is cut with them.
"""
import glob
import os
import shutil
import subprocess
import sys
import tempfile
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, FPS, TOTAL = 48000, 60, 22.0
N = int(TOTAL * SR)
rng = np.random.default_rng(2027)


def find_ffmpeg():
    for pat in ("ffmpeg", "ffmpeg.exe"):
        for h in sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", pat))):
            return h
    return shutil.which("ffmpeg") or sys.exit("ffmpeg not found (run npm install)")


FFMPEG = find_ffmpeg()
F = lambda frame: frame / FPS                                  # frame of the film → seconds
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR


def noise(d):
    return rng.uniform(-1, 1, max(2, int(d * SR)))


def band(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(X, len(x))


def add(buf, at, sig, g=1.0):
    i0 = int(round(at * SR))
    if i0 < 0:
        sig, i0 = sig[-i0:], 0
    if i0 < len(buf):
        i1 = min(len(buf), i0 + len(sig))
        buf[i0:i1] += g * sig[: i1 - i0]


# ---- instruments ------------------------------------------------------------------------------------------------
def sub(d, f=36.7, rise=0.6):                                  # the floor: a sub bass with overtones a phone can play
    t = tt(d)
    x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2 * f * t) + 0.3 * np.sin(2 * np.pi * 3 * f * t + 0.4) + 0.16 * np.sin(2 * np.pi * 4 * f * t)
    return x * np.minimum(1, t / rise) * np.clip((d - t) / 0.15, 0, 1) * (0.9 + 0.1 * np.sin(2 * np.pi * 0.7 * t)) / 1.8


def thump(f0=52.0, drop=50.0, decay=13.0, d=0.35):             # heartbeat / soft kick
    t = tt(d)
    f = f0 + drop * np.exp(-30 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.exp(-decay * t) * np.minimum(1, t / 0.003) / 1.4


def kick(vel=1.0):
    t = tt(0.4)
    f = 48 + 150 * np.exp(-38 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.35 * np.sin(2 * ph)) * np.exp(-9 * t)
    c = band(noise(0.02), 1500, 7000)[: int(0.012 * SR)]
    x[: len(c)] += 0.5 * c * np.linspace(1, 0, len(c)) ** 2
    return x * vel


def impact(d=1.6, f0=120.0, f1=34.0, body=1.0, crack=1.0):     # a hit with weight: falling sub, a crack, a dark tail
    t = tt(d)
    f = f1 + (f0 - f1) * np.exp(-7 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = body * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.exp(-2.6 * t)
    c = band(noise(0.25), 200, 9000)
    x[: len(c)] += crack * 0.9 * c * np.exp(-28 * tt(0.25)[: len(c)])
    tail = band(noise(d), 60, 900)[: len(t)] * np.exp(-3.5 * t)
    return (x + 0.5 * tail) * np.minimum(1, t / 0.002) / 1.7


def whoosh(d=0.6, lo=300, hi=5000, peak=0.6, tilt=0.0):        # air that passes: band of noise that swells and goes
    t = tt(d)
    env = np.where(t < peak * d, (t / (peak * d)) ** 2.2, np.clip(1 - (t - peak * d) / ((1 - peak) * d), 0, 1) ** 1.6)
    x = band(noise(d), lo, hi)[: len(t)]
    if tilt:                                                 # the band rises (tilt > 0) or falls
        y = band(noise(d), lo * 2.2, hi * 1.6)[: len(t)]
        w = np.clip(t / d, 0, 1) if tilt > 0 else 1 - np.clip(t / d, 0, 1)
        x = x * (1 - w) + y * w
    return x * env


def riser(d=0.6, f0=60.0, f1=240.0, air=0.5):
    t = tt(d)
    f = f0 * (f1 / f0) ** (t / d)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * (t / d) ** 2
    x += air * band(noise(d), 400, 7000)[: len(t)] * (t / d) ** 3
    return x * np.clip((d - t) / 0.012, 0, 1) / 1.6


def saw(f, t, n=14):
    return sum(np.sin(2 * np.pi * f * h * t) / h for h in range(1, n + 1))


def stab(notes, d=0.2, drive=3.0, cutoff=3200):               # LOUD: a harsh, clipped chord
    t = tt(d)
    x = sum(saw(hz(m), t) + saw(hz(m) * 1.007, t) for m in notes) / len(notes)
    x = np.tanh(drive * x) * np.exp(-9 * t) * np.minimum(1, t / 0.002)
    return band(x, 90, cutoff)


def pluck(m, d=1.2, bright=0.5, vel=1.0):
    t = tt(d)
    f = hz(m)
    x = np.sin(2 * np.pi * f * t) + 0.5 * bright * np.sin(2 * np.pi * 2 * f * t) * np.exp(-6 * t) + 0.25 * bright * np.sin(2 * np.pi * 3 * f * t) * np.exp(-9 * t)
    return x * np.exp(-(3.0 + 2 * bright) * t) * np.minimum(1, t / 0.004) * vel / 1.6


def keys(m, d=3.5, vel=1.0):                                   # a soft, felt-piano tone
    t = tt(d)
    f = hz(m)
    k = 1 + max(0, m - 60) / 40
    x = sum(np.sin(2 * np.pi * f * h * (1 + 0.0003 * h * h) * t) * np.exp(-(0.8 + 0.5 * h) * k * t) / h ** 1.4 for h in range(1, 9))
    return x * np.minimum(1, t / 0.006) * np.clip((d - t) / 0.3, 0, 1) * vel / 1.7


def pad(notes, d, bright=0.5, attack=None):
    t = tt(d)
    out = np.zeros(len(t))
    for m in notes:
        for det in (-0.005, 0.0, 0.006):
            f = hz(m) * (1 + det)
            out += sum(np.sin(2 * np.pi * f * h * t + m * h + det * 900) / h ** (2.5 - 0.8 * bright) for h in (1, 2, 3, 4, 5))
    a_ = attack if attack else min(1.0, 0.4 * d)
    env = np.minimum(1, t / a_) * np.clip((d - t) / min(1.0, 0.4 * d), 0, 1)
    return band(out / (3.4 * len(notes)) * env, 120, 1500 + 3500 * bright)


def bell(m, d=2.4):
    t = tt(d)
    f = hz(m)
    return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-(1.3 + 1.0 * r) * t) for r, a in ((1, 1.0), (2.0, 0.35), (3.01, 0.18), (4.2, 0.08))) * np.minimum(1, t / 0.004) / 1.5


def tick(f=2600, d=0.02):
    n = band(noise(0.05), f, f * 3)[: int(d * SR)]
    return n * np.linspace(1, 0, len(n)) ** 2


def hat(d=0.03):
    n = band(noise(0.06), 6000, 14000)[: int(d * SR)]
    return n * np.linspace(1, 0, len(n)) ** 3


def shing(d=0.5, f=4200):                                      # a thin edge of light
    t = tt(d)
    x = 0.5 * np.sin(2 * np.pi * f * t) * np.exp(-9 * t) + 0.35 * np.sin(2 * np.pi * f * 1.5 * t) * np.exp(-12 * t) + 0.5 * band(noise(d), 5000, 12000)[: len(t)] * np.exp(-14 * t)
    return x * np.minimum(1, t / 0.01)


# ---- the room: a stereo reverberation (two different decaying noises) ---------------------------------------------
def room(x, seconds=2.4, damp=5000):
    out = []
    for ch in range(2):
        n = int(seconds * SR)
        ir = np.random.default_rng(11 + ch).normal(0, 1, n) * np.exp(-np.arange(n) / SR * (6.9 / seconds))
        ir = band(ir, 150, damp)
        ir[: int(0.012 * SR)] = 0
        L = len(x) + n
        y = np.fft.irfft(np.fft.rfft(x, L) * np.fft.rfft(ir, L), L)[: len(x)]
        out.append(y / 28)
    return np.stack(out, 1)


def gate(t_on, t_off, fade_in=0.004, fade_out=0.006):
    t = np.arange(N) / SR
    return np.clip((t - t_on) / fade_in, 0, 1) * np.clip((t_off - t) / fade_out, 0, 1)


def section(dry, wet=0.25, on=0.0, off=TOTAL, seconds=2.4, fade_out=0.006):
    """one section of the film: its dry sound and its room, both cut where the section ends"""
    st = np.stack([dry, dry], 1) + wet * room(dry, seconds)
    return st * gate(on, off, fade_out=fade_out)[:, None]


def build():
    # ── A  0.0–4.0  the arrival and LOUD ───────────────────────────────────────────────────────────────────────────
    a = np.zeros(N)
    add(a, 0.0, sub(4.0, 36.7, 0.5), 0.3)
    for t0 in (0.0, 1.5):                                     # heartbeat: lub-dub
        add(a, t0, thump(), 0.9)
        add(a, t0 + 0.17, thump(46, 40, 15), 0.6)
    add(a, F(5), shing(0.6), 0.5)                              # the hairline of light
    add(a, F(30), impact(1.2, 110, 36, 1.0, 0.7), 1.05)  # the slit opens: 2026
    add(a, F(28), whoosh(0.5, 200, 3000, 0.25), 0.4)
    for i in range(14):                                       # the 6 is sliced apart, strip by strip
        add(a, F(56 + i * 0.8), tick(1800 + 160 * i, 0.012), 0.5)
    add(a, F(60), impact(1.0, 170, 40, 1.0, 1.0), 1.0)          # … and the 7 is driven in
    add(a, F(60), stab((38, 45, 50), 0.35, 2.0, 1800), 0.5)
    add(a, F(76), whoosh(0.35, 500, 5000, 0.4), 0.22)          # the sentence
    add(a, F(76), keys(50, 2.0, 0.7), 0.5)
    add(a, F(132), whoosh(0.3, 400, 4000, 0.5), 0.2)
    add(a, F(146), riser(F(180) - F(146), 50, 300, 0.7), 0.9)   # the charge
    add(a, F(146), whoosh(F(180) - F(146) + 0.1, 300, 7000, 0.92, 1.0), 0.7)
    add(a, F(180), impact(1.0, 190, 42, 1.1, 1.3), 1.0)         # through the figure: LOUD
    buzz_t = tt(F(240) - F(150))
    buzz = np.tanh(2.5 * (saw(hz(38), buzz_t, 20) + saw(hz(38) * 1.013, buzz_t, 20) + 0.7 * saw(hz(44), buzz_t, 16))) * (0.55 + 0.45 * np.sign(np.sin(2 * np.pi * 16 * buzz_t)))
    add(a, F(150), band(buzz, 80, 2600) * np.minimum(1, buzz_t / 0.5) ** 2, 0.2)
    for k in range(4):                                        # stabs on every eighth, a kick on every beat — it gets louder
        t0 = F(180 + 15 * k)
        add(a, t0, stab((38, 44, 50, 53) if k % 2 == 0 else (39, 45, 51), 0.2, 4.0, 3600), 0.5 + 0.08 * k)
        add(a, t0, kick(1.0), 0.9 if k % 2 == 0 else 0.6)
        add(a, t0 + 0.125, band(noise(0.08), 1500, 8000)[: int(0.07 * SR)] * np.linspace(1, 0, int(0.07 * SR)) ** 2, 0.35 + 0.05 * k)
    for j in range(4):                                        # the last eighth stutters
        add(a, F(225 + j * 4), stab((38, 44, 50, 56), 0.06, 5.0, 4200), 0.6)
    A = section(a, 0.22, 0.0, F(240), 1.6)

    # ── B  4.0–13.0  the calm sentence, the tunnel, the steps ─────────────────────────────────────────────────────
    b = np.zeros(N)
    add(b, F(240) + 0.01, tick(900, 0.03), 0.35)               # the stop itself
    for i in range(5):                                        # five hairlines fall into one
        add(b, F(258 + i * 1.5), tick(2400 - 250 * i, 0.016), 0.3)
    add(b, F(268), keys(50, 3.2, 0.8), 0.6)                    # one calm note under NO LOUD PROMISES.
    add(b, F(268), keys(57, 3.0, 0.6), 0.35)
    add(b, F(262), pad((50, 57, 62), F(352) - F(262), 0.25), 0.3)
    add(b, F(338), whoosh(0.4, 300, 3000, 0.7), 0.2)
    add(b, F(346), riser(F(362) - F(346), 45, 110, 0.2), 0.5)   # the line parts
    add(b, F(360), impact(1.1, 110, 36, 0.9, 0.35), 0.8)
    add(b, F(360), whoosh(0.5, 250, 3500, 0.2), 0.35)
    add(b, F(360), sub(F(452) - F(360), 36.7, 0.2), 0.5)
    add(b, F(362), pad((38, 45, 50, 53), F(452) - F(362), 0.55, attack=1.2), 0.5)
    for k in range(6):                                        # through one layer on every eighth — each pass a little higher
        t0 = F(360 + 15 * (k + 1))
        add(b, t0 - 0.16, whoosh(0.34, 350 + 110 * k, 3500 + 700 * k, 0.5), 0.5 + 0.05 * k)
        add(b, F(360 + 15 * k), thump(60, 60, 16, 0.25), 0.6)
        add(b, F(360 + 15 * k), pluck(50 + (0, 3, 5, 7, 10, 12)[k], 0.5, 0.6), 0.3)
    add(b, F(450), impact(0.9, 130, 40, 1.0, 0.7), 0.9)         # the camera stops dead
    add(b, F(450), whoosh(0.75, 2500, 9000, 0.05, -1.0), 0.5)   # … and the layers fall away
    add(b, F(450), riser(0.55, 300, 60, 0.0)[::-1], 0.25)
    add(b, F(470), keys(50, 3.5, 0.8), 0.55)                   # NO NEED TO PROVE. — open, released
    add(b, F(470), keys(57, 3.5, 0.6), 0.4)
    add(b, F(470), keys(64, 3.2, 0.5), 0.3)
    add(b, F(466), pad((50, 57, 62, 69), F(528) - F(466), 0.4), 0.42)
    add(b, F(522), riser(F(540) - F(522), 600, 1760, 0.15), 0.16)   # the full stop becomes the point of light
    add(b, F(540), bell(86, 1.6), 0.4)
    # scene 4: one tick and one tone on every eighth; the rhythm is added to, word by word
    s4 = 540
    scale = (62, 65, 67, 69, 72, 74, 77, 79)
    for k in range(16):
        t0 = F(s4 + 15 * k)
        add(b, t0, tick(3000, 0.014), 0.5)
        add(b, t0, pluck(scale[(k * 3) % 8] + (12 if k >= 10 else 0), 0.7, 0.5), 0.26 + 0.012 * k)
        beat = k // 2
        if k % 2 == 0 and beat >= 1:
            add(b, t0, kick(0.9), 0.5 + 0.05 * beat)
        if beat >= 3:                                        # from PROMISES: bass on every eighth, hats on every sixteenth
            add(b, t0, pluck((38, 38, 41, 38, 43, 38, 45, 43)[k % 8], 0.3, 0.9), 0.5)
            add(b, t0, hat(), 0.22)
            add(b, t0 + 0.125, hat(0.02), 0.14)
        if beat >= 5 and k % 2 == 1:                          # from MYSELF: an off-beat clap
            add(b, t0, band(noise(0.1), 900, 6000)[: int(0.09 * SR)] * np.linspace(1, 0, int(0.09 * SR)) ** 2, 0.3)
    for fr, notes in ((s4 + 30, (38, 50)), (s4 + 90, (41, 53)), (s4 + 150, (43, 55, 62))):    # KEEP · PROMISES · MYSELF
        add(b, F(fr), stab(notes, 0.5, 1.6, 1500), 0.5)
        add(b, F(fr) - 0.12, whoosh(0.25, 500, 5000, 0.6), 0.25)
    add(b, F(s4 + 150), pad((50, 57, 62, 65), F(s4 + 240) - F(s4 + 150), 0.6, attack=0.5), 0.5)
    add(b, F(s4 + 172), whoosh(0.45, 400, 5000, 0.6), 0.3)     # the words fall into one sentence
    add(b, F(s4 + 196), keys(50, 2.5, 0.9), 0.5)
    add(b, F(s4 + 196), keys(62, 2.5, 0.7), 0.4)
    add(b, F(s4 + 196), keys(69, 2.5, 0.6), 0.3)
    add(b, F(s4 + 212), riser(F(s4 + 240) - F(s4 + 212), 80, 200, 0.5), 0.35)
    B = section(b, 0.3, F(240), F(780), 2.0)

    # ── C  13.0–15.5  QUIETLY: almost nothing ─────────────────────────────────────────────────────────────────────
    c = np.zeros(N)
    s5 = 780
    for i in range(7):                                        # one very soft glass tone per letter
        add(c, F(s5 + 27 + i * 5), bell((86, 81, 88, 84, 91, 86, 93)[i], 1.8), 0.09)
    add(c, F(s5 + 24), pad((74, 81), F(s5 + 146) - F(s5 + 24), 0.3, attack=1.0), 0.16)
    add(c, F(s5 + 60), thump(48, 30, 12, 0.4), 0.22)            # a heartbeat, far away
    add(c, F(s5 + 60) + 0.17, thump(44, 26, 14, 0.4), 0.14)
    add(c, F(s5 + 120), thump(48, 30, 12, 0.4), 0.26)
    add(c, F(s5 + 120) + 0.17, thump(44, 26, 14, 0.4), 0.17)
    add(c, F(s5 + 134), riser(F(s5 + 149) - F(s5 + 134), 90, 520, 0.9), 0.5)      # breath in
    C = section(c, 0.55, F(s5), F(s5 + 149), 2.6)

    # ── D  15.5–18.0  FEARLESSLY: the drop ────────────────────────────────────────────────────────────────────────
    d = np.zeros(N)
    t0 = F(s5 + 150)
    add(d, t0, impact(2.4, 230, 33, 1.5, 1.6), 1.3)
    add(d, t0, sub(2.3, 36.7, 0.01), 0.9)
    add(d, t0, stab((26, 38, 45, 50, 57, 62), 1.6, 2.2, 2600), 0.75)
    add(d, t0, band(noise(1.8), 2500, 12000) * np.exp(-3.0 * tt(1.8)), 0.4)      # the crash
    add(d, t0, pad((38, 45, 50, 57, 62, 65), 2.5, 0.9, attack=0.03), 0.75)
    add(d, F(s5 + 158), whoosh(0.55, 300, 6000, 0.15, -1.0), 0.6)                # the pull-out
    for k in range(10):                                       # it drives on: kick on the beat, bass and arpeggio on the eighths
        tk = F(s5 + 150 + 15 * k)
        if k % 2 == 0 and k > 0:
            add(d, tk, kick(1.0), 1.0)
        if k > 0:
            add(d, tk, pluck((38, 38, 45, 38, 41, 38, 43, 45, 38, 38)[k], 0.3, 1.0), 0.75)
            add(d, tk, pluck((74, 77, 81, 86, 81, 77, 74, 81, 86, 89)[k], 0.7, 0.7), 0.4)
            add(d, tk, hat(), 0.25)
            add(d, tk + 0.125, hat(0.02), 0.16)
    add(d, F(s5 + 282), whoosh(0.5, 4000, 300, 0.75, -1.0), 0.5)                 # everything is pressed into a line of light
    add(d, F(s5 + 282), riser(0.4, 900, 110, 0.0)[::-1], 0.3)
    D = section(d, 0.3, t0, F(s5 + 300), 2.6, fade_out=0.25)

    # ── E  18.0–22.0  2027 — the end card ─────────────────────────────────────────────────────────────────────────
    e = np.zeros(N)
    s6 = 1080
    add(e, F(s6 + 8), bell(93, 1.5), 0.2)                      # the point of light goes out
    add(e, F(s6), sub(TOTAL - F(s6), 36.7, 1.2), 0.4)
    add(e, F(s6 + 20), pad((50, 57, 62, 66, 69), TOTAL - F(s6 + 20), 0.45, attack=1.4), 0.5)     # D major: arrived
    add(e, F(s6 + 22), whoosh(F(s6 + 80) - F(s6 + 22), 2500, 9000, 0.8, 1.0), 0.12)              # the light draws 2027
    for i, m in enumerate((74, 78, 81, 86)):
        add(e, F(s6 + 26 + i * 13), bell(m, 2.6), 0.2)
    add(e, F(s6 + 84), shing(0.9, 5200), 0.16)                 # the light passes over the figures
    for i, m in enumerate((38, 50, 57, 62, 66, 69)):          # I'm ready,
        add(e, F(s6 + 92) + 0.04 * i, keys(m, 5.0, 0.85), 0.6)
    add(e, F(s6 + 92), impact(2.6, 70, 33, 1.0, 0.15), 0.7)
    add(e, F(s6 + 124), keys(74, 4.0, 0.6), 0.4)               # the signature line
    add(e, F(s6 + 134), keys(81, 4.0, 0.5), 0.3)
    add(e, F(s6 + 176), shing(1.0, 6200), 0.08)
    E = section(e, 0.6, F(s6), TOTAL + 1, 3.2)

    mixdown = 0.62 * A + 0.8 * B + 0.3 * C + 0.95 * D + 0.5 * E
    out = np.tanh(mixdown * 1.25)                              # soft ceiling
    out *= 0.8 / np.abs(out).max()                             # headroom: the AAC encoder overshoots a little
    fade = int(0.7 * SR)
    out[-fade:] *= (np.linspace(1, 0, fade) ** 1.5)[:, None]
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio", "stems"), exist_ok=True)
    encode(out, os.path.join(ROOT, "public", "audio", "track.mp4"))
    scale = 0.8 / np.abs(np.tanh(mixdown * 1.25)).max()
    for name, st, g in (("1_arrival_loud", A, 0.62), ("2_calm_tunnel_steps", B, 0.8), ("3_quiet", C, 0.3), ("4_drop", D, 0.95), ("5_ending", E, 0.5)):
        encode(np.tanh(st * g * 1.25) * scale, os.path.join(ROOT, "audio", "stems", f"{name}.m4a"))
    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
    print("level per second (dB RMS):")
    print("  " + "  ".join(f"{s:2d}s {db(out[s * SR:(s + 1) * SR]):6.1f}" for s in range(22)))
    for name, t in (("silence after the hard stop (4.02–4.20 s)", (4.02, 4.20)), ("LOUD (3.0–4.0 s)", (3.0, 4.0)), ("QUIETLY (13.5–15.2 s)", (13.5, 15.2)), ("the drop (15.5–16.5 s)", (15.5, 16.5)), ("end card (20.5–21.3 s)", (20.5, 21.3))):
        print(f"  {name}: {db(out[int(t[0] * SR):int(t[1] * SR)]):.1f} dB")
    print(f"peak {np.abs(out).max():.2f}, length {len(out) / SR:.2f} s")


def encode(st, path):
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        with wave.open(w, "w") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes((np.clip(st, -1, 1) * 32767).astype(np.int16).tobytes())
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", w, "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-f", "mp4", path], check=True)


if __name__ == "__main__":
    build()
