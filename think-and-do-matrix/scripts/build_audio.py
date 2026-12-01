#!/usr/bin/env python3
"""THINK × DO 매트릭스 — scene timing from the real narration, narration cues, music + effects, final track.

Run from think-and-do-matrix/:   python scripts/build_audio.py      (or: npm run audio)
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
    LEAD, TAIL = 0.1, 0.25   # voiced scene: silence before the first word / after the last one (minimum)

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
    """Sound for the fixed-matrix film, generated here — no samples, no outside music.
    bed      a dark, quiet drone with a slow pulse; it drops away when time stops (WATCHERS), and opens up for
             DOERS and the ending
    effects  one sound world per quadrant, each tied to the frame of its animation (src/config/cues.ts):
             S1  a sweep of light and four rising ticks (the four names)
             S2  a clock ticking — it stops in the middle of a tick, a short downward "time stop"
             S3  a little electronic loop that climbs with the progress ring to 99 % and falls back, again and again
             S4  swishes of arrows, heavy collisions, bursts of digital noise
             S5  a riser while everything gathers, a deep bass impact when the structure locks, a slowed-down tail
             S6  two rising flows (THINK, then DO) that meet in a chord
    Returns (bed, effects, {name: sample}); the samples are also written to audio/sfx/ one by one."""
    T = np.arange(N) / SR
    rng = np.random.default_rng(404)
    cut = {s["n"]: s["from"] / FPS for s in layout}
    end = {s["n"]: s["to"] / FPS for s in layout}
    vend = {s["n"]: s["voiceEnd"] / FPS for s in layout}
    chunk = {s["n"]: [c["start"] / FPS for c in s["chunks"]] for s in layout}
    fr = lambda n: n / FPS

    def tt(d):
        return np.arange(int(d * SR)) / SR

    def add(buf, t0, sig, g=1.0):
        i0 = int(round(t0 * SR))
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

    # ---- samples ------------------------------------------------------------------------------------------
    def blip(m, d=0.2, decay=18):
        t = tt(d)
        f = hz(m)
        return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * 2 * f * t)) * np.exp(-decay * t) * np.minimum(1, t / 0.003)

    def tick(f=2100.0):
        t = tt(0.05)
        return np.sin(2 * np.pi * f * t) * np.exp(-110 * t) + 0.4 * (noise(0.05, 1) - noise(0.05, 5)) * np.exp(-180 * t)

    def impact(d=1.6, f0=110, f1=40, decay=3.0, crunch=0.5):
        t = tt(d)
        f = f1 + (f0 - f1) * np.exp(-10 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        body = (np.sin(ph) + 0.5 * np.sin(2 * ph) * np.exp(-4 * t) + 0.45 * np.sin(3.9 * ph) * np.exp(-6 * t) + 0.25 * np.sin(6.1 * ph) * np.exp(-9 * t)) * np.exp(-decay * t)
        return body * np.minimum(1, t / 0.004) + crunch * band(noise(d, 2), 150, 3200)[: len(t)] * np.exp(-12 * t)

    def whoosh(d=0.3, k=14):
        t = tt(d)
        return (noise(d, k) - 0.6 * noise(d, k * 5)) * np.sin(np.pi * t / d) ** 2.4

    def sweep(d=1.2, f0=300, f1=1400):                     # light running along a line
        t = tt(d)
        u = t / d
        f = f0 * (f1 / f0) ** u
        return (0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.25 * np.sin(2 * np.pi * np.cumsum(f * 1.5) / SR) + 0.5 * band(noise(d, 2), 900, 7000)[: len(t)]) * np.sin(np.pi * u) ** 1.2

    def time_stop(d=0.5):                                  # the clock hand locks, everything winds down
        t = tt(d)
        f = 700 * (0.11) ** (t / d)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * (1 - t / d) ** 1.5 * np.minimum(1, t / 0.003) + 0.5 * impact(d, 140, 50, 9, 0.2)[: len(t)]

    def reset(d=0.2):
        t = tt(d)
        f = 1300 * (0.2) ** (t / d)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) ** 0.7

    def glitch(d=0.12):
        out = np.zeros(int(d * SR))
        i = 0
        while i < len(out):
            n = int(rng.uniform(0.006, 0.025) * SR)
            step = int(rng.choice([4, 8, 16, 32]))
            seg = np.repeat(rng.uniform(-1, 1, n // step + 1), step)[:n] if rng.uniform() > 0.2 else np.zeros(n)
            out[i:i + n] = seg[: len(out) - i]
            i += n
        return out

    def riser(d):
        t = tt(d)
        u = t / d
        f = 110 * 2 ** (3.0 * u ** 1.5)
        return (0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.3 * np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR) + 0.6 * band(noise(d, 2), 500, 8000)[: len(t)] * u) * u ** 2

    def slowmo(d=0.9):                                     # the same hit, stretched: pitch sinking
        t = tt(d)
        f = 260 * (0.25) ** (t / d)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(1.5 * f) / SR)) * np.exp(-2.5 * t) * np.minimum(1, t / 0.01)

    def chord(notes, d=2.6, decay=1.6):
        t = tt(d)
        return sum((np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(2 * np.pi * hz(m) * 2 * t) * np.exp(-3 * t) + 0.2 * np.sin(2 * np.pi * hz(m) * 2.76 * t) * np.exp(-6 * t)) * np.exp(-decay * t) for m in notes) / len(notes) * np.minimum(1, t / 0.004)

    S = {"light_sweep": sweep(), "type_tick": blip(79), "clock_tick": tick(), "time_stop": time_stop(), "loop_beep": blip(84, 0.12, 30), "loop_reset": reset(),
         "arrow_swish": whoosh(), "collision": impact(1.2, 150, 48, 4.5, 0.9), "glitch": glitch(), "gather_riser": riser(1.6), "bass_impact": impact(2.4, 95, 34, 1.7, 0.45),
         "slow_motion": slowmo(), "energy_flow": sweep(1.4, 200, 900), "meeting_chord": chord((62, 69, 74, 78))}

    # ---- cue points (the picture uses the same ones — src/config/cues.ts) --------------------------------
    names1 = [cut[1] + fr(k) for k in (8, 26, 44, 62)]
    freeze2 = chunk[2][0] + round(0.6 * (vend[2] - chunk[2][0]) * FPS) / FPS
    P3, climb3 = fr(56), fr(46)                             # one round of the progress ring, and how long it climbs
    start3 = cut[3] + fr(6)
    hits4 = [cut[4] + fr(k) for k in (18, 44, 70, 96, 122) if cut[4] + fr(k) < end[4] - fr(14)]
    done5 = vend[5] + fr(5)
    think6, do6, in6 = chunk[6][0], chunk[6][1], chunk[6][2]
    meet6 = in6 + fr(22)

    # ---- bed ------------------------------------------------------------------------------------------------
    def lane(points):
        ts, vs = zip(*points)
        return np.interp(T, ts, vs)

    level = lane([(0, 0.8), (freeze2 - 0.02, 0.8), (freeze2 + 0.06, 0.12), (end[2] - 0.1, 0.12), (end[2] + 0.3, 0.8), (cut[5], 0.9), (done5 - 0.05, 1.1), (done5, 0.5), (done5 + 0.8, 1.0),
                  (meet6, 1.2), (vend[6] + 0.4, 1.3), (total_s - 0.2, 0.0), (total_s, 0)])
    drone = sum(np.sin(2 * np.pi * f * T + i) * a for i, (f, a) in enumerate(((36.7, 0.5), (73.4, 0.6), (110.1, 0.35), (146.8, 0.3), (220.3, 0.18), (293.7, 0.1)))) / 2.0
    drone *= 0.75 + 0.25 * np.sin(2 * np.pi * 0.13 * T)
    pulse = np.zeros(N)
    tb, i = 0.0, 0
    while tb < total_s:                                     # a slow, dry pulse — 80 bpm
        add(pulse, tb, blip(50 if i % 4 else 38, 0.3, 14), 0.5 if i % 2 == 0 else 0.25)
        tb += 0.375
        i += 1
    air = 0.05 * band(rng.uniform(-1, 1, N), 2000, 9000) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * T))
    late = lane([(0, 0), (cut[5], 0), (done5, 0.0), (done5 + 0.3, 0.5), (meet6, 0.7), (meet6 + 0.4, 1.0), (total_s - 0.3, 0.3), (total_s, 0)])
    warm = sum(np.sin(2 * np.pi * hz(m) * T + m) + 0.3 * np.sin(2 * np.pi * hz(m) * 2 * T) for m in (50, 57, 62, 66)) / 4 * (0.8 + 0.2 * np.sin(2 * np.pi * 0.21 * T))
    bed = (0.5 * drone + 0.5 * pulse + air) * level + 0.35 * warm * late
    # WATCHERS, frozen: not silence but cold, still air — two glassy tones that hardly move
    i0, i1 = int(freeze2 * SR), int(end[2] * SR)
    t = T[i0:i1] - freeze2
    ice = (np.sin(2 * np.pi * 1245 * t) + 0.7 * np.sin(2 * np.pi * 1868 * t + 1) + 0.4 * np.sin(2 * np.pi * 2490.5 * t)) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.9 * t))
    bed[i0:i1] += 0.11 * ice * np.clip(t / 0.5, 0, 1) * np.clip((end[2] - freeze2 - t) / 0.3, 0, 1)

    # ---- effects --------------------------------------------------------------------------------------------
    sfx = np.zeros(N)
    add(sfx, 0.0, S["light_sweep"], 0.35)                   # S1
    add(sfx, 0.0, impact(1.4, 90, 40, 3.5, 0.3), 0.5)
    for i, t0 in enumerate(names1):
        add(sfx, t0, blip((72, 76, 79, 84)[i], 0.25, 14), 0.3)
    tk, i = cut[2] + fr(2), 0                               # S2: the clock
    while tk < freeze2 - 0.02:
        add(sfx, tk, tick(2100 if i % 2 == 0 else 1700), 0.5)
        tk += fr(8)
        i += 1
    add(sfx, freeze2, S["time_stop"], 0.55)
    tk, i = start3, 0                                       # S3: the loop
    while tk < end[3] - 0.1:
        ph = (tk - start3) % P3
        if ph < climb3:
            u = ph / climb3
            add(sfx, tk, blip((76, 79, 83, 86, 88, 91, 95)[min(6, int(u * 7))], 0.11, 30), 0.14 + 0.2 * u)
        tk += fr(4)
    k = 0
    while start3 + climb3 + k * P3 < end[3] - 0.05:
        add(sfx, start3 + climb3 + k * P3, S["loop_reset"], 0.3)
        k += 1
    tk = cut[4] + 0.05                                      # S4: arrows everywhere
    while tk < end[4] - 0.2:
        add(sfx, tk, whoosh(rng.uniform(0.14, 0.26), int(rng.integers(8, 20))), rng.uniform(0.1, 0.2))
        tk += rng.uniform(0.09, 0.2)
    for i, t0 in enumerate(hits4):
        add(sfx, t0, S["collision"], 0.75)
        if i % 2 == 0:
            add(sfx, t0 + 0.02, S["glitch"], 0.3)
    add(sfx, done5 - 1.6, S["gather_riser"], 0.3)           # S5
    add(sfx, done5, S["bass_impact"], 1.0)
    add(sfx, done5 + 0.04, S["slow_motion"], 0.4)
    add(sfx, done5 + 0.5, chord((62, 69, 74), 2.0, 2.0), 0.28)
    add(sfx, think6, sweep(max(0.6, do6 - think6), 200, 700), 0.2)      # S6: THINK …
    add(sfx, do6, sweep(max(0.6, in6 - do6), 300, 1000), 0.22)          # … then DO …
    add(sfx, in6, sweep(max(0.4, meet6 - in6), 500, 1600), 0.24)
    add(sfx, meet6, S["meeting_chord"], 0.45)               # … and they meet
    add(sfx, meet6, impact(2.0, 90, 36, 2.2, 0.3), 0.7)
    return bed, sfx, S


if __name__ == "__main__":
    main()
