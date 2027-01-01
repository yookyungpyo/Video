"""Sound sources, all synthesised: filtered noise, sine sweeps, short envelopes. Nothing is sampled."""
import subprocess, wave
import numpy as np

SR = 48000
rng = np.random.default_rng(30)
hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)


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


def lufs(path):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    tail = out[out.rfind("Summary:"):]
    return float(tail.split("I:")[1].split("LUFS")[0]), float(tail.split("Peak:")[1].split("dBFS")[0])


def save(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1).T * 32767).astype("<i2").tobytes())


