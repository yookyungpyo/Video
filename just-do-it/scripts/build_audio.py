#!/usr/bin/env python3
"""난 그냥 해 (just-do-it) — music, effects, subtitles and the final mix.
Everything is synthesized here (no samples, no outside music — nothing to license) — also the voice: nobody
speaks; the character "says" every subtitle in an alien language (one short sung sound per Korean syllable).

Run from just-do-it/:   python scripts/build_audio.py        (Python 3 + numpy; ffmpeg comes with Remotion)

Reads   src/data/timing.json               scenes, cues and subtitle pieces (frames, written by hand)
Writes  public/audio/track.mp4             the finished mix, exactly as long as the film
        audio/voice.m4a · bgm.m4a · sfx.m4a   stems (the alien voice / the beat / hits and effects);  audio/sfx/*.wav  single effects
        subtitles.srt · script.txt         the subtitles with their times / the wording scene by scene

The beat: 112.5 bpm (one beat = 16 frames), minimal and dry. It grows scene by scene:
  S1 hats and a bass note, the kick from the first "해." · S2 the full kick · S3 + bass line · S4 + rim · S5 + a plucked figure · S6 the figure climbs, a riser
  S7 everything · S8 half time, a warm chord, the three last words on three rising notes, a soft last chord.
The signature: every "해." is the same sound — a short heavy hit (a deep drop, a wooden knock, a clap of air) — on a beat.
Effects per scene: alarm, keyboard, a breath for every push-up, pencil, steps, two steps on the stairs, a bright and a dull note.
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
    out, k = [], 0
    for s in tm["scenes"]:
        ls = s["lines"]
        for i, l in enumerate(ls):
            a = s["from"] + s["cues"][l["cue"]]
            b = s["from"] + s["cues"][ls[i + 1]["cue"]] if i + 1 < len(ls) else s["to"]
            k += 1
            out.append(f"{k}\n{ts(a)} --> {ts(b)}\n{l['text']}\n")
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))
    with open(os.path.join(ROOT, "script.txt"), "w", encoding="utf-8") as f:
        f.write("\n\n".join(f"Scene {s['n']:02d} — {s['title']}\n" + " ".join(l["text"].replace("\n", " ") for l in s["lines"]) for s in tm["scenes"]) + "\n")


def build():
    tm = json.load(open(os.path.join(ROOT, "src", "data", "timing.json"), encoding="utf-8"))
    srt(tm)
    total_s = tm["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(1125)
    sc = {s["n"]: s for s in tm["scenes"]}
    t0 = lambda n: sc[n]["from"] / FPS
    t1 = lambda n: sc[n]["to"] / FPS
    ct = lambda n, name: (sc[n]["from"] + sc[n]["cues"][name]) / FPS
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    BEAT = 16 / FPS                                          # 112.5 bpm
    S16 = BEAT / 4
    hits = [(s["from"] + v) / FPS for s in tm["scenes"] for k, v in s["cues"].items() if k.startswith("hae")]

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
        for delay, g in ((0.031, 0.5), (0.057, 0.38), (0.093, 0.27), (0.141, 0.18), (0.211, 0.1)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    # ---- the kit --------------------------------------------------------------------------------------------
    def kick():
        t = tt(0.28)
        f = 46 + 95 * np.exp(-32 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.35 * np.sin(2 * ph)) * np.exp(-10 * t) * np.minimum(1, t / 0.002)

    def hat(open_=False):
        d = 0.14 if open_ else 0.035
        t = tt(d)
        return band(noise(d), 7000, 16000)[: len(t)] * np.exp(-(24 if open_ else 110) * t)

    def rim():
        t = tt(0.08)
        return (np.sin(2 * np.pi * 880 * t) * np.exp(-70 * t) + 0.6 * band(noise(0.08), 1500, 6000)[: len(t)] * np.exp(-90 * t)) * np.minimum(1, t / 0.0008)

    def clap():
        t = tt(0.16)
        e = sum(np.exp(-90 * np.abs(t - d_)) for d_ in (0.0, 0.011, 0.023)) * np.exp(-14 * t)
        return band(noise(0.16), 900, 7000)[: len(t)] * e * 0.7

    def bass(m, d=0.2):
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(4 * np.pi * f * t) + 0.22 * np.sin(6 * np.pi * f * t + 0.4)
        return np.tanh(1.3 * x) / 1.4 * np.minimum(1, t / 0.006) * np.clip((d - t) / 0.03, 0, 1) * (0.55 + 0.45 * np.exp(-6 * t))

    def pluck(m, d=0.2, bright=1.0):                         # a round, soft marimba-like note — the "말랑" of the picture
        t = tt(d)
        f = hz(m)
        return (np.sin(2 * np.pi * f * t) + 0.3 * bright * np.sin(2 * np.pi * 4 * f * t) * np.exp(-30 * t) + 0.15 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-(13 - 3 * bright) * t) * np.minimum(1, t / 0.003)

    def pad(notes, d, bright=0.5):
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.004, 0.0, 0.005):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + m * h) / h ** (2.4 - 0.7 * bright) for h in (1, 2, 3, 4))
        env = np.minimum(1, t / (0.4 * min(1, d))) * np.clip((d - t) / (0.5 * min(1, d)), 0, 1)
        return band(out / (3.2 * len(notes)) * env, 150, 2400 + 2600 * bright)

    # ---- the signature: "해." -------------------------------------------------------------------------------
    def hae():
        d = 0.5
        t = tt(d)
        f = 40 + 70 * np.exp(-22 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        low = np.tanh(1.8 * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph))) * np.exp(-8 * t)      # the deep drop
        knock = (np.sin(2 * np.pi * 620 * t) + 0.5 * np.sin(2 * np.pi * 1240 * t)) * np.exp(-55 * t)             # a wooden knock
        air = band(noise(d), 1200, 7000)[: len(t)] * np.exp(-38 * t)                                            # a clap of air
        return (low + 0.55 * knock + 0.6 * air) * np.minimum(1, t / 0.0015)

    # ---- effects --------------------------------------------------------------------------------------------
    def beep():                                              # the alarm
        t = tt(0.09)
        return (np.sign(np.sin(2 * np.pi * 1960 * t)) * 0.5 + np.sin(2 * np.pi * 1960 * t)) * np.minimum(1, t / 0.002) * np.clip((0.09 - t) / 0.01, 0, 1) * 0.5

    def key():                                               # a keyboard key
        t = tt(0.05)
        return (band(noise(0.05), 1500, 7000)[: len(t)] * np.exp(-140 * t) + 0.4 * np.sin(2 * np.pi * (300 + 200 * rng.random()) * t) * np.exp(-90 * t)) * np.minimum(1, t / 0.0006)

    def breath(d=0.4, up=True):                              # an effort
        t = tt(d)
        c = band(noise(d), 500, 3500 if up else 2200)[: len(t)]
        return c * np.sin(np.pi * t / d) ** (1.4 if up else 2.4)

    def scratch(d=0.22):                                     # a pencil stroke
        t = tt(d)
        return band(noise(d), 2500, 9000)[: len(t)] * np.sin(np.pi * t / d) ** 0.7 * (0.6 + 0.4 * np.sin(2 * np.pi * 34 * t))

    def step(soft=1.0):                                      # a soft, round foot
        t = tt(0.16)
        return (np.sin(2 * np.pi * np.cumsum(95 + 80 * np.exp(-40 * t)) / SR) * np.exp(-24 * t) + 0.35 * soft * band(noise(0.16), 400, 2500)[: len(t)] * np.exp(-60 * t)) * np.minimum(1, t / 0.002)

    def whoosh(d=0.3, lo=600, hi=6000):
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.2

    FX = {"hae": hae(), "beep": beep(), "key": key(), "breath": breath(), "scratch": scratch(), "step": step()}

    # ---- the voice: an alien language ---------------------------------------------------------------------------
    # Nobody speaks; the little character "says" every subtitle in its own language. Each Korean syllable becomes one
    # short sung sound: its vowel decides the colour (two formants), its first consonant the attack, and the melody of a
    # line comes from the letters themselves — so the same words always sound the same. "해." is always the same sound.
    VOWEL = {0: (850, 1350), 1: (620, 1950), 2: (850, 1350), 3: (620, 1950), 4: (620, 1050), 5: (520, 2050), 6: (620, 1050), 7: (520, 2050), 8: (460, 820), 9: (700, 1150), 10: (560, 1700),
             11: (460, 1900), 12: (460, 820), 13: (360, 820), 14: (520, 950), 15: (480, 1800), 16: (320, 2150), 17: (360, 820), 18: (370, 1450), 19: (340, 1900), 20: (300, 2350)}
    GLIDE = {2, 3, 6, 7, 12, 17}                              # ㅑ ㅒ ㅕ ㅖ ㅛ ㅠ start from "i"
    HARD = {0, 1, 3, 4, 7, 8, 12, 13, 14, 15, 16, 17}         # ㄱ ㄲ ㄷ ㄸ ㅂ ㅃ ㅈ ㅉ ㅊ ㅋ ㅌ ㅍ: a little burst
    HISS = {9, 10, 18}                                        # ㅅ ㅆ ㅎ: air first
    SCALE = (0, 2, 4, 7, 9, 12, 7, 4)                         # the melody walks over a pentatonic scale

    def syllable(ch, d, f_a, f_b, loud=1.0):
        """one syllable of the alien voice: d seconds, pitch gliding from f_a to f_b (Hz)"""
        code = ord(ch) - 0xAC00
        cho, jung = (code // 588, (code % 588) // 28) if 0 <= code < 11172 else (11, 18)
        t = tt(d)
        f0 = f_a + (f_b - f_a) * (t / d) ** 0.7
        f0 = f0 * (1 + 0.012 * np.sin(2 * np.pi * 9 * t))
        ph = 2 * np.pi * np.cumsum(f0) / SR
        F1, F2 = VOWEL[jung]
        g1 = np.linspace(0.45, 1, len(t)) ** 0.6 if jung in GLIDE else 1.0          # y-glide: the first formant opens
        k_ = 1.22                                                                   # a small creature: everything a little higher
        out = np.zeros(len(t))
        fm = float(np.mean(f0))
        for h in range(1, 14):
            fh = h * fm
            amp = 1.0 / (1 + ((fh - F1 * k_ * (g1 if np.isscalar(g1) else float(np.mean(g1)))) / 130) ** 2) + 0.7 / (1 + ((fh - F2 * k_) / 190) ** 2) + 0.18 / (1 + ((fh - 3300) / 300) ** 2)
            out += amp * np.sin(h * ph) / h ** 0.35
        out *= 0.5 + 0.5 * np.sin(2 * np.pi * 61 * t + 1.0) ** 2 * 0.55 + 0.45 * 0.5              # a slight flutter in the throat — not a human voice
        env = np.minimum(1, t / 0.012) * np.clip((d - t) / (0.35 * d), 0, 1) ** 0.8
        out = out / (np.abs(out).max() + 1e-9) * env
        if cho in HARD:
            out[: int(0.02 * SR)] += 0.5 * band(noise(0.02), 1500, 7000)[: int(0.02 * SR)] * np.linspace(1, 0, int(0.02 * SR))
        elif cho in HISS:
            n_ = int(min(0.05, d * 0.4) * SR)
            out[:n_] = out[:n_] * np.linspace(0.2, 1, n_) + 0.45 * band(noise(n_ / SR), 3500, 9000)[:n_] * np.sin(np.linspace(0, np.pi, n_))
        return out * loud

    def hae_voice():                                         # the alien "해.": always this one — firm, falling, a little longer
        return syllable("해", 0.3, 415, 262, 1.25)

    def say(text, at, room_s):
        """place a line: one sound per syllable, as fast as the alien talks, never longer than room_s"""
        chars = [c for c in text.replace("\n", " ") if c not in ".,?!"]
        n_s = sum(1 for c in chars if c != " ")
        if n_s == 0:
            return
        step = min(0.135, (room_s - 0.04 * chars.count(" ")) / n_s)
        t_, i = at, 0
        for c in chars:
            if c == " ":
                t_ += 0.04
                continue
            sem = SCALE[(ord(c) + i) % len(SCALE)] - 2.2 * i / max(1, n_s - 1)                       # the line sinks a little towards its end
            f = 330 * 2 ** (sem / 12)
            last = i == n_s - 1
            add(alien, t_, syllable(c, step * (1.5 if last else 0.92), f * 1.03, f * (0.84 if last else 0.98)), 0.9)
            t_ += step
            i += 1

    alien = np.zeros(N)
    for s_ in tm["scenes"]:
        ls = s_["lines"]
        for i, l in enumerate(ls):
            at = (s_["from"] + s_["cues"][l["cue"]]) / FPS
            nxt = (s_["from"] + s_["cues"][ls[i + 1]["cue"]]) / FPS if i + 1 < len(ls) else s_["to"] / FPS
            if l["cue"].startswith("hae"):
                add(alien, at, hae_voice(), 1.0)
            else:
                say(l["text"], at + 0.03, max(0.2, nxt - at - 0.12))
    FX_VOICE = hae_voice()

    # ---- the beat -------------------------------------------------------------------------------------------
    drums, bs, mel, pads = (np.zeros(N) for _ in range(4))
    scene_of = lambda t: max(n for n in sc if t0(n) <= t + 1e-6)
    ROOTS = {1: 45, 2: 45, 3: 45, 4: 41, 5: 43, 6: 45, 7: 41, 8: 48}                       # A, A, A, F, G, A, F, C
    FIG = {5: (69, 72, 76, 72, 79, 76, 72, 76), 6: (69, 72, 76, 79, 81, 79, 76, 84), 7: (65, 69, 72, 76, 77, 76, 72, 69), 8: (72, 76, 79, 84)}
    nb = int(total_s / BEAT)
    for b in range(nb):
        t = b * BEAT
        n = scene_of(t)
        late = n == 8 and t >= ct(8, "then") - 1e-6
        for k in range(4):
            ts_ = t + k * S16
            if (n >= 2 or t >= hits[0] - 1e-6) and not late and k == 0:                   # the kick starts with the first "해."
                add(drums, ts_, kick(), 1.0 if n >= 2 else 0.8)
            if late and k == 0 and b % 2 == 0:
                add(drums, ts_, kick(), 0.7)                                              # half time at the end
            if k == 2:
                add(drums, ts_, hat(n >= 6 and b % 4 == 3), 0.26 if n >= 2 else 0.2)
            if n >= 5 and k in (1, 3) and not late:
                add(drums, ts_, hat(), 0.1)
            if n >= 4 and not late and b % 2 == 1 and k == 0:
                add(drums, ts_, rim() if n < 7 else clap(), 0.5)
            if n == 6 and k == 3 and t > ct(6, "step2"):
                add(drums, ts_, rim(), 0.3)
        r = ROOTS[n]
        if n == 1:
            add(bs, t, bass(r, 0.3), 0.8 if b % 2 == 0 else 0.5)
            if t >= hits[0] - 1e-6:
                add(bs, t + 2.5 * S16, bass(r + 12, 0.1), 0.5)
        elif n >= 3 or b % 2 == 0:
            for k, m, ln in (((0, r, 1.6), (2.5, r, 0.8), (3, r + 7, 0.8)) if b % 2 == 0 else ((0.5, r, 0.8), (2, r + 12, 0.8), (3, r + 10, 0.7))):
                if not late or k == 0:
                    add(bs, t + k * S16, bass(m, ln * S16), 0.9)
        if n in FIG and not (n == 8 and not late and False):
            fig = FIG[n]
            if n == 8:
                if late and b % 2 == 0:
                    add(mel, t, pluck(fig[(b // 2) % 4], 0.5, 0.6), 0.45)
            else:
                for k in (0, 2):
                    add(mel, t + k * S16, pluck(fig[(b * 2 + k // 2) % len(fig)] + (12 if n == 6 and t > ct(6, "step2") else 0), 0.22, 0.9 if n >= 6 else 0.6), 0.5)
    # chords: none at first, a quiet one from scene 4, warm in the last scene
    for n, notes, br, g in ((4, (53, 57, 60, 64), 0.3, 0.5), (5, (55, 59, 62, 67), 0.4, 0.55), (6, (57, 60, 64, 69), 0.6, 0.6), (7, (53, 57, 60, 65, 69), 0.6, 0.7), (8, (48, 55, 60, 64, 67, 71), 0.75, 1.0)):
        a = t0(n)
        while a < t1(n) - 0.05:
            d = min(4 * BEAT, t1(n) - a)
            add(pads, a, pad(notes, d + 0.4, br), g)
            a += 4 * BEAT
    r_t = tt(t1(6) - ct(6, "l2"))
    add(pads, ct(6, "l2"), band(noise(len(r_t) / SR), 800, 9000)[: len(r_t)] * (r_t / r_t[-1]) ** 2.6, 0.28)      # the stairs: a riser into scene 7
    pump = 1 - 0.4 * np.exp(-((T % BEAT) / 0.09))
    L = lane([(0, 1.0), (ct(8, "w3") + 2.2, 1.0), (total_s - 0.2, 0.0), (total_s + 1, 0.0)])               # the beat walks away at the end; the chord stays
    music = (0.95 * drums + 0.8 * bs + 0.5 * room(mel, 0.25)) * L + 0.5 * room(pads, 0.3) * pump

    # ---- the signature and the effects, on the cues -----------------------------------------------------------
    sig, sfx = np.zeros(N), np.zeros(N)
    for h in hits:
        add(sig, h, hae(), 1.0)
    for k in range(4):                                                                             # S1: the alarm rings until "해." turns it off
        add(sfx, t0(1) + k * 8 / FPS, beep(), 0.55)
        add(sfx, t0(1) + (k * 8 + 3.5) / FPS, beep(), 0.4)
    kt = ct(2, "l1") - 0.2                                                                         # S2: typing, in little bursts, until the hit
    while kt < ct(2, "hae") - 0.1:
        add(sfx, kt, key(), 0.5 + 0.3 * rng.random())
        kt += rng.choice([0.09, 0.11, 0.13, 0.2, 0.32])
    kt = ct(2, "hae") + 0.7
    while kt < t1(2) - 0.15:
        add(sfx, kt, key(), 0.4 + 0.2 * rng.random())
        kt += rng.choice([0.1, 0.12, 0.16, 0.3])
    for k in range(4):                                                                             # S3: down … and up, once every two beats
        add(sfx, t0(3) + k * 32 / FPS + 0.02, breath(0.42, up=False), 0.5)
        add(sfx, t0(3) + (k * 32 + 16) / FPS - 0.05, breath(0.3, up=True), 0.75)
    kt = t0(4) + 0.15                                                                              # S4: the pencil
    while kt < t1(4) - 0.2:
        add(sfx, kt, scratch(0.16 + 0.14 * rng.random()), 0.5)
        kt += rng.choice([0.24, 0.3, 0.36, 0.5])
    for k in range(0, 10):                                                                         # S5: steps on the beat (softer while he is not sure)
        ts_ = t0(5) + k * BEAT
        add(sfx, ts_, step(), 0.75 if not (ct(5, "l2") <= ts_ < ct(5, "hae")) else 0.4)
    for k_ in ("step1", "step2"):                                                                  # S6: one step up for each sentence
        add(sfx, ct(6, k_) - 0.1, whoosh(0.22, 500, 4000), 0.5)
        add(sfx, ct(6, k_) + 0.27, step(), 1.0)
        add(sfx, ct(6, k_) + 0.3, pluck(81 if k_ == "step1" else 84, 0.5), 0.5)
    add(sfx, ct(7, "good"), pluck(88, 0.6, 1.0), 0.7)                                              # S7: a good day sounds bright,
    add(sfx, ct(7, "good"), whoosh(0.2, 2000, 9000), 0.35)
    add(sfx, ct(7, "bad"), bass(41, 0.35), 0.8)                                                    # … a bad day dull — both the same length
    add(sfx, ct(7, "bad"), whoosh(0.2, 300, 1800), 0.5)
    add(sfx, ct(8, "then") - 0.3, whoosh(0.7, 300, 5000), 0.55)                                    # S8: the yellow rises
    for i, k_ in enumerate(("w1", "w2", "w3")):                                                    # 매일 · 조금씩 · 성장해. — three rising notes
        add(sfx, ct(8, k_), pluck((76, 79, 84)[i], 0.9, 1.0), 0.8 + 0.1 * i)
        add(sfx, ct(8, k_), pluck((64, 67, 72)[i], 0.9, 0.5), 0.5)
    add(pads, ct(8, "w3"), pad((48, 60, 64, 67, 72, 76), total_s - ct(8, "w3"), 0.8), 0.0)
    last = np.zeros(N)
    add(last, ct(8, "w3"), pad((48, 60, 64, 67, 72, 76), total_s - ct(8, "w3") + 0.2, 0.8), 1.0)    # the last chord, warm, to the end

    # the alien is added after the limiter, untouched; while it talks the beat steps back a little
    w_ = int(0.03 * SR)
    env = np.sqrt(np.convolve(alien ** 2, np.ones(w_) / w_, "same"))
    talking = env > 0.02
    vo = room(alien, 0.1)
    vo *= 10 ** (-17.0 / 20) / (np.sqrt(np.mean(vo[talking] ** 2)) + 1e-9)
    w2 = int(0.2 * SR)
    duck = np.minimum(1, np.convolve(talking.astype(float), np.ones(w2) / w2, "same") * 1.5)
    mus = (0.5 * music + 0.3 * room(last, 0.3)) * (1 - 0.66 * duck)
    fx = 0.62 * room(sig, 0.12) + 0.4 * room(sfx, 0.15) * (1 - 0.5 * duck)
    CEIL = 0.55
    bed = CEIL * np.tanh((mus + fx) * 1.3 / CEIL)
    g_ = np.abs(bed) / np.maximum(np.abs(mus + fx), 1e-9)
    mus, fx = mus * g_, fx * g_
    out = vo + bed
    scale = 0.92 / np.abs(out).max()
    out, mus, fx, vo = out * scale, mus * scale, fx * scale, vo * scale
    i1 = int(round(total_s * SR))
    fl = int(0.5 * SR)
    for x_ in (out, mus, fx, vo):
        x_[i1 - fl:i1] *= np.linspace(1, 0, fl)
        x_[i1:] = 0
    out, mus, fx, vo = out[:i1 + 900], mus[:i1 + 900], fx[:i1 + 900], vo[:i1 + 900]
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio", "sfx"), exist_ok=True)
    encode(out, os.path.join(ROOT, "public", "audio", "track.mp4"))
    encode(vo, os.path.join(ROOT, "audio", "voice.m4a"))
    encode(mus, os.path.join(ROOT, "audio", "bgm.m4a"))
    encode(fx, os.path.join(ROOT, "audio", "sfx.m4a"))
    FX["hae_voice"] = FX_VOICE
    for name, s_ in FX.items():
        write_wav(0.8 * s_ / (np.abs(s_).max() + 1e-9), os.path.join(ROOT, "audio", "sfx", f"{name}.wav"))

    db = lambda x_: 20 * np.log10(np.sqrt(np.mean(x_ ** 2)) + 1e-9) if len(x_) else -99.0
    sb = lambda x_: band(x_, 300, 4000)
    q_ = talking[:len(vo)]
    print(f"alien voice {db(sb(vo)[q_]):.1f} dB, beat + effects under it {db(sb(mus + fx)[q_]):.1f} dB (speech band 300–4000 Hz, while it talks); talking {talking.mean() * total_s:.1f} s of {total_s:.1f} s")
    print("levels of the mix (dB RMS / peak):")
    for n, s in sc.items():
        i, j = int(s["from"] / FPS * SR), int(s["to"] / FPS * SR)
        print(f"  S{n:02d}  {s['from']:4d}–{s['to']:4d}   {db(out[i:j]):6.1f} / {np.abs(out[i:j]).max():.2f}   {s['title']}")
    print('"해." on frames', [round(h * FPS) for h in hits], "— beats", [round(h / BEAT, 2) for h in hits])
    print(f"peak {np.abs(out).max():.2f}   total {tm['totalFrames']} frames = {total_s:.2f}s")


if __name__ == "__main__":
    build()
