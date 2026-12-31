#!/usr/bin/env python3
"""The sound of THE ART OF MARKETING, synthesised on the film's own clock (30 fps) → public/audio/soundtrack.m4a

    python scripts/build_audio.py          (needs numpy, and ffmpeg in PATH)

Nothing here is sampled or downloaded: the music (a minimal electronic bed at 112 BPM — muted bass, a soft kick, a
pluck, a warm pad) and every effect are made from sine waves, noise and envelopes in this script, so there is nothing
to license. The cue list in sfx() follows the picture frame by frame. No voice."""
import subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
SR, FPS, TOTAL = 48000, 30, 900
N = SR * TOTAL // FPS
rng = np.random.default_rng(9)
F = lambda frame: frame / FPS
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)
LEAD = 2048              # the film's encoder puts one AAC priming block in front of the sound; the track is cut by that much
PASS, SHUTTER, DIFFER, KNOT, TIGHT, WORD = 304, 414, 628, 717, 735, 822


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


# ───────────────────────────── music ─────────────────────────────
def music():
    b = np.zeros((2, N)); dry = np.zeros((2, N))
    bt = 60 / 112
    prog = [(45, [57, 60, 64]), (41, [57, 60, 65]), (48, [55, 60, 64]), (43, [55, 59, 62])]       # Am  F  C  G
    def level(t):                                    # how much of the bed is there: full when the film runs, nearly gone for the memory
        f = t * FPS
        if f < 8: return 0.0
        if f < 420: return 1.0
        if f < 555: return 0.0
        if f < 646: return 0.9
        if f < 692: return 0.0
        if f < 765: return 0.75
        return 0.0
    bar = 0; t0 = 0.27
    while t0 + bar * 4 * bt < 25.6:
        at0 = t0 + bar * 4 * bt; root, tri = prog[bar % 4]
        for k in range(8):
            at = at0 + k * bt / 2; g = level(at)
            if g <= 0: continue
            if k % 2 == 0: put(dry, at, kick(), 0.5 * g)
            if k in (0, 3, 6): put(dry, at, bass(root - 12 if k else root - 12, 0.4), 0.42 * g, 0.0)
            if k % 2 == 1: put(dry, at, shaker(0.025), 0.1 * g, 0.3)
            m = [tri[0], tri[2], tri[1] + 12, tri[2], tri[0] + 12, tri[2], tri[1] + 12, tri[2] + 12][k]
            if (bar + k) % 3 != 2: put(b, at, pluck(m + 12, 0.45), 0.2 * g, 0.4 * ((k % 2) * 2 - 1))
        if level(at0) > 0: put(b, at0, pad([root + 12, tri[0], tri[1], tri[2]], 4 * bt + 0.6, 0.5, 0.8), 0.2 * level(at0))
        bar += 1
    # 06 · the memory: only a warm chord and three slow notes
    put(b, F(424), pad([45, 57, 60, 64, 69], 4.6, 1.2, 1.6), 0.36)
    for f, m, v in ((444, 72, 0.5), (462, 76, 0.5), (486, 79, 0.55), (500, 84, 0.5)): put(b, F(f), piano(m, 3.0, v), 0.5, 0.1)
    # 09 · the sign: one chord, held; the word lands on it
    put(b, F(772), pad([41, 53, 57, 60, 65], 2.2, 0.5, 0.9), 0.3)
    for m, v in ((36, 1.0), (48, 0.95), (55, 0.8), (60, 0.85), (64, 0.8), (67, 0.75), (72, 0.7)): put(b, F(WORD + 6), piano(m, 4.2, v), 0.8, 0.2 * rng.standard_normal())
    put(b, F(WORD + 6), pad([48, 55, 60, 64, 67], 3.4, 0.05, 2.4), 0.4)
    return hall(b, 0.3, 1.9) + dry


