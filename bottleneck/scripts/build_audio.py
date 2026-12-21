#!/usr/bin/env python3
"""bottleneck — the narration, the music, the effects and the subtitle file. Everything but the voice is synthesized
here (no samples, no outside music); the narrator is an ElevenLabs take, cut only in its silences, never sped up.
120 BPM. Every cue comes from src/data/timeline.json and from the words of the narration — the same cues the film
uses (src/world/script.ts), so sound and picture land together.

Run from bottleneck/:   python scripts/build_audio.py     (Python 3 + numpy; ffmpeg comes with Remotion)

Industrial: the hum and clacking of the belt (as fast as the belt runs), steel, servo motors, a warning tone, sub
drops, reverse whooshes. A beat from the first process on; in scene 7 the line, the belt and the music stop dead and
only the shutter and the hourglass are left; the heaviest hit is the gate opening in scene 12; the ending is held back.
Writes public/audio/track.mp4, audio/*.m4a (stems), src/data/voice.json, subtitles.srt.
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


def decode(path):
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", path, "-ac", "1", "-ar", str(SR), w], check=True)
        with wave.open(w) as wf:
            return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(float) / 32768


def plan(tl):
    """Cut the take into its units at the silences and put each on its frame. Returns (voice track, word frames per scene)."""
    FPS, v = tl["fps"], tl["voice"]
    take = v["take"]
    words = json.load(open(os.path.join(ROOT, "audio", "narration", f"words-{take}.json"), encoding="utf-8"))["words"]
    x = decode(os.path.join(ROOT, "audio", "narration", f"take-{take}.mp3"))
    HOP = 0.005
    win = int(0.01 * SR)
    db = 20 * np.log10(np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))[:: int(HOP * SR)] + 1e-9)
    ix = lambda t: int(np.clip(round(t / HOP), 0, len(db) - 1))
    SIL = -45.0

    def pause_before(a):                                       # the silence before word a: (start, end), or None
        i0, i1 = ix(words[a - 1]["end"] - 0.25), ix(words[a]["start"] + 0.15)
        best, cur = (0, 0), 0
        for i in range(i0, i1):
            cur = cur + 1 if db[i] < SIL else 0
            if cur > best[0]:
                best = (cur, i)
        if best[0] * HOP < 0.04:
            return None
        j = best[1] - best[0] + 1
        lo = ix(words[a - 1]["start"] + 0.05)
        while j > lo and db[j - 1] < SIL:                     # the word timestamps end late: the silence began earlier
            j -= 1
        return (j * HOP, (best[1] + 1) * HOP)

    N = int(round(tl["totalFrames"] / FPS * SR)) + 900
    track = np.zeros(N)
    frames, k, placed = {}, 0, []
    units = v["units"]
    starts = [0]
    for u in units[:-1]:
        starts.append(starts[-1] + u["words"])
    if starts[-1] + units[-1]["words"] != len(words):
        sys.exit(f"timeline.json speaks {starts[-1] + units[-1]['words']} words, words-{take}.json has {len(words)}")
    bounds = []                                                # per unit: (cut in, first sound, last sound, cut out)
    for j, a in enumerate(starts):
        if j == 0:
            i = 0
            while i < len(db) - 1 and db[i] < SIL:
                i += 1
            on, cut = i * HOP, max(0.0, i * HOP - 0.1)
        else:
            pz = pause_before(a)
            if pz is None:
                sys.exit(f"no silence in the take before '{words[a]['text']}' — cannot cut there")
            on, cut = pz[1], (pz[0] + pz[1]) / 2
        bounds.append([cut, on, None, None])
    for j in range(len(bounds)):
        if j + 1 < len(bounds):
            pz = pause_before(starts[j + 1])
            bounds[j][2], bounds[j][3] = pz[0], bounds[j + 1][0]
        else:
            i = len(db) - 1
            while i > 0 and db[i] < SIL:
                i -= 1
            bounds[j][2] = (i + 1) * HOP
            bounds[j][3] = min(len(x) / SR, bounds[j][2] + 0.3)
    print("narration (frames):")
    for j, (u, (cut, on, off, out)) in enumerate(zip(units, bounds)):
        seg = x[int(cut * SR): int(out * SR)].copy()
        f1 = int(0.005 * SR)
        seg[:f1] *= np.linspace(0, 1, f1)
        seg[-f1:] *= np.linspace(1, 0, f1)
        shift = u["at"] / FPS - on                             # film time = take time + shift
        i0 = int(round((cut + shift) * SR))
        if i0 < 0:
            seg, i0 = seg[-i0:], 0
        track[i0:i0 + len(seg)] += seg[: N - i0]
        wf = [u["at"]] + [int(round((words[q]["start"] + shift) * FPS)) for q in range(starts[j] + 1, starts[j] + u["words"])]
        frames.setdefault(str(u["scene"]), []).extend(wf)
        end = int(round((off + shift) * FPS))
        placed.append((u["at"], end))
        sc_ = next(s_ for s_ in tl["scenes"] if s_["n"] == u["scene"])
        nxt = units[j + 1]["at"] if j + 1 < len(units) else tl["totalFrames"]
        flag = "" if end <= min(nxt, sc_["to"] if j + 1 == len(units) or units[j + 1]["scene"] != u["scene"] else nxt) else "   ! runs into what follows"
        print(f"  S{u['scene']:02d}  {u['at']:3d}–{end:3d}  (scene {sc_['from']}–{sc_['to']}, next voice {nxt})  {' '.join(words[q]['text'] for q in range(starts[j], starts[j] + u['words']))}{flag}")
    # the frame of every word, line by line
    lines = {}
    for s_ in tl["scenes"]:
        fr, at = frames.get(str(s_["n"]), []), 0
        out_ = []
        for l in [l for b in s_["caps"] for l in b["lines"]]:
            n = len(l["text"].split())
            out_.append(fr[at:at + n])
            at += n
        if s_["caps"] and at != len(fr):
            sys.exit(f"scene {s_['n']}: the caption has {at} words, the narration {len(fr)}")
        lines[str(s_["n"])] = out_
    with open(os.path.join(ROOT, "src", "data", "voice.json"), "w", encoding="utf-8") as f:
        json.dump({"_": "Generated by scripts/build_audio.py from the narration — do not edit. For every scene: the frame the narrator starts each word, line by line.", "take": take, "lines": lines}, f, ensure_ascii=False)
        f.write("\n")
    return track, lines


def srt(tl, lines_):
    fps = tl["fps"]
    ts = lambda f: "%02d:%02d:%02d,%03d" % (f // (3600 * fps), f // (60 * fps) % 60, f // fps % 60, round(f % fps * 1000 / fps))
    clean = lambda s: s.replace("{+", "").replace("{-", "").replace("{", "").replace("}", "")
    out, k = [], 0
    for s in tl["scenes"]:
        at, li = [w[0] for w in lines_[str(s["n"])]], 0
        for b in s["caps"]:
            for i, l in enumerate(b["lines"]):                 # the lines of a block add up on screen, as in the film
                k += 1
                nxt = at[li + 1] if i + 1 < len(b["lines"]) else b["to"]
                out.append(f"{k}\n{ts(at[li])} --> {ts(nxt)}\n" + "\n".join(clean(x["text"]) for x in b["lines"][: i + 1]) + "\n")
                li += 1
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))


def build():
    tl = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json"), encoding="utf-8"))
    voice, V = plan(tl)
    srt(tl, V)
    FPS = tl["fps"]
    total_s = tl["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(54)
    sc = {s["n"]: s for s in tl["scenes"]}
    t0 = lambda n: sc[n]["from"] / FPS
    w = lambda n, line, word=0: V[str(n)][line][word] / FPS    # when a word of a caption line is spoken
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
    def blip(f=1200.0, d=0.09, up=1.0):                        # a short electronic tone
        t = tt(d)
        ph = 2 * np.pi * np.cumsum(f * up ** (t / d)) / SR
        return (np.sin(ph) + 0.3 * np.sin(2 * ph)) * np.minimum(1, t / 0.003) * np.exp(-28 * t) * 0.8

    def scan(d=0.5, f0=700.0, f1=2600.0):                      # a sweep: something is read
        t = tt(d)
        ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR
        return (np.sin(ph) * 0.5 + 0.5 * band(noise(d), 1500, 8000)[: len(t)]) * np.sin(np.pi * t / d) ** 1.5 * 0.6

    # ---- more instruments: glass and water ----------------------------------------------------------------
    def ting(m, d=1.6):                                        # glass: thin, inharmonic, quick
        t = tt(d)
        f = hz(m)
        return sum(a_ * np.sin(2 * np.pi * f * r * t) * np.exp(-(2.2 + 1.6 * r) * t) for r, a_ in ((1, 1.0), (2.76, 0.5), (5.4, 0.25), (8.9, 0.12))) * np.minimum(1, t / 0.002) / 1.6

    def swell(d=2.0, lo=150, hi=2500, shape=2.0):              # water: noise that comes and goes
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** shape * 1.6

    def drone(m, d):                                           # low and uneasy: two voices a little apart, slowly beating
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.8 * np.sin(2 * np.pi * f * 1.007 * t) + 0.5 * np.sin(2 * np.pi * 2 * f * t + 1) + 0.3 * np.sin(2 * np.pi * 3.01 * f * t) + 0.16 * np.sin(2 * np.pi * 4 * f * t)
        a_ = min(1.5, 0.3 * d)
        return x * np.minimum(1, t / a_) * np.clip((d - t) / a_, 0, 1) * (0.8 + 0.2 * np.sin(2 * np.pi * 0.23 * t)) / 2.6

    def crack(f=3200.0):                                       # glass under strain
        t = tt(0.05)
        n_ = band(noise(0.05), 2500, 12000)[: len(t)]
        return (n_ * np.exp(-120 * t) + 0.5 * np.sin(2 * np.pi * f * t) * np.exp(-90 * t)) * 1.4

    def glass_burst():                                         # the bottle goes: a bright burst and its tail
        t = tt(1.8)
        n_ = noise(1.8)[: len(t)]
        return (band(n_, 2500, 15000) * (np.exp(-10 * t) + 0.3 * np.exp(-2.6 * t)) + 0.6 * band(n_, 600, 2500) * np.exp(-14 * t)) * np.minimum(1, t / 0.002) * 1.8

    # ---- the arrangement (beat k starts at k × 0.5 s) -------------------------------------------------------
    dr, ba, hm, pd, sfx = np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N)
    beat = lambda k: k * B
    K = lambda t: int(round(t / B))
    Dm, Bb, Gm, Am = (38, 50, 57, 62, 65), (34, 46, 53, 58, 62), (31, 43, 55, 58, 62), (33, 45, 57, 60, 64)
    D, A, Bm, G = (38, 50, 57, 62, 66), (33, 45, 57, 61, 64), (35, 47, 54, 59, 62), (31, 43, 55, 59, 62)

    def groove(a, b, chords, kick_=0.5, clap_=0.0, hat_=0.14, bass_=0.7, arp=0.34, every=1, sixteenth=0.0, bright=0.45, long=0.8):
        seg = (b - a) / len(chords)
        for j, ch in enumerate(chords):
            add(pd, a + j * seg - 0.08, pad(ch, seg + 0.16, bright), 0.8)
        for i, k in enumerate(range(K(a), K(b))):
            ch = chords[min(len(chords) - 1, int((beat(k) - a) / seg))]
            if kick_ and i % every == 0:
                add(dr, beat(k), kick(kick_), 0.5 + 0.5 * kick_)
            if clap_ and i % 2 == 1:
                add(dr, beat(k), clap(), clap_)
            for j in range(2):
                if hat_:
                    add(dr, beat(k) + j * B / 2, hat(0.035), hat_ * (1.0 if j else 0.7))
                if sixteenth:
                    add(dr, beat(k) + j * B / 2 + B / 4, hat(0.025), sixteenth)
                if bass_ and (j == 0 or i % 2 == 1):
                    add(ba, beat(k) + j * B / 2, bass(ch[0] + 12 + (12 if j else 0), 0.3, 0.9), bass_)
                if arp:
                    add(hm, beat(k) + j * B / 2, pluck(ch[1 + (2 * i + j) % 4] + 12, long, 0.4, 0.8), arp)

    # ---- cues (thirtieths of a second → seconds), the same ones the film uses (src/world/script.ts) ---------------
    F = lambda fr: fr / FPS
    kw = lambda n: V[str(n)][-1][-1] / FPS                     # when the last word of scene n is spoken
    stop = w(1, 1, 1)
    s2, s3, s4, s5, s6, s7, s8, s9, s10, s11, s12, end = (t0(n) for n in range(2, 14))
    shut, shockt = s7 + F(36), kw(7) + F(30)
    settle, dock, lock = w(8, 2, 0), w(11, 0, 1) - F(2), w(12, 0, 3)
    fix = lock + F(27)

    def metal(f0=420.0, d=0.7, hard=1.0):                      # steel on steel
        t = tt(d)
        x = sum(a_ * np.sin(2 * np.pi * f0 * r * t + r) * np.exp(-(3.0 + 1.6 * r) * t) for r, a_ in ((1, 1.0), (2.76, 0.6), (5.4, 0.4), (8.93, 0.25), (13.3, 0.12)))
        n_ = band(noise(0.06), 1500, 9000)[: int(0.03 * SR)]
        x[: len(n_)] += 1.4 * hard * n_ * np.linspace(1, 0, len(n_)) ** 2
        return x * np.minimum(1, t / 0.002) / 1.8

    def servo(d=0.7, f0=140.0, f1=420.0):                      # a gate's motor
        t = tt(d)
        ph = 2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR
        x = sum(np.sin(h * ph) / h for h in range(1, 7)) + 0.25 * band(noise(d), 800, 5000)[: len(t)]
        return band(x, 120, 3200) * np.minimum(1, t / 0.03) * np.clip((d - t) / 0.05, 0, 1) / 2.2

    def alarm(d=0.42, f=920.0):                                # the warning: two short tones
        t = tt(d)
        x = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + np.sin(2 * np.pi * f * t)
        gate = ((t % (d / 2)) < d * 0.36).astype(float)
        return band(x * gate, 500, 5000) * np.minimum(1, t / 0.004) * np.clip((d - t) / 0.02, 0, 1) / 1.6

    def rev(d=0.5, lo=300, hi=8000):                           # a reverse whoosh: it grows and is cut off
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * (t / d) ** 3 * np.clip((d - t) / 0.01, 0, 1) * 1.6

    whoosh = lambda at_, d=0.5, g_=0.42, lo=300, hi=7000: add(sfx, at_ - 0.55 * d, air(d, lo, hi), g_)
    thud = lambda at_, g_=0.5, f=130.0: (add(sfx, at_, knock(f), g_), add(sfx, at_, boom(0.5), 0.35 * g_))

    # ---- the belt: a hum and its clacking, as fast as the belt runs — and silent when it stops -------------------
    def belt_speed(tm):
        g_ = tm * FPS
        if tm < s2: return 0.16
        if tm < s7: return 0.07
        if tm < s8: return 0.07 * max(0.0, 1 - (g_ - s7 * FPS) / 5)
        if tm < fix: return 0.02 + 0.13 * min(1.0, (g_ - s8 * FPS) / 20)
        return 0.15 + 0.05 * min(1.0, (g_ - fix * FPS) / 20)
    hum = np.zeros(N)
    sp = np.array([belt_speed(i / 200) for i in range(int(total_s * 200) + 2)])
    amp = np.interp(T, np.arange(len(sp)) / 200, sp / 0.16)
    t_all = T
    hum += (band(noise(N / SR), 70, 420)[:N] * 0.9 + 0.25 * np.sin(2 * np.pi * 55 * t_all) + 0.14 * np.sin(2 * np.pi * 110 * t_all)) * amp ** 0.7 * 0.5
    dist, nxt, tm = 0.0, 0.6, 0.0
    while tm < total_s:                                        # a clack for every 60 cm of belt
        dist += belt_speed(tm) * FPS * 0.005
        if dist >= nxt:
            add(hum, tm, tock(1500 + 300 * rng.uniform()), 0.16)
            add(hum, tm, knock(210), 0.1)
            nxt += 0.6
        tm += 0.005
    hum *= lane([(0, 0.0), (0.25, 1.0), (end, 1.0), (end + 1.4, 0.0), (total_s + 1, 0.0)])

    # ---- S1: out of the dark; the line lights up; down the belt; a dead stop ------------------------------------
    add(sfx, 0.03, scan(0.42, 500, 3200), 0.5)
    add(pd, 0.0, drone(38, s2 + 0.4), 0.9)
    for k in range(6):                                         # the gates come on, far to near
        add(sfx, F(5 + k * 5), click(900 + 140 * k), 0.4)
        add(sfx, F(5 + k * 5), metal(300 + 60 * k, 0.4, 0.5), 0.14)
    add(sfx, F(6), air(stop - F(6) + 0.1, 200, 6000), 0.5)     # the flight
    add(sfx, stop - 0.55, rev(0.55), 0.6)
    add(sfx, stop, boom(1.9), 1.7)
    add(sfx, stop, metal(180, 1.2), 0.5)
    add(sfx, stop, glide(0.9, 120, 38), 0.6)                   # the sub drops away
    add(dr, stop, kick(1.0), 1.0)
    # ---- S2–S6: one process after the other, on a beat -----------------------------------------------------------
    groove(s2, s7 - 0.05, (Dm, Bb, Gm, Am, Dm, Bb, Gm, Am, Dm, Bb), kick_=0.62, clap_=0.2, hat_=0.13, bass_=0.85, arp=0.2, sixteenth=0.05, bright=0.3, long=0.35)
    for at_ in (s2, s3, s4, s5, s6):                           # the whips from gate to gate
        whoosh(at_ + 0.12, 0.5, 0.5)
        add(sfx, at_ + 0.3, metal(520, 0.5, 0.6), 0.16)
    for k in range(7):                                         # S2: the boxes go out, one by one
        add(sfx, s2 + F(18 + k * 9), glide(0.12, 700, 300), 0.16)
    add(sfx, kw(2) - F(2), alarm(), 0.34)
    per = 2.2 / 0.07 / FPS                                     # S3: turned back, again and again
    k = 0
    while s3 + F(4) + k * per < s4 - 0.3:
        at_ = s3 + F(4) + k * per
        thud(at_, 0.6, 150)
        add(sfx, at_, alarm(0.2, 760), 0.26)
        add(sfx, at_, crack(2600), 0.3)
        k += 1
    add(sfx, s4 + F(8), bell(88, 1.4), 0.26)                   # S4: the order is won — and then: which way?
    for k in range(8):
        add(sfx, s4 + F(30 + k * 7), blip(700 + 180 * ((k * 3) % 4), 0.07, 1.0), 0.2)
    add(sfx, kw(4), alarm(0.3, 700), 0.24)
    k = 0
    while s5 + F(8 + 19 + k * 26) < s6:                        # S5: forward, and back again
        at_ = s5 + F(8 + 19 + k * 26)
        add(sfx, at_ - 0.02, glide(0.24, 320, 1100), 0.3)
        add(sfx, at_, band(noise(0.2), 2000, 9000)[: int(0.2 * SR)] * np.linspace(1, 0, int(0.2 * SR)), 0.22)
        add(sfx, at_ + F(7), tick(), 0.5)
        k += 1
    for j in range(34):                                        # S6: they keep coming down
        at_ = s6 + F(4 + 62 * (j / 33) ** 0.62 + 9)
        thud(at_, 0.34 + 0.2 * rng.uniform(), 110 + 60 * rng.uniform())
    whoosh(s7 - F(30), 0.9, 0.5, 200, 6000)                    # the pull out
    add(sfx, s7 - 0.5, rev(0.5), 0.55)
    # ---- S7: everything stops ------------------------------------------------------------------------------------
    add(sfx, s7, metal(140, 1.4), 0.6)                         # the line locks
    add(sfx, s7, glide(0.7, 220, 36), 0.6)                     # the power goes down
    add(sfx, shut, servo(F(26), 420, 120), 0.4)                # the shutter comes down …
    add(sfx, shut + F(26), boom(1.5), 1.3)                     # … and lands
    add(sfx, shut + F(26), metal(110, 1.4), 0.6)
    t_, gap = shut + F(30), 0.2
    while t_ < shockt - 0.05:                                  # the hourglass, faster and faster
        add(sfx, t_, tock(1900), 0.26)
        t_ += gap
        gap = max(0.05, gap * 0.9)
    add(sfx, shockt - 0.4, rev(0.4), 0.6)
    add(sfx, shockt, boom(1.9), 1.7)                           # the red shock wave
    add(sfx, shockt, shock(), 0.7)
    add(sfx, shockt, glide(1.0, 110, 34), 0.6)
    add(sfx, shockt + 0.05, alarm(0.5, 660), 0.4)
    # ---- S8–S9: the whole line; the warning moves, and settles; everything runs into one gate ----------------------
    add(sfx, s8 - 0.5, rev(0.5), 0.5)
    add(sfx, s8, boom(1.2), 0.9)
    whoosh(s8 + 0.5, 1.2, 0.46, 200, 6000)                     # the camera goes up
    groove(s8, s9, (Gm, Bb, Dm, Am), kick_=0.7, clap_=0.3, hat_=0.15, bass_=0.9, arp=0.28, sixteenth=0.1, bright=0.4, long=0.35)
    for d_ in (52, 40, 30, 21, 13, 6):                         # the warning jumps from gate to gate
        add(sfx, settle - F(d_), blip(980, 0.08, 1.0), 0.3)
        add(sfx, settle - F(d_), click(1400), 0.3)
    add(sfx, settle, alarm(0.6, 700), 0.42)
    add(sfx, settle, boom(1.0), 0.9)
    j = 0
    while True:                                                # the heap grows, faster and faster
        born = settle + F(112 * np.log((j + 1) / 2.2)) if j >= 2 else settle + F(2 + j * 6)
        if born > s12 or j > 62:
            break
        thud(born + F(7), 0.26, 120 + 50 * rng.uniform())
        j += 1
    groove(s9, s10, (Dm, Dm, Bb, Am), kick_=0.75, clap_=0.34, hat_=0.16, bass_=0.95, arp=0.3, sixteenth=0.12, bright=0.45, long=0.3)
    add(sfx, s9 + F(4), riser(F(66), 50, 300, 0.5), 0.75)      # the energy runs in
    add(hm, s9 + F(8), stab((38, 45, 50, 53), 1.4, 0.5), 0.5)  # BOTTLENECK
    add(sfx, s9 + F(70), boom(1.6), 1.2)
    add(sfx, s9 + F(70), metal(160, 1.0), 0.4)
    # ---- S10–S11: where is the chip put? ---------------------------------------------------------------------------
    groove(s10, s12, (Bb, Gm, Dm, Am, Bb, Gm), kick_=0.5, clap_=0.0, hat_=0.14, bass_=0.8, arp=0.34, sixteenth=0.1, bright=0.5, long=0.5)
    whoosh(s10 + 0.1, 0.6, 0.44)
    add(sfx, s10 + F(4), scan(0.5, 700, 2600), 0.4)
    add(sfx, s10 + F(8), bell(86, 2.0), 0.26)
    for k in range(4):                                         # its waves
        add(sfx, s10 + F(12 + 26 * k), bell(74, 1.2), 0.16)
        add(sfx, s10 + F(12 + 26 * k), air(0.5, 600, 5000), 0.14)
    add(sfx, dock - 0.3, glide(0.3, 300, 900), 0.26)           # onto the easy gate
    add(sfx, dock, click(1100), 0.6)
    add(sfx, dock, metal(620, 0.8, 0.6), 0.26)
    add(hm, dock, stab((50, 57, 62, 65, 69), 1.0, 0.9), 0.5)
    whoosh(s12 - F(40), 1.0, 0.5, 200, 6000)                   # and back: nothing has changed
    add(sfx, s12 - F(30), glide(1.0, 200, 60), 0.4)
    for k in range(3):
        add(sfx, s12 - F(30) + 0.36 * k, alarm(0.3, 660), 0.36)
    add(sfx, s12 - F(30), boom(1.2), 0.8)
    # ---- S12: found, and solved --------------------------------------------------------------------------------------
    groove(s12, fix - 0.15, (Dm, Am), kick_=0.6, clap_=0.0, hat_=0.16, bass_=0.9, arp=0.3, sixteenth=0.14, bright=0.45, long=0.3)
    for k in range(3):
        add(sfx, s12 + F(4 + 30 * k), scan(0.9, 500, 2400), 0.3)   # the radar
    for d_ in (10, 19, 27, 34, 40):
        add(sfx, s12 + F(d_), blip(1250, 0.06, 1.0), 0.32)
    add(sfx, lock - F(3), click(1500), 0.6)
    add(sfx, lock, alarm(0.36, 880), 0.4)
    add(sfx, lock, metal(700, 0.7, 0.7), 0.26)
    add(sfx, lock + F(2), riser(fix - lock - F(2), 60, 420, 0.6), 0.95)   # the chip is on its way
    add(sfx, fix - 0.4, rev(0.4), 0.6)
    add(sfx, fix, boom(1.9), 1.8)                              # the gate opens
    add(sfx, fix, crash(3.4), 0.42)
    add(sfx, fix, shock(), 0.5)
    add(sfx, fix, servo(0.5, 160, 620), 0.3)
    add(dr, fix, kick(1.0), 1.0)
    add(hm, fix, stab((50, 57, 62, 66, 69, 74), 2.0, 0.95), 0.8)
    for i in range(6):                                         # the wave runs down the line
        add(sfx, fix + F(8 + i * 7), bell((74, 78, 81, 86, 90, 93)[i], 2.0), 0.2)
    for i in range(12):                                        # the boxes go through
        add(sfx, fix + F(6 + i * 4.3), air(0.16, 900, 7000), 0.2)
    groove(fix, end + F(10), (D, A, Bm, G), kick_=0.78, clap_=0.42, hat_=0.18, bass_=1.0, arp=0.46, sixteenth=0.1, bright=0.8, long=0.7)
    whoosh(end - F(30), 1.0, 0.4, 200, 6000)
    # ---- the ending: held back --------------------------------------------------------------------------------------
    add(pd, end - 0.2, pad((38, 50, 57, 62, 66, 69), total_s - end + 0.6, 0.45), 1.2)
    add(sfx, end + F(4), glide(1.2, 220, 660), 0.12)           # the line becomes one light
    add(sfx, end + F(40), boom(1.0), 0.6)
    name = w(13, 2, 0)                                         # 병목이
    add(sfx, name, boom(1.7), 1.2)
    add(ba, name, bass(26, 2.4, 0.8), 0.8)
    add(sfx, name + 0.03, bell(74, 3.4), 0.3)
    add(sfx, name + 0.03, bell(81, 3.4), 0.18)
    # levels: everything stops with the line in S7; held back at the end
    L = lane([(0, 1.0), (s7 - 0.04, 1.0), (s7 + 0.06, 0.0), (s8 - 0.2, 0.0), (s8, 1.05), (end, 1.0), (end + 1.2, 0.7), (total_s + 1, 0.55)])
    sfx += 0.9 * hum
    music = (0.9 * dr + 0.8 * ba + 0.66 * room(hm, 0.32) + 0.55 * room(pd, 0.35)) * L
    fx = 0.6 * room(sfx, 0.28)
    # the narrator: levelled by what carries the words; music and effects make room for him
    w_ = int(0.03 * SR)
    env = np.sqrt(np.convolve(voice ** 2, np.ones(w_) / w_, "same"))
    speaking = env > 0.004
    vb = band(voice, 300, 4000)
    ref = np.sqrt(np.mean(vb[speaking] ** 2))
    wl = int(0.6 * SR)
    loud = np.sqrt(np.convolve(np.where(speaking, vb ** 2, 0.0), np.ones(wl) / wl, "same") / np.maximum(np.convolve(speaking.astype(float), np.ones(wl) / wl, "same"), 1e-3))
    gain = np.clip((ref / np.maximum(loud, 1e-6)) ** 0.85, 10 ** (-3 / 20), 10 ** (8 / 20))
    ws = int(0.25 * SR)
    vo = voice * np.convolve(gain, np.ones(ws) / ws, "same")
    vo *= 10 ** (-15.0 / 20) / (np.sqrt(np.mean(vo[speaking] ** 2)) + 1e-9)
    w2 = int(0.2 * SR)
    duck = np.minimum(1, np.convolve(speaking.astype(float), np.ones(w2) / w2, "same") * 1.6)

    def make_room(x_, depth):                                  # step back where the words are; the low end stays
        low = band(x_, 0, 200)
        return low * (1 - 0.3 * duck) + (x_ - low) * (1 - depth * duck)

    music, fx = make_room(music * 0.75, 0.86), make_room(fx * 0.75, 0.78)
    bed_in = music + fx
    CEIL = 0.6
    bed = CEIL * np.tanh(bed_in * 1.05 / CEIL)                 # the limiter works on music and effects only, never on the voice
    g_ = np.abs(bed) / np.maximum(np.abs(bed_in), 1e-9)
    music, fx = music * g_, fx * g_
    out = vo + bed
    scale_ = 0.68 / np.abs(out).max()                          # AAC overshoots on the hits: leave room
    out, music, fx, vo = out * scale_, music * scale_, fx * scale_, vo * scale_
    i1 = int(round(total_s * SR))
    fl_ = int(0.9 * SR)
    for x_ in (out, music, fx, vo):
        x_[i1 - fl_:i1] *= np.linspace(1, 0, fl_) ** 1.3
        x_[i1:] = 0
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio"), exist_ok=True)
    encode(out[: i1 + 900], os.path.join(ROOT, "public", "audio", "track.mp4"))
    encode(music[: i1 + 900], os.path.join(ROOT, "audio", "bgm.m4a"))
    encode(fx[: i1 + 900], os.path.join(ROOT, "audio", "sfx.m4a"))
    encode(vo[: i1 + 900], os.path.join(ROOT, "audio", "narration.m4a"))
    db = lambda x_: 20 * np.log10(np.sqrt(np.mean(x_ ** 2)) + 1e-9) if len(x_) else -99.0
    sb = lambda x_: band(x_, 300, 4000)
    Vb, Bd, sp = sb(vo), sb(music + fx), speaking[: len(vo)]
    print("scene by scene:  mix RMS dB | speech band: voice dB | music+effects under the voice dB | margin")
    for n, s in sc.items():
        i, j = int(s["from"] / FPS * SR), int(s["to"] / FPS * SR)
        q = sp[i:j]
        if q.sum() < SR // 4:
            print(f"  S{n:02d}  {s['from']:4d}–{s['to']:4d}   {db(out[i:j]):6.1f} | no voice")
            continue
        print(f"  S{n:02d}  {s['from']:4d}–{s['to']:4d}   {db(out[i:j]):6.1f} | {db(Vb[i:j][q]):6.1f} | {db(Bd[i:j][q]):6.1f} | {db(Vb[i:j][q]) - db(Bd[i:j][q]):5.1f}")
    worst = []
    for i in range(0, i1 - SR // 2, SR // 2):
        q = sp[i:i + SR]
        if q.sum() > 0.4 * SR:
            worst.append((db(Vb[i:i + SR][q]) - db(Bd[i:i + SR][q]), i / SR))
    print("smallest margins (dB @ s):", ", ".join(f"{m_:.1f} @ {t_:.1f}" for m_, t_ in sorted(worst)[:6]))
    print(f"first 0.3 s: {db(out[: int(0.3 * SR)]):.1f} dB   peak {np.abs(out).max():.2f}   total {tl['totalFrames']} frames = {total_s:.2f}s")


if __name__ == "__main__":
    build()
