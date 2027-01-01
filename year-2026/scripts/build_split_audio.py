#!/usr/bin/env python3
"""The sound of the split-screen film → public/sfx/split.m4a   (python scripts/build_split_audio.py; numpy + ffmpeg)

Synthesised (instruments from build_audio.py), placed by frame from src/split.json: keys and a send for the question,
a cue when each side starts to answer, soft ticks while the text streams — ChatGPT from the left speaker, Claude from
the right — a small note for every new point, a light bed, and one chord under the last sentence."""
import json, subprocess, sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_audio as A

ROOT = Path(__file__).resolve().parent.parent
S = json.loads((ROOT / "src/split.json").read_text())
SR, FPS, TOTAL = A.SR, S["fps"], S["total"]
N = SR * TOTAL // FPS
F = lambda f: f / FPS
rng = np.random.default_rng(11)

def put(buf, at, sig, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i < N: A.put(buf, at, np.asarray(sig)[: N - i], gain, pan)

def music():
    b = np.zeros((2, N)); dry = np.zeros((2, N)); bt = 60 / 104
    prog = [(48, [60, 64, 67]), (45, [57, 60, 64]), (41, [57, 60, 65]), (43, [59, 62, 67])]
    bar = 0; t0 = F(S["sent"]); stop = F(S["done"])
    while t0 + bar * 4 * bt < stop - 0.3:
        at0 = t0 + bar * 4 * bt; root, tri = prog[bar % 4]
        for k in range(8):
            at = at0 + k * bt / 2
            if at > stop - 0.2: break
            if k % 2 == 0: put(dry, at, A.kick(), 0.34)
            if k in (0, 3, 6): put(dry, at, A.bass(root - 12, 0.4), 0.28)
            if k % 2 == 1: put(dry, at, A.shaker(0.025), 0.06, 0.3)
            m = [tri[0], tri[2], tri[1] + 12, tri[2], tri[0] + 12, tri[2], tri[1] + 12, tri[2] + 12][k]
            if (bar + k) % 3 != 2: put(b, at, A.pluck(m + 12, 0.45), 0.16, 0.4 * ((k % 2) * 2 - 1))
        put(b, at0, A.pad([root + 12, tri[0], tri[1], tri[2]], 4 * bt + 0.6, 0.5, 0.8), 0.17)
        bar += 1
    put(b, F(2), A.pad([48, 55, 60, 64], 2.2, 0.8, 1.2), 0.2)
    hit = F(S["outro"] + 20)
    for m, v in ((36, 1.0), (48, 0.95), (55, 0.8), (60, 0.85), (64, 0.8), (67, 0.75), (72, 0.7)): put(b, hit, A.piano(m, 4.0, v), 0.8, 0.2 * rng.standard_normal())
    put(b, hit, A.pad([48, 55, 60, 64, 67], 3.0, 0.05, 2.0), 0.4)
    for f, m in ((S["outro"] + 40, 76), (S["outro"] + 48, 79), (S["outro"] + 56, 84)): put(b, F(f), A.piano(m, 2.4, 0.5), 0.42, 0.15)
    return A.hall(b, 0.3, 1.9) + dry

def sfx():
    b = np.zeros((2, N))
    P = lambda f, sig, g=1.0, pan=0.0: put(b, F(f), sig, g, pan)
    for i in range(len(S["question"])): P(S["type0"] + i * S["typeRate"], A.click(0.012, 1400 + 600 * rng.random(), 6000), 0.2 + 0.08 * rng.random(), 0.5 * rng.standard_normal())
    P(S["sent"] - 1, A.thump(140, 0.05), 0.5); P(S["sent"] - 1, A.click(0.03, 700, 4000), 0.45); P(S["sent"], A.whoosh(0.25, 600, 5000), 0.2)
    for who, pan, base in (("gpt", -0.6, 67), ("claude", 0.6, 72)):
        P(S["think"], A.blip(base, 0.07), 0.1, pan); P(S["think"] + 6, A.blip(base + 5, 0.07), 0.1, pan)
        for blk in S["cols"][who]:
            n = len(blk["text"]); end = blk["start"] + n / blk["rate"]
            if blk["kind"] in ("h", "h1"): P(blk["start"], A.pop(340 if who == "gpt" else 430, 0.06), 0.26, pan); P(blk["start"] + 2, A.blip(base + (blk["item"] + 1) * 2, 0.14), 0.07, pan)
            for f in np.arange(blk["start"] + 1, end, 3.2): P(f, A.click(0.007, 2400, 8000), 0.045 + 0.025 * rng.random(), pan)
    P(S["outro"], A.whoosh(0.5, 3000, 300), 0.2); P(S["outro"] + 20, A.impact(), 0.8); P(S["outro"] + 38, A.whoosh(0.7, 500, 6000), 0.18)
    return A.hall(b, 0.1, 0.9)

def main():
    out = ROOT / "public/sfx"; out.mkdir(parents=True, exist_ok=True)
    mix = music() * 0.85 + sfx()
    mix = np.concatenate([mix[:, A.LEAD:], np.zeros((2, A.LEAD))], axis=1)
    mix[:, -int(0.4 * SR):] *= np.linspace(1, 0, int(0.4 * SR)) ** 2
    wav = out / "split.wav"
    A.save(wav, mix / np.abs(mix).max() * 0.5)
    i0, _ = A.lufs(wav)
    total = np.tanh(mix * (10 ** ((-14.4 - i0) / 20) * 0.5 / np.abs(mix).max()) / 0.72) * 0.72
    A.save(wav, total)
    i1, p1 = A.lufs(wav)
    subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(wav), "-c:a", "aac", "-b:a", "256k", str(out / "split.m4a")], check=True)
    print(f"split mix: {i1:.1f} LUFS integrated, true peak {p1:.1f} dBTP")
    wav.unlink()

if __name__ == "__main__":
    main()
