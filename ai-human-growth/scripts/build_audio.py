#!/usr/bin/env python3
"""AI 시대, 인간의 성장 (ai-human-growth) — narration placement, music, effects and the final mix.
The music and the effects are synthesized here (no samples, no outside music — nothing to license).

Run from ai-human-growth/:   python scripts/build_audio.py
Needs: Python 3 + numpy. ffmpeg comes from Remotion's compositor package (node_modules).

Reads   src/data/timing.json               the schedule of the film: scenes and cues, in frames (written by hand)
        src/data/script.json               the narration phrase by phrase, and the frame each phrase is placed on
        audio/narration/full-take.mp3      one take of the whole narration
        audio/narration/words.json         its word timestamps (returned by ElevenLabs with the take)
Writes  src/data/voice.json                where every phrase and every word ended up (frames) — the subtitles follow it
        audio/narration/phrase-XX.wav      the take cut into phrases (only at pauses; nothing sped up or shortened)
        public/audio/track.mp4             the finished mix, exactly as long as the film
        audio/narration.m4a · bgm.m4a · sfx.m4a   stems;  audio/sfx/*.wav  the effects one by one

The film keeps its schedule; the voice is fitted into it: every phrase is put on its frame (script.json), so that
"성장", "건너뛰게", "같은 성장", "고민과 판단" and "다르다." are spoken exactly when they appear.
Under the voice the music and the effects are turned down (ducking); the level report shows by how much.

The score — a quiet piano over a soft pad, D minor turning to F major; one note every half second:
  S1  curiosity: single piano notes that climb like a question, a soft tick; a bell when the question is complete
  S2  thinking: lower, a slow pulse, footsteps        S3  the fall: a thud, the music drops to its bass
  S4  growing: an arpeggio that climbs into a bright chord on "성장"
  S5  the lift: a bell, the chip blips, then a fast rising sweep     S6  the same result: a short chime
  S7  the turn: both ideas get a small sound, then the music holds its breath for the question
  S8  the answer: warm broken chords; the laptop ticks away quietly while he climbs
  S9  the ending: calm piano and air; one low chord on "다르다.", ringing out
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


def plan_voice(tm, N):
    """Cut the take into phrases at its pauses and put every phrase on its frame. Returns (voice track, cue overrides)."""
    sc = json.load(open(os.path.join(ROOT, "src", "data", "script.json"), encoding="utf-8"))
    words = json.load(open(os.path.join(ROOT, "audio", "narration", "words.json"), encoding="utf-8"))["words"]
    x = decode(os.path.join(ROOT, "audio", "narration", "full-take.mp3"))
    FPS = tm["fps"]
    HOP = 0.005
    win = int(0.02 * SR)
    e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))[:: int(HOP * SR)]
    db = 20 * np.log10(e + 1e-9)
    ix = lambda t: int(np.clip(round(t / HOP), 0, len(db) - 1))

    def quietest(t0, t1):                                   # the deepest point of a pause
        i0, i1 = ix(t0), max(ix(t0) + 1, ix(t1))
        return (i0 + int(np.argmin(db[i0:i1]))) * HOP

    def onset(t):                                           # where a word really starts (near its timestamp)
        i = ix(quietest(t - 0.2, t + 0.08))
        floor_ = max(db[i] + 10, -42)
        while i < len(db) - 1 and db[i] < floor_:
            i += 1
        return i * HOP

    def offset(t):                                          # where the voice ends before a pause
        i = ix(t)
        while i > 0 and db[i] < -42:
            i -= 1
        return i * HOP

    spans, k = [], 0
    for ph in sc["phrases"]:
        n = len(ph["text"].split())
        got = " ".join(w["text"] for w in words[k:k + n])
        if got != ph["text"]:
            sys.exit(f"script.json and words.json differ:\n  {ph['text']}\n  {got}")
        spans.append((k, k + n))
        k += n
    cuts = [0.0] + [quietest(words[a]["start"] - 0.22, words[a]["start"] + 0.06) for a, _ in spans[1:]] + [len(x) / SR]
    PAD = 0.03
    voice = np.zeros(N)
    out, prev_end = [], -1.0
    lvl = lambda seg: 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)
    for i, (ph, (a, b), c0, c1) in enumerate(zip(sc["phrases"], spans, cuts[:-1], cuts[1:])):
        s0 = max(c0, onset(words[a]["start"]) - PAD)
        s1 = min(len(x) / SR, offset(c1) + 0.06)
        w = ph.get("word", 0)
        anchor = PAD if w == 0 else onset(words[a + w]["start"]) - s0     # the anchor word inside the clip
        at = ph["at"]
        if at == "after":
            start = prev_end + sc["gap"]
        else:
            frame = tm["cues"][at[4:]] if isinstance(at, str) else at
            start = frame / FPS - anchor
        if start < prev_end + 0.06:
            print(f"  ! phrase {i + 1} ({ph['text']}) had to move {prev_end + 0.06 - start:.2f}s later: the phrase before it is still speaking")
            start = prev_end + 0.06
        seg = x[int(s0 * SR): int(s1 * SR)].copy()
        f, f2 = int(0.008 * SR), int(0.03 * SR)                # a short fade in, a longer one out (some phrases end on a breath)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f2:] *= np.linspace(1, 0, f2)
        i0 = int(round(start * SR))
        voice[i0:i0 + len(seg)] += seg[: max(0, N - i0)]
        write_wav(seg, os.path.join(ROOT, "audio", "narration", f"phrase-{i + 1:02d}.wav"))
        fr = lambda t: int(round(t * FPS))
        wl = [{"text": words[j]["text"], "frame": fr(start + PAD + words[j]["start"] - words[a]["start"])} for j in range(a, b)]
        wl[w]["frame"] = fr(start + anchor)
        prev_end = start + (s1 - s0)
        out.append({"n": i + 1, "scene": ph["scene"], "text": ph["text"], "from": fr(start), "to": fr(prev_end), "words": wl})
        print(f"  phrase {i + 1:2d}  {fr(start):4d}–{fr(prev_end):4d}  cut at {lvl(seg[:720]):4.0f} / {lvl(seg[-720:]):4.0f} dB   {ph['text']}")
    cues = {"ask1": out[1]["words"][-1]["frame"]}             # the bell rings when the narrator reaches "걸까?"
    with open(os.path.join(ROOT, "src", "data", "voice.json"), "w", encoding="utf-8") as f:
        json.dump({"_": "Generated by scripts/build_audio.py — where the narration ended up, in frames. Do not edit by hand (edit src/data/script.json).", "cues": cues, "phrases": out}, f, ensure_ascii=False, indent=1)
        f.write("\n")
    return voice, cues, out


def build():
    tm = json.load(open(os.path.join(ROOT, "src", "data", "timing.json"), encoding="utf-8"))
    FPS = tm["fps"]
    total_s = tm["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(909)
    voice, voice_cues, phrases = plan_voice(tm, N)
    tm["cues"].update(voice_cues)
    cut = {s["n"]: s["from"] / FPS for s in tm["scenes"]}
    sec = lambda v: [x / FPS for x in v] if isinstance(v, list) else v / FPS
    C = {k: sec(v) for k, v in tm["cues"].items()}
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
        for delay, g in ((0.071, 0.5), (0.113, 0.38), (0.167, 0.3), (0.241, 0.22), (0.337, 0.15), (0.467, 0.1), (0.631, 0.06)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    # ---- instruments ---------------------------------------------------------------------------------------
    def piano(m, d=3.0, vel=1.0):                           # a soft felt piano
        t = tt(d)
        f = hz(m)
        out = np.zeros(len(t))
        for det in (-0.0012, 0.0014):
            for h, a in enumerate((1, 0.42, 0.2, 0.1, 0.05), 1):
                out += a * np.sin(2 * np.pi * f * h * (1 + det) * t + h) * np.exp(-(0.9 + 0.9 * h) * t)
        out = out / 2.2 + 0.05 * band(noise(d), 300, 3000)[: len(t)] * np.exp(-60 * t)
        return vel * out * np.minimum(1, t / 0.006) * np.clip((d - t) / 0.3, 0, 1)

    def pad(notes, d):
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.005, 0.0, 0.006):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + h + det * 700) / h ** 2.3 for h in range(1, 6))
        return out / (3 * len(notes)) * np.clip(t / 1.0, 0, 1) * np.clip((d - t) / 1.0, 0, 1)

    def bell(m, d=1.4):
        t = tt(d)
        f = hz(m)
        return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * 2 * f * t) * np.exp(-4 * t) + 0.18 * np.sin(2 * np.pi * 3.01 * f * t) * np.exp(-7 * t)) * np.exp(-3.0 * t) * np.minimum(1, t / 0.005)

    def thud(d=1.2, f0=52.0):                               # the fall; softer: a heavy step
        t = tt(d)
        f = f0 + 70 * np.exp(-14 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.5 * np.sin(2 * ph) * np.exp(-5 * t) + 0.35 * np.sin(4.1 * ph) * np.exp(-8 * t)) * np.exp(-3.4 * t) * np.minimum(1, t / 0.004) + 0.4 * band(noise(d), 150, 2200)[: len(t)] * np.exp(-12 * t)

    def step():                                             # a foot on a stair
        t = tt(0.22)
        return (np.sin(2 * np.pi * (95 + 60 * np.exp(-30 * t)) * t) * np.exp(-16 * t) + 0.5 * band(noise(0.22), 250, 2400)[: len(t)] * np.exp(-34 * t)) * np.minimum(1, t / 0.003)

    def pencil(d=0.38):                                     # a marker going over paper
        t = tt(d)
        env = np.sin(np.pi * t / d) ** 0.8 * (0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 9 * t)))
        return band(noise(d), 1400, 7000)[: len(t)] * env

    def squiggle(d=0.6):                                    # the scribble over his head
        t = tt(d)
        f = 620 + 240 * np.sin(2 * np.pi * 7 * t) - 300 * t
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (0.6 * np.sin(ph) + 0.4 * band(noise(d), 1500, 6000)[: len(t)] * np.abs(np.sin(2 * np.pi * 11 * t))) * np.sin(np.pi * t / d) ** 0.7

    def blip(m=84, d=0.14):
        t = tt(d)
        return (np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(2 * np.pi * hz(m) * 2 * t)) * np.exp(-28 * t) * np.minimum(1, t / 0.002)

    def tick():
        t = tt(0.05)
        return (np.sin(2 * np.pi * 2300 * t) * np.exp(-120 * t) + 0.5 * band(noise(0.05), 3000, 9000)[: len(t)] * np.exp(-140 * t)) * np.minimum(1, t / 0.001)

    def pop(f0=420.0):
        t = tt(0.16)
        f = f0 * (1 + 1.2 * np.exp(-30 * t))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-22 * t) * np.minimum(1, t / 0.002)

    def whoosh(d=0.45, lo=400, hi=5000):
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.2

    def lift(d=1.5):                                        # the lift leaves: a fast rising sweep with air
        t = tt(d)
        f = 140 * 2 ** (3.6 * (t / d) ** 1.4)
        ph = 2 * np.pi * np.cumsum(f) / SR
        g = np.minimum(1, t / 0.1) * np.clip((d - t) / 0.5, 0, 1)
        return (0.5 * np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.55 * band(noise(d), 500, 8000)[: len(t)] * (0.3 + 0.7 * t / d)) * g

    def riser(d=1.6):
        t = tt(d)
        f = 196 * 2 ** (1.0 * t / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (0.4 * np.sin(ph) + 0.2 * np.sin(2 * ph) + 0.5 * band(noise(d), 900, 8000)[: len(t)]) * (t / d) ** 2.4

    def shimmer(d=2.0, notes=(84, 86, 89, 91, 93, 96)):
        t = tt(d)
        out = np.zeros(len(t))
        for _ in range(12):
            add(out, rng.uniform(0, d * 0.55), bell(int(rng.choice(notes)), 0.8), rng.uniform(0.3, 1.0))
        return out * np.clip((d - t) / 0.5, 0, 1)

    S = {"pencil": pencil(), "step": step(), "thud": thud(), "squiggle": squiggle(), "lift_bell": bell(81) + 0.8 * np.pad(bell(77), (int(0.18 * SR), 0))[: len(bell(81))],
         "lift_up": lift(), "chip_blip": blip(), "pop": pop(), "tick": tick(), "chime": shimmer(1.2), "riser": riser(), "whoosh": whoosh()}

    # ---- music ----------------------------------------------------------------------------------------------
    # (start, bass, chord for the pad, notes the piano picks from)
    CH = [(0.0, 38, (50, 57, 62, 65), (62, 65, 69, 72, 74)),          # Dm      curiosity
          (cut[2], 34, (46, 53, 58, 62), (58, 62, 65)),               # B♭      thinking
          (cut[3], 31, (43, 50, 55, 58), (55, 58)),                   # Gm      the fall
          (cut[4], 34, (46, 53, 58, 62), (58, 62, 65, 70)),           # B♭      up again …
          (cut[4] + 1.0, 36, (48, 55, 60, 64), (60, 64, 67, 72)),     # C
          (C["grow4"], 41, (53, 57, 60, 65), (65, 69, 72, 77)),       # F       "성장"
          (cut[5], 38, (50, 57, 62, 65), (62, 65, 69)),               # Dm      the lift
          (cut[5] + 2.0, 36, (48, 55, 60, 64), (64, 67, 72)),         # C
          (C["arrive6"], 41, (53, 57, 60, 65), (65, 69, 72, 77)),     # F       the same result
          (cut[7], 38, (50, 57, 62, 65), (62, 65, 69)),               # Dm      but …
          (C["dip7"][0], 34, (46, 53, 58), (58, 62)),                 # B♭      (held breath)
          (cut[8], 41, (53, 57, 60, 65), (60, 65, 69, 72)),           # F       the answer
          (cut[8] + 2.0, 40, (52, 55, 60, 64), (60, 64, 67, 72)),     # C/E
          (cut[8] + 4.0, 38, (50, 57, 62, 65), (62, 65, 69, 74)),     # Dm
          (cut[9], 34, (46, 53, 58, 62), (58, 62, 65, 70)),           # B♭      the ending
          (cut[9] + 2.0, 41, (53, 57, 60, 65), (60, 65, 69, 72)),     # F
          (cut[9] + 4.0, 36, (48, 55, 60, 64), (60, 64, 67, 72)),     # C
          (C["last9"], 41, (41, 53, 57, 60, 65), (65, 69, 72))]       # F       "다르다."
    ends = [c[0] for c in CH[1:]] + [total_s]
    d0, d1 = C["dip7"]
    L_piano = lane([(0, 0.7), (cut[2], 0.6), (cut[3], 0.6), (cut[3] + 0.05, 0.0), (cut[4] - 0.05, 0.0), (cut[4], 0.6), (C["grow4"], 1.0), (cut[5], 0.6), (C["shoot5"], 0.3), (C["arrive6"], 0.7),
                    (cut[7], 0.7), (d0, 0.6), (d0 + 0.25, 0.0), (d1, 0.0), (cut[8], 0.85), (cut[9], 0.8), (C["last9"], 0.9), (total_s, 0.9)])
    L_pad = lane([(0, 0.6), (cut[3], 0.7), (cut[4], 0.7), (C["grow4"], 1.0), (cut[5], 0.8), (C["arrive6"], 1.0), (cut[7], 0.8), (d0, 0.7), (d0 + 0.3, 0.3), (d1, 0.3), (cut[8], 0.9), (cut[9], 1.0), (total_s - 1.6, 0.9), (total_s, 0.0)])
    pn, pd = np.zeros(N), np.zeros(N)
    for (t0, bass, chord, picks), t1 in zip(CH, ends):
        add(pd, t0 - 0.4, pad(chord, t1 - t0 + 1.2))
        add(pn, t0, piano(bass, 3.2, 0.75))
        k = 1
        while t0 + k * 0.5 < t1 - 0.05:
            tk = t0 + k * 0.5
            rising = cut[4] <= tk < C["grow4"]                   # the climb: every note a step higher, twice as fast
            if rising:
                for j in range(2):
                    step_i = int(round((tk + j * 0.25 - cut[4]) / 0.25))
                    add(pn, tk + j * 0.25, piano(58 + (0, 2, 3, 5, 7, 9, 10, 12, 14, 15, 17, 19, 21, 22)[min(13, step_i)], 1.6, 0.4 + 0.035 * step_i))
            else:
                sparse = tk < cut[2] or tk >= cut[9]             # question and ending: fewer notes
                if not sparse or k % 2 == 0:
                    add(pn, tk, piano(picks[(k * 2 + int(t0 * 3)) % len(picks)], 2.6, 0.5 + 0.12 * ((k + 1) % 2)))
            k += 1
    # the question of scene 1 climbs: D – F – A – (C) … and stays open
    for i, m in enumerate((74, 77, 81)):
        add(pn, 0.25 + i * 0.5, piano(m, 2.4, 0.55))
    add(pn, C["ask7"], piano(70, 3.0, 0.9))                      # one note alone for "같은 성장을 했을까?"
    add(pn, C["ask7"], piano(46, 3.0, 0.6))
    for m, g in ((29, 0.9), (53, 0.8), (65, 0.7), (72, 0.6), (77, 0.5)):   # "다르다."
        add(pn, C["last9"], piano(m, 4.5, g))
    music = room(0.6 * pn * L_piano, 0.36) + 0.5 * pd * L_pad
    music += 0.02 * band(rng.uniform(-1, 1, N), 1500, 7000) * L_pad      # air

    # ---- effects --------------------------------------------------------------------------------------------
    sfx = np.zeros(N)
    for t0 in (0.0, cut[2] - 0.03, cut[8] - 0.03):               # drawn on
        add(sfx, t0, pencil(0.36), 0.3)
        add(sfx, t0 + 0.16, pencil(0.3), 0.22)
    for k in range(7):                                           # curiosity: a soft tick
        add(sfx, 0.5 + k * 0.5, tick(), 0.12)
    add(sfx, C["ask1"], bell(86, 1.4), 0.4)                      # the question is complete
    add(sfx, C["ask1"] + 0.09, bell(93, 1.2), 0.3)
    for t0 in C["who1"]:
        add(sfx, t0, pencil(0.3), 0.26)
    for i, t0 in enumerate(C["steps2"]):
        add(sfx, t0, step(), 0.55 + 0.06 * i)
    add(sfx, C["fall3"], thud(1.4), 1.0)                         # the fall
    add(sfx, C["fall3"] + 0.02, whoosh(0.2, 200, 2500), 0.4)
    add(sfx, C["fall3"] + 0.16, squiggle(), 0.3)
    add(sfx, C["rise4"] - 0.05, whoosh(0.4, 300, 3000), 0.3)     # up again
    add(sfx, C["grow4"] - 1.6, riser(1.6), 0.4)
    add(sfx, C["grow4"], shimmer(1.6), 0.18)
    add(sfx, C["grow4"], thud(0.8, 70.0), 0.4)
    add(sfx, C["door5"], S["lift_bell"], 0.45)                   # the lift
    add(sfx, C["door5"], whoosh(0.45, 300, 2500), 0.25)
    for t0 in C["chip5"]:
        add(sfx, t0, blip(88), 0.3)
        add(sfx, t0 + 0.07, blip(93), 0.24)
    add(sfx, C["skip5"], whoosh(0.3, 800, 7000), 0.4)
    add(sfx, C["shoot5"] - 0.1, lift(1.7), 0.6)
    add(sfx, C["arrive6"] - 0.2, whoosh(0.35, 300, 3000), 0.35)  # the same result
    for i, m in enumerate((77, 81, 84, 89)):
        add(sfx, C["arrive6"] + i * 0.075, bell(m, 1.3), 0.17)
    add(sfx, C["arrive6"] + 0.3, shimmer(1.3), 0.11)
    add(sfx, cut[7] - 0.1, whoosh(0.4, 300, 3000), 0.3)          # side by side
    add(sfx, C["bubbles7"][0], pop(300.0), 0.5)
    add(sfx, C["bubbles7"][0] + 0.05, thud(0.5, 80.0), 0.3)
    add(sfx, C["bubbles7"][1], pop(520.0), 0.45)
    for k in range(4):
        add(sfx, C["bubbles7"][1] + 0.1 + k * 0.13, tick(), 0.3)
    add(sfx, C["ask7"], thud(1.2, 46.0), 0.45)                   # the question, almost alone
    k = 0
    while C["work8"] + k * 0.25 < cut[9] - 0.3:                  # the laptop works on, quietly
        tk = C["work8"] + k * 0.25
        if k % 8 not in (3, 7):
            add(sfx, tk, blip(88 + (0, 5, 3, 7)[k % 4], 0.08), 0.07 if tk > C["judge8"] else 0.12)
        k += 1
    add(sfx, C["move8"], whoosh(0.9, 250, 2500), 0.22)
    add(sfx, C["judge8"], thud(0.9, 60.0), 0.45)
    add(sfx, C["judge8"], shimmer(1.4), 0.18)
    for t0 in C["steps8"]:
        add(sfx, t0, step(), 0.5)
    add(sfx, cut[9] - 0.15, whoosh(0.5, 250, 2500), 0.28)        # higher
    for t0 in C["flag9"]:
        add(sfx, t0, shimmer(1.5, (89, 93, 96, 101)), 0.16)
    add(sfx, C["last9"], thud(1.8, 44.0), 0.55)                  # "다르다."

    # ---- mix ------------------------------------------------------------------------------------------------
    # the voice in front; music and effects step back while it speaks (they start to fall 0.15 s before a word)
    w_ = int(0.03 * SR)
    env = np.sqrt(np.convolve(voice ** 2, np.ones(w_) / w_, "same"))
    w2 = int(0.3 * SR)
    env = np.convolve(np.minimum(1, env / 0.03), np.ones(w2) / w2, "same")
    vo = 1.3 * voice
    mus = 0.6 * music * (1 - 0.8 * env)
    fx = 0.36 * room(sfx, 0.2) * (1 - 0.72 * env)
    mix = vo + mus + fx
    k = 0.9 / np.abs(np.tanh(mix * 1.1)).max()
    out = np.tanh(mix * 1.1) * k
    fl = int(1.6 * SR)                                           # the music rings out and is gone with the last frame
    i1 = int(round(total_s * SR))
    for x in (out, mus, fx, vo):
        x[i1 - fl:i1] *= np.linspace(1, 0, fl) ** 1.5
        x[i1:] = 0
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio", "sfx"), exist_ok=True)
    encode(out, os.path.join(ROOT, "public", "audio", "track.mp4"))
    encode(vo, os.path.join(ROOT, "audio", "narration.m4a"))
    encode(mus, os.path.join(ROOT, "audio", "bgm.m4a"))
    encode(fx, os.path.join(ROOT, "audio", "sfx.m4a"))
    for name, s in S.items():
        write_wav(0.8 * s / (np.abs(s).max() + 1e-9), os.path.join(ROOT, "audio", "sfx", f"{name}.wav"))

    db = lambda x: 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9) if len(x) else -99.0
    hp = lambda x: band(x, 150, 20000)
    V, B = hp(vo), hp(mus + fx)
    speaking = env > 0.5
    print("levels (> 150 Hz, dB):  voice | music+effects under the voice | music+effects in the gaps")
    for s in tm["scenes"]:
        i, j = int(s["from"] / FPS * SR), int(s["to"] / FPS * SR)
        sp = speaking[i:j]
        print(f"  S{s['n']:02d}   {db(V[i:j][sp]):6.1f} | {db(B[i:j][sp]):6.1f} | {db(B[i:j][~sp]):6.1f}")
    print(f"peak {np.abs(out).max():.2f}   total {tm['totalFrames']} frames = {total_s:.2f}s   bell of scene 1 on frame {tm['cues']['ask1']}")


if __name__ == "__main__":
    build()
