#!/usr/bin/env python3
"""The sound of the film: effects only, synthesised here, on the film's own clock (30 fps) → public/sfx/mix.m4a

    python scripts/build_audio.py          (needs numpy, and ffmpeg in PATH)

No music, no voice, no samples: every sound is made from noise, sine sweeps and short envelopes in this script, so
there is nothing to license. The cue list in sfx() follows the picture frame by frame. Scene 08 is silent but for two
blinks and one dry thump; scene 10 is the loudest thing in the film."""
import subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR, FPS, TOTAL = 48000, 30, 750
N = SR * TOTAL // FPS
rng = np.random.default_rng(25)
F = lambda frame: frame / FPS
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
LEAD = 2048              # the film's encoder puts one AAC priming block in front of the sound; the track is cut by that much
HIT, SPLASH, AWAKE, LAUNCH, NOTHING, THROW, IMPACT = 201, 243, 262, 362, 498, 646, 654
FOLD = (566, 575, 584, 593)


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
def sweep(f0, f1, d, shape=2.0):
    n = int(d * SR); t = np.linspace(0, 1, n)
    return np.sin(2 * np.pi * np.cumsum(f0 + (f1 - f0) * t ** shape) / SR) * np.sin(np.pi * t) ** 0.6


def sfx():
    b = np.zeros((2, N))
    P = lambda f, sig, g=1.0, pan=0.0: put(b, F(f), sig, g, pan)
    # 01 · one line, two circles; the push on the glasses; the glint; into the lens
    P(0, rustle(0.28, 1600, 6000), 0.5); P(0, whoosh(0.22, 800, 7000), 0.3)
    P(17, pop(300, 0.1), 0.6); P(17, thump(100, 0.07), 0.4)
    P(24, click(0.018, 2500, 9000), 0.4, 0.2); P(30, blip(96, 0.3, 0.002, 0.25), 0.12, 0.4); P(31, blip(103, 0.25), 0.08, 0.4)
    P(50, whoosh(0.33, 300, 7000), 0.36)
    # 02 · a sheet on the desk; a clock; the scribble that grows
    P(60, rustle(0.25, 900, 4000), 0.24)
    for f in (66, 74, 82, 90): P(f, click(0.015, 1800, 5000), 0.22 + 0.0 * f, 0.3 if (f // 8) % 2 else -0.3)
    P(72, rustle(0.85, 1800, 6500) * np.linspace(0.2, 1, int(0.85 * SR)), 0.3); P(77, thump(160, 0.04), 0.3)
    P(98, whoosh(0.25, 400, 6000), 0.3)
    # 03 · the thought; wind; the plane tumbling
    P(105, pop(520, 0.08), 0.4); P(107, whoosh(0.3, 1200, 5000), 0.12)
    P(116, whoosh(1.25, 300, 2600), 0.26)
    for i, f in enumerate(range(128, 153, 4)): P(f, rustle(0.07, 1500, 7000), 0.2, 0.5 * (i % 2 * 2 - 1))
    P(134, click(0.02, 3000, 9000), 0.45); P(134, thump(140, 0.05), 0.36)
    P(156, whoosh(0.28, 3000, 400), 0.2)
    # 04 · the wall, brick by brick; the plane comes in; it hits
    for i, f in enumerate(np.arange(166, 190, 2.0)): P(f, click(0.02, 500, 2600), 0.2, 0.3); P(f, thump(170 - 4 * i, 0.03), 0.16, 0.3)
    P(186, whoosh(0.3, 1500, 8000), 0.26, -0.4)
    P(HIT, rustle(0.09, 1200, 7000), 0.5, 0.2); P(HIT, thump(80, 0.11), 0.7); P(HIT + 3, thump(120, 0.05), 0.3)
    P(215, band(rng.standard_normal(int(0.4 * SR)), 80, 900) * np.linspace(0.3, 1, int(0.4 * SR)) ** 2, 0.3)
    # 05 · it falls; the splash; drops; he is sure
    P(230, sweep(1900, 520, 0.43, 1.4), 0.09)
    P(SPLASH, band(rng.standard_normal(int(0.55 * SR)), 600, 7000) * np.exp(-np.arange(int(0.55 * SR)) / SR * 7), 0.4); P(SPLASH, thump(110, 0.08), 0.4)
    for f, m in ((252, 84), (256, 89), (259, 81)): P(f, blip(m, 0.06, 0.002, 0.8), 0.1, 0.3)
    P(AWAKE - 2, whoosh(0.2, 600, 5000), 0.2); P(AWAKE + 3, pop(280, 0.1), 0.55); P(AWAKE + 3, thump(95, 0.07), 0.4)
    P(277, whoosh(0.4, 300, 6000), 0.3)
    # 06 · talk, talk, talk — three signs, bigger gestures; the other one lifts his plane and throws it
    for i, f in enumerate(np.arange(292, 352, 2.5)): P(f + 0.5 * rng.random(), blip(64 + [0, 4, 7, 2, 9, 5][i % 6] + 3 * (i // 8), 0.045, 0.004, 0.3), 0.07 + 0.002 * i, -0.4)
    for f, m in ((300, 76), (315, 79), (330, 83)): P(f, pop(420 + 8 * (m - 76) * 5, 0.07), 0.4, 0.1)
    P(304, whoosh(0.18, 800, 6000), 0.16); P(326, thump(100, 0.08), 0.6); P(326, click(0.03, 800, 5000), 0.3); P(331, pop(260, 0.08), 0.4)
    P(344, click(0.02, 1500, 6000), 0.3, 0.4)
    P(LAUNCH, rustle(0.1, 1500, 7000), 0.4, 0.3); P(LAUNCH, whoosh(0.42, 500, 8000), 0.44)
    # 07 · it simply flies. Then nothing.
    n = int(1.7 * SR); P(377, band(rng.standard_normal(n), 900, 3200) * (0.55 + 0.45 * np.sin(2 * np.pi * 1.6 * np.arange(n) / SR)) * np.sin(np.pi * np.linspace(0, 1, n)) ** 0.7, 0.1, 0.0)
    P(384, sweep(900, 420, 0.22, 1.0), 0.06, -0.3); P(380, pop(340, 0.06), 0.22)
    # 08 · silence: two blinks, one dry thump
    P(436, whoosh(0.5, 4000, 300), 0.2)
    P(484, click(0.012, 2500, 7000), 0.1); P(493, click(0.012, 2500, 7000), 0.1)
    P(NOTHING + 6, thump(62, 0.2), 0.8); P(NOTHING + 6, click(0.03, 300, 1500), 0.3)
    # 09 · the sheet; four folds; a line through the excuse
    P(554, rustle(0.22, 1200, 6000), 0.3); P(555, whoosh(0.26, 400, 6000), 0.26)
    for i, f in enumerate(FOLD): P(f, rustle(0.2, 1800 + 300 * i, 8000), 0.34, -0.3 + 0.2 * i); P(f + 6, click(0.02, 2000 + 400 * i, 9000), 0.42, -0.3 + 0.2 * i); P(f + 6, thump(200 + 30 * i, 0.03), 0.2)
    P(581, whoosh(0.2, 1500, 8000), 0.3)
    P(590, sweep(180, 520, 0.75, 2.0), 0.07); P(601, pop(380, 0.08), 0.4)
    # 10 · everything into the hand — thrown — the world turns blue
    P(617, riser(0.97), 0.55); P(617, sweep(60, 150, 0.97, 2.0), 0.16)
    P(THROW, whoosh(0.3, 500, 9000), 0.6)
    P(IMPACT, impact(), 1.5); P(IMPACT, thump(48, 0.35), 0.9); P(IMPACT + 1, whoosh(0.55, 6000, 300), 0.5)
    P(664, whoosh(0.4, 400, 9000), 0.5)
    P(675, thump(90, 0.09), 0.75); P(681, thump(110, 0.08), 0.8); P(681, click(0.03, 900, 5000), 0.3); P(687, impact(), 1.1)
    for i, f in enumerate((700, 703, 706)): P(f, thump(150 + 25 * i, 0.05), 0.5); P(f, click(0.02, 1500, 7000), 0.3)
    P(737, rustle(0.36, 1600, 6000), 0.2)
    out = hall(b, 0.12, 0.9)
    t = np.arange(N) / SR
    gate = np.ones(N)
    for a, z in ((442, 482), (486, 492), (496, NOTHING + 5), (NOTHING + 22, 561)):       # the stillness of scene 08
        gate *= 1 - np.clip((t - F(a)) / 0.03, 0, 1) * (1 - np.clip((t - F(z)) / 0.02, 0, 1))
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
    out = ROOT / "public/sfx"; out.mkdir(parents=True, exist_ok=True)
    mix = sfx()
    mix = np.concatenate([mix[:, LEAD:], np.zeros((2, LEAD))], axis=1)
    wav = out / "mix.wav"
    save(wav, mix / np.abs(mix).max() * 0.5)
    i0, _ = lufs(wav)
    gain = 10 ** ((-17.5 - i0) / 20) * 0.5 / np.abs(mix).max()
    total = np.tanh(mix * gain / 0.8) * 0.8                        # peaks rounded off below −1.9 dB
    save(wav, total)
    i1, p1 = lufs(wav)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", str(out / "mix.m4a")], check=True)
    print(f"sfx: {i1:.1f} LUFS integrated, true peak {p1:.1f} dBTP")
    wav.unlink()


if __name__ == "__main__":
    main()
