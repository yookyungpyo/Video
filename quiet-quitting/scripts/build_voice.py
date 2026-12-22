#!/usr/bin/env python3
"""Put the narration on the film.

    python scripts/build_voice.py          (numpy; ffmpeg comes with Remotion)

reads   audio/narration/take-<x>.mp3 + words-<x>.json   the recorded take and its word times
        src/config/timeline.json  →  "voice": { take, units: [{ scene, words, at, anchor? }] }
writes  assets/audio/voice.m4a (+ .wav)                  the narration, every unit on its place, as long as the film
        src/config/voice.json                             when every caption word is spoken (the captions follow it),
                                                          and the spans of speech (music and effects duck under them)
        subtitles.srt

The take is never sped up, slowed down or shortened: it is only cut into its units in the real silences between
them (a cut needs at least 40 ms of silence) and each unit is moved as a whole.  `at` is the moment (seconds of the
film) at which the unit's first word is spoken — or, with `anchor`: k, its k-th word (0-based), so that a word can be
put exactly on a picture cue (the hard stop, the freeze, the shockwave, the last line).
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
SIL = -45.0     # dB: below this the take is silent
HOP = 0.005


def find_ffmpeg():
    for pat in ("ffmpeg", "ffmpeg.exe"):
        for h in sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", pat))):
            return h
    return shutil.which("ffmpeg") or sys.exit("ffmpeg not found (run npm install)")


FF = find_ffmpeg()


def decode(path):
    with tempfile.TemporaryDirectory() as td:
        w = os.path.join(td, "t.wav")
        subprocess.run([FF, "-loglevel", "error", "-y", "-i", path, "-ac", "1", "-ar", str(SR), w], check=True)
        with wave.open(w) as wf:
            return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(float) / 32768


def main():
    tlp = os.path.join(ROOT, "src", "config", "timeline.json")
    tl = json.load(open(tlp, encoding="utf-8"))
    v = tl["voice"]
    take = v["take"]
    words = json.load(open(os.path.join(ROOT, "audio", "narration", f"words-{take}.json"), encoding="utf-8"))["words"]
    x = decode(os.path.join(ROOT, "audio", "narration", f"take-{take}.mp3"))
    win = int(0.01 * SR)
    db = 20 * np.log10(np.sqrt(np.convolve(x ** 2, np.ones(win) / win, "same"))[:: int(HOP * SR)] + 1e-9)
    ix = lambda t: int(np.clip(round(t / HOP), 0, len(db) - 1))

    def pause_before(a):
        """the silence before word a: (start, end) in the take"""
        i0, i1 = ix(words[a - 1]["end"] - 0.5), ix(words[a]["start"] + 0.2)
        best, cur = (0, 0), 0
        for i in range(i0, i1):
            cur = cur + 1 if db[i] < SIL else 0
            if cur > best[0]:
                best = (cur, i)
        if best[0] * HOP < 0.04:
            sys.exit(f"no silence in the take before '{words[a]['text']}' — cannot cut there")
        return ((best[1] - best[0] + 1) * HOP, (best[1] + 1) * HOP)

    units = v["units"]
    first = [0]
    for u in units[:-1]:
        first.append(first[-1] + u["words"])
    if first[-1] + units[-1]["words"] != len(words):
        sys.exit(f"timeline.json speaks {first[-1] + units[-1]['words']} words, the take has {len(words)}")
    total = tl["scenes"][-1]["to"]
    N = int(round(total * SR))
    track = np.zeros(N)
    spans, spoken, boosts = [], {}, []          # spoken[scene] = [film time of every word]
    print(f"narration: take {take}, {len(x) / SR:.2f} s, {len(words)} words")
    for j, (u, a) in enumerate(zip(units, first)):
        # the unit in the take: from the middle of the silence before it to the middle of the silence after it
        if j == 0:
            i = 0
            while i < len(db) - 1 and db[i] < SIL:
                i += 1
            on, cut_in = i * HOP, max(0.0, i * HOP - 0.08)
        else:
            p = pause_before(a)
            on, cut_in = p[1], (p[0] + p[1]) / 2
        if j + 1 < len(units):
            p = pause_before(first[j + 1])
            off, cut_out = p[0], (p[0] + p[1]) / 2
        else:
            i = len(db) - 1
            while i > 0 and db[i] < SIL:
                i -= 1
            off = (i + 1) * HOP
            cut_out = min(len(x) / SR, off + 0.25)
        k = u.get("anchor", 0)
        shift = u["at"] - words[a + k]["start"]                       # film time = take time + shift
        seg = x[int(cut_in * SR): int(cut_out * SR)].copy()
        # the take gets quieter towards its low, slow lines: every unit is brought to the same loudness (level only)
        act = x[int(on * SR): int(off * SR)]
        lvl = 20 * np.log10(np.sqrt((act[np.abs(act) > 0.01] ** 2).mean()) + 1e-9)
        boost = float(np.clip(v.get("level", -18.0) - lvl, -3, 10))
        seg *= 10 ** (boost / 20)
        boosts.append(boost)
        f = int(0.012 * SR)
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
        i0 = int(round((cut_in + shift) * SR))
        if i0 < 0 or i0 + len(seg) > N:
            sys.exit(f"unit {j + 1} (scene {u['scene']}) does not fit into the film: {cut_in + shift:.2f}–{cut_out + shift:.2f} s")
        if spans and on + shift < spans[-1][1] + 0.12:
            sys.exit(f"unit {j + 1} (scene {u['scene']}) starts at {on + shift:.2f} s, before the unit before it has ended ({spans[-1][1]:.2f} s)")
        track[i0: i0 + len(seg)] += seg
        spans.append([round(on + shift, 3), round(off + shift, 3)])
        ws = [round(words[a + q]["start"] + shift, 3) for q in range(u["words"])]
        ws[0] = max(ws[0], round(on + shift, 3))
        spoken.setdefault(u["scene"], []).extend(ws)
        sc = tl["scenes"][u["scene"] - 1]
        note = "" if sc["from"] - 0.05 <= on + shift and off + shift <= sc["to"] + 0.25 else "   ← outside its scene"
        print(f"  scene {u['scene']:2d}  {on + shift:6.2f}–{off + shift:6.2f} s  ({off - on:.2f} s)  " + " ".join(f"{words[a + q]['text']}@{ws[q]:.2f}" for q in range(u["words"])) + note)

    # the captions: every line gets the times of its own words (seconds from the scene start)
    out = {"take": take, "spans": spans, "scenes": {}}
    srt = []
    for sc in tl["scenes"]:
        said = spoken.get(sc["n"], [])
        lines, q = [], 0
        for l in sc["captions"]["lines"]:
            if l.get("spoken") is False:
                lines.append(None)
                continue
            n = len(l["text"].split())
            if q + n > len(said):
                sys.exit(f"scene {sc['n']}: the captions have more words than the narration ('{l['text']}')")
            lines.append([round(t - sc["from"], 3) for t in said[q: q + n]])
            q += n
        if q != len(said):
            sys.exit(f"scene {sc['n']}: the narration speaks {len(said)} words, the captions show {q}")
        out["scenes"][str(sc["n"])] = lines
    for j, (s0, s1) in enumerate(spans):
        u, a = units[j], first[j]
        ts = lambda t: f"{int(t // 3600):02d}:{int(t // 60 % 60):02d}:{int(t % 60):02d},{int(round(t % 1 * 1000)):03d}"
        srt.append(f"{j + 1}\n{ts(s0)} --> {ts(s1 + 0.2)}\n{' '.join(w['text'] for w in words[a: a + u['words']])}\n")
    open(os.path.join(ROOT, "subtitles.srt"), "w", encoding="utf-8").write("\n".join(srt))
    json.dump(out, open(os.path.join(ROOT, "src", "config", "voice.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)

    # level: the take as it is, a little louder; only the few highest peaks are rounded off (no compression, no EQ but a rumble filter)
    X = np.fft.rfft(track)
    fq = np.fft.rfftfreq(len(track), 1 / SR)
    track = np.fft.irfft(X / (1 + (70 / np.maximum(fq, 1)) ** 4), len(track))
    g = v.get("gain", 1.0)
    y = track * g
    knee = 0.78
    over = np.abs(y) > knee
    y[over] = np.sign(y[over]) * (knee + (0.97 - knee) * np.tanh((np.abs(y[over]) - knee) / (0.97 - knee)))
    out_dir = os.path.join(ROOT, "assets", "audio")
    wpath = os.path.join(out_dir, "voice.wav")
    with wave.open(wpath, "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(np.repeat((np.clip(y, -1, 1) * 32767).astype(np.int16), 2).tobytes())
    subprocess.run([FF, "-loglevel", "error", "-y", "-i", wpath, "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-f", "mp4", os.path.join(out_dir, "voice.m4a")], check=True)

    # what the mix will be (the same ducking as src/Film.tsx): is the voice clear of the music and the effects?
    def load(name):
        p = os.path.join(out_dir, name + ".wav")
        if not os.path.exists(p):
            return None
        with wave.open(p) as wf:
            return np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(float).reshape(-1, 2).mean(1) / 32768
    bgm, sfx = load("bgm"), load("sfx")
    if bgm is not None and sfx is not None:
        t = np.arange(N) / SR
        env = np.zeros(N)
        for s0, s1 in spans:
            env = np.maximum(env, np.clip((t - s0) / v["attack"], 0, 1) * np.clip((s1 + v["release"] - t) / v["release"], 0, 1))
        a = tl["audio"]
        bed = bgm[:N] * a["bgmVolume"] * (1 - (1 - v["duckBgm"]) * env) + sfx[:N] * a["sfxVolume"] * (1 - (1 - v["duckSfx"]) * env)
        vv = y * v["volume"]
        rms = lambda z: 20 * np.log10(max(1e-9, np.sqrt((z ** 2).mean())))

        def speech_band(z):                                        # 250 Hz – 5 kHz: where speech is understood
            Z = np.fft.rfft(z)
            f_ = np.fft.rfftfreq(len(z), 1 / SR)
            return np.fft.irfft(Z / (1 + (250 / np.maximum(f_, 1)) ** 6) / (1 + (f_ / 5000) ** 6), len(z))
        vb, bb = speech_band(vv), speech_band(bed)
        worst = 99
        for (s0, s1), u, b in zip(spans, units, boosts):
            i, j2 = int(s0 * SR), int(s1 * SR)
            m = rms(vb[i:j2]) - rms(bb[i:j2])
            worst = min(worst, m)
            print(f"  scene {u['scene']:2d}  voice {rms(vv[i:j2]):6.1f} dB (levelled {b:+.1f})   music+effects {rms(bed[i:j2]):6.1f} dB   in the speech band: margin {m:5.1f} dB")
        print(f"voice peak {np.abs(vv).max():.2f}, mix peak {np.abs(vv + bed).max():.2f}, smallest margin {worst:.1f} dB")
    print(f"length {total:.2f} s — narration ends at {spans[-1][1]:.2f} s")


if __name__ == "__main__":
    main()
