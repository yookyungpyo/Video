#!/usr/bin/env python3
"""Layers for the scenes that need them — objects cut out of the picture and a plate (the picture without them).

Run from just-do-it/ after split_storyboard.py:   python scripts/make_layers.py

Only what can be separated cleanly is separated: the acid-yellow objects (by colour) and the walking after-images of
scene 5. The character itself (white on light grey) is never cut out or deformed.

  scene 1   clock (shakes), the three alarm marks (pop)            → scene_01_clock.png, _mark1..3.png, _plate.png
  scene 3   the two sweat marks over the head (pop on every rep)   → scene_03_mark1..2.png, _plate.png
  scene 4   the pencil (moves a little while writing)              → scene_04_pencil.png, _plate.png
  scene 5   the four after-images                                  → scene_05_plate.png (picture without them)
  scene 8   the sun (rises)                                        → scene_08_sun.png, _plate.png
Positions (in 0–1 of the picture) go to src/data/layers.json.
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUB = os.path.join(ROOT, "public", "scenes")
load = lambda n: np.asarray(Image.open(os.path.join(PUB, f"scene_{n:02d}.png")).convert("RGB")).astype(np.float32)
save = lambda a, name: Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(os.path.join(PUB, name), optimize=True)


def yellow(a, strength=70):
    """acid yellow: red and green far above blue"""
    return (np.minimum(a[..., 0], a[..., 1]) - a[..., 2] > strength) & (a[..., 1] > 150)


def box(mask, x0, y0, x1, y1):
    h, w = mask.shape
    m = np.zeros_like(mask)
    m[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] = mask[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]
    return m


def fill_holes(m):
    f = m.astype(np.uint8).copy()
    ff = np.zeros((f.shape[0] + 2, f.shape[1] + 2), np.uint8)
    inv = (1 - f).copy()
    cv2.floodFill(inv, ff, (0, 0), 0)
    return (f | inv).astype(bool)


def layer(a, mask, name, soft=1.2):
    """cut the masked part out as an RGBA file, cropped to its box; returns the box in 0–1"""
    h, w = mask.shape
    ys, xs = np.where(mask)
    pad = 6
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(w, xs.max() + pad + 1), max(0, ys.min() - pad), min(h, ys.max() + pad + 1)
    al = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), soft)
    al = np.clip((al - 0.25) / 0.5, 0, 1)
    rgba = np.dstack([a, al * 255])[y0:y1, x0:x1]
    save(rgba, name)
    return {"file": f"scenes/{name}", "x": round(x0 / w, 5), "y": round(y0 / h, 5), "w": round((x1 - x0) / w, 5), "h": round((y1 - y0) / h, 5)}


def plate(a, mask, name, grow=5, radius=7):
    m = cv2.dilate(mask.astype(np.uint8), np.ones((2 * grow + 1, 2 * grow + 1), np.uint8)) * 255
    out = cv2.inpaint(np.clip(a, 0, 255).astype(np.uint8)[:, :, ::-1].copy(), m, radius, cv2.INPAINT_TELEA)[:, :, ::-1]
    save(out, name)
    return out


def parts(mask, min_area=200):
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask.astype(np.uint8))
    out = [(st[i, cv2.CC_STAT_LEFT], lab == i) for i in range(1, n) if st[i, cv2.CC_STAT_AREA] >= min_area]
    return [m for _, m in sorted(out, key=lambda t: t[0])]


def main():
    L = {}
    # ---- scene 1: the clock and the alarm marks -------------------------------------------------------------
    a = load(1)
    y = yellow(a)
    clock = fill_holes(box(y, 0.62, 0.55, 1.0, 1.0))
    marks = parts(box(y, 0.72, 0.2, 0.95, 0.56))
    L["1"] = {"clock": layer(a, clock, "scene_01_clock.png"), "marks": [layer(a, m, f"scene_01_mark{i + 1}.png") for i, m in enumerate(marks)], "plate": "scenes/scene_01_plate.png"}
    plate(a, clock | np.any(marks, 0), "scene_01_plate.png")
    # ---- scene 3: the sweat marks ---------------------------------------------------------------------------
    a = load(3)
    marks = parts(box(yellow(a), 0.36, 0.02, 0.5, 0.3))
    L["3"] = {"marks": [layer(a, m, f"scene_03_mark{i + 1}.png") for i, m in enumerate(marks)], "plate": "scenes/scene_03_plate.png"}
    plate(a, np.any(marks, 0), "scene_03_plate.png")
    # ---- scene 4: the pencil --------------------------------------------------------------------------------
    a = load(4)
    pen = max(parts(box(yellow(a), 0.27, 0.42, 0.5, 0.9)), key=lambda m: m.sum())
    L["4"] = {"pencil": layer(a, pen, "scene_04_pencil.png"), "plate": "scenes/scene_04_plate.png"}
    plate(a, pen, "scene_04_plate.png", grow=3, radius=5)
    # ---- scene 8: the sun -----------------------------------------------------------------------------------
    a = load(8)
    sun = box(yellow(a, 90), 0.62, 0.4, 0.98, 0.8)
    sun = max(parts(sun), key=lambda m: m.sum())
    L["8"] = {"sun": layer(a, sun, "scene_08_sun.png", soft=2.0), "plate": "scenes/scene_08_plate.png"}
    # the sky behind the sun: every row is continued straight across from left and right of it (the sky only changes with height)
    m = cv2.dilate(sun.astype(np.uint8), np.ones((37, 37), np.uint8)).astype(bool)
    out = a.copy()
    for yy in np.where(m.any(1))[0]:
        xs = np.where(m[yy])[0]
        x0, x1 = max(0, xs.min() - 1), min(a.shape[1] - 1, xs.max() + 1)
        l, r = a[yy, max(0, x0 - 12):x0 + 1].mean(0), a[yy, x1:x1 + 13].mean(0)
        t = ((np.arange(x0, x1 + 1) - x0) / max(1, x1 - x0))[:, None]
        out[yy, x0:x1 + 1] = l * (1 - t) + r * t
    soft = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 6)[..., None]
    out = a * (1 - soft) + cv2.GaussianBlur(out, (0, 0), 3) * soft
    save(out, "scene_08_plate.png")
    # ---- scene 5: the picture without the after-images ------------------------------------------------------
    a = load(5)
    h, w = a.shape[:2]
    slope = (np.minimum(a[..., 0], a[..., 1]) - a[..., 2] > 120)                 # the saturated ground (the yellow ghosts are far paler)
    slope = cv2.morphologyEx(slope.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)).astype(bool)
    edge = np.full(w, h, int)                                                    # first ground pixel of every column
    for x in range(w):
        col = np.where(slope[int(0.6 * h):, x])[0]
        if len(col):
            edge[x] = int(0.6 * h) + col[0]
    X, Y = np.meshgrid(np.arange(w), np.arange(h))
    above = Y < (edge[None, :] - 2)
    tint = (np.minimum(a[..., 0], a[..., 1]) - a[..., 2] > 35)                   # yellow-tinted = after-image 3 or 4 (the character itself stays under 25)
    ghosts = above & ((X > 0.035 * w) & (X < 0.435 * w) & (Y > 0.07 * h) | (X >= 0.435 * w) & (X < 0.70 * w) & tint)
    ghosts = cv2.morphologyEx(ghosts.astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    ghosts = cv2.dilate(ghosts, np.ones((5, 5), np.uint8)).astype(bool) & above
    # the backdrop behind them: a smooth gradient — rebuilt from the top rows and the left columns of the picture
    top = cv2.GaussianBlur(a[int(0.02 * h):int(0.10 * h)].mean(0)[None], (0, 0), 25)[0]          # colour along x
    left = cv2.GaussianBlur(a[:, : int(0.03 * w)].mean(1)[:, None], (1, 0), 25)[:, 0]            # colour along y
    bg = top[None, :, :] + (left[:, None, :] - left[int(0.06 * h)][None, None, :])
    soft = cv2.GaussianBlur(ghosts.astype(np.float32), (0, 0), 2.5)[..., None]
    out = a * (1 - soft) + bg * soft
    save(out, "scene_05_plate.png")
    # right of x 0.52 the film keeps the original picture: the nearest after-image overlaps the character there
    L["5"] = {"plate": "scenes/scene_05_plate.png", "ghosts": [0.035, 0.52]}
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(L, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(json.dumps(L, ensure_ascii=False)[:700])


if __name__ == "__main__":
    main()