# ───────────────────────────── effects ─────────────────────────────
def sfx():
    b = np.zeros((2, N))
    P = lambda f, sig, g=1.0, pan=0.0: put(b, F(f), sig, g, pan)
    P(0, whoosh(0.3, 600, 8000), 0.5, -0.3); P(8, whoosh(0.55, 5000, 300), 0.22)                 # the line shoots in; the camera pulls back
    P(9, rustle(0.8, 1400, 5200), 0.2); P(30, thump(110, 0.06), 0.3)                             # ink; the mattress is there
    P(58, whoosh(0.5, 300, 6000), 0.34, 0.3); P(74, whoosh(0.7, 3000, 300), 0.24)                # the edge lifts off; the room opens
    P(88, rustle(0.5, 1500, 5000), 0.12); P(98, whoosh(0.5, 400, 2500), 0.12)                    # rays; the stretch
    P(126, whoosh(0.4, 800, 3000), 0.12); P(153, whoosh(0.45, 300, 7000), 0.34)                  # the underline; the sweep
    for i, f in enumerate((170, 173, 176, 179, 182, 185)): P(f, click(0.02, 2500, 9000), 0.3, -0.2 + 0.08 * i); P(f, blip(84 + i, 0.04), 0.05)
    P(178, whoosh(0.4, 5000, 400), 0.2)
    P(224, np.sin(2 * np.pi * np.cumsum(np.linspace(180, 520, int(0.36 * SR))) / SR) * np.linspace(0.2, 1, int(0.36 * SR)) ** 2, 0.1)   # the lace is pulled taut
    P(235, thump(240, 0.035), 0.4); P(235, whoosh(0.45, 600, 7000), 0.34, 0.3)                   # … and let go
    f = 252.0
    while f < 330:                                                                               # footfalls, faster towards the pass
        P(f, thump(130, 0.045), 0.26, 0.15); P(f, click(0.02, 500, 2500), 0.1, 0.15)
        f += 5.1 if f < 286 else (4.0 if f < 312 else 6.5)
    P(PASS - 6, whoosh(0.2, 400, 6000), 0.2); P(PASS, impact(), 0.9)                             # the pass
    P(330, whoosh(0.5, 300, 5000), 0.3)                                                          # the track curls into a circle
    for i in range(10): P(352 + i * 2.2, click(0.012, 3000, 9000), 0.12, 0.3)                    # the lens: fine mechanical steps
    P(350, band(rng.standard_normal(int(0.9 * SR)), 900, 2600) * np.sin(np.pi * np.linspace(0, 1, int(0.9 * SR))) * 0.5, 0.07, 0.3)
    P(394, thump(180, 0.03), 0.14)
    P(SHUTTER, click(0.012, 1500, 7000), 0.6); P(SHUTTER + 2.2, click(0.03, 700, 5000), 0.7); P(SHUTTER + 2.2, thump(210, 0.03), 0.4)   # the shutter
    P(452, whoosh(1.4, 300, 1400), 0.05)                                                         # she goes up
    P(538, whoosh(0.5, 4000, 300), 0.22)                                                         # the frame comes apart
    for f in (564, 569, 574, 591, 595): P(f, click(0.02, 900, 4000), 0.26, -0.4 if f < 580 else 0.4); P(f, thump(200, 0.025), 0.12, -0.4 if f < 580 else 0.4)
    for f in (606, 609, 612): P(f, blip(88, 0.05), 0.05)
    P(DIFFER, thump(95, 0.08), 0.5); P(DIFFER, click(0.03, 600, 3000), 0.2)
    P(648, whoosh(0.62, 300, 6000), 0.3)                                                         # into the gap
    P(678, rustle(0.5, 1400, 5000), 0.12)                                                        # the hands
    n = int((F(KNOT) - F(694)) * SR); P(694, np.sin(2 * np.pi * np.cumsum(np.linspace(140, 330, n)) / SR) * np.linspace(0, 1, n) ** 2, 0.09)   # rising tension
    P(KNOT, whoosh(0.3, 800, 5000), 0.2); P(KNOT + 6, rustle(0.25, 1200, 5000), 0.2)
    P(TIGHT, impact(), 0.85); P(TIGHT, click(0.03, 900, 5000), 0.45)                             # the knot bites
    P(750, whoosh(0.9, 4500, 250), 0.3)                                                          # into the knot, out to the sign
    P(800, whoosh(1.2, 900, 2600), 0.05)
    P(WORD + 6, impact(), 1.0)                                                                   # 마케팅이다.
    P(888, whoosh(0.4, 500, 6000), 0.22, -0.3)                                                   # the line sets off again
    out = hall(b, 0.14, 1.0)
    t = np.arange(N) / SR
    gate = np.ones(N)
    for a, z in ((651 + 19, 676),):                                                              # the held breath before the hands
        gate *= 1 - np.clip((t - F(a)) / 0.03, 0, 1) * (1 - np.clip((t - F(z)) / 0.03, 0, 1))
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
    mix = music() + sfx()
    t = np.arange(N) / SR
    mix *= 1 - np.clip((t - F(668)) / 0.05, 0, 1) * (1 - np.clip((t - F(677)) / 0.05, 0, 1))      # 22.3 s: a short silence
    mix = np.concatenate([mix[:, LEAD:], np.zeros((2, LEAD))], axis=1)
    wav = out / "soundtrack.wav"
    save(wav, mix / np.abs(mix).max() * 0.5)
    i0, _ = lufs(wav)
    gain = 10 ** ((-12.7 - i0) / 20) * 0.5 / np.abs(mix).max()
    total = np.tanh(mix * gain / 0.8) * 0.8                        # peaks rounded off below −1.9 dB
    save(wav, total)
    i1, p1 = lufs(wav)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", str(out / "soundtrack.m4a")], check=True)
    print(f"soundtrack: {i1:.1f} LUFS integrated, true peak {p1:.1f} dBTP")
    wav.unlink()


if __name__ == "__main__":
    main()
