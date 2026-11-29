#!/usr/bin/env python3
"""결국, 사람 — scene timing from the real narration, narration cues, music + effects, final track.

Run from people-problem/:   python scripts/build_audio.py      (or: npm run audio)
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
    bed_gain = 0.42 if plan else 0.6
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


# ------------------------------------------------------------------ sound design (self-synthesized) ----
def build_music(N, total_s, layout):
    """Dark cinematic ambient — no melody, nothing grand. All of it is generated here (no samples, no outside music).
       bed      a low drone on D with slow beating, a little air; it follows the scenes:
                S1–S2 present · S3 a tension tone creeps upwards · S4 pushed by the three hits · S5 a machine rhythm
                that stops dead · S6 almost nothing (isolation) · S7 gear rumble, cut by a glitch, then a slow pulse ·
                S8 everything fades out; the last question is spoken into silence
       effects  low impacts, metal hits for the three check marks, machine clanks, gear ratchet, glitch burst,
                short whooshes on the cuts
    Returns (bed, effects, {name: sample}); the samples are also written to audio/sfx/ one by one."""
    T = np.arange(N) / SR
    rng = np.random.default_rng(17)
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

    def noise(d, k):
        n = np.convolve(rng.uniform(-1, 1, int(d * SR)), np.ones(k) / k, "same")
        return n / (np.abs(n).max() + 1e-9)

    def env(t0, t1, attack=0.5, release=0.5):
        return np.clip((T - t0) / attack, 0, 1) * np.clip((t1 - T) / release, 0, 1)

    # ---- samples ------------------------------------------------------------------------------------------
    def boom(d=2.2, f0=70, f1=34, decay=1.9):
        t = tt(d)
        f = f1 + (f0 - f1) * np.exp(-9 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        body = np.sin(ph) + 0.35 * np.sin(2 * ph) * np.exp(-5 * t) + 0.4 * np.sin(3.9 * ph) * np.exp(-8 * t)      # the last one is the part a phone can play
        return body * np.exp(-decay * t) * np.minimum(1, t / 0.004) + 0.5 * noise(d, 60) * np.exp(-14 * t) + 0.35 * noise(d, 22) * np.exp(-20 * t)

    def metal(d=0.5, f=420.0):
        t = tt(d)
        s = sum(np.sin(2 * np.pi * f * r * t) * np.exp(-(6 + 5 * i) * t) / (i + 1) for i, r in enumerate((1.0, 2.76, 5.4, 8.93)))
        return s * np.minimum(1, t / 0.002) + 0.8 * (noise(d, 3) - noise(d, 12)) * np.exp(-40 * t)

    def clank(d=0.22):
        t = tt(d)
        return (noise(d, 8) - noise(d, 40)) * np.exp(-26 * t) + 0.7 * np.sin(2 * np.pi * (95 - 30 * t / d) * t) * np.exp(-18 * t)

    def ratchet(d=0.06):
        t = tt(d)
        return (noise(d, 5) - noise(d, 20)) * np.exp(-70 * t) + 0.5 * np.sin(2 * np.pi * 180 * t) * np.exp(-60 * t)

    def whoosh(d=0.45, k=30):
        t = tt(d)
        return (noise(d, k) - 0.6 * noise(d, k * 5)) * np.sin(np.pi * t / d) ** 2.2

    def suck(d=0.5):                      # reversed swell into a cut
        t = tt(d)
        return (noise(d, 25) * 0.6 + np.sin(2 * np.pi * (60 + 160 * (t / d) ** 2) * t) * 0.6) * (t / d) ** 3

    def glitch(d=0.3):
        out = np.zeros(int(d * SR))
        i = 0
        while i < len(out):
            n = int(rng.uniform(0.008, 0.035) * SR)
            step = int(rng.choice([6, 12, 24, 48]))
            seg = np.repeat(rng.uniform(-1, 1, n // step + 1), step)[:n] if rng.uniform() > 0.25 else np.zeros(n)
            out[i:i + n] = seg[: len(out) - i]
            i += n
        return out

    S = {"impact": boom(), "impact_short": boom(1.1, 85, 40, 4.0), "check_hit": metal(), "machine_clank": clank(), "gear_ratchet": ratchet(),
         "whoosh": whoosh(), "reverse_swell": suck(), "glitch": glitch(), "freeze_tick": metal(0.25, 900.0) * 0.6}

    # ---- cue points (the picture uses the same ones — src/config/cues.ts) --------------------------------
    freeze2 = vend[2] + 0.08
    hits4 = [chunk[4][0], chunk[4][1], chunk[4][2]]
    freeze4 = chunk[4][3] + 0.12
    step5 = 0.4                                             # one machine step
    stop5 = chunk[5][1] - 0.1
    glitch7 = chunk[7][2] - 0.42                            # in the pause between the two sentences
    fade8 = cut[8]

    # ---- bed ------------------------------------------------------------------------------------------------
    def drone(freqs, t0, t1, g, attack=0.8, release=0.8, beat=0.35):
        i0, i1 = int(max(0, t0) * SR), min(N, int(t1 * SR))
        if i1 <= i0:
            return
        t = T[i0:i1]
        s = sum(np.sin(2 * np.pi * f * t) + np.sin(2 * np.pi * (f + beat) * t + 1.0) for f in freqs) / (2 * len(freqs))
        # overtones: the fundamentals are below what a phone speaker plays, so the colour of the drone sits in 150–450 Hz
        for h, wgt, rate in ((2, 0.45, 0.11), (3, 0.3, 0.07), (4, 0.2, 0.17), (6, 0.12, 0.05)):
            s = s + wgt * (0.75 + 0.25 * np.sin(2 * np.pi * rate * t + h)) * sum(np.sin(2 * np.pi * (f * h + 0.3 * beat) * t + h) for f in freqs) / len(freqs)
        bed[i0:i1] += g * s * env(t0, t1, attack, release)[i0:i1]

    D1, D2, A2, F2 = 36.71, 73.42, 110.0, 87.31
    drone([D1, D2], 0.0, freeze4, 0.34, 0.25, 0.08)                      # S1–S4
    drone([A2], cut[2], freeze4, 0.08, 1.5, 0.08, 0.5)
    i0, i1 = int(cut[3] * SR), int(end[3] * SR)                           # S3: a tone that creeps upwards
    t = T[i0:i1] - cut[3]
    u = t / (end[3] - cut[3])
    f = 220 * 2 ** (u * 5 / 12)
    bed[i0:i1] += 0.05 * u ** 1.5 * (np.sin(2 * np.pi * np.cumsum(f) / SR) + np.sin(2 * np.pi * np.cumsum(f * 1.012) / SR)) * np.clip((end[3] - cut[3] - t) / 0.08, 0, 1)
    air = noise(total_s + 0.1, 400)[:N]
    bed += 0.05 * air * env(0.0, freeze4, 1.0, 0.1)
    drone([D1, D2 * 1.5], cut[5], stop5, 0.2, 0.3, 0.03)                 # S5: machine hum …
    i0, i1 = int(cut[5] * SR), int(stop5 * SR)
    t = T[i0:i1]
    bed[i0:i1] += 0.05 * np.sign(np.sin(2 * np.pi * 50 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * t / step5)) * env(cut[5], stop5, 0.3, 0.02)[i0:i1]
    drone([D2], stop5 + 0.25, end[5], 0.1, 0.6, 0.4)                      # … and what is left when it stops
    drone([D1, F2], cut[6], end[6], 0.13, 1.2, 0.8, 0.2)                 # S6: almost nothing
    drone([D1, D2], cut[7], glitch7, 0.3, 0.2, 0.02)                     # S7: rumble
    bed += 0.09 * noise(total_s + 0.1, 900)[:N] * env(cut[7], glitch7, 0.3, 0.02)
    drone([D1, D2, A2], glitch7 + 0.5, end[7], 0.3, 0.8, 0.05)
    tb = chunk[7][2]                                                      # a slow pulse under the second sentence
    while tb < end[7] - 0.3:
        add(bed, tb, boom(0.6, 60, 42, 7.0), 0.3)
        tb += 0.85
    drone([D1, D2], cut[8] - 0.02, cut[8] + 1.3, 0.3, 0.02, 1.3)         # S8: it fades away — silence before the question

    # ---- effects --------------------------------------------------------------------------------------------
    add(sfx, 0.0, S["impact"], 0.6)                                       # the film opens on a low impact
    add(sfx, 0.0, whoosh(0.5, 12), 0.1)
    add(sfx, cut[2] - 0.3, S["reverse_swell"][-int(0.3 * SR):], 0.1)
    add(sfx, cut[2], S["impact_short"], 0.3)
    add(sfx, freeze2, S["freeze_tick"], 0.12)                             # freeze frame
    add(sfx, freeze2, S["impact_short"], 0.22)
    add(sfx, cut[3] - 0.25, S["whoosh"], 0.08)
    add(sfx, cut[4] - 0.2, whoosh(0.35, 14), 0.14)                        # whip into the paperwork
    for h in hits4:                                                       # 제도 / 원칙 / 기준
        add(sfx, h, S["check_hit"], 0.2)
        add(sfx, h, S["impact_short"], 0.2)
    add(sfx, freeze4, S["freeze_tick"], 0.14)
    tb = cut[5] + 0.02                                                    # the machine, step by step, until it stops
    while tb < stop5 - 0.05:
        add(sfx, tb, S["machine_clank"], 0.2)
        tb += step5
    add(sfx, stop5, S["impact_short"], 0.3)
    add(sfx, cut[6] - 0.3, S["whoosh"], 0.05)
    add(sfx, cut[7] - 0.45, S["reverse_swell"], 0.16)
    add(sfx, cut[7], S["impact"], 0.5)
    tk, gap = cut[7] + 0.25, 0.07                                         # gears turning … slower … stop
    while tk < glitch7 - 0.05:
        add(sfx, tk, S["gear_ratchet"], 0.14)
        gap *= 1.045
        tk += gap
    add(sfx, glitch7, S["glitch"], 0.2)
    add(sfx, glitch7 + 0.05, S["impact"], 0.55)
    add(sfx, chunk[7][4], S["impact_short"], 0.2)
    add(sfx, cut[8] - 0.2, S["whoosh"], 0.07)
    return bed, sfx, S


if __name__ == "__main__":
    main()
