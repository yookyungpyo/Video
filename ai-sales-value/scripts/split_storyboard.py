#!/usr/bin/env python3
"""Split storyboard.png (five pictures side by side, separated by white lines) into five scenes.

Run from ai-sales-value/:   python scripts/split_storyboard.py     (Python 3 + numpy + Pillow)

The separators are found in the pixels (columns / rows that are white from edge to edge). Each scene is cut between
them, two more pixels off on every side (their soft edge). Nothing is stretched.

Writes  scenes/scene_01.png … scene_05.png      the scenes as cut from the sheet
        public/scenes/scene_NN.png              working copy for the film: 3× larger (Lanczos), a little crisper
        src/data/scenes.json                    sizes and the backdrop colour at the edges of each scene
"""
import json
import os

import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N, UP, M = 5, 3, 2


def groups(profile, thr=0.97):
    out = []
    for i in np.where(profile > thr)[0]:
        if out and i - out[-1][1] <= 2:
            out[-1][1] = int(i)
        else:
            out.append([int(i), int(i)])
    return out


def main():
    sheet = Image.open(os.path.join(ROOT, "storyboard.png")).convert("RGB")
    a = np.asarray(sheet).astype(float)
    white = a.min(2) > 250
    W, H = sheet.size
    vs, hs = groups(white.mean(0)), groups(white.mean(1))
    inner = [g for g in vs if 8 < g[0] < W - 8]
    if len(inner) != N - 1:
        raise SystemExit(f"found {len(inner)} separators instead of {N - 1}")
    x_lo = vs[0][1] + 1 if vs[0][0] <= 8 else 0
    x_hi = vs[-1][0] - 1 if vs[-1][1] >= W - 9 else W - 1
    y_lo = hs[0][1] + 1 if hs and hs[0][0] <= 8 else 0
    y_hi = hs[-1][0] - 1 if hs and hs[-1][1] >= H - 9 else H - 1
    xs = [x_lo] + [v for g in inner for v in (g[0] - 1, g[1] + 1)] + [x_hi]
    os.makedirs(os.path.join(ROOT, "scenes"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "scenes"), exist_ok=True)
    hexc = lambda v: "#%02X%02X%02X" % tuple(int(round(c)) for c in v)
    scenes = []
    for n in range(N):
        x0, x1 = xs[2 * n] + M, xs[2 * n + 1] - M
        cut = sheet.crop((x0, y_lo + M, x1 + 1, y_hi - M + 1))
        w, h = cut.size
        name = f"scene_{n + 1:02d}"
        cut.save(os.path.join(ROOT, "scenes", f"{name}.png"))
        big = cut.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.6, percent=80, threshold=2))
        big.save(os.path.join(ROOT, "public", "scenes", f"{name}.png"))
        p = np.asarray(cut).astype(float)
        edge = lambda rows: hexc(np.median(rows.reshape(-1, 3), 0))
        scenes.append({"n": n + 1, "file": f"scenes/{name}.png", "srcW": w, "srcH": h, "aspect": round(w / h, 4),
                       "top": edge(p[:6]), "bottom": edge(p[-6:]), "left": edge(p[:, :6]), "right": edge(p[:, -6:])})
        print(f"{name}  x {x0}–{x1}  →  {w}x{h}  aspect {w / h:.3f}  top {scenes[-1]['top']} bottom {scenes[-1]['bottom']} left {scenes[-1]['left']} right {scenes[-1]['right']}")
    with open(os.path.join(ROOT, "src", "data", "scenes.json"), "w", encoding="utf-8") as f:
        json.dump({"storyboard": "storyboard.png", "up": UP, "scenes": scenes}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
