#!/usr/bin/env python3
"""The sound of the film: effects only, synthesised here, on the film's own clock (30 fps) → public/audio/sfx.m4a

    python scripts/build_audio.py          (needs numpy, and ffmpeg in PATH)

No music, no voice, no samples: every sound is made from noise, sine sweeps and short envelopes in this script, so there
is nothing to license. The cue list in sfx() follows the picture frame by frame; where the film wants silence (the start
of scene 02, after the question, before "응.", the realisation, the last half second of scene 09, the final question)
the track is silent."""
import subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR, FPS, TOTAL = 48000, 30, 990
N = SR * TOTAL // FPS
rng = np.random.default_rng(33)
F = lambda frame: frame / FPS
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
LEAD = 2048              # the film's encoder puts one AAC priming block in front of the sound; the track is cut by that much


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
    f = hz(m) * (1 + bend * t / d)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, a, d * 0.35)


def click(d=0.03, lo=1800, hi=9000):
    n = int(d * SR)
    return band(rng.standard_normal(n), lo, hi) * np.exp(-np.arange(n) / SR * 160)


def pop(f0=420, d=0.09):
    n = int(d * SR); t = np.arange(n) / SR
    return np.sin(2 * np.pi * np.cumsum(f0 * (1 + 1.6 * np.exp(-t * 60))) / SR) * np.exp(-t * 42)


def hum(dur, f0, f1):
    """a motor: a low buzz whose pitch runs up"""
    n = int(dur * SR); f = np.linspace(f0, f1, n); ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)) * (0.7 + 0.3 * np.sin(2 * np.pi * np.cumsum(f / 6) / SR)) * np.minimum(1, np.arange(n) / (0.08 * SR))


def creak(dur):
    """a door: friction that slides up in pitch"""
    n = int(dur * SR); t = np.arange(n) / SR
    f = 90 + 70 * t / dur + 12 * np.sin(2 * np.pi * 7 * t)
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return band(saw, 200, 2600) * np.sin(np.pi * t / dur) ** 0.7 + 0.25 * rustle(dur, 500, 3000)


