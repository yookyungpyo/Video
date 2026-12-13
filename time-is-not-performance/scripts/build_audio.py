#!/usr/bin/env python3
"""time-is-not-performance — the music, the effects and the subtitle file. Everything is synthesized here (no samples,
no outside music — nothing to license). 120 BPM: one beat = 0.5 s = 15 frames; every cue comes from
src/data/timeline.json, the same file the film reads, so sound and motion cannot drift apart.

Run from time-is-not-performance/:   python scripts/build_audio.py     (Python 3 + numpy; ffmpeg comes with Remotion)

Writes  public/audio/track.mp4     the finished mix, exactly as long as the film
        audio/bgm.m4a · sfx.m4a    stems
        subtitles.srt

The arrangement:  0–4 s    a held chord in A minor, a quiet pluck; two pops for the question marks
                  4–9 s    the beat starts; the clock whirrs as its hands race
                  9–12 s   the drums step back: TIME, PERFORMANCE, the equals sign struck through — an impact on '착각'
                  12–18 s  a clock ticks, twice as fast, four times as fast; a rising tone for 1H, 2H, 3H
                  18–23 s  the groove; a ring for the shield, a short knock for every paper that bounces off
                  23–30 s  bare for the ten hours (ten ticks, a dull stamp), then open and bright for the one (a chime, a bass hit)
                  30–34 s  the music steps back for the scale
                  34–39 s  everything in: a bass impact for RESULT and for VALUE
                  39–45 s  the music sinks away; silence; one heavy bass impact for the last line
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
    clean = lambda s: s.replace("{+", "").replace("{", "").replace("}", "")
    out, k = [], 0
    for s in tl["scenes"]:
        for b in s["caps"]:
            lines = b["lines"]
            for i, l in enumerate(lines):                      # lines add up on screen, as in the film
                k += 1
                out.append(f"{k}\n{ts(l['at'])} --> {ts(lines[i + 1]['at'] if i + 1 < len(lines) else b['to'])}\n" + "\n".join(clean(x["text"]) for x in lines[: i + 1]) + "\n")
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))


def build():
    tl = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json"), encoding="utf-8"))
    srt(tl)
    FPS = tl["fps"]
    total_s = tl["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(45)
    sc = {s["n"]: s for s in tl["scenes"]}
    t0 = lambda n: sc[n]["from"] / FPS
    ct = lambda n, name: sc[n]["cues"][name] / FPS
    B = 60.0 / tl["bpm"]
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    tt = lambda d: np.arange(int(d * SR)) / SR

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

    def clap():
        t = tt(0.3)
        n_ = band(noise(0.3), 900, 6500)[: len(t)]
        env = sum(np.where(t >= d, np.exp(-70 * (t - d)), 0) for d in (0.0, 0.011, 0.023)) * 0.5 + np.where(t >= 0.03, np.exp(-17 * (t - 0.03)), 0)
        return n_ * env * 1.5

    def hat(d=0.06, open_=False):
        t = tt(0.3 if open_ else d)
        return band(noise(len(t) / SR), 6500, 15000)[: len(t)] * np.exp(-(9 if open_ else 55) * t) * 1.6

    def crash(d=2.2):
        t = tt(d)
        return band(noise(d), 3500, 14000)[: len(t)] * (0.7 * np.exp(-2.2 * t) + 0.3 * np.exp(-9 * t)) * np.minimum(1, t / 0.003) * 1.6

    def bass(m, d=0.22, vel=1.0):                               # round, with overtones (phone speakers)
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.55 * np.sin(2 * np.pi * 2 * f * t) + 0.3 * np.sin(2 * np.pi * 3 * f * t) + 0.16 * np.sin(2 * np.pi * 4 * f * t)
        return np.tanh(x * 1.3) * np.minimum(1, t / 0.005) * np.clip((d - t) / 0.03, 0, 1) * np.exp(-2.5 * t) * vel / 1.6

    def pluck(m, d=1.0, bright=0.5, vel=1.0):
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.5 * bright * np.sin(2 * np.pi * 2 * f * t) * np.exp(-6 * t) + 0.25 * bright * np.sin(2 * np.pi * 3 * f * t) * np.exp(-9 * t)
        return x * np.exp(-(3.0 + 2 * bright) * t) * np.minimum(1, t / 0.004) * vel / 1.6

    def stab(notes, d=0.45, bright=1.0):                        # a bright chord hit: detuned saw-like voices
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.006, 0.0, 0.007):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + h * m) / h for h in range(1, 9))
        return band(out / (2.2 * len(notes)), 150, 2500 + 5000 * bright) * np.minimum(1, t / 0.004) * np.exp(-5.5 * t / d * 0.6) * np.clip((d - t) / 0.04, 0, 1)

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
    def tock(f=2100.0):                                        # the clock
        t = tt(0.09)
        x = np.sin(2 * np.pi * f * t) * np.exp(-85 * t) + 0.4 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-140 * t)
        n_ = band(noise(0.03), 2500, 9000)[: int(0.008 * SR)]
        x[: len(n_)] += 0.9 * n_ * np.linspace(1, 0, len(n_)) ** 2
        return x * 0.8
    def knock(f=180.0):                                        # paper against the shield: short and dry
        t = tt(0.16)
        x = np.sin(2 * np.pi * (f * t + 1.4 * (1 - np.exp(-45 * t)))) * np.exp(-34 * t)
        n_ = noise(0.16)[: len(t)]
        return x + 0.9 * band(n_, 900, 5000) * np.exp(-80 * t) + 0.25 * band(n_, 3000, 9000) * np.exp(-30 * t) * (t > 0.01)

    # ---- the arrangement (beat k starts at k × 0.5 s) -------------------------------------------------------
    dr, ba, hm, pd, sfx = np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N)
    beat = lambda k: k * B
    K = lambda t: int(round(t / B))
    Am, F, Dm, E, C, G = (45, 57, 60, 64, 69), (41, 53, 57, 60, 65), (38, 50, 57, 62, 65), (40, 52, 56, 59, 64), (36, 48, 55, 60, 64), (43, 55, 59, 62, 67)

    def groove(a, b, chords, kick_=0.5, clap_=0.0, hat_=0.14, bass_=0.7, arp=0.34, eighths=True):
        seg = (b - a) / len(chords)
        for j, ch in enumerate(chords):
            add(pd, a + j * seg - 0.08, pad(ch, seg + 0.16, 0.45), 0.8)
        for i, k in enumerate(range(K(a), K(b))):
            ch = chords[min(len(chords) - 1, int((beat(k) - a) / seg))]
            if kick_:
                add(dr, beat(k), kick(kick_), 0.5 + 0.5 * kick_)
            if clap_ and i % 2 == 1:
                add(dr, beat(k), clap(), clap_)
            for j in range(2 if eighths else 1):
                if hat_:
                    add(dr, beat(k) + j * B / 2 + (0 if eighths else B / 2), hat(0.035), hat_ * (1.0 if j else 0.7))
                if bass_:
                    add(ba, beat(k) + j * B / 2, bass(ch[0] - (0 if ch[0] < 43 else 12) + (12 if j else 0), 0.21, 0.9), bass_)
                if arp:
                    add(hm, beat(k) + j * B / 2, pluck(ch[1 + (2 * i + j) % 4] + 12, 0.7, 0.5, 0.8), arp)

    # S01 — 0–4 s: a held chord, a quiet pluck; a pop for each question mark
    a, b = t0(1), t0(2)
    groove(a, b, (Am, F), kick_=0.0, hat_=0.0, bass_=0.0, arp=0.42)
    add(ba, 0.0, bass(33, 1.6, 0.7), 0.6)
    add(sfx, 0.0, boom(0.4), 0.55)                             # sound from the first frame
    add(sfx, 0.0, click(900), 0.35)
    add(sfx, 0.0, air(0.5, 500, 6000), 0.3)                    # the push-in
    for i, q in enumerate(("q1", "q2")):
        add(sfx, ct(1, q), click(1400 + 500 * i), 0.5)
        add(sfx, ct(1, q), pluck(81 + 4 * i, 0.6, 0.8), 0.5)
    for k in range(K(a) + 2, K(b)):
        add(dr, beat(k) + B / 2, hat(0.03), 0.1)
    # S02 — 4–9 s: the beat; the clock whirrs
    a, b = t0(2), t0(3)
    add(sfx, a - 0.15, air(0.35, 500, 7000), 0.35)
    add(sfx, a, boom(0.25), 0.45)
    groove(a, b, (Am, F, Dm, E), kick_=0.45, hat_=0.14, bass_=0.7, arp=0.34)
    add(sfx, ct(2, "move"), air((sc[2]["cues"]["moveEnd"] - sc[2]["cues"]["move"]) / FPS, 300, 3000), 0.25)
    t_, n_ = ct(2, "spin"), 0
    while t_ < b - 0.15:                                       # one tick for every turn of the hand, faster and faster
        add(sfx, t_, tock(2300 if n_ % 2 == 0 else 1800), 0.6 * min(1, (t_ - ct(2, "spin")) / 0.5 + 0.4))
        t_ += max(0.07, 0.24 - 0.05 * (t_ - ct(2, "spin")))
        n_ += 1
    # S03 — 9–12 s: the drums step back; an impact on '착각'
    a, b = t0(3), t0(4)
    add(sfx, a - 0.15, air(0.35, 800, 8000), 0.35)             # the cards slide
    add(pd, a - 0.08, pad((45, 57, 60, 63), b - a + 0.1, 0.4), 0.9)      # the fifth is flattened: something is off
    for k in range(K(a), K(b)):
        add(ba, beat(k), bass(33, 0.4, 0.8), 0.7)
        add(dr, beat(k) + B / 2, hat(0.035), 0.12)
    for q, f_ in (("time", 900), ("perf", 1100)):
        add(sfx, ct(3, q), click(f_), 0.45)
        add(sfx, ct(3, q), boom(0.15), 0.3)
    add(sfx, ct(3, "equal"), pluck(76, 0.6, 0.7), 0.45)
    add(sfx, ct(3, "not"), stab((57, 63), 0.3, 0.7), 0.5)      # struck through
    add(sfx, ct(3, "not"), click(600), 0.5)
    sh = ct(3, "shock")
    add(sfx, sh, boom(1.0), 1.0)
    add(sfx, sh, shock(), 0.5)
    add(dr, sh, kick(1.0), 0.9)
    # S04 — 12–18 s: the clock, faster and faster; a rising tone for every hour
    a, b = t0(4), t0(5)
    one, two, three = ct(4, "one"), ct(4, "two"), ct(4, "three")
    add(sfx, a - 0.1, air(0.3, 300, 3000), 0.3)                # the card drops in
    add(sfx, a + 0.12, boom(0.3), 0.45)
    groove(a, one, (Am,), kick_=0.4, hat_=0.12, bass_=0.6, arp=0.28)
    groove(one, b, (Am, Dm, E), kick_=0.5, hat_=0.0, bass_=0.8, arp=0.0)
    t_, n_ = a, 0
    while t_ < b - 0.05:                                       # tick: every beat, then every half, then every quarter
        step = B if t_ < one else B / 2 if t_ < three else B / 4
        add(sfx, t_, tock(2200 if n_ % 2 == 0 else 1700), 0.75 if t_ < three else 0.6)
        t_ += step
        n_ += 1
    for i, tq in enumerate((one, two, three)):                 # 1H, 2H, 3H
        add(sfx, tq, pluck((69, 72, 76)[i] + 12, 0.5, 0.9), 0.55)
        add(sfx, tq + 0.07, pluck((69, 72, 76)[i] + 19, 0.5, 0.9), 0.4)
        add(sfx, tq, click(1000 + 300 * i), 0.45)
        add(sfx, tq, boom(0.2 + 0.15 * i), 0.4)
    add(sfx, three, riser(b - three, 60, 190, 0.4), 0.7)
    # S05 — 18–23 s: the groove; the shield; the papers bounce off
    a, b = t0(5), t0(6)
    add(sfx, a - 0.05, air(0.4, 600, 7000), 0.35)              # the reveal
    groove(a, b, (Am, F, C, G, Am), kick_=0.55, clap_=0.4, hat_=0.16, bass_=0.8, arp=0.34)
    add(sfx, ct(5, "zoom"), air((sc[5]["cues"]["zoomEnd"] - sc[5]["cues"]["zoom"]) / FPS, 300, 3500), 0.22)
    shd = ct(5, "shield")
    add(sfx, shd, bell(81, 1.2), 0.4)
    add(sfx, shd, bell(88, 0.9), 0.25)
    add(sfx, shd, click(1800), 0.4)
    add(sfx, shd, boom(0.3), 0.5)
    for i in range(sc[5]["cues"]["hits"]):
        th = (sc[5]["cues"]["hit"] + i * sc[5]["cues"]["hitStep"]) / FPS
        add(sfx, th - 0.2, air(0.2, 1200, 7000), 0.16)
        add(sfx, th, knock(170 + 25 * (i % 3)), 1.05)
    add(sfx, b - 0.2, air(0.3, 400, 4000), 0.3)
    # S06 — 23–30 s: bare for the ten hours, bright for the one
    a, b = t0(6), t0(7)
    low, none, solved = ct(6, "lower"), ct(6, "none"), ct(6, "solved")
    add(sfx, a, boom(0.3), 0.45)
    groove(a, low, (Dm, E), kick_=0.35, hat_=0.0, bass_=0.6, arp=0.0, eighths=False)
    c0, c1 = ct(6, "count"), ct(6, "countEnd")
    for i in range(10):                                        # 1 … 10
        add(sfx, c0 + (c1 - c0) * (1 - (1 - i / 9) ** 1.6), tock(1500 + 40 * i), 0.4)
    add(sfx, none, boom(0.35), 0.6)                            # the stamp: nothing
    add(sfx, none, knock(110), 0.6)
    add(sfx, low - 0.25, air(0.4, 500, 7000), 0.4)
    groove(low, b, (C, G, Am, F), kick_=0.55, clap_=0.35, hat_=0.16, bass_=0.8, arp=0.36)
    add(sfx, low + 2 / FPS, pluck(84, 0.6, 0.9), 0.45)
    add(sfx, solved, boom(0.9), 0.9)                           # solved
    add(dr, solved, kick(0.9), 0.8)
    for i, m in enumerate((84, 88, 91)):
        add(sfx, solved + 0.05 * i, bell(m, 2.0), 0.36)
    add(sfx, solved, click(1600), 0.35)
    # S07 — 30–34 s: the music steps back for the scale
    a, b = t0(7), t0(8)
    add(sfx, a - 0.2, air(0.35, 400, 5000), 0.3)
    add(pd, a - 0.08, pad(Dm, 2.1, 0.35), 0.8)
    add(pd, a + 1.95, pad(E, b - a - 1.9, 0.4), 0.8)
    for i, k in enumerate(range(K(a), K(b))):
        add(hm, beat(k), pluck((62, 65, 69, 74, 64, 68, 71, 76)[i % 8], 1.0, 0.4, 0.7), 0.5)
        add(ba, beat(k), bass(38 if beat(k) < a + 1.95 else 40, 0.45, 0.7), 0.5)
    tip = ct(7, "tip")
    add(sfx, tip, glide(0.6, 330, 180), 0.22)                  # the beam goes down
    add(sfx, tip + 0.55, boom(0.3), 0.5)
    add(sfx, ct(7, "settle"), bell(81, 1.6), 0.3)
    add(sfx, b - 0.5, riser(0.5, 80, 220, 0.4), 0.5)
    # S08 — 34–39 s: everything in; a bass impact for RESULT and for VALUE
    a, b = t0(8), t0(9)
    groove(a, b, (Am, F, C, G, Am), kick_=0.7, clap_=0.5, hat_=0.2, bass_=0.9, arp=0.4)
    for q, f_ in (("time", 900), ("effort", 800)):
        add(sfx, ct(8, q), click(f_), 0.45)
    for q, ch in (("result", (57, 64, 69, 72)), ("value", (60, 67, 72, 76))):
        tq = ct(8, q)
        add(sfx, tq - 0.12, air(0.14, 800, 6000), 0.25)
        add(sfx, tq, boom(1.2), 1.1)
        add(sfx, tq, shock(), 0.3)
        add(dr, tq, kick(1.0), 0.9)
        add(hm, tq, stab(ch, 0.7, 0.9), 0.7)
    add(sfx, b - 0.3, air(0.5, 500, 8000), 0.4)                # through the lime
    # S09 — 39–45 s: the music sinks away; silence; one heavy impact
    a = t0(9)
    night, last = ct(9, "night"), ct(9, "last")
    add(pd, a - 0.08, pad((45, 57, 60, 64), night - a + 0.3, 0.3), 0.9)
    for i, k in enumerate(range(K(a), K(night))):
        if i % 2 == 0:
            add(dr, beat(k), kick(0.3), 0.5)
        add(ba, beat(k), bass(33, 0.45, 0.7), 0.6)
        add(hm, beat(k) + B / 2, pluck((69, 72, 76, 72)[i % 4], 1.0, 0.3, 0.6), 0.25)
    add(sfx, last - 0.75, riser(0.75, 40, 70, 0.1), 0.4)       # a breath in, very low
    add(sfx, last, boom(1.7), 1.5)                             # 옆에 두지 말아라.
    add(sfx, last, shock(), 0.35)
    add(dr, last, kick(1.0), 1.0)
    add(ba, last, bass(33, 1.8, 0.9), 0.9)
    add(ba, last, bass(21, 1.8, 0.9), 0.5)
    # levels: restrained; down for the scale; down and out before the last line
    L = lane([(0, 1.25), (t0(2) - 0.05, 1.25), (t0(2), 0.85), (t0(3), 0.8), (t0(4), 0.85), (t0(5), 0.95), (t0(6), 0.8), (low, 0.8), (low + 0.1, 0.98), (t0(7) - 0.05, 0.98), (t0(7) + 0.1, 0.85),
              (t0(8) - 0.1, 0.85), (t0(8), 1.08), (t0(9) - 0.05, 1.08), (t0(9) + 0.3, 0.7), (night - 0.4, 0.3), (night, 0.0), (last - 0.02, 0.0), (last, 1.1), (total_s + 1, 1.1)])
    music = (0.95 * dr + 0.8 * ba + 0.62 * room(hm, 0.3) + 0.5 * room(pd, 0.35)) * L
    fx = 0.6 * room(sfx, 0.28)
    mix = music + fx
    CEIL = 0.92
    out = CEIL * np.tanh(mix * 1.0 / CEIL)
    g_ = np.abs(out) / np.maximum(np.abs(mix), 1e-9)
    music, fx = music * g_, fx * g_
    scale_ = 0.7 / np.abs(out).max()                           # AAC overshoots on the hits: leave room
    out, music, fx = out * scale_, music * scale_, fx * scale_
    i1 = int(round(total_s * SR))
    fl_ = int(0.4 * SR)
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
    i, j = int((night + 0.05) * SR), int((last - 0.05) * SR)
    print(f"before the last line {night + 0.05:.2f}–{last - 0.05:.2f} s: {db(out[i:j]):.1f} dB;  first 0.3 s of the impact: {db(out[int(last * SR):int(last * SR) + int(0.3 * SR)]):.1f} dB")
    print(f"first 0.3 s: {db(out[: int(0.3 * SR)]):.1f} dB   peak {np.abs(out).max():.2f}   total {tl['totalFrames']} frames = {total_s:.2f}s")


if __name__ == "__main__":
    build()
