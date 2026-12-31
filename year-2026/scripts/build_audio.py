#!/usr/bin/env python3
"""The sound of the film, synthesised here on the film's own clock (30 fps) → public/sfx/mix.m4a

    python scripts/build_audio.py          (needs numpy, and ffmpeg in PATH)

Nothing is sampled or downloaded. A light bed at 104 BPM (soft kick, muted bass, plucked arpeggio, a pad) — warm and
major under Claude's five answers, a fourth lower and steadier under GPT's — drops out for the two moments the question
is asked, and ends on one held chord under the last sentence. The effects (keys, the send button, a tick for every line
that comes in, small notes for what the drawings do) are placed by frame number from src/timing.json."""
import json, subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
T = json.loads((ROOT / "src/timing.json").read_text())
SR, FPS, TOTAL = 48000, T["fps"], T["total"]
N = SR * TOTAL // FPS
rng = np.random.default_rng(2026)
F = lambda frame: frame / FPS
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
LEAD = 2048              # the film's encoder puts one AAC priming block in front of the sound; the track is cut by that much
CL, GP, BR, OUT = T["claude"], T["gpt"], T["bridge"], T["outro"]


def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-6)) ** 6) / np.sqrt(1 + (f / hi) ** 6)
    return np.fft.irfft(X * g, len(x))


def put(buf, at, sig, gain=1.0, pan=0.0):
    i = int(round(at * SR))
    if i >= N or i < 0: return
    sig = sig[: N - i]
    buf[0, i:i + len(sig)] += sig * gain * (1 - max(0, pan) * 0.6)
    buf[1, i:i + len(sig)] += sig * gain * (1 + min(0, pan) * 0.6)


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def piano(m, dur=2.4, vel=1.0):
    """a soft felt piano: a few partials, the high ones die first, a little stretch, a soft hammer"""
    f = hz(m); n = int(dur * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for k in range(1, 7):
        fk = f * k * (1 + 0.0004 * k * k)
        if fk > 9000: break
        x += np.sin(2 * np.pi * fk * t + 0.3 * k) * (0.9 ** k) / k ** (1.9 - 0.5 * vel) * np.exp(-t * (0.9 + 0.55 * k) * (1 + f / 900))
    x *= np.minimum(1, t / 0.006)
    x += band(rng.standard_normal(n), 300, 2500) * env(n, 0.001, 0.012) * 0.05
    return x * vel * 0.55


def strings(ms, dur, a=1.2, r=1.6):
    n = int(dur * SR); t = np.arange(n) / SR
    x = np.zeros(n)
    for i, m in enumerate(ms):
        f = hz(m)
        for det in (-0.004, 0.0, 0.005):
            ph = 2 * np.pi * f * (1 + det) * t + 0.9 * np.sin(2 * np.pi * (4.6 + 0.3 * i) * t + i) * np.minimum(1, t / 1.5) * 0.35
            x += np.sin(ph) + 0.33 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)
    x /= len(ms) * 3
    return x * np.minimum(1, t / a) ** 1.5 * np.minimum(1, np.maximum(0, dur - t) / r)


def kick(d=0.16):
    n = int(0.4 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(46 + 60 * np.exp(-t / 0.03)) / SR) * env(n, 0.003, d)


def shaker(d=0.03):
    n = int(0.12 * SR)
    return band(rng.standard_normal(n), 5000, 11000) * env(n, 0.004, d)


def step():
    n = int(0.16 * SR)
    return band(rng.standard_normal(n), 70, 520) * env(n, 0.004, 0.035) + band(rng.standard_normal(n), 1500, 4500) * env(n, 0.002, 0.012) * 0.12


def rustle(dur, lo=1800, hi=7000):
    n = int(dur * SR); t = np.arange(n) / SR
    grain = np.interp(t, np.linspace(0, dur, max(4, int(dur * 40))), rng.random(max(4, int(dur * 40))) ** 2)
    return band(rng.standard_normal(n), lo, hi) * grain * np.sin(np.pi * t / dur) ** 0.7


def whoosh(dur, lo=250, hi=5000, up=True):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n); out = np.zeros(n); k = 8
    for j in range(k):
        a, b = int(n * j / k), int(n * (j + 1) / k); u = (j + 0.5) / k; u = u if up else 1 - u
        c = lo * (hi / lo) ** u
        out[a:b] = band(np.pad(x[a:b], 600), c * 0.6, c * 1.6)[600:-600]
    return out * np.sin(np.pi * t / dur) ** 1.5


