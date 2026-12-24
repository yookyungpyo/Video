"""Sound for the film, synthesised (numpy only): public/audio/music.m4a (minimal percussion, ending tone) and
public/audio/sfx.m4a (pencil, thuds, clicks, swipes). Every cue is read from src/config/timeline.json — the same
numbers the picture uses — so sound and picture cannot drift apart.

    python scripts/build_audio.py          (needs numpy, and ffmpeg in PATH)
"""
import json, subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
T = json.loads((ROOT / "src/config/timeline.json").read_text())
SR, FPS, N = 48000, T["fps"], int(48000 * T["total"] / T["fps"])
rng = np.random.default_rng(7)
t_of = lambda frame: frame / FPS
SIL0, SIL1 = [t_of(v) for v in T["s07"]["silence"]]                    # the film holds its breath here: nothing sounds


def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-6)) ** 6) / np.sqrt(1 + (f / hi) ** 6)
    return np.fft.irfft(X * g, len(x))


def put(buf, at, sig, gain=1.0, pan=0.0):
    i = int(round(at * SR))
    if i >= N or i < 0:
        return
    sig = sig[: N - i]
    buf[0, i:i + len(sig)] += sig * gain * (1 - max(0, pan) * 0.6)
    buf[1, i:i + len(sig)] += sig * gain * (1 + min(0, pan) * 0.6)


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def kick(f0=52, drop=38, dur=0.32, d=0.09):
    t = np.arange(int(dur * SR)) / SR
    f = f0 + drop * np.exp(-t / 0.035)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(t), 0.003, d)


def rim(freq=1700, d=0.018):
    n = int(0.09 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) * 0.7 + band(rng.standard_normal(n), 900, 6000) * 0.5) * env(n, 0.001, d)


def shaker(d=0.022):
    n = int(0.07 * SR)
    return band(rng.standard_normal(n), 5000, 11000) * env(n, 0.004, d)


def thud(weight=1.0):
    """a box lands: low body + a short dull knock"""
    n = int(0.45 * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * np.cumsum(58 / weight ** 0.4 + 60 * np.exp(-t / 0.02)) / SR) * env(n, 0.002, 0.07 + 0.04 * weight)
    knock = band(rng.standard_normal(n), 150, 1400) * env(n, 0.001, 0.022)
    return body * 0.9 + knock * 0.55


def paper():
    n = int(0.12 * SR); t = np.arange(n) / SR
    return band(rng.standard_normal(n), 300, 3200) * env(n, 0.001, 0.02) * 0.8 + np.sin(2 * np.pi * 140 * t) * env(n, 0.002, 0.03) * 0.5


def click(freq=2600):
    n = int(0.05 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 1.51 * t)) * env(n, 0.0005, 0.008)


def scratch(dur, bright=1.0):
    """pencil on paper: a hiss that comes in short strokes"""
    n = int(dur * SR); t = np.arange(n) / SR
    hiss = band(rng.standard_normal(n), 1800 * bright, 7500 * bright)
    rate = 9 + 6 * rng.random()
    strokes = 0.35 + 0.65 * np.abs(np.sin(np.pi * rate * t + 2 * np.sin(2 * np.pi * 1.7 * t)))
    grain = 0.75 + 0.25 * band(rng.standard_normal(n), 20, 90) / 0.2
    edge = np.minimum(1, np.minimum(t, dur - t) / 0.03)
    return hiss * strokes * np.clip(grain, 0.3, 1.4) * edge


def swipe(dur=0.2, up=True):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n); out = np.zeros(n); k = 6
    for j in range(k):                                                   # a band of noise that glides
        a, b = int(n * j / k), int(n * (j + 1) / k)
        u = (j + 0.5) / k
        c = 900 * (5 ** (u if up else 1 - u))
        seg = band(np.pad(x[a:b], 400), c * 0.6, c * 1.6)[400:-400]
        out[a:b] = seg
    return out * np.sin(np.pi * t / dur) ** 1.5


def tone(freq, dur, d, vib=0.0):
    n = int(dur * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * freq * t + vib * np.sin(2 * np.pi * 5.5 * t)) * env(n, 0.012, d)


def reverb(x, wet=0.35):
    out = x.copy()
    for delay, g in ((0.043, 0.42), (0.071, 0.33), (0.113, 0.26), (0.167, 0.2), (0.233, 0.14), (0.311, 0.1)):
        k = int(delay * SR)
        out[:, k:] += x[:, :-k] * g * wet * 2
    return out


