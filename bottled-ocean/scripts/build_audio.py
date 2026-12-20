#!/usr/bin/env python3
"""bottled-ocean — the narration, the music, the effects and the subtitle file. Music and effects are synthesized
here (no samples, no outside music); the narrator is an ElevenLabs take, cut only in its silences, never sped up.
120 BPM: one beat = 0.5 s = 15 frames. Every cue comes from src/data/timeline.json and from the words of the narration.

Run from bottled-ocean/:   python scripts/build_audio.py     (Python 3 + numpy; ffmpeg comes with Remotion)

Shut in at first (a low drone, a slow pulse, glass), a rhythm for the old work done faster (S3), a build while the sea
strains against the glass (S4), the hardest hit when the bottle breaks (S5, beat 50) — from there the music is open and
in a major key — and it steps back under the last question (S8). The narrator comes first: music and effects make room.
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

    brk, q = t0(5), sc[8]["question"] / FPS                    # the bottle breaks; the last question begins
    # S1–S2 — shut in: a low drone, a slow pulse, glass
    add(sfx, 0.0, air(0.6, 300, 5000), 0.34)                   # the push in, from the first frame
    add(sfx, 0.0, boom(0.6), 0.55)
    add(pd, -0.1, drone(38, t0(3) + 0.6), 1.0)
    add(pd, -0.1, pad((50, 57, 62, 65), t0(2) + 0.4, 0.18), 0.5)
    add(pd, t0(2) - 0.1, pad((46, 53, 58, 62), t0(3) - t0(2) + 0.4, 0.2), 0.55)
    for k in range(1, K(t0(3))):                               # the pulse: every second beat, two soft thuds
        if k % 2 == 0:
            add(dr, beat(k), kick(0.15), 0.42)
            add(dr, beat(k) + 0.17, kick(0.1), 0.26)
    for at_, m in ((0.9, 98), (2.3, 93), (4.6, 96), (6.2, 91), (7.5, 98)):
        add(sfx, at_, ting(m, 1.8), 0.12)
    for at_ in (0.4, 2.0, 4.4, 6.4):                           # the wave in the bottle
        add(sfx, at_, swell(1.6, 180, 1800), 0.1)
    add(sfx, t0(2) - 0.2, air(0.45, 400, 6000), 0.24)
    add(sfx, t0(2), boom(0.5), 0.4)
    add(sfx, t0(3) - 0.8, riser(0.8, 70, 200, 0.4), 0.45)
    # S3 — the old work, faster: the rhythm starts; every cut and every icon clicks
    a, b = t0(3), t0(4)
    add(sfx, a, knock(150), 0.6)
    groove(a, b, (Dm, Bb, Gm, Am), kick_=0.36, hat_=0.1, bass_=0.6, arp=0.3, bright=0.3, long=0.6)
    for line in (0, 1, 2):                                     # the three icons switch on
        add(sfx, w(3, line, 0), blip(900 + 250 * line, 0.1, 1.25), 0.34)
        add(sfx, w(3, line, 0), tick(), 0.4)
    for line, word in ((3, 0), (4, 1), (5, 0), (6, 1)):       # 기획자는 / 더 빠르게 / 디자이너는 / 더 빠르게: the jump cuts
        add(sfx, w(3, line, word), knock(190), 0.6)
        add(sfx, w(3, line, word), click(1300), 0.4)
        add(sfx, w(3, line, word) - 0.12, air(0.14, 900, 8000), 0.3)
    # S4 — the sea in the bottle: it builds, the glass strains
    a, b = t0(4), brk
    add(sfx, a - 0.15, air(0.4, 400, 6000), 0.3)
    add(sfx, a, boom(0.8), 0.6)
    groove(a, b - 2.0, (Gm, Bb, Dm), kick_=0.48, hat_=0.13, bass_=0.75, arp=0.36, sixteenth=0.05, bright=0.4, long=0.6)
    groove(b - 2.0, b - 0.12, (Am,), kick_=0.6, hat_=0.16, bass_=0.85, arp=0.4, sixteenth=0.12, bright=0.55, long=0.5)
    add(sfx, b - 3.2, riser(3.2, 45, 330, 0.55), 0.85)
    for at_ in (a + 1.4, a + 3.0, a + 4.4):                    # the water rises
        add(sfx, at_, swell(1.8, 160, 2200), 0.16)
    t_, gap, i = b - 3.4, 0.62, 0
    while t_ < b - 0.1:                                        # cracks, closer and closer together
        add(sfx, t_, crack(2800 + 180 * i), 0.3 + 0.03 * i)
        add(sfx, t_ + 0.01, ting(96 + (i * 5) % 9, 0.6), 0.1 + 0.012 * i)
        t_ += gap
        gap = max(0.07, gap * 0.84)
        i += 1
    for i in range(8):                                         # a roll into the break
        add(dr, b - 1.0 + i * 0.125 - 0.12, clap(), 0.12 + 0.05 * i)
    # S5 — the bottle breaks: the hardest hit of the film, and the room opens (minor → major)
    a, b = brk, t0(6)
    add(sfx, a, boom(1.9), 1.6)
    add(sfx, a, shock(), 0.6)
    add(sfx, a, glass_burst(), 0.75)
    add(sfx, a, crash(3.2), 0.42)
    add(dr, a, kick(1.0), 1.0)
    for i in range(44):                                        # splinters
        at_ = a + 0.02 + 1.3 * rng.uniform(0, 1) ** 1.8
        add(sfx, at_, ting(int(rng.integers(88, 108)), 0.5 + 0.6 * rng.uniform()), 0.2 * (1.0 - 0.6 * (at_ - a) / 1.3))
        if i % 3 == 0:
            add(sfx, at_, crack(2400 + 2000 * rng.uniform()), 0.3)
    add(sfx, a + 0.05, swell(3.2, 120, 3200, 1.2), 0.55)       # the sea comes out
    add(hm, a, stab((50, 57, 62, 66, 69), 1.4, 0.9), 0.7)
    groove(a, b, (D, A), kick_=0.7, clap_=0.36, hat_=0.15, bass_=0.9, arp=0.42, sixteenth=0.08, bright=0.7)
    # S6 — the open sea: wide and grand
    a, b = t0(6), t0(7)
    add(sfx, a - 0.2, air(0.7, 250, 6000), 0.4)                # the pull out
    add(sfx, a, boom(1.3), 1.0)
    add(hm, a, stab((47, 54, 59, 62, 66), 1.2, 0.8), 0.55)
    add(sfx, a + 0.3, swell(3.5, 140, 2600, 1.4), 0.3)
    groove(a, b, (Bm, G, D, A), kick_=0.68, clap_=0.38, hat_=0.16, bass_=0.9, arp=0.44, sixteenth=0.08, bright=0.72)
    # S7 — 가능성: gold
    a, b = t0(7), t0(8)
    can = w(7, 1, 0)
    add(sfx, a - 0.15, air(0.4, 400, 7000), 0.28)
    groove(a, b, (G, A), kick_=0.7, clap_=0.4, hat_=0.17, bass_=0.95, arp=0.46, sixteenth=0.1, bright=0.78)
    add(sfx, can - 0.35, riser(0.35, 90, 260, 0.4), 0.5)
    add(sfx, can, boom(1.4), 1.1)
    add(hm, can, stab((50, 57, 62, 66, 69, 74), 1.4, 0.9), 0.7)
    for i, m in enumerate((74, 78, 81, 86, 90)):
        add(sfx, can + 0.04 + 0.08 * i, bell(m, 2.2), 0.22)
    # S8 — the horizon. The music steps back for the last question.
    a = t0(8)
    add(sfx, a - 0.2, air(0.8, 200, 6000), 0.4)                # the extreme pull out
    add(sfx, a, boom(1.2), 0.9)
    groove(a, q - 0.3, (D, A, Bm, G), kick_=0.55, clap_=0.22, hat_=0.12, bass_=0.8, arp=0.4, bright=0.6)
    add(sfx, q - 0.5, glide(0.6, 520, 180), 0.22)              # it empties
    add(pd, q - 0.3, pad((38, 50, 57, 62, 66), total_s - q + 0.6, 0.42), 1.25)
    add(pd, q - 0.3, drone(38, total_s - q + 0.6), 0.5)
    last = w(8, 4, 1)                                          # '가두는가?'
    for i, k in enumerate(range(K(q) + 1, K(last), 2)):        # a few single notes, nothing more
        add(hm, beat(k), pluck((74, 69, 78, 74, 81, 78)[i % 6], 2.2, 0.3, 0.8), 0.5)
    add(sfx, last, boom(1.5), 1.0)
    add(ba, last, bass(26, 2.4, 0.8), 0.8)
    add(sfx, last + 0.03, bell(74, 3.0), 0.34)
    add(sfx, last + 0.03, bell(81, 3.0), 0.2)
    add(hm, last, stab((50, 57, 62, 66), 2.4, 0.5), 0.4)
    add(sfx, last + 0.4, swell(3.6, 140, 2000, 1.2), 0.16)     # the sea, far away
    # levels: held back at first, full after the break, restrained under the last question
    L = lane([(0, 1.25), (t0(3), 1.25), (t0(3) + 0.05, 1.0), (brk - 0.3, 1.05), (brk - 0.1, 0.2), (brk, 1.15), (q - 0.4, 1.1), (q + 0.4, 0.8), (total_s + 1, 0.8)])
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
    fl_ = int(0.5 * SR)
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
