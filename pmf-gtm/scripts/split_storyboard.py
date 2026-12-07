#!/usr/bin/env python3
"""Split storyboard.png (4 × 3 comic panels separated by cream gutters) into twelve scenes.

Run from pmf-gtm/:   python scripts/split_storyboard.py
Needs: Python 3 + numpy + Pillow.

The panels are found in the pixels: a gutter is a row or column that is cream paper over (almost) its whole
length. Each scene is cut between the gutters; then its four sides are trimmed until neither a rest of the cream
nor the thin dark frame line beside it is left. Nothing is stretched and nothing is redrawn.

Writes  scenes/scene_01.png … scene_12.png     the scenes as cut from the sheet
        public/scenes/scene_NN.jpg             working copy for the film: 3× larger (Lanczos), slightly sharpened
        src/data/scenes.json                   sizes and proportions
"""
import json
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "storyboard.png")
ROWS, COLS = 3, 4
UP = 3


def cream(a):
    R, G, B = a[..., 0], a[..., 1], a[..., 2]
    return (R > 225) & (G > 215) & (B > 185) & (R - B < 60) & (R - B > 5)


def runs(profile, thr=0.8):
    idx, out = np.where(profile > thr)[0], []
    for i in idx:
        if out and i - out[-1][1] <= 1:
            out[-1][1] = int(i)
        else:
            out.append([int(i), int(i)])
    return out


def spans(gutters, size):
    edges = [-1] + [v for g in gutters for v in g] + [size]
    return [(edges[i] + 1, edges[i + 1] - 1) for i in range(0, len(edges), 2)]


def main():
    sheet = Image.open(SRC).convert("RGB")
    a = np.asarray(sheet).astype(int)
    H, W = a.shape[:2]
    c = cream(a)
    xs, ys = spans(runs(c.mean(0)), W), spans(runs(c.mean(1)), H)
    if len(xs) != COLS or len(ys) != ROWS:
        raise SystemExit(f"found {len(xs)} columns and {len(ys)} rows instead of {COLS} and {ROWS}")
    os.makedirs(os.path.join(ROOT, "scenes"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "scenes"), exist_ok=True)
    lum = a.mean(2)
    scenes, n = [], 0
    for (y0, y1) in ys:
        for (x0, x1) in xs:
            n += 1
            # trim: a side goes while it is mostly cream paper, or a dark frame line (much darker than the picture two pixels further in)
            def off(line_c, line_l, inner_l):
                return line_c.mean() > 0.5 or line_l.mean() < inner_l.mean() - 28
            for _ in range(7):
                if x1 - x0 < 50 or y1 - y0 < 50:
                    break
                moved = False
                if x0 > 0 and off(c[y0:y1 + 1, x0], lum[y0:y1 + 1, x0], lum[y0:y1 + 1, x0 + 3]): x0 += 1; moved = True
                if x1 < W - 1 and off(c[y0:y1 + 1, x1], lum[y0:y1 + 1, x1], lum[y0:y1 + 1, x1 - 3]): x1 -= 1; moved = True
                if y0 > 0 and off(c[y0, x0:x1 + 1], lum[y0, x0:x1 + 1], lum[y0 + 3, x0:x1 + 1]): y0 += 1; moved = True
                if y1 < H - 1 and off(c[y1, x0:x1 + 1], lum[y1, x0:x1 + 1], lum[y1 - 3, x0:x1 + 1]): y1 -= 1; moved = True
                if not moved:
                    break
            cut = sheet.crop((x0, y0, x1 + 1, y1 + 1))
            w, h = cut.size
            name = f"scene_{n:02d}"
            cut.save(os.path.join(ROOT, "scenes", f"{name}.png"))
            big = cut.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
            big.save(os.path.join(ROOT, "public", "scenes", f"{name}.jpg"), quality=94)
            scenes.append({"n": n, "file": f"scenes/{name}.jpg", "srcW": w, "srcH": h, "aspect": round(w / h, 4), "magnification": round(1080 / w, 2)})
            print(f"{name}  x {x0}–{x1}  y {y0}–{y1}  →  {w}x{h}  aspect {w / h:.3f}  (on screen x{1080 / w:.2f})")
    with open(os.path.join(ROOT, "src", "data", "scenes.json"), "w", encoding="utf-8") as f:
        json.dump({"storyboard": "storyboard.png", "scenes": scenes}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
