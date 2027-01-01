#!/usr/bin/env python3
"""The sound of the chat film → public/sfx/chat.m4a   (python scripts/build_chat_audio.py; needs numpy and ffmpeg)

Everything is synthesised (the instruments come from build_audio.py) and placed by frame from src/chat.json: keys and
a send for what I type, a two-note cue when an answer starts, soft ticks while it streams — GPT from the left speaker,
Claude from the right — and a light bed at 104 BPM that stops when the last sentence is typed and lands with it."""
import json, subprocess, sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_audio as A

ROOT = Path(__file__).resolve().parent.parent
C = json.loads((ROOT / "src/chat.json").read_text())
SR, FPS, TOTAL = A.SR, C["fps"], C["total"]
N = SR * TOTAL // FPS
F = lambda f: f / FPS
rng = np.random.default_rng(7)
def put(buf, at, sig, gain=1.0, pan=0.0):
    """like build_audio.put, but a sound that would run past the end of the film is cut there"""
    i = int(at * SR)
    if i >= N: return
    A.put(buf, at, np.asarray(sig)[: N - i], gain, pan)

def music():
    b = np.zeros((2, N)); dry = np.zeros((2, N)); bt = 60 / 104
    prog = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [59, 62, 67])]
    first, stop = C["messages"][0]["show"], C["outro"]
    bar = 0; t0 = F(first)
    while t0 + bar * 4 * bt < F(stop) - 0.3:
        at0 = t0 + bar * 4 * bt; root, tri = prog[bar % 4]
        for k in range(8):
            at = at0 + k * bt / 2
            if at > F(stop) - 0.2: break
            if k % 2 == 0: put(dry, at, A.kick(), 0.36)
            if k in (0, 3, 6): put(dry, at, A.bass(root - 12, 0.4), 0.3)
            if k % 2 == 1: put(dry, at, A.shaker(0.025), 0.07, 0.3)
            m = [tri[0], tri[2], tri[1] + 12, tri[2], tri[0] + 12, tri[2], tri[1] + 12, tri[2] + 12][k]
            if (bar + k) % 3 != 2: put(b, at, A.pluck(m + 12, 0.45), 0.17, 0.4 * ((k % 2) * 2 - 1))
        put(b, at0, A.pad([root + 12, tri[0], tri[1], tri[2]], 4 * bt + 0.6, 0.5, 0.8), 0.18)
        bar += 1
    put(b, F(2), A.pad([48, 55, 60, 64], 2.4, 0.8, 1.2), 0.2)
    put(b, F(stop), A.pad([41, 53, 57, 60, 65], 1.4, 0.3, 0.8), 0.26)
    hit = F(C["final"] + 10)
    for m, v in ((36, 1.0), (48, 0.95), (55, 0.8), (60, 0.85), (64, 0.8), (67, 0.75), (72, 0.7)): put(b, hit, A.piano(m, 4.2, v), 0.8, 0.2 * rng.standard_normal())
    put(b, hit, A.pad([48, 55, 60, 64, 67], 3.2, 0.05, 2.2), 0.4)
    for f, m in ((C["final"] + 30, 76), (C["final"] + 38, 79), (C["final"] + 46, 84)): put(b, F(f), A.piano(m, 2.6, 0.5), 0.42, 0.15)
    return A.hall(b, 0.3, 1.9) + dry

def sfx():
    b = np.zeros((2, N))
    P = lambda f, sig, g=1.0, pan=0.0: put(b, F(f), sig, g, pan)
    for m in C["messages"]:
        pan = {"gpt": -0.55, "claude": 0.55, "me": 0.0}[m["who"]]
        if m["who"] == "me":
            for i in range(len(m["text"])): P(m["type0"] + i * m["rate"], A.click(0.012, 1400 + 600 * rng.random(), 6000), 0.18 + 0.08 * rng.random(), 0.25 * rng.standard_normal())
            P(m["show"] - 1, A.thump(140, 0.05), 0.45); P(m["show"] - 1, A.click(0.03, 700, 4000), 0.4); P(m["show"], A.whoosh(0.22, 600, 5000), 0.18)
            continue
        base = 67 if m["who"] == "gpt" else 72
        if m["kind"] == "answer":
            P(m["dots"], A.blip(base, 0.07), 0.1, pan); P(m["dots"] + 5, A.blip(base + 5, 0.07), 0.1, pan)
            P(m["show"], A.pop(330 if m["who"] == "gpt" else 420, 0.07), 0.34, pan); P(m["show"], A.thump(120, 0.05), 0.2, pan)
            for f in np.arange(m["show"] + 2, m["show"] + m["stream"], 2.6): P(f, A.click(0.008, 2400, 8000), 0.06 + 0.03 * rng.random(), pan)
        elif m["kind"] == "quote":
            P(m["show"], A.pop(360, 0.06), 0.3, pan); P(m["show"] + 2, A.blip(base + 7, 0.12), 0.07, pan)
            for f in np.arange(m["show"] + 2, m["show"] + m["stream"], 2.6): P(f, A.click(0.008, 2400, 8000), 0.05, pan)
        elif m["kind"] == "chips":
            P(m["show"], A.pop(330, 0.07), 0.3, pan)
            for i in range(len(m["chips"])): P(m["show"] + 4 + i * 5, A.pop(380 + 30 * i, 0.05), 0.2, pan + 0.06 * i)
    P(C["final"] + 10, A.impact(), 0.8); P(C["final"] + 26, A.whoosh(0.7, 500, 6000), 0.18)
    return A.hall(b, 0.1, 0.9)

def main():
    out = ROOT / "public/sfx"; out.mkdir(parents=True, exist_ok=True)
    mix = music() * 0.85 + sfx()
    mix = np.concatenate([mix[:, A.LEAD:], np.zeros((2, A.LEAD))], axis=1)
    mix[:, -int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR)) ** 2
    wav = out / "chat.wav"
    A.save(wav, mix / np.abs(mix).max() * 0.5)
    i0, _ = A.lufs(wav)
    total = np.tanh(mix * (10 ** ((-14.4 - i0) / 20) * 0.5 / np.abs(mix).max()) / 0.72) * 0.72      # peaks rounded off below −2.8 dB
    A.save(wav, total)
    i1, p1 = A.lufs(wav)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", str(out / "chat.m4a")], check=True)
    print(f"chat mix: {i1:.1f} LUFS integrated, true peak {p1:.1f} dBTP")
    wav.unlink()

if __name__ == "__main__":
    main()
