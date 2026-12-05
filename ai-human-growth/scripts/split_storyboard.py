#!/usr/bin/env python3
"""Split storyboard.png (3 × 3 panels with rounded black frames) into nine scenes.

Run from ai-human-growth/:   python scripts/split_storyboard.py
Needs: Python 3 + numpy + Pillow.

The panels are found in the pixels: the frames are the long dark lines of the sheet (six vertical, six
horizontal). Each scene is cut inside its frame; what is left of the rounded corners is painted white. Nothing is
stretched and nothing is redrawn.

Writes  scenes/scene_01.png … scene_09.png            the scenes as cut from the sheet (frame and margin removed)
        public/scenes/scene_0N.png                    working copy for the film: 4× larger (Lanczos), the pen lines
                                                      a little crisper, the orange taken out
        public/scenes/scene_0N_accent.png             only the orange (transparent elsewhere), in the accent colour
                                                      of the film — so the accents can be animated on their own
        src/data/scenes.json                          sizes and proportions
"""
import json
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "storyboard.png")
ROWS, COLS = 3, 3
UP = 4                      # working copies are 4× the size of the cut
ACCENT = (255, 121, 0)      # #FF7900
RADIUS = 13                 # corner radius of the frames, px on the sheet


def lines(profile, thr=0.45):
    idx, runs = np.where(profile > thr)[0], []
    for i in idx:
        if runs and i - runs[-1][1] <= 2:
            runs[-1][1] = int(i)
        else:
            runs.append([int(i), int(i)])
    return runs


def main():
    sheet = Image.open(SRC).convert("RGB")
    a = np.asarray(sheet).astype(float)
    dark = a.mean(2) < 120
    vs, hs = lines(dark.mean(0)), lines(dark.mean(1))
    if len(vs) != 2 * COLS or len(hs) != 2 * ROWS:
        raise SystemExit(f"found {len(vs)} vertical and {len(hs)} horizontal frame lines instead of {2 * COLS} and {2 * ROWS}")
    os.makedirs(os.path.join(ROOT, "scenes"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "scenes"), exist_ok=True)
    scenes, n = [], 0
    for r in range(ROWS):
        for c in range(COLS):
            n += 1
            # inside the frame line, plus two pixels for its soft edge
            x0, x1 = vs[2 * c][1] + 3, vs[2 * c + 1][0] - 3
            y0, y1 = hs[2 * r][1] + 3, hs[2 * r + 1][0] - 3
            cut = sheet.crop((x0, y0, x1 + 1, y1 + 1))
            w, h = cut.size
            # the rounded corners of the frame reach into the cut: everything outside a rounded rectangle is paper
            keep = Image.new("L", (w * 4, h * 4), 0)
            ImageDraw.Draw(keep).rounded_rectangle((0, 0, w * 4 - 1, h * 4 - 1), radius=(RADIUS + 2) * 4, fill=255)
            keep = keep.resize((w, h), Image.LANCZOS)
            cut = Image.composite(cut, Image.new("RGB", (w, h), (255, 255, 255)), keep)
            name = f"scene_{n:02d}"
            cut.save(os.path.join(ROOT, "scenes", f"{name}.png"))

            big = cut.resize((w * UP, h * UP), Image.LANCZOS)
            p = np.asarray(big).astype(float)
            R, G, B = p[..., 0], p[..., 1], p[..., 2]
            # orange: clearly more red than blue, and not grey
            al = np.clip((R - B - 34) / 110, 0, 1) * (R > 150)
            al = np.asarray(Image.fromarray((al * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(float) / 255
            base = p + (255 - p) * np.clip(al * 1.6, 0, 1)[..., None]            # the orange out of the drawing
            lum = base.mean(2, keepdims=True)
            crisp = np.clip((lum - 22) / (232 - 22), 0, 1) ** 1.12 * 255          # pen lines a little darker and cleaner
            base = np.clip(base - lum + crisp, 0, 255)
            base_img = Image.fromarray(base.astype(np.uint8)).filter(ImageFilter.UnsharpMask(radius=3, percent=70, threshold=2))
            base_img.save(os.path.join(ROOT, "public", "scenes", f"{name}.png"), optimize=True)
            acc = np.zeros((h * UP, w * UP, 4), np.uint8)
            acc[..., :3] = ACCENT
            acc[..., 3] = (np.clip(al * 1.5, 0, 1) * 255).astype(np.uint8)
            Image.fromarray(acc).save(os.path.join(ROOT, "public", "scenes", f"{name}_accent.png"), optimize=True)
            ys, xs = np.where(al > 0.5)
            box = [round(float(v), 4) for v in (xs.min() / (w * UP), ys.min() / (h * UP), xs.max() / (w * UP), ys.max() / (h * UP))] if len(xs) else None
            scenes.append({"n": n, "file": f"scenes/{name}.png", "accent": f"scenes/{name}_accent.png" if box else None, "accentBox": box,
                           "srcW": w, "srcH": h, "aspect": round(w / h, 4), "magnification": round(1080 / w, 2)})
            print(f"{name}  x {x0}–{x1}  y {y0}–{y1}  →  {w}x{h}  aspect {w / h:.3f}  (on screen x{1080 / w:.2f})  orange {box}")
    with open(os.path.join(ROOT, "src", "data", "scenes.json"), "w", encoding="utf-8") as f:
        json.dump({"storyboard": "storyboard.png", "scenes": scenes}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
