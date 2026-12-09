#!/usr/bin/env python3
"""예쁜 쓰레기 (beautiful-trash) — music, effects, subtitles and the final mix.
Music and effects are synthesized here (no samples, no outside music — nothing to license). The narration
is one ElevenLabs take; it decides the timing of the whole film.

Run from beautiful-trash/:   python scripts/build_audio.py        (Python 3 + numpy; ffmpeg comes with Remotion)

Reads   src/data/script.json               scenes, subtitle lines (= the narration), pauses, cues tied to lines
        audio/narration/take-<x>.mp3       the take named in script.json ("take") and words-<x>.json, its word timestamps
Writes  src/data/timing.json               the schedule in frames (scenes, cues, spoken lines) — generated, not edited
        audio/narration/clip-XX.wav        the take cut into clips — only in the middle of real silences, nothing trimmed,
                                           nothing sped up or shortened
        audio/narration.m4a                the narration as placed in the film
        public/audio/track.mp4             the finished mix, exactly as long as the film
        audio/bgm.m4a · audio/sfx.m4a      stems (music + machine / hits + effects);  audio/sfx/*.wav  single effects
        subtitles.srt · script.txt         the subtitles with their times / the wording scene by scene

Every line starts on the frame its text appears; every sound sits on a cue of timing.json.
Quiet lines of the narrator are brought up by a slow leveller. While she speaks, music and effects step back —
far above 200 Hz, a little below it; the report shows, line by line, how far the voice stands above them.
  S1  a spotlight is switched on, a dark chord, the tick of a watch; a heavy bass impact on "쓰레기다."
  S2  brighter chord, a digital signal for every panel
  S3  the watch runs four times as fast, three signals; the music holds its breath — the mouse click — a bass punch
  S4  a low cluster and a heartbeat; one deep hit per question
  S5  a warm chord; under "아무런 가치가 없을 수도 있다" the music sinks away
  S6  the machine: one metal hit per item on the belt, faster and faster (the same curve as the picture); machine + bass on "가치 없는"
  S7  the chord climbs bar by bar, a pulse on every beat, a riser; an impact on "판단하는 능력"
  S8  the opening again; the music is cut, about 0.6 s of silence, the heaviest impact on "쓰레기다.", the light goes out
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


def plan():
    """The narration decides the timing: cut the take at its silences, lay the clips out, derive every cue.
    Writes src/data/timing.json and audio/narration/clip-XX.wav. Returns (timing, voice track)."""
    sc = json.load(open(os.path.join(ROOT, "src", "data", "script.json"), encoding="utf-8"))
    take = sc.get("take", "a")
    words = [w for w in json.load(open(os.path.join(ROOT, "audio", "narration", f"words-{take}.json"), encoding="utf-8"))["words"] if not w["text"].startswith("[")]
    src = os.path.join(ROOT, "audio", "narration", f"take-{take}.mp3")
    shutil.copyfile(src, os.path.join(ROOT, "audio", "narration", "full-take.mp3"))
    x = decode(src)
    HOP = 0.005
    win = int(0.01 * SR)
    e = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))[:: int(HOP * SR)]
    db = 20 * np.log10(e + 1e-9)
    ix = lambda t: int(np.clip(round(t / HOP), 0, len(db) - 1))
    norm = lambda t: "".join(ch for ch in t if ch not in "{}[],.?!…\n ")
    SIL = -45.0                                              # below this the narrator is silent (her noise floor is near -87 dB)

    def pause_before(a):
        """The silence before word a: (start, end) of the longest silent run between the two words, or None."""
        i0, i1 = ix(words[a - 1]["end"] - 0.25), ix(words[a]["start"] + 0.15)
        best, cur = (0, 0), 0
        for i in range(i0, i1):
            cur = cur + 1 if db[i] < SIL else 0
            if cur > best[0]:
                best = (cur, i)
        return None if best[0] * HOP < 0.04 else ((best[1] - best[0] + 1) * HOP, (best[1] + 1) * HOP)

    flat = [(s, l) for s in sc["scenes"] for l in s["lines"]]
    spans, k = [], 0
    for s, l in flat:
        n = len(l["text"].replace("\n", " ").split())
        got = "".join(norm(w["text"]) for w in words[k:k + n])
        if got != norm(l["text"]):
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
        cues, voice = {}, {}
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
            print(f"  S{s['n']:02d} {l['cue']:<6} {fr(on):4d}–{fr(off):4d}  {edge}   {l['text']!r}")
            j += 1
        for name, c in s.get("cues", {}).items():
            v = cues[c["on"]] + c["plus"]
            if "afterVoice" in c:
                v = max(v, voice[c["on"]][1] + c["afterVoice"])
            cues[name] = v
        last = max(v[1] for v in voice.values())
        to = frm + (cues["dark"] + s["tail"] if "dark" in cues else last + s["tail"])
        scenes.append({"n": s["n"], "title": s["title"], "enter": s["enter"], "from": frm, "to": to, "cues": cues, "voice": voice, "lines": [{"cue": l["cue"], "text": l["text"]} for l in s["lines"]]})
        t_scene = to / FPS
    total = scenes[-1]["to"]
    tm = {"_": "Generated by scripts/build_audio.py from the narration — do not edit by hand (edit src/data/script.json and run the script). Frames at 30 fps. from / to = the scene on screen; cues = moments of the scene counted from its first frame (a line's cue = the frame the narrator starts it); voice = [first, last] frame of each spoken line; lines = the subtitle text.",
          "fps": FPS, "totalFrames": total, "scenes": scenes}
    with open(os.path.join(ROOT, "src", "data", "timing.json"), "w", encoding="utf-8") as f:
        f.write("{\n" + ",\n".join([f' "_": {json.dumps(tm["_"], ensure_ascii=False)}', f' "fps": {FPS}', f' "totalFrames": {total}',
                                     ' "scenes": [\n' + ",\n".join("  " + json.dumps(s_, ensure_ascii=False) for s_ in scenes) + "\n ]"]) + "\n}\n")
    N = int(round(total / FPS * SR)) + 900
    track = np.zeros(N)
    for start, seg in placed:
        i0 = max(0, int(round(start * SR)))
        seg = seg[: max(0, N - i0)]
        track[i0:i0 + len(seg)] += seg
    return tm, track


def srt(tm):
    ts = lambda f: "%02d:%02d:%02d,%03d" % (f // 108000, f // 1800 % 60, f // 30 % 60, round(f % 30 * 1000 / 30))
    strip = lambda s: s.replace("{", "").replace("}", "").replace("[", "").replace("]", "")
    out, k = [], 0
    for s in tm["scenes"]:
        ls = s["lines"]
        for i, l in enumerate(ls):
            a = s["from"] + s["cues"][l["cue"]]
            b = s["from"] + s["cues"][ls[i + 1]["cue"]] if i + 1 < len(ls) else (tm["totalFrames"] if s is tm["scenes"][-1] else s["to"])
            k += 1
            out.append(f"{k}\n{ts(a)} --> {ts(b)}\n{strip(l['text'])}\n")
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))
    with open(os.path.join(ROOT, "script.txt"), "w", encoding="utf-8") as f:
        f.write("\n\n".join(f"Scene {s['n']:02d} — {s['title']}\n" + "\n".join(strip(l["text"]) for l in s["lines"]) for s in tm["scenes"]) + "\n")


def build():
    tm, voice = plan()
    srt(tm)
    total_s = tm["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(88)
    sc = {s["n"]: s for s in tm["scenes"]}
    t0 = lambda n: sc[n]["from"] / FPS
    t1 = lambda n: sc[n]["to"] / FPS
    ct = lambda n, name: (sc[n]["from"] + sc[n]["cues"][name]) / FPS
    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
    BEAT = 0.75                                              # 80 bpm — the tick of an expensive watch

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
        for delay, g in ((0.043, 0.5), (0.071, 0.4), (0.113, 0.3), (0.167, 0.2), (0.241, 0.12), (0.337, 0.08)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    # ---- instruments ----------------------------------------------------------------------------------------
    def pad(notes, d, bright=0.5, att=0.5):                  # a slow, dark chord
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.004, 0.0, 0.005):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + m * h) / h ** (2.4 - 0.7 * bright) for h in (1, 2, 3, 4, 5))
        env = np.minimum(1, t / (att * min(1, d))) * np.clip((d - t) / (0.4 * min(1, d)), 0, 1)
        return band(out / (3.4 * len(notes)) * env, 120, 2200 + 3000 * bright)

    def sub(d=0.7, f0=48.0):                                 # a deep pulse (with overtones, so that a phone can play it)
        t = tt(d)
        f = f0 + 40 * np.exp(-18 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.exp(-6.0 * t) * np.minimum(1, t / 0.003)

    def impact(d=2.4):                                       # the heavy one
        t = tt(d)
        f = 34 + 76 * np.exp(-9 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        low = np.tanh(1.7 * (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.28 * np.sin(3 * ph))) * np.exp(-2.2 * t)
        thud = band(noise(d), 110, 1500)[: len(t)] * np.exp(-13 * t)
        air = band(noise(d), 2500, 10000)[: len(t)] * np.exp(-4.0 * t) * 0.2
        return (low + 0.75 * thud + air) * np.minimum(1, t / 0.002)

    def tick(hi=True):                                       # a watch: tick (higher) and tock
        t = tt(0.07)
        f = 2900 if hi else 2200
        return (np.sin(2 * np.pi * f * t) * np.exp(-120 * t) + 0.5 * band(noise(0.07), 2500, 9000)[: len(t)] * np.exp(-220 * t)) * np.minimum(1, t / 0.0006)

    def bell(m, d=2.0):                                      # a small gold shimmer
        t = tt(d)
        f = hz(m)
        return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-(1.6 + 1.2 * r) * t) for r, a in ((1, 1.0), (2.76, 0.45), (5.4, 0.22), (8.93, 0.1))) * np.minimum(1, t / 0.002) / 1.6

    def blip(m, d=0.16):                                     # a digital signal
        t = tt(d)
        f = hz(m)
        return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(4 * np.pi * f * t)) * np.exp(-24 * t) * np.minimum(1, t / 0.002)

    def mouse():                                             # a mouse button: press and release, 60 ms apart
        out = np.zeros(int(0.2 * SR))
        for at, f, g in ((0.0, 3300, 1.0), (0.062, 2500, 0.6)):
            t = tt(0.05)
            x = (np.sin(2 * np.pi * f * t) * np.exp(-260 * t) + 0.9 * band(noise(0.05), 1800, 9000)[: len(t)] * np.exp(-420 * t) + 0.5 * np.sin(2 * np.pi * 420 * t) * np.exp(-160 * t)) * np.minimum(1, t / 0.0004)
            out[int(at * SR): int(at * SR) + len(x)] += g * x
        return out

    def whoosh(d=0.4, lo=500, hi=6000):
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.2

    def clank(g=1.0):                                        # machine: a metal hit with a low thud
        t = tt(0.28)
        metal = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-k * t) for f, a, k in ((523, 0.5, 28), (1187, 0.4, 34), (1873, 0.3, 42), (2931, 0.2, 55)))
        return (metal * g + 0.8 * band(noise(0.28), 300, 4000)[: len(t)] * np.exp(-60 * t) + 0.9 * np.sin(2 * np.pi * np.cumsum(70 + 60 * np.exp(-50 * t)) / SR) * np.exp(-16 * t)) * np.minimum(1, t / 0.001)

    def hiss(d=0.09):                                        # pneumatic
        t = tt(d)
        return band(noise(d), 3500, 12000)[: len(t)] * np.exp(-30 * t) * np.minimum(1, t / 0.004)

    def switch():                                            # a spotlight is switched on: a relay and the hum of the lamp
        t = tt(1.4)
        relay = (band(noise(1.4), 700, 5000)[: len(t)] * np.exp(-150 * t) + np.sin(2 * np.pi * 180 * t) * np.exp(-60 * t))
        hum = (np.sin(2 * np.pi * 110 * t) + 0.5 * np.sin(2 * np.pi * 220 * t) + 0.25 * np.sin(2 * np.pi * 330 * t)) * np.minimum(1, t / 0.25) * np.exp(-2.2 * t) * 0.35
        return relay + hum

    def powerdown(d=1.6):                                    # the light goes out
        t = tt(d)
        f = 240 * np.exp(-2.6 * t) + 38
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.4 * np.sin(2 * ph)) * np.exp(-2.4 * t) * np.minimum(1, t / 0.004) + band(noise(d), 600, 4000)[: len(t)] * np.exp(-120 * t)

    FX = {"mouse": mouse(), "impact": impact(), "clank": clank(), "switch": switch(), "tick": tick(), "blip": blip(84), "powerdown": powerdown()}

    # ---- the score ------------------------------------------------------------------------------------------
    stop = ct(8, "stop")
    music, ticks = np.zeros(N), np.zeros(N)
    # chords per scene: (notes, brightness, level)
    CH = {1: ((38, 50, 57, 62, 65), 0.25, 0.9), 2: ((46, 58, 62, 65, 69), 0.75, 0.9), 3: ((43, 55, 62, 65, 70), 0.7, 0.8), 4: ((38, 45, 51, 56), 0.12, 0.85),
          5: ((41, 53, 57, 60, 67), 0.5, 0.85), 6: ((38, 45, 50), 0.2, 0.6), 7: ((46, 53, 58, 62, 65), 0.6, 0.9), 8: ((38, 50, 57, 62, 65), 0.25, 0.9)}
    BAR = 4 * BEAT
    for n in sc:
        notes, bright, g = CH[n]
        a, b = t0(n), min(t1(n), stop + 0.2)
        k = 0
        while a + k * BAR < b:
            seq = notes if n != 7 else tuple(m + (0, 2, 4, 5)[min(3, k)] for m in notes)        # scene 7 climbs bar by bar
            add(music, a + k * BAR, pad(seq, min(BAR + 0.5, b - a - k * BAR + 0.5), bright + (0.12 * k if n == 7 else 0)), g * (1 + 0.15 * k if n == 7 else 1))
            if n in (1, 2, 5, 8):
                add(music, a + k * BAR, sub(0.8), 0.55)
            k += 1
    # scene 4: a heartbeat under the questions;  scene 7: a pulse on every beat that grows
    k = 0
    while t0(4) + 0.3 + k * 1.5 < t1(4):
        add(music, t0(4) + 0.3 + k * 1.5, sub(0.6, 44), 0.75)
        add(music, t0(4) + 0.3 + k * 1.5 + 0.28, sub(0.5, 44), 0.45)
        k += 1
    k = 0
    while t0(7) + k * BEAT < t1(7):
        add(music, t0(7) + k * BEAT, sub(0.5), 0.3 + 0.5 * k * BEAT / (t1(7) - t0(7)))
        k += 1
    r = tt(t1(7) - ct(7, "what"))
    add(music, ct(7, "what"), band(noise(len(r) / SR), 500, 7000)[: len(r)] * (r / r[-1]) ** 2.5, 0.22)                   # a slow riser into scene 8
    # the watch: (scene, interval in beats, level)
    for n, step, g in ((1, 1, 0.5), (2, 0.5, 0.45), (3, 0.25, 0.4), (4, 2, 0.3), (5, 1, 0.4), (7, 0.5, 0.5), (8, 1, 0.5)):
        a, b = t0(n), t1(n)
        if n == 3:
            b = ct(3, "click") - 0.2
        if n == 8:
            b = stop - 0.05
        k = 0
        while a + k * step * BEAT < b:
            lvl = g * (0.5 + 0.9 * k * step * BEAT / (b - a)) if n == 7 else g
            add(ticks, a + k * step * BEAT, tick(k % 2 == 0), lvl)
            k += 1
    music = 0.9 * room(music, 0.3) + 0.5 * room(ticks, 0.12)
    # level of the music: down for a breath before the click, away under "no value at all", cut at the stop
    L = lane([(0, 1.0), (ct(3, "click") - 0.25, 1.0), (ct(3, "click") - 0.08, 0.0), (ct(3, "click") + 0.5, 0.0), (ct(3, "click") + 1.2, 0.9),
              (ct(5, "l3") - 0.1, 1.0), (ct(5, "l3") + 0.7, 0.22), (t1(5) - 0.15, 0.22), (t1(5) + 0.05, 1.0),
              (stop - 0.04, 1.0), (stop, 0.0), (total_s + 1, 0.0)])
    music *= L

    # ---- the machine of scene 6: one hit per item on the belt, the same curve as the picture (beltPhase) ----
    mach = np.zeros(N)
    a = t0(6)
    D6 = sc[6]["to"] - sc[6]["from"]
    phase = lambda k: 0.022 * k + 0.00011 * k * k
    nxt = 1.0
    hum_t = tt(t1(6) - a)
    hum = band(np.sign(np.sin(2 * np.pi * np.cumsum(92 + 60 * (hum_t / hum_t[-1]) ** 1.5) / SR)), 80, 900) * np.minimum(1, hum_t / 0.2) * np.clip((hum_t[-1] - hum_t) / 0.15, 0, 1)
    add(mach, a, hum, 0.16)
    hard = sc[6]["cues"]["l3"]
    for k in range(D6 * 8):
        kk = k / 8
        if phase(kk) >= nxt:
            i = int(nxt)
            add(mach, a + kk / FPS, clank(1.0 if kk < hard else 1.5), 0.55 if kk < hard else 0.8)
            add(mach, a + kk / FPS, sub(0.3, 55), 0.5 if i % 2 else 0.25)
            nxt += 1.0
        if phase(kk) >= nxt - 0.5 and phase((k - 1) / 8) < nxt - 0.5:
            add(mach, a + kk / FPS, hiss(), 0.35)
    mach = room(mach, 0.22)

    # ---- hits and effects on the picture --------------------------------------------------------------------
    sting, sfx = np.zeros(N), np.zeros(N)
    add(sfx, 0.0, switch(), 0.9)                                                                   # the spotlight comes on
    add(sting, 0.0, sub(1.2, 42), 0.8)
    add(sting, 0.35, bell(86), 0.35)
    add(sting, ct(1, "l2"), bell(81), 0.25)
    add(sting, ct(1, "hit"), impact(2.6), 1.5)                                                     # "쓰레기다."
    add(sting, ct(1, "hit"), pad((26, 38, 45, 50), 2.4, 0.3, att=0.02), 1.0)
    for n in sc:                                                                                   # the transitions
        e = sc[n]["enter"]
        if n == 1:
            continue
        if e in ("wipe", "sweep"):
            add(sfx, t0(n) - 0.14, whoosh(0.38, 900, 9000), 0.55)
        elif e == "focus":
            add(sfx, t0(n) - 0.18, whoosh(0.5, 250, 2400), 0.6)
        elif e == "cut":
            add(sfx, t0(n), clank(1.3), 0.9)
        elif e == "light":
            add(sfx, t0(n), switch(), 0.9)
            add(sting, t0(n), sub(1.2, 42), 0.8)
    for i, k in enumerate(("p1", "p2", "p3", "p4")):                                               # scene 2: a digital signal for every panel
        add(sfx, ct(2, k), blip((79, 83, 86, 91)[i]), 0.5)
        add(sfx, ct(2, k) + 0.07, blip((79, 83, 86, 91)[i] + 12, 0.1), 0.25)
    add(sting, ct(2, "l2"), bell(88), 0.3)
    for i, k in enumerate("abc"):                                                                  # scene 3: three panels, three signals
        add(sfx, ct(3, k), blip((84, 88, 91)[i], 0.12), 0.6)
        add(sfx, ct(3, k), whoosh(0.16, 2000, 10000), 0.3)
    add(sfx, ct(3, "click") - 0.075, mouse(), 1.2)                                                 # 딸각 — the click, and right on it the word
    add(sting, ct(3, "click") - 0.055, sub(0.9, 50), 1.0)
    for i, k in enumerate(("q1", "q2", "q3")):                                                     # scene 4: a low hit for every question
        add(sting, ct(4, k), sub(1.4, 40), 0.95 + 0.12 * i)
        add(sting, ct(4, k), pad((26 + 0, 38, 44 + i), 2.2, 0.1, att=0.05), 0.6)
    add(sting, ct(5, "l1"), bell(84), 0.22)
    add(sting, ct(5, "l3"), sub(1.3, 40), 0.7)
    add(sting, ct(6, "l3"), impact(1.8), 1.15)                                                     # "가치 없는 결과물도": machine and bass
    add(sfx, ct(6, "l3"), clank(1.6), 1.0)
    add(sting, ct(7, "what"), bell(81), 0.3)
    add(sting, ct(7, "why"), bell(84), 0.3)
    add(sting, ct(7, "judge"), impact(2.0), 1.0)
    add(sting, ct(7, "judge"), bell(88, 2.4), 0.35)
    add(sting, ct(8, "l3"), sub(1.0, 44), 0.6)
    add(sting, ct(8, "t1"), bell(86), 0.3)
    # the ending: the music is cut at `stop`, silence, then the verdict — and the light goes out
    add(sting, ct(8, "hit"), impact(3.2), 1.9)
    add(sting, ct(8, "hit"), pad((26, 38, 45, 50), 3.0, 0.3, att=0.02), 1.1)
    add(sfx, ct(8, "dark"), powerdown(), 0.8)
    gate = lane([(0, 1.0), (stop - 0.03, 1.0), (stop, 0.0), (ct(8, "hit") - 0.01, 0.0), (ct(8, "hit"), 1.0), (total_s + 1, 1.0)])   # nothing rings into the silence

    # ---- the narrator ---------------------------------------------------------------------------------------
    # Some lines are spoken much more quietly than others (the cold, dropped "쓰레기다." is 10 dB under the rest).
    # A slow leveller brings quiet lines up — it only changes the level between words, never the speed or the sound.
    w_ = int(0.03 * SR)
    env = np.sqrt(np.convolve(voice ** 2, np.ones(w_) / w_, "same"))
    speaking = env > 0.004
    ref = np.sqrt(np.mean(voice[speaking] ** 2))
    wl = int(0.6 * SR)
    loud = np.sqrt(np.convolve(np.where(speaking, voice ** 2, 0.0), np.ones(wl) / wl, "same") / np.maximum(np.convolve(speaking.astype(float), np.ones(wl) / wl, "same"), 1e-3))
    gain = np.clip((ref / np.maximum(loud, 1e-6)) ** 0.75, 10 ** (-3 / 20), 10 ** (9 / 20))
    ws = int(0.25 * SR)
    gain = np.convolve(gain, np.ones(ws) / ws, "same")
    vo = voice * gain
    vo *= 10 ** (-19.0 / 20) / (np.sqrt(np.mean(vo[speaking] ** 2)) + 1e-9)
    # ---- music and effects make room for her ----------------------------------------------------------------
    # While she speaks, everything above 200 Hz (where speech lives) steps far back; the bass below it only a little,
    # so the impacts keep their weight without covering the words.
    w2 = int(0.24 * SR)
    duck = np.minimum(1, np.convolve((env > 0.004).astype(float), np.ones(w2) / w2, "same") * 1.6)

    def make_room(x_):
        low = band(x_, 0, 200)
        return low * (1 - 0.45 * duck) + (x_ - low) * (1 - 0.88 * duck)

    mus = make_room(0.44 * music + 0.44 * mach * L) * gate
    fx = make_room(0.6 * room(sting, 0.22) + 0.42 * room(sfx, 0.15)) * gate
    # The limiter works on music and effects only. The narrator is added after it, untouched: a heavy bass hit can no
    # longer squeeze or distort her voice. The sum is then scaled as a whole (no clipping, no compression).
    CEIL = 0.42
    bed = CEIL * np.tanh((mus + fx) * 1.25 / CEIL)
    k_ = np.maximum(np.abs(mus + fx), 1e-9)
    g_ = np.abs(bed) / k_ / 1.25                                 # the same gain on both stems, so that they still add up to the bed
    mus, fx = mus * g_ * 1.25, fx * g_ * 1.25
    out = vo + bed
    scale = min(1.0, 0.95 / np.abs(out).max())
    out, mus, fx, vo = out * scale, mus * scale, fx * scale, vo * scale
    i1 = int(round(total_s * SR))
    fl = int(0.35 * SR)
    for x_ in (out, mus, fx, vo):
        x_[i1 - fl:i1] *= np.linspace(1, 0, fl)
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
    sb = lambda x_: band(x_, 300, 4000)                          # the speech band
    V, B, sp = sb(vo), sb(mus + fx), speaking[:len(vo)]
    print("speech band (300–4000 Hz), line by line:  voice dB | music+effects dB | margin")
    low_ = []
    for n, s in sc.items():
        for c_, (a_, b_) in s["voice"].items():
            i, j = int((s["from"] + a_) / FPS * SR), int((s["from"] + b_) / FPS * SR)
            q = sp[i:j]
            m_ = db(V[i:j][q]) - db(B[i:j][q])
            low_.append((m_, f"S{n} {c_}"))
            print(f"  S{n:02d} {c_:<6} {db(V[i:j][q]):6.1f} | {db(B[i:j][q]):6.1f} | {m_:5.1f}")
    print("smallest margins:", ", ".join(f"{k} {m:.1f} dB" for m, k in sorted(low_)[:5]))
    i, j = int(stop * SR), int(ct(8, "hit") * SR)
    print(f"  silence before the verdict: {stop:.2f}–{ct(8, 'hit'):.2f} s ({(j - i) / SR:.2f} s)  {db(out[i:j]):6.1f} dB")
    print(f"peak {np.abs(out).max():.2f}   total {tm['totalFrames']} frames = {total_s:.2f}s")


if __name__ == "__main__":
    build()