def thump(f0=70, d=0.12):
    n = int(0.5 * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f0 + 50 * np.exp(-t / 0.02)) / SR) * env(n, 0.003, d) + band(rng.standard_normal(n), 200, 1800) * env(n, 0.001, 0.02) * 0.25


def riser(dur, lo=200, hi=8000):
    n = int(dur * SR); t = np.arange(n) / SR
    tonal = np.sin(2 * np.pi * np.cumsum(110 * (4.0 ** (t / dur))) / SR) * 0.3 + np.sin(2 * np.pi * np.cumsum(165 * (4.0 ** (t / dur))) / SR) * 0.2
    return (whoosh(dur, lo, hi) * 0 + band(rng.standard_normal(n), lo, hi) * (t / dur) ** 2.5 * 0.8 + tonal * (t / dur) ** 2)


def impact():
    n = int(3.2 * SR); t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(36 + 80 * np.exp(-t / 0.06)) / SR) * env(n, 0.003, 0.9)
    crack = band(rng.standard_normal(n), 90, 4500) * env(n, 0.001, 0.07)
    air = band(rng.standard_normal(n), 200, 2200) * env(n, 0.01, 0.6) * 0.2
    return sub + crack * 0.7 + air


def hall(x, wet=0.3, decay=1.9):
    """a real room: the signal convolved with a decaying burst of noise (different for each ear)"""
    n = int(decay * 1.6 * SR); t = np.arange(n) / SR
    out = x * (1 - wet * 0.3)
    for ch in range(2):
        ir = band(rng.standard_normal(n), 150, 6500) * np.exp(-t * 6.9 / decay) * np.minimum(1, t / 0.012)
        ir /= np.sqrt((ir ** 2).sum())
        m = len(x[ch]) + n - 1; size = 1 << (m - 1).bit_length()
        out[ch] += np.fft.irfft(np.fft.rfft(x[ch], size) * np.fft.rfft(ir, size), size)[: len(x[ch])] * wet
    return out



def blip(m, d=0.12, a=0.003, bend=0.0):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(hz(m) * (1 + bend * t / d)) / SR) * env(n, a, d * 0.35)


def click(d=0.03, lo=1800, hi=9000):
    n = int(d * SR)
    return band(rng.standard_normal(n), lo, hi) * np.exp(-np.arange(n) / SR * 160)


def pluck(m, d=0.5, v=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m)
    return v * (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(4 * np.pi * f * t) * np.exp(-t * 9) + 0.2 * np.sin(6 * np.pi * f * t) * np.exp(-t * 16)) * np.exp(-t * 6.5) * np.minimum(1, t / 0.004)


def bass(m, d=0.42, v=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = hz(m)
    return v * np.tanh(1.6 * (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t))) * np.exp(-t * 5) * np.minimum(1, t / 0.006)


def pad(ms, d, a=0.8, r=1.2):
    n = int(d * SR); t = np.arange(n) / SR; out = np.zeros(n)
    for m in ms:
        for det in (-0.06, 0.05):
            out += np.sin(2 * np.pi * hz(m + det) * t + rng.random() * 6) + 0.25 * np.sin(4 * np.pi * hz(m + det) * t)
    e = np.minimum(1, t / a) * np.minimum(1, (d - t) / r)
    return out / (2 * len(ms)) * np.clip(e, 0, 1)


def pop(f0=420, d=0.09):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.6 * np.exp(-t * 60))) / SR) * np.exp(-t * 42)



