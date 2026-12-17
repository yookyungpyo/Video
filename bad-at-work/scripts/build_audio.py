#!/usr/bin/env python3
"""bad-at-work — music, effects and the subtitle file. Everything is synthesized here (no samples, no outside music).

Run from bad-at-work/:   python scripts/build_audio.py     (Python 3 + numpy; ffmpeg comes with Remotion)

A dark half-time beat at 120 BPM. Every cue comes from src/data/timeline.json, the same data the film reads:
a bass hit for each scene number, air on the cuts, a punch on the key words; the music stops dead for the freeze
(scene 2) and is cut off before the calm scene 7; the ending is two heavy hits and a held chord.
Writes public/audio/track.mp4, audio/bgm.m4a, audio/sfx.m4a, subtitles.srt.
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
    Dm, Bb, Gm, A_ = (38, 50, 53, 57, 62), (34, 46, 50, 53, 58), (31, 43, 46, 50, 55), (33, 45, 49, 52, 57)
    cue = lambda n, name: sc[n]["cues"][name] / FPS
    line = lambda n, b_, i: sc[n]["caps"][b_]["lines"][i]["at"] / FPS

    def beatbox(a, b, chords, level=1.0, hats=1.0, lead=0.0):
        """a dark half-time beat: kick on one and before three, a clap on three, sub bass under the kick, restless hats"""
        bars = max(1, int(round((b - a) / (4 * B))))
        for j in range(bars):
            ch = chords[j % len(chords)]
            t_ = a + j * 4 * B
            if t_ >= b - 0.05:
                break
            add(pd, t_ - 0.06, pad(ch[1:], 4 * B + 0.2, 0.3), 0.7 * level)
            for bt, hard in ((0, 0.9), (1.5, 0.6), (2.5, 0.7)):
                if t_ + bt * B < b - 0.02:
                    add(dr, t_ + bt * B, kick(hard), 0.9 * level)
                    add(ba, t_ + bt * B, bass(ch[0], 0.5 if bt == 0 else 0.3, 0.9), 0.9 * level)
            if t_ + 2 * B < b - 0.02:
                add(dr, t_ + 2 * B, clap(), 0.55 * level)
            for e in range(8):
                te = t_ + e * B / 2
                if te < b - 0.02:
                    add(dr, te, hat(0.03), 0.13 * hats * (1.0 if e % 2 else 0.7))
                    if hats > 1 and e in (3, 7):
                        add(dr, te + B / 4, hat(0.02), 0.1 * hats)
            if lead:
                for e, m in ((0, ch[4]), (3, ch[3] + 12), (5, ch[4] + 12), (6, ch[2] + 12)):
                    add(hm, t_ + e * B / 2, pluck(m, 0.5, 0.6, 0.8), lead)

    def number(t_):                                            # the scene number: a bass hit
        add(sfx, t_, boom(1.3), 1.1)
        add(dr, t_, kick(1.0), 1.0)
        add(hm, t_, stab((38, 50, 57, 62), 0.6, 0.7), 0.4)

    def punch(t_, g_=0.8):                                     # a key word
        add(sfx, t_, knock(150), 0.7 * g_)
        add(sfx, t_, boom(0.6), 0.6 * g_)
        add(sfx, t_, click(900), 0.3 * g_)

    whoosh = lambda t_, g_=0.4: add(sfx, t_ - 0.2, air(0.4, 500, 7000), g_)

    # S01 — the hook
    add(sfx, 0.0, air(0.45, 700, 9000), 0.5)                   # the slashes
    add(sfx, 0.0, boom(0.8), 0.8)
    add(pd, -0.1, pad((38, 50, 57, 62, 64), 3.2, 0.35), 0.9)
    for k in range(0, 6):
        add(dr, beat(k), kick(0.6), 0.7)
        add(dr, beat(k) + B / 2, hat(0.03), 0.14)
    punch(cue(1, "title"))
    add(sfx, cue(1, "five") - 0.45, riser(0.45, 60, 200, 0.4), 0.6)
    add(sfx, cue(1, "five"), boom(1.8), 1.4)                   # the giant 5
    add(sfx, cue(1, "five"), shock(), 0.4)
    add(dr, cue(1, "five"), kick(1.0), 1.0)
    punch(cue(1, "line2"), 0.7)
    # S02 — busy
    a, fz = t0(2), cue(2, "freeze")
    whoosh(a, 0.5)
    number(cue(2, "num"))
    beatbox(a, fz, (Dm, Dm, Bb), 1.0, hats=1.6, lead=0.22)
    punch(cue(2, "key")); punch(line(2, 0, 1), 0.7)
    t_ = a + 0.3
    while t_ < fz:                                             # the clock and the papers
        add(sfx, t_, tock(1900 + 500 * rng.uniform()), 0.13)
        if rng.uniform() < 0.3:
            add(sfx, t_, air(0.18, 1500, 9000), 0.14)
        t_ += B / 4
    whoosh(cue(2, "whip"), 0.45)
    add(sfx, fz, glide(0.35, 300, 60), 0.45)                   # everything stops
    add(sfx, fz, click(700), 0.5)
    # S03 — reasons why not
    a, b = t0(3), t0(4)
    add(sfx, a, boom(0.9), 0.8)
    number(cue(3, "num"))
    beatbox(a, cue(3, "cover"), (Gm, Dm, A_), 1.0, hats=1.0, lead=0.2)
    punch(cue(3, "key"), 0.6)
    for i in range(9):                                         # a cross for every excuse
        tx = cue(3, "x") + i * sc[3]["cues"]["xStep"] / FPS
        add(sfx, tx, knock(210 + 12 * i), 0.5)
        add(sfx, tx, click(1200 + 80 * i), 0.3)
    for name in ("how", "why"):
        whoosh(cue(3, name), 0.4)
    punch(cue(3, "why") + 0.07, 1.0)
    cv = cue(3, "cover")
    add(sfx, cv, riser(b - cv, 80, 320, 0.6), 0.8)
    t_ = cv
    while t_ < b:
        add(sfx, t_, knock(260), 0.35)
        t_ += 0.045
    # S04 — the task, not the purpose
    a, b = t0(4), t0(5)
    add(sfx, a, boom(1.2), 1.0)
    add(sfx, a, air(0.4, 400, 6000), 0.4)
    number(cue(4, "num"))
    beatbox(a, b - 0.3, (Dm, Bb, Gm), 0.85, hats=0.7, lead=0.0)
    punch(cue(4, "key"))
    add(sfx, cue(4, "gone"), glide(0.6, 900, 300), 0.3)        # the word goes
    add(sfx, cue(4, "dolly"), riser(cue(4, "dollyEnd") - cue(4, "dolly"), 50, 110, 0.15), 0.45)
    t_ = a + 0.4
    while t_ < b - 0.4:                                        # he types on
        add(sfx, t_, tick(), 0.16)
        t_ += B / 4 * (1 if rng.uniform() < 0.7 else 2)
    whoosh(b, 0.5)
    # S05 — complicated
    a, b, col = t0(5), t0(6), cue(5, "collapse")
    number(cue(5, "num"))
    beatbox(a, col, (Gm, A_, Dm), 1.0, hats=1.4, lead=0.24)
    punch(cue(5, "key"))
    for d in range(5):                                         # it branches: more tones every time
        td = cue(5, "grow") + d * 1.0
        for j in range(2 ** min(d, 3)):
            add(sfx, td + 0.05 * j, pluck(62 + 3 * d + 2 * (j % 4), 0.25, 0.9, 0.8), 0.22)
            add(sfx, td + 0.05 * j, click(1500 + 150 * j), 0.14)
    add(sfx, col - 0.5, riser(0.5, 90, 300, 0.5), 0.6)
    add(sfx, col, boom(1.5), 1.2)                              # and down it comes
    add(sfx, col, crash(1.6), 0.4)
    for j in range(9):
        add(sfx, col + 0.06 * j + 0.05, knock(240 - 14 * j), 0.5 - 0.04 * j)
    # S06 — not my fault
    a, cut = t0(6), cue(6, "cut")
    add(sfx, a, boom(1.3), 1.1)
    number(cue(6, "num"))
    beatbox(a, cut, (Dm, Dm, A_), 1.1, hats=1.3, lead=0.2)
    for i, f in enumerate(sc[6]["cues"]["fingers"]):
        whoosh(f / FPS, 0.35)
        add(sfx, f / FPS + 0.22, knock(170 + 20 * i), 0.6)
    punch(cue(6, "key"), 1.0)
    t_ = sc[6]["cues"]["fingers"][0] / FPS
    while t_ < cut - 0.1:                                      # the alarm
        add(sfx, t_, bell(74, 0.3), 0.12)
        t_ += 0.38
    add(sfx, cut, click(600), 0.6)                             # the music is cut off
    # S07 — the contrast: almost nothing
    a, b = t0(7), t0(8)
    add(pd, a + 0.3, pad((38, 50, 57, 62, 65), b - a - 0.6, 0.3), 0.9)
    for i in range(3):
        add(hm, line(7, 0, i), pluck((74, 77, 81)[i], 2.2, 0.25, 0.7), 0.5)
        add(ba, line(7, 0, i), bass(38, 1.2, 0.6), 0.45)
    # S08 — the answer
    r, last = cue(8, "result"), cue(8, "last")
    add(sfx, r - 0.35, riser(0.35, 60, 180, 0.3), 0.5)
    add(sfx, r, boom(1.8), 1.4)
    add(sfx, r, shock(), 0.35)
    add(dr, r, kick(1.0), 1.0)
    add(hm, r, stab((38, 50, 57, 62), 1.0, 0.8), 0.5)
    for i in range(5):                                         # the bars
        tb = cue(8, "bars") + i * sc[8]["cues"]["barStep"] / FPS
        add(sfx, tb, pluck(62 + (0, 3, 7, 10, 12)[i], 0.5, 0.8, 0.9), 0.4)
        add(sfx, tb, knock(160 + 25 * i), 0.4)
    add(sfx, cue(8, "arrow"), riser(last - cue(8, "arrow"), 120, 420, 0.4), 0.6)
    add(sfx, last, boom(2.0), 1.6)                             # the last line
    add(sfx, last, crash(3.2), 0.36)
    add(dr, last, kick(1.0), 1.0)
    add(hm, last, stab((38, 50, 57, 62, 65, 69), 2.4, 0.9), 0.75)
    add(pd, last - 0.05, pad((38, 50, 57, 62, 65), total_s - last + 0.3, 0.6), 1.1)
    add(ba, last, bass(26, 2.4, 0.8), 0.9)
    L = lane([(0, 1.0), (fz, 1.0), (fz + 0.08, 0.0), (t0(3) - 0.02, 0.0), (t0(3), 1.0), (cut, 1.05), (cut + 0.06, 0.0), (t0(7), 0.0), (t0(7) + 0.4, 0.8), (t0(8) - 0.3, 0.8), (t0(8), 0.0), (r - 0.02, 0.0), (r, 1.1), (total_s + 1, 1.1)])
    fxL = lane([(0, 1.0), (cut + 0.1, 1.0), (cut + 0.25, 0.0), (t0(7), 0.0), (t0(7) + 0.1, 1.0), (total_s + 1, 1.0)])
    sfx *= fxL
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
    print(f"first 0.3 s: {db(out[: int(0.3 * SR)]):.1f} dB   peak {np.abs(out).max():.2f}   total {tl['totalFrames']} frames = {total_s:.2f}s")


if __name__ == "__main__":
    build()
