#!/usr/bin/env python3
"""Synthesise the film's sound: an electronic brand-film track at 120 bpm and the effects, as two tracks.
Nothing is downloaded or sampled — every sound is made here, so there is no licence to clear.

    python scripts/build_audio.py        (numpy, scipy, pyloudnorm; ffmpeg comes with Remotion)

    public/audio/music.m4a   the music            public/audio/sfx.m4a   the effects      (+ .wav of each)

Every hit sits on a cue of src/config/timeline.ts (read from that file — picture and sound share the numbers).
The mix of the two tracks is set to −14 LUFS integrated with a true peak under −1 dBTP.
"""
import glob
import os
import re
import shutil
import subprocess
import sys
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, FPS = 48000, 30


def cues():
    """the CUE = { … } block of timeline.ts → {name: frame or [frames]}"""
    src = open(os.path.join(ROOT, "src", "config", "timeline.ts"), encoding="utf-8").read()
    body = re.search(r"export const CUE = \{(.*?)\} as const", src, re.S).group(1)
    body = re.sub(r"//.*", "", body)
    out = {}
    for name, val in re.findall(r"(\w+):\s*(\[[^\]]*\]|\d+)", body):
        out[name] = [int(x) for x in re.findall(r"\d+", val)] if val.startswith("[") else int(val)
    return out


def find_ffmpeg():
    for pat in ("ffmpeg", "ffmpeg.exe"):
        for h in sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", pat))):
            return h
    return shutil.which("ffmpeg") or sys.exit("ffmpeg not found (run npm install)")


