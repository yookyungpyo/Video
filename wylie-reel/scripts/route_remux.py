#!/usr/bin/env python3
"""길 안내 릴스의 소리만 바꿀 때: 3D 장면을 다시 그리지 않고 output/wylie-route.mp4 에 소리만 새로 입힌다.
사용: python3 scripts/route_soundtrack.py && python3 scripts/route_remux.py   → output/wylie-route-final.mp4"""
import os, re, subprocess, tempfile, wave
import numpy as np

SR, FPS = 48000, 30
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
cfg = open(os.path.join(ROOT, "src/route/config.ts"), encoding="utf8").read()
n = int(re.search(r"durationInFrames: (\d+)", cfg)[1]) * SR // FPS
def load(name):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(ROOT, "public/audio", name), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2)
frame = lambda s: int(float(s) * FPS + .5)  # 자바스크립트 Math.round와 같게
voice, mix = load("route_narr.mp3"), np.zeros((n, 2))
for a, b, at in re.findall(r"src: \[([\d.]+), ([\d.]+)\], at: (\d+)", cfg):
    s = voice[frame(a) * SR // FPS:(frame(b) + 2) * SR // FPS]; i = int(at) * SR // FPS; s = s[:n - i]; mix[i:i + len(s)] += s
for name in ("route_sfx.mp3", "route_music.mp3"):
    x = load(name)[:n]; mix[:len(x)] += x
assert np.abs(mix).max() < 1, "소리가 너무 커서 깨집니다"
with tempfile.NamedTemporaryFile(suffix=".wav") as f:
    with wave.open(f.name, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes())
    out = os.path.join(ROOT, "output")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(out, "wylie-route.mp4"), "-i", f.name, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "320k", "-movflags", "+faststart", os.path.join(out, "wylie-route-final.mp4")], check=True)
print("ok")
