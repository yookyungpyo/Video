#!/usr/bin/env python3
"""Split storyboard.png (2 columns × 5 rows, separated by white lines) into ten scenes, left to right, top to bottom.

Run from brand-is-experience/:   python scripts/split_storyboard.py     (Python 3 + numpy + Pillow)

The separators are found in the pixels (columns / rows that are white from edge to edge). Each scene is cut between
them, two more pixels off on the separator sides (their soft edge). Nothing is stretched.

Writes  scenes/scene_01.png … scene_10.png      the scenes as cut from the sheet
        public/scenes/scene_NN.png              working copy for the film: 3× larger (Lanczos), a little crisper
        src/data/scenes.json                    sizes
"""
import json
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ROWS, COLS, UP, M = 5, 2, 3, 2


def groups(profile, thr=0.9):
    out = []
    for i in np.where(profile > thr)[0]:
        if out and i - out[-1][1] <= 2:
            out[-1][1] = int(i)
        else:
            out.append([int(i), int(i)])
    return out


def spans(seps, size, n):
    inner = [g for g in seps if 8 < g[0] < size - 8]
    if len(inner) != n - 1:
        raise SystemExit(f"found {len(inner)} separators instead of {n - 1}")
    edges = [0] + [v for g in inner for v in (g[0] - 1 - M, g[1] + 1 + M)] + [size - 1]
    return [(edges[2 * i], edges[2 * i + 1]) for i in range(n)]


def main():
    sheet = Image.open(os.path.join(ROOT, "storyboard.png")).convert("RGB")
    a = np.asarray(sheet).astype(float)
    white = a.min(2) > 235
    W, H = sheet.size
    xs, ys = spans(groups(white.mean(0)), W, COLS), spans(groups(white.mean(1)), H, ROWS)
    os.makedirs(os.path.join(ROOT, "scenes"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "scenes"), exist_ok=True)
    scenes, n = [], 0
    for y0, y1 in ys:
        for x0, x1 in xs:
            n += 1
            cut = sheet.crop((x0, y0, x1 + 1, y1 + 1))
            w, h = cut.size
            name = f"scene_{n:02d}"
            cut.save(os.path.join(ROOT, "scenes", f"{name}.png"))
            cut.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.4, percent=70, threshold=2)).save(os.path.join(ROOT, "public", "scenes", f"{name}.png"))
            scenes.append({"n": n, "file": f"scenes/{name}.png", "srcW": w, "srcH": h, "aspect": round(w / h, 4)})
            print(f"{name}  x {x0}–{x1}  y {y0}–{y1}  →  {w}x{h}  aspect {w / h:.3f}")
    with open(os.path.join(ROOT, "src", "data", "scenes.json"), "w", encoding="utf-8") as f:
        json.dump({"storyboard": "storyboard.png", "up": UP, "scenes": scenes}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
