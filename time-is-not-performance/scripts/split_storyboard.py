#!/usr/bin/env python3
"""Split storyboard.png (3 × 3) into its nine pictures, 01–09 from the upper left to the lower right.

Run from time-is-not-performance/:   python scripts/split_storyboard.py     (Python 3 + numpy + Pillow)

The white separators are found in the pixels (rows and columns that are white from end to end); each picture is
cut between them, three more pixels off on every side (the soft edge of a separator). Nothing is stretched.

Writes  scenes/scene_01.png … scene_09.png      the pictures as cut from the sheet
        public/scenes/scene_NN.png              working copy for the film: 3× larger (Lanczos), a little crisper
        src/data/scenes.json                    sizes, and the colour of each picture's upper and lower edge
"""
import json
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GRID, UP, M = (3, 3), 3, 3


def groups(profile, thr=0.94):
    out = []
    for i in np.where(profile > thr)[0]:
        if out and i - out[-1][1] <= 3:
            out[-1][1] = int(i)
        else:
            out.append([int(i), int(i)])
    return out


def spans(seps, size, n):
    inner = [g for g in seps if 8 < g[0] and g[1] < size - 9]
    if len(inner) != n - 1:
        raise SystemExit(f"found {len(inner)} separators instead of {n - 1}: {inner}")
    edges = [M] + [v for g in inner for v in (g[0] - 1 - M, g[1] + 1 + M)] + [size - 1 - M]
    return [(edges[2 * i], edges[2 * i + 1]) for i in range(n)]


def main():
    sheet = Image.open(os.path.join(ROOT, "storyboard.png")).convert("RGB")
    a = np.asarray(sheet).astype(float)
    white = a.min(2) > 246
    W, H = sheet.size
    rows, cols = spans(groups(white.mean(1)), H, GRID[0]), spans(groups(white.mean(0)), W, GRID[1])
    os.makedirs(os.path.join(ROOT, "scenes"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "scenes"), exist_ok=True)
    scenes, n = [], 0
    for y0, y1 in rows:
        for x0, x1 in cols:
            n += 1
            cut = sheet.crop((x0, y0, x1 + 1, y1 + 1))
            w, h = cut.size
            name = f"scene_{n:02d}"
            cut.save(os.path.join(ROOT, "scenes", f"{name}.png"))
            cut.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.4, percent=70, threshold=2)).save(os.path.join(ROOT, "public", "scenes", f"{name}.png"))
            px = np.asarray(cut).astype(float)                 # the colour of the upper and the lower edge: the card continues the picture with them
            edge = lambda rows: [int(round(v)) for v in np.median(rows.reshape(-1, 3), axis=0)]
            scenes.append({"n": n, "file": f"scenes/{name}.png", "srcW": w, "srcH": h, "aspect": round(w / h, 4), "top": edge(px[:4]), "bottom": edge(px[-4:])})
            print(f"{name}  x {x0}–{x1}  y {y0}–{y1}  →  {w}x{h}  aspect {w / h:.3f}")
    with open(os.path.join(ROOT, "src", "data", "scenes.json"), "w", encoding="utf-8") as f:
        json.dump({"storyboard": "storyboard.png", "up": UP, "scenes": scenes}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
