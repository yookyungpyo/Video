#!/usr/bin/env python3
"""Split storyboard.png (2 × 4 panels separated by white lines) into eight scenes.

Run from just-do-it/:   python scripts/split_storyboard.py        (Python 3 + numpy + Pillow + opencv-python)

The separators are found in the pixels: columns / rows that are pure white almost from edge to edge. Each scene is cut
between them; three more pixels are taken off on the separator sides (their soft edge). Nothing is stretched.

Writes  scenes/scene_01.png … scene_08.png      the scenes as cut from the sheet
        public/scenes/scene_NN.png              working copy for the film: 2× larger (Lanczos), a little crisper
        src/data/scenes.json                    sizes, proportions and the colours of the top and bottom edge of each
                                                scene (the film continues the backdrop above and below the picture in
                                                exactly these colours)
The layers of the scenes (objects cut out, plates without them) are made by scripts/make_layers.py.
"""
import json
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "storyboard.png")
ROWS, COLS, UP = 4, 2, 2


def groups(profile, thr=0.7, gap=6):
    out = []
    for i in np.where(profile > thr)[0]:
        if out and i - out[-1][1] <= gap:
            out[-1][1] = int(i)
        else:
            out.append([int(i), int(i)])
    return out


def main():
    sheet = Image.open(SRC).convert("RGB")
    a = np.asarray(sheet).astype(float)
    white = (a.mean(2) > 250) & (a.max(2) - a.min(2) < 6)
    vs, hs = groups(white.mean(0)), groups(white.mean(1))
    if len(vs) != COLS - 1 or len(hs) != ROWS - 1:
        raise SystemExit(f"found {len(vs)} vertical and {len(hs)} horizontal separators instead of {COLS - 1} and {ROWS - 1}")
    W, H = sheet.size
    M = 3
    xs = [(0, vs[0][0] - M - 1)] + [(vs[i][1] + M + 1, vs[i + 1][0] - M - 1) for i in range(COLS - 2)] + [(vs[-1][1] + M + 1, W - 1)]
    ys = [(0, hs[0][0] - M - 1)] + [(hs[i][1] + M + 1, hs[i + 1][0] - M - 1) for i in range(ROWS - 2)] + [(hs[-1][1] + M + 1, H - 1)]
    os.makedirs(os.path.join(ROOT, "scenes"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "scenes"), exist_ok=True)
    hexc = lambda v: "#%02X%02X%02X" % tuple(int(round(c)) for c in v)
    scenes, n = [], 0
    for y0, y1 in ys:
        for x0, x1 in xs:
            n += 1
            cut = sheet.crop((x0, y0, x1 + 1, y1 + 1))
            w, h = cut.size
            name = f"scene_{n:02d}"
            cut.save(os.path.join(ROOT, "scenes", f"{name}.png"))
            big = cut.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.0, percent=60, threshold=2))
            big.save(os.path.join(ROOT, "public", "scenes", f"{name}.png"))
            p = np.asarray(cut).astype(float)
            top, bottom = np.median(p[:3].reshape(-1, 3), 0), np.median(p[-3:].reshape(-1, 3), 0)
            scenes.append({"n": n, "file": f"scenes/{name}.png", "srcW": w, "srcH": h, "aspect": round(w / h, 4), "top": hexc(top), "bottom": hexc(bottom)})
            print(f"{name}  x {x0}–{x1}  y {y0}–{y1}  →  {w}x{h}  aspect {w / h:.3f}  top {hexc(top)}  bottom {hexc(bottom)}")
    with open(os.path.join(ROOT, "src", "data", "scenes.json"), "w", encoding="utf-8") as f:
        json.dump({"storyboard": "storyboard.png", "up": UP, "scenes": scenes}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
