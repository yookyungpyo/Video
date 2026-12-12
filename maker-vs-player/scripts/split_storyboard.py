#!/usr/bin/env python3
"""Split storyboard.png (4 × 2 panels separated by white lines) into eight scenes.

Run from maker-vs-player/:   python scripts/split_storyboard.py     (Python 3 + numpy + Pillow)

The separators are found in the pixels: columns / rows that are white almost from edge to edge. Each scene is cut
between them, two more pixels off on the separator sides (their soft edge). Nothing is stretched.

Writes  scenes/scene_01.png … scene_08.png      the scenes as cut from the sheet
        public/scenes/scene_NN.png              working copy for the film: 3× larger (Lanczos), a little crisper
        src/data/scenes.json                    sizes, proportions and the colour of the backdrop of each scene
"""
import json
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "storyboard.png")
ROWS, COLS, UP = 2, 4, 3


def groups(profile, thr=0.8, gap=3):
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
    white = a.min(2) > 246
    W, H = sheet.size
    vs = [g for g in groups(white.mean(0)) if 8 < g[0] < W - 8]
    hs = [g for g in groups(white.mean(1)) if 8 < g[0] < H - 8]
    if len(vs) != COLS - 1 or len(hs) != ROWS - 1:
        raise SystemExit(f"found {len(vs)} vertical and {len(hs)} horizontal separators instead of {COLS - 1} and {ROWS - 1}")
    M = 2
    xs = [(0, vs[0][0] - 1 - M)] + [(vs[i][1] + 1 + M, vs[i + 1][0] - 1 - M) for i in range(COLS - 2)] + [(vs[-1][1] + 1 + M, W - 1)]
    ys = [(0, hs[0][0] - 1 - M)] + [(hs[i][1] + 1 + M, hs[i + 1][0] - 1 - M) for i in range(ROWS - 2)] + [(hs[-1][1] + 1 + M, H - 1)]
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
            big = cut.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.4, percent=70, threshold=2))
            big.save(os.path.join(ROOT, "public", "scenes", f"{name}.png"))
            p = np.asarray(cut).astype(float)
            edge = lambda rows: hexc(np.median(rows.reshape(-1, 3), 0))
            scenes.append({"n": n, "file": f"scenes/{name}.png", "srcW": w, "srcH": h, "aspect": round(w / h, 4),
                           "top": edge(p[:6]), "bottom": edge(p[-6:]), "left": edge(p[:, :6]), "right": edge(p[:, -6:])})
            print(f"{name}  x {x0}–{x1}  y {y0}–{y1}  →  {w}x{h}  aspect {w / h:.3f}  top {scenes[-1]['top']} bottom {scenes[-1]['bottom']} left {scenes[-1]['left']} right {scenes[-1]['right']}")
    with open(os.path.join(ROOT, "src", "data", "scenes.json"), "w", encoding="utf-8") as f:
        json.dump({"storyboard": "storyboard.png", "up": UP, "scenes": scenes}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
