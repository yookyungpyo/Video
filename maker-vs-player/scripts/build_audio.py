#!/usr/bin/env python3
"""maker-vs-player — narration timing, music, effects, subtitles and the final mix.
Music and effects are synthesized here (no samples, no outside music — nothing to license). The narration is one
ElevenLabs take; it decides the timing of the whole film.

Run from maker-vs-player/:   python scripts/build_audio.py     (Python 3 + numpy; ffmpeg comes with Remotion)
                                   python scripts/build_audio.py --plan     only the timing

Reads   src/data/script.json               scenes, subtitle lines (= the narration), lead / tail
        audio/narration/take-<x>.mp3       the take named in script.json ("take") and words-<x>.json, its word timestamps
Writes  src/data/timing.json               the schedule in frames (scenes, cues, words, spoken lines) — generated, not edited
        audio/narration/clip-XX.wav        the take cut into clips — only in the middle of real silences, nothing trimmed
        audio/narration.m4a · bgm.m4a · sfx.m4a   stems;  audio/sfx/*.wav  single effects
        public/audio/track.mp4             the finished mix, exactly as long as the film
        subtitles.srt · script.txt

The score — minimal electronic and cinematic. A short hard hit and a curious, uneven figure for the question; a
climbing arpeggio for the Maker and a strict grid for the Player; the grid stops and the room opens under the
ember; then the fire is the thread: it catches (발화성), rises (조연성), glows warm (가연성), sputters out of time
(난연성), sinks on a falling low tone (불연성), and is poured out — a hiss, and the music stops dead (소화성). It
comes back when the three embers meet, and ends heavy with a long tail. Quiet lines of the narrator are brought up
by a slow leveller; while he speaks, music and effects step back; the limiter works on music and effects only.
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
    """mono → the same signal on both channels, written as stereo here (letting ffmpeg upmix would cost 3 dB)"""
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        with wave.open(w, "w") as wf:
            wf.setnchannels(2)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes(np.repeat((np.clip(x, -1, 1) * 32767).astype(np.int16), 2).tobytes())
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", w, "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-f", "mp4", path], check=True)   # -f: this ffmpeg build does not know ".m4a"


def decode(path):
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", path, "-ac", "1", "-ar", str(SR), w], check=True)
        with wave.open(w) as wf:
            return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(float) / 32768


def plan():
    """The narration decides the timing: cut the take at its silences, lay the clips out, derive every cue.
    Writes src/data/timing.json and audio/narration/clip-XX.wav. Returns (timing, voice track)."""
    sc = json.load(open(os.path.join(ROOT, "src", "data", "script.json"), encoding="utf-8"))
    take = sc.get("take", "a")
    norm = lambda t: "".join(ch for ch in t if ch not in "{}[],.?!…\n ")
    words = [w for w in json.load(open(os.path.join(ROOT, "audio", "narration", f"words-{take}.json"), encoding="utf-8"))["words"] if not w["text"].startswith("[") and norm(w["text"])]
    spoken = lambda t: t.replace("MAKER", "메이커").replace("Maker", "메이커").replace("PLAYER", "플레이어")           # how the narrator says them
    src = os.path.join(ROOT, "audio", "narration", f"take-{take}.mp3")
    shutil.copyfile(src, os.path.join(ROOT, "audio", "narration", "full-take.mp3"))
    x = decode(src)
    HOP = 0.005
    win = int(0.01 * SR)
    e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))[:: int(HOP * SR)]
    db = 20 * np.log10(e + 1e-9)
    ix = lambda t: int(np.clip(round(t / HOP), 0, len(db) - 1))
    SIL = -45.0                                              # below this the narrator is silent (his noise floor is near -88 dB)

    def pause_before(a):
        """The silence before word a: (start, end) of the longest silent run between the two words, or None."""
        i0, i1 = ix(words[a - 1]["end"] - 0.25), ix(words[a]["start"] + 0.15)
        best, cur = (0, 0), 0
        for i in range(i0, i1):
            cur = cur + 1 if db[i] < SIL else 0
            if cur > best[0]:
                best = (cur, i)
        if best[0] * HOP < 0.04:
            return None
        i0_ = best[1] - best[0] + 1                           # the word timestamps end late: the silence may have begun earlier
        lo = ix(words[a - 1]["start"] + 0.05)
        while i0_ > lo and db[i0_ - 1] < SIL:
            i0_ -= 1
        return (i0_ * HOP, (best[1] + 1) * HOP)

    flat = [(s, l) for s in sc["scenes"] for l in s["lines"]]
    spans, k = [], 0
    for s, l in flat:
        n = len(l["text"].replace("\n", " ").split())
        got = "".join(norm(w["text"]) for w in words[k:k + n])
        if got != norm(spoken(l["text"])):
            sys.exit(f"script.json and words-{take}.json differ in scene {s['n']}:\n  {l['text']}\n  {' '.join(w['text'] for w in words[k:k + n])}")
        spans.append((k, k + n))
        k += n
    # The take is only ever cut in the middle of a real silence, and nothing is trimmed off a clip: every sound the
    # narrator made stays. A line that follows the one before without a silence is not cut off it at all.
    end_all = min(len(x) / SR, words[spans[-1][1] - 1]["end"] + 0.6)
    info = []                                                # per line: cut (time in the take, or None = joined to the line before), first sound, last sound
    for j, (a, b) in enumerate(spans):
        pz = pause_before(a) if j else (0.0, 0.0)
        cut = None if pz is None else (pz[0] + pz[1]) / 2 if j else 0.0
        on = pz[1] if pz else words[a]["start"]
        if j == 0:                                           # the first sound of the take
            i = 0
            while i < len(db) - 1 and db[i] < SIL:
                i += 1
            on = i * HOP
            cut = max(0.0, on - 0.12)
        info.append({"cut": cut, "on": on})
    for j, (a, b) in enumerate(spans):                        # last sound of a line: where the silence before the next line begins
        nxt = pause_before(spans[j + 1][0]) if j + 1 < len(spans) else None
        if j + 1 < len(spans):
            info[j]["off"] = nxt[0] if nxt else words[spans[j + 1][0]]["start"]
        else:
            i = ix(end_all)
            while i > 0 and db[i] < SIL:
                i -= 1
            info[j]["off"] = (i + 1) * HOP
    fr = lambda t: int(round(t * FPS))
    lvl = lambda seg: 20 * np.log10(np.sqrt(np.mean(seg ** 2)) + 1e-9) if len(seg) else -99.0
    placed, scenes, t_scene, j = [], [], 0.0, 0
    shift = 0.0                                              # film time = take time + shift (changes only at cuts)
    for s in sc["scenes"]:
        frm = fr(t_scene)
        cues, voice, wf = {}, {}, {}
        for i, l in enumerate(s["lines"]):
            inf = info[j]
            if i == 0:
                if inf["cut"] is None:
                    sys.exit(f"scene {s['n']} starts without a pause in the take — cannot cut there")
                shift = (frm + s["lead"]) / FPS - inf["on"]             # the first sound of the scene sits on from + lead
            elif inf["cut"] is not None:
                shift += l.get("pause", 0.0)                             # the narrator's own pause, plus the extra one
            elif l.get("pause"):
                print(f"  ! S{s['n']:02d} {l['cue']}: no silence before this line in the take — the extra pause was not added")
            if inf["cut"] is not None:                                   # a new clip starts here; it runs to the next cut
                jj = j + 1
                while jj < len(info) and info[jj]["cut"] is None:
                    jj += 1
                c1 = info[jj]["cut"] if jj < len(info) else end_all
                seg = x[int(inf["cut"] * SR): int(c1 * SR)].copy()
                f1 = int(0.005 * SR)
                seg[:f1] *= np.linspace(0, 1, f1)
                seg[-f1:] *= np.linspace(1, 0, f1)
                placed.append((inf["cut"] + shift, seg))
                write_wav(seg, os.path.join(ROOT, "audio", "narration", f"clip-{len(placed):02d}.wav"))
                edge = f"cut in silence: {lvl(seg[:480]):4.0f} / {lvl(seg[-480:]):4.0f} dB"
            else:
                edge = "joined to the line before (no cut)"
            on, off = inf["on"] + shift, inf["off"] + shift
            cues[l["cue"]] = fr(on) - frm
            voice[l["cue"]] = [fr(on) - frm, fr(off) - frm]
            a_, b_ = spans[j]
            wf[l["cue"]] = [fr(on) - frm] + [fr(words[q]["start"] + shift) - frm for q in range(a_ + 1, b_)]     # the frame each word of the line starts
            print(f"  S{s['n']:02d} {l['cue']:<6} {fr(on):4d}–{fr(off):4d}  {edge}   {l['text']!r}")
            j += 1
        for name, c in s.get("cues", {}).items():
            v = wf[c["on"]][c.get("word", 0)] + c["plus"]
            if "afterVoice" in c:
                v = max(v, voice[c["on"]][1] + c["afterVoice"])
            cues[name] = v
        last = max(v[1] for v in voice.values())
        to = frm + (cues["dark"] + s["tail"] if "dark" in cues else last + s["tail"])
        scenes.append({"n": s["n"], "title": s["title"], "enter": s["enter"], "from": frm, "to": to, "cues": cues, "voice": voice, "words": wf, "lines": [{"cue": l["cue"], "text": l["text"], **({"join": True} if l.get("join") else {})} for l in s["lines"]]})
        t_scene = to / FPS
    total = scenes[-1]["to"]
    tm = {"_": "Generated by scripts/build_audio.py from the narration — do not edit by hand (edit src/data/script.json and run the script). Frames at 30 fps. from / to = the scene on screen; cues = moments of the scene counted from its first frame (a line's cue = the frame the narrator starts it); voice = [first, last] frame of each spoken line; words = the frame each word of a line starts; lines = the subtitle text.",
          "fps": FPS, "totalFrames": total, "scenes": scenes, "ending": sc.get("ending", [])}
    with open(os.path.join(ROOT, "src", "data", "timing.json"), "w", encoding="utf-8") as f:
        f.write("{\n" + ",\n".join([f' "_": {json.dumps(tm["_"], ensure_ascii=False)}', f' "fps": {FPS}', f' "totalFrames": {total}',
                                     ' "scenes": [\n' + ",\n".join("  " + json.dumps(s_, ensure_ascii=False) for s_ in scenes) + "\n ]",
                                     f' "ending": {json.dumps(tm["ending"], ensure_ascii=False)}']) + "\n}\n")
    N = int(round(total / FPS * SR)) + 900
    track = np.zeros(N)
    for start, seg in placed:
        i0 = max(0, int(round(start * SR)))
        seg = seg[: max(0, N - i0)]
        track[i0:i0 + len(seg)] += seg
    return tm, track


def srt(tm):
    ts = lambda f: "%02d:%02d:%02d,%03d" % (f // 108000, f // 1800 % 60, f // 30 % 60, round(f % 30 * 1000 / 30))
    clean = lambda s: " ".join(s.replace("{", "").replace("}", "").split())
    out, k = [], 0
    for s in tm["scenes"]:
        for i, l in enumerate(s["lines"]):
            a = s["from"] + s["voice"][l["cue"]][0]
            b = s["from"] + s["voice"][s["lines"][i + 1]["cue"]][0] if i + 1 < len(s["lines"]) else s["from"] + s["voice"][l["cue"]][1] + 6
            k += 1
            out.append(f"{k}\n{ts(a)} --> {ts(b)}\n{clean(l['text'])}\n")
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))
    with open(os.path.join(ROOT, "script.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(f"{s['n']:02d}  {clean(' '.join(l['text'] for l in s['lines']))}" for s in tm["scenes"]) + "\n" + "")


def build():
    tm, voice = plan()
    srt(tm)
    total_s = tm["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(2027)
    sc = {s["n"]: s for s in tm["scenes"]}
    t0 = lambda n: sc[n]["from"] / FPS
    t1 = lambda n: sc[n]["to"] / FPS
    ct = lambda n, name: (sc[n]["from"] + sc[n]["cues"][name]) / FPS
    vend = lambda n: (sc[n]["from"] + max(v[1] for v in sc[n]["voice"].values())) / FPS
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)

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

    def room(x, wet=0.3):
        out = x.copy()
        for delay, g in ((0.043, 0.5), (0.079, 0.42), (0.127, 0.34), (0.191, 0.26), (0.283, 0.18), (0.397, 0.12), (0.541, 0.07)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    # ---- instruments ----------------------------------------------------------------------------------------
    def pluck(m, d=1.3, bright=0.5, vel=1.0, cents=0.0):       # the minimal electronic tone: a soft sine pluck
        t = tt(d)
        f = hz(m) * 2 ** (cents / 1200)
        x = np.sin(2 * np.pi * f * t) + 0.5 * bright * np.sin(2 * np.pi * 2 * f * t) * np.exp(-6 * t) + 0.25 * bright * np.sin(2 * np.pi * 3 * f * t) * np.exp(-9 * t)
        return x * np.exp(-(3.0 + 2 * bright) * t) * np.minimum(1, t / 0.004) * vel / 1.6

    def bassp(m, d=0.55, vel=1.0):                             # the pulse: a short round bass note with overtones (phone speakers)
        t = tt(d)
        f = hz(m)
        x = np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * 2 * f * t) + 0.28 * np.sin(2 * np.pi * 3 * f * t) + 0.14 * np.sin(2 * np.pi * 4 * f * t)
        return x * np.exp(-7 * t) * np.minimum(1, t / 0.006) * vel / 1.9

    def pad(notes, d, bright=0.5):                             # slow, wide, breathing
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.005, 0.0, 0.006):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + m * h + det * 900) / h ** (2.5 - 0.8 * bright) for h in (1, 2, 3, 4, 5))
        a_ = min(1.0, 0.4 * d)
        env = np.minimum(1, t / a_) * np.clip((d - t) / a_, 0, 1)
        return band(out / (3.4 * len(notes)) * env * (0.9 + 0.1 * np.sin(2 * np.pi * 0.23 * t)), 140, 1800 + 3200 * bright)

    def bell(m, d=2.2, cents=0.0):
        t = tt(d)
        f = hz(m) * 2 ** (cents / 1200)
        return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-(1.4 + 1.1 * r) * t) for r, a in ((1, 1.0), (2.0, 0.35), (3.01, 0.18), (4.2, 0.08))) * np.minimum(1, t / 0.004) / 1.5

    def click(f=1500):                                         # a short digital click
        t = tt(0.07)
        x = 0.7 * np.sin(2 * np.pi * f * t) * np.exp(-75 * t)
        n = band(noise(0.05), 1800, 7000)[: int(0.022 * SR)]
        x[: len(n)] += 1.1 * n * np.linspace(1, 0, len(n)) ** 2
        return x

    def tick():
        n = band(noise(0.05), 2500, 8000)[: int(0.016 * SR)]
        return n * np.linspace(1, 0, len(n)) ** 2

    def air(d=0.5, lo=400, hi=5000):                           # a breath of air for a transition
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.4

    def riser(d=1.3, f0=55.0, f1=150.0):                       # deep and soft: the shared context comes up
        t = tt(d)
        f = f0 * (f1 / f0) ** (t / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.22 * np.sin(3 * ph)) * (t / d) ** 2 + 0.22 * band(noise(d), 300, 2600)[: len(t)] * (t / d) ** 3
        return x * np.clip((d - t) / 0.07, 0, 1) / 1.6

    def boom():                                                # the soft landing after a rise
        t = tt(1.4)
        f = 58 + 60 * np.exp(-16 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.exp(-3.2 * t) * np.minimum(1, t / 0.005) / 1.5

    def snap():                                                # the connection breaks: a crack and a tone that falls away
        t = tt(0.55)
        f = 70 + 900 * np.exp(-9 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = 0.8 * np.sin(ph) * np.exp(-6 * t)
        n = band(noise(0.08), 1500, 8000)[: int(0.06 * SR)]
        x[: len(n)] += 1.3 * n * np.linspace(1, 0, len(n)) ** 3
        return x

    def stutter(seed):                                         # a digital fault: a few broken bits
        r = np.random.default_rng(seed)
        out = np.zeros(int(0.22 * SR))
        at = 0.0
        for _ in range(int(r.integers(3, 6))):
            d = float(r.uniform(0.012, 0.03))
            t = tt(d)
            f = float(r.choice([220, 330, 440, 660, 880]))
            bit = np.sign(np.sin(2 * np.pi * f * t)) * 0.35 + 0.5 * band(noise(0.05), 2000, 7000)[: len(t)]
            i0 = int(at * SR)
            out[i0:i0 + len(bit)] += bit[: len(out) - i0] * np.linspace(1, 0.4, len(bit))[: len(out) - i0]
            at += d + float(r.uniform(0.008, 0.03))
            if at > 0.19:
                break
        return band(out, 300, 6000)

    def fwoosh(d=0.9, bright=1.0):                             # a flame catches: a soft rush of air with a body under it
        t = tt(d)
        n_ = band(noise(d), 250, 2600 + 3800 * bright)[: len(t)]
        env = np.minimum(1, t / 0.035) * np.exp(-4.2 * t / d) * (1 + 0.25 * np.sin(2 * np.pi * 23 * t) * np.exp(-3 * t))
        f = 70 + 80 * (1 - np.exp(-9 * t))
        body = 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-5 * t / d)
        return (1.5 * n_ * env + body * np.minimum(1, t / 0.02)) / 1.3

    def sizzle(d=1.6):                                         # water on fire
        t = tt(d)
        n_ = band(noise(d), 3200, 12000)[: len(t)]
        return n_ * np.minimum(1, t / 0.01) * (0.75 * np.exp(-5.5 * t) + 0.25 * np.exp(-1.6 * t)) * (1 + 0.3 * np.sin(2 * np.pi * 31 * t)) * 1.6

    def water(d=1.6):                                          # water being poured: a moving, gurgling band of noise
        t = tt(d)
        n_ = band(noise(d), 500, 3600)[: len(t)]
        gur = 0.55 + 0.45 * np.sin(2 * np.pi * (9 + 5 * np.sin(2 * np.pi * 1.3 * t)) * t) * np.sin(2 * np.pi * 2.3 * t + 1)
        lowb = 0.3 * np.sin(2 * np.pi * (150 + 60 * np.sin(2 * np.pi * 6 * t)) * t)
        return (n_ * gur + lowb * 0.5) * np.minimum(1, t / 0.12) * np.clip((d - t) / 0.12, 0, 1)

    def fall(d=3.0, f0=104.0, f1=52.0):                        # a low tone that sinks: the energy goes out
        t = tt(d)
        f = f0 * (f1 / f0) ** (t / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        x = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph) + 0.16 * np.sin(4 * ph)
        return x * np.minimum(1, t / 0.5) * np.clip((d - t) / 0.4, 0, 1) / 1.9

    def glide(d=0.5, f0=440.0, f1=880.0):                      # light on its way from one to the other
        t = tt(d)
        f = f0 * (f1 / f0) ** (t / d)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.3 * np.sin(2 * ph)) * np.sin(np.pi * t / d) ** 1.5 / 1.4

    def thud(f=95.0):                                          # something lands, or dies without an answer
        t = tt(0.35)
        ph = 2 * np.pi * np.cumsum(f + 90 * np.exp(-30 * t)) / SR
        x = (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)) * np.exp(-13 * t) * np.minimum(1, t / 0.004)
        n_ = band(noise(0.05), 600, 3500)[: int(0.03 * SR)]
        x[: len(n_)] += 0.7 * n_ * np.linspace(1, 0, len(n_)) ** 2
        return x / 1.5

    FX = {"impact": boom(), "click": click(), "tick": tick(), "bell": bell(86), "air": air(), "riser": riser(), "ignite": fwoosh(), "glide": glide(), "thud": thud(), "fall": fall(), "water": water(), "sizzle": sizzle()}

    # ---- the score ------------------------------------------------------------------------------------------
    # The flame is the thread: a curious, uneven start · the Maker rises · the Player is exact · the music opens
    # under the ember · the fire catches (발화성) · grows (조연성) · glows warm (가연성) · sputters (난연성) · sinks
    # (불연성) · is poured out and the music stops dead (소화성) · comes back with the one big flame · and ends heavy.
    wt = lambda n, cue_, i: (sc[n]["from"] + sc[n]["words"][cue_][i]) / FPS
    mu, pd, sfx = np.zeros(N), np.zeros(N), np.zeros(N)
    BEAT = 0.5

    def crackle(a, b, rate=7.0, g=0.3, seed=1):                # a fire that is alive
        r = np.random.default_rng(seed)
        t_ = a
        while t_ < b:
            add(sfx, t_, tick(), g * float(r.uniform(0.4, 1.0)))
            t_ += float(r.exponential(1 / rate))

    # S01 — the question: one short hard hit, then a curious, uneven figure that ends up in the air
    add(sfx, 0.0, boom(), 1.0)
    add(sfx, 0.0, click(900), 0.9)
    add(sfx, 0.0, thud(70), 0.9)
    add(sfx, 0.0, bell(74, 1.8), 0.45)
    add(pd, -0.1, pad((47, 54, 59, 62, 66), t1(1) + 0.4, 0.45), 0.7)
    for i, fr_ in enumerate((2, 8, 14, 21, 28)):               # the question marks pop
        add(sfx, fr_ / FPS, pluck((86, 90, 93, 88, 95)[i], 0.6, 0.8), 0.5)
        add(sfx, fr_ / FPS, tick(), 0.5)
    for k, (dt_, m) in enumerate(((0.5, 59), (0.75, 62), (1.25, 66), (1.5, 62), (2.0, 69), (2.25, 66), (2.75, 73))):
        if dt_ < t1(1) - 0.2:
            add(mu, dt_, pluck(m, 1.1, 0.5, 0.8), 0.75)
    add(mu, 0.02, bassp(47, 0.9), 0.7)
    add(mu, 1.5, bassp(47, 0.6, 0.7), 0.5)
    mk = wt(1, "b", 0)
    add(sfx, mk, click(1300), 0.7)
    add(sfx, mk, bell(81, 1.4), 0.4)
    add(sfx, t1(1) - 0.2, air(0.5, 500, 6000), 0.4)           # whip out
    # S02 — two halves meet
    a, b = t0(2), t1(2)
    add(pd, a - 0.2, pad((43, 55, 59, 62, 66), b - a + 0.5, 0.5), 0.75)
    add(mu, a + 0.02, bassp(43, 0.9), 0.7)
    add(sfx, a + 8 / FPS, thud(110), 0.8)
    add(sfx, a + 8 / FPS, click(1100), 0.6)
    add(sfx, a + 0.25, air(0.4, 1500, 8000), 0.22)             # the divider is drawn
    for k, (dt_, m) in enumerate(((0.5, 62), (1.0, 66), (1.25, 62), (1.75, 69), (2.5, 66), (3.0, 71))):
        if a + dt_ < b - 0.15:
            add(mu, a + dt_, pluck(m, 1.1, 0.5, 0.8), 0.7)
    la = wt(2, "b", 1)
    add(sfx, la - 0.1, air(0.3, 800, 5000), 0.25)
    add(sfx, la + 0.1, pluck(74, 1.0, 0.9), 0.7)
    add(sfx, la + 5 / FPS + 0.1, pluck(69, 1.0, 0.9), 0.7)
    # S03 — the Maker: creative, rising. An arpeggio that climbs; the bulb lights with a bright bell
    a, b = t0(3), t1(3)
    add(pd, a - 0.2, pad((50, 57, 62, 66, 69), b - a + 0.5, 0.6), 0.8)
    add(sfx, a - 0.1, air(0.5, 600, 5000), 0.25)
    climb = (62, 66, 69, 73, 74, 78, 81, 85, 86, 90)
    k, t_ = 0, a + 0.1
    while t_ < b - 0.1:
        add(mu, t_, pluck(climb[min(len(climb) - 1, k // 2 + (k % 2) * 2)], 0.9, 0.55, 0.8), 0.4 + 0.035 * k)
        if k % 4 == 0:
            add(mu, t_, bassp(50, 0.6, 0.8), 0.6)
        t_ += BEAT / 2
        k += 1
    lit = wt(3, "a", 1)
    add(sfx, lit, bell(86, 2.2), 0.7)
    add(sfx, lit + 0.06, bell(93, 1.8), 0.45)
    add(sfx, lit, click(1700), 0.6)
    for i in range(4):
        add(sfx, lit + 0.07 * i, pluck(98 - 2 * i, 0.5, 0.9), 0.3)
    for i, tc in enumerate((wt(3, "b", 0), wt(3, "c", 0))):
        add(sfx, tc, bell(88 + 2 * i, 1.6), 0.5)
        add(sfx, tc, click(1500 + 200 * i), 0.45)
        add(sfx, tc - 0.12, air(0.25, 1500, 7000), 0.18)
    # S04 — the Player: regular, exact. A strict grid; every brick lands with a thud
    a, b = t0(4), t1(4)
    add(pd, a - 0.2, pad((45, 57, 61, 64, 69), b - a + 0.4, 0.45), 0.7)
    add(sfx, a - 0.15, air(0.55, 500, 6000), 0.4)              # the ideas fly over
    add(sfx, a + 9 / FPS, bell(81, 1.6), 0.5)
    k, t_ = 0, a + 0.05
    while t_ < b - 0.1:
        add(mu, t_, tick(), 0.55)
        if k % 2 == 0:
            add(mu, t_, bassp(45, 0.35, 0.9), 0.7)
        add(mu, t_, pluck((69, 64, 69, 76)[k % 4], 0.35, 0.35, 0.8), 0.5)
        t_ += BEAT / 2
        k += 1
    for i, tb in enumerate((wt(4, "a", 1), wt(4, "a", 3), wt(4, "b", 2))):
        add(sfx, tb, thud(100 + 12 * i), 1.0)
        add(sfx, tb, click(700 + 150 * i), 0.7)
        add(sfx, tb + 0.02, pluck(57 + 4 * i, 0.7, 0.8), 0.6)
    # S05 — the music changes: the grid stops, the room opens, a small ember starts to crackle
    a, b = t0(5), t1(5)
    add(sfx, a - 0.15, air(0.6, 400, 5000), 0.4)               # the halves part
    add(pd, a - 0.2, pad((47, 54, 59, 62), b - a + 0.6, 0.35), 0.8)
    add(pd, ct(5, "b"), pad((59, 66, 71, 74), b - ct(5, "b") + 0.5, 0.6), 0.5)
    for i, dt_ in enumerate((0.05, 1.6, 3.2, 4.6)):
        if a + dt_ < b - 0.2:
            add(mu, a + dt_, bassp(47 if i % 2 == 0 else 42, 1.4, 0.7), 0.6)
            add(mu, a + dt_ + 0.5, pluck((66, 62, 69, 74)[i], 1.6, 0.4, 0.7), 0.5)
    eb = ct(5, "b")
    add(sfx, eb, fwoosh(0.45, 0.4), 0.4)
    add(sfx, eb, pluck(90, 0.8, 0.8), 0.4)
    crackle(eb + 0.1, b, 5.0, 0.22, 5)
    kc = wt(5, "c", 1)
    add(sfx, kc, bell(78, 2.6), 0.6)
    add(sfx, kc, boom(), 0.5)
    add(sfx, kc, fwoosh(0.5, 0.6), 0.35)
    # S06 발화성 — it catches
    a, b = t0(6), t1(6)
    ig = ct(6, "ignite")
    add(pd, a - 0.2, pad((50, 57, 62, 66, 69, 74), b - a + 0.5, 0.75), 0.85)
    add(sfx, ig - 0.45, riser(0.45, 70, 160), 0.5)
    add(sfx, ig, fwoosh(1.1, 1.0), 1.0)
    add(sfx, ig, boom(), 0.9)
    add(sfx, ig, bell(86, 2.4), 0.5)
    crackle(a, ig, 5.0, 0.22, 6)
    crackle(ig, b, 11.0, 0.3, 7)
    k, t_ = 0, ig
    while t_ < b - 0.05:
        add(mu, t_, bassp(50, 0.45, 0.9), 0.75)
        add(mu, t_ + BEAT / 2, pluck((74, 78, 81, 86)[k % 4], 0.8, 0.6, 0.8), 0.6)
        t_ += BEAT
        k += 1
    add(sfx, b - 0.5, riser(0.5, 90, 240), 0.6)               # through the flame into the next scene
    add(sfx, b - 0.25, air(0.6, 900, 8000), 0.4)
    # S07 조연성 — the energy rises
    a, b = t0(7), t1(7)
    ga, gb = ct(7, "a"), ct(7, "big")
    add(pd, a - 0.2, pad((43, 55, 59, 62, 67), ga - a + 0.6, 0.45), 0.6)
    add(pd, ga - 0.1, pad((45, 57, 61, 64, 69), gb - ga + 0.3, 0.7), 0.8)
    add(pd, gb - 0.1, pad((50, 57, 62, 66, 69, 74, 78), b - gb + 0.5, 0.95), 1.0)
    crackle(a, b, 9.0, 0.26, 8)
    k, t_ = 0, a + 0.05
    while t_ < ga:
        add(mu, t_, bassp(43, 0.45, 0.8), 0.55)
        t_ += BEAT
    add(sfx, ga, riser(gb - ga, 55, 220), 0.85)
    steps = int((gb - ga) / (BEAT / 4))
    for i in range(steps):
        add(mu, ga + i * BEAT / 4, pluck(57 + (0, 4, 7, 12, 16, 19, 24)[i % 7] + 2 * (i // 7), 0.4, 0.6, 0.8), 0.3 + 0.5 * i / max(1, steps))
        if i % 4 == 0:
            add(mu, ga + i * BEAT / 4, bassp(45, 0.4, 0.9), 0.6 + 0.3 * i / max(1, steps))
    add(sfx, gb, boom(), 1.0)
    add(sfx, gb, fwoosh(1.2, 1.0), 0.9)
    for i, m in enumerate((50, 62, 66, 69, 74, 78)):
        add(mu, gb + 0.015 * i, pluck(m, 2.2, 0.7), 0.7)
    for i, dly in enumerate((-8, 5, 18)):
        add(sfx, gb + dly / FPS, air(0.9, 300, 2600), 0.34 - 0.06 * i)
    k, t_ = 0, gb + BEAT
    while t_ < b - 0.05:
        add(mu, t_, bassp(50, 0.45, 0.9), 0.8)
        add(mu, t_ + BEAT / 2, pluck((78, 81, 86, 90)[k % 4], 0.8, 0.6, 0.8), 0.6)
        t_ += BEAT
        k += 1
    add(sfx, b - 0.15, air(0.5, 500, 6000), 0.4)               # whip
    # S08 가연성 — a soft, warm glow: the light crosses over and stays
    a, b = t0(8), t1(8)
    add(pd, a - 0.2, pad((45, 57, 61, 64, 69, 73), b - a + 0.5, 0.85), 1.0)
    crackle(a, b, 7.0, 0.2, 9)
    oa, ob = ct(8, "a") - 2 / FPS, wt(8, "a", 1) + 6 / FPS
    add(sfx, oa, glide(ob - oa, 440, 880), 0.5)
    add(sfx, ob, fwoosh(0.6, 0.7), 0.5)
    for i, m in enumerate((81, 85, 88)):
        add(sfx, ob + 0.05 * i, bell(m, 2.6), 0.42)
    lt = ct(8, "lit")
    add(sfx, lt, bell(93, 2.4), 0.32)
    add(sfx, lt, air(1.2, 400, 3000), 0.26)
    k, t_ = 0, a + 0.05
    while t_ < b - 0.1:
        add(mu, t_, bassp(45, 0.6, 0.7), 0.55)
        add(mu, t_ + BEAT / 2, pluck((73, 76, 81, 85)[k % 4], 1.4, 0.4, 0.7), 0.45 + (0.2 if t_ > ob else 0))
        t_ += BEAT
        k += 1
    # S09 난연성 — it catches and dies, again and again, never in time
    a, b = t0(9), t1(9)
    add(pd, a - 0.1, pad((46, 53, 58, 61), b - a + 0.3, 0.3), 0.55)
    for i, q in enumerate(("i1", "i2", "i3", "i4", "i5")):
        ti = ct(9, q)
        add(sfx, ti, fwoosh(0.42, 0.6), 0.7)
        add(sfx, ti, click(1000 + 130 * i), 0.5)
        add(sfx, ti - 0.16, glide(0.16, 700, 1200), 0.22)
        for j, m in enumerate((77, 73, 70)):                   # … and falls away, a little out of tune
            add(mu, ti + 0.1 + 0.16 * j, pluck(m, 0.7, 0.4, 0.8 - 0.2 * j, cents=float(rng.uniform(-30, 30))), 0.55)
        add(mu, ti, bassp(46, 0.5, 0.8), 0.6)
        crackle(ti, ti + 0.5, 12.0, 0.25, 20 + i)
    # S10 불연성 — the low tone sinks, nothing answers
    a, b = t0(10), t1(10)
    add(sfx, a - 0.2, air(0.8, 250, 2200), 0.35)               # through the smoke
    add(pd, a - 0.1, pad((45, 52, 57, 60), b - a + 0.3, 0.25), 0.6)
    add(mu, a, fall(b - a, 110, 55), 0.75)
    for i, q in enumerate(("t1", "t2", "t3")):
        tq = ct(10, q)
        add(sfx, tq, glide(11 / FPS, 520, 900), 0.36)
        add(sfx, tq + 11 / FPS, thud(80), 0.75)
        add(mu, tq + 11 / FPS + 0.05, pluck(57 - 2 * i, 0.9, 0.2, 0.7, cents=-20), 0.5)
    # S11 소화성 — water; the fire hisses out and the music stops dead
    a, b = t0(11), t1(11)
    hit = ct(11, "hit")
    add(sfx, a - 0.2, air(0.6, 500, 6000), 0.35)
    add(pd, a - 0.1, pad((43, 50, 55, 58, 62), hit - a + 0.2, 0.5), 0.75)
    crackle(a, hit, 9.0, 0.24, 11)
    k, t_ = 0, a + 0.05
    while t_ < hit - 0.05:
        add(mu, t_, bassp(43, 0.45, 0.8), 0.6)
        add(mu, t_ + BEAT / 2, pluck((70, 74, 67, 74)[k % 4], 0.6, 0.4, 0.7), 0.4)
        t_ += BEAT
        k += 1
    add(sfx, a + 0.25, water(hit - a + 0.25), 0.4)
    add(sfx, hit, sizzle(1.9), 0.8)
    add(sfx, hit, thud(75), 0.9)
    add(sfx, hit + 0.02, fall(0.9, 160, 45), 0.5)
    # S12 — the six types, one soft note each; then the three embers meet and the music comes back, bigger
    a, b = t0(12), t1(12)
    for i, m in enumerate((62, 64, 66, 69, 71, 74)):
        tp = a + ((3 + i * 5) if i < 5 else 12) / FPS
        add(sfx, tp, pluck(m + 12, 1.2, 0.6), 0.55)
        add(sfx, tp, tick(), 0.4)
    for i in range(6):
        add(sfx, ct(12, "a") + (8 + i * 9) / FPS, pluck((74, 76, 78, 81, 83, 86)[i], 0.5, 0.7), 0.3)
    add(pd, ct(12, "a") - 0.2, pad((47, 54, 59, 62, 66), ct(12, "c") - ct(12, "a") + 0.6, 0.35), 0.7)
    add(mu, ct(12, "a"), bassp(47, 1.6, 0.7), 0.55)
    add(mu, ct(12, "b"), bassp(43, 1.6, 0.7), 0.55)
    add(sfx, ct(12, "b"), bell(86, 2.0), 0.35)
    cc, cd, mg = ct(12, "c"), ct(12, "d"), ct(12, "merge") + 3 / FPS
    add(sfx, cc, fall(0.7, 180, 70), 0.4)                      # the lower three fall away
    add(sfx, cc + 0.05, air(0.7, 300, 2600), 0.3)
    add(pd, cc - 0.1, pad((45, 57, 61, 64, 69), mg - cc + 0.3, 0.7), 0.85)
    add(sfx, cd, riser(mg - cd, 55, 235), 0.9)
    steps = int((mg - cd) / (BEAT / 4))
    for i in range(steps):
        add(mu, cd + i * BEAT / 4, pluck(57 + (0, 4, 7, 12, 16, 19, 24)[i % 7] + 2 * (i // 7), 0.4, 0.6, 0.8), 0.25 + 0.55 * i / max(1, steps))
        if i % 4 == 0:
            add(mu, cd + i * BEAT / 4, bassp(45, 0.4, 0.9), 0.5 + 0.4 * i / max(1, steps))
    for i in range(3):
        add(sfx, cd + (6 + 4 * i) / FPS, fwoosh(0.35, 0.5), 0.35)
    crackle(cd, mg, 8.0, 0.22, 12)
    add(sfx, mg, boom(), 1.0)
    add(sfx, mg, fwoosh(1.4, 1.0), 1.0)
    add(sfx, mg, bell(86, 3.0), 0.5)
    for i, m in enumerate((38, 50, 57, 62, 66, 69, 74, 78)):
        add(mu, mg + 0.015 * i, pluck(m, 3.0, 0.7), 0.8)
        add(mu, mg + 0.015 * i, bassp(m, 2.0, 0.7), 0.3 if m < 60 else 0.0)
    add(pd, mg - 0.1, pad((50, 57, 62, 66, 69, 74, 78), b - mg + 0.6, 0.95), 1.0)
    crackle(mg, t1(13), 9.0, 0.2, 13)
    k, t_ = 0, mg + BEAT
    while t_ < b - 0.05:
        add(mu, t_, bassp(50, 0.45, 0.9), 0.8)
        add(mu, t_ + BEAT / 2, pluck((78, 81, 86, 90)[k % 4], 0.8, 0.6, 0.8), 0.6)
        t_ += BEAT
        k += 1
    # S13 — heavy and slow, with a long tail; the question marks answer the first scene
    a, b = t0(13), t1(13)
    q1, q2, q3, mk2 = ct(13, "q1"), ct(13, "q2"), ct(13, "q3"), ct(13, "marks")
    add(pd, a - 0.2, pad((43, 55, 59, 62, 66), q3 - a + 0.6, 0.6), 0.9)
    add(pd, q3 - 0.2, pad((47, 54, 59, 62, 66), b - q3 + 0.6, 0.5), 0.85)
    add(sfx, a, boom(), 0.7)
    for i, (tq, bass, m) in enumerate(((a + 0.02, 43, 74), (q1, 43, 78), (q2, 45, 81), (q3, 47, 71))):
        add(mu, tq, bassp(bass, 2.4, 0.8), 0.8)
        add(mu, tq, bassp(bass + 12, 1.6, 0.6), 0.45)
        if i:
            add(sfx, tq, bell(m, 3.0), 0.5)
            add(mu, tq + 0.5, pluck(m - 12, 2.2, 0.4, 0.7), 0.5)
    add(sfx, q1, fwoosh(0.5, 0.6), 0.3)
    add(sfx, q2 + 2 / FPS, air(1.0, 300, 2600), 0.3)
    add(sfx, q2, fwoosh(0.9, 0.9), 0.45)
    add(sfx, q3 + 8 / FPS, fall(1.4, 150, 60), 0.4)
    add(sfx, q3 + 9 / FPS, sizzle(0.9), 0.22)
    for i in range(2):                                         # the question marks of the first scene
        add(sfx, mk2 + i * 8 / FPS, pluck((86, 90)[i], 0.9, 0.8), 0.55)
        add(sfx, mk2 + i * 8 / FPS, tick(), 0.5)
    add(mu, mk2 + 0.6, pluck(59, 3.0, 0.4, 0.7), 0.5)
    add(mu, mk2 + 0.85, pluck(66, 3.0, 0.4, 0.7), 0.45)
    # level of the music across the film; the hard stop is in here
    L = lane([(0, 0.9), (t0(5) - 0.1, 0.9), (t0(5) + 0.3, 0.7), (t0(6), 0.8), (ig, 1.0), (t0(7), 0.9), (ga, 0.85), (gb, 1.08), (t1(7), 1.0), (t0(8) + 0.3, 0.9), (t1(8), 0.9),
              (t0(9) + 0.1, 0.8), (t1(9), 0.75), (t0(10) + 0.2, 0.8), (t1(10) - 0.2, 0.5), (t0(11), 0.65), (hit - 0.03, 0.75), (hit + 0.02, 0.0), (t1(11), 0.0),
              (ct(12, "a"), 0.0), (ct(12, "a") + 0.4, 0.55), (cc, 0.6), (cd, 0.75), (mg, 1.1), (t1(12), 1.0), (t0(13) + 0.5, 0.9), (q3, 0.85), (total_s + 1, 0.7)])
    music = (0.8 * room(mu, 0.32) + 0.5 * room(pd, 0.35)) * L

    # ---- the narrator ---------------------------------------------------------------------------------------
    w_ = int(0.03 * SR)
    env = np.sqrt(np.convolve(voice ** 2, np.ones(w_) / w_, "same"))
    speaking = env > 0.004
    vb = band(voice, 300, 4000)                                # levelled by what carries the words, not by the low hum of the voice
    ref = np.sqrt(np.mean(vb[speaking] ** 2))
    wl = int(0.6 * SR)
    loud = np.sqrt(np.convolve(np.where(speaking, vb ** 2, 0.0), np.ones(wl) / wl, "same") / np.maximum(np.convolve(speaking.astype(float), np.ones(wl) / wl, "same"), 1e-3))
    gain = np.clip((ref / np.maximum(loud, 1e-6)) ** 0.85, 10 ** (-3 / 20), 10 ** (10 / 20))
    ws = int(0.25 * SR)
    vo = voice * np.convolve(gain, np.ones(ws) / ws, "same")
    vo *= 10 ** (-19.0 / 20) / (np.sqrt(np.mean(vo[speaking] ** 2)) + 1e-9)
    w2 = int(0.24 * SR)
    duck = np.minimum(1, np.convolve(speaking.astype(float), np.ones(w2) / w2, "same") * 1.6)

    def make_room(x_, depth=0.93):
        low = band(x_, 0, 200)
        return low * (1 - 0.45 * duck) + (x_ - low) * (1 - depth * duck)

    mus = make_room(0.6 * music)
    fx = make_room(0.4 * room(sfx, 0.25), 0.85)                # effects stay a little more present under the voice than the music
    CEIL = 0.4
    bed = CEIL * np.tanh((mus + fx) * 1.2 / CEIL)
    g_ = np.abs(bed) / np.maximum(np.abs(mus + fx), 1e-9)
    mus, fx = mus * g_, fx * g_
    out = vo + bed
    scale = 0.89 / np.abs(out).max()
    out, mus, fx, vo = out * scale, mus * scale, fx * scale, vo * scale
    i1 = int(round(total_s * SR))
    fl = int(0.9 * SR)
    for x_ in (out, mus, fx, vo):
        x_[i1 - fl:i1] *= np.linspace(1, 0, fl) ** 1.5
        x_[i1:] = 0
    out, mus, fx, vo = out[:i1 + 900], mus[:i1 + 900], fx[:i1 + 900], vo[:i1 + 900]
    os.makedirs(os.path.join(ROOT, "public", "audio"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "audio", "sfx"), exist_ok=True)
    encode(out, os.path.join(ROOT, "public", "audio", "track.mp4"))
    encode(vo, os.path.join(ROOT, "audio", "narration.m4a"))
    encode(mus, os.path.join(ROOT, "audio", "bgm.m4a"))
    encode(fx, os.path.join(ROOT, "audio", "sfx.m4a"))
    for name, s_ in FX.items():
        write_wav(0.8 * s_ / (np.abs(s_).max() + 1e-9), os.path.join(ROOT, "audio", "sfx", f"{name}.wav"))

    db = lambda x_: 20 * np.log10(np.sqrt(np.mean(x_ ** 2)) + 1e-9) if len(x_) else -99.0
    sb = lambda x_: band(x_, 300, 4000)
    V, B, sp = sb(vo), sb(mus + fx), speaking[:len(vo)]
    print("speech band (300–4000 Hz), scene by scene:  voice dB | music+effects under the voice dB | margin | music in the gaps (full band)")
    for n, s in sc.items():
        i, j = int(s["from"] / FPS * SR), int(s["to"] / FPS * SR)
        q = sp[i:j]
        print(f"  S{n:02d}  {s['from']:4d}–{s['to']:4d}   {db(V[i:j][q]):6.1f} | {db(B[i:j][q]):6.1f} | {db(V[i:j][q]) - db(B[i:j][q]):5.1f} | {db((mus + fx)[i:j][~q]):6.1f}")
    i, j = int((hit - 0.4) * SR), int(hit * SR)
    i2, j2 = int((hit + 0.05) * SR), int((hit + 0.45) * SR)
    print(f"  the hard stop at {hit:.2f} s: music {db(mus[i:j]):.1f} dB before → {db(mus[i2:j2]):.1f} dB after")
    print(f"peak {np.abs(out).max():.2f}   total {tm['totalFrames']} frames = {total_s:.2f}s   after the last word {total_s - vend(13):.2f}s")


if __name__ == "__main__":
    if "--plan" in sys.argv:
        tm_, _ = plan()
        print(f"total {tm_['totalFrames']} frames = {tm_['totalFrames'] / FPS:.2f}s")
    else:
        build()
