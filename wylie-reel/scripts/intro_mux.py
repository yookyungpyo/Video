#!/usr/bin/env python3
"""인트로 완성: 소리 없이 뽑은 영상에 음악과 효과음을 섞어 입히고, 마지막 화면을 PNG로 뽑는다.
소리만 바꿀 때도 3D 장면을 다시 그리지 않고 이것만 돌리면 된다.
사용: python3 scripts/intro_soundtrack.py && python3 scripts/intro_mux.py   (먼저 npm run render:intro:cpu)"""
import os, re, subprocess, tempfile, wave
import numpy as np

SR = 48000
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "output")
n = int(re.search(r"durationInFrames: (\d+)", open(os.path.join(ROOT, "src/intro/config.ts"), encoding="utf8").read())[1])
mix = np.zeros((n * SR // 30, 2))
for name in ("intro_music.mp3", "intro_sfx.mp3"):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(ROOT, "public/audio", name), "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).reshape(-1, 2)[:len(mix)]; mix[:len(x)] += x
assert np.abs(mix).max() < 1, "소리가 너무 커서 깨집니다"
src, dst = os.path.join(OUT, "wylie-intro-silent.mp4"), os.path.join(OUT, "wylie-intro-2027.mp4")
with tempfile.NamedTemporaryFile(suffix=".wav") as f:
    with wave.open(f.name, "wb") as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src, "-i", f.name, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", dst], check=True)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", dst, "-vf", f"select=eq(n\\,{n - 1})", "-frames:v", "1", os.path.join(OUT, "wylie-intro-2027-last.png")], check=True)
print("ok")
