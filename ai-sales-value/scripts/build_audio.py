#!/usr/bin/env python3
"""ai-sales-value — the narration, the music, the effects and the subtitle file. Music and effects are synthesized
here (no samples, no outside music — nothing to license); the narration is one ElevenLabs take. 120 BPM: one beat = 0.5 s = 15 frames; every cue comes from src/data/timeline.json,
the same file the film reads, so sound and motion cannot drift apart.

Run from ai-sales-value/:   python scripts/build_audio.py     (Python 3 + numpy; ffmpeg comes with Remotion)

Reads   audio/narration/take-<x>.mp3 + words-<x>.json   the take named in timeline.json ("voice") and its word timestamps
Writes  src/data/voice.json        the frame the narrator starts every word of every caption line — generated
        public/audio/track.mp4     the finished mix, exactly as long as the film
        audio/narration.m4a · bgm.m4a · sfx.m4a    stems
        subtitles.srt

The narration is cut into its sentences only in the middle of real silences; nothing is trimmed, sped up or
stretched. Each sentence starts on the frame timeline.json gives it. While the narrator speaks, music and effects
step back in the range that carries the words; the limiter works on music and effects only.

The arrangement:  S01 a light pulse and a climbing figure; the two lights run down and meet on beat 4
                  S02 the full beat comes in; one note for every connection point; a hit for HUMAN NETWORK
                  S03 the drums drop out, a rise and a quickening tick build the question — then half a beat of silence
                  S04 the drop: kick, crash, sub and chord on 영업!!!, a bigger hit half a beat later on SALES!!!
                  S05 the groove opens up, one bell for each person in the ring, a last big chord with a long tail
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
        for l in s_["caption"]:
            n = len(l["text"].split())
            out_.append(fr[at:at + n])
            at += n
        if s_["caption"] and at != len(fr):
            sys.exit(f"scene {s_['n']}: the caption has {at} words, the narration {len(fr)}")
        lines[str(s_["n"])] = out_ if s_["caption"] else [fr]
    with open(os.path.join(ROOT, "src", "data", "voice.json"), "w", encoding="utf-8") as f:
        json.dump({"_": "Generated by scripts/build_audio.py from the narration — do not edit. For every scene: the frame the narrator starts each word, line by line.", "take": take, "lines": lines}, f, ensure_ascii=False)
        f.write("\n")
    return track, lines


def srt(tl, lines_):
    fps = tl["fps"]
    ts = lambda f: "%02d:%02d:%02d,%03d" % (f // (3600 * fps), f // (60 * fps) % 60, f // fps % 60, round(f % fps * 1000 / fps))
    clean = lambda s: s.replace("{", "").replace("}", "")
    out, k = [], 0
    for s in tl["scenes"]:
        lines = s["caption"]
        if not lines and s.get("words"):                       # S04: the two big words
            lines = [{"text": s["words"][0], "at": s["cues"]["drop"]}, {"text": " ".join(s["words"]), "at": s["cues"]["sales"]}]
            for i, l in enumerate(lines):
                k += 1
                out.append(f"{k}\n{ts(l['at'])} --> {ts(lines[i + 1]['at'] if i + 1 < len(lines) else s['to'])}\n{l['text']}\n")
            continue
        at = [fr[0] for fr in lines_[str(s["n"])]]              # the frame the narrator starts each line
        for i, l in enumerate(lines):                          # lines add up on screen, as in the film
            k += 1
            out.append(f"{k}\n{ts(at[i])} --> {ts(at[i + 1] if i + 1 < len(lines) else s['to'])}\n" + "\n".join(clean(x["text"]) for x in lines[: i + 1]) + "\n")
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))


def build():
    tl = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json"), encoding="utf-8"))
    voice, vlines = plan(tl)
    srt(tl, vlines)
    FPS = tl["fps"]
    total_s = tl["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(19)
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
        for delay, g in ((0.043, 0.5), (0.079, 0.42), (0.127, 0.34), (0.191, 0.26), (0.283, 0.18), (0.397, 0.12), (0.541, 0.07)):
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

    FX = {"kick": kick(), "clap": clap(), "crash": crash(), "bell": bell(86), "riser": riser(), "boom": boom(), "shock": shock(), "air": air()}

    # ---- the arrangement (beat k starts at k × 0.5 s) -------------------------------------------------------
    dr, ba, hm, pd, sfx = np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N), np.zeros(N)
    beat = lambda k: k * B
    K = {n: (int(round(t0(n) / B)), int(round(t1(n) / B))) for n in sc}          # the beats of every scene
    # S01 (beats 0–7) — light: a soft pulse, a climbing figure in D
    done = ct(1, "done")
    add(pd, -0.1, pad((50, 57, 62, 66, 69), t1(1) + 0.4, 0.5), 0.8)
    figure = (62, 66, 69, 74, 66, 69, 74, 78)
    for k in range(*K[1]):
        add(dr, beat(k), kick(0.3), 0.5)
        add(dr, beat(k) + B / 2, hat(), 0.22)
        for j in range(2):
            add(hm, beat(k) + j * B / 2, pluck(figure[(2 * k + j) % 8] + (12 if k >= 4 else 0), 0.7, 0.5, 0.8), 0.42 + 0.03 * k)
        add(ba, beat(k), bass(38, 0.3, 0.8), 0.5)
    add(sfx, 0.0, bell(74, 1.6), 0.35)
    add(sfx, ct(1, "travel"), glide(done - ct(1, "travel"), 330, 990), 0.3)          # the two lights run down the lines
    add(sfx, done, bell(86, 2.4), 0.6)
    add(sfx, done + 0.05, bell(93, 2.0), 0.4)
    add(sfx, done, boom(0.5), 0.45)
    add(sfx, done, click(1600), 0.5)
    for i in range(4):
        add(sfx, done + 0.06 * i, pluck(98 - 2 * i, 0.4, 0.9), 0.25)
    add(sfx, t1(1) - 0.4, riser(0.4, 110, 300, 0.5), 0.5)       # through the light
    add(sfx, t1(1) - 0.2, air(0.55, 800, 8000), 0.4)
    # S02 (beats 8–15) — the full beat; a note for every connection point; a hit for HUMAN NETWORK
    a = t0(2)
    half = (t1(2) - a) / 2
    add(pd, a - 0.1, pad((47, 54, 59, 62, 66), half + 0.2, 0.6), 0.8)
    add(pd, a + half - 0.1, pad((43, 50, 55, 59, 62), half + 0.3, 0.65), 0.85)
    for i, k in enumerate(range(*K[2])):
        add(dr, beat(k), kick(0.6), 0.8)
        if i % 2 == 1:
            add(dr, beat(k), clap(), 0.55)
        for j in range(2):
            add(dr, beat(k) + j * B / 2, hat(open_=(j == 1 and i % 4 == 3)), 0.26)
            add(ba, beat(k) + j * B / 2, bass(35 if i < (K[2][1] - K[2][0]) // 2 else 31, 0.2, 0.9), 0.75 if j == 0 else 0.5)
    scale = (62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88, 90, 93, 95)
    step = 7 / FPS
    for i in range(15):
        ti = ct(2, "lights") + i * step
        add(sfx, ti, pluck(scale[i] + 12, 0.7, 0.7), 0.42)
        add(sfx, ti, tick(), 0.35)
    ty = ct(2, "type")
    add(sfx, ty - 0.12, air(0.3, 700, 6000), 0.35)             # the band slides in
    add(sfx, ty, boom(0.6), 0.7)
    add(sfx, ty, click(1000), 0.7)
    add(hm, ty, stab((55, 62, 67, 71), 0.5, 0.8), 0.6)
    for i in range(13):
        add(sfx, ty + (3 + i * 0.9) / FPS, tick(), 0.3)
    add(sfx, t1(2) - 0.2, air(0.5, 500, 7000), 0.45)           # whip
    # S03 (beats 16–21) — the drums drop out; a rise and a quickening tick; then half a beat of nothing
    a, stop = t0(3), ct(3, "stop")
    add(pd, a - 0.1, pad((45, 52, 57, 62, 64), stop - a + 0.1, 0.55), 0.9)
    add(sfx, a, riser(stop - a, 50, 210, 0.45), 0.95)
    add(ba, a, bass(33, 1.2, 0.8), 0.6)
    add(ba, a + 1.5, bass(33, 1.2, 0.9), 0.7)
    t_, gap = a, B / 2
    while t_ < stop - 0.02:                                    # the tick gets faster
        add(dr, t_, hat(), 0.2 + 0.25 * (t_ - a) / (stop - a))
        if t_ > a + 1.5:
            gap = B / 4
        if t_ > a + 2.25:
            gap = B / 8
        t_ += gap
    for i, q in enumerate(("first", "second")):
        tq = ct(3, q)
        add(sfx, tq, bell(81 + 5 * i, 1.8), 0.55)
        add(sfx, tq, click(1300 + 300 * i), 0.55)
        add(hm, tq, pluck(69 + 5 * i, 0.9, 0.7), 0.6)
        add(dr, tq, kick(0.4), 0.55)
    mk = ct(3, "mark")
    add(hm, mk, stab((57, 62, 64, 69), 0.3, 1.0), 0.6)
    add(sfx, mk, click(1900), 0.6)
    add(dr, mk, kick(0.6), 0.7)
    # S04 (beats 22–27) — the drop
    drop, sales = ct(4, "drop"), ct(4, "sales")
    add(sfx, drop, crash(2.0), 0.75)
    add(sfx, drop, boom(1.0), 1.0)
    add(sfx, sales, crash(2.6), 0.95)
    add(sfx, sales, boom(1.4), 1.2)
    add(sfx, sales, shock(), 0.9)
    add(pd, drop - 0.02, pad((50, 57, 62, 66, 69, 74), t1(4) - drop + 0.2, 0.95), 0.9)
    chords = ((50, 62, 66, 69, 74), (50, 62, 66, 69, 74), (50, 62, 66, 69, 74), (55, 62, 67, 71, 74), (57, 64, 69, 73, 76), (57, 64, 69, 73, 76))
    for i, k in enumerate(range(*K[4])):
        ch = chords[i % len(chords)]
        add(dr, beat(k), kick(1.0), 1.0)
        if i % 2 == 1:
            add(dr, beat(k), clap(), 0.8)
        add(hm, beat(k), stab(ch, 0.42, 1.0), 0.8 if i != 1 else 1.0)
        add(hm, beat(k) + B / 2, stab(ch, 0.2, 0.9), 0.4)
        for j in range(4):
            add(dr, beat(k) + j * B / 4, hat(open_=(j == 2)), 0.34 if j % 2 == 0 else 0.2)
        for j in range(2):
            add(ba, beat(k) + j * B / 2, bass(ch[0] - 12 + (12 if j else 0), 0.21, 1.0), 0.9)
    add(sfx, t1(4) - 0.3, air(0.6, 400, 6000), 0.4)            # the crane up
    # S05 (beats 28–37) — the groove opens up, one bell for every person, a last chord with a long tail
    ring, spread, final = ct(5, "ring"), ct(5, "spread"), ct(5, "final")
    prog = ((43, 55, 59, 62, 67), (43, 55, 59, 62, 67), (45, 57, 61, 64, 69), (45, 57, 61, 64, 69), (47, 59, 62, 66, 71), (45, 57, 61, 64, 69))
    third = (final - t0(5)) / 3
    for j, ch in enumerate(((43, 55, 59, 62, 67), (45, 57, 61, 64, 69), (47, 59, 62, 66, 71))):
        add(pd, t0(5) + j * third - 0.1, pad(ch, third + 0.2, 0.8 + 0.05 * j), 0.9)
    n5 = int(round(final / B)) - K[5][0]                       # the beats up to the last chord
    prog = [prog[min(len(prog) - 1, int(i * len(prog) / n5))] for i in range(n5)]
    for i, k in enumerate(range(K[5][0], K[5][0] + n5)):
        add(dr, beat(k), kick(0.8), 0.9)
        if i % 2 == 1:
            add(dr, beat(k), clap(), 0.65)
        add(hm, beat(k), stab(prog[i][1:], 0.4, 0.85), 0.55)
        for j in range(2):
            add(dr, beat(k) + j * B / 2, hat(open_=(j == 1)), 0.28)
            add(ba, beat(k) + j * B / 2, bass(prog[i][0] - 12 + (12 if j else 0), 0.21, 1.0), 0.85)
    for i, m in enumerate((74, 76, 78, 81, 83, 86, 90)):
        add(sfx, ring + i * 0.25, bell(m + 12, 1.8), 0.4)
        add(sfx, ring + i * 0.25, tick(), 0.3)
    add(sfx, spread, riser(final - spread, 60, 240, 0.5), 0.8)
    add(sfx, final, boom(1.4), 1.1)
    add(sfx, final, crash(3.2), 0.6)
    add(sfx, final, bell(86, 3.6), 0.5)
    add(sfx, final + 0.08, bell(93, 3.2), 0.3)
    for i, m in enumerate((38, 50, 57, 62, 66, 69, 74, 78)):
        add(hm, final + 0.012 * i, pluck(m, 4.5, 0.7), 0.85)
        add(ba, final, bass(m, 2.2, 0.8), 0.4 if m < 52 else 0.0)
    add(hm, final, stab((50, 57, 62, 66, 69, 74), 1.6, 0.9), 0.7)
    add(pd, final - 0.05, pad((50, 57, 62, 66, 69, 74, 78), total_s - final + 0.3, 0.9), 1.1)
    add(hm, final + 1.0, pluck(81, 3.0, 0.5), 0.4)
    add(hm, final + 1.25, pluck(86, 3.0, 0.5), 0.36)
    # levels: the silence before the drop is in here (music and effects both)
    cut = lane([(0, 1), (stop - 0.012, 1), (stop, 0), (drop - 0.004, 0), (drop, 1), (total_s + 1, 1)])
    L = lane([(0, 0.8), (t0(2), 0.8), (t0(2) + 0.05, 0.95), (t0(3), 0.95), (t0(3) + 0.1, 0.8), (stop, 1.0), (drop, 1.12), (t1(4), 1.12), (t0(5) + 0.2, 1.0), (final, 1.0), (total_s + 1, 0.95)])
    music = (0.95 * dr + 0.8 * ba + 0.62 * room(hm, 0.3) + 0.5 * room(pd, 0.35)) * L * cut
    fx = 0.6 * room(sfx, 0.28) * cut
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

    def make_room(x_, depth):
        low = band(x_, 0, 200)
        return low * (1 - 0.3 * duck) + (x_ - low) * (1 - depth * duck)

    music, fx = make_room(music * 0.75, 0.78), make_room(fx * 0.75, 0.7)
    bed_in = music + fx
    CEIL = 0.6
    bed = CEIL * np.tanh(bed_in * 1.05 / CEIL)
    g_ = np.abs(bed) / np.maximum(np.abs(bed_in), 1e-9)
    music, fx = music * g_, fx * g_
    out = vo + bed
    scale_ = 0.74 / np.abs(out).max()                          # AAC overshoots on the hits: leave room
    out, music, fx, vo = out * scale_, music * scale_, fx * scale_, vo * scale_
    i1 = int(round(total_s * SR))
    fl = int(0.7 * SR)
    for x_ in (out, music, fx, vo):
        x_[i1 - fl:i1] *= np.linspace(1, 0, fl) ** 1.3
        x_[i1:] = 0
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio"), exist_ok=True)
    encode(out[: i1 + 900], os.path.join(ROOT, "public", "audio", "track.mp4"))
    encode(music[: i1 + 900], os.path.join(ROOT, "audio", "bgm.m4a"))
    encode(fx[: i1 + 900], os.path.join(ROOT, "audio", "sfx.m4a"))
    encode(vo[: i1 + 900], os.path.join(ROOT, "audio", "narration.m4a"))
    db = lambda x_: 20 * np.log10(np.sqrt(np.mean(x_ ** 2)) + 1e-9) if len(x_) else -99.0
    sb = lambda x_: band(x_, 300, 4000)
    V, Bd, sp = sb(vo), sb(music + fx), speaking[: len(vo)]
    print("scene by scene:  mix RMS dB | speech band: voice dB | music+effects under the voice dB | margin")
    for n, s in sc.items():
        i, j = int(s["from"] / FPS * SR), int(s["to"] / FPS * SR)
        q = sp[i:j]
        print(f"  S{n:02d}  {s['from']:3d}–{s['to']:3d}   {db(out[i:j]):6.1f} | {db(V[i:j][q]):6.1f} | {db(Bd[i:j][q]):6.1f} | {db(V[i:j][q]) - db(Bd[i:j][q]):5.1f}")
    i, j = int(stop * SR), int(drop * SR)
    print(f"  the silence before the drop {stop:.2f}–{drop:.2f} s: {db(out[i:j]):.1f} dB;  first 0.25 s of the drop: {db(out[j:j + SR // 4]):.1f} dB")
    print(f"peak {np.abs(out).max():.2f}   total {tl['totalFrames']} frames = {total_s:.2f}s")
    _ = FX


if __name__ == "__main__":
    build()
