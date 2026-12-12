#!/usr/bin/env python3
"""storyboard_preview.png — three moments of each of the six scenes, taken from the finished film.

Run from quietly-fearlessly-2027/ after the render:   python scripts/make_preview.py     (Python 3 + Pillow)
"""
import glob
import os
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILM = os.path.join(ROOT, "2027_Quietly_Fearlessly_Final.mp4")
FPS = 60
SCENES = [
    ("01", "THE ARRIVAL", "2027 is coming.", (44, 66, 112)),
    ("02", "NO LOUD PROMISES", "No loud promises.", (202, 248, 300)),
    ("03", "NO NEED TO PROVE", "No need to prove.", (402, 446, 500)),
    ("04", "PROMISE TO MYSELF", "Keep my promises to myself.", (592, 702, 770)),
    ("05", "QUIETLY. FEARLESSLY.", "Quietly. Fearlessly.", (900, 938, 1040)),
    ("06", "I’M READY", "I’m ready, 2027.", (1132, 1190, 1300)),
]
TW, TH, GAP, PAD, HEAD = 324, 576, 18, 60, 190
BG, IVORY, GOLD, GREY = (8, 8, 8), (244, 244, 240), (197, 179, 130), (120, 120, 116)


def ffmpeg():
    for h in sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", "ffmpeg*"))):
        return h
    return shutil.which("ffmpeg") or sys.exit("ffmpeg not found (run npm install)")


def frame(n, td):
    out = os.path.join(td, f"{n}.png")
    subprocess.run([ffmpeg(), "-loglevel", "error", "-y", "-ss", f"{(n + 0.25) / FPS:.4f}", "-i", FILM, "-frames:v", "1", out], check=True)
    return Image.open(out).convert("RGB").resize((TW, TH), Image.LANCZOS)


def main():
    font = lambda name, size: ImageFont.truetype(os.path.join(ROOT, "public", "fonts", name), size)
    W = PAD * 2 + 6 * TW + 5 * GAP
    H = HEAD + 3 * TH + 2 * GAP + 86 * 1 + PAD
    sheet = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(sheet)
    d.text((PAD, 52), "2027 — QUIETLY, FEARLESSLY", font=font("Anton-Regular.woff2", 58), fill=IVORY)
    d.text((W - PAD, 76), "STORYBOARD PREVIEW · 22 s · 1080 × 1920 · 60 fps", font=font("Pretendard-Medium.woff2", 22), fill=GREY, anchor="ra")
    d.line([(PAD, 138), (W - PAD, 138)], fill=GOLD, width=2)
    with tempfile.TemporaryDirectory() as td:
        for c, (num, title, copy, frames) in enumerate(SCENES):
            x = PAD + c * (TW + GAP)
            d.text((x, 152), num, font=font("Anton-Regular.woff2", 26), fill=GOLD)
            d.text((x + 40, 155), title, font=font("Pretendard-SemiBold.woff2", 20), fill=IVORY)
            for r, n in enumerate(frames):
                y = HEAD + r * (TH + GAP)
                sheet.paste(frame(n, td), (x, y))
                d.rectangle([x, y, x + TW - 1, y + TH - 1], outline=(40, 40, 40))
                d.text((x + 8, y + 8), f"{n / FPS:05.2f}s", font=font("Pretendard-Medium.woff2", 16), fill=GREY)
            d.text((x, HEAD + 3 * TH + 2 * GAP + 16), copy, font=font("Pretendard-Medium.woff2", 19), fill=IVORY)
    sheet.save(os.path.join(ROOT, "storyboard_preview.png"), optimize=True)
    print("storyboard_preview.png", sheet.size)


if __name__ == "__main__":
    main()
