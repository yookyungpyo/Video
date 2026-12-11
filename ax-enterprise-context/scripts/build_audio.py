#!/usr/bin/env python3
"""ax-enterprise-context — narration timing, music, effects, subtitles and the final mix.
Music and effects are synthesized here (no samples, no outside music — nothing to license). The narration is one
ElevenLabs take; it decides the timing of the whole film.

Run from ax-enterprise-context/:   python scripts/build_audio.py     (Python 3 + numpy; ffmpeg comes with Remotion)
                                   python scripts/build_audio.py --plan     only the timing

Reads   src/data/script.json               scenes, subtitle lines (= the narration), lead / tail
        audio/narration/take-<x>.mp3       the take named in script.json ("take") and words-<x>.json, its word timestamps
Writes  src/data/timing.json               the schedule in frames (scenes, cues, words, spoken lines) — generated, not edited
        audio/narration/clip-XX.wav        the take cut into clips — only in the middle of real silences, nothing trimmed
        audio/narration.m4a · bgm.m4a · sfx.m4a   stems;  audio/sfx/*.wav  single effects
        public/audio/track.mp4             the finished mix, exactly as long as the film
        subtitles.srt · script.txt

The score — minimal electronic tones. First half (the agents apart): sparse plucks at uneven distances, every scene
on its own unresolved chord, pings that do not agree, a crack when the connection breaks, digital faults in scene 6.
It almost stops before "맥락의 연결". Second half (the shared context): one steady pulse in C major from scene 7 on,
a note for every layer, a deep rise into the hub and four connections one after the other in scene 8, and a sure
C major chord under the last message. Quiet lines of the narrator are brought up by a slow leveller; while he
speaks, music and effects step back; the limiter works on music and effects only.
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
    spoken = lambda t: t.replace("Agent", "에이전트").replace("AX", "에이엑스")           # how the narrator says them
    src = os.path.join(ROOT, "audio", "narration", f"take-{take}.mp3")
    shutil.copyfile(src, os.path.join(ROOT, "audio", "narration", "full-take.mp3"))
    x = decode(src)
    HOP = 0.005
    win = int(0.01 * SR)
    e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))[:: int(HOP * SR)]
    db = 20 * np.log10(e + 1e-9)
    ix = lambda t: int(np.clip(round(t / HOP), 0, len(db) - 1))
    SIL = -45.0                                              # below this the narrator is silent (her noise floor is near -87 dB)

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
            v = cues[c["on"]] + c["plus"]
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
        f.write("\n".join(f"{s['n']:02d}  {clean(' '.join(l['text'] for l in s['lines']))}" for s in tm["scenes"]) + "\n" + "--  " + clean(" ".join(tm.get("ending", []))) + "   (on screen only)\n")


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

    FX = {"click": click(), "tick": tick(), "bell": bell(84), "air": air(), "riser": riser(), "boom": boom(), "snap": snap(), "stutter": stutter(3)}

    # ---- the score ------------------------------------------------------------------------------------------
    # First half (agents apart): sparse tones at uneven distances, each scene on its own unresolved chord, tones that
    # do not agree. Second half (shared context): one steady pulse, one key (C major), notes that build on each other.
    wt = lambda n, cue_, i: (sc[n]["from"] + sc[n]["words"][cue_][i]) / FPS
    mu, pd, sfx = np.zeros(N), np.zeros(N), np.zeros(N)
    BEAT = 0.6
    HALF = {1: (45, (57, 60, 64, 71), (69, 76, 72, 71, 79, 64), 0.3, 0),
            2: (41, (53, 57, 60, 64), (72, 74, 76, 79), 0.4, 0),
            3: (38, (50, 57, 62, 64), (62, 69, 64, 76, 71), 0.4, 28),
            4: (40, (52, 59, 64), (64, 71), 0.25, 0),
            5: (45, (57, 62, 65, 71), (69, 65, 74, 71, 62), 0.45, 14),
            6: (44, (56, 57, 62, 63), (68, 69, 74, 75, 63), 0.55, 34)}
    for n, (bass, chord, scale, lv, off) in HALF.items():
        a, b = t0(n), t1(n)
        add(pd, a - 0.3, pad((bass + 12,) + chord, b - a + 0.8, lv), 0.45 + 0.5 * lv)
        add(mu, a + 0.05, bassp(bass + 12, 0.9, 0.8), 0.6)
        if n == 2:
            continue                                         # scene 2 is carried by the four clicks and their notes
        t_, k = a + 0.35, 0
        while t_ < b - 0.25:
            if not (n == 4 and t_ > ct(4, "a") + 1.6):        # scene 4: the music thins out before "맥락의 연결"
                add(mu, t_, pluck(scale[k % len(scale)], 1.3, 0.3 + lv, 0.75, cents=float(rng.uniform(-off, off))), 0.5 + 0.4 * lv)
                if n >= 5 and k % 3 == 0:
                    add(mu, t_, bassp(bass + 12, 0.4, 0.7), 0.5)
            t_ += float(rng.choice([0.3, 0.45, 0.6, 0.9, 1.05] if n != 6 else [0.15, 0.3, 0.45, 0.75]))
            k += 1
    # scene 1 — the question mark
    add(sfx, wt(1, "b", 1), bell(88), 0.5)
    add(sfx, wt(1, "b", 1) + 0.09, bell(83, 1.6), 0.3)
    for i in range(5):
        add(sfx, wt(1, "a", 3) + i * 5 / FPS, tick(), 0.5)
    # scene 2 — a click and a note for every agent, one step higher each time
    for i, q in enumerate("abcd"):
        add(sfx, ct(2, q), click(1300 + 180 * i), 0.9)
        add(mu, ct(2, q), pluck((72, 74, 76, 79)[i], 1.6, 0.7), 0.9)
        add(mu, ct(2, q), bassp((53, 53, 55, 57)[i], 0.5), 0.6)
        add(sfx, wt(2, q, 1) - 2 / FPS, tick(), 0.45)
    # scene 3 — each one gets smarter alone: four pings that do not agree
    for i, (dly, m, cents) in enumerate(((0, 79, 0), (7, 74, 38), (13, 83, -31), (21, 77, 22))):
        add(sfx, wt(3, "a", 2) + dly / FPS, bell(m, 1.5, cents), 0.45)
    # scene 4 — almost silence, then the rise and the one clear tone
    kk = ct(4, "key")
    add(sfx, kk - 1.05, riser(1.05, 50, 120), 0.4)
    add(sfx, kk, boom(), 0.8)
    add(sfx, kk, bell(76, 3.2), 0.6)
    add(sfx, kk + 0.1, bell(83, 2.8), 0.4)
    add(pd, kk - 0.1, pad((57, 64, 69, 71, 76), t1(4) - kk + 0.6, 0.8), 0.9)
    # scene 5 — the line grows, pushes, breaks; the work arrives, the reason does not
    for k_ in range(6):
        add(sfx, wt(5, "a", 3) + k_ * 0.2, tick(), 0.35)
    br = wt(5, "b", 4)
    add(sfx, br, snap(), 0.95)
    add(sfx, br + 0.07, bell(86, 1.2, -40), 0.3)
    okt = wt(5, "c", 2) + 16 / FPS
    add(sfx, wt(5, "c", 2), air(0.5, 900, 5000), 0.25)
    add(sfx, okt, pluck(84, 0.8, 0.8), 0.6)
    add(sfx, okt + 0.09, pluck(88, 1.0, 0.8), 0.6)
    miss = wt(5, "d", 2) + 20 / FPS
    add(sfx, miss, snap(), 0.55)
    add(sfx, wt(5, "d", 4), bell(86, 1.2, -40), 0.3)
    # scene 6 — faults
    stop = sc[6]["from"] + sc[6]["words"]["b"][2]
    for i, f_ in enumerate((stop, stop + 16, sc[6]["from"] + sc[6]["cues"]["c"] + 4, sc[6]["from"] + sc[6]["cues"]["c"] + 30, sc[6]["from"] + sc[6]["cues"]["d"] + 8, sc[6]["from"] + sc[6]["cues"]["d"] + 34, sc[6]["from"] + sc[6]["cues"]["d"] + 52)):
        add(sfx, f_ / FPS, stutter(11 + i), 0.7)
    add(sfx, t0(6), stutter(5), 0.8)                          # the broken cut into the scene
    # scene 6 → 7 — chaos becomes order: a rise, and the key changes to C major
    add(sfx, t0(7) - 0.75, riser(0.85, 60, 131), 0.5)
    add(sfx, t0(7) - 0.4, air(0.8, 700, 6000), 0.3)
    # second half: the steady pulse from scene 7 to the end
    SECOND = {7: (36, (48, 55, 60, 64, 67), 0.6), 8: (41, (53, 57, 60, 64, 67, 72), 1.0), 9: (43, (55, 59, 62, 67), 0.75)}
    end_t = ct(9, "end")
    for n, (bass, chord, lv) in SECOND.items():
        a, b = t0(n), (t1(n) if n != 9 else end_t + 0.3)
        add(pd, a - 0.3, pad((bass + 12,) + chord, b - a + 0.9, lv), 0.55 + 0.45 * lv)
    arp8 = (65, 69, 72, 76, 79, 76, 72, 69)
    k, t_ = 0, t0(7) + 0.1
    while t_ < end_t - 0.2:
        n = 7 if t_ < t0(8) else 8 if t_ < t0(9) else 9
        bass, chord, lv = SECOND[n]
        if n == 9 and t_ >= ct(9, "c"):
            bass, chord = 41, (53, 57, 60, 65)                # F under the last sentence — it wants to go home to C
        add(mu, t_, bassp(bass + 12, 0.5, 0.9), 0.55 + 0.3 * lv)
        if k % 2 == 1:
            add(mu, t_, pluck(chord[(k // 2) % len(chord)] + 12, 1.4, 0.4, 0.7), 0.35 + 0.25 * lv)
        if n == 8:                                           # the peak: running eighths
            for j in range(2):
                add(mu, t_ + j * BEAT / 2, pluck(arp8[(2 * k + j) % 8] + 12, 0.9, 0.7, 0.8), 0.45)
        k += 1
        t_ += BEAT
    # scene 7 — one note per layer, each building on the one before; then the whole chord
    for i, (q, wi, m) in enumerate((("a", 1, 60), ("b", 0, 64), ("c", 1, 67), ("d", 0, 72), ("e", 1, 76))):
        add(sfx, wt(7, q, wi), bell(m + 12, 2.4), 0.5)
        add(sfx, wt(7, q, wi), click(900 + 120 * i), 0.35)
    add(sfx, wt(7, "f", 0), air(1.4, 800, 5000), 0.22)
    gm = ct(7, "g")
    for i, m in enumerate((48, 60, 64, 67, 72, 76)):
        add(mu, gm + 0.2 + 0.04 * i, pluck(m, 2.6, 0.6), 0.6)
    # scene 8 — the deep rise into the hub, four connections one after the other, waves
    add(sfx, t0(8) - 0.95, riser(1.0, 44, 110), 0.75)
    add(sfx, t0(8) + 0.02, boom(), 0.9)
    for i, m in enumerate((77, 81, 84, 89)):
        tcn = (sc[8]["from"] + 12 + (0, 12, 25, 38)[i] + 8) / FPS
        add(sfx, tcn, bell(m, 1.8), 0.55)
        add(sfx, tcn - 0.25, air(0.3, 1500, 7000), 0.18)
        add(sfx, tcn, click(1100 + 200 * i), 0.5)
    wv = wt(8, "b", 1)
    for j in range(6):
        add(sfx, wv + j * 19 / FPS, air(1.1, 300, 2400), 0.3 - 0.03 * j)
    add(sfx, wv, boom(), 0.6)
    add(sfx, wt(8, "b", 2), tick(), 0.5)
    add(sfx, wt(8, "b", 3), tick(), 0.5)
    # scene 9 — the graph, and the ending: steady and sure
    add(sfx, t0(9) - 0.2, air(0.6, 1500, 9000), 0.3)
    for r_ in (wt(9, "b", 0) + 12 / FPS, wt(9, "c", 0) + 6 / FPS):
        for i, m in enumerate((79, 83, 86)):
            add(sfx, r_ + i * 5 / FPS, pluck(m, 0.8, 0.8), 0.4)
        add(sfx, r_ + 12 / FPS, air(0.75, 1200, 7000), 0.22)
        add(sfx, r_ + 33 / FPS, bell(91, 1.6), 0.35)
    add(sfx, wt(9, "b", 3), click(700), 0.45)
    add(sfx, wt(9, "c", 2), click(1500), 0.4)
    add(sfx, end_t - 0.1, air(0.9, 250, 3000), 0.4)           # the sheet comes up
    ec = end_t + 0.3
    for i, m in enumerate((36, 48, 55, 60, 64, 67, 72)):
        add(mu, ec + 0.045 * i, pluck(m, 5.5, 0.55), 0.8)
        add(mu, ec + 0.045 * i, bassp(m, 2.5, 0.6), 0.25 if m < 60 else 0.0)
    add(sfx, ec, boom(), 0.7)
    add(mu, ec + 1.2, pluck(79, 3.5, 0.5), 0.45)
    add(mu, ec + 1.8, pluck(84, 3.5, 0.5), 0.4)
    add(pd, ec - 0.25, pad((48, 55, 60, 64, 67), total_s - ec + 0.8, 0.7), 1.0)
    # level of the music: down for the pause of scene 4, up through the second half
    L = lane([(0, 0.85), (ct(4, "a") + 1.2, 0.8), (ct(4, "a") + 2.4, 0.3), (kk - 0.15, 0.12), (kk + 0.05, 1.0), (t1(4), 0.9), (t0(7) - 0.3, 0.9), (t0(7) + 0.3, 0.95), (t0(8), 1.05), (t1(8), 1.05), (t0(9) + 0.5, 0.95), (total_s + 1, 1.0)])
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

    def make_room(x_):
        low = band(x_, 0, 200)
        return low * (1 - 0.45 * duck) + (x_ - low) * (1 - 0.93 * duck)

    mus = make_room(0.6 * music)
    fx = make_room(0.4 * room(sfx, 0.25))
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
    i, j = int((kk - 0.6) * SR), int((kk - 0.1) * SR)
    print(f"  the pause before 맥락의 연결: {kk - 0.6:.2f}–{kk - 0.1:.2f} s  {db(out[i:j]):.1f} dB")
    print(f"peak {np.abs(out).max():.2f}   total {tm['totalFrames']} frames = {total_s:.2f}s   last message stays {total_s - end_t:.2f}s")


if __name__ == "__main__":
    if "--plan" in sys.argv:
        tm_, _ = plan()
        print(f"total {tm_['totalFrames']} frames = {tm_['totalFrames'] / FPS:.2f}s")
    else:
        build()