def write(x, name):
    out = os.path.join(ROOT, "public", "audio")
    os.makedirs(out, exist_ok=True)
    w = os.path.join(out, name + ".wav")
    with wave.open(w, "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    subprocess.run([find_ffmpeg(), "-loglevel", "error", "-y", "-i", w, "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-f", "mp4", os.path.join(out, name + ".m4a")], check=True)


def build():
    C = cues()
    total = 40.0
    N = int(total * SR)
    T = np.arange(N) / SR
    rng = np.random.default_rng(120)
    B = 0.5                                                   # one beat at 120 bpm
    fr = lambda f: f / FPS
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    tt = lambda d: np.arange(int(d * SR)) / SR
    noise = lambda d: rng.uniform(-1, 1, max(2, int(d * SR)))

    def add(buf, at, sig, g=1.0, pan=0.0):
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

    # ---- instruments ------------------------------------------------------------------------------------
    def kick(hard=1.0, d=0.4):
        t = tt(d)
        f = 46 + (150 + 60 * hard) * np.exp(-26 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.exp(-(8.5 - 2 * hard) * t)
        c = band(noise(0.02), 1500, 7000)[: int(0.012 * SR)]
        x[: len(c)] += 0.6 * hard * c * np.linspace(1, 0, len(c)) ** 2
        return np.tanh(x * (1.2 + 0.8 * hard)) / 1.3

    def hat(d=0.05, k=60):
        t = tt(d)
        return band(noise(len(t) / SR), 6500, 15000)[: len(t)] * np.exp(-k * t) * 1.6

    def clap():
        t = tt(0.28)
        n_ = band(noise(0.3), 900, 6500)[: len(t)]
        env = sum(np.where(t >= d, np.exp(-70 * (t - d)), 0) for d in (0.0, 0.011, 0.023)) * 0.5 + np.where(t >= 0.03, np.exp(-18 * (t - 0.03)), 0)
        return n_ * env * 1.5

    def pulse(m, d=0.14, bright=0.6, vel=1.0):
        t = tt(d)
        f = hz(m)
        x = sum(np.sin(2 * np.pi * f * k * t) / k * (bright ** (k - 1)) for k in range(1, 7))
        return np.tanh(x * 1.2) * np.minimum(1, t / 0.003) * np.exp(-(14 + 10 * (1 - bright)) * t) * vel / 1.4

    def bass(m, d=0.24, vel=1.0, grit=1.3):
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.55 * np.sin(2 * np.pi * 2 * f * t) + 0.3 * np.sin(2 * np.pi * 3 * f * t) + 0.16 * np.sin(2 * np.pi * 4 * f * t)
        return np.tanh(x * grit) * np.minimum(1, t / 0.005) * np.clip((d - t) / 0.03, 0, 1) * np.exp(-3.0 * t) * vel / 1.6

    def pad(notes, d, bright=0.35, attack=0.3, release=0.5):
        t = tt(d)
        x = np.zeros(len(t))
        for i, m in enumerate(notes):
            f = hz(m)
            for det in (-0.06, 0.05):
                ph = 2 * np.pi * (f * 2 ** (det / 12)) * t + i * 1.3 + det * 40
                x += np.sin(ph) + bright * 0.5 * np.sin(2 * ph) + bright * 0.25 * np.sin(3 * ph)
        x /= len(notes) * 2.2
        return x * np.minimum(1, t / attack) * np.clip((d - t) / release, 0, 1)

    def stab(notes, d=0.5, bright=0.7):
        """a bright chord hit (saw-like), for the big moments"""
        t = tt(d)
        x = np.zeros(len(t))
        for m in notes:
            f = hz(m)
            x += sum(np.sin(2 * np.pi * f * k * t + k) / k for k in range(1, 12)) * (0.6 + 0.4 * bright)
        return np.tanh(x / len(notes) * 1.6) * np.minimum(1, t / 0.004) * np.exp(-4.5 * t / (d / 0.5)) / 1.3

    def whoosh(d=0.5, lo=300, hi=6000, peak=0.6, rise=True):
        t = tt(d)
        n_ = noise(d)[: len(t)]
        k = t / d
        env = np.where(k < peak, (k / peak) ** 2.2, ((1 - k) / (1 - peak)) ** 1.6)
        a = band(n_, lo, lo * 3) * (1 - k if rise else k) + band(n_, hi / 3, hi) * (k if rise else 1 - k)
        return a * env * 2.2

    def boom(d=1.4, f0=38, hard=1.0):
        t = tt(d)
        f = f0 + 70 * hard * np.exp(-18 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph) + 0.12 * np.sin(4 * ph)) * np.exp(-2.6 * t / (d / 1.6))
        thud = band(noise(0.12), 60, 900)[: int(0.1 * SR)]
        x[: len(thud)] += 1.3 * hard * thud * np.linspace(1, 0, len(thud)) ** 2
        return np.tanh(x * (1.5 + hard)) / 1.25

    def tick(f0=2300, k=160):
        t = tt(0.035)
        return (band(noise(0.04), 2500, 12000)[: len(t)] * 0.8 + np.sin(2 * np.pi * f0 * t) * 0.5) * np.exp(-k * t)

    def blip(m, d=0.09):                                   # digital pop
        t = tt(d)
        f = hz(m) * (1 + 0.5 * np.exp(-60 * t))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-34 * t) * np.minimum(1, t / 0.002)

    def paper(d=0.22, crush=False):                        # a page turned / paper crushed
        t = tt(d)
        n_ = band(noise(d), 1800 if not crush else 700, 9000)[: len(t)]
        if crush:
            env = np.zeros(len(t))
            for at in np.sort(rng.uniform(0, d * 0.9, int(60 * d))):
                env += np.where(t >= at, np.exp(-90 * (t - at)), 0) * rng.uniform(0.3, 1)
            return n_ * env * 0.9
        return n_ * np.sin(np.pi * t / d) ** 2 * (1 + 0.6 * np.sin(2 * np.pi * 37 * t)) * 0.8

    def thud(d=0.16, f0=95):                               # something lands
        t = tt(d)
        return (np.sin(2 * np.pi * f0 * t * (1 + 0.6 * np.exp(-40 * t))) + 0.5 * band(noise(d), 200, 2500)[: len(t)] * np.exp(-60 * t)) * np.exp(-26 * t)

    def scratch(d=0.2):                                    # pencil stroke
        t = tt(d)
        return band(noise(d), 2500, 7500)[: len(t)] * np.sin(np.pi * t / d) * (0.6 + 0.4 * np.sin(2 * np.pi * 55 * t)) * 0.7

    def buzz(d=0.16, f0=110):                              # an error
        t = tt(d)
        x = np.sign(np.sin(2 * np.pi * f0 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * f0 * 1.06 * t)) * 0.5
        return band(x, 80, 2400) * np.minimum(1, t / 0.004) * np.clip((d - t) / 0.03, 0, 1)

    def snap():                                            # two things locking together
        t = tt(0.12)
        return (np.sin(2 * np.pi * 1400 * t) * np.exp(-90 * t) + band(noise(0.12), 3000, 12000)[: len(t)] * np.exp(-140 * t) + 0.8 * np.sin(2 * np.pi * 180 * t) * np.exp(-45 * t))

    def riser(d, m0=50, oct_=1.5):
        t = tt(d)
        k = t / d
        ph = 2 * np.pi * np.cumsum(hz(m0) * 2 ** (k * oct_)) / SR
        return (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3.01 * ph)) * k ** 2 * 0.35 + band(noise(d), 800, 9000)[: len(t)] * k ** 3 * 1.2

    # ======================================================================================================
    music = np.zeros((N, 2))
    sfx = np.zeros((N, 2))
    step = B / 4                                           # sixteenth
    Dm, Bb, F, Cc = 38, 34, 41, 36                         # roots (D2, Bb1, F2, C2)

    def groove(t0, t1, roots, level=1.0, arp=None, kick_on=True, hats=True, claps=False, busy=False, bright=0.6):
        """a section of the track between t0 and t1 (seconds); roots: one per bar"""
        mono = np.zeros(int((t1 - t0 + 1.0) * SR))
        n16 = int(round((t1 - t0) / step))
        for i in range(n16):
            at = t0 + i * step
            bar = int(i // 16) % len(roots)
            r = roots[bar]
            if kick_on and i % 4 == 0:
                add(music, at, kick(0.7), 0.7 * level)
            if hats and i % 4 == 2:
                add(music, at, hat(), 0.2 * level, pan=0.3)
            if hats and busy and i % 2 == 1:
                add(music, at, hat(0.03, 90), 0.09 * level, pan=-0.3)
            if claps and i % 8 == 4:
                add(music, at, clap(), 0.34 * level, pan=-0.1)
            if i % 4 in (0, 3) or (i % 16 in (6, 10)):
                b_ = bass(r, 0.22, 0.8 * level)
                j = int(i * step * SR)
                mono[j: j + len(b_)] += b_
            if arp and (busy or i % 2 == 0):
                note = r + 24 + arp[(i // (1 if busy else 2)) % len(arp)]
                p_ = pulse(note, 0.16, bright, (0.26 if busy else 0.36) * level)
                j = int(i * step * SR)
                mono[j: j + len(p_)] += p_
        mono = room(mono, 0.2)[: int((t1 - t0 + 0.6) * SR)]
        mono[-int(0.5 * SR):] *= np.linspace(1, 0, int(0.5 * SR)) ** 2
        add(music, t0, mono, 0.9)

    t = {n: fr(f) for n, f in {1: 0, 2: 90, 3: 195, 4: 285, 5: 390, 6: 495, 7: 585, 8: 810, 9: 915, 10: 1035}.items()}
    minor = [0, 7, 3, 10, 0, 7, 5, 12]
    bright_arp = [0, 4, 7, 12, 7, 4, 12, 16]

    # 1 — the hook: tension, a pulse on D, hits on the words
    groove(0.0, 3.0, [Dm], 0.85, arp=minor, hats=True, bright=0.5)
    add(music, 0.0, pad([50, 57, 62, 65], 3.2, 0.3, 0.05, 0.6), 0.5)
    # 2 — expertise: steady and sure; it halts for a beat when the AI turns up
    groove(3.0, fr(C["stop2"]), [Dm, Dm, Bb, Cc], 0.9, arp=minor, bright=0.5)
    groove(fr(C["stop2"]) + B, 6.5, [Bb], 0.8, arp=minor, kick_on=False, bright=0.35)
    # 3 — the senior's trap: the same pulse, thinner; the clock does the rest
    groove(6.5, 9.5, [Dm, Dm], 0.8, arp=minor, hats=False, bright=0.4)
    # 4 — no leverage: heavy, half as fast
    for i in range(7):
        add(music, 9.5 + i * B, kick(1.0, 0.5), 0.7 if i % 2 == 0 else 0.0)
        add(music, 9.5 + i * B, bass(Dm - (0 if i < 4 else 2), 0.46, 0.9, 2.0), 0.9)
    add(music, 9.5, pad([38, 45, 50, 53], 3.6, 0.5, 0.2, 0.3), 0.5)
    # 5 / 6 — AI skill, the junior's trap: bright, fast, climbing
    groove(13.0, 16.5, [F, F, Cc, Cc], 1.0, arp=bright_arp, claps=True, busy=True, bright=0.75)
    groove(16.5, 19.5, [Dm, Bb], 1.0, arp=bright_arp, claps=True, busy=True, bright=0.85)
    # 7a — faster and faster … and cut
    groove(19.5, fr(C["halt7"]), [Cc], 1.05, arp=bright_arp, claps=True, busy=True, bright=0.95)
    for i in range(12):
        add(music, 19.5 + i * step, clap(), 0.12 + 0.03 * i)
    add(music, 19.5, riser(fr(C["halt7"]) - 19.5, 62, 1.2), 0.6)
    # 7b–d — silence first, then a low pulse that tightens
    for i in range(int((fr(C["freeze7"]) - fr(C["halt7"]) - 1.0) / B)):
        at = fr(C["halt7"]) + 1.0 + i * B
        g = 0.4 + 0.05 * i
        add(music, at, kick(0.25, 0.5), 0.55 * g)
        add(music, at + 0.27, kick(0.15, 0.4), 0.36 * g)
    Lt = fr(C["freeze7"]) - fr(C["tangle7"])
    add(music, fr(C["tangle7"]), pad([50, 51, 56, 57, 62], Lt, 0.6, Lt * 0.9, 0.02) + riser(Lt, 44, 1.0) * 0.6, 0.75)
    # 8 — AI slop: one heavy bar, hollow
    add(music, 27.0, pad([38, 41, 44, 50], 3.4, 0.5, 0.05, 0.6), 0.6)
    for i in range(7):
        add(music, 27.0 + i * B, bass(Dm - (0, 0, 1, 1, 3, 3, 5)[i], 0.44, 0.9, 2.2), 0.8)
        if i % 2 == 0:
            add(music, 27.0 + i * B, kick(0.9, 0.5), 0.6)
    # 9 — combination: the rhythm builds, the harmony opens (F — C — Dm — Bb)
    prog = [[53, 57, 60, 65], [52, 55, 60, 64], [53, 57, 62, 65], [53, 58, 62, 65]]
    for i, ch in enumerate(prog):
        add(music, 30.5 + i * 1.0, pad(ch, 1.1, 0.45, 0.06, 0.2), 0.55 + 0.08 * i)
    for i in range(int((fr(C["snap9"]) - 30.5) / step)):
        at = 30.5 + i * step
        bar = min(3, int(i // 8))
        lvl = 0.5 + 0.5 * i / 52
        if i % 4 == 0:
            add(music, at, kick(0.6 + 0.3 * lvl), 0.62 * lvl)
        if i % 2 == 0:
            add(music, at, pulse([F, Cc, Dm, Bb][bar] + 24 + bright_arp[(i // 2) % 8], 0.16, 0.5 + 0.4 * lvl, 0.3 * lvl), 1.0, pan=0.3 * (-1) ** i)
        if i % 4 in (0, 3):
            add(music, at, bass([F, Cc, Dm, Bb][bar], 0.22, 0.8 * lvl), 0.85)
        if bar >= 2 and i % 4 == 2:
            add(music, at, hat(), 0.2)
    add(music, fr(C["snap9"]), room(stab([53, 57, 60, 65, 69], 0.8), 0.3), 0.7)
    add(music, fr(C["snap9"]) + 0.1, riser(34.5 - fr(C["snap9"]) - 0.1, 53, 1.0), 0.5)
    # 10 — the statement: two hits, then the chord that resolves
    add(music, fr(C["slop10"]), room(stab([50, 53, 57, 62], 1.2, 0.8), 0.3, True), 0.75)
    add(music, 34.5, pad([50, 57, 62, 65], fr(C["cut10"]) - 34.5, 0.4, 0.1, 0.2), 0.45)
    for i in range(int((fr(C["cut10"]) - fr(C["slop10"])) / B)):
        add(music, fr(C["slop10"]) + i * B, kick(0.8), 0.6)
        add(music, fr(C["slop10"]) + i * B, bass(Dm, 0.4, 0.8, 1.8), 0.8)
    add(music, fr(C["lever10"]), room(stab([48, 52, 55, 60, 64], 1.2, 0.9), 0.3, True), 0.8)
    for i in range(int((fr(C["final10"]) - fr(C["lever10"])) / B) + 1):
        add(music, fr(C["lever10"]) + i * B, kick(0.9), 0.62)
        add(music, fr(C["lever10"]) + i * B, bass(Cc, 0.4, 0.85, 1.8), 0.8)
    Lf = total - fr(C["final10"])
    final = pad([41, 48, 53, 57, 60, 65, 69], Lf, 0.5, 0.02, 0.06) + 0.6 * stab([53, 57, 60, 65, 72], Lf, 0.6)[: int(Lf * SR)]
    add(music, fr(C["final10"]), room(final, 0.35, True), 0.8)
    add(music, fr(C["final10"]), kick(1.0, 0.6), 0.8)

    # ---- EFFECTS -----------------------------------------------------------------------------------------
    # 1
    add(sfx, 0.0, whoosh(0.3, 250, 7000, 0.8), 0.7)
    add(sfx, fr(C["divider"]), boom(1.3, 40, 1.0), 0.95)
    add(sfx, fr(C["two"]), boom(0.6, 60, 0.5), 0.55)
    add(sfx, fr(C["two"]), tick(), 0.5)
    add(sfx, fr(C["danger"]), room(boom(1.4, 36, 1.0), 0.25), 0.95)
    add(sfx, fr(C["cover"]) - 0.05, whoosh(0.4, 200, 6000, 0.75), 0.7)
    add(sfx, 3.0, whoosh(0.3, 300, 8000, 0.2, False), 0.5)
    # 2
    for i, f in enumerate(C["books"]):
        add(sfx, fr(f), thud(0.18, 100 - 8 * i), 0.7, pan=-0.4)
        add(sfx, fr(f) - 0.12, paper(0.14), 0.4, pan=-0.3)
    add(sfx, fr(C["check"]) - 0.25, paper(0.24), 0.5, pan=0.3)
    add(sfx, fr(C["check"]), scratch(0.16), 0.6, pan=0.35)
    add(sfx, fr(C["check"]) + 0.05, blip(84, 0.18), 0.45, pan=0.35)
    add(sfx, fr(C["robot2"]), blip(79), 0.6, pan=0.4)
    add(sfx, fr(C["robot2"]) + 0.08, blip(86), 0.5, pan=0.4)
    stop = tt(0.45)                                           # the mechanical stop: a motor running down
    ph = 2 * np.pi * np.cumsum(220 * np.exp(-6 * stop) + 30) / SR
    add(sfx, fr(C["stop2"]), np.sign(np.sin(ph)) * np.exp(-3 * stop) * 0.3 + thud(0.45, 60)[: len(stop)] * 0.9, 0.7)
    add(sfx, fr(C["zoom2"]), whoosh(0.3, 300, 8000, 0.8), 0.7)
    # 3
    for i, f in enumerate(C["steps3"]):
        add(sfx, fr(f), thud(0.12, 120), 0.5, pan=0.1)
    for i in range(int(3.0 / (B / 2))):
        add(sfx, 6.5 + i * B / 2, tick(3200 if i % 2 else 2500, 220), 0.32, pan=-0.5)
    for f in C["pass3"]:
        add(sfx, fr(f), whoosh(0.42, 600, 9000, 0.5), 0.6, pan=0.2)
    add(sfx, fr(C["mask3"]), whoosh(0.32, 200, 5000, 0.8), 0.6)
    # 4
    for f in C["pushes"]:
        drag = band(noise(0.3), 60, 500)[: int(0.28 * SR)] * np.sin(np.pi * tt(0.28) / 0.28) ** 2 * 3
        add(sfx, fr(f), drag, 0.8, pan=0.2)
    add(sfx, fr(C["slam4"]) - 0.3, whoosh(0.3, 150, 3000, 0.9), 0.5)
    add(sfx, fr(C["slam4"]), room(boom(1.6, 34, 1.0), 0.3), 1.0)
    add(sfx, fr(C["push4"]), whoosh(0.36, 250, 7000, 0.5), 0.6)
    # 5
    add(sfx, 13.0, whoosh(0.3, 400, 9000, 0.3, False), 0.4)
    add(sfx, fr(C["pop5"]), blip(76, 0.14), 0.7, pan=0.3)
    add(sfx, fr(C["pop5"]) + 0.07, blip(88, 0.14), 0.6, pan=0.1)
    for i in range(int(3.2 / (step / 1))):                  # the keyboard
        if rng.random() < 0.8:
            add(sfx, 13.35 + i * step, tick(rng.uniform(1700, 2600), 260), rng.uniform(0.12, 0.22), pan=0.45)
    for i, f in enumerate(C["clicks5"]):
        add(sfx, fr(f), blip(72 + [0, 4, 7, 12, 7, 12, 16, 19][i], 0.1), 0.55, pan=0.3 - 0.08 * i)
    add(sfx, fr(C["zoom5"]), whoosh(0.3, 300, 9000, 0.85), 0.75)
    # 6
    k, at = 0, fr(C["belt6"])
    while at < 19.5:                                           # the belt: clicks that close up
        add(sfx, at, tick(1500, 120), 0.3, pan=-0.2)
        add(sfx, at, thud(0.08, 150), 0.25, pan=-0.2)
        at += max(0.06, 0.26 - 0.014 * k)
        k += 1
    for i in range(18):
        add(sfx, fr(C["flood6"]) + i * 0.05, paper(0.1), 0.3 + 0.02 * i, pan=rng.uniform(-0.6, 0.6))
    # 7
    for i in range(22):
        add(sfx, 19.5 + i * 0.065, blip(72 + (i * 5) % 24, 0.06), 0.3, pan=rng.uniform(-0.6, 0.6))
    add(sfx, fr(C["halt7"]), thud(0.3, 70), 0.9)
    for f in C["look7"]:
        add(sfx, fr(f), whoosh(0.16, 500, 5000, 0.5), 0.35)
        add(sfx, fr(f) + 0.06, blip(67, 0.2), 0.3)
    for i, f in enumerate(C["errors7"]):
        add(sfx, fr(f), buzz(0.2, 104 - 6 * i), 0.7)
        add(sfx, fr(f), thud(0.14, 85), 0.8)
    for i in range(16):
        add(sfx, fr(C["tangle7"]) + 0.1 + i * 0.085, scratch(0.1), 0.3 + 0.02 * i, pan=rng.uniform(-0.5, 0.5))
    add(sfx, fr(C["dunno7"]), boom(0.5, 60, 0.6), 0.7)
    # 8
    add(sfx, 27.0, room(boom(1.6, 36, 0.9), 0.3), 0.85)
    for i in range(9):
        add(sfx, fr(C["fall8"]) + i * 0.055, thud(0.1, 140 - 6 * i), 0.4, pan=rng.uniform(-0.4, 0.4))
        add(sfx, fr(C["fall8"]) + 0.05 + i * 0.055, paper(0.12), 0.35, pan=rng.uniform(-0.4, 0.4))
    add(sfx, fr(C["slop8"]) - 0.12, whoosh(0.14, 200, 4000, 0.9), 0.5)
    add(sfx, fr(C["slop8"]) + 0.1, room(boom(2.0, 30, 1.0), 0.3, True), 1.0)
    for i in range(6):
        add(sfx, fr(C["crumple8"]) + i * 0.075, paper(0.2, True), 0.6, pan=(-0.4, 0.3, -0.1, 0.4, -0.3, 0.2)[i])
    add(sfx, fr(C["crumple8"]) + 0.5, thud(0.2, 80), 0.6)
    add(sfx, fr(C["clear8"]), whoosh(0.34, 200, 5000, 0.3, False), 0.6)
    # 9
    add(sfx, fr(C["in9"]), whoosh(0.28, 300, 7000, 0.8), 0.5, pan=-0.5)
    add(sfx, fr(C["in9"]) + 0.1, whoosh(0.28, 300, 7000, 0.8), 0.5, pan=0.5)
    for i, f in enumerate((928, 932, 936, 958, 962, 966)):
        add(sfx, fr(f), blip(72 + (0, 4, 7, 12, 16, 19)[i], 0.1), 0.45, pan=-0.4 if i < 3 else 0.4)
    add(sfx, fr(C["lack9"]), boom(0.6, 55, 0.5), 0.6)
    add(sfx, fr(C["join9"]), whoosh(0.27, 300, 8000, 0.85), 0.6)
    add(sfx, fr(C["snap9"]), snap(), 1.0)
    add(sfx, fr(C["snap9"]), thud(0.2, 90), 0.8)
    add(sfx, fr(C["snap9"]) + 0.05, blip(96, 0.3), 0.4)
    add(sfx, fr(C["expand9"]), whoosh(0.44, 150, 6000, 0.8), 0.6)
    # 10
    add(sfx, fr(C["slop10"]) + 0.1, room(boom(2.0, 32, 1.0), 0.3, True), 1.0)
    for i in range(4):
        add(sfx, fr(C["collapse10"]) + 0.3 + i * 0.13, thud(0.16, 110 - 10 * i), 0.5, pan=-0.3 + 0.2 * i)
    add(sfx, fr(C["cut10"]), tick(), 0.6)
    add(sfx, fr(C["lever10"]) + 0.1, room(boom(2.2, 30, 1.0), 0.3, True), 1.0)
    add(sfx, fr(C["flip10"]), boom(0.5, 60, 0.5), 0.6)
    add(sfx, fr(C["lose10"]), whoosh(0.45, 200, 5000, 0.3, False), 0.5)
    add(sfx, fr(C["final10"]), boom(1.2, 44, 0.7), 0.7)

    # ---- the silences of the film, cleaning, level ------------------------------------------------------------
    gate = lane([(0, 1), (fr(C["halt7"]) + 0.3, 1), (fr(C["freeze7"]), 1), (fr(C["freeze7"]) + 0.02, 0.0), (27.0 - 0.004, 0.0), (27.0, 1), (total, 1)])
    mgate = lane([(0, 1), (fr(C["stop2"]) - 0.01, 1), (fr(C["stop2"]), 0), (fr(C["stop2"]) + B - 0.01, 0), (fr(C["stop2"]) + B, 1),
                  (fr(C["halt7"]) - 0.005, 1), (fr(C["halt7"]), 0), (fr(C["halt7"]) + 0.95, 0), (fr(C["halt7"]) + 1.0, 1), (total, 1)])
    for ch in (0, 1):
        music[:, ch] = band(music[:, ch], 26, 16500) * gate * mgate
        sfx[:, ch] = band(sfx[:, ch], 24, 16500) * gate
    end = lane([(0, 1), (total - 0.03, 1), (total, 0)])      # no fade-out: only the last 30 ms, so the cut does not click
    music *= end[:, None]
    sfx *= end[:, None]
    music *= 0.5 / max(1e-9, np.percentile(np.abs(music), 99.9))
    sfx *= 0.78 / max(1e-9, np.abs(sfx).max())

    # −14 LUFS integrated for the mix, true peak under −1 dBTP
    import pyloudnorm as pyln
    from scipy.signal import resample_poly
    meter = pyln.Meter(SR)

    def soften(x, ceil_):
        """round off only what is above the knee, so the peak stays under the ceiling"""
        knee = ceil_ * 0.72
        y = x.copy()
        over = np.abs(y) > knee
        y[over] = np.sign(y[over]) * (knee + (ceil_ - knee) * np.tanh((np.abs(y[over]) - knee) / (ceil_ - knee)))
        return y

    g = 1.0
    for _ in range(8):
        mix = soften((music + sfx) * g, 0.84)
        lufs = meter.integrated_loudness(mix)
        g *= 10 ** ((-14.0 - lufs) / 20)
    mix = soften((music + sfx) * g, 0.84)
    # the two tracks are written so that their sum is that mix: the same gain and the same rounding share
    share = np.where(np.abs(music + sfx) > 1e-9, mix / np.where(np.abs((music + sfx) * g) > 1e-9, (music + sfx) * g, 1), 1.0)
    music_o, sfx_o = music * g * share, sfx * g * share
    tp = 20 * np.log10(np.abs(resample_poly(music_o + sfx_o, 4, 1, axis=0)).max())
    write(music_o, "music")
    write(sfx_o, "sfx")
    print(f"length {total:.2f} s   mix: {meter.integrated_loudness(music_o + sfx_o):.1f} LUFS integrated, true peak {tp:.1f} dBTP")
    print(f"music alone {meter.integrated_loudness(music_o):.1f} LUFS, effects alone {meter.integrated_loudness(sfx_o):.1f} LUFS")
    rms = lambda x, a, b: 20 * np.log10(max(1e-9, np.sqrt((x[int(a * SR):int(b * SR)] ** 2).mean())))
    m = music_o + sfx_o
    print(f"scene 7 silence {fr(C['halt7']):.2f}–{fr(C['halt7']) + 0.9:.2f} s: music {rms(music_o, fr(C['halt7']) + 0.02, fr(C['halt7']) + 0.9):.1f} dB;  black {fr(C['black7']):.2f}–27.00 s: {rms(m, fr(C['black7']), 26.99):.1f} dB")


if __name__ == "__main__":
    build()