# ───────────────────────────── music ─────────────────────────────
def music():
    b = np.zeros((2, N)); dry = np.zeros((2, N))
    bt = 60 / 104
    warm = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [59, 62, 67])]       # C  Am  F  G
    cool = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]       # Am F  C  G
    def part(t):
        f = t * FPS
        if f < 49: return ("warm", 0.0)
        if f < CL[0]: return ("warm", 0.45)                  # the question is out: only the arpeggio
        if f < CL[-1] - 6: return ("warm", 1.0)
        if f < GP[0] - 2: return ("cool", 0.0)               # asked again: silence under it
        if f < GP[-1] - 6: return ("cool", 1.0)
        return ("cool", 0.0)
    bar = 0; t0 = F(CL[0]) - 2 * 4 * bt
    while t0 + bar * 4 * bt < F(TOTAL):
        at0 = t0 + bar * 4 * bt; name, g0 = part(at0 + 0.01); root, tri = (warm if name == "warm" else cool)[bar % 4]
        full = g0 >= 0.9
        for k in range(8):
            at = at0 + k * bt / 2; _, g = part(at)
            if g <= 0 or at < 0: continue
            if full and k % 2 == 0: put(dry, at, kick(), (0.42 if name == "warm" else 0.5) * g)
            if full and k in (0, 3, 6): put(dry, at, bass(root - 12, 0.4), (0.34 if name == "warm" else 0.44) * g)
            if full and k % 2 == 1: put(dry, at, shaker(0.025), 0.08 * g, 0.3)
            m = [tri[0], tri[2], tri[1] + 12, tri[2], tri[0] + 12, tri[2], tri[1] + 12, tri[2] + 12][k]
            if (bar + k) % 3 != 2: put(b, at, pluck(m + (12 if name == "warm" else 0), 0.45), 0.2 * max(g, 0.5), 0.4 * ((k % 2) * 2 - 1))
        if g0 > 0 and at0 >= 0: put(b, at0, pad([root + 12, tri[0], tri[1], tri[2]], 4 * bt + 0.6, 0.5, 0.8), 0.2 * g0)
        bar += 1
    # the two questions: one soft chord each
    put(b, F(2), pad([48, 55, 60, 64], 2.6, 0.8, 1.2), 0.22)
    put(b, F(BR[0] + 2), pad([45, 52, 57, 60], 2.4, 0.4, 1.0), 0.3)
    # the end: the list over a held chord, then the sentence lands
    put(b, F(OUT[0]), pad([41, 53, 57, 60, 65], 2.6, 0.4, 1.0), 0.3)
    hit = F(OUT[0] + 74)
    for m, v in ((36, 1.0), (48, 0.95), (55, 0.8), (60, 0.85), (64, 0.8), (67, 0.75), (72, 0.7)): put(b, hit, piano(m, 4.4, v), 0.8, 0.2 * rng.standard_normal())
    put(b, hit, pad([48, 55, 60, 64, 67], 3.6, 0.05, 2.4), 0.4)
    for f, m in ((OUT[0] + 96, 76), (OUT[0] + 104, 79), (OUT[0] + 112, 84)): put(b, F(f), piano(m, 3.0, 0.5), 0.45, 0.15)
    return hall(b, 0.3, 1.9) + dry


