#!/usr/bin/env python3
"""Split storyboard.png (3 × 3 panels separated by white lines) into nine scenes.

Run from ax-enterprise-context/:   python scripts/split_storyboard.py     (Python 3 + numpy + Pillow + opencv-python)

The separators are found in the pixels: columns / rows that are white almost from edge to edge. Each scene is cut
between them. The panels of this sheet have rounded corners — the white left in the four corners is filled with the
backdrop next to it (inpainting of a few pixels), so no white separator is left anywhere. Nothing is stretched.

Writes  scenes/scene_01.png … scene_09.png      the scenes as cut from the sheet (corners filled)
        public/scenes/scene_NN.png              working copy for the film: 3× larger (Lanczos), a little crisper
        src/data/scenes.json                    sizes, proportions and the colours of the top and bottom edge of each
                                                scene (the film continues the backdrop above the picture in these colours)
"""
import json
import os

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "storyboard.png")
ROWS, COLS, UP = 3, 3, 3


def groups(profile, thr=0.9, gap=3):
    out = []
    for i in np.where(profile > thr)[0]:
        if out and i - out[-1][1] <= gap:
            out[-1][1] = int(i)
        else:
            out.append([int(i), int(i)])
    return out


def fill_corners(cut):
    """the rounded corners: near-white pixels connected to a corner of the cut are replaced by the backdrop"""
    a = np.asarray(cut).copy()
    h, w = a.shape[:2]
    light = ((a.min(2) > 232)).astype(np.uint8)
    mask = np.zeros((h, w), np.uint8)
    for cx, cy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)):
        if light[cy, cx]:
            ff = np.zeros((h + 2, w + 2), np.uint8)
            tmp = light.copy()
            cv2.floodFill(tmp, ff, (cx, cy), 2)
            m = tmp == 2
            box = np.zeros((h, w), bool)                     # a corner is never larger than 26 px
            box[max(0, cy - 26):cy + 27, max(0, cx - 26):cx + 27] = True
            mask |= (m & box).astype(np.uint8)
    mask = cv2.dilate(mask, np.ones((7, 7), np.uint8))
    out = cv2.inpaint(a[:, :, ::-1].copy(), mask * 255, 6, cv2.INPAINT_TELEA)[:, :, ::-1]
    return Image.fromarray(out), int(mask.sum())


def main():
    sheet = Image.open(SRC).convert("RGB")
    a = np.asarray(sheet).astype(float)
    white = a.min(2) > 243
    vs, hs = groups(white.mean(0)), groups(white.mean(1))
    if len(vs) != COLS + 1 or len(hs) != ROWS + 1:
        raise SystemExit(f"found {len(vs)} vertical and {len(hs)} horizontal white bands instead of {COLS + 1} and {ROWS + 1}")
    M = 2                                                    # the soft edge of a separator
    xs = [(vs[i][1] + 1 + M, vs[i + 1][0] - 1 - M) for i in range(COLS)]
    ys = [(hs[i][1] + 1 + M, hs[i + 1][0] - 1 - M) for i in range(ROWS)]
    os.makedirs(os.path.join(ROOT, "scenes"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "scenes"), exist_ok=True)
    hexc = lambda v: "#%02X%02X%02X" % tuple(int(round(c)) for c in v)
    scenes, n = [], 0
    for y0, y1 in ys:
        for x0, x1 in xs:
            n += 1
            cut, filled = fill_corners(sheet.crop((x0, y0, x1 + 1, y1 + 1)))
            w, h = cut.size
            name = f"scene_{n:02d}"
            cut.save(os.path.join(ROOT, "scenes", f"{name}.png"))
            big = cut.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.4, percent=70, threshold=2))
            big.save(os.path.join(ROOT, "public", "scenes", f"{name}.png"))
            p = np.asarray(cut).astype(float)
            cols = lambda rows: [hexc(np.median(rows[:, int(i * w / 12): int((i + 1) * w / 12)].reshape(-1, 3), 0)) for i in range(12)]
            top, bottom = cols(p[:4]), cols(p[-4:])
            scenes.append({"n": n, "file": f"scenes/{name}.png", "srcW": w, "srcH": h, "aspect": round(w / h, 4), "top": top, "bottom": bottom})
            print(f"{name}  x {x0}–{x1}  y {y0}–{y1}  →  {w}x{h}  aspect {w / h:.3f}  corner px filled {filled}  top {top[0]}…{top[-1]}  bottom {bottom[0]}…{bottom[-1]}")
    with open(os.path.join(ROOT, "src", "data", "scenes.json"), "w", encoding="utf-8") as f:
        json.dump({"storyboard": "storyboard.png", "up": UP, "scenes": scenes}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
