#!/usr/bin/env python3
"""보상이 정확하지 않으면 조직은 무너진다 — scene timing from the real narration, narration cues, music + effects, final track.

Run from reward-system/:   python scripts/build_audio.py      (or: npm run audio)
Needs: Python 3 + numpy + Pillow. ffmpeg comes from Remotion's compositor package (node_modules).

Reads   src/data/script.json                    scenes, subtitle chunks, target windows (0–5 s, 5–10 s …)
        audio/narration/scene-0X.wav|mp3|m4a    narration per scene (made by scripts/split_take.py)
        audio/custom-music.mp3|wav|m4a          OPTIONAL licensed music file — used instead of the built-in music
Writes  src/data/timing.json                    frame timings + per-chunk font size (do not edit by hand)
        public/audio/track.mp4                  final mix (AAC stereo 48 kHz)
        audio/narration.m4a, bgm.m4a, sfx.m4a    the three stems of that mix; audio/sfx/*.wav every effect on its own
        subtitles.srt, narration_script.txt     the subtitles / the narration with its real timing
        output/timing-report.txt

Timing: the windows in script.json are only targets — the narration decides. A voiced scene lasts
lead + its take + tail (a scene may ask for a longer "tail"; the last scene holds tailHold seconds after the
final word). The audio is never sped up or cut and no line is dropped: the film gets as long as the voice needs,
and the overflow is reported.
Without narration files the scenes keep their windows and the subtitles are spread by syllable count, so a
silent, subtitle-led preview still renders; timing.json then says voiced = [] and the film is NOT final.
Music: script.json "music" = "auto" (file if present, else the built-in music), "file", "synth" or "none".
The built-in music and all effects are synthesized by this script — original, no samples.
"""
import glob
import itertools
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import wave

import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIPT = os.path.join(ROOT, "src", "data", "script.json")
TIMING = os.path.join(ROOT, "src", "data", "timing.json")
NARR = os.path.join(ROOT, "audio", "narration")
STEMS = os.path.join(ROOT, "audio")
PUB_AUDIO = os.path.join(ROOT, "public", "audio")
OUT = os.path.join(ROOT, "output")
SR = 44100
FPS = 30
SUB_MAX_W = 760      # px of a subtitle line (safe width is 840; emphasised words are drawn larger)
SUB_SIZE = (54, 42)  # preferred and smallest subtitle font size


def find_ffmpeg():
    for pat in ("ffmpeg", "ffmpeg.exe"):
        for h in sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", pat))):
            try:
                subprocess.run([h, "-version"], capture_output=True, check=True)
                return h
            except (OSError, subprocess.CalledProcessError):
                continue
    return shutil.which("ffmpeg") or sys.exit("ffmpeg not found (run npm install)")


FFMPEG = find_ffmpeg()


def decode(path):
    with tempfile.TemporaryDirectory() as td:
        out = os.path.join(td, "a.wav")
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", path, "-ac", "1", "-ar", str(SR), "-c:a", "pcm_s16le", out], check=True)
        with wave.open(out) as w:
            return np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(float) / 32768


def encode(x, path):
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        with wave.open(w, "w") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(SR)
            wf.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
        subprocess.run([FFMPEG, "-loglevel", "error", "-y", "-i", w, "-af", "pan=stereo|c0=c0|c1=c0",
                        "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-f", "mp4", path], check=True)   # -f: this ffmpeg build does not know ".m4a"


def syllables(t):
    return len(re.findall(r"[가-힣]", t)) + len(re.findall(r"[A-Za-z]", t)) * 0.7 + len(re.findall(r"[0-9]", t)) * 1.2


def unmark(t):
    """remove the caption markup: {word}, {-word} (negative), {+word} (positive)"""
    return re.sub(r"\{[+-]?", "", t).replace("}", "")


def plain(t):
    return unmark(t).replace("\n", " ")


def silent_runs(x, thr=0.012, min_len=0.08):
    hop, win = int(0.01 * SR), int(0.02 * SR)
    q = np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))[::hop] < thr
    runs, i = [], 0
    while i < len(q):
        if q[i]:
            j = i
            while j < len(q) and q[j]:
                j += 1
            if (j - i) * 0.01 >= min_len:
                runs.append((i * 0.01, j * 0.01))
            i = j
        else:
            i += 1
    return runs


def fit(a, b, cand, weights, bonus=1.5):
    k = len(weights)
    if k == 1:
        return []
    if len(cand) < k - 1:
        return None
    best, best_score = None, -1e18
    for combo in itertools.combinations(cand, k - 1):
        edges = [a] + [v for r in combo for v in r] + [b]
        durs = [edges[2 * i + 1] - edges[2 * i] for i in range(k)]
        exp = [sum(durs) * w / sum(weights) for w in weights]
        score = -sum((d - e) ** 2 / e for d, e in zip(durs, exp)) + bonus * sum(r[1] - r[0] for r in combo)
        if score > best_score:
            best, best_score = combo, score
    return list(best)


