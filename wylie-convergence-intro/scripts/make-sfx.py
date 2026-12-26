#!/usr/bin/env python3
"""Synthesises every sound effect of the intro (no samples, no licences).
Usage: python3 scripts/make-sfx.py   -> public/audio/*.wav
The ending cue times below mirror ENDING in src/config.ts (24 fps).
"""
import os
import wave
import numpy as np

SR, FPS = 48000, 24
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "public", "audio")
rng = np.random.default_rng(2027)


def t_(d): return np.arange(int(SR * d)) / SR
def osc(f): return np.sin(2 * np.pi * np.cumsum(f) / SR)
def noise(n): return rng.standard_normal(n)


def band(x, lo, hi):
    """FFT band-pass with soft edges."""
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 6) / (1 + (f / hi) ** 6)
    return np.fft.irfft(X * g, len(x))


def reverb(x, secs, wet, bright=5000):
    """Stereo convolution with decaying noise. x: mono -> (n, 2)."""
    n = int(SR * secs); env = np.exp(-6.0 * np.arange(n) / n)
    size = len(x) + n; out = np.zeros((size, 2)); out[:len(x)] += x[:, None]
    X = np.fft.rfft(x, size)
    for c in (0, 1):
        ir = band(noise(n), 120, bright) * env; ir /= np.sqrt((ir ** 2).sum())
        out[:, c] += wet * np.fft.irfft(X * np.fft.rfft(ir, size), size)
    return out


def save(name, x, peak):
    if x.ndim == 1: x = np.stack([x, x], 1)
    x = x / np.abs(x).max() * peak
    n = min(len(x), int(SR * 0.02)); x[-n:] *= np.linspace(1, 0, n)[:, None]
    with wave.open(os.path.join(OUT, name + ".wav"), "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    print(f"{name:10s} {len(x) / SR:5.2f}s")


def put(buf, x, at, g=1.0):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n > 0: buf[i:i + n] += x[:n] * g


def step(weight=1.0):
    t = t_(0.22)
    low = np.sin(2 * np.pi * (62 + 50 * np.exp(-t * 60)) * t) * np.exp(-t * 26)
    return (low + 0.35 * band(noise(len(t)), 500, 2600) * np.exp(-t * 60)) * weight


def boom(d=3.5, f0=95, f1=31):
    t = t_(d); body = osc(f1 + (f0 - f1) * np.exp(-t * 7)) * np.exp(-t * 1.5)
    return np.tanh(2.2 * body) * 0.8 + band(noise(len(t)), 60, 3500) * np.exp(-t * 9) * 0.7


def beat():
    b = np.zeros(int(SR * 0.6)); t = t_(0.3)
    lub = osc(48 + 34 * np.exp(-t * 40)) * np.exp(-t * 16)
    put(b, lub, 0); put(b, lub, 0.19, 0.65); return b


def bell(f, d, dec):
    t = t_(d)
    return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t * dec * k)
               for m, a, k in ((1, 1, 1), (2.01, .45, 1.6), (2.99, .25, 2.4), (5.4, .1, 4))) * (1 - np.exp(-t * 900))


os.makedirs(OUT, exist_ok=True)

# ── scenes 1-3 ──
d = 20.0; t = t_(d)  # cold room tone of 2026
room = sum(np.sin(2 * np.pi * f * t + p) * (1 + .4 * np.sin(2 * np.pi * r * t)) for f, p, r in ((55, 0, .11), (82.4, 1, .07), (110.3, 2, .13)))
room = (room * .3 + band(noise(len(t)), 80, 420) * .25) * np.minimum(1, t / 2) * np.minimum(1, (d - t) / 3)
save("room", reverb(room, 1.5, .4), .16)

walk = np.zeros(int(SR * 9.0))
for i in range(15): put(walk, step(1.0 if i % 2 else .85), i * .56)
save("walk", reverb(walk, 1.2, .5), .3)

save("ting", reverb(bell(1568, 1.6, 4) + .6 * bell(2349, 1.6, 5), 2.2, .9, 9000), .42)

t = t_(.7)
thud = np.tanh(2 * osc(38 + 70 * np.exp(-t * 30)) * np.exp(-t * 9)) + band(noise(len(t)), 150, 1500) * np.exp(-t * 28) * .8
save("thud", reverb(thud, 1.6, .6), .75)

d = 2.0; t = t_(d); sw = np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2
wh = band(noise(len(t)), 200, 900) * (1 - t / d) + band(noise(len(t)), 900, 4200) * (t / d)
save("whoosh", reverb(wh * sw, 1.0, .4), .42)

hb = np.zeros(int(SR * 5.6))
for i, at in enumerate((0, .95, 1.85, 2.68, 3.42, 4.08, 4.66)): put(hb, beat(), at, .7 + .05 * i)
save("heartbeat", hb, .6)

run = np.zeros(int(SR * 2.7))
for i in range(11): put(run, step(.7 + .05 * i), i * .235)
save("run", reverb(run, .9, .4), .55)

# ── ending (10 s) ──
IMPACT, LOGO = 76 / FPS, 166 / FPS
N = int(SR * 10); mix = np.zeros((N, 2)); dry = np.zeros(N)
put(dry, beat(), 2 / FPS, .8)
r0 = 12 / FPS; d = IMPACT - r0 - .06; t = t_(d); u = t / d  # riser, then a breath of silence before the hit
ris = sum(osc(f * 2 ** (1.6 * u ** 1.5)) * a for f, a in ((55, .5), (82.5, .35), (110, .3), (164.8, .2)))
air = band(noise(len(t)), 250, 1200) * (1 - u) + band(noise(len(t)), 1500, 8000) * u ** 2
put(dry, (ris * .55 + air * .5) * u ** 2.2 * np.minimum(1, (d - t) / .02), r0, .9)
wet = reverb(dry, .5, .25)[:N]; mix += wet
hit = reverb(boom(), 4.5, .8)
i = int(IMPACT * SR); n = min(len(hit), N - i); mix[i:i + n] += hit[:n] * 1.15
d = 10 - IMPACT; t = t_(d)  # warm chord that blooms after the hit (Dadd9)
for c, det in ((0, -.12), (1, .12)):
    pad = sum(np.sin(2 * np.pi * (f + det) * t + k) * a for k, (f, a) in enumerate(((73.4, .5), (146.8, .5), (220, .4), (293.7, .32), (329.6, .22), (440, .2), (587.3, .1))))
    mix[i:i + len(t), c] += pad * np.minimum(1, t / 1.2) * np.clip((d - t) / 1.6, 0, 1) * .16
for k, f in enumerate((587.3, 880, 1174.7)):
    b = reverb(bell(f, 2.4, 2.2), 2.5, .8, 9000); j = int((LOGO + k * .09) * SR); n = min(len(b), N - j); mix[j:j + n] += b[:n] * .13
save("ending", np.tanh(mix * .9), .89)
