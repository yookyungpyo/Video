#!/usr/bin/env python3
"""human-vs-ai — narration timing, music, effects, subtitles and the final mix.
Music and effects are synthesized here (no samples, no outside music — nothing to license). The narration is one
ElevenLabs take; it decides the timing of the whole film.

Run from human-vs-ai/:   python scripts/build_audio.py        (Python 3 + numpy; ffmpeg comes with Remotion)

Reads   src/data/script.json               scenes, subtitle lines (= the narration), pauses, lead / tail
        audio/narration/take-<x>.mp3       the take named in script.json ("take") and words-<x>.json, its word timestamps
Writes  src/data/timing.json               the schedule in frames (scenes, cues, spoken lines) — generated, not edited
        audio/narration/clip-XX.wav        the take cut into clips — only in the middle of real silences, nothing trimmed
        audio/narration.m4a · bgm.m4a · sfx.m4a   stems;  audio/sfx/*.wav  single effects
        public/audio/track.mp4             the finished mix, exactly as long as the film
        subtitles.srt · script.txt

The score — a minimal piano over an ambient pad, one chord per scene. It grows from scene to scene (more notes, a
higher register, a brighter pad), drops to almost nothing for the question of scene 8 and the silence after it, and
ends on a warm C major chord when the narrator says "차이야". Each key word gets one soft bell; the heart of scene 5 beats.
Quiet lines of the narrator are brought up by a slow leveller; while he speaks, music and effects step back; the
limiter works on music and effects only.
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
    strip = lambda s: s.replace("{", "").replace("}", "")
    out = []
    for s in tm["scenes"]:
        a, b = s["from"] + min(v[0] for v in s["voice"].values()), s["to"]
        out.append(f"{s['n']}\n{ts(a)} --> {ts(b)}\n{strip(' '.join(l['text'] for l in s['lines']))}\n")
    with open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(out))
    with open(os.path.join(ROOT, "script.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(f"{s['n']:02d}  {strip(' '.join(l['text'] for l in s['lines']))}" for s in tm["scenes"]) + "\n")


def build():
    tm, voice = plan()
    srt(tm)
    total_s = tm["totalFrames"] / FPS
    N = int(round(total_s * SR)) + 900
    T = np.arange(N) / SR
    rng = np.random.default_rng(909)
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
    def piano(m, d=3.2, vel=1.0):                            # a soft felt piano
        t = tt(d)
        f = hz(m)
        k = 1 + max(0, m - 60) / 40                           # higher notes die sooner
        x = sum(np.sin(2 * np.pi * f * h * (1 + 0.0003 * h * h) * t) * np.exp(-(0.9 + 0.5 * h) * k * t) / h ** (1.5 - 0.25 * vel) for h in range(1, 9))
        ham = band(noise(0.04), 600, 3500)[: int(0.04 * SR)] * np.linspace(1, 0, int(0.04 * SR)) ** 2
        x[: len(ham)] += 0.12 * vel * ham
        return x * np.minimum(1, t / 0.006) * np.clip((d - t) / 0.3, 0, 1) * vel / 1.7

    def pad(notes, d, bright=0.5):                           # the ambient synth: slow, wide, breathing
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.005, 0.0, 0.006):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + m * h + det * 900) / h ** (2.5 - 0.8 * bright) for h in (1, 2, 3, 4, 5))
        a_ = min(1.2, 0.4 * d)
        env = np.minimum(1, t / a_) * np.clip((d - t) / a_, 0, 1)
        return band(out / (3.4 * len(notes)) * env * (0.9 + 0.1 * np.sin(2 * np.pi * 0.23 * t)), 140, 1800 + 3200 * bright)

    def bell(m, d=2.2):                                      # one soft bell for a key word
        t = tt(d)
        f = hz(m)
        return sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-(1.4 + 1.1 * r) * t) for r, a in ((1, 1.0), (2.0, 0.35), (3.01, 0.18), (4.2, 0.08))) * np.minimum(1, t / 0.004) / 1.5

    def thump():                                             # a heartbeat
        t = tt(0.3)
        f = 52 + 50 * np.exp(-30 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)) * np.exp(-13 * t) * np.minimum(1, t / 0.004)

    def air(d=0.5, lo=400, hi=5000):                         # a breath of air for a transition
        t = tt(d)
        return band(noise(d), lo, hi)[: len(t)] * np.sin(np.pi * t / d) ** 2.4

    FX = {"bell": bell(84), "heartbeat": thump(), "air": air()}

    # ---- the score ------------------------------------------------------------------------------------------
    # one chord per scene: (bass, chord tones, how much — notes, register, pad brightness)
    CH = {1: (45, (57, 60, 64, 71), 0.30), 2: (41, (57, 60, 65, 67), 0.42), 3: (48, (55, 60, 64, 67), 0.52), 4: (43, (55, 59, 62, 67), 0.62),
          5: (45, (57, 60, 64, 69), 0.72), 6: (41, (57, 60, 65, 72), 0.85), 7: (43, (59, 62, 67, 74), 1.0), 8: (45, (57, 64), 0.15), 9: (36, (55, 60, 64, 67, 72), 0.8)}
    pn, pd = np.zeros(N), np.zeros(N)
    STEP = 0.42
    for n in sc:
        bass, tones, lv = CH[n]
        a, b = t0(n), t1(n)
        if n == 9:
            continue
        add(pd, a - 0.3, pad((bass + 12,) + tones[:3], b - a + 0.9, lv), 0.5 + 0.5 * lv)
        if n == 8:                                           # the question: one quiet note, then nothing
            add(pn, a + 0.1, piano(76, 3.0, 0.5), 0.5)
            continue
        add(pn, a, piano(bass, 3.5, 0.6 + 0.4 * lv), 0.9)
        if lv > 0.8:
            add(pn, a, piano(bass - 12, 3.5, 0.8), 0.6)
        seq = tones if lv < 0.5 else tones + (tones[1] + 12, tones[2] + 12) if lv < 0.8 else tones + (tones[1] + 12, tones[2] + 12, tones[3] + 12, tones[2] + 12)
        step = STEP * 2 if lv < 0.35 else STEP
        k, t_ = 0, a + (STEP if lv >= 0.35 else STEP * 2)
        while t_ < b - 0.15:
            add(pn, t_, piano(seq[k % len(seq)], 2.6, 0.45 + 0.45 * lv), 0.55 + 0.35 * lv)
            if lv >= 1.0 and k % 2 == 0:
                add(pn, t_, piano(seq[k % len(seq)] + 12, 2.2, 0.5), 0.2)
            k += 1
            t_ += step
    # scene 9: a single leading note, then — on "차이야" — the warm chord, rolled, and a last high note
    add(pn, t0(9) + 0.15, piano(67, 3.0, 0.55), 0.6)
    kc = ct(9, "key")
    for i, m in enumerate((36, 48, 55, 60, 64, 67, 72)):
        add(pn, kc + 0.045 * i, piano(m, 6.0, 0.85), 0.8)
    add(pn, kc + 1.25, piano(76, 4.5, 0.6), 0.55)
    add(pn, kc + 2.1, piano(79, 4.0, 0.5), 0.45)
    add(pd, kc - 0.2, pad((48, 55, 60, 64, 67), total_s - kc + 0.6, 0.7), 0.9)
    # level of the music: grows gently, far down for scene 8, almost nothing in the silence after the question
    q_end = vend(8)
    L = lane([(0, 0.85), (t0(7), 0.9), (t1(7) - 0.25, 0.9), (t0(8) + 0.2, 0.32), (q_end, 0.3), (q_end + 0.35, 0.04), (t1(8) - 0.05, 0.04), (t0(9) + 0.1, 0.7), (kc, 1.0), (total_s + 1, 1.0)])
    music = (0.85 * room(pn, 0.3) + 0.55 * room(pd, 0.35)) * L

    # ---- effects ----------------------------------------------------------------------------------------------
    sfx = np.zeros(N)
    for n in sc:
        if n > 1 and sc[n]["enter"] not in ("match",):
            add(sfx, t0(n) - 0.22, air(0.5, 500 if sc[n]["enter"] != "light" else 1500, 4500 if sc[n]["enter"] != "light" else 9000), 0.3 if n != 8 else 0.18)
        if "key" in sc[n]["cues"] and n != 9:
            add(sfx, ct(n, "key"), bell(CH[n][1][-1] + 12), 0.5)
            add(sfx, ct(n, "key"), bell(CH[n][1][1] + 12, 1.6), 0.25)
    for k in range(3):                                       # scene 5: the heart — two beats, again and again (the picture pulses with them)
        tb = ct(5, "key") + k * 0.8
        if tb + 0.3 < t1(5):
            add(sfx, tb, thump(), 0.9)
            add(sfx, tb + 5 / FPS, thump(), 0.6)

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
    scale = 0.93 / np.abs(out).max()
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
    i, j = int((q_end + 0.4) * SR), int(t1(8) * SR)
    print(f"  silence after the question: {q_end + 0.4:.2f}–{t1(8):.2f} s  {db(out[i:j]):.1f} dB")
    print(f"peak {np.abs(out).max():.2f}   total {tm['totalFrames']} frames = {total_s:.2f}s   last sentence stays {total_s - kc:.2f}s")


if __name__ == "__main__":
    build()