def music():
    m = np.zeros((2, N))
    beat = 0.5
    for b in range(int(T["total"] / FPS / beat)):
        t = b * beat
        scene = next(i for i, (a, z) in enumerate(T["scenes"]) if a <= t * FPS + 0.5 < z)
        if SIL0 - 0.05 <= t < SIL1 - 0.01:
            continue
        if scene == 0:                                # the hook: clicks only, the low hit comes with 벌
            if b % 2 == 0: put(m, t, rim(1500), 0.30)
            put(m, t + beat / 2, rim(2100), 0.14, 0.3)
        elif scene in (1, 2, 3, 4):                   # the work piles up
            put(m, t, kick(), 0.62 if b % 2 == 0 else 0.34)
            put(m, t + beat / 2, rim(1900 if b % 2 else 1500), 0.26, 0.25 if b % 2 else -0.25)
            if scene >= 3:
                for q in (0.25, 0.75): put(m, t + beat * q, shaker(), 0.10, -0.3)
        elif scene == 5:                              # the light-footed one: no weight in the beat
            put(m, t + beat / 2, rim(2300), 0.2, 0.3)
            for q in (0.0, 0.5): put(m, t + beat * q, shaker(0.03), 0.09, -0.3)
        elif scene == 6:
            put(m, t, kick(), 0.6 if b % 2 == 0 else 0.34)
            put(m, t + beat / 2, rim(1900), 0.24, 0.25)
        elif scene == 7:                              # after the silence: bare
            put(m, t, kick(48, 30), 0.6 if b % 2 == 0 else 0.0)
            put(m, t + beat / 2, rim(1500), 0.2, -0.25)
        elif scene == 8:                              # slowing down
            if b % 2 == 0: put(m, t, kick(48, 30), 0.52)
            if b % 4 == 2: put(m, t + beat / 2, rim(1300), 0.14)
        elif scene == 9 and t < t_of(T["s10"]["erase"][0]) and b % 4 == 0:
            put(m, t, kick(46, 24, 0.4, 0.12), 0.44)
    # the ending: one low tone with a short room around it
    end = np.zeros((2, N)); te = t_of(T["s10"]["tone"])
    for freq, g, d in ((55, 0.5, 0.5), (110, 0.22, 0.4), (164.8, 0.07, 0.3)):
        put(end, te, tone(freq, 1.1, d), g)
    put(end, te, kick(50, 30, 0.4, 0.12), 0.5)
    return m + reverb(end, 0.5)