# ───────────────────────────── effects ─────────────────────────────
def sfx():
    b = np.zeros((2, N))
    P = lambda f, sig, g=1.0, pan=0.0: put(b, F(f), sig, g, pan)
    # 01 · the star bursts open; four things are shot out; they circle; the camera goes in
    P(0, pop(360, 0.14), 0.7); P(0, thump(90, 0.1), 0.5)
    for i, f in enumerate((8, 13, 18, 23)): P(f, whoosh(0.22, 500, 6000), 0.22, -0.5 + 0.33 * i); P(f + 2, pop(520 + 60 * i, 0.07), 0.3, -0.5 + 0.33 * i)
    P(34, whoosh(0.9, 400, 3500), 0.16); P(58, whoosh(0.45, 300, 7000), 0.3)
    # 02 · everything is gone: only two small dry clicks
    P(77, click(0.02), 0.3); P(91, click(0.025), 0.36)
    P(116, whoosh(0.28, 400, 6000), 0.32)
    # 03 · the treadmill: a motor that runs up, footfalls that get faster, paper — and a dead stop at frame 186
    P(120, hum(2.2, 46, 96), 0.11)
    t = np.arange(0, 66, 0.05); phase = 0.5 * t + 0.42 * t * t / 66
    steps = [120 + t[i] for i in range(1, len(t)) if int(phase[i] / np.pi) != int(phase[i - 1] / np.pi)]
    for k, f in enumerate(steps): P(f, thump(120, 0.05), 0.4, 0.2 * ((k % 2) * 2 - 1)); P(f, click(0.02, 600, 3000), 0.14); P(f + 1.5, rustle(0.07, 1500, 6000), 0.12, 0.2)
    P(186, thump(70, 0.12), 0.55); P(186, click(0.04, 300, 2000), 0.3)
    P(193, whoosh(0.28, 400, 6000), 0.3)
    # 04 · keys, sheets, the pile: faster and faster
    for f in np.arange(204, 338, 2.5): P(f + 0.6 * rng.random(), click(0.018, 2200, 8000), 0.1 + 0.06 * rng.random(), -0.3)
    shots = []; tt, gap = 208.0, 20.0
    while tt < 340: shots.append(round(tt)); tt += gap; gap = max(3, gap * 0.86)
    for i, f in enumerate(shots): P(f, rustle(0.12, 1500, 7000), 0.2, 0.1); P(f + 9, thump(150, 0.035), 0.16 + 0.004 * i, 0.4); P(f + 9, click(0.03, 500, 2500), 0.12, 0.4)
    P(300, whoosh(1.3, 200, 5000), 0.2); P(338, whoosh(0.32, 300, 8000), 0.36)
    # 05 · the pen; the rabbit wakes, jumps, lands in the game — and goes on jumping
    P(360, rustle(1.27, 1400, 5200), 0.22, -0.2)
    for f in (366, 372, 379, 385, 391): P(f, click(0.02, 900, 3000), 0.1, -0.2)
    P(400, pop(700, 0.05), 0.22); P(405, pop(300, 0.08), 0.26)
    P(413, whoosh(0.45, 500, 6000), 0.3); P(413, blip(72, 0.3, 0.01, 0.9), 0.16)
    P(429, pop(600, 0.07), 0.4, 0.3)
    hop = lambda f, g=1.0, pan=0.3: (P(f, blip(79, 0.11, 0.004, 0.5), 0.1 * g, pan), P(f + 12.5, click(0.02, 800, 3000), 0.1 * g, pan))
    for f in range(429, 481, 16): hop(f)
    P(480, whoosh(0.4, 300, 7000), 0.3)
    # 06 · out of the phone; the question lands; then nothing
    P(492, whoosh(0.3, 6000, 400), 0.3)
    for f in (493, 509): hop(f, 0.7, 0.0)
    P(506, impact(), 0.5); P(509, click(0.02, 2500, 9000), 0.3, -0.3); P(512, pop(240, 0.05), 0.3, -0.2); P(527, pop(240, 0.05), 0.22, -0.2)
    # 07 · stillness; a nod; the star on her palm
    P(566, click(0.02), 0.3); P(587, pop(760, 0.09), 0.5, -0.4); P(588, blip(88, 0.22), 0.1, -0.4)
    # 08 · the two lenses; then the hit, and silence
    P(630, whoosh(0.2, 5000, 500), 0.2)
    for f in (637, 653): hop(f, 0.6, -0.4)
    for f in range(636, 660, 9): P(f, rustle(0.08, 1500, 6000), 0.12, 0.4); P(f + 6, thump(160, 0.03), 0.12, 0.4)
    P(660, impact(), 0.9)
    P(677, whoosh(0.25, 300, 6000), 0.24)
    # 09 · plan after plan; the wall closes; the keys stop; half a second of nothing
    for f in np.arange(686, 782, 2.5): P(f + 0.6 * rng.random(), click(0.018, 2200, 8000), 0.08, -0.1)
    n9 = 15
    for r in range(n9): f = 704 + r * 6; P(f - 5, rustle(0.1, 1500, 7000), 0.14); P(f, thump(130 - 3 * r, 0.05), 0.24 + 0.012 * r, -0.5 + r / (n9 - 1)); P(f, click(0.03, 400, 2200), 0.14)
    P(704 + (n9 - 1) * 6, impact(), 0.95)
    # 10 · the door; the plan falls; one step
    P(816, whoosh(0.5, 200, 2500), 0.14); P(832, thump(100, 0.06), 0.3)
    P(840, creak(0.8), 0.26); P(862, thump(85, 0.08), 0.3, 0.3)
    P(848, rustle(0.75, 1200, 6000), 0.12, 0.2); P(872, click(0.04, 500, 2500), 0.26, 0.2)
    P(866, whoosh(0.4, 600, 6000), 0.16, 0.2); P(866, blip(79, 0.14, 0.004, 0.6), 0.08, 0.2)
    P(912, thump(95, 0.09), 0.75, -0.1); P(912, click(0.03, 400, 1800), 0.3, -0.1)
    out = hall(b, 0.12, 0.9)
    t = np.arange(N) / SR
    gate = np.ones(N)
    for a, z in ((72, 76), (187, 192), (532, 565), (663, 676), (800, 815), (930, 990)):     # the silences the film asks for
        gate *= 1 - np.clip((t - F(a)) / 0.02, 0, 1) * (1 - np.clip((t - F(z)) / 0.02, 0, 1))
    return out * gate


def lufs(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = out[out.rfind("Summary:"):]
    return float(tail.split("I:")[1].split("LUFS")[0]), float(tail.split("Peak:")[1].split("dBFS")[0])


def save(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1).T * 32767).astype("<i2").tobytes())


def main():
    out = ROOT / "public/audio"; out.mkdir(parents=True, exist_ok=True)
    mix = sfx()
    mix = np.concatenate([mix[:, LEAD:], np.zeros((2, LEAD))], axis=1)
    wav = out / "sfx.wav"
    save(wav, mix / np.abs(mix).max() * 0.5)
    i0, _ = lufs(wav)
    gain = 10 ** ((-19.0 - i0) / 20) * 0.5 / np.abs(mix).max()
    total = np.tanh(mix * gain / 0.8) * 0.8                        # peaks rounded off below −1.9 dB
    save(wav, total)
    i1, p1 = lufs(wav)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", str(out / "sfx.m4a")], check=True)
    print(f"sfx: {i1:.1f} LUFS integrated, true peak {p1:.1f} dBTP")
    wav.unlink()


if __name__ == "__main__":
    main()
