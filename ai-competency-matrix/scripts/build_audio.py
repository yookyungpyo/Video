"""Sound for the film, synthesised (numpy only): public/audio/music.m4a (a restrained tech-ad pulse at 120 BPM)
and public/audio/sfx.m4a (digital clicks, whooshes, the agent's activation, rapid pops, glitch and record stop,
the energy build-up, the final impact). Every cue is read from src/config/timeline.json — the same numbers the
picture uses — so sound and picture cannot drift apart.

    python scripts/build_audio.py          (needs numpy, and ffmpeg in PATH)
"""
import json, subprocess, wave
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
T = json.loads((ROOT / "src/config/timeline.json").read_text())
SR, FPS, N = 48000, T["fps"], int(48000 * T["total"] / T["fps"])
rng = np.random.default_rng(7)
def t_of(frame):
    """a cue on the film's own clock (timeline.json) -> seconds in the finished film (the inverse of `inner` in
    src/config/tokens.ts: the clock starts at -lead and runs slower through the stretches in `warp`)"""
    f0, o0 = -T["lead"], 0.0
    for a, b, n in T["warp"]:
        oa = o0 + (a - f0)
        if frame < a: return (o0 + (frame - f0)) / FPS
        if frame < b: return (oa + (frame - a) / (b - a) * n) / FPS
        f0, o0 = b, oa + n
    return (o0 + (frame - f0)) / FPS


BEAT = 0.5                                                             # 120 BPM: one beat is 15 frames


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


def click(freq=2600):
    n = int(0.05 * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 1.51 * t)) * env(n, 0.0005, 0.008)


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




def pluck(freq, dur=0.3, bright=1.0, d=0.09):
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * freq * k * t) * (bright ** (k - 1)) / k for k in range(1, 6))
    return x * env(n, 0.002, d) * 0.5


def pad(freqs, dur, a=0.25, d=1.2):
    n = int(dur * SR); t = np.arange(n) / SR
    x = sum(np.sin(2 * np.pi * f * t + 0.6 * np.sin(2 * np.pi * 0.31 * t + i)) + 0.3 * np.sin(2 * np.pi * f * 2.003 * t) for i, f in enumerate(freqs)) / len(freqs)
    return x * np.minimum(1, t / a) * np.exp(-np.maximum(0, t - (dur - d)) / (d / 3))


def blip(f0, f1, dur=0.06, d=0.03):
    n = int(dur * SR); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, d)


def pop(f0=880):
    return blip(f0, f0 * 0.55, 0.05, 0.016) + 0.25 * band(rng.standard_normal(int(0.05 * SR)), 2000, 8000) * env(int(0.05 * SR), 0.0005, 0.004)


def buzz(freq=170, dur=0.07):
    n = int(dur * SR); t = np.arange(n) / SR
    return band(np.sign(np.sin(2 * np.pi * freq * t)), 80, 2600) * env(n, 0.002, dur / 2) * 0.6


def riser(dur, lo=300, hi=7000):
    n = int(dur * SR); t = np.arange(n) / SR
    x = rng.standard_normal(n); out = np.zeros(n); k = 10
    for j in range(k):
        a, b = int(n * j / k), int(n * (j + 1) / k); c = lo * (hi / lo) ** ((j + 0.5) / k)
        out[a:b] = band(np.pad(x[a:b], 400), c * 0.7, c * 1.5)[400:-400]
    tonal = np.sin(2 * np.pi * np.cumsum(180 * (4.0 ** (t / dur))) / SR) * 0.35
    return (out + tonal) * (t / dur) ** 2


def boom(dur=1.6):
    n = int(dur * SR); t = np.arange(n) / SR
    sub = np.sin(2 * np.pi * np.cumsum(38 + 70 * np.exp(-t / 0.05)) / SR) * env(n, 0.003, 0.45)
    crack = band(rng.standard_normal(n), 120, 5000) * env(n, 0.001, 0.05)
    air = band(rng.standard_normal(n), 300, 2500) * env(n, 0.01, 0.35) * 0.18
    return sub + crack * 0.6 + air