# ───────────────────────────── effects ─────────────────────────────
def sfx():
    b = np.zeros((2, N))
    P = lambda f, sig, g=1.0, pan=0.0: put(b, F(f), sig, g, pan)
    # the question is typed and sent
    for i in range(19): P(5 + 1.9 * i, click(0.012, 1400 + 600 * rng.random(), 6000), 0.2 + 0.08 * rng.random(), 0.3 * rng.standard_normal())
    P(47, thump(130, 0.05), 0.5); P(47, click(0.03, 700, 4000), 0.45); P(52, whoosh(0.5, 400, 5000), 0.26)
    P(61, thump(100, 0.07), 0.3); P(66, blip(72, 0.12), 0.1)
    P(86 + 6, thump(82, 0.1), 0.62); P(86 + 6, click(0.04, 500, 3000), 0.4)                                # the stamp: real answers
    def item(s, D, last=False):
        P(s, whoosh(0.3, 500, 6000), 0.2); P(s + 5, thump(105, 0.06), 0.34); P(s + 5, click(0.02, 1500, 7000), 0.2)
        P(D + s - 9, whoosh(0.28, 5000, 500), 0.14)
    for i in range(5): item(CL[i], CL[i + 1] - CL[i]); item(GP[i], GP[i + 1] - GP[i])
    c = CL
    for f, m in ((c[1] + 38, 79), (c[1] + 65, 76)): P(f, pop(360, 0.07), 0.34, 0.3); P(f, blip(m, 0.08), 0.1, 0.3)       # 2: caught
    for g in range(3): P(c[2] + 58 + g * 7, click(0.03, 900, 5000), 0.3, -0.4 + 0.4 * g); P(c[2] + 72 + g * 7, blip(72 + [0, 4, 7][g], 0.14), 0.12, -0.4 + 0.4 * g)   # 3: three frames
    for i in range(5): P(c[3] + 18 + 56 * (0.5 - 0.5 * np.cos(np.pi * i / 4)) ** 0.75, blip(67 + [0, 2, 4, 7, 9][i], 0.12), 0.13, -0.5 + 0.25 * i)                    # 4: five fields
    for i in range(3): P(c[4] + 24 + i * 9, pop(420 + 60 * i, 0.07), 0.3)                                                                                              # 5: handed on
    for i in range(10): P(c[4] + 54 + ((i * 7) % 10) * 4, blip(79 + (i % 5) * 2, 0.05), 0.05, 0.6 * np.cos(i))
    # asked again
    P(BR[0] - 1, whoosh(0.7, 300, 5000), 0.4); P(BR[0] + 18, thump(130, 0.05), 0.5); P(BR[0] + 18, click(0.03, 700, 4000), 0.45); P(BR[0] + 10, thump(95, 0.07), 0.3)
    P(BR[0] + 30 + 6, thump(82, 0.1), 0.62); P(BR[0] + 30 + 6, click(0.04, 500, 3000), 0.4)
    g = GP
    for k in range(5): P(g[0] + 22 + 13 * (k + 1), blip(60 + [0, 2, 4, 7, 9][k], 0.1), 0.14, -0.4 + 0.2 * k); P(g[0] + 22 + 13 * (k + 1), thump(160, 0.03), 0.16)       # 01: steps
    P(g[1] + 46, thump(80, 0.1), 0.5); P(g[1] + 46, rustle(0.25, 1200, 6000), 0.24)                                                                                       # 02: the box gives way
    for i in range(4): P(g[1] + 62 + i * 8, pop(380 + 50 * i, 0.07), 0.3, 0.3)
    for i in range(8): P(g[2] + 20 + i * 7, pop(360 + 28 * i, 0.06), 0.24, -0.3 + 0.09 * i)                                                                               # 03: five names
    P(g[2] + 84, whoosh(1.2, 600, 3000), 0.1); P(g[2] + 118, blip(84, 0.2), 0.12, 0.4)
    for k in range(4): P(g[3] + 40 + 60 * k, thump(95, 0.08), 0.4); P(g[3] + 40 + 60 * k, whoosh(0.25, 800, 5000), 0.14); P(g[3] + 40 + 60 * k + 4, blip(64 + [0, 3, 5, 7][k], 0.2), 0.08)   # 04: four sentences
    for i in range(5): P(g[4] + 18 + 52 * (0.5 - 0.5 * np.cos(np.pi * i / 4)) ** 0.75, blip(64 + [0, 3, 5, 7, 10][i], 0.1), 0.13, -0.5 + 0.25 * i)                      # 05: the way through
    P(g[4] + 98, whoosh(0.9, 3000, 400), 0.22); P(g[4] + 126, thump(110, 0.06), 0.4)
    # the end
    for n in range(12): P(OUT[0] + 4 + n * 3, click(0.015, 1600, 6000), 0.16, -0.2)
    P(OUT[0] + 64, thump(90, 0.09), 0.5); P(OUT[0] + 74, impact(), 0.8); P(OUT[0] + 92, whoosh(0.7, 500, 6000), 0.2)
    return hall(b, 0.1, 0.9)


def lufs(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = out[out.rfind("Summary:"):]
    return float(tail.split("I:")[1].split("LUFS")[0]), float(tail.split("Peak:")[1].split("dBFS")[0])


def save(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1).T * 32767).astype("<i2").tobytes())


def main():
    out = ROOT / "public/sfx"; out.mkdir(parents=True, exist_ok=True)
    mix = music() * 0.9 + sfx()
    mix = np.concatenate([mix[:, LEAD:], np.zeros((2, LEAD))], axis=1)
    mix[:, -int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR)) ** 2
    wav = out / "mix.wav"
    save(wav, mix / np.abs(mix).max() * 0.5)
    i0, _ = lufs(wav)
    gain = 10 ** ((-14.2 - i0) / 20) * 0.5 / np.abs(mix).max()
    total = np.tanh(mix * gain / 0.8) * 0.8                        # peaks rounded off below −1.9 dB
    save(wav, total)
    i1, p1 = lufs(wav)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", str(out / "mix.m4a")], check=True)
    print(f"mix: {i1:.1f} LUFS integrated, true peak {p1:.1f} dBTP")
    wav.unlink()


if __name__ == "__main__":
    main()
