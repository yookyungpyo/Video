#!/usr/bin/env python3
"""범인을 찾는 리더, 원인을 찾는 리더 — scene timing from the real narration, narration cues, music + effects, final track.

Run from leadership-root-cause/:   python scripts/build_audio.py      (or: npm run audio)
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
    LEAD, TAIL = 0.2, 0.32   # voiced scene: silence before the first word / after the last one (minimum)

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
            it.update(vd=vd, seg=x[int(lead_s * SR): int(tail_s * SR)], need=LEAD + vd + (sc.get("tailHold", 1.0) if last else s.get("tail", TAIL)),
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
            starts = [t + LEAD] + [t + LEAD + v for v in it["splits"]]
            plan.append((t + LEAD, it["seg"]))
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
                       "voiceEnd": round((t + LEAD + it["vd"]) * FPS) if it["f"] else round((t + dur) * FPS), "chunks": chunks})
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
    bed_gain = 0.3 if plan else 0.6
    stem_bed, stem_sfx = bed.copy(), sfx.copy()   # under narration the music stays well below the voice (and is ducked further while it speaks)
    mix = 1.0 * voice + bed_gain * bed * (1 - 0.6 * env) + (0.7 if plan else 1.0) * sfx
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
    """8-bit game music and effects, all generated here — no samples, no existing game music or effects.
       S1–S3   tense: A minor, 132 BPM, a driving square-wave bass and a nervous arpeggio; alarm on the first frame
       S4–S6   low register: slow, heavy triangle bass on E, a sour minor second above it; it thins out in S6
       S7–S8   the mode changes: C major, 120 BPM, bright arpeggio and a small lead — problem solving
       S9      the same key, thinned to bass and pad so the words carry
       S10     the full tune again, into a short stage-clear jingle
    Returns (music, effects, {name: sample}); the samples are also written to audio/sfx/ one by one."""
    T = np.arange(N) / SR
    rng = np.random.default_rng(13)
    bed = np.zeros(N)
    sfx = np.zeros(N)
    last = len(layout)
    cut = {s["n"]: s["from"] / FPS for s in layout}
    end = {s["n"]: s["to"] / FPS for s in layout}
    vend = {s["n"]: s["voiceEnd"] / FPS for s in layout}
    chunk = {s["n"]: [c["start"] / FPS for c in s["chunks"]] for s in layout}

    def tt(d):
        return np.arange(int(d * SR)) / SR

    def add(buf, t0, sig, g):
        i0 = int(t0 * SR)
        if 0 <= i0 < N:
            i1 = min(N, i0 + len(sig))
            buf[i0:i1] += g * sig[: i1 - i0]

    def soft(x, k=4):
        return np.convolve(x, np.ones(k) / k, "same")

    def adsr(d, a=0.004, r=0.03):
        t = tt(d)
        return np.minimum(1, t / a) * np.minimum(1, np.maximum(0, (d - t) / r))

    def sq(f, d, duty=0.5, decay=0.0):                # pulse wave
        t = tt(d)
        return soft(np.where(np.mod(f * t, 1) < duty, 1.0, -1.0)) * adsr(d) * np.exp(-decay * t)

    def tri(f, d, decay=0.0):                         # triangle wave
        t = tt(d)
        return (2 * np.abs(2 * np.mod(f * t, 1) - 1) - 1) * adsr(d, 0.004, 0.04) * np.exp(-decay * t)

    def glide(f0, f1, d, duty=0.5):                   # pulse wave sliding from f0 to f1
        t = tt(d)
        f = f0 * (f1 / f0) ** (t / d)
        ph = np.cumsum(f) / SR
        return soft(np.where(np.mod(ph, 1) < duty, 1.0, -1.0)) * adsr(d, 0.004, 0.05)

    def noise(d, k):
        n = np.convolve(rng.uniform(-1, 1, int(d * SR)), np.ones(k) / k, "same")
        return n / (np.abs(n).max() + 1e-9)

    def crush(d, step):                               # "8-bit" noise: sample-and-hold
        n = np.repeat(rng.uniform(-1, 1, int(d * SR) // step + 1), step)[: int(d * SR)]
        return n

    def seq(notes, step, voice):
        out = np.zeros(int((len(notes) * step + 1.0) * SR))
        for k, f in enumerate(notes):
            if f:
                v = voice(f)
                i0 = int(k * step * SR)
                out[i0:i0 + len(v)] += v[: len(out) - i0]
        return out

    def mx(*parts):
        out = np.zeros(max(len(p) for p in parts))
        for p in parts:
            out[: len(p)] += p
        return out

    def pad(freqs, t0, d, g, attack=0.3, release=0.4):
        i0, i1 = int(max(0, t0) * SR), min(N, int((t0 + d) * SR))
        if i1 <= i0:
            return
        t = T[i0:i1] - t0
        s = sum(2 * np.abs(2 * np.mod(f * k * t, 1) - 1) - 1 for f in freqs for k in (0.997, 1.003)) / (2 * len(freqs))
        bed[i0:i1] += g * s * np.clip(t / attack, 0, 1) * np.clip((d - t) / release, 0, 1)

    n_ = {"E2": 82.41, "F2": 87.31, "G2": 98.0, "A2": 110.0, "B2": 123.47, "C3": 130.81, "D3": 146.83, "E3": 164.81, "F3": 174.61, "G3": 196.0, "A3": 220.0, "B3": 246.94,
          "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.0, "A4": 440.0, "B4": 493.88,
          "C5": 523.25, "D5": 587.33, "E5": 659.25, "F5": 698.46, "G5": 783.99, "A5": 880.0, "B5": 987.77,
          "C6": 1046.5, "D6": 1174.66, "E6": 1318.51, "G6": 1567.98, "C7": 2093.0}

    # ---- effects (each also exported on its own) ----------------------------------------------------------
    S = {}
    S["game_start"] = seq([n_["E5"], n_["A5"], n_["E6"]], 0.055, lambda f: sq(f, 0.11, 0.25, 10))
    S["alarm"] = seq([n_["A5"], n_["E5"], n_["A5"], n_["E5"], n_["A5"], n_["E5"]], 0.13, lambda f: sq(f, 0.12, 0.5, 2))
    S["warning_blip"] = seq([n_["A5"], 0, n_["A5"]], 0.1, lambda f: sq(f, 0.08, 0.5, 4))
    S["deny"] = mx(glide(180, 110, 0.22, 0.5), 0.5 * crush(0.22, 40) * adsr(0.22))
    S["cursor"] = sq(n_["A5"], 0.05, 0.5, 18)
    S["select"] = mx(seq([n_["C6"], n_["G6"]], 0.07, lambda f: sq(f, 0.16, 0.25, 7)), 0.5 * seq([0, n_["C7"]], 0.07, lambda f: tri(f, 0.3, 8)))
    S["phone"] = seq([n_["E6"], n_["G6"]] * 5, 0.045, lambda f: sq(f, 0.04, 0.5, 5))
    S["hit"] = mx(crush(0.16, 28) * np.exp(-26 * tt(0.16)), 0.9 * glide(150, 55, 0.2, 0.5) * np.exp(-12 * tt(0.2)))
    S["hp_down"] = seq([n_["E5"], n_["C5"], n_["A4"]], 0.06, lambda f: sq(f, 0.09, 0.5, 8))
    S["shield"] = mx(glide(500, 1200, 0.12, 0.25), 0.4 * seq([0, 0, n_["E6"]], 0.05, lambda f: tri(f, 0.2, 10)))
    S["trust_down"] = seq([n_["G4"], n_["F4"], n_["E4"], n_["D4"], n_["C4"]], 0.11, lambda f: tri(f, 0.14, 5))
    S["hide"] = mx(glide(220, 70, 0.6, 0.5) * np.exp(-2.5 * tt(0.6)), np.concatenate([np.zeros(int(0.5 * SR)), 0.9 * glide(90, 45, 0.25, 0.5) * np.exp(-10 * tt(0.25))]))
    S["mode_change"] = mx(glide(160, 1300, 0.42, 0.25) * np.linspace(0.3, 1, int(0.42 * SR)), np.concatenate([np.zeros(int(0.4 * SR)), seq([n_["C5"], n_["E5"], n_["G5"], n_["C6"]], 0.06, lambda f: sq(f, 0.2, 0.25, 6))]))
    S["magnify"] = seq([n_["G5"], n_["C6"], n_["E6"]], 0.05, lambda f: sq(f, 0.08, 0.25, 9))
    S["bulb"] = mx(seq([n_["E6"]], 0.01, lambda f: tri(f, 0.7, 5)), 0.5 * seq([0, 0, n_["C7"]], 0.03, lambda f: tri(f, 0.6, 6)))
    S["quest_clear"] = mx(seq([n_["G5"], n_["C6"], n_["E6"], n_["G6"]], 0.085, lambda f: sq(f, 0.2, 0.25, 5)), 0.5 * seq([n_["C4"], 0, n_["G4"], n_["C5"]], 0.085, lambda f: tri(f, 0.3, 4)))
    S["trust_up"] = seq([n_["C5"], n_["D5"], n_["E5"], n_["G5"], n_["C6"]], 0.07, lambda f: tri(f, 0.1, 5))
    S["focus"] = tri(n_["E6"], 0.25, 9)
    S["check"] = seq([n_["E6"], n_["G6"]], 0.05, lambda f: sq(f, 0.09, 0.25, 9))
    S["stage_clear"] = mx(seq([n_["C5"], n_["C5"], n_["C5"], n_["E5"], 0, n_["D5"], n_["E5"], 0], 0.1, lambda f: sq(f, 0.17, 0.25, 4)),
                          seq([0, 0, 0, 0, 0, 0, 0, 0, n_["G5"]], 0.1, lambda f: sq(f, 0.9, 0.25, 2.2)),
                          0.6 * seq([n_["C4"], 0, n_["C4"], n_["G3"], 0, n_["G3"], n_["G3"], 0, n_["C4"]], 0.1, lambda f: tri(f, 0.3, 3)),
                          0.5 * seq([0, 0, 0, 0, 0, 0, 0, 0, n_["E5"]], 0.1, lambda f: tri(f, 0.9, 2.2)))
    S["transition"] = crush(0.2, 22) * np.linspace(1, 0, int(0.2 * SR)) ** 1.5

    def hat(d=0.03):
        return crush(d, 6) * np.exp(-110 * tt(d))

    def kick(d=0.14):
        return glide(150, 45, d, 0.5) * np.exp(-16 * tt(d))

    def snare(d=0.09):
        return crush(d, 14) * np.exp(-34 * tt(d))

    # ---- music: S1–S3 tense ----------------------------------------------------------------------------------
    t_low, t_up, t_thin, t_full = cut[4], cut[7], cut[9], cut[10]
    beat = 60 / 132
    tense = [("A2", ["A4", "C5", "E5", "C5"]), ("A2", ["A4", "C5", "E5", "C5"]), ("F2", ["A4", "C5", "F5", "C5"]), ("G2", ["B4", "D5", "G5", "D5"])]
    tb, k = 0.7, 0
    while tb < t_low - 0.05:
        low, arp = tense[k % 4]
        for j in range(8):
            tj = tb + j * beat / 2
            if tj >= t_low - 0.04:
                break
            add(bed, tj, sq(n_[low] * (2 if j % 4 == 3 else 1), 0.18, 0.5, 6), 0.13)
            add(bed, tj, sq(n_[arp[j % 4]], 0.11, 0.125, 10), 0.05)
            add(bed, tj, hat(), 0.03)
            if j % 4 == 0:
                add(bed, tj, kick(), 0.16)
        tb += 4 * beat
        k += 1

    # ---- S4–S6 low register ----------------------------------------------------------------------------------
    beat = 60 / 84
    tb, k = t_low, 0
    while tb < t_up - 0.1:
        n = max(s for s in cut if cut[s] <= tb + 0.01)
        thin = n >= 6
        low = ("E2", "E2", "F2", "E2")[k % 4]
        d = min(4 * beat, t_up - tb)
        pad([n_[low], n_[low] * 2 * (1.059 if k % 2 else 1.0)], tb, d + 0.2, 0.06 if not thin else 0.045, 0.4, 0.5)
        for j in range(4):
            tj = tb + j * beat
            if tj >= t_up - 0.15:
                break
            add(bed, tj, tri(n_[low], 0.5, 3.5), 0.24 if not thin else 0.17)
            if not thin:
                add(bed, tj + beat / 2, tri(n_[low], 0.2, 8), 0.1)
                if j in (1, 3):
                    add(bed, tj, snare(), 0.035)
            if j == 2:
                add(bed, tj, sq(n_["F4"] if k % 2 else n_["E4"], 0.5, 0.25, 4), 0.03)
        tb += 4 * beat
        k += 1
    i = int((t_up - 0.12) * SR)
    bed[i:int(t_up * SR)] *= np.linspace(1, 0, int(t_up * SR) - i)

    # ---- S7–S10 positive -------------------------------------------------------------------------------------
    beat = 60 / 120
    major = [("C3", ["E5", "G5", "C6", "G5", "E5", "G5", "D5", "E5"], [("G5", 2), ("E5", 1), ("G5", 1)], ["C4", "E4", "G4"]),
             ("G2", ["D5", "G5", "B5", "G5", "D5", "G5", "A5", "B5"], [("B5", 2), ("G5", 1), ("D5", 1)], ["B3", "D4", "G4"]),
             ("A2", ["C5", "E5", "A5", "E5", "C5", "E5", "G5", "A5"], [("A5", 2), ("C6", 1), ("A5", 1)], ["A3", "C4", "E4"]),
             ("F2", ["A5", "C6", "F5", "A5", "C6", "A5", "G5", "F5"], [("A5", 1), ("G5", 1), ("F5", 2)], ["A3", "C4", "F4"])]
    stop = vend[last] + 0.1
    tb, k = t_up + 0.5, 0                                          # after the mode-change sweep
    while tb < stop - 0.2:
        low, fig, lead, ch = major[k % 4]
        thin = t_thin - 0.05 <= tb < t_full - 0.05                 # S9: only bass and pad
        full = tb >= cut[8] and not thin
        d = min(4 * beat, stop - tb)
        pad([n_[c] for c in ch], tb, d + 0.15, 0.05, 0.15, 0.3)
        for j in range(8):
            tj = tb + j * beat / 2
            if tj >= stop - 0.1:
                break
            if not thin or j % 4 == 0:
                add(bed, tj, tri(n_[low] * (2 if j % 4 == 2 else 1), 0.24, 3.5), 0.2)
            if not thin:
                add(bed, tj, sq(n_[fig[j]], 0.16, 0.25, 9), 0.05)
                add(bed, tj, hat(), 0.022)
                if j in (2, 6):
                    add(bed, tj, snare(), 0.04)
                if j in (0, 4) and full:
                    add(bed, tj, kick(), 0.12)
        if full:
            tl = tb
            for name, beats in lead:
                if tl < stop - 0.2:
                    add(bed, tl, sq(n_[name], beats * beat * 0.9, 0.5, 1.5), 0.04)
                tl += beats * beat
        tb += 4 * beat
        k += 1
    i = int(stop * SR)
    fl = int(0.12 * SR)
    bed[i - fl:i] *= np.linspace(1, 0, fl)
    bed[i:] = 0                                                    # the music makes room for the stage-clear jingle
    bed[: int(0.1 * SR)] *= np.linspace(0, 1, int(0.1 * SR))

    # ---- where the effects go (the picture uses the same cue points — src/config/game.tsx) --------------------
    add(sfx, 0.0, S["game_start"], 0.1)
    add(sfx, 0.18, S["alarm"], 0.09)
    add(sfx, chunk[2][0] + 0.3, S["deny"], 0.1)                    # the red X on "culprit"
    for j in range(3):
        add(sfx, chunk[2][1] - 0.36 + j * 0.1, S["cursor"], 0.05)  # the cursor walks over to the gears
    add(sfx, chunk[2][1] + 0.04, S["select"], 0.1)                 # selected: "cause"
    add(sfx, cut[3] + 0.1, S["phone"], 0.045)
    add(sfx, chunk[3][1] + 0.05, S["warning_blip"], 0.06)
    for j in range(3):                                             # three questions, three hits
        add(sfx, chunk[4][j] - 0.02, S["hit"], 0.2)
        add(sfx, chunk[4][j] + 0.42, S["hp_down"], 0.05)
    add(sfx, chunk[5][0] + 0.5, S["trust_down"], 0.045)
    for j in range(3):
        add(sfx, chunk[5][2] + 0.1 + j * 0.16, S["shield"], 0.055)
    add(sfx, chunk[5][2] + 1.0, S["trust_down"], 0.045)
    add(sfx, chunk[6][2] + 0.25, S["hide"], 0.13)
    add(sfx, cut[7] - 0.12, S["mode_change"], 0.11)
    add(sfx, chunk[7][1] + 0.05, S["magnify"], 0.07)
    add(sfx, chunk[8][3] + 0.1, S["bulb"], 0.1)
    add(sfx, chunk[8][3] + 0.75, S["trust_up"], 0.05)
    add(sfx, vend[8] + 0.02, S["quest_clear"], 0.075)
    add(sfx, chunk[9][1] + 0.05, S["focus"], 0.06)
    add(sfx, chunk[9][2] + 0.05, S["focus"], 0.06)
    for tc in (chunk[10][2] + 0.05, (chunk[10][2] + chunk[10][3]) / 2, chunk[10][3] + 0.1):
        add(sfx, tc, S["check"], 0.075)
    add(sfx, vend[last] + 0.18, S["stage_clear"], 0.13)
    for n in (2, 3, 5, 6, 8, 9, 10):
        add(sfx, cut[n] - 0.1, S["transition"], 0.035)
    return bed, sfx, S


if __name__ == "__main__":
    main()