def glitch(dur):
    """a torn signal: short bursts of crushed noise and tone that jump in pitch"""
    n = int(dur * SR); out = np.zeros(n); i = 0
    while i < n:
        ln = int(SR * (0.008 + 0.02 * rng.random())); t = np.arange(min(ln, n - i)) / SR
        f = rng.choice([110, 220, 880, 1760, 3520]) * (1 + rng.random())
        piece = np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + rng.standard_normal(len(t)) * 0.5
        out[i:i + len(t)] = np.round(piece * 3) / 3 * (rng.random() > 0.25)
        i += ln
    return band(out, 100, 9000)


def record_stop(dur=0.32):
    """the music is dragged to a halt"""
    n = int(dur * SR); t = np.arange(n) / SR
    f = 330 * (1 - t / dur) ** 1.6 + 18
    x = sum(np.sin(2 * np.pi * np.cumsum(f * k) / SR) / k for k in (1, 2, 3, 5))
    return (x * 0.5 + band(rng.standard_normal(n), 200, 3000) * 0.15) * (1 - t / dur) ** 0.6


A2, C3, E3, G3, A3, C4, D4, E4, G4, A4, C5, E5, G5 = 110, 130.8, 164.8, 196, 220, 261.6, 293.7, 329.6, 392, 440, 523.3, 659.3, 784
F = t_of


