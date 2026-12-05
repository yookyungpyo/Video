#!/usr/bin/env python3
"""제안의 본질 (proposal-customer-success) — narration timing, music, effects and the final mix.
The music and the effects are synthesized here (no samples, no outside music — nothing to license).

Run from proposal-customer-success/:   python scripts/build_audio.py
Needs: Python 3 + numpy. ffmpeg comes from Remotion's compositor package (node_modules).

Reads   src/data/script.json               the sentences (neg / pos per scene), gaps, bpm
        audio/narration/full-take.mp3      one take of the whole narration
        audio/narration/words.json         its word timestamps (returned by ElevenLabs with the take)
Writes  src/data/timing.json               the schedule in frames — scenes (from / to / voice / hit / words), end card
        audio/narration/scene-0X.wav       the take cut into scenes (only at pauses; nothing sped up or shortened)
        public/audio/track.mp4             the finished mix, exactly as long as the film
        audio/narration.m4a · bgm.m4a · sfx.m4a   stems;  audio/sfx/*.wav  the effects one by one

Timing: the voice decides. Every scene's clip is placed so that the first word of its key sentence (pos) falls
on an eighth note of the music (120 bpm → every 0.25 s) — that moment is the scene's "hit": riser, impact, brass
and the big line all land on it. Scenes follow each other with at least `gap` seconds of silence.

The score — D minor, 120 bpm, one chord per 2-second bar (Dm – B♭ – F – C):
  S1      a low hit on the first frame, a dark drone, a second hit with "무엇일까?"
  S2      the pulse (eighth notes) and the bass enter — grey, held back; the brass opens on "고객의 성공"
  S3      an arpeggio is added
  S4      low drums, the pad opens
  S5      everything: the highest tension, a long riser into scene 6
  S6      the release: broad chords, half-time; a last riser
  end     one final hit on "고객의 성공을 팔아라." — the music stops on it and rings out
Under the voice the music and the effects are turned down (ducking); the level report at the end shows by how much.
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


def decode(path):
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", path, "-ac", "1", "-ar", str(SR), w], check=True)
        with wave.open(w) as wf:
            return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(float) / 32768


def plan_voice():
    """Cut the take into scenes at its pauses and lay the scenes out on the beat. Returns (timing, voice track)."""
    sc = json.load(open(os.path.join(ROOT, "src", "data", "script.json"), encoding="utf-8"))
    words = json.load(open(os.path.join(ROOT, "audio", "narration", "words.json"), encoding="utf-8"))["words"]
    x = decode(os.path.join(ROOT, "audio", "narration", "full-take.mp3"))
    FPS = 30
    HOP = 0.005
    win = int(0.02 * SR)
    e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))[:: int(HOP * SR)]
    db = 20 * np.log10(e + 1e-9)
    ix = lambda t: int(np.clip(round(t / HOP), 0, len(db) - 1))

    def quietest(t0, t1):                                   # the deepest point of a pause
        i0, i1 = ix(t0), max(ix(t0) + 1, ix(t1))
        return (i0 + int(np.argmin(db[i0:i1]))) * HOP

    def onset(t):                                           # where a word really starts (near its timestamp)
        q = quietest(t - 0.2, t + 0.08)
        i = ix(q)
        floor_ = max(db[i] + 10, -42)
        while i < len(db) - 1 and db[i] < floor_:
            i += 1
        return i * HOP

    def offset(t):                                          # where the voice ends before a pause
        i = ix(t)
        while i > 0 and db[i] < -42:
            i -= 1
        return i * HOP

    parts, k = [], 0
    for part in sc["scenes"] + [dict(sc["end"], n="end")]:
        ng, npos = len(part["neg"].split()), len(part["pos"].split())
        got = " ".join(w["text"] for w in words[k:k + ng + npos])
        if got != part["neg"] + " " + part["pos"]:
            sys.exit(f"script.json and words.json differ in scene {part['n']}:\n  {part['neg']} {part['pos']}\n  {got}")
        parts.append((part, k, k + ng, k + ng + npos))
        k += ng + npos
    cuts = [0.0] + [quietest(words[a]["start"] - 0.22, words[a]["start"] + 0.06) for _, a, _, _ in parts[1:]] + [len(x) / SR]

    G = 60 / sc["bpm"] / 2                                   # an eighth note
    up = lambda t: np.ceil(t / G - 1e-6) * G
    down = lambda t: np.floor(t / G + 1e-6) * G
    fr = lambda t: int(round(t * FPS))
    PAD = 0.03
    N_max = int((len(x) / SR + 30) * SR)
    voice = np.zeros(N_max)
    scenes, t, prev_end, end = [], sc["lead"], 0.0, None

    def put(seg_a, seg_b, at):
        seg = x[int(seg_a * SR): int(seg_b * SR)].copy()
        f = int(0.008 * SR)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
        i0 = int(round(at * SR))
        voice[i0:i0 + len(seg)] += seg
        return seg

    for (part, a, b, c), c0, c1 in zip(parts, cuts[:-1], cuts[1:]):
        s0 = max(c0, onset(words[a]["start"]) - PAD)         # first sound of the scene
        p0 = onset(words[b]["start"])                        # first sound of the key sentence
        s1 = min(len(x) / SR, offset(c1) + 0.06)             # last sound of the scene
        if part.get("twoSentences"):                         # two sentences: the second one starts on the beat
            mid = quietest(words[b]["start"] - 0.22, words[b]["start"] + 0.06)
            a1 = offset(mid) + 0.05
            start = t
            hit = up(start + (a1 - s0) + sc["gap"])
            seg = np.concatenate([put(s0, a1, start), np.zeros(int(round((hit - start - (a1 - s0)) * SR))), put(p0 - PAD, s1, hit - PAD)])
            vend = hit + (s1 - p0)
        else:
            hit = up(t + (p0 - s0))
            start = hit - (p0 - s0)
            seg = put(s0, s1, start)
            vend = start + (s1 - s0)
        frm = 0.0 if not scenes and part["n"] != "end" else max(down(start - 0.1), prev_end + 0.06)
        wl = [{"text": w["text"], "frame": fr(hit + w["start"] - words[b]["start"])} for w in words[b:c]]
        wl[0]["frame"] = fr(hit)
        item = {"from": fr(frm), "voice": fr(start), "hit": fr(hit), "voiceEnd": fr(vend), "words": wl}
        if part["n"] == "end":
            eng = up(vend + 0.15)
            end = dict(item, line=fr(start), english=fr(eng))
            total = fr(eng + sc["endHold"])
        else:
            scenes.append(dict(n=part["n"], title=part["title"], **item))
            write_wav(seg, os.path.join(ROOT, "audio", "narration", f"scene-{part['n']:02d}.wav"))
        prev_end, t = vend, vend + sc["gap"] + part.get("tail", 0.0)
    for i, s_ in enumerate(scenes):
        s_["to"] = scenes[i + 1]["from"] if i + 1 < len(scenes) else end["from"]
    tm = {"_": "Generated by scripts/build_audio.py from the narration — do not edit by hand (edit src/data/script.json and run the script). Frames at 30 fps. voice = the narrator starts the scene, hit = the first word of the key sentence (on an eighth note of the music), words = the words of the key sentence.",
          "fps": FPS, "bpm": sc["bpm"], "totalFrames": total,
          "scenes": [{k_: s_[k_] for k_ in ("n", "title", "from", "to", "voice", "hit", "voiceEnd", "words")} for s_ in scenes],
          "end": {k_: end[k_] for k_ in ("from", "line", "hit", "english", "voiceEnd", "words")}}
    with open(os.path.join(ROOT, "src", "data", "timing.json"), "w", encoding="utf-8") as f:
        f.write(json.dumps(tm, ensure_ascii=False, indent=1).replace("\n    ", " ").replace("\n   }", " }") + "\n")
    return tm, voice


def build():
    tm, voice_all = plan_voice()
    FPS = tm["fps"]
    total_s = tm["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900                      # a little more than the film, so the last frame has sound data
    T = np.arange(N) / SR
    rng = np.random.default_rng(805)
    sc = {s["n"]: s for s in tm["scenes"]}
    cut = {n: s["from"] / FPS for n, s in sc.items()}
    hit = {n: s["hit"] / FPS for n, s in sc.items()}
    end = {k: v / FPS for k, v in tm["end"].items() if k != "words"}
    voice = voice_all[:N] if len(voice_all) >= N else np.pad(voice_all, (0, N - len(voice_all)))
    BEAT = 60 / tm["bpm"]
    BAR = 4 * BEAT
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)

    def tt(d):
        return np.arange(int(d * SR)) / SR

    def add(buf, t0, sig, g=1.0):
        i0 = int(round(t0 * SR))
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
        ts, vs = zip(*points)
        return np.interp(T, ts, vs)

    def room(x, wet=0.3):
        out = x.copy()
        for delay, g in ((0.061, 0.5), (0.097, 0.42), (0.149, 0.34), (0.223, 0.27), (0.331, 0.2), (0.479, 0.14), (0.673, 0.09), (0.911, 0.05)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    # ---- instruments ---------------------------------------------------------------------------------------
    def bass(m, d):                                         # a low string: fundamental plus overtones a phone can play
        t = tt(d)
        f = hz(m)
        out = sum(np.sin(2 * np.pi * f * h * t + h * 0.7) / h ** 1.25 for h in range(1, 9))
        return out / 2.6 * np.minimum(1, t / 0.03) * np.clip((d - t) / 0.12, 0, 1) * (0.75 + 0.25 * np.exp(-3 * t))

    def pluck(m, d=0.3, bright=1.0):                        # the pulse
        t = tt(d)
        f = hz(m)
        out = sum(np.sin(2 * np.pi * f * h * t) / h ** (1.5 - 0.4 * bright) * np.exp(-(5 + 3.2 * h) * t) for h in range(1, 9))
        return out / 1.8 * np.minimum(1, t / 0.004)

    def pad(notes, d):
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.006, 0.0, 0.007):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + h + det * 600) / h ** 2.0 for h in range(1, 7))
        return out / (3 * len(notes)) * np.clip(t / 0.7, 0, 1) * np.clip((d - t) / 0.7, 0, 1)

    def bell(m, d=1.2):                                     # the arpeggio
        t = tt(d)
        f = hz(m)
        return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-4 * t) + 0.16 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-7 * t)) * np.exp(-3.4 * t) * np.minimum(1, t / 0.005)

    def brass(notes, d=3.0, bright=1.0):                    # the chord that opens on a key sentence
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.004, 0.004):
                f = hz(m) * (1 + det) * (1 + 0.003 * np.sin(2 * np.pi * 5 * t))
                ph = 2 * np.pi * np.cumsum(f) / SR
                out += sum(np.sin(h * ph) / h ** (1.5 - 0.3 * bright) * np.exp(-0.25 * h * t) for h in range(1, 11))
        return out / (2.2 * len(notes)) * np.minimum(1, t / 0.04) * np.exp(-1.15 * t) * np.clip((d - t) / 0.3, 0, 1)

    def impact(d=2.4, body=1.0):
        t = tt(d)
        f = 38 + 70 * np.exp(-9 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        low = (np.sin(ph) + 0.55 * np.sin(2 * ph) * np.exp(-3.5 * t) + 0.4 * np.sin(4.02 * ph) * np.exp(-6 * t) + 0.25 * np.sin(6.1 * ph) * np.exp(-9 * t)) * np.exp(-1.9 * t)
        crack = band(noise(d), 150, 2600)[: len(t)] * np.exp(-7 * t) * 0.5
        return (body * low + crack) * np.minimum(1, t / 0.004)

    def drum(d=0.7, f0=62.0):                               # a low drum
        t = tt(d)
        f = f0 + 60 * np.exp(-22 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.5 * np.sin(2.3 * ph) * np.exp(-9 * t) + 0.3 * np.sin(3.7 * ph) * np.exp(-12 * t)) * np.exp(-5.5 * t) + 0.3 * band(noise(d), 200, 1500)[: len(t)] * np.exp(-30 * t)

    def tick():
        t = tt(0.07)
        return (np.sin(2 * np.pi * 2100 * t) * np.exp(-90 * t) + 0.6 * band(noise(0.07), 2500, 9000)[: len(t)] * np.exp(-110 * t)) * np.minimum(1, t / 0.001)

    def check():                                            # a box is ticked
        t = tt(0.16)
        return np.sin(2 * np.pi * 1320 * t) * np.exp(-34 * t) + 0.5 * np.sin(2 * np.pi * 1980 * t) * np.exp(-44 * t) + 0.35 * band(noise(0.16), 2500, 9000)[: len(t)] * np.exp(-90 * t)

    def click():                                            # the puzzle piece goes in
        t = tt(0.22)
        return np.sin(2 * np.pi * 1150 * t) * np.exp(-60 * t) + 0.9 * np.sin(2 * np.pi * 210 * t) * np.exp(-26 * t) + 0.6 * band(noise(0.22), 800, 6000)[: len(t)] * np.exp(-110 * t)

    def whoosh(d=0.45, lo=400, hi=5000):
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.2

    def riser(d=1.0):                                       # air and a rising tone, cut off on the hit
        t = tt(d)
        f = 220 * 2 ** (1.6 * t / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        g = (t / d) ** 2.6
        return (0.7 * band(noise(d), 900, 9000)[: len(t)] + 0.35 * np.sin(ph) + 0.2 * np.sin(2 * ph)) * g

    def shimmer(d=2.2):
        t = tt(d)
        out = np.zeros(len(t))
        for _ in range(12):
            add(out, rng.uniform(0, d * 0.6), bell(int(rng.choice([86, 89, 93, 98])), 0.8), rng.uniform(0.3, 1.0))
        return out * np.clip((d - t) / 0.5, 0, 1)

    S = {"impact": impact(), "whoosh": whoosh(), "riser": riser(), "check": check(), "puzzle_click": click(), "tick": tick(), "drum": drum(), "shimmer": shimmer()}

    # ---- harmony --------------------------------------------------------------------------------------------
    #          bass  chord (pad / brass)        arpeggio
    CH = [(38, (50, 57, 62, 65), (74, 77, 81, 86)),         # Dm
          (34, (46, 53, 58, 62), (70, 74, 77, 82)),         # B♭
          (41, (48, 53, 57, 60), (72, 77, 81, 84)),         # F
          (36, (48, 55, 60, 64), (72, 76, 79, 84))]         # C
    chord_at = lambda t: CH[int(t // BAR) % 4]

    t_end = end["hit"]                                      # the music stops on the last hit
    c = cut
    L_pulse = lane([(0, 0), (c[2] - 0.01, 0), (c[2], 0.5), (c[3], 0.7), (c[4], 0.85), (c[5], 1.0), (c[6] - 0.01, 1.0), (c[6], 0.55), (t_end - 0.02, 0.7), (t_end, 0), (total_s + 1, 0)])
    L_bass = lane([(0, 0), (c[2] - 0.01, 0), (c[2], 0.6), (c[4], 0.85), (c[5], 1.0), (t_end - 0.02, 1.0), (t_end, 0), (total_s + 1, 0)])
    L_pad = lane([(0, 0.5), (c[2], 0.45), (c[3], 0.6), (c[4], 0.8), (c[5], 0.95), (c[6], 1.15), (t_end - 0.02, 1.2), (t_end, 0), (total_s + 1, 0)])
    L_arp = lane([(0, 0), (c[3] - 0.01, 0), (c[3], 0.6), (c[5], 1.0), (c[6], 0.8), (t_end - 0.02, 0.9), (t_end, 0), (total_s + 1, 0)])
    L_drum = lane([(0, 0), (c[4] - 0.01, 0), (c[4], 0.75), (c[5], 1.0), (c[6] - 0.01, 1.0), (c[6], 0.0), (total_s + 1, 0)])

    pulse, low, pd, arp, drums, stabs = (np.zeros(N) for _ in range(6))
    # drone under the question
    add(pd, 0.0, pad((26, 38, 45, 50), c[2] + 0.6), 0.9)
    b = 0
    while b * BAR < t_end:
        t0 = b * BAR
        root, chord, high = CH[b % 4]
        add(pd, t0 - 0.35, pad(chord + ((chord[1] + 12,) if t0 >= c[4] else ()), BAR + 1.0))
        add(low, t0, bass(root, BAR * 0.98))
        add(low, t0, bass(root - 12 if root - 12 >= 26 else root, BAR * 0.98), 0.5)
        for k in range(8):                                  # eighth notes: root, fifth, octave
            tk = t0 + k * BEAT / 2
            if tk >= t_end:
                break
            m = (root + 12, root + 19, root + 24, root + 19)[k % 4]
            add(pulse, tk, pluck(m, 0.34, 0.5 + 0.5 * min(1, tk / c[5])), 1.0 if k % 2 == 0 else 0.72)
            if tk >= c[3]:
                order = (0, 1, 2, 3, 2, 1, 2, 1)
                add(arp, tk, bell(high[order[k]], 1.0), 0.8 if k % 4 == 0 else 0.55)
        for k, g in ((0, 1.0), (1.5, 0.55), (2.5, 0.7), (3.5, 0.45)):   # low drums: 1 · (2+) · (3+) · (4+)
            add(drums, t0 + k * BEAT, drum(0.7, 62.0 if k == 0 else 74.0), g)
        if t0 >= c[5] and t0 < c[6]:                        # the tension: sixteenth ticks
            for k in range(16):
                add(drums, t0 + k * BEAT / 4, tick(), 0.1 if k % 4 else 0.2)
        b += 1
    # the brass opens on every key sentence — a little higher and brighter each time
    for n, lift, g in ((2, 0, 0.75), (3, 0, 0.8), (4, 0, 0.9), (5, 12, 1.0), (6, 12, 1.0)):
        root, chord, _ = chord_at(hit[n])
        add(stabs, hit[n], brass((root + 12,) + tuple(m + lift for m in chord[1:]), 3.2, 0.5 + 0.1 * n), g)
    add(stabs, c[6], brass((38, 50, 57, 62, 69), 3.0, 0.8), 0.7)   # the release on the cut into scene 6
    add(stabs, t_end, brass((38, 50, 57, 62, 69, 74), 4.2, 1.0), 1.25)   # the last chord: D with an open fifth, rings out

    music = room(0.5 * pulse * L_pulse + 0.3 * arp * L_arp + 0.9 * stabs, 0.3) + 0.55 * low * L_bass + 0.62 * pd * L_pad + 0.55 * drums * L_drum

    # ---- effects --------------------------------------------------------------------------------------------
    sfx = np.zeros(N)
    add(sfx, 0.0, impact(2.6, 1.2), 1.0)                    # first frame
    add(sfx, hit[1] - 0.35, whoosh(0.35, 300, 3000), 0.3)
    add(sfx, hit[1], impact(2.0), 0.7)                      # "무엇일까?"
    for n in (2, 3, 4, 5, 6):
        add(sfx, c[n] - 0.22, whoosh(0.42), 0.42)           # the cut
        add(sfx, hit[n] - 1.0, riser(1.0), 0.3 + 0.05 * n)
        add(sfx, hit[n], impact(2.4, 1.0 + 0.08 * n), 0.62 + 0.07 * n)
        add(sfx, hit[n] + 0.05, shimmer(1.8), 0.12)
    part = lambda n, f: c[n] + (hit[n] - c[n]) * f          # a moment between the cut and the hit (as in src/config/cues.ts)
    for f in (0.14, 0.36, 0.58):                            # scene 2: the three blocks, scene 3: the three boxes
        add(sfx, part(2, f), tick(), 0.3)
        add(sfx, part(3, f), check(), 0.4)
    add(sfx, hit[4] - 0.8, whoosh(0.6, 200, 2500), 0.3)     # along the road
    add(sfx, part(5, 0.55), click(), 0.55)                  # the puzzle piece
    add(sfx, c[6] - 2.0, riser(2.0), 0.5)                   # the long riser into scene 6
    add(sfx, c[6], impact(2.8, 1.3), 0.85)
    add(sfx, end["from"] - 0.25, whoosh(0.5, 250, 4000), 0.4)
    add(sfx, t_end - 0.5, riser(0.5), 0.5)
    add(sfx, t_end, impact(3.2, 1.5), 1.25)                 # "고객의 성공을 팔아라."
    add(sfx, end["english"], tick(), 0.3)
    add(sfx, end["english"] + 0.03, shimmer(2.0), 0.14)

    # ---- mix ------------------------------------------------------------------------------------------------
    # the voice in front; music and effects step back while it speaks (they start to fall 0.15 s before a word)
    w_ = int(0.03 * SR)
    env = np.sqrt(np.convolve(voice ** 2, np.ones(w_) / w_, "same"))
    w2 = int(0.3 * SR)
    env = np.convolve(np.minimum(1, env / 0.03), np.ones(w2) / w2, "same")
    vo = 1.25 * voice
    mus = 0.3 * music * (1 - 0.6 * env)
    fx = 0.26 * room(sfx, 0.18) * (1 - 0.45 * env)
    mix = vo + mus + fx
    k = 0.9 / np.abs(np.tanh(mix * 1.1)).max()
    out = np.tanh(mix * 1.1) * k
    fl = int(0.6 * SR)                                       # the tail fades with the last frames
    i1 = int(round(total_s * SR))
    for x_ in (out, mus, fx, vo):
        x_[i1 - fl:i1] *= np.linspace(1, 0, fl)
        x_[i1:] = 0
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio", "sfx"), exist_ok=True)
    encode(out, os.path.join(ROOT, "public", "audio", "track.mp4"))
    encode(vo, os.path.join(ROOT, "audio", "narration.m4a"))
    encode(mus, os.path.join(ROOT, "audio", "bgm.m4a"))
    encode(fx, os.path.join(ROOT, "audio", "sfx.m4a"))
    for name, s_ in S.items():
        write_wav(0.8 * s_ / (np.abs(s_).max() + 1e-9), os.path.join(ROOT, "audio", "sfx", f"{name}.wav"))

    # ---- report ---------------------------------------------------------------------------------------------
    db = lambda x_: 20 * np.log10(np.sqrt(np.mean(x_ ** 2)) + 1e-9) if len(x_) else -99.0
    hp = lambda x_: band(x_, 150, 20000)
    V, B = hp(vo), hp(mus + fx)
    speaking = env > 0.5
    print("levels (> 150 Hz, dB):  voice | music+effects under the voice | music+effects in the gaps")
    spans = [(f"S{n:02d}", s_["from"], s_["to"]) for n, s_ in sc.items()] + [("END", tm["end"]["from"], tm["totalFrames"])]
    for name, a_, b_ in spans:
        i, j = int(a_ / FPS * SR), int(b_ / FPS * SR)
        sp = speaking[i:j]
        print(f"  {name}   {db(V[i:j][sp]):6.1f} | {db(B[i:j][sp]):6.1f} | {db(B[i:j][~sp]):6.1f}")
    print(f"peak {np.abs(out).max():.2f}   total {tm['totalFrames']} frames = {total_s:.2f}s")
    for s_ in tm["scenes"]:
        print(f"  S{s_['n']:02d}  {s_['from']:4d}–{s_['to']:4d}   voice {s_['voice']:4d}   hit {s_['hit']:4d}   voice ends {s_['voiceEnd']:4d}")
    e_ = tm["end"]
    print(f"  END  {e_['from']:4d}–{tm['totalFrames']:4d}   line {e_['line']:4d}   hit {e_['hit']:4d}   voice ends {e_['voiceEnd']:4d}   english {e_['english']:4d}")


if __name__ == "__main__":
    build()
