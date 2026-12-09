#!/usr/bin/env python3
"""예쁜 쓰레기 (beautiful-trash) — music, effects, subtitles and the final mix.
Everything is synthesized here (no samples, no outside music — nothing to license). There is no narration.

Run from beautiful-trash/:   python scripts/build_audio.py        (Python 3 + numpy; ffmpeg comes with Remotion)

Reads   src/data/timing.json               scenes, cues and subtitle lines (frames, written by hand)
Writes  public/audio/track.mp4             the finished mix, exactly as long as the film
        audio/bgm.m4a · audio/sfx.m4a      stems (music + machine / hits + effects);  audio/sfx/*.wav  single effects
        subtitles.srt · script.txt         the subtitles with their times / the wording scene by scene

Every sound sits on a cue of timing.json, so picture and sound move together when a cue is moved.
  S1  a spotlight is switched on, a dark chord, the tick of a watch; a heavy bass impact on "쓰레기다."
  S2  brighter chord, a digital signal for every panel
  S3  the watch runs four times as fast, three signals; the music holds its breath — the mouse click — a bass punch
  S4  a low cluster and a heartbeat; one deep hit per question
  S5  a warm chord; under "아무런 가치가 없을 수도 있다" the music sinks away
  S6  the machine: one metal hit per item on the belt, faster and faster (the same curve as the picture); machine + bass on "가치 없는"
  S7  the chord climbs bar by bar, a pulse on every beat, a riser; an impact on "판단하는 능력"
  S8  the opening again; the music is cut, about 0.6 s of silence, the heaviest impact on "쓰레기다.", the light goes out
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
FPS = 30


def find_ffmpeg():
    for pat in ("ffmpeg", "ffmpeg.exe"):
        for h in sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", pat))):
            return h
    return shutil.which("ffmpeg") or sys.exit("ffmpeg not found (run npm install)")


FFMPEG = find_ffmpeg()


def write_wav(x, path):
    with wave.open(path, "w") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def encode(x, path):
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        write_wav(x, w)
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", w, "-ac", "2", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-f", "mp4", path], check=True)   # -f: this ffmpeg build does not know ".m4a"




def srt(tm):
    ts = lambda f: "%02d:%02d:%02d,%03d" % (f // 108000, f // 1800 % 60, f // 30 % 60, round(f % 30 * 1000 / 30))
    strip = lambda s: s.replace("{", "").replace("}", "").replace("[", "").replace("]", "")
    out, k = [], 0
    for s in tm["scenes"]:
        ls = s["lines"]
        for i, l in enumerate(ls):
            a = s["from"] + s["cues"][l["cue"]]
            b = s["from"] + s["cues"][ls[i + 1]["cue"]] if i + 1 < len(ls) else (tm["totalFrames"] if s is tm["scenes"][-1] else s["to"])
            k += 1
            out.append(f"{k}\n{ts(a)} --> {ts(b)}\n{strip(l['text'])}\n")
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))
    with open(os.path.join(ROOT, "script.txt"), "w", encoding="utf-8") as f:
        f.write("\n\n".join(f"Scene {s['n']:02d} — {s['title']}\n" + "\n".join(strip(l["text"]) for l in s["lines"]) for s in tm["scenes"]) + "\n")


def build():
    tm = json.load(open(os.path.join(ROOT, "src", "data", "timing.json"), encoding="utf-8"))
    srt(tm)
    total_s = tm["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(88)
    sc = {s["n"]: s for s in tm["scenes"]}
    t0 = lambda n: sc[n]["from"] / FPS
    t1 = lambda n: sc[n]["to"] / FPS
    ct = lambda n, name: (sc[n]["from"] + sc[n]["cues"][name]) / FPS
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    BEAT = 0.75                                              # 80 bpm — the tick of an expensive watch

    def tt(d):
        return np.arange(int(d * SR)) / SR

    def add(buf, at, sig, g=1.0):
        i0 = int(round(at * SR))
        if i0 < 0:
            sig, i0 = sig[-i0:], 0
        if i0 < len(buf):
            i1 = min(len(buf), i0 + len(sig))
            buf[i0:i1] += g * sig[: i1 - i0]

    def noise(d):
        return rng.uniform(-1, 1, max(2, int(d * SR)))

    def band(x, lo, hi):
        X = np.fft.rfft(x)
        f = np.fft.rfftfreq(len(x), 1 / SR)
        X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
        return np.fft.irfft(X, len(x))

    def lane(points):
        ts_, vs = zip(*points)
        return np.interp(T, ts_, vs)

    def room(x, wet=0.2):
        out = x.copy()
        for delay, g in ((0.043, 0.5), (0.071, 0.4), (0.113, 0.3), (0.167, 0.2), (0.241, 0.12), (0.337, 0.08)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    # ---- instruments ----------------------------------------------------------------------------------------
    def pad(notes, d, bright=0.5, att=0.5):                  # a slow, dark chord
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.004, 0.0, 0.005):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + m * h) / h ** (2.4 - 0.7 * bright) for h in (1, 2, 3, 4, 5))
        env = np.minimum(1, t / (att * min(1, d))) * np.clip((d - t) / (0.4 * min(1, d)), 0, 1)
        return band(out / (3.4 * len(notes)) * env, 120, 2200 + 3000 * bright)

    def sub(d=0.7, f0=48.0):                                 # a deep pulse (with overtones, so that a phone can play it)
        t = tt(d)
        f = f0 + 40 * np.exp(-18 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.exp(-6.0 * t) * np.minimum(1, t / 0.003)

    def impact(d=2.4):                                       # the heavy one
        t = tt(d)
        f = 34 + 76 * np.exp(-9 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        low = np.tanh(1.7 * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.28 * np.sin(3 * ph))) * np.exp(-2.2 * t)
        thud = band(noise(d), 110, 1500)[: len(t)] * np.exp(-13 * t)
        air = band(noise(d), 2500, 10000)[: len(t)] * np.exp(-4.0 * t) * 0.2
        return (low + 0.75 * thud + air) * np.minimum(1, t / 0.002)

    def tick(hi=True):                                       # a watch: tick (higher) and tock
        t = tt(0.07)
        f = 2900 if hi else 2200
        return (np.sin(2 * np.pi * f * t) * np.exp(-120 * t) + 0.5 * band(noise(0.07), 2500, 9000)[: len(t)] * np.exp(-220 * t)) * np.minimum(1, t / 0.0006)

    def bell(m, d=2.0):                                      # a small gold shimmer
        t = tt(d)
        f = hz(m)
        return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-(1.6 + 1.2 * r) * t) for r, a in ((1, 1.0), (2.76, 0.45), (5.4, 0.22), (8.93, 0.1))) * np.minimum(1, t / 0.002) / 1.6

    def blip(m, d=0.16):                                     # a digital signal
        t = tt(d)
        f = hz(m)
        return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t)) * np.exp(-24 * t) * np.minimum(1, t / 0.002)

    def mouse():                                             # a mouse button: press and release, 60 ms apart
        out = np.zeros(int(0.2 * SR))
        for at, f, g in ((0.0, 3300, 1.0), (0.062, 2500, 0.6)):
            t = tt(0.05)
            x = (np.sin(2 * np.pi * f * t) * np.exp(-260 * t) + 0.9 * band(noise(0.05), 1800, 9000)[: len(t)] * np.exp(-420 * t) + 0.5 * np.sin(2 * np.pi * 420 * t) * np.exp(-160 * t)) * np.minimum(1, t / 0.0004)
            out[int(at * SR): int(at * SR) + len(x)] += g * x
        return out

    def whoosh(d=0.4, lo=500, hi=6000):
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.2

    def clank(g=1.0):                                        # machine: a metal hit with a low thud
        t = tt(0.28)
        metal = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-k * t) for f, a, k in ((523, 0.5, 28), (1187, 0.4, 34), (1873, 0.3, 42), (2931, 0.2, 55)))
        return (metal * g + 0.8 * band(noise(0.28), 300, 4000)[: len(t)] * np.exp(-60 * t) + 0.9 * np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-50 * t)) / SR) * np.exp(-16 * t)) * np.minimum(1, t / 0.001)

    def hiss(d=0.09):                                        # pneumatic
        t = tt(d)
        return band(noise(d), 3500, 12000)[: len(t)] * np.exp(-30 * t) * np.minimum(1, t / 0.004)

    def switch():                                            # a spotlight is switched on: a relay and the hum of the lamp
        t = tt(1.4)
        relay = (band(noise(1.4), 700, 5000)[: len(t)] * np.exp(-150 * t) + np.sin(2 * np.pi * 180 * t) * np.exp(-60 * t))
        hum = (np.sin(2 * np.pi * 110 * t) + 0.5 * np.sin(2 * np.pi * 220 * t) + 0.25 * np.sin(2 * np.pi * 330 * t)) * np.minimum(1, t / 0.25) * np.exp(-2.2 * t) * 0.35
        return relay + hum

    def powerdown(d=1.6):                                    # the light goes out
        t = tt(d)
        f = 240 * np.exp(-2.6 * t) + 38
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.exp(-2.4 * t) * np.minimum(1, t / 0.004) + band(noise(d), 600, 4000)[: len(t)] * np.exp(-120 * t)

    FX = {"mouse": mouse(), "impact": impact(), "clank": clank(), "switch": switch(), "tick": tick(), "blip": blip(84), "powerdown": powerdown()}

    # ---- the score ------------------------------------------------------------------------------------------
    stop = ct(8, "stop")
    music, ticks = np.zeros(N), np.zeros(N)
    # chords per scene: (notes, brightness, level)
    CH = {1: ((38, 50, 57, 62, 65), 0.25, 0.9), 2: ((46, 58, 62, 65, 69), 0.75, 0.9), 3: ((43, 55, 62, 65, 70), 0.7, 0.8), 4: ((38, 45, 51, 56), 0.12, 0.85),
          5: ((41, 53, 57, 60, 67), 0.5, 0.85), 6: ((38, 45, 50), 0.2, 0.6), 7: ((46, 53, 58, 62, 65), 0.6, 0.9), 8: ((38, 50, 57, 62, 65), 0.25, 0.9)}
    BAR = 4 * BEAT
    for n in sc:
        notes, bright, g = CH[n]
        a, b = t0(n), min(t1(n), stop + 0.2)
        k = 0
        while a + k * BAR < b:
            seq = notes if n != 7 else tuple(m + (0, 2, 4, 5)[min(3, k)] for m in notes)        # scene 7 climbs bar by bar
            add(music, a + k * BAR, pad(seq, min(BAR + 0.5, b - a - k * BAR + 0.5), bright + (0.12 * k if n == 7 else 0)), g * (1 + 0.15 * k if n == 7 else 1))
            if n in (1, 2, 5, 8):
                add(music, a + k * BAR, sub(0.8), 0.55)
            k += 1
    # scene 4: a heartbeat under the questions;  scene 7: a pulse on every beat that grows
    k = 0
    while t0(4) + 0.3 + k * 1.5 < t1(4):
        add(music, t0(4) + 0.3 + k * 1.5, sub(0.6, 44), 0.75)
        add(music, t0(4) + 0.3 + k * 1.5 + 0.28, sub(0.5, 44), 0.45)
        k += 1
    k = 0
    while t0(7) + k * BEAT < t1(7):
        add(music, t0(7) + k * BEAT, sub(0.5), 0.3 + 0.5 * k * BEAT / (t1(7) - t0(7)))
        k += 1
    r = tt(t1(7) - ct(7, "what"))
    add(music, ct(7, "what"), band(noise(len(r) / SR), 500, 7000)[: len(r)] * (r / r[-1]) ** 2.5, 0.22)                   # a slow riser into scene 8
    # the watch: (scene, interval in beats, level)
    for n, step, g in ((1, 1, 0.5), (2, 0.5, 0.45), (3, 0.25, 0.4), (4, 2, 0.3), (5, 1, 0.4), (7, 0.5, 0.5), (8, 1, 0.5)):
        a, b = t0(n), t1(n)
        if n == 3:
            b = ct(3, "click") - 0.2
        if n == 8:
            b = stop - 0.05
        k = 0
        while a + k * step * BEAT < b:
            lvl = g * (0.5 + 0.9 * k * step * BEAT / (b - a)) if n == 7 else g
            add(ticks, a + k * step * BEAT, tick(k % 2 == 0), lvl)
            k += 1
    music = 0.9 * room(music, 0.3) + 0.5 * room(ticks, 0.12)
    # level of the music: down for a breath before the click, away under "no value at all", cut at the stop
    L = lane([(0, 1.0), (ct(3, "click") - 0.25, 1.0), (ct(3, "click") - 0.08, 0.0), (ct(3, "click") + 0.5, 0.0), (ct(3, "click") + 1.2, 0.9),
              (ct(5, "l3") - 0.1, 1.0), (ct(5, "l3") + 0.7, 0.22), (t1(5) - 0.15, 0.22), (t1(5) + 0.05, 1.0),
              (stop - 0.04, 1.0), (stop, 0.0), (total_s + 1, 0.0)])
    music *= L

    # ---- the machine of scene 6: one hit per item on the belt, the same curve as the picture (beltPhase) ----
    mach = np.zeros(N)
    a = t0(6)
    D6 = sc[6]["to"] - sc[6]["from"]
    phase = lambda k: 0.022 * k + 0.00011 * k * k
    nxt = 1.0
    hum_t = tt(t1(6) - a)
    hum = band(np.sign(np.sin(2 * np.pi * np.cumsum(92 + 60 * (hum_t / hum_t[-1]) ** 1.5) / SR)), 80, 900) * np.minimum(1, hum_t / 0.2) * np.clip((hum_t[-1] - hum_t) / 0.15, 0, 1)
    add(mach, a, hum, 0.16)
    hard = sc[6]["cues"]["l3"]
    for k in range(D6 * 8):
        kk = k / 8
        if phase(kk) >= nxt:
            i = int(nxt)
            add(mach, a + kk / FPS, clank(1.0 if kk < hard else 1.5), 0.55 if kk < hard else 0.8)
            add(mach, a + kk / FPS, sub(0.3, 55), 0.5 if i % 2 else 0.25)
            nxt += 1.0
        if phase(kk) >= nxt - 0.5 and phase((k - 1) / 8) < nxt - 0.5:
            add(mach, a + kk / FPS, hiss(), 0.35)
    mach = room(mach, 0.22)

    # ---- hits and effects on the picture --------------------------------------------------------------------
    sting, sfx = np.zeros(N), np.zeros(N)
    add(sfx, 0.0, switch(), 0.9)                                                                   # the spotlight comes on
    add(sting, 0.0, sub(1.2, 42), 0.8)
    add(sting, 0.35, bell(86), 0.35)
    add(sting, ct(1, "l2"), bell(81), 0.25)
    add(sting, ct(1, "hit"), impact(2.6), 1.5)                                                     # "쓰레기다."
    add(sting, ct(1, "hit"), pad((26, 38, 45, 50), 2.4, 0.3, att=0.02), 1.0)
    for n in sc:                                                                                   # the transitions
        e = sc[n]["enter"]
        if n == 1:
            continue
        if e in ("wipe", "sweep"):
            add(sfx, t0(n) - 0.14, whoosh(0.38, 900, 9000), 0.55)
        elif e == "focus":
            add(sfx, t0(n) - 0.18, whoosh(0.5, 250, 2400), 0.6)
        elif e == "cut":
            add(sfx, t0(n), clank(1.3), 0.9)
        elif e == "light":
            add(sfx, t0(n), switch(), 0.9)
            add(sting, t0(n), sub(1.2, 42), 0.8)
    for i, k in enumerate(("p1", "p2", "p3", "p4")):                                               # scene 2: a digital signal for every panel
        add(sfx, ct(2, k), blip((79, 83, 86, 91)[i]), 0.5)
        add(sfx, ct(2, k) + 0.07, blip((79, 83, 86, 91)[i] + 12, 0.1), 0.25)
    add(sting, ct(2, "l2"), bell(88), 0.3)
    for i, k in enumerate("abc"):                                                                  # scene 3: three panels, three signals
        add(sfx, ct(3, k), blip((84, 88, 91)[i], 0.12), 0.6)
        add(sfx, ct(3, k), whoosh(0.16, 2000, 10000), 0.3)
    add(sfx, ct(3, "click"), mouse(), 1.5)                                                         # 딸각 — on the frame the word lands
    add(sting, ct(3, "click") + 0.02, sub(0.9, 50), 1.1)
    for i, k in enumerate(("q1", "q2", "q3")):                                                     # scene 4: a low hit for every question
        add(sting, ct(4, k), sub(1.4, 40), 0.95 + 0.12 * i)
        add(sting, ct(4, k), pad((26 + 0, 38, 44 + i), 2.2, 0.1, att=0.05), 0.6)
    add(sting, ct(5, "l1"), bell(84), 0.22)
    add(sting, ct(5, "l3"), sub(1.3, 40), 0.7)
    add(sting, ct(6, "l3"), impact(1.8), 1.15)                                                     # "가치 없는 결과물도": machine and bass
    add(sfx, ct(6, "l3"), clank(1.6), 1.0)
    add(sting, ct(7, "what"), bell(81), 0.3)
    add(sting, ct(7, "why"), bell(84), 0.3)
    add(sting, ct(7, "judge"), impact(2.0), 1.0)
    add(sting, ct(7, "judge"), bell(88, 2.4), 0.35)
    add(sting, ct(8, "l3"), sub(1.0, 44), 0.6)
    add(sting, ct(8, "t1"), bell(86), 0.3)
    # the ending: the music is cut at `stop`, silence, then the verdict — and the light goes out
    add(sting, ct(8, "hit"), impact(3.2), 1.9)
    add(sting, ct(8, "hit"), pad((26, 38, 45, 50), 3.0, 0.3, att=0.02), 1.1)
    add(sfx, ct(8, "dark"), powerdown(), 0.8)
    gate = lane([(0, 1.0), (stop - 0.03, 1.0), (stop, 0.0), (ct(8, "hit") - 0.01, 0.0), (ct(8, "hit"), 1.0), (total_s + 1, 1.0)])   # nothing rings into the silence

    mus = 0.5 * music + 0.5 * mach * L
    fx = (0.62 * room(sting, 0.22) + 0.42 * room(sfx, 0.15)) * gate
    mix = mus * gate + fx
    out = np.tanh(mix * 1.25)
    out *= 0.9 / np.abs(out).max()
    i1 = int(round(total_s * SR))
    fl = int(0.35 * SR)
    for x_ in (out, mus, fx):
        x_[i1 - fl:i1] *= np.linspace(1, 0, fl)
        x_[i1:] = 0
    out, mus, fx = out[:i1 + 900], mus[:i1 + 900], fx[:i1 + 900]
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio", "sfx"), exist_ok=True)
    encode(out, os.path.join(ROOT, "public", "audio", "track.mp4"))
    encode(mus, os.path.join(ROOT, "audio", "bgm.m4a"))
    encode(fx, os.path.join(ROOT, "audio", "sfx.m4a"))
    for name, s_ in FX.items():
        write_wav(0.8 * s_ / (np.abs(s_).max() + 1e-9), os.path.join(ROOT, "audio", "sfx", f"{name}.wav"))

    db = lambda x_: 20 * np.log10(np.sqrt(np.mean(x_ ** 2)) + 1e-9) if len(x_) else -99.0
    print("levels of the mix (dB RMS / peak):")
    for n, s in sc.items():
        i, j = int(s["from"] / FPS * SR), int(s["to"] / FPS * SR)
        print(f"  S{n:02d}  {s['from']:4d}–{s['to']:4d}   {db(out[i:j]):6.1f} / {np.abs(out[i:j]).max():.2f}   {s['title']}")
    i, j = int(stop * SR), int(ct(8, "hit") * SR)
    print(f"  silence before the verdict: {stop:.2f}–{ct(8, 'hit'):.2f} s ({(j - i) / SR:.2f} s)  {db(out[i:j]):6.1f} dB")
    print(f"peak {np.abs(out).max():.2f}   total {tm['totalFrames']} frames = {total_s:.2f}s")


if __name__ == "__main__":
    build()