def sfx():
    s = np.zeros((2, N))
    c = T
    # pencil: every time lines are drawn
    draws = [c["s01"]["man"], c["s01"]["bubble"], c["s01"]["trophy"], c["s02"]["draw"], c["s03"]["draw"], c["s04"]["draw"], c["s05"]["pile"], c["s05"]["sitter"],
             c["s06"]["draw"], c["s08"]["draw"], [c["s09"]["man"][0], c["s09"]["loadR"]], c["s10"]["draw"]]
    for a, b in draws:
        put(s, t_of(a), scratch((b - a) / FPS), 0.085, rng.uniform(-0.3, 0.3))
    put(s, t_of(c["s10"]["erase"][0]), scratch((c["s10"]["erase"][1] - c["s10"]["erase"][0]) / FPS, 0.45), 0.05)      # the lines go: a softer, duller rub
    for f in c["s03"]["checks"]:
        put(s, t_of(f), scratch(0.14, 1.3), 0.10, -0.4); put(s, t_of(f + 4), click(2400), 0.34, -0.4)
    for f in c["s03"]["newBoxes"]:
        put(s, t_of(f), scratch(0.16, 1.2), 0.07, -0.4)
    put(s, t_of(c["s01"]["rays"]), click(3100), 0.22, 0.3)
    # 벌: one deep hit, then nothing for a moment
    put(s, t_of(c["s01"]["slam"]), thud(2.2), 0.95); put(s, t_of(c["s01"]["slam"]), click(900), 0.3)
    put(s, t_of(c["s01"]["land"]), thud(0.9), 0.5, 0.3)
    # boxes
    for i, f in enumerate(c["s02"]["boxes"]):
        put(s, t_of(f), thud(1.0 + 0.05 * i), 0.62, -0.35 if i in (0, 2, 3, 5, 7) else 0.1)
    for i, f in enumerate(c["s03"]["slabs"]):
        put(s, t_of(f), paper(), 0.42, 0.4)
    for i, f in enumerate(c["s04"]["boxes"]):
        put(s, t_of(f - 9), swipe(0.3, True), 0.13, -0.5 if i % 2 == 0 else 0.5)
        put(s, t_of(f), thud(1.3 + 0.15 * i), 0.8)
    put(s, t_of(c["s05"]["settle"]), thud(1.9), 0.85)
    for i, (a, b) in enumerate(zip(c["s05"]["leave"], c["s05"]["land"])):
        put(s, t_of(a), swipe((b - a) / FPS, False), 0.13, 0.4)
        put(s, t_of(b), thud(1.4 + 0.1 * i), 0.72, -0.4)
    put(s, t_of(c["s09"]["loadL"]), thud(1.2), 0.5, -0.3); put(s, t_of(c["s09"]["loadR"]), click(2000), 0.2, 0.3)
    tip0, tip1 = c["s09"]["tip"]                                          # the scale goes down: a low tone that sinks with it
    n = int((tip1 - tip0) / FPS * SR); tt = np.arange(n) / SR
    creak = np.sin(2 * np.pi * np.cumsum(np.linspace(98, 73, n)) / SR) * np.sin(np.pi * tt / tt[-1]) ** 1.2
    put(s, t_of(tip0), creak, 0.13)
    # the light one: soft steps, a two-note whistle, and the airy lift of each box that is taken away
    for k in range(8):
        f = 450 + 26 * (k / 2 - 0.12)
        if 452 < f < 538: put(s, t_of(f), paper(), 0.13, 0.1)
    for f in c["s06"]["notes"]:
        put(s, t_of(f), tone(1568, 0.1, 0.05, 0.6), 0.05, 0.2); put(s, t_of(f) + 0.11, tone(1976, 0.16, 0.07, 0.8), 0.05, 0.2)
    for f in c["s06"]["lift"]:
        put(s, t_of(f), swipe(0.34, True), 0.1, 0.4)
    for f in (547.8, 560.8): put(s, t_of(f), paper(), 0.12, -0.4)
    put(s, t_of(556), thud(1.2), 0.42, 0.35)
    # scene changes: a light swipe (none into the silence)
    for i, (a, _) in enumerate(c["scenes"][1:], 1):
        if i != 7: put(s, t_of(a - 3), swipe(0.2, i % 2 == 0), 0.11)
    put(s, t_of(c["s05"]["split"] - 1), swipe(0.18, True), 0.1)
    for i, f in enumerate(c["s08"]["cuts"]):
        put(s, t_of(f - 1), swipe(0.2, i % 2 == 0), 0.1, -0.4 if i % 2 else 0.4)
    return s


def silence(x):
    """nothing at all while the two identical gifts appear"""
    g = np.ones(N); a, b = int(SIL0 * SR), int(SIL1 * SR); r = int(0.05 * SR)
    g[a - r:a] = np.linspace(1, 0, r); g[a:b] = 0; g[b:b + int(0.004 * SR)] = np.linspace(0, 1, int(0.004 * SR))
    return x * g


def lufs(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = out[out.rfind("Summary:"):]
    i = float(tail.split("I:")[1].split("LUFS")[0]); peak = float(tail.split("Peak:")[1].split("dBFS")[0])
    return i, peak


def save(path, x):
    y = np.clip(x, -1, 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y.T * 32767).astype("<i2").tobytes())


def main():
    out = ROOT / "public/audio"; out.mkdir(parents=True, exist_ok=True)
    m, s = silence(music()), silence(sfx())
    mix = m + s
    save(out / "mix.wav", mix / max(1.0, np.abs(mix).max()) * 0.5)
    i0, _ = lufs(out / "mix.wav")
    gain = 10 ** ((-16.0 - i0) / 20) * (0.5 / max(1.0, np.abs(mix).max()))
    limit = lambda x: np.tanh(x * gain / 0.84) * 0.84                       # peaks are rounded off below −1.5 dB
    total = limit(mix); share = np.divide(m, mix, out=np.full_like(m, 0.5), where=np.abs(mix) > 1e-9)
    save(out / "music.wav", total * np.clip(share, -4, 4)); save(out / "sfx.wav", total - total * np.clip(share, -4, 4))
    save(out / "mix.wav", total)
    i1, p1 = lufs(out / "mix.wav")
    for name in ("music", "sfx"):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(out / f"{name}.wav"), "-c:a", "aac", "-b:a", "256k", str(out / f"{name}.m4a")], check=True)
    sil = total[:, int(SIL0 * SR) + 200:int(SIL1 * SR) - 200]
    print(f"mix: {i1:.1f} LUFS integrated, true peak {p1:.1f} dBFS · silence {SIL0:.2f}–{SIL1:.2f} s: max sample {np.abs(sil).max():.6f}")
    (out / "mix.wav").unlink()


if __name__ == "__main__":
    main()
