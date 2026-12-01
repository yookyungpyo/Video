#!/usr/bin/env python3
"""받은 만큼, 이제는 내가 (organization-growth) — scene timing from the real narration, narration cues, music + effects, final track.

Run from organization-growth/:   python scripts/build_audio.py      (or: npm run audio)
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
    fl = int(1.4 * SR)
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
    """Quiet piano over a warm ambient pad, generated here — no samples, no outside music.
    F major, one chord every 2.6 s (F – C/E – Dm – B♭), the piano plays it as a slow broken chord.
      S1–S6   the piano enters after the question and grows a little with every scene
      S7      it draws back: lower, thinner, the pad alone carries it (he has only been counting his own part)
      S8      it follows the question and stops with it — a short silence
      S9      it comes back fuller, an octave is added, the pad opens
      S10     the warmest point; it fades with the picture
    effects  a low impact on the first frame, paper (pages turning) on some cuts, two puzzle clicks, small "light on"
             tones for the rooms, soft shimmer when the hands meet
    Returns (bed, effects, {name: sample}); the samples are also written to audio/sfx/ one by one."""
    T = np.arange(N) / SR
    rng = np.random.default_rng(1207)
    cut = {s["n"]: s["from"] / FPS for s in layout}
    end = {s["n"]: s["to"] / FPS for s in layout}
    vend = {s["n"]: s["voiceEnd"] / FPS for s in layout}
    chunk = {s["n"]: [c["start"] / FPS for c in s["chunks"]] for s in layout}
    last = len(layout)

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

    # ---- instruments ---------------------------------------------------------------------------------------
    def piano(m, d=3.0, vel=1.0):                          # soft felt piano
        t = tt(d)
        f = hz(m)
        out = np.zeros(len(t))
        for det in (-0.0012, 0.0014):
            for h, a in enumerate((1, 0.42, 0.2, 0.1, 0.05), 1):
                out += a * np.sin(2 * np.pi * f * h * (1 + det) * t + h) * np.exp(-(0.9 + 0.9 * h) * t)
        out = out / 2.2 + 0.05 * band(noise(d, 3), 300, 3000)[: len(t)] * np.exp(-60 * t)
        return vel * out * np.minimum(1, t / 0.006) * np.clip((d - t) / 0.3, 0, 1)

    def pad(notes, d):
        t = tt(d)
        out = np.zeros(len(t))
        for m in notes:
            for det in (-0.005, 0.0, 0.006):
                f = hz(m) * (1 + det)
                out += sum(np.sin(2 * np.pi * f * h * t + h + det * 700) / h ** 2.3 for h in range(1, 6))
        return out / (3 * len(notes)) * np.clip(t / 1.2, 0, 1) * np.clip((d - t) / 1.2, 0, 1)

    def room(x, wet=0.3):                                  # a little space: a few soft echoes
        out = x.copy()
        for delay, g in ((0.071, 0.5), (0.113, 0.38), (0.167, 0.3), (0.241, 0.22), (0.337, 0.15), (0.467, 0.1)):
            i = int(delay * SR)
            out[i:] += wet * g * x[:-i]
        return out

    def impact(d=2.2):
        t = tt(d)
        f = 36 + 60 * np.exp(-8 * t)
        ph = 2 * np.pi * np.cumsum(f) / SR
        return (np.sin(ph) + 0.5 * np.sin(2 * ph) * np.exp(-4 * t) + 0.4 * np.sin(3.9 * ph) * np.exp(-6 * t) + 0.2 * np.sin(6.1 * ph) * np.exp(-9 * t)) * np.exp(-2.0 * t) * np.minimum(1, t / 0.005) + 0.3 * band(noise(d, 2), 120, 1800)[: len(t)] * np.exp(-8 * t)

    def paper(d=0.55):                                     # a page turning
        t = tt(d)
        env = np.sin(np.pi * t / d) ** 1.5 * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 7 * t + 1)))
        return band(noise(d, 1), 1800, 9000)[: len(t)] * env + 0.4 * band(noise(d, 1), 500, 2500)[: len(t)] * env * np.exp(-3 * t)

    def click(f=1400.0):                                   # a puzzle piece going in
        t = tt(0.12)
        return np.sin(2 * np.pi * f * t) * np.exp(-70 * t) + 0.7 * np.sin(2 * np.pi * 240 * t) * np.exp(-40 * t) + 0.5 * (noise(0.12, 2) - noise(0.12, 8)) * np.exp(-120 * t)

    def tap():                                             # small work sounds
        t = tt(0.04)
        return (noise(0.04, 2) - noise(0.04, 7)) * np.exp(-150 * t) + 0.3 * np.sin(2 * np.pi * rng.uniform(1500, 2300) * t) * np.exp(-160 * t)

    def tone(m, d=1.2):                                    # a light going on
        t = tt(d)
        return (np.sin(2 * np.pi * hz(m) * t) + 0.3 * np.sin(2 * np.pi * hz(m) * 2 * t) * np.exp(-5 * t)) * np.exp(-3.2 * t) * np.minimum(1, t / 0.01)

    def shimmer(d=2.4):
        t = tt(d)
        out = np.zeros(len(t))
        for i in range(14):
            add(out, rng.uniform(0, d * 0.6), tone(int(rng.choice([84, 86, 89, 91, 93, 96])), 0.9), rng.uniform(0.3, 1.0))
        return out * np.clip((d - t) / 0.6, 0, 1)

    def whoosh(d=0.5, k=26):
        t = tt(d)
        return (noise(d, k) - 0.6 * noise(d, k * 5)) * np.sin(np.pi * t / d) ** 2.4

    S = {"impact": impact(), "page_turn": paper(), "puzzle_click": click(), "work_tap": tap(), "light_on": tone(81), "shimmer": shimmer(), "whoosh": whoosh()}

    # ---- cue points (the picture uses the same ones — src/config/cues.ts) --------------------------------
    click3 = [chunk[3][1] - 8 / FPS, chunk[3][1] + 10 / FPS]            # two pieces go in around "사람들을"
    rooms4 = [cut[4] + (end[4] - cut[4]) * f for f in (0.0, 0.25, 0.5, 0.75)]     # the four rooms, one after another
    lights8 = [chunk[8][0], chunk[8][1], chunk[8][1] + (chunk[8][2] - chunk[8][1]) * 0.55]
    stop8 = vend[8] + 0.15                                              # the question ends — silence
    hands10 = chunk[10][2]

    # ---- music ----------------------------------------------------------------------------------------------
    BAR = 2.6
    CH = [(41, (53, 57, 60, 65)), (40, (55, 60, 64, 67)), (38, (53, 57, 62, 65)), (34, (53, 58, 62, 65))]     # F, C/E, Dm, B♭ — bass, voicing

    def lane(points):
        ts, vs = zip(*points)
        return np.interp(T, ts, vs)

    quiet = stop8                                           # the music is gone from here …
    back = cut[9] + 0.05                                    # … until the conclusion begins
    L_piano = lane([(0, 0), (vend[1] - 0.2, 0), (vend[1] + 0.4, 0.55), (cut[4], 0.75), (cut[6], 0.9), (cut[7] - 0.1, 0.9), (cut[7] + 0.6, 0.4), (quiet - 0.3, 0.45), (quiet, 0.0),
                    (back - 0.01, 0.0), (back, 0.75), (cut[10], 0.82), (vend[10] + 0.3, 0.9), (total_s - 0.4, 0.0), (total_s, 0)])
    L_pad = lane([(0, 0.45), (cut[2], 0.6), (cut[6], 0.8), (cut[7] + 0.5, 0.55), (quiet - 0.4, 0.5), (quiet, 0.0), (back - 0.01, 0.0), (back + 0.3, 0.85), (cut[10], 0.9), (vend[10] + 0.3, 1.0), (total_s - 0.3, 0.0), (total_s, 0)])
    pn, pd, hi = np.zeros(N), np.zeros(N), np.zeros(N)
    b = 0
    while b * BAR < total_s:
        t0 = b * BAR
        bass, notes = CH[b % 4]
        full = t0 >= back - 0.1
        add(pd, t0 - 0.6, pad((bass + 12,) + notes[:3] + ((notes[1] + 12,) if full else ()), BAR + 1.6))
        add(pn, t0, piano(bass, 3.4, 0.7))
        order = (0, 1, 2, 3, 2, 1) if b % 2 == 0 else (0, 2, 1, 3, 1, 2)
        for i, k in enumerate(order):                       # a slow broken chord
            add(pn, t0 + 0.14 + i * (BAR - 0.3) / 6, piano(notes[k], 2.6, 0.5 if i else 0.62))
        if full:                                            # the melody an octave up, sparse
            add(hi, t0 + 0.14, piano(notes[3] + 12, 3.0, 0.5))
            add(hi, t0 + 0.14 + (BAR - 0.3) / 2, piano(notes[2] + 12, 2.6, 0.4))
        b += 1
    music = room(0.55 * pn * L_piano + 0.4 * hi * L_piano, 0.35) + 0.5 * pd * L_pad
    air = 0.03 * band(rng.uniform(-1, 1, N), 1500, 7000) * L_pad
    bed = music + air

    # ---- effects --------------------------------------------------------------------------------------------
    sfx = np.zeros(N)
    add(sfx, 0.0, S["impact"], 0.9)                         # the question
    add(sfx, 0.25, S["page_turn"], 0.14)
    add(sfx, cut[2] - 0.15, S["whoosh"], 0.1)
    add(sfx, cut[2] + 0.1, shimmer(1.8), 0.1)               # light
    add(sfx, cut[3] - 0.3, S["page_turn"], 0.2)
    for i, t0 in enumerate(click3):
        add(sfx, t0, click(1400.0 if i == 0 else 1250.0), 0.4)
    add(sfx, cut[4] - 0.3, S["page_turn"], 0.2)
    for i, t0 in enumerate(rooms4):                         # room after room
        add(sfx, t0 - 0.12, whoosh(0.3, 16), 0.1)
        add(sfx, t0, tone((77, 81, 84, 89)[i], 0.9), 0.12)
    for sc in (4, 5):                                       # quiet work
        tk = cut[sc] + 0.3
        while tk < end[sc] - 0.3:
            add(sfx, tk, tap(), rng.uniform(0.04, 0.09))
            tk += rng.uniform(0.12, 0.4)
    add(sfx, cut[5] - 0.15, S["whoosh"], 0.08)
    add(sfx, cut[6] - 0.3, S["page_turn"], 0.18)
    add(sfx, chunk[6][1], shimmer(1.6), 0.1)                # the door of light
    add(sfx, cut[7] - 0.2, whoosh(0.7, 60), 0.12)
    for i, t0 in enumerate(lights8):
        add(sfx, t0, tone((72, 76, 79)[i], 1.3), 0.16)
    add(sfx, chunk[8][2] + 0.3, impact(1.6), 0.4)           # the outline of the head appears
    add(sfx, cut[9], S["impact"], 0.5)
    add(sfx, chunk[9][2], impact(1.8), 0.45)
    add(sfx, cut[10] - 0.3, S["page_turn"], 0.12)
    add(sfx, hands10, S["shimmer"], 0.2)                    # the hands
    add(sfx, chunk[10][3], impact(2.0), 0.35)
    return bed, sfx, S


if __name__ == "__main__":
    main()
