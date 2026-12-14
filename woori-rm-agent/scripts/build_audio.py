#!/usr/bin/env python3
"""Build the sound of the film: a calm, bright bed of music and the interface sounds — no narration.

    python3 scripts/build_audio.py          →  public/audio/track.mp4 (AAC 48 kHz stereo, exactly as long as the film)
                                               output/woori_rm_agent.srt (subtitles = the narration text of timeline.json)

Everything is synthesised here (numpy only), so nothing has to be licensed. A narration voice was not supplied with the
material; when one is recorded it can be mixed over this track — the music leaves room for it.
Picture and sound share src/data/cues.json: click = the cursor presses, pop = something arrives, hit = an accent, tick = a count.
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
SR, FPS = 48000, 30


def find_ffmpeg():
    for pat in ("ffmpeg", "ffmpeg.exe"):
        for h in sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", pat))):
            return h
    return shutil.which("ffmpeg") or sys.exit("ffmpeg not found (run npm install)")


def encode(x, path):
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        with wave.open(w, "w") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(np.repeat((np.clip(x, -1, 1) * 32767).astype(np.int16), 2).tobytes())
        subprocess.run([find_ffmpeg(), "-loglevel", "error", "-y", "-i", w, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-f", "mp4", path], check=True)


def stamp(fr):
    ms = round(fr * 1000 / FPS)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def srt(tl):
    os.makedirs(os.path.join(ROOT, "output"), exist_ok=True)
    with open(os.path.join(ROOT, "output", "woori_rm_agent.srt"), "w", encoding="utf-8") as f:
        for c in tl:
            f.write(f"{c['cut']}\n{stamp(c['start_frame'] + 2)} --> {stamp(c['start_frame'] + c['duration_frames'] - 2)}\n{c['narration']}\n\n")


def build():
    tl = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json"), encoding="utf-8"))
    cues = json.load(open(os.path.join(ROOT, "src", "data", "cues.json"), encoding="utf-8"))
    srt(tl)
    total = max(c["start_frame"] + c["duration_frames"] for c in tl)
    N = int(round(total / FPS * SR))
    T = np.arange(N) / SR
    rng = np.random.default_rng(222)
    start = {c["cut"]: c["start_frame"] / FPS for c in tl}
    scene0 = {}
    for c in tl:
        scene0.setdefault(c["scene"], c["start_frame"] / FPS)
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    tt = lambda d: np.arange(int(d * SR)) / SR
    noise = lambda d: rng.uniform(-1, 1, max(2, int(d * SR)))

    def add(buf, at, sig, g=1.0):
        i0 = int(round(at * SR))
        if 0 <= i0 < len(buf):
            i1 = min(len(buf), i0 + len(sig))
            buf[i0:i1] += g * sig[: i1 - i0]

    def band(x, lo, hi):
        X = np.fft.rfft(x)
        f = np.fft.rfftfreq(len(x), 1 / SR)
        X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
        return np.fft.irfft(X, len(x))

    def room(x, wet=0.3):
        out = x.copy()
        for delay, g in ((0.043, 0.5), (0.079, 0.42), (0.127, 0.34), (0.191, 0.26), (0.283, 0.18), (0.397, 0.12), (0.541, 0.07)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    # ---- instruments ----------------------------------------------------------------------------------------
    def pad(notes, d, bright=0.4):
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.004, 0.0, 0.005):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + m * h + det * 900) / h ** (2.6 - 0.8 * bright) for h in (1, 2, 3, 4))
        a_ = min(0.9, 0.3 * d)
        return out / (3.2 * len(notes)) * np.minimum(1, t / a_) * np.clip((d - t) / a_, 0, 1)

    def pluck(m, d=0.9, bright=0.5, vel=1.0):
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.5 * bright * np.sin(2 * np.pi * 2 * f * t) * np.exp(-6 * t) + 0.25 * bright * np.sin(2 * np.pi * 3 * f * t) * np.exp(-9 * t)
        return x * np.exp(-(3.2 + 2 * bright) * t) * np.minimum(1, t / 0.004) * vel / 1.6

    def bass(m, d, vel=1.0):
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2 * f * t) + 0.25 * np.sin(2 * np.pi * 3 * f * t)
        return np.tanh(x * 1.2) * np.minimum(1, t / 0.008) * np.clip((d - t) / 0.05, 0, 1) * np.exp(-1.6 * t) * vel / 1.6

    def bell(m, d=2.2):
        t = tt(d)
        f = hz(m)
        return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-(1.3 + 1.0 * r) * t) for r, a in ((1, 1.0), (2.0, 0.35), (3.01, 0.16), (4.2, 0.07))) * np.minimum(1, t / 0.004) / 1.5

    def kick():
        t = tt(0.3)
        f = 48 + 110 * np.exp(-30 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.3 * np.sin(2 * ph)) * np.exp(-11 * t)

    def hat():
        t = tt(0.05)
        return band(noise(0.05), 7000, 15000)[: len(t)] * np.exp(-70 * t) * 1.4

    def rim():
        t = tt(0.12)
        return (0.6 * np.sin(2 * np.pi * 820 * t) * np.exp(-60 * t) + band(noise(0.12), 1500, 6000)[: len(t)] * np.exp(-45 * t))

    def click():
        t = tt(0.06)
        x = 0.7 * np.sin(2 * np.pi * 1700 * t) * np.exp(-90 * t)
        n_ = band(noise(0.04), 2000, 8000)[: int(0.018 * SR)]
        x[: len(n_)] += 1.0 * n_ * np.linspace(1, 0, len(n_)) ** 2
        return x

    def pop(m=84):
        t = tt(0.16)
        f = hz(m) * (1 + 0.5 * np.exp(-40 * t))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-26 * t) * np.minimum(1, t / 0.003)

    def tick():
        t = tt(0.05)
        return np.sin(2 * np.pi * 2400 * t) * np.exp(-110 * t) * 0.8

    def air(d=0.7, lo=500, hi=6000):
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.2

    def swell(d=1.6):
        t = tt(d)
        return band(noise(d), 800, 9000)[: len(t)] * (t / d) ** 3 * np.clip((d - t) / 0.03, 0, 1)

    # ---- the plan -------------------------------------------------------------------------------------------
    BPM = 96.0
    B = 60.0 / BPM
    BAR = 4 * B
    CH = [([50, 57, 62, 66, 69, 73], 38), ([47, 59, 62, 66, 69, 74], 35), ([43, 55, 62, 66, 71, 74], 43), ([45, 57, 61, 64, 69, 73], 45)]   # D maj9 · B m7 · G maj7 · A 6
    before = [6, 22, 27, 32, 36]                                        # the BEFORE cuts: the music thins out
    end = {c["cut"]: (c["start_frame"] + c["duration_frames"]) / FPS for c in tl}

    def drive(t):                                                       # how much of the band plays
        if t < start[5] + 1.2:
            return 0.0
        if t >= scene0["SC09"]:
            return 1.0
        for n in before:
            if start[n] <= t < end[n]:
                return 0.2
        return 0.62

    music, drums, fx = np.zeros(N), np.zeros(N), np.zeros(N)
    bars = int(N / SR / BAR) + 1
    for b in range(bars):
        t0 = b * BAR
        notes, root = CH[b % 4]
        dv = drive(t0 + 0.01)
        add(music, t0 - 0.25, pad(notes[1:], BAR + 0.8, 0.3 + 0.3 * dv), 0.5 + 0.12 * dv)
        if dv > 0:
            add(music, t0, bass(root + 12, BAR * 0.95, 1.0), 0.34 * (0.5 + 0.5 * dv))
            if dv > 0.5:
                add(music, t0 + 2.5 * B, bass(root + 12, 1.4 * B, 0.8), 0.24)
        arp = [1, 3, 4, 2, 5, 3, 4, 2] if b % 2 == 0 else [1, 3, 4, 5, 4, 3, 2, 3]
        for k, i in enumerate(arp):                                     # eighth notes over the chord
            tk = t0 + k * B / 2
            g = (0.2 if dv == 0 else 0.26 + 0.14 * dv) * (1.0 if k % 2 == 0 else 0.72)
            if dv == 0 and k % 2:
                continue
            add(music, tk, pluck(notes[i] + 12, 0.8, 0.35 + 0.35 * dv), g)
        for k in range(8):
            tk = t0 + k * B / 2
            d2 = drive(tk)
            if d2 >= 0.5:
                if k in (0, 5):
                    add(drums, tk, kick(), 0.5 * d2)
                if k in (2, 6):
                    add(drums, tk, rim(), 0.26 * d2)
                add(drums, tk, hat(), (0.1 if k % 2 == 0 else 0.16) * d2)

    # scene changes: a breath of air; the turn to the AI Agent (cut 5) and the ending get a swell and a bell
    for s, t in scene0.items():
        if t > 0:
            add(fx, t - 0.3, air(0.8), 0.26)
    add(fx, start[5] + cues["5"]["hit"][0] / FPS - 1.5, swell(1.5), 0.3)
    for n, m in ((5, 86), (35, 81), (41, 83)):
        add(fx, start[n] + cues[str(n)]["hit"][0] / FPS, bell(m), 0.3)
    for k, t in enumerate(cues["42"]["hit"]):
        add(fx, start[42] + t / FPS, bell((78, 81, 86)[k], 3.2), 0.34)
        add(fx, start[42] + t / FPS, pad([62, 66, 69, 74, 78], 3.0, 0.6), 0.25)
    # the interface: what the cursor and the screens do
    scale = [74, 76, 78, 81, 83, 86]
    for n, c in cues.items():
        if not n.isdigit():
            continue
        t0 = start[int(n)]
        for t in c.get("click", []):
            add(fx, t0 + t / FPS, click(), 0.42)
        for k, t in enumerate(c.get("pop", [])):
            add(fx, t0 + t / FPS, pop(scale[k % 6]), 0.2)
        for k, t in enumerate(c.get("tick", [])):
            add(fx, t0 + t / FPS, tick(), 0.3)
            add(fx, t0 + t / FPS, pop(scale[k % 6] - 12), 0.1)
        if n not in ("5", "35", "41", "42"):
            for t in c.get("hit", []):
                add(fx, t0 + t / FPS, bell(81, 1.4), 0.2)
                add(fx, t0 + t / FPS, pop(86), 0.14)

    music = band(room(music, 0.34), 90, 7500)
    mix = music * 0.9 + band(drums, 40, 14000) * 0.55 + room(fx, 0.22) * 0.9
    mix *= np.minimum(1, T / 0.6) * np.clip((N / SR - T) / 1.6, 0, 1)   # in softly, out with the last chord
    mix = np.tanh(mix * 1.25) / 1.25
    mix *= 0.68 / np.max(np.abs(mix))
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    encode(mix, os.path.join(ROOT, "public", "audio", "track.mp4"))
    seg = lambda a, b: 20 * np.log10(np.sqrt(np.mean(mix[int(a * SR):int(b * SR)] ** 2)) + 1e-9)
    print(f"track.mp4  {N / SR:.3f} s   peak {20 * np.log10(np.max(np.abs(mix))):.1f} dBFS   rms {seg(0, N / SR):.1f} dBFS")
    for s, t in scene0.items():
        nxt = min([v for v in scene0.values() if v > t] + [N / SR])
        print(f"  {s}  {t:6.1f}–{nxt:6.1f} s   rms {seg(t, nxt):6.1f} dBFS")


if __name__ == "__main__":
    build()
