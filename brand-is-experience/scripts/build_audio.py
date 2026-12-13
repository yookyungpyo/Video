#!/usr/bin/env python3
"""brand-is-experience — the music, the effects and the subtitle file. Everything is synthesized here (no samples, no
outside music — nothing to license). 120 BPM: one beat = 0.5 s = 15 frames; every cue comes from src/data/timeline.json,
the same file the film reads, so sound and motion cannot drift apart.

Run from brand-is-experience/:   python scripts/build_audio.py     (Python 3 + numpy; ffmpeg comes with Remotion)

Writes  public/audio/track.mp4     the finished mix, exactly as long as the film
        audio/bgm.m4a · sfx.m4a    stems
        subtitles.srt

The arrangement:  0–9 s    restrained: a low pulse, a dark held chord, a tick; a small sound for the logo, the design, the slogan
                  9–13 s   the tension rises: the pulse doubles, a slow rise; three dull strokes as the words are struck out
                  13–17 s  it opens into a warm major chord; a soft beat starts; a bell for EXPERIENCE
                  17–25 s  the rhythm is up: one accent for each moment, four rising notes as the cards pile up
                  25–30 s  the build: half-time drums, a long rise
                  30–35 s  the climax, grand but held back: a hit on "Brand is", the full chord on "Experience.", a long tail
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
        if s.get("rows"):                                      # S07: one line for each moment
            at = [s["cues"]["card1"], s["cues"]["card2"], s["cues"]["card3"], s["to"]]
            for i, r in enumerate(s["rows"]):
                k += 1
                out.append(f"{k}\n{ts(at[i])} --> {ts(at[i + 1])}\n{' '.join(r)}\n")
            continue
        if s["n"] == 10:
            k += 1
            out.append(f"{k}\n{ts(s['cues']['brand'])} --> {ts(s['caption'][0]['at'])}\nBrand is Experience.\n")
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
    rng = np.random.default_rng(35)
    sc = {s["n"]: s for s in tl["scenes"]}
    t0 = lambda n: sc[n]["from"] / FPS
    t1 = lambda n: sc[n]["to"] / FPS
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

    # ---- the arrangement (beat k starts at k × 0.5 s) -------------------------------------------------------
    dr, ba, hm, pd, sfx = np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N)
    beat = lambda k: k * B
    K = lambda t: int(round(t / B))
    wordat = lambda n, li, wi: (sc[n]["caption"][li]["at"] + wi * sc[n]["caption"][li]["step"]) / FPS
    # A — 0–9 s: restrained. A low pulse in C sharp minor, a dark held chord, a quiet tick
    a, b = 0.0, t0(5)
    add(pd, -0.1, pad((37, 49, 56, 61, 64), b - a + 0.6, 0.3), 0.8)
    for k in range(K(a), K(b)):
        add(ba, beat(k), bass(37 if (k // 4) % 2 == 0 else 35, 0.36, 0.8), 0.7)
        add(dr, beat(k) + B / 2, hat(0.04), 0.12)
        if k % 4 == 0:
            add(dr, beat(k), kick(0.25), 0.5)
    add(sfx, 0.0, boom(0.4), 0.5)                              # sound from the first frame
    add(sfx, 0.0, click(900), 0.35)
    for li in range(2):
        for wi in range(2):
            add(sfx, wordat(1, li, wi), pluck((61, 64, 68, 73)[2 * li + wi], 0.9, 0.5), 0.4)
    add(sfx, ct(1, "glow"), bell(80, 2.0), 0.4)                # the question mark
    add(sfx, ct(1, "glow") + 0.06, bell(87, 1.8), 0.25)
    for n in (2, 3, 4):                                        # one cut, one small sound each
        add(sfx, t0(n) - 0.14, air(0.34, 500, 6000), 0.3)
        add(sfx, t0(n), boom(0.2), 0.4)
        add(sfx, t0(n), click(800 + 150 * n), 0.4)
    add(sfx, ct(2, "trace"), glide(ct(2, "lit") - ct(2, "trace"), 600, 1500), 0.14)      # the light runs round the logo
    add(sfx, ct(2, "lit"), bell(88, 1.8), 0.42)
    add(sfx, ct(2, "lit"), click(1800), 0.3)
    add(sfx, ct(3, "word"), air(0.45, 1200, 7000), 0.2)
    add(sfx, ct(3, "word") + 0.3, pluck(73, 0.8, 0.6), 0.35)
    add(sfx, ct(3, "word") + 0.8, pluck(76, 0.8, 0.6), 0.3)
    for i in range(5):                                         # the lamps
        add(sfx, ct(4, "lamps") + i * sc[4]["cues"]["lampStep"] / FPS, click(1200 + 180 * i), 0.4)
        add(sfx, ct(4, "lamps") + i * sc[4]["cues"]["lampStep"] / FPS, pluck(80 + 2 * i, 0.4, 0.8), 0.22)
    for i in range(6):
        add(sfx, ct(4, "word") + i * 2 / FPS, tick(), 0.25)
    # B — 9–13 s: the tension rises
    a, b = t0(5), t0(6)
    add(pd, a - 0.1, pad((37, 49, 56, 61, 63), b - a + 0.1, 0.45), 0.9)
    add(pd, a + 1.5, pad((61, 68, 74), b - a - 1.5, 0.6), 0.45)
    add(sfx, a + 1.0, riser(b - a - 1.1, 45, 150, 0.35), 0.7)
    for k in range(K(a), K(b)):
        prog_ = (k - K(a)) / (K(b) - K(a))
        add(dr, beat(k), kick(0.3), 0.45 + 0.25 * prog_)
        for j in range(2):
            add(ba, beat(k) + j * B / 2, bass(37, 0.2, 0.9), 0.5 + 0.35 * prog_)
            add(dr, beat(k) + j * B / 2 + B / 4, hat(0.035), 0.1 + 0.16 * prog_)
    for i in range(3):                                         # LOGO, DESIGN, SLOGAN struck out
        ts_ = (sc[5]["cues"]["strike"] + i * sc[5]["cues"]["strikeStep"]) / FPS
        add(sfx, ts_, air(0.22, 900, 6000), 0.3)
        add(sfx, ts_ + 0.05, boom(0.15), 0.5)
        add(sfx, ts_ + 0.05, pluck(49 - 2 * i, 0.7, 0.3), 0.5)
    # C — 13–17 s: warm. E major opens, a soft beat starts
    a, b = t0(6), t0(7)
    add(sfx, a - 0.3, air(0.8, 400, 5000), 0.32)               # the warm light sweeps in
    add(pd, a - 0.25, pad((40, 52, 56, 59, 64, 68), 2.3, 0.7), 1.0)
    add(pd, a + 1.9, pad((45, 52, 57, 61, 64, 69), b - a - 1.8, 0.75), 1.0)
    add(ba, a, bass(40, 1.6, 0.7), 0.6)
    wd = ct(6, "word")
    add(sfx, wd, boom(0.5), 0.55)
    for i, m in enumerate((76, 80, 83)):
        add(sfx, wd + 0.05 * i, bell(m, 2.6), 0.4)
    add(sfx, wd, air(0.5, 1500, 8000), 0.2)
    warm = (64, 68, 71, 76, 71, 68, 73, 76)
    for i, k in enumerate(range(K(wd), K(b))):
        add(dr, beat(k), kick(0.4), 0.6)
        if i % 2 == 1:
            add(dr, beat(k), clap(), 0.3)
        add(ba, beat(k), bass(40 if beat(k) < a + 2 else 45, 0.4, 0.8), 0.6)
        for j in range(2):
            add(hm, beat(k) + j * B / 2, pluck(warm[(2 * i + j) % 8], 1.0, 0.5, 0.8), 0.4)
            add(dr, beat(k) + j * B / 2, hat(0.04), 0.14)
    # D — 17–22 s: the rhythm is up; an accent for each moment
    a, b = t0(7), t0(8)
    chords = ((45, 57, 61, 64, 69), (47, 59, 63, 66, 71), (49, 56, 61, 64, 68), (44, 56, 59, 63, 68))
    seg = (b - a) / len(chords)
    for j, ch in enumerate(chords):
        add(pd, a + j * seg - 0.08, pad(ch, seg + 0.16, 0.7), 0.85)
    for i, k in enumerate(range(K(a), K(b))):
        ch = chords[min(len(chords) - 1, int((beat(k) - a) / seg))]
        add(dr, beat(k), kick(0.65), 0.85)
        if i % 2 == 1:
            add(dr, beat(k), clap(), 0.5)
        for j in range(2):
            add(dr, beat(k) + j * B / 2, hat(open_=(j == 1 and i % 4 == 3)), 0.24)
            add(ba, beat(k) + j * B / 2, bass(ch[0] - 12 + (12 if j else 0), 0.21, 0.95), 0.8)
        add(hm, beat(k) + B / 2, pluck(ch[2 + i % 3] + 12, 0.7, 0.6), 0.4)
    for i, q in enumerate(("card1", "card2", "card3")):
        tq = ct(7, q)
        add(sfx, tq - 0.1, air(0.3, 700, 6000), 0.3)
        add(sfx, tq, click(1000 + 250 * i), 0.55)
        add(hm, tq, stab((69 + 2 * i, 73 + 2 * i, 76 + 2 * i), 0.35, 0.8), 0.5)
        if i:
            add(sfx, tq - 14 / FPS, glide(14 / FPS, 500, 1000 + 200 * i), 0.16)        # the lime line is drawn
    # E — 22–25 s: the cards pile up, four rising notes; light when the last one lands
    a, b = t0(8), t0(9)
    add(pd, a - 0.08, pad((45, 57, 61, 64, 69), b - a + 0.2, 0.8), 0.9)
    for i, k in enumerate(range(K(a), K(b))):
        add(dr, beat(k), kick(0.65), 0.85)
        if i % 2 == 1:
            add(dr, beat(k), clap(), 0.5)
        for j in range(2):
            add(dr, beat(k) + j * B / 2, hat(open_=(j == 1 and i % 4 == 3)), 0.24)
            add(ba, beat(k) + j * B / 2, bass(33 + (12 if j else 0), 0.21, 0.95), 0.8)
    for i in range(4):
        ts_ = (sc[8]["cues"]["stack"] + i * sc[8]["cues"]["stackStep"] + sc[8]["cues"]["travel"]) / FPS     # the moment each card lands
        add(sfx, ts_, boom(0.15), 0.45)
        add(sfx, ts_, click(900 + 200 * i), 0.5)
        add(sfx, ts_, pluck((69, 73, 76, 81)[i] + 12, 0.9, 0.8), 0.5)
    fl = ct(8, "flash")
    add(sfx, fl, crash(1.8), 0.35)
    add(sfx, fl, bell(93, 2.4), 0.35)
    add(sfx, b - 0.5, riser(0.5, 90, 240, 0.5), 0.45)
    # F — 25–30 s: the build. Half-time drums, a long rise
    a, b = t0(9), t0(10)
    add(pd, a - 0.08, pad((42, 54, 57, 61, 66), 2.6, 0.8), 1.0)
    add(pd, a + 2.4, pad((44, 56, 59, 63, 68, 71), b - a - 2.3, 0.9), 1.05)
    for i, k in enumerate(range(K(a), K(b))):
        if i % 4 == 0:
            add(dr, beat(k), kick(0.8), 0.9)
        if i % 4 == 2:
            add(dr, beat(k), clap(), 0.6)
        add(ba, beat(k), bass(30 if beat(k) < a + 2.5 else 32, 0.45, 0.9), 0.8)
        for j in range(2):
            add(dr, beat(k) + j * B / 2, hat(0.04), 0.16 + 0.1 * i / max(1, K(b) - K(a)))
            add(hm, beat(k) + j * B / 2, pluck((66, 69, 73, 78, 73, 69)[(2 * i + j) % 6] + (2 if beat(k) >= a + 2.5 else 0), 0.8, 0.5), 0.3 + 0.03 * i)
    add(sfx, ct(9, "light"), bell(85, 2.6), 0.35)
    add(sfx, b - 2.0, riser(2.0, 50, 200, 0.45), 0.85)
    t_ = b - 1.0
    while t_ < b - 0.02:                                       # a quiet roll into the climax
        add(dr, t_, clap(), 0.12 + 0.3 * (t_ - (b - 1.0)))
        t_ += B / 4
    # G — 30–35 s: the climax, grand but held back
    a = t0(10)
    br, ex = ct(10, "brand"), ct(10, "experience")
    add(sfx, a, boom(0.9), 0.8)                                # the drums stop; space
    add(sfx, a, air(1.2, 200, 2400), 0.3)
    add(pd, a - 0.05, pad((37, 49, 56, 61), br - a + 0.2, 0.5), 0.8)
    add(sfx, br, boom(1.0), 0.9)
    add(hm, br, stab((49, 56, 61, 64), 0.9, 0.6), 0.6)
    add(dr, br, kick(0.9), 0.9)
    add(sfx, ex, boom(1.4), 1.1)
    add(sfx, ex, crash(3.4), 0.5)
    add(dr, ex, kick(1.0), 1.0)
    for i, m in enumerate((40, 52, 59, 64, 68, 71, 76, 80)):   # E major, wide
        add(hm, ex + 0.012 * i, pluck(m, 4.6, 0.7), 0.85)
        add(ba, ex, bass(m, 2.6, 0.8), 0.45 if m < 54 else 0.0)
    add(hm, ex, stab((52, 59, 64, 68, 71, 76), 1.8, 0.85), 0.7)
    add(pd, ex - 0.05, pad((40, 52, 59, 64, 68, 71, 76), total_s - ex + 0.3, 0.9), 1.15)
    add(sfx, ex, bell(88, 3.6), 0.4)
    for i, m in enumerate((76, 80, 83, 88, 83, 80)):           # a slow figure under the last lines
        add(hm, ex + 1.0 + i * B, pluck(m, 2.2, 0.5, 0.7), 0.36)
    for li in range(2):
        add(sfx, wordat(10, li, 0), tick(), 0.3)
        add(sfx, wordat(10, li, 0), pluck(88 + 4 * li, 1.4, 0.6), 0.25)
    # levels
    L = lane([(0, 0.7), (t0(5), 0.75), (t0(6) - 0.25, 1.0), (t0(6) - 0.1, 0.55), (t0(6) + 0.6, 0.85), (t0(7), 0.9), (t0(7) + 0.1, 1.0), (t0(9), 1.0), (t0(10) - 0.05, 1.12), (t0(10), 0.9), (ex, 1.15), (total_s + 1, 1.0)])
    music = (0.95 * dr + 0.8 * ba + 0.62 * room(hm, 0.32) + 0.52 * room(pd, 0.36)) * L
    fx = 0.6 * room(sfx, 0.3)
    mix = music + fx
    CEIL = 0.92
    out = CEIL * np.tanh(mix * 1.0 / CEIL)
    g_ = np.abs(out) / np.maximum(np.abs(mix), 1e-9)
    music, fx = music * g_, fx * g_
    scale_ = 0.74 / np.abs(out).max()                          # AAC overshoots on the hits: leave room
    out, music, fx = out * scale_, music * scale_, fx * scale_
    i1 = int(round(total_s * SR))
    fl_ = int(1.2 * SR)
    for x_ in (out, music, fx):
        x_[i1 - fl_:i1] *= np.linspace(1, 0, fl_) ** 1.3
        x_[i1:] = 0
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio"), exist_ok=True)
    encode(out[: i1 + 900], os.path.join(ROOT, "public", "audio", "track.mp4"))
    encode(music[: i1 + 900], os.path.join(ROOT, "audio", "bgm.m4a"))
    encode(fx[: i1 + 900], os.path.join(ROOT, "audio", "sfx.m4a"))
    db = lambda x_: 20 * np.log10(np.sqrt(np.mean(x_ ** 2)) + 1e-9) if len(x_) else -99.0
    print("level scene by scene (RMS dB):")
    for n, s in sc.items():
        i, j = int(s["from"] / FPS * SR), int(s["to"] / FPS * SR)
        print(f"  S{n:02d}  {s['from']:4d}–{s['to']:4d}   {db(out[i:j]):6.1f}")
    print(f"first 0.3 s: {db(out[: int(0.3 * SR)]):.1f} dB   peak {np.abs(out).max():.2f}   total {tl['totalFrames']} frames = {total_s:.2f}s")


if __name__ == "__main__":
    build()