def music():
    m = np.zeros((2, N))
    S = [a for a, _ in T["scenes"]]
    stop, back = T["s05"]["glitch"][0], T["s06"]["pan"][1]
    nb = lambda i: int(round((F(T["scenes"][i][1]) - F(T["scenes"][i][0])) / BEAT))      # beats in a scene
    # 01 · almost nothing, then a rise into the hit that lands with the question
    put(m, F(T["s01"]["impact"]) - 0.75, riser(0.75), 0.16)
    put(m, F(T["s01"]["impact"]), boom(1.0), 0.75)
    for k in range(4): put(m, F(T["s01"]["impact"]) + 0.25 * (k + 1), shaker(), 0.12 + 0.03 * k)
    # 02 · the pulse starts: work getting done
    for b in range(nb(1)):
        t = F(S[1]) + b * BEAT
        if b % 2 == 0: put(m, t, kick(), 0.6); put(m, t, pluck(A2 / 2, 0.4, 0.5, 0.16), 0.5)
        else: put(m, t, rim(), 0.2)
        for h in range(2):
            put(m, t + h * BEAT / 2, shaker(), 0.07); put(m, t + h * BEAT / 2, pluck([A3, C4, E4, C4][(2 * b + h) % 4], 0.22, 0.45), 0.14, 0.3 if h else -0.3)
    # 03 · heavy and low: the boulder
    put(m, F(S[2]), pad([A2 / 2, E3 / 2, A2], nb(2) * BEAT, 0.4, 0.8), 0.36)
    for b in range(nb(2)):
        t = F(S[2]) + b * BEAT
        if b % 2 == 0: put(m, t, kick(46, 30, 0.45, 0.14), 0.7)
        if b % 2 and b >= 3: put(m, t, rim(1100, 0.03), 0.12)
    # 04 · quick and bright: the agent
    scale = [A3, C4, D4, E4, G4, A4, C5, D4 * 2, E5, G5]
    for b in range(nb(3)):
        t = F(S[3]) + b * BEAT
        put(m, t, kick(), 0.55); put(m, t + BEAT / 2, shaker(), 0.1)
        if b % 2: put(m, t, rim(), 0.2)
    n0 = F(S[3]) + BEAT * np.ceil((F(T["s04"]["wake"]) - F(S[3])) / BEAT * 4) / 4       # on the grid, from the moment the agent wakes
    k = 0
    while n0 + k * BEAT / 4 < F(stop):
        t = n0 + k * BEAT / 4
        up = min(len(scale) - 1, (k % 8) + (k // 16))                    # the line keeps climbing
        put(m, t, pluck(scale[up], 0.16, 0.6, 0.05), min(0.2, 0.13 + 0.002 * k), 0.5 * np.sin(k)); k += 1
    # 05 · still the same pulse, faster on top — until it is cut
    t = F(S[4])
    while t < F(stop) - 0.05:
        put(m, t, kick(), 0.6); put(m, t + BEAT / 4, shaker(), 0.1); put(m, t + BEAT / 2, shaker(), 0.12); put(m, t + 3 * BEAT / 4, shaker(), 0.1); t += BEAT
    # 06 · what is left slows down and stops
    put(m, F(back), pad([A2 / 2, C3 / 2 * 2, E3], F(S[6]) - F(back) - 0.1, 0.5, 1.2), 0.22)
    t, gap, g = F(S[5]) + 0.3, 0.6, 0.5
    while t < F(T["s06"]["stop"][1]):
        put(m, t, kick(44, 22, 0.5, 0.16), g); t += gap; gap *= 1.22; g *= 0.82
    # 07 · a clock: something is missing
    n7 = 2 * nb(6)
    for k in range(n7): put(m, F(S[6]) + k * BEAT / 2, rim(2100 if k % 2 else 1500, 0.012), 0.1 + 0.16 * k / n7)
    put(m, F(S[7]) - 0.6, riser(0.6, 400, 5000), 0.1)
    # 08 · the build-up: two things approach each other
    for b in range(nb(7)):
        t = F(S[7]) + b * BEAT
        put(m, t, kick(), 0.5)
        for h in range(2): put(m, t + h * BEAT / 2, pluck([C4, E4, G4, C5][(2 * b + h) % 4], 0.2, 0.5), 0.13)
    j0, j1 = F(T["s08"]["join"][0]), F(T["s08"]["merge"])
    put(m, j0, riser(j1 - j0, 250, 9000), 0.3)
    t = j0; step = BEAT / 2
    while t < j1 - 0.01:
        put(m, t, rim(1500 + 2200 * (t - j0) / (j1 - j0), 0.012), 0.12 + 0.2 * (t - j0) / (j1 - j0)); t += step; step = max(0.03, step * 0.84)
    put(m, j1, boom(0.9), 0.6)
    for i, fq in enumerate((C4, E4, G4, C5)): put(m, j1 + i * 0.02, pluck(fq, 0.9, 0.55, 0.35), 0.2, (i - 1.5) * 0.3)
    # 09 · the release: everything, and a line that keeps rising
    w = F(T["s09"]["wave"][0])
    put(m, w - 0.55, riser(0.55, 300, 10000), 0.3)
    put(m, w, boom(1.2), 0.85)
    chords = [[C3, G3, C4, E4], [G3 / 2 * 1, G3, D4, G4 * 0.5 * 2], [A2, E3, A3, C4], [130.8 * 4 / 3 / 2 * 1, C3 * 4 / 3, A3, C4]]
    b = 0; t = w
    while t < F(S[9]) - 0.01:
        put(m, t, kick(), 0.7)
        if b % 2: put(m, t, rim(1900, 0.03), 0.3); put(m, t, shaker(), 0.18)
        for h in range(4): put(m, t + h * BEAT / 4, shaker(), 0.07 if h % 2 else 0.11)
        ch = chords[(b // 2) % 4]
        if b % 2 == 0:
            for i, fq in enumerate(ch): put(m, t, pluck(fq, 0.9, 0.5, 0.3), 0.15, (i - 1.5) * 0.3)
        put(m, t, pluck(ch[0] / 2, 0.45, 0.5, 0.18), 0.45)
        b += 1; t += BEAT
    rise = [C4, E4, G4, C5, E5, G5, C5 * 2, E5 * 2, G5 * 2]
    k = 0; t = w + BEAT
    while t < F(S[9]) - 0.05:
        put(m, t, pluck(rise[min(len(rise) - 1, k // 4)], 0.16, 0.6, 0.05), min(0.26, 0.12 + 0.004 * k), 0.5 * np.sin(k * 1.7)); k += 1; t += BEAT / 4
    # 10 · it folds back into one field; the sentence lands with one hit, and a chord rings out
    f0 = F(S[9])
    put(m, f0, swipe(0.6, False), 0.22)
    for k in range(3): put(m, f0 + k * BEAT / 2, shaker(), 0.08)
    hit = F(T["s10"]["impact"])
    put(m, hit - 0.5, riser(0.5, 500, 9000), 0.22)
    put(m, hit, boom(1.8), 1.0)
    put(m, hit, pad([C3 / 2, C3, G3, C4, E4], min(3.4, N / SR - hit - 0.05), 0.02, 1.6), 0.36)
    for i, fq in enumerate((C4, G4, C5, E5)): put(m, hit + 0.03 * i, pluck(fq, 1.8, 0.5, 0.7), 0.16, (i - 1.5) * 0.3)
    m = reverb(m, 0.3)
    # the cut: from the glitch on there is no music until the next scene
    g = np.ones(N); a, z = int(F(stop) * SR), int(F(back) * SR); r = int(0.01 * SR)
    g[a:a + r] = np.linspace(1, 0, r); g[a + r:z] = 0; g[z:z + int(0.3 * SR)] = np.linspace(0, 1, int(0.3 * SR))
    return m * g


def sfx():
    s = np.zeros((2, N))
    c1, c2, c3, c4, c5, c6, c7, c8, c9, c10 = (T[f"s{n:02d}"] for n in range(1, 11))
    # 01 · the matrix: digital clicks
    put(s, F(c1["cross"][0]), click(1800), 0.3); put(s, F(c1["axes"][0]), swipe(0.35, True), 0.1)
    for i, f in enumerate(c1["tokens"]): put(s, F(f), click([1900, 2250, 2550, 3000][i]), 0.4, (-0.4, 0.4)[i % 2]); put(s, F(f), pop(520 + 60 * i), 0.3)
    for i, f in enumerate(c1["scan"]): put(s, F(f), click(3400), 0.16)
    put(s, F(c1["zoom"][0]), swipe(0.6, True), 0.5)
    # the two axes are introduced one after the other: tag pops, a point runs from "low" to "high", the tag docks
    for key, pan, base in (("nudgeY", -0.35, 520), ("nudgeX", 0.35, 620)):
        a0, a1 = F(c1[key][0]), F(c1[key][1]); d = a1 - a0
        put(s, a0, pop(base), 0.42, pan); put(s, a0 + 0.02, click(2400), 0.22, pan)
        put(s, a0 + 0.12 * d, blip(base * 0.6, base * 2.4, 0.5 * d, 0.5), 0.2, pan)
        put(s, a0 + 0.62 * d, click(3100), 0.4, pan); put(s, a0 + 0.62 * d, blip(base * 2.4, base * 2.4, 0.12, 0.06), 0.16, pan)
        put(s, a0 + 0.72 * d, swipe(0.22, False), 0.14, pan)
    # 02 · checks and paper; the agent stays off
    for i, f in enumerate(c2["checks"]):
        put(s, F(f), click(2300 + 150 * i), 0.42); put(s, F(f + 9), thud(0.5), 0.28, 0.4); put(s, F(f + 2), blip(500 + 90 * i, 640 + 90 * i, 0.08), 0.12, -0.3)
    put(s, F(c2["bubble"][0]), pop(700), 0.3, 0.4)
    put(s, F(c2["slash"]), buzz(150, 0.09), 0.5, 0.4); put(s, F(c2["slash"] + 3.5), buzz(112, 0.14), 0.5, 0.4)
    put(s, F(174), swipe(0.22, True), 0.22)
    # 03 · the boulder: low rumble with every heave, a dull stop, a slide back
    put(s, F(c3["activate"]), click(1500), 0.4, 0.5); put(s, F(c3["activate"]), kick(60, 50, 0.4, 0.12), 0.5)
    for i, f in enumerate(c3["heaves"]):
        n = int(0.42 * SR); put(s, F(f), band(rng.standard_normal(n), 35, 240) * env(n, 0.05, 0.13) * 3.2, 0.4 - 0.07 * i)
    put(s, F(c3["stall"]), thud(2.2), 0.9); put(s, F(c3["stall"]), boom(0.8), 0.4)
    n = int((F(c3["slip"][1]) - F(c3["slip"][0])) * SR); tt = np.arange(n) / SR
    put(s, F(c3["slip"][0]), band(rng.standard_normal(n), 40, 300) * np.sin(np.pi * tt / tt[-1]) * 2.4, 0.4)
    # 04 · whip to the other corner; one instruction; activation; darts and pops
    put(s, F(c4["pan"][0]), swipe(0.5, False), 0.5)
    for k in range(5): put(s, F(c4["down"][0] + k * 3.5), blip(700 - 90 * k, 600 - 90 * k, 0.07), 0.14, -0.4)
    for k in range(3): put(s, F(c4["order"][0] + k * 2), blip(900 + 250 * k, 1100 + 250 * k, 0.05), 0.25)
    for k, fq in enumerate((660, 990, 1320, 1980)): put(s, F(c4["wake"]) + k * 0.045, blip(fq, fq * 1.12, 0.09, 0.05), 0.4, 0.3)       # digital activation
    put(s, F(c4["up"]), blip(300, 1500, 0.55, 0.5), 0.16, -0.4)
    for i, f in enumerate(c4["darts"]): put(s, F(f), swipe(0.15, i % 2 == 0), 0.3, (0.5, -0.5)[i % 2])
    for i, f in enumerate(c4["cards"]): put(s, F(f), pop(800 + 140 * i), 0.5, (-0.3, 0, 0.3)[i])
    # 05 · rapid pops; the check; glitch; record stop; into the bin
    X = [600, 770, 935, 690, 880, 560, 985, 650, 930, 790, 612, 965, 845]; Y = [770, 705, 775, 870, 885, 912, 915, 1020, 1030, 1105, 1100, 1140, 790]
    for i in range(3, 13): put(s, F(c5["burst"][0] + (i - 3) * 1.8), pop(700 + 70 * ((i * 5) % 7)), 0.46, (X[i] - 780) / 400)
    for i in range(13):
        if i in (1, 9): continue
        put(s, F(c5["scan"][0] + (Y[i] - 690) / 470 * (c5["scan"][1] - c5["scan"][0] - 2)), buzz(190 - 4 * i, 0.05), 0.34, (X[i] - 780) / 400)
    g0, g1 = F(c5["glitch"][0]), F(c5["glitch"][1])
    put(s, g0, glitch(g1 - g0 + 0.02), 0.62); put(s, g0 + 0.03, record_stop(0.36), 0.8)
    put(s, F(c5["bin"] + 5), thud(1.0), 0.4, 0.3)
    order = sorted(range(13), key=lambda i: np.hypot(X[i] - 800, Y[i] - 1210))
    for n_, i in enumerate(order):
        cr = c5["fall"][0] + n_ * 2.25
        put(s, F(cr), band(rng.standard_normal(int(0.07 * SR)), 1500, 7000) * env(int(0.07 * SR), 0.002, 0.02), 0.2, (X[i] - 780) / 400)   # crumple
        put(s, F(cr + 17), thud(0.35), 0.24, 0.2)
    # 06 · whip left; everything runs down
    put(s, F(c6["pan"][0]), swipe(0.5, True), 0.45)
    n = int((F(c6["drain"][1]) - F(c6["drain"][0])) * SR); tt = np.arange(n) / SR
    put(s, F(c6["drain"][0]), np.sin(2 * np.pi * np.cumsum(520 * (0.25 ** (tt / tt[-1]))) / SR) * np.clip(np.sin(np.pi * tt / tt[-1]), 0, None) ** 0.7, 0.11, -0.4)
    for k, fq in enumerate((520, 390, 260, 174)): put(s, F(c6["stop"][0] + 4) + k * 0.16, blip(fq, fq * 0.8, 0.14, 0.08), 0.22 - 0.03 * k, 0.4)    # power down
    put(s, F(c6["tag"]), click(1300), 0.25)
    # 07 · the matrix again: three marks, one question
    put(s, F(c7["grow"][0]), swipe(0.55, False), 0.24)
    for i, f in enumerate(c7["hits"]): put(s, F(f), click(1500 - 150 * i), 0.4); put(s, F(f), thud(0.8), 0.36)
    put(s, F(c7["ask"]), blip(700, 1400, 0.16, 0.1), 0.3, 0.4); put(s, F(c7["ask"] + 5), blip(1050, 1700, 0.12, 0.08), 0.22, 0.4)
    # 08 · two things appear, are pulled together, lock
    put(s, F(c8["shrink"][0]), swipe(0.45, True), 0.24)
    put(s, F(c8["icons"][0]), pop(620), 0.4, -0.4); put(s, F(c8["icons"][1]), pop(930), 0.4, 0.4)
    put(s, F(c8["merge"]), click(2600), 0.5)
    for k, fq in enumerate((784, 1046, 1318, 1568, 2093)): put(s, F(c8["merge"]) + 0.03 * k, blip(fq, fq, 0.3, 0.12), 0.16, (k - 2) * 0.25)
    put(s, F(c8["rise"][0]), blip(260, 1300, 0.9, 0.8), 0.2, -0.3); put(s, F(c8["rise"][0] + 2), blip(390, 1950, 0.9, 0.8), 0.14, -0.3)
    # 09 · the flood; the chart
    put(s, F(c9["wave"][0]), swipe(0.6, True), 0.6)
    for i, f in enumerate(c9["bars"]): put(s, F(f + 3), pop(520 * 1.122 ** (2 * i)), 0.34, 0.2 + 0.1 * i)
    put(s, F(c9["arrow"][0]), blip(400, 2400, 0.9, 0.9), 0.1, 0.2); put(s, F(c9["arrow"][1] - 2), click(3000), 0.3, 0.5)
    # 10 · folds back; the lines; (the hit is in the music); the lines go back to the middle for the loop
    put(s, F(c10["shrink"][0]), swipe(0.6, False), 0.4)
    put(s, F(c10["lines"][0]), click(2000), 0.2); put(s, F(c10["lines"][1]), click(2300), 0.22); put(s, F(c10["lines"][2]), click(2800), 0.4)
    put(s, F(c10["mute"][0]), blip(600, 300, 0.5, 0.4), 0.08)
    put(s, F(c10["retract"][0] - 1), swipe(0.45, True), 0.12)
    return s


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
    m, s = music(), sfx()
    fade = np.ones(N); r = int(0.04 * SR); fade[-r:] = np.linspace(1, 0, r)            # the loop point is silent
    m, s = m * fade, s * fade
    mix = m + s
    save(out / "mix.wav", mix / max(1.0, np.abs(mix).max()) * 0.5)
    i0, _ = lufs(out / "mix.wav")
    gain = 10 ** ((-15.0 - i0) / 20) * (0.5 / max(1.0, np.abs(mix).max()))
    limit = lambda x: np.tanh(x * gain / 0.84) * 0.84                       # peaks are rounded off below −1.5 dB
    total = limit(mix); share = np.divide(m, mix, out=np.full_like(m, 0.5), where=np.abs(mix) > 1e-9)
    save(out / "music.wav", total * np.clip(share, -4, 4)); save(out / "sfx.wav", total - total * np.clip(share, -4, 4))
    save(out / "mix.wav", total)
    i1, p1 = lufs(out / "mix.wav")
    for name in ("music", "sfx"):
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(out / f"{name}.wav"), "-c:a", "aac", "-b:a", "256k", str(out / f"{name}.m4a")], check=True)
    print(f"mix: {i1:.1f} LUFS integrated, true peak {p1:.1f} dBFS")
    for n in range(10):
        a, z = [int(t_of(v) * SR) for v in T["scenes"][n]]; seg = total[:, a:z]
        print(f"  scene {n + 1:02d}: rms {20 * np.log10(np.sqrt((seg ** 2).mean()) + 1e-9):6.1f} dBFS, peak {20 * np.log10(np.abs(seg).max() + 1e-9):6.1f}")
    (out / "mix.wav").unlink()


if __name__ == "__main__":
    main()
