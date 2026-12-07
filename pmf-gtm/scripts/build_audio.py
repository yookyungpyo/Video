#!/usr/bin/env python3
"""AI 시대의 PMF & GTM (pmf-gtm) — narration timing, music, effects, subtitles and the final mix.
The music and the effects are synthesized here (no samples, no outside music — nothing to license).

Run from pmf-gtm/:   python scripts/build_audio.py
Needs: Python 3 + numpy. ffmpeg comes from Remotion's compositor package (node_modules).

Reads   src/data/script.json               scenes: subtitle chunks, how each panel enters, sounds on words; the ending
        audio/narration/full-take.mp3      one take of the whole narration
        audio/narration/words.json         its word timestamps (returned by ElevenLabs with the take)
Writes  src/data/timing.json               the schedule in frames: scenes (from / to / words / chunks) and the ending
        subtitles.srt · narration_script.txt
        audio/narration/scene-XX.wav       the take cut into scenes (only at pauses; nothing sped up or shortened)
        public/audio/track.mp4             the finished mix, exactly as long as the film
        audio/narration.m4a · bgm.m4a · sfx.m4a   stems;  audio/sfx/*.wav  the effects one by one

Timing: the voice decides. The scenes follow each other with `gap` seconds of silence; a subtitle chunk and a
keyword appear on the frame the narrator says their first word.

The score — a retro funk band, 100 bpm, in E: drums, a busy bass, a muted guitar, an electric piano, a brass section.
  S1–S4    the groove (Em7), brass answers the cuts
  S5–S7    PMF — cooler: A minor, the electric piano leads, the brass holds back            (big hit on "PMF")
  S8–S10   GTM — hotter: E7, the brass section riffs, a cowbell                              (big hit on "GTM")
  S11–S12  both together, climbing
  ending   the band stops; one stab for every line on the black screen, a snare roll while the last line is read, a last chord when PMF × GTM join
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
    e0 = prev_end + 0.4                                         # the last word, a breath, then black
    lines = [fr(e0 + 0.25 + i * en["step"]) for i in range(len(en["lines"]))]
    join = fr(e0 + 0.25 + (len(en["lines"]) - 1) * en["step"] + en["read"] + 0.9)
    total = join + fr(0.35 + en["hold"])
    scenes[-1]["to"] = fr(e0)
    for s in scenes:
        s["chunks"][-1]["to"] = s["to"]
    tm = {"_": "Generated by scripts/build_audio.py from the narration — do not edit by hand (edit src/data/script.json and run the script). Frames at 30 fps. Scene: from/to = cut in / cut out, voice/voiceEnd = the narrator, words = every word with its frame, chunks = the subtitle units. Ending: from = black, lines = the frame of every line, join = PMF × GTM meet.",
          "fps": FPS, "bpm": sc["bpm"], "totalFrames": total, "scenes": scenes,
          "end": {"from": fr(e0), "lines": [{"text": tx, "frame": f_} for tx, f_ in zip(en["lines"], lines)], "clear": join - fr(0.9) + 6, "join": join}}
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

    # ---- the band -------------------------------------------------------------------------------------------
    def kick():
        t = tt(0.3)
        f = 48 + 110 * np.exp(-34 * t)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-11 * t) + 0.3 * band(noise(0.3), 800, 4000)[: len(t)] * np.exp(-90 * t)) * np.minimum(1, t / 0.002)

    def snare():
        t = tt(0.24)
        return (0.7 * band(noise(0.24), 900, 9000)[: len(t)] * np.exp(-19 * t) + 0.5 * np.sin(2 * np.pi * 196 * t) * np.exp(-26 * t) + 0.3 * np.sin(2 * np.pi * 330 * t) * np.exp(-30 * t)) * np.minimum(1, t / 0.001)

    def hat(open_=False):
        d = 0.22 if open_ else 0.05
        t = tt(d)
        return band(noise(d), 6000, 16000)[: len(t)] * np.exp(-(14 if open_ else 80) * t)

    def cowbell():
        t = tt(0.2)
        return (np.sign(np.sin(2 * np.pi * 562 * t)) + np.sign(np.sin(2 * np.pi * 845 * t))) * 0.5 * np.exp(-22 * t)

    def bass(m, d=0.2):                                      # fingered funk bass: a round note with a little bite
        t = tt(d)
        f = hz(m)
        out = sum(np.sin(2 * np.pi * f * h * t + 0.4 * h) / h ** 1.15 * np.exp(-(1.2 + 2.2 * h) * t) for h in range(1, 9))
        return out / 2.4 * np.minimum(1, t / 0.004) * np.clip((d - t) / 0.02, 0, 1)

    def chick(notes, d=0.07):                                # muted guitar
        t = tt(d)
        out = sum(np.sign(np.sin(2 * np.pi * hz(m) * t)) for m in notes) / len(notes)
        return (0.5 * band(out, 700, 3500)[: len(t)] + 0.35 * band(noise(d), 1500, 5000)[: len(t)]) * np.exp(-45 * t)

    def epiano(notes, d=0.5):                                # electric piano
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            f = hz(m)
            out += (np.sin(2 * np.pi * f * t + 1.6 * np.exp(-9 * t) * np.sin(2 * np.pi * 2 * f * t)) + 0.25 * np.sin(2 * np.pi * 4 * f * t) * np.exp(-14 * t)) * np.exp(-3.5 * t)
        return out / len(notes) * np.minimum(1, t / 0.004) * np.clip((d - t) / 0.05, 0, 1)

    def brass(notes, d=0.3, bright=1.0, fall=0.0):           # the section: a short stab (fall > 0: the pitch drops at the end)
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.005, 0.004):
                f = hz(m) * (1 + det) * (1 - fall * np.clip((t - d * 0.45) / (d * 0.55), 0, 1) ** 2 * 0.12) * (1 + 0.003 * np.sin(2 * np.pi * 6 * t))
                ph = 2 * np.pi * np.cumsum(f) / SR
                out += sum(np.sin(h * ph) / h ** (1.35 - 0.25 * bright) for h in range(1, 12))
        env = np.minimum(1, t / 0.018) * np.clip((d - t) / 0.06, 0, 1) * (0.75 + 0.25 * np.exp(-9 * t))
        return band(out / (2.4 * len(notes)) * env, 180, 6500)

    # ---- effects --------------------------------------------------------------------------------------------
    def punch(d=0.35):                                       # comic hit
        t = tt(d)
        return (np.sin(2 * np.pi * np.cumsum(70 + 160 * np.exp(-40 * t)) / SR) * np.exp(-13 * t) + 0.7 * band(noise(d), 600, 5000)[: len(t)] * np.exp(-28 * t)) * np.minimum(1, t / 0.001)

    def pop(f0=520.0):
        t = tt(0.14)
        f = f0 * (1 + 1.4 * np.exp(-34 * t))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-26 * t) * np.minimum(1, t / 0.002)

    def swoosh(d=0.32, lo=500, hi=6000):
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.0

    def page(d=0.5):                                         # a page turns
        t = tt(d)
        env = np.sin(np.pi * t / d) ** 1.3 * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 8 * t + 1)))
        return band(noise(d), 1800, 9000)[: len(t)] * env + 0.5 * band(noise(d), 400, 2200)[: len(t)] * env * np.exp(-4 * t)

    def drop(d=0.4):                                         # something goes down: a falling whistle
        t = tt(d)
        f = 1500 * np.exp(-3.4 * t / d)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.6 + 0.2 * np.sin(4 * np.pi * np.cumsum(f) / SR)) * np.sin(np.pi * t / d) ** 0.6

    def check():                                             # verified: two bright notes
        out = np.zeros(int(0.5 * SR))
        for i, m in enumerate((88, 95)):
            t = tt(0.4)
            add(out, i * 0.07, (np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(4 * np.pi * hz(m) * t)) * np.exp(-9 * t) * np.minimum(1, t / 0.003))
        return out

    def impact(d=1.6):                                       # the big one: PMF, GTM
        t = tt(d)
        low = np.sin(2 * np.pi * np.cumsum(42 + 90 * np.exp(-12 * t)) / SR) * np.exp(-3.2 * t)
        crash = band(noise(d), 3000, 14000)[: len(t)] * np.exp(-3.5 * t) * 0.5
        return (low + 0.6 * band(noise(d), 300, 3000)[: len(t)] * np.exp(-16 * t) + crash) * np.minimum(1, t / 0.002)

    FX = {"punch": punch(), "pop": pop(), "swoosh": swoosh(), "page": page(), "drop": drop(), "check": check(), "impact": impact()}

    # ---- the groove -----------------------------------------------------------------------------------------
    # sections by time: A = scenes 1–4, B = PMF (5–7), C = GTM (8–10), D = 11–12
    tB, tC, tD = cut[5], cut[8], cut[11]
    section = lambda t: "A" if t < tB else "B" if t < tC else "C" if t < tD else "D"
    # one bar = 16 sixteenths. (step, midi, length in sixteenths)
    RIFF = {"A": [(0, 40, 2), (3, 40, 1), (4, 47, 1), (6, 50, 1), (7, 52, 1), (10, 43, 1), (11, 45, 1), (12, 40, 2), (14, 38, 1), (15, 39, 1)],
            "B": [(0, 45, 2), (3, 45, 1), (5, 52, 1), (6, 55, 1), (8, 50, 2), (11, 45, 1), (12, 43, 1), (14, 45, 1), (15, 47, 1)],
            "C": [(0, 40, 1), (2, 40, 1), (3, 52, 1), (4, 40, 1), (6, 47, 1), (7, 50, 1), (8, 40, 1), (10, 52, 1), (11, 50, 1), (12, 47, 1), (14, 43, 1), (15, 45, 1)],
            "D": [(0, 40, 2), (3, 52, 1), (4, 47, 1), (6, 50, 1), (7, 52, 1), (8, 45, 2), (11, 57, 1), (12, 47, 1), (14, 50, 1), (15, 51, 1)]}
    CHORD = {"A": (52, 55, 59, 62), "B": (57, 60, 64, 67), "C": (52, 56, 59, 62, 67), "D": (52, 55, 59, 62, 66)}
    BRASS = {"A": [(6, 0.22), (7, 0.3)], "B": [(14, 0.3)], "C": [(0, 0.2), (3, 0.2), (6, 0.3), (10, 0.2), (11, 0.34)], "D": [(0, 0.24), (6, 0.24), (7, 0.3), (10, 0.2), (14, 0.36)]}
    drums, bs, gtr, ep, br = (np.zeros(N) for _ in range(5))
    b = 0
    while b * BAR < t_end:
        t0 = b * BAR
        sec = section(t0)
        st = lambda k: t0 + k * S16 + (0.018 if k % 2 else 0)        # a little swing on the off sixteenths
        for k in range(16):
            if st(k) >= t_end:
                break
            if k in (0, 7, 10) or (sec in "CD" and k == 3):
                add(drums, st(k), kick(), 1.0 if k == 0 else 0.8)
            if k in (4, 12):
                add(drums, st(k), snare(), 0.9)
            if sec != "B" or k % 2 == 0:
                add(drums, st(k), hat(k == 14 and b % 2 == 1), 0.22 if k % 4 == 2 else 0.14)
            if sec == "C" and k % 4 == 2:
                add(drums, st(k), cowbell(), 0.16)
            if k in (2, 5, 9, 13) and sec != "B":
                add(gtr, st(k), chick(CHORD[sec][1:4]), 0.5)
        if b % 4 == 3:                                               # a fill into the next four bars
            for k, g in ((13, 0.6), (14, 0.75), (15, 0.9)):
                add(drums, st(k), snare(), g)
        for k, m, ln in RIFF[sec]:
            if st(k) < t_end:
                add(bs, st(k), bass(m, ln * S16 * 0.92), 1.0 if k % 4 == 0 else 0.8)
        for k in ((0, 6, 10) if sec == "B" else (4, 12)):                # the electric piano comps
            if st(k) < t_end:
                add(ep, st(k), epiano(CHORD[sec], 0.55 if sec == "B" else 0.3), 1.0 if sec == "B" else 0.6)
        if sec == "B" and b % 2 == 0:                                    # … and leads in the PMF part
            for k, m in ((2, 76), (4, 79), (7, 81), (10, 79), (12, 76), (14, 72)):
                if st(k) < t_end:
                    add(ep, st(k), epiano((m,), 0.4), 0.5)
        for k, ln in BRASS[sec]:
            if st(k) < t_end:
                add(br, st(k), brass(tuple(m + 12 for m in CHORD[sec][-3:]), ln, 1.0 if sec in "CD" else 0.7), 1.0)
        b += 1
    L_br = lane([(0, 0.7), (tB - 0.2, 0.7), (tB, 0.45), (tC - 0.2, 0.45), (tC, 1.0), (tD, 1.1), (t_end, 1.2), (total_s + 1, 1.2)])
    L_all = lane([(0, 1.0), (t_end - 0.02, 1.0), (t_end, 0.0), (total_s + 1, 0.0)])                # the band stops on the black screen
    music = (0.8 * drums + 0.75 * bs + 0.3 * gtr + 0.5 * room(ep) + 0.6 * room(br * L_br)) * L_all
    # stingers: free of the bar lines, on the picture
    sting = np.zeros(N)
    add(sting, 0.0, brass((64, 67, 71, 74, 76), 0.5, 1.0, fall=1.0), 1.0)                          # the first frame
    add(sting, wt(5, 6), brass((57, 64, 69, 72, 76), 0.9, 0.9, fall=0.5), 1.1)                     # PMF
    add(sting, wt(8, 6), brass((64, 68, 71, 74, 79), 0.9, 1.0, fall=0.5), 1.2)                     # GTM
    add(sting, wt(12, 10), brass((64, 67, 71, 74, 78), 0.8, 1.0, fall=0.3), 1.0)                   # PMF × GTM in scene 12
    for i, ln in enumerate(end["lines"]):                                                          # one stab for every line of the ending
        add(sting, ln["frame"] / FPS, brass(((52, 59, 64, 67), (57, 64, 67, 72), (59, 64, 68, 71), (62, 66, 69, 74))[i % 4], 0.34, 0.9), 1.5)
        add(sting, ln["frame"] / FPS, kick(), 1.2)
    tj = end["join"] / FPS
    # while the last line is read: no hole in the sound — a low held note and a snare roll that grows into the last chord
    tl = end["lines"][-1]["frame"] / FPS
    add(sting, tl + 0.3, brass((40, 52), tj - tl - 0.3, 0.4), 0.55)
    tr = tl + 0.34
    while tr < tj - 0.03:
        p_ = (tr - tl - 0.34) / (tj - tl - 0.34)
        add(sting, tr, snare(), 0.1 + 0.75 * p_ ** 1.6)
        tr += 0.078 - 0.022 * p_
    add(sting, tj, brass((40, 52, 59, 64, 68, 71, 76), total_s - tj, 1.0), 1.7)                    # the last chord: E major, held to the end
    add(sting, tj, kick(), 1.0)
    music = music + 0.6 * room(sting, 0.3)

    # ---- effects on the picture -----------------------------------------------------------------------------
    sfx = np.zeros(N)
    ENTER = {"punch": ("punch", 0.9), "slide": ("swoosh", 0.6), "halftone": ("swoosh", 0.45), "pop": ("pop", 0.7), "page": ("page", 0.9)}
    for n, s in sc.items():
        name, g = ENTER[s["enter"]]
        add(sfx, cut[n] - (0.12 if name in ("swoosh", "page") else 0.0), FX[name], g)
        for h in s["hits"]:
            add(sfx, wt(n, h["word"]), FX[h["sfx"]], {"punch": 0.8, "pop": 0.55, "impact": 1.2, "check": 0.6, "swoosh": 0.5, "drop": 0.45, "page": 0.8}[h["sfx"]])
    add(sfx, t_end - 0.1, swoosh(0.5, 200, 3000), 0.6)                                             # to black
    add(sfx, tj - 0.3, swoosh(0.3), 0.6)
    add(sfx, tj, impact(2.2), 1.3)

    # ---- mix ------------------------------------------------------------------------------------------------
    w_ = int(0.03 * SR)
    env = np.sqrt(np.convolve(voice ** 2, np.ones(w_) / w_, "same"))
    w2 = int(0.3 * SR)
    env = np.convolve(np.minimum(1, env / 0.03), np.ones(w2) / w2, "same")
    vo = 1.3 * voice
    mus = 0.3 * music * (1 - 0.66 * env)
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