def measure_factory():
    """Width of a text line in px for Pretendard Bold (for the auto font size)."""
    try:
        from PIL import ImageFont
        path = os.path.join(ROOT, "node_modules", "pretendard", "dist", "public", "static", "Pretendard-Bold.otf")
        cache = {}

        def width(text, size):
            if size not in cache:
                cache[size] = ImageFont.truetype(path, size)
            return cache[size].getlength(text) - 1.2 * len(text)  # CSS letter-spacing -1.2px
        return width
    except Exception:  # Pillow/font missing: rough estimate (Hangul ≈ 0.93 em)
        return lambda text, size: sum(0.93 if re.match(r"[가-힣]", ch) else 0.5 for ch in text) * size


def main():
    sc = json.load(open(SCRIPT, encoding="utf-8"))
    width = measure_factory()
    report, layout, plan = [], [], []
    rate = sc["readingRate"]
    natural_total = 0.0
    LEAD, TAIL = 0.13, 0.3   # voiced scene: silence before the first word / after the last one (minimum)

    # pass 1 — what each scene needs
    info = []
    for s in sc["scenes"]:
        win = s["window"][1] - s["window"][0]
        w = [syllables(plain(c.get("read", c["text"]))) for c in s["chunks"]]
        est = sum(w) / rate + 0.45 * (len(w) - 1) + 0.6
        natural_total += est
        f = next((p for p in (os.path.join(NARR, f"scene-{s['n']:02d}.{e}") for e in ("mp3", "wav", "m4a")) if os.path.exists(p)), None)
        it = {"s": s, "win": win, "w": w, "est": est, "f": f, "need": 0.0}
        if f:
            x = decode(f)
            runs = silent_runs(x)
            lead_s = runs[0][1] if runs and runs[0][0] == 0 else 0.0
            tail_s = runs[-1][0] if runs and runs[-1][1] >= len(x) / SR - 0.02 else len(x) / SR
            inner = [r for r in runs if r[0] > lead_s + 0.05 and r[1] < tail_s - 0.05]
            # candidates = the take's real pauses + "virtual" boundaries at the syllable-proportional positions, so a
            # chunk boundary the speaker did not pause at still lands in a sensible place (real pauses win when they fit)
            virt = [(lead_s + (tail_s - lead_s) * sum(w[: i + 1]) / sum(w),) * 2 for i in range(len(w) - 1)]
            virt = [v for v in virt if all(not (r[0] - 0.12 <= v[0] <= r[1] + 0.12) for r in inner)]
            sp = fit(lead_s, tail_s, sorted(inner + virt), w, bonus=6.0)
            vd = tail_s - lead_s
            last = s is sc["scenes"][-1]
            it.update(vd=vd, seg=x[int(lead_s * SR): int(tail_s * SR)], need=s.get("lead", LEAD) + vd + (sc.get("tailHold", 1.0) if last else s.get("tail", TAIL)), lead=s.get("lead", LEAD),
                      splits=[r[1] - lead_s for r in sp] if sp is not None else [vd * sum(w[: i + 1]) / sum(w) for i in range(len(w) - 1)])
        info.append(it)

    # pass 2 — scene lengths: keep the brief's windows; a scene whose take is longer grows, and the time is
    # taken back from scenes that have spare silence, so the total stays at the target when the voice allows it
    durs = [max(it["win"], it["need"]) for it in info]
    target_s = sc["targetFrames"] / FPS
    excess = sum(durs) - target_s
    if excess > 0:
        slack = [d - it["need"] if it["f"] else 0.0 for d, it in zip(durs, info)]
        if sum(slack) > 0:
            k = min(1.0, excess / sum(slack))
            durs = [d - sl * k for d, sl in zip(durs, slack)]

    t = 0.0
    for it, dur in zip(info, durs):
        s, win, w = it["s"], it["win"], it["w"]
        if it["f"]:
            starts = [t + it["lead"]] + [t + it["lead"] + v for v in it["splits"]]
            plan.append((t + it["lead"], it["seg"]))
            report.append(f"S{s['n']:02d} voice {it['vd']:5.2f}s → scene {dur:5.2f}s (window {win}s){'  OVER by %.2fs' % (dur - win) if dur > win + 0.01 else ''}")
        else:
            lead = 0.3 if s["n"] == 1 else 0.12
            usable = dur - lead - 0.1
            wt = [v + 4 for v in w]  # +4: short chunks ("보다,") still get a readable moment
            starts = [t + lead + usable * sum(wt[:i]) / sum(wt) for i in range(len(wt))]
            report.append(f"S{s['n']:02d} no voice — window {win}s, natural reading ≈ {it['est']:4.1f}s ({'+%.1fs' % (it['est'] - win) if it['est'] > win else 'fits'})")
        ends = starts[1:] + [t + dur]
        chunks = []
        for c, st, en in zip(s["chunks"], starts, ends):
            lines = unmark(c["text"]).split("\n")
            size = SUB_SIZE[0]
            while size > SUB_SIZE[1] and max(width(l, size) for l in lines) > SUB_MAX_W:
                size -= 1
            if sc.get("subtitles", True) and max(width(l, size) for l in lines) > SUB_MAX_W:
                print(f"! S{s['n']:02d} subtitle too wide even at {size}px: {plain(c['text'])}")
            chunks.append({"start": round(st * FPS), "end": round(en * FPS), "text": c["text"], "quote": bool(c.get("quote")),
                           "rhythm": bool(c.get("rhythm")), "center": bool(c.get("center")),
                           "fontSize": size, "lines": len(lines)})
        layout.append({"n": s["n"], "from": round(t * FPS), "to": round((t + dur) * FPS), "voice": bool(it["f"]),
                       "voiceEnd": round((t + it["lead"] + it["vd"]) * FPS) if it["f"] else round((t + dur) * FPS), "chunks": chunks})
        t += dur

    total_f = round(t * FPS)
    if plan and total_f < sc["targetFrames"]:  # voiced and shorter than the target: hold the last scene
        layout[-1]["to"] = sc["targetFrames"]
        total_f = sc["targetFrames"]
    overflow = total_f / FPS - sc["targetFrames"] / FPS
    timing = {"fps": FPS, "totalFrames": total_f, "targetFrames": sc["targetFrames"],
              "voiced": [s["n"] for s in layout if s["voice"]],
              "naturalNarrationSeconds": round(natural_total, 1), "overflowSeconds": round(max(0, overflow), 2), "scenes": layout}
    json.dump(timing, open(TIMING, "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # ---- audio ----
    N = int(total_f / FPS * SR) + 1
    voice = np.zeros(N)
    for t0, seg in plan:
        seg = seg.copy()
        fl = int(0.012 * SR)
        seg[:fl] *= np.linspace(0, 1, fl)
        seg[-fl:] *= np.linspace(1, 0, fl)
        i0 = int(t0 * SR)
        voice[i0: i0 + len(seg)] += seg[: N - i0]
    bed, sfx, samples = build_music(N, total_f / FPS, layout)
    mode = sc.get("music", "auto")
    mfile = next((p for p in (os.path.join(ROOT, "audio", f"custom-music.{e}") for e in ("mp3", "wav", "m4a")) if os.path.exists(p)), None)
    if mode == "none" or (mode == "file" and not mfile):
        bed[:] = 0
        music_src = "none"
    elif mfile and mode in ("auto", "file"):
        m = decode(mfile)
        reps = int(np.ceil(N / len(m)))
        bed = np.tile(m, reps)[:N]
        bed[: int(0.5 * SR)] *= np.linspace(0, 1, int(0.5 * SR))
        bed /= np.max(np.abs(bed)) + 1e-9
        music_src = os.path.relpath(mfile, ROOT)
    else:
        music_src = "built-in synthesized bed"
    win = int(0.05 * SR)
    env = np.sqrt(np.convolve(voice ** 2, np.ones(win) / win, "same"))
    env = np.convolve(np.minimum(1, env / 0.04), np.ones(int(0.3 * SR)) / int(0.3 * SR), "same")
    bed_gain = 0.17 if plan else 0.6
    stem_bed, stem_sfx = bed.copy(), sfx.copy()   # under narration the music stays well below the voice (and is ducked further while it speaks)
    mix = 1.0 * voice + bed_gain * bed * (1 - 0.6 * env) + (0.36 if plan else 1.0) * sfx * (1 - 0.35 * env)
    # how far the music and effects sit under the voice, in the band a phone speaker plays (> 150 Hz)
    def phone(x):
        X = np.fft.rfft(x)
        X[np.fft.rfftfreq(len(x), 1 / SR) < 150] = 0
        return np.fft.irfft(X, len(x))
    lv = lambda x: 10 * np.log10(np.mean(x ** 2) + 1e-12)
    pv, pr = phone(voice), phone(mix - voice)
    print("levels (> 150 Hz, dB):  voice | music+effects under the voice | music+effects in the gaps")
    for s in layout:
        a0, b0, f0, f1 = (int(s[k] * SR / FPS) for k in ("chunks", "voiceEnd", "from", "to")) if False else (int(s["chunks"][0]["start"] * SR / FPS), int(s["voiceEnd"] * SR / FPS), int(s["from"] * SR / FPS), int(s["to"] * SR / FPS))
        print(f"  S{s['n']:02d}  {lv(pv[a0:b0]):6.1f} | {lv(pr[a0:b0]):6.1f} | {lv(np.concatenate([pr[f0:a0], pr[b0:f1]])):6.1f}")
    mix /= np.max(np.abs(mix)) + 1e-9
    mix *= 0.89
    fl = int(0.9 * SR)
    mix[-fl:] *= np.linspace(1, 0, fl) ** 1.3
    os.makedirs(PUB_AUDIO, exist_ok=True)
    encode(mix, os.path.join(PUB_AUDIO, "track.mp4"))

    # ---- stems (what the mix is made of) ----
    def wav(x, path, peak=None):
        x = np.asarray(x, dtype=np.float64)
        if peak:
            x = x / (np.max(np.abs(x)) + 1e-9) * peak
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with wave.open(path, "w") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())
    norm = lambda x: x / (np.max(np.abs(x)) + 1e-9) * 0.8
    encode(voice, os.path.join(STEMS, "narration.m4a"))
    if music_src != "none":
        encode(norm(stem_bed), os.path.join(STEMS, "bgm.m4a"))
    encode(norm(stem_sfx), os.path.join(STEMS, "sfx.m4a"))
    for name, sig in samples.items():
        wav(sig, os.path.join(STEMS, "sfx", name + ".wav"), 0.8)

    # ---- srt + report ----
    def ts(fr):
        ms = int(round(fr / FPS * 1000))
        return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"
    os.makedirs(OUT, exist_ok=True)
    cues = [c for s in layout for c in s["chunks"]]
    srt = "\n".join(f"{i + 1}\n{ts(c['start'])} --> {ts(c['end'])}\n{unmark(c['text']).strip()}\n" for i, c in enumerate(cues))
    # subtitle cues end when the words end (not when the next cue starts) for the last chunk of each scene
    cues = []
    for s in layout:
        for i, c in enumerate(s["chunks"]):
            cues.append({**c, "end": min(c["end"], s["voiceEnd"] + 8) if i == len(s["chunks"]) - 1 else c["end"]})
    srt = "\n".join(f"{i + 1}\n{ts(c['start'])} --> {ts(c['end'])}\n{unmark(c['text']).strip()}\n" for i, c in enumerate(cues))
    open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8").write(srt)
    ns = [sc["title"] + " — 내레이션 스크립트", "",
          f"총 길이 {total_f / FPS:.2f}초 ({total_f}프레임, {FPS}fps)", sc.get("voiceNote", ""), ""]
    for s_, l in zip(sc["scenes"], layout):
        ns.append(f"[SCENE {s_['n']:02d}] {s_['title']}   {l['from'] / FPS:5.2f}s – {l['to'] / FPS:5.2f}s" + ("" if l["voice"] else "   (음성 없음 · 예상 타이밍)"))
        for c in l["chunks"]:
            ns.append(f"  {c['start'] / FPS:6.2f}s  " + plain(c["text"]))
        ns.append("")
    if not plan:
        ns.insert(3, "※ 음성 파일이 없어 임시 타이밍입니다. 최종 음성 싱크 미완료.")
    open(os.path.join(ROOT, "narration_script.txt"), "w", encoding="utf-8").write("\n".join(ns))
    head = [f"total {total_f} frames = {total_f / FPS:.2f}s (target {sc['targetFrames']} = {sc['targetFrames'] / FPS:.0f}s)",
            f"narration files: {timing['voiced'] or 'none'}   music: {music_src}",
            f"script read at a natural pace (~{rate} syllables/s): ≈ {natural_total:.1f}s → "
            + (f"{natural_total - sc['targetFrames'] / FPS:.1f}s more than the target" if natural_total > sc["targetFrames"] / FPS else "fits the target")]
    if overflow > 0.01:
        head.append(f"! video is {overflow:.2f}s longer than the {sc['targetFrames'] / FPS:.0f}s target because of the narration length (audio not sped up)")
    txt = "\n".join(head + [""] + report)
    open(os.path.join(OUT, "timing-report.txt"), "w", encoding="utf-8").write(txt + "\n")
    print(txt)


# ------------------------------------------------------------------ music + effects (self-synthesized) ----
def build_music(N, total_s, layout):
    """A 1930s cartoon soundtrack, generated here — no samples, no outside music.
    music    an upright-piano rag played through a "gramophone" (band-limited, a little crackle):
             S1–S5 bright and quick · it stops dead when the second, identical reward appears · S6 it comes back and
             winds down (tempo and pitch fall together, like a record slowing) · S7–S8 the same stride in minor,
             slow, with an uneasy tremolo growing under it · S9 only the bass · S10 a low drone and a rumble that
             builds to the collapse — then nothing
    effects  typewriter, clock, scale clang, whistle, heavy steps / light steps, reward bells, slide whistle,
             conveyor, the boss's brass "wah-wah", buzzer / bell, cracks, the collapse
    Returns (bed, effects, {name: sample}); the samples are also written to audio/sfx/ one by one."""
    T = np.arange(N) / SR
    rng = np.random.default_rng(1933)
    music = np.zeros(N)
    low = np.zeros(N)
    sfx = np.zeros(N)
    cut = {s["n"]: s["from"] / FPS for s in layout}
    end = {s["n"]: s["to"] / FPS for s in layout}
    chunk = {s["n"]: [c["start"] / FPS for c in s["chunks"]] for s in layout}

    def tt(d):
        return np.arange(int(d * SR)) / SR

    def add(buf, t0, sig, g=1.0):
        i0 = int(t0 * SR)
        if i0 < 0:
            sig, i0 = sig[-i0:], 0
        if i0 < len(buf):
            i1 = min(len(buf), i0 + len(sig))
            buf[i0:i1] += g * sig[: i1 - i0]

    def noise(d, k):
        n = np.convolve(rng.uniform(-1, 1, max(2, int(d * SR))), np.ones(k) / k, "same")
        return n / (np.abs(n).max() + 1e-9)

    def band(x, lo, hi):
        X = np.fft.rfft(x)
        f = np.fft.rfftfreq(len(x), 1 / SR)
        X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
        return np.fft.irfft(X, len(x))

    hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)

    # ---- instruments ---------------------------------------------------------------------------------------
    def piano(m, d, vel=1.0):                              # slightly out-of-tune upright
        t = tt(d + 0.3)
        f = hz(m)
        out = np.zeros(len(t))
        for det in (-0.0035, 0.0045):
            for h, a in enumerate((1, 0.55, 0.3, 0.18, 0.1, 0.06), 1):
                out += a * np.sin(2 * np.pi * f * h * (1 + det) * t + h) * np.exp(-(2.0 + 1.2 * h) * t)
        out = out / 2.6 + 0.25 * noise(d + 0.3, 5)[: len(t)] * np.exp(-90 * t)
        return vel * out * np.minimum(1, t / 0.003) * np.clip((d + 0.3 - t) / 0.1, 0, 1)

    def rag(dur, bpm, minor=False, transpose=0, voices=("bass", "chord", "melody"), bar0=0):
        """stride left hand (bass – chord – bass – chord) and a 3+3+2 right hand over an eight-bar turn"""
        out = np.zeros(int(dur * SR) + SR)
        e = 30.0 / bpm                                      # an eighth note
        third = 3 if minor else 4
        prog = [(48, third), (48, third), (43, 4), (43, 4), (48, third), (41, third), (43, 4), (48, third)]
        seven = {2, 3, 6}
        k = 0
        while k * 8 * e < dur:
            root, th = prog[(k + bar0) % 8]
            root += transpose
            tones = [0, th, 10 if (k + bar0) % 8 in seven else 7]
            t0 = k * 8 * e
            if "bass" in voices:
                add(out, t0, piano(root - 12, 2 * e, 0.9))
                add(out, t0 + 4 * e, piano(root - 12 + 7 if root - 5 < 36 else root - 17, 2 * e, 0.8))
            if "chord" in voices:
                for i in (2, 6):
                    for tn in tones:
                        add(out, t0 + i * e, piano(root + 12 + tn, 1.2 * e, 0.42))
            if "melody" in voices:
                up = [0, 1, 2, 3, 2, 1, 2, 0] if (k + bar0) % 2 == 0 else [2, 3, 2, 1, 0, 1, 2, 3]
                for j, i in enumerate((0, 2, 3, 5, 6, 7)):
                    a = up[j]
                    add(out, t0 + i * e, piano(root + 24 + (tones[a] if a < 3 else 12 + tones[0]), 1.4 * e, 0.6 if i in (0, 3, 6) else 0.42))
            k += 1
        return out[: int(dur * SR)]

    def bell(m, d=0.9, bright=1.0):
        t = tt(d)
        f = hz(m)
        return (np.sin(2 * np.pi * f * t) + 0.5 * bright * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-6 * t) + 0.3 * bright * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-10 * t)) * np.exp(-5 * t) * np.minimum(1, t / 0.002)

    def boom(d=1.2, f0=95, f1=45, decay=4.0):
        t = tt(d)
        f = f1 + (f0 - f1) * np.exp(-9 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.5 * np.sin(2 * ph) * np.exp(-5 * t) + 0.45 * np.sin(3.9 * ph) * np.exp(-8 * t)) * np.exp(-decay * t) * np.minimum(1, t / 0.004) + 0.5 * noise(d, 25) * np.exp(-18 * t)

    def key():                                             # one typewriter key
        d = 0.05
        t = tt(d)
        return (noise(d, 2) - noise(d, 9)) * np.exp(-110 * t) + 0.5 * np.sin(2 * np.pi * rng.uniform(1700, 2300) * t) * np.exp(-140 * t)

    def tick(f):
        t = tt(0.04)
        return np.sin(2 * np.pi * f * t) * np.exp(-120 * t) + 0.3 * noise(0.04, 2) * np.exp(-200 * t)

    def clang(f=310.0, d=1.1):
        t = tt(d)
        s = sum(np.sin(2 * np.pi * f * r * t + i) * np.exp(-(3.5 + 2.2 * i) * t) / (i + 1) for i, r in enumerate((1.0, 2.32, 3.9, 5.83, 8.1)))
        return s * np.minimum(1, t / 0.002) + 0.6 * (noise(d, 3) - noise(d, 12)) * np.exp(-45 * t)

    def creak(d=0.9):
        t = tt(d)
        f = 520 + 160 * np.sin(2 * np.pi * 1.6 * t) + 30 * np.sin(2 * np.pi * 23 * t)
        return np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.25 * np.sin(np.pi * t / d) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 31 * t))

    def whistle(notes, step=0.2):
        d = step * len(notes) + 0.15
        t = tt(d)
        f = np.zeros(len(t))
        for i, m in enumerate(notes):
            f[int(i * step * SR):] = hz(m)
        f = np.convolve(f, np.ones(900) / 900, "same") * (1 + 0.012 * np.sin(2 * np.pi * 5.5 * t))
        gate = np.clip(np.minimum((t % step) / 0.02, (step - (t % step)) / 0.05), 0, 1)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.12 * band(noise(d, 2), 900, 4000)[: len(t)]) * gate * np.clip((d - t) / 0.1, 0, 1)

    def slide(f0, f1, d):
        t = tt(d)
        f = f0 * (f1 / f0) ** (t / d) * (1 + 0.02 * np.sin(2 * np.pi * 6 * t))
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * np.minimum(1, t / d)) ** 0.5

    def step_tap(f):
        t = tt(0.07)
        return np.sin(2 * np.pi * f * t) * np.exp(-70 * t) + 0.3 * noise(0.07, 3) * np.exp(-120 * t)

    def clank():
        d = 0.16
        t = tt(d)
        return (noise(d, 6) - noise(d, 30)) * np.exp(-34 * t) + 0.7 * np.sin(2 * np.pi * (190 - 60 * t / d) * t) * np.exp(-24 * t)

    def wah(f=147.0, d=0.2):                               # muted brass, one syllable
        t = tt(d)
        saw = 2 * ((f * (1 + 0.02 * np.sin(2 * np.pi * 7 * t)) * t) % 1) - 1
        form = 500 + 900 * np.sin(np.pi * t / d)
        out = np.zeros(len(t))
        y1 = y2 = 0.0
        # a moving resonance (two-pole), sample by sample — short, so the loop is cheap
        for i in range(len(t)):
            w = 2 * np.pi * form[i] / SR
            r = 0.985
            y = saw[i] + 2 * r * np.cos(w) * y1 - r * r * y2
            y2, y1 = y1, y
            out[i] = y
        out /= np.abs(out).max() + 1e-9
        return out * np.sin(np.pi * t / d) ** 0.7

    def buzzer(d=0.3):
        t = tt(d)
        return (np.sign(np.sin(2 * np.pi * 155 * t)) + np.sign(np.sin(2 * np.pi * 233 * t))) * 0.5 * np.clip(np.minimum(t / 0.005, (d - t) / 0.03), 0, 1)

    def whoosh(d=0.4, k=22):
        t = tt(d)
        return (noise(d, k) - 0.6 * noise(d, k * 5)) * np.sin(np.pi * t / d) ** 2.2

    def collapse(d=1.5):                                   # short: it has to be over before the last sentence
        t = tt(d)
        body = band(noise(d, 2), 60, 900)[: len(t)] * np.exp(-4.5 * t)
        body *= 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 9 * t + 3 * np.sin(2 * np.pi * 1.3 * t)))
        out = body / (np.abs(body).max() + 1e-9) + 0.9 * boom(d, 80, 30, 4.5)[: len(t)]
        for _ in range(26):                                # falling masonry
            t0 = rng.uniform(0.03, 0.55)
            add(out, t0, boom(0.3, rng.uniform(140, 320), 70, 16) * rng.uniform(0.15, 0.4))
        return out * np.minimum(1, t / 0.004) * np.clip((d - t) / 0.4, 0, 1)

    def crack():
        d = 0.18
        t = tt(d)
        return (noise(d, 2) - noise(d, 8)) * np.exp(-40 * t) + 0.5 * np.sin(2 * np.pi * 240 * t) * np.exp(-30 * t)

    S = {"typewriter_key": key(), "clock_tick": tick(2200), "scale_clang": clang(), "scale_creak": creak(), "whistle": whistle([84, 88, 91, 88, 86, 84]),
         "heavy_step": boom(0.9, 110, 48, 6.0), "light_step": step_tap(1300), "reward_bell": np.resize(np.concatenate([np.zeros(int(0.09 * SR)), 0.7 * bell(96, 0.8), np.zeros(SR)]), len(bell(91))) + bell(91),
         "slide_whistle_down": slide(1150, 330, 0.75), "conveyor_clank": clank(), "boss_wah": wah(), "buzzer_wrong": buzzer(), "bell_right": bell(88, 1.0) + bell(93, 1.0),
         "impact": boom(), "whoosh": whoosh(), "crack": crack(), "collapse": collapse()}

    # ---- cue points (the picture uses the same ones — src/config/cues.ts) --------------------------------
    stop5 = chunk[5][2] - 0.5                               # the second, identical reward: the music stops
    drop6 = chunk[6][1] + 4 / FPS                           # "어리석은 사람이 된다" falls
    slam7 = chunk[7][1] + 14 / FPS                          # "무엇에 보상하는지"
    stamp9 = chunk[9][0] + 33 / FPS                         # ✕ on "똑같이"
    check9 = chunk[9][1] + 9 / FPS
    fall10 = chunk[10][2]                                   # "결국," — the building goes

    # ---- music ----------------------------------------------------------------------------------------------
    BPM = 112
    a = rag(stop5, BPM)
    a *= np.clip((stop5 - np.arange(len(a)) / SR) / 0.03, 0, 1)                    # cut, not fade
    add(music, 0.0, a)
    d6 = end[6] - cut[6]                                                             # the record winds down
    src = rag(d6 + 1, BPM, bar0=4)
    rate = 1.0 - 0.42 * (np.arange(int(d6 * SR)) / (d6 * SR)) ** 1.3
    pos = np.cumsum(rate)
    wound = np.interp(pos, np.arange(len(src)), src) * np.clip(np.arange(len(pos)) / (0.25 * SR), 0, 1)
    wound *= np.clip((d6 - np.arange(len(pos)) / SR) / 0.15, 0, 1)
    add(music, cut[6], wound, 0.9)
    d78 = end[8] - cut[7]                                                            # minor, slow, uneasy
    m78 = rag(d78, 66, minor=True, transpose=-7, voices=("bass", "chord"))
    mel = rag(d78, 66, minor=True, transpose=-7, voices=("melody",))
    m78 = m78 + 0.35 * mel
    add(music, cut[7], m78 * np.clip(np.arange(len(m78)) / (0.3 * SR), 0, 1) * np.clip((d78 - np.arange(len(m78)) / SR) / 0.4, 0, 1), 1.6)
    i0, i1 = int(cut[7] * SR), int(end[8] * SR)                                      # tremolo: a tritone that grows
    t = T[i0:i1] - cut[7]
    u = t / (end[8] - cut[7])
    trem = sum(np.sin(2 * np.pi * hz(m) * t) + 0.4 * np.sin(2 * np.pi * hz(m) * 2 * t) for m in (53, 59, 65)) / 3
    music[i0:i1] += 0.3 * u ** 1.4 * trem * (0.55 + 0.45 * np.sin(2 * np.pi * 9 * t)) * np.clip((end[8] - cut[7] - t) / 0.3, 0, 1)
    d9 = end[9] - cut[9]                                                             # only the bass is left
    add(music, cut[9], rag(d9, 66, minor=True, transpose=-7, voices=("bass",)) * np.clip((d9 - np.arange(int(d9 * SR)) / SR) / 0.3, 0, 1), 1.7)
    # gramophone: no lows, no highs, crackle
    music = band(music, 170, 3600)
    crackle = np.zeros(N)
    for i in rng.integers(0, max(1, int(fall10 * SR)), int(fall10 * 14)):
        crackle[i] = rng.uniform(-1, 1)
    music += 0.05 * band(crackle, 800, 5000) + 0.004 * band(rng.uniform(-1, 1, N), 1200, 5000) * (T < fall10)
    # S10: what is under the building
    i0, i1 = int(cut[10] * SR), int(fall10 * SR)
    t = T[i0:i1] - cut[10]
    u = t / (fall10 - cut[10])
    low[i0:i1] += (0.1 + 0.3 * u ** 1.5) * sum(np.sin(2 * np.pi * f * t + f) / (j + 1) for j, f in enumerate((55, 110, 165, 220.7))) * np.clip(t / 0.3, 0, 1)
    rum = band(rng.uniform(-1, 1, i1 - i0), 50, 420)
    r0 = max(0.0, chunk[10][1] - cut[10])
    low[i0:i1] += 1.9 * rum * np.clip((t - r0) / max(0.2, fall10 - cut[10] - r0), 0, 1) ** 1.6 * (0.7 + 0.3 * np.sin(2 * np.pi * 11 * t))
    add(low, fall10 - 0.1, S["collapse"], 1.6)               # the building goes, a breath before "결국" (ducked under the word like the music)
    bed = music + low

    # ---- effects --------------------------------------------------------------------------------------------
    proj = 0.0                                              # the projector, all the way through
    while proj < fall10:
        add(sfx, proj, tick(900), 0.02)
        proj += 1 / 12
    for k in range(10):                                     # S1: the first line is typed, two frames a letter
        add(sfx, k * 2 / FPS, key(), 0.3)
    tk = 0.75
    while tk < chunk[1][1] - 0.15:
        add(sfx, tk, key(), 0.14)
        tk += rng.uniform(0.09, 0.2)
    tk, i = 0.0, 0
    while tk < end[1] - 0.05:                               # fast clock
        add(sfx, tk, tick(2300 if i % 2 == 0 else 1800), 0.09)
        tk += 0.2
        i += 1
    add(sfx, chunk[1][1], S["impact"], 0.4)                 # "왜"
    add(sfx, chunk[1][1], bell(79, 0.7), 0.16)
    add(sfx, cut[2], S["scale_clang"], 0.3)                 # S2
    add(sfx, cut[2] + 0.15, S["scale_creak"], 0.1)
    add(sfx, chunk[2][1], clang(233.0, 0.9), 0.26)
    add(sfx, chunk[2][1], boom(0.6, 100, 50, 7), 0.3)
    tk = cut[3] + 0.05                                      # S3: the one who works …
    while tk < chunk[3][1] - 0.25:
        add(sfx, tk, key(), 0.2)
        tk += rng.uniform(0.08, 0.17)
    add(sfx, chunk[3][1] - 0.2, S["whoosh"], 0.12)
    add(sfx, chunk[3][1] + 0.15, S["whistle"], 0.14)        # … and the one who whistles
    tk = cut[4] + 0.1                                       # S4: heavy steps …
    while tk < chunk[4][1] - 0.25:
        add(sfx, tk, S["heavy_step"], 0.5)
        tk += 0.6
    add(sfx, chunk[4][1] - 0.15, whoosh(0.3, 14), 0.16)
    tk, i = chunk[4][1] + 0.1, 0                            # … light steps
    while tk < end[4] - 0.05:
        add(sfx, tk, step_tap(1300 if i % 2 == 0 else 1650), 0.16)
        tk += 0.2
        i += 1
    add(sfx, chunk[4][1] + 0.3, whistle([86, 91, 88], 0.2), 0.1)
    add(sfx, chunk[5][1], S["reward_bell"], 0.2)            # S5: one reward …
    add(sfx, stop5, S["reward_bell"], 0.26)                 # … and exactly the same one, in silence
    add(sfx, chunk[5][2], boom(0.8, 90, 45, 6), 0.34)
    add(sfx, drop6, S["slide_whistle_down"], 0.13)          # S6
    add(sfx, drop6 + 0.72, boom(0.5, 120, 60, 9), 0.36)
    tk, i = cut[7] + 1 / FPS, 0                             # S7: the belt
    while tk < end[7] - 0.05:
        add(sfx, tk, S["conveyor_clank"], 0.17)
        if i % 2 == 0:
            add(sfx, tk, bell(81, 0.5, 0.5), 0.05)
        tk += 0.4
        i += 1
    add(sfx, slam7, S["impact"], 0.42)
    add(sfx, slam7, bell(74, 1.0), 0.14)
    for i in range(3):                                      # S8: the boss
        add(sfx, cut[8] + 0.02 + i * 0.21, wah(147.0 if i < 2 else 123.0, 0.2 if i < 2 else 0.34), 0.2)
    add(sfx, cut[8], S["impact"], 0.36)
    add(sfx, chunk[8][1] - 0.2, S["whoosh"], 0.1)
    add(sfx, chunk[8][2], boom(1.4, 85, 40, 3.2), 0.46)
    for i, m in enumerate((76, 79, 83, 88)):
        add(sfx, chunk[8][2] + 0.05 + i * 0.07, bell(m, 0.7, 0.4), 0.06)
    add(sfx, stamp9, S["buzzer_wrong"], 0.2)                # S9
    add(sfx, stamp9, boom(0.4, 130, 70, 10), 0.3)
    add(sfx, chunk[9][1] - 0.2, S["whoosh"], 0.1)
    add(sfx, check9, S["bell_right"], 0.16)
    tk, i = cut[10] + 0.1, 0                                # S10: they leave …
    while tk < chunk[10][1]:
        add(sfx, tk, step_tap(700 if i % 2 == 0 else 620), 0.12)
        tk += 0.3
        i += 1
    tk = chunk[10][1]
    while tk < fall10 - 0.1:                                # … it cracks …
        add(sfx, tk, crack(), rng.uniform(0.14, 0.3))
        tk += rng.uniform(0.12, 0.34)
    # … it falls (in the bed, above). Then nothing.
    for n in range(2, 11):                                  # the splice at every cut
        add(sfx, cut[n] - 0.01, tick(700), 0.1)
    return bed, sfx, S


if __name__ == "__main__":
    main()
