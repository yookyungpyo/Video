#!/usr/bin/env python3
"""AI 시대의 PMF & GTM — blue edition (pmf-gtm-blue) — narration timing, music, effects, subtitles and the final mix.
The music and the effects are synthesized here (no samples, no outside music — nothing to license).

Run from pmf-gtm-blue/:   python scripts/build_audio.py
Needs: Python 3 + numpy. ffmpeg comes from Remotion's compositor package (node_modules).

Reads   src/data/script.json               scenes: subtitle chunks, how each scene enters, sounds on words; the ending
        audio/narration/full-take.mp3      one take of the whole narration
        audio/narration/words.json         its word timestamps (returned by ElevenLabs with the take)
Writes  src/data/timing.json               the schedule in frames: scenes (from / to / words / chunks) and the ending
        subtitles.srt · narration_script.txt
        audio/narration/scene-XX.wav       the take cut into scenes (only at pauses; nothing sped up or shortened)
        public/audio/track.mp4             the finished mix, exactly as long as the film
        audio/narration.m4a · bgm.m4a · sfx.m4a   stems;  audio/sfx/*.wav  the effects one by one

Timing: the voice decides. The scenes follow each other with `gap` seconds of silence; a subtitle chunk and a
keyword appear on the frame the narrator says their first word.

The score — minimal electronic, 112 bpm, in E minor: a soft deep kick, a sub bass that answers it, a cold pad, a glassy arpeggio.
  S1–S4    bare: kick, bass, pad
  S5–S7    PMF — the music steps back for a moment, a heavy bass impact on "PMF", then the arpeggio enters
  S8–S10   GTM — the same impact on "GTM", then brighter: a rim click, more hats
  S11–S12  full
  ending   the band stops; a low note stays, one deep pulse for every line, a rising synth, a clear last chord when PMF × GTM join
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


def decode(path):
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", path, "-ac", "1", "-ar", str(SR), w], check=True)
        with wave.open(w) as wf:
            return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(float) / 32768


def plan_voice():
    """Cut the take into scenes at its pauses and lay them out one after another. Returns (timing, voice track)."""
    sc = json.load(open(os.path.join(ROOT, "src", "data", "script.json"), encoding="utf-8"))
    words = json.load(open(os.path.join(ROOT, "audio", "narration", "words.json"), encoding="utf-8"))["words"]
    x = decode(os.path.join(ROOT, "audio", "narration", "full-take.mp3"))
    HOP = 0.005
    win = int(0.02 * SR)
    e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))[:: int(HOP * SR)]
    db = 20 * np.log10(e + 1e-9)
    ix = lambda t: int(np.clip(round(t / HOP), 0, len(db) - 1))

    def quietest(t0, t1):
        i0, i1 = ix(t0), max(ix(t0) + 1, ix(t1))
        return (i0 + int(np.argmin(db[i0:i1]))) * HOP

    def onset(t):
        i = ix(quietest(t - 0.2, t + 0.08))
        floor_ = max(db[i] + 10, -42)
        while i < len(db) - 1 and db[i] < floor_:
            i += 1
        return i * HOP

    def offset(t):
        i = ix(t)
        while i > 0 and db[i] < -42:
            i -= 1
        return i * HOP

    spans, k = [], 0
    for s in sc["scenes"]:
        n = len(" ".join(s["chunks"]).split())
        got = " ".join(w["text"] for w in words[k:k + n])
        if got != " ".join(s["chunks"]):
            sys.exit(f"script.json and words.json differ in scene {s['n']}:\n  {' '.join(s['chunks'])}\n  {got}")
        spans.append((k, k + n))
        k += n
    used_end = words[k]["start"] if k < len(words) else len(x) / SR        # the take may go on (the unused ending sentence)
    cuts = [0.0] + [quietest(words[a]["start"] - 0.22, words[a]["start"] + 0.06) for a, _ in spans[1:]] + [quietest(used_end - 0.22, used_end + 0.06) if k < len(words) else used_end]
    fr = lambda t: int(round(t * FPS))
    PAD = 0.03
    voice = np.zeros(int((len(x) / SR + 40) * SR))
    scenes, t, prev_end = [], sc["lead"], 0.0
    lvl = lambda seg: 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9)
    for s, (a, b), c0, c1 in zip(sc["scenes"], spans, cuts[:-1], cuts[1:]):
        s0 = max(c0, onset(words[a]["start"]) - PAD)
        s1 = min(len(x) / SR, offset(c1) + 0.06)
        start = t
        seg = x[int(s0 * SR): int(s1 * SR)].copy()
        f, f2 = int(0.008 * SR), int(0.03 * SR)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f2:] *= np.linspace(1, 0, f2)
        i0 = int(round(start * SR))
        voice[i0:i0 + len(seg)] += seg
        write_wav(seg, os.path.join(ROOT, "audio", "narration", f"scene-{s['n']:02d}.wav"))
        vend = start + (s1 - s0)
        wl = [{"text": words[j]["text"], "frame": fr(start + PAD + words[j]["start"] - words[a]["start"])} for j in range(a, b)]
        chunks, wi = [], 0
        for ch in s["chunks"]:
            nw = len(ch.split())
            chunks.append({"text": ch, "from": wl[wi]["frame"], "word": wi})
            wi += nw
        frm = 0 if not scenes else max(fr(start) - 4, fr(prev_end) + 1)
        scenes.append({"n": s["n"], "title": s["title"], "enter": s["enter"], "from": frm, "voice": fr(start), "voiceEnd": fr(vend), "words": wl, "chunks": chunks, "hits": s["hits"]})
        print(f"  S{s['n']:02d}  cut {frm:4d}  voice {fr(start):4d}–{fr(vend):4d}  edges {lvl(seg[:720]):4.0f} / {lvl(seg[-720:]):4.0f} dB   {' '.join(s['chunks'])[:40]}")
        prev_end, t = vend, vend + sc["gap"]
    for i, s in enumerate(scenes):
        s["to"] = scenes[i + 1]["from"] if i + 1 < len(scenes) else None
        for j, ch in enumerate(s["chunks"]):
            ch["to"] = s["chunks"][j + 1]["from"] if j + 1 < len(s["chunks"]) else None
    en = sc["ending"]
    e0 = prev_end + en.get("pre", 0.4)                                         # the last word, a breath, then black
    lines = [fr(e0 + 0.25 + i * en["step"]) for i in range(len(en["lines"]))]
    join = fr(e0 + 0.25 + (len(en["lines"]) - 1) * en["step"] + en["read"] + en.get("post", 0.9))
    total = join + fr(0.35 + en["hold"])
    scenes[-1]["to"] = fr(e0)
    for s in scenes:
        s["chunks"][-1]["to"] = s["to"]
    tm = {"_": "Generated by scripts/build_audio.py from the narration — do not edit by hand (edit src/data/script.json and run the script). Frames at 30 fps. Scene: from/to = cut in / cut out, voice/voiceEnd = the narrator, words = every word with its frame, chunks = the subtitle units. Ending: from = black, lines = the frame of every line, join = PMF × GTM meet.",
          "fps": FPS, "bpm": sc["bpm"], "totalFrames": total, "scenes": scenes,
          "end": {"from": fr(e0), "lines": [{"text": tx, "frame": f_} for tx, f_ in zip(en["lines"], lines)], "clear": join - fr(en.get("post", 0.9)) + 6, "join": join}}
    def compact(o, ind=0):
        return json.dumps(o, ensure_ascii=False)
    with open(os.path.join(ROOT, "src", "data", "timing.json"), "w", encoding="utf-8") as f:
        f.write("{\n" + ",\n".join([f' "_": {json.dumps(tm["_"], ensure_ascii=False)}', f' "fps": {FPS}', f' "bpm": {tm["bpm"]}', f' "totalFrames": {total}',
                                     ' "scenes": [\n' + ",\n".join("  " + compact(s) for s in scenes) + "\n ]", f' "end": {compact(tm["end"])}']) + "\n}\n")
    # subtitles: one entry per chunk, plus the ending lines
    def ts(fn):
        ms = int(round(fn / FPS * 1000))
        return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    entries = [(ch["from"], ch["to"], ch["text"]) for s in scenes for ch in s["chunks"]]
    entries += [(l["frame"], tm["end"]["clear"], l["text"]) for l in tm["end"]["lines"]] + [(join, total, "PMF × GTM\nPLANNING × SELLING")]
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        for i, (a, b, tx) in enumerate(entries, 1):
            f.write(f"{i}\n{ts(a)} --> {ts(b)}\n{tx}\n\n")
    with open(os.path.join(ROOT, "narration_script.txt"), "w", encoding="utf-8") as f:
        f.write("\n\n".join(" ".join(s["chunks"]) for s in sc["scenes"]) + "\n\n(엔딩 — 화면 문구만)\n" + "\n".join(en["lines"]) + "\nPMF × GTM · PLANNING × SELLING\n")
    return tm, voice


def build():
    tm, voice_all = plan_voice()
    total_s = tm["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    voice = voice_all[:N] if len(voice_all) >= N else np.pad(voice_all, (0, N - len(voice_all)))
    T = np.arange(N) / SR
    rng = np.random.default_rng(712)
    sc = {s["n"]: s for s in tm["scenes"]}
    cut = {n: s["from"] / FPS for n, s in sc.items()}
    wt = lambda n, i: sc[n]["words"][i]["frame"] / FPS
    end = tm["end"]
    t_end = end["from"] / FPS
    BEAT = 60 / tm["bpm"]
    S16 = BEAT / 4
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
        ts_, vs = zip(*points)
        return np.interp(T, ts_, vs)

    def room(x, wet=0.2):
        out = x.copy()
        for delay, g in ((0.043, 0.5), (0.071, 0.4), (0.113, 0.3), (0.167, 0.2), (0.241, 0.12)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    # ---- instruments: a minimal electronic score (deep, cold, restrained) -----------------------------------
    def kick():                                              # soft and deep, four on the floor
        t = tt(0.36)
        f = 43 + 75 * np.exp(-30 * t)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-8.5 * t) + 0.12 * band(noise(0.36), 1500, 5000)[: len(t)] * np.exp(-140 * t)) * np.minimum(1, t / 0.002)

    def hat(open_=False):
        d = 0.16 if open_ else 0.04
        t = tt(d)
        return band(noise(d), 7500, 16000)[: len(t)] * np.exp(-(22 if open_ else 95) * t)

    def rim():
        t = tt(0.09)
        return (band(noise(0.09), 1400, 5200)[: len(t)] * np.exp(-70 * t) + 0.5 * np.sin(2 * np.pi * 410 * t) * np.exp(-90 * t)) * np.minimum(1, t / 0.001)

    def subbass(m, d=0.3):                                   # a sine with two overtones so that a phone can still play it
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.55 * np.sin(2 * np.pi * 2 * f * t) + 0.22 * np.sin(2 * np.pi * 3 * f * t + 0.5)
        return np.tanh(1.2 * x) / 1.4 * np.minimum(1, t / 0.008) * np.clip((d - t) / 0.05, 0, 1) * (0.6 + 0.4 * np.exp(-5 * t))

    def pad(notes, d, bright=1.0):                           # a cold, slow chord
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.004, 0.0, 0.005):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + m * h) / h ** (2.3 - 0.6 * bright) for h in (1, 2, 3, 4, 5))
        env = np.minimum(1, t / (0.35 * min(1, d))) * np.clip((d - t) / (0.3 * min(1, d)), 0, 1)
        return band(out / (3.4 * len(notes)) * env, 150, 2600 + 2600 * bright)

    def pluck(m, d=0.22, bright=1.0):                        # a short glassy note
        t = tt(d)
        f = hz(m)
        return np.sin(2 * np.pi * f * t + (1.2 + bright) * np.exp(-18 * t) * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-(16 - 4 * bright) * t) * np.minimum(1, t / 0.003)

    # ---- effects --------------------------------------------------------------------------------------------
    def whoosh(d=0.34, lo=700, hi=7000, up=True):            # a short digital swoosh: filtered air and a gliding tone
        t = tt(d)
        air = band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.2
        f = (500 + 2200 * (t / d)) if up else (2700 - 2200 * (t / d))
        return air + 0.16 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 3

    def tick():                                              # a small precise click for a word
        t = tt(0.09)
        return (np.sin(2 * np.pi * 2400 * t) * np.exp(-85 * t) + 0.5 * band(noise(0.09), 3000, 9000)[: len(t)] * np.exp(-160 * t)) * np.minimum(1, t / 0.0008)

    def sub(d=0.7):                                          # a quiet low hit under a key word
        t = tt(d)
        f = 46 + 44 * np.exp(-16 * t)
        x = np.sin(2 * np.pi * np.cumsum(f) / SR)
        return (x + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.exp(-6.5 * t) * np.minimum(1, t / 0.003)

    def confirm():                                           # verified: two clean digital tones
        out = np.zeros(int(0.55 * SR))
        for i, m in enumerate((83, 90)):
            t = tt(0.42)
            x = (np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(2 * np.pi * 2 * hz(m) * t)) * np.exp(-9 * t) * np.minimum(1, t / 0.003)
            out[int(i * 0.085 * SR): int(i * 0.085 * SR) + len(x)] += x
        return out

    def impact(d=2.2):                                       # PMF, GTM: a heavy bass impact with a long tail
        t = tt(d)
        f = 34 + 70 * np.exp(-9 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        low = np.tanh(1.6 * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph))) * np.exp(-2.4 * t)
        thud = band(noise(d), 120, 1400)[: len(t)] * np.exp(-14 * t)
        air = band(noise(d), 2500, 11000)[: len(t)] * np.exp(-4.5 * t) * 0.22
        return (low + 0.7 * thud + air) * np.minimum(1, t / 0.002)

    def swell(d=0.5):                                        # the breath before an impact
        t = tt(d)
        return (band(noise(d), 400, 6000)[: len(t)] + 0.3 * np.sin(2 * np.pi * np.cumsum(180 + 500 * (t / d) ** 2) / SR)) * (t / d) ** 3

    FX = {"whoosh": whoosh(), "tick": tick(), "sub": sub(), "confirm": confirm(), "impact": impact(), "swell": swell()}

    # ---- the score ------------------------------------------------------------------------------------------
    # sections by time: A = scenes 1–4 (bare), B = PMF 5–7 (the arpeggio enters), C = GTM 8–10 (brighter, a rim), D = 11–12 (full)
    tB, tC, tD = wt(5, 6), wt(8, 6), cut[11]
    section = lambda t: "A" if t < tB else "B" if t < tC else "C" if t < tD else "D"
    PROG = {"A": [(40, (52, 59, 64, 67)), (40, (52, 59, 64, 66))],
            "B": [(45, (57, 60, 64, 67)), (40, (52, 55, 59, 66))],
            "C": [(40, (52, 55, 59, 66)), (43, (55, 59, 62, 66)), (45, (57, 60, 64, 67)), (47, (54, 59, 62, 66))],
            "D": [(36, (55, 60, 64, 67)), (38, (54, 57, 62, 69)), (40, (55, 59, 64, 66)), (40, (56, 59, 64, 68))]}
    drums, bs, pd, ar = (np.zeros(N) for _ in range(4))
    b = 0
    while b * BAR < t_end:
        t0 = b * BAR
        sec = section(t0)
        root, chord = PROG[sec][b % len(PROG[sec])]
        st = lambda k: t0 + k * S16
        for k in range(16):
            if st(k) >= t_end:
                break
            if k % 4 == 0:
                add(drums, st(k), kick(), 1.0)
            if k % 4 == 2 and (sec != "A" or b % 2 == 1):
                add(drums, st(k), hat(sec in "CD" and k == 14), 0.2)
            if sec in "CD" and k % 2 == 1:
                add(drums, st(k), hat(), 0.07)
            if sec in "CD" and k in (4, 12):
                add(drums, st(k), rim(), 0.5)
            if k % 4 == 2:                                               # the bass answers the kick
                add(bs, st(k), subbass(root, 1.7 * S16), 1.0)
            if sec != "A" and k in (7, 15) and b % 2 == 1:
                add(bs, st(k), subbass(root + 12, 0.9 * S16), 0.6)
        add(pd, t0, pad(chord, BAR + 0.25, {"A": 0.25, "B": 0.5, "C": 0.75, "D": 1.0}[sec]), {"A": 0.7, "B": 0.85, "C": 0.9, "D": 1.0}[sec])
        if sec != "A":                                                   # the arpeggio: chord notes in sixteenths, with holes
            pat = (0, 2, 1, 3, 2, 1, 3, 0, 1, 3, 2, 0, 3, 1, 2, 3)
            for k in range(16):
                if st(k) < t_end and (k % 8) not in ((3, 6) if sec == "B" else (6,)):
                    m = chord[pat[k]] + (24 if (sec != "B" and k % 4 == 3) else 12)
                    add(ar, st(k), pluck(m, 0.22, {"B": 0.3, "C": 0.7, "D": 1.0}[sec]), 0.5 if k % 4 else 0.7)
        b += 1
    pump = 1 - 0.55 * np.exp(-((T % BEAT) / 0.11))                       # everything breathes with the kick
    echo = ar.copy()
    for mul, g in ((3, 0.45), (6, 0.22)):
        i = int(mul * S16 * SR)
        echo[i:] += g * ar[:-i]
    # before PMF and GTM the music steps back for a moment, so that the impact lands in the open
    dip = np.ones(N)
    for tt_ in (tB, tC):
        i0, i1_ = int((tt_ - 0.42) * SR), int(tt_ * SR)
        dip[i0:i1_] = np.linspace(1, 0.12, i1_ - i0)
    L_all = lane([(0, 1.0), (t_end - 0.05, 1.0), (t_end + 0.25, 0.0), (total_s + 1, 0.0)])
    music = (0.9 * drums + 0.8 * bs * pump + 0.55 * room(pd, 0.3) * pump + 0.32 * room(echo, 0.25)) * dip * L_all
    # stingers on the picture
    sting = np.zeros(N)
    add(sting, 0.0, impact(1.4), 0.75)                                                             # the first frame
    for tt_, ch in ((tB, (45, 57, 64, 67, 72)), (tC, (40, 52, 59, 64, 71))):                        # PMF, GTM
        add(sting, tt_ - 0.5, swell(0.5), 0.5)
        add(sting, tt_, impact(2.4), 1.5)
        add(sting, tt_, pad(ch, 2.2, 1.0), 0.9)
    # the ending: the band stops, a low note stays, one deep pulse for every line, a rising synth, a clear last chord
    tj = end["join"] / FPS
    add(sting, t_end, pad((40, 47, 52), tj - t_end + 0.1, 0.3), 0.9)
    for i, ln in enumerate(end["lines"]):
        add(sting, ln["frame"] / FPS, sub(0.6), 0.9)
        add(sting, ln["frame"] / FPS, pluck((64, 66, 67, 71)[i % 4] + 12, 0.5, 0.8), 0.55)
    d_r = tj - t_end - 0.1
    t_r = tt(d_r)
    rise = np.zeros(len(t_r))
    for m in (52, 59, 64):                                                                         # the rising synth: an octave up over the whole ending
        fr_ = hz(m) * 2 ** (t_r / d_r)
        ph = 2 * np.pi * np.cumsum(fr_) / SR
        rise += np.sin(ph) + 0.4 * np.sin(2 * ph)
    rise = band(rise / 4.2, 200, 6000) * (t_r / d_r) ** 2.2 + 0.5 * band(noise(d_r), 1500, 9000)[: len(t_r)] * (t_r / d_r) ** 3
    add(sting, t_end + 0.1, rise, 0.75)
    add(sting, tj, impact(2.6), 1.6)
    add(sting, tj, pad((40, 52, 59, 64, 66, 71), total_s - tj, 1.0), 1.25)                         # E sus: open and final
    add(sting, tj, pluck(88, 1.2, 1.0), 0.5)
    music = music + 0.62 * room(sting, 0.3)

    # ---- effects on the picture -----------------------------------------------------------------------------
    sfx = np.zeros(N)
    for n, s in sc.items():
        if s["enter"] == "wipe":
            add(sfx, cut[n] - 0.14, whoosh(0.36), 0.7)
        elif s["enter"] == "sweep":
            add(sfx, cut[n] - 0.12, whoosh(0.42, 1200, 10000), 0.75)
        elif s["enter"] == "focus":
            add(sfx, cut[n] - 0.16, whoosh(0.4, 300, 2600, up=False), 0.6)
        for h in s["hits"]:
            if h["sfx"] != "impact":                                     # the impacts are part of the score (above)
                add(sfx, wt(n, h["word"]), FX[h["sfx"]], {"tick": 0.5, "sub": 0.95, "confirm": 0.6}[h["sfx"]])
    add(sfx, t_end - 0.2, whoosh(0.5, 250, 3500, up=False), 0.7)                                   # into the black
    add(sfx, tj - 0.3, whoosh(0.3, 1500, 11000), 0.6)

    # ---- mix ------------------------------------------------------------------------------------------------
    w_ = int(0.03 * SR)
    env = np.sqrt(np.convolve(voice ** 2, np.ones(w_) / w_, "same"))
    w2 = int(0.3 * SR)
    env = np.convolve(np.minimum(1, env / 0.03), np.ones(w2) / w2, "same")
    vo = 1.3 * voice
    mus = 0.42 * music * (1 - 0.66 * env)
    fx = 0.3 * room(sfx, 0.15) * (1 - 0.5 * env)
    mix = vo + mus + fx
    k = 0.9 / np.abs(np.tanh(mix * 1.1)).max()
    out = np.tanh(mix * 1.1) * k
    fl = int(0.5 * SR)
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
    for name, s_ in FX.items():
        write_wav(0.8 * s_ / (np.abs(s_).max() + 1e-9), os.path.join(ROOT, "audio", "sfx", f"{name}.wav"))

    db = lambda x_: 20 * np.log10(np.sqrt(np.mean(x_ ** 2)) + 1e-9) if len(x_) else -99.0
    hp = lambda x_: band(x_, 150, 20000)
    V, B = hp(vo), hp(mus + fx)
    speaking = env > 0.5
    print("levels (> 150 Hz, dB):  voice | music+effects under the voice | music+effects in the gaps")
    for n, s in sc.items():
        i, j = int(s["from"] / FPS * SR), int(s["to"] / FPS * SR)
        sp = speaking[i:j]
        print(f"  S{n:02d}   {db(V[i:j][sp]):6.1f} | {db(B[i:j][sp]):6.1f} | {db(B[i:j][~sp]):6.1f}")
    i, j = int(t_end * SR), i1
    print(f"  END   {'':>6} | {'':>6} | {db(B[i:j]):6.1f}")
    print(f"peak {np.abs(out).max():.2f}   total {tm['totalFrames']} frames = {total_s:.2f}s   ending from {end['from']}, lines {[l['frame'] for l in end['lines']]}, join {end['join']}")


if __name__ == "__main__":
    build()
