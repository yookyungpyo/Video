#!/usr/bin/env python3
"""Prepare the two parts of the pictures that the film switches on and off.

Run from dying-company/ after split_storyboard.py:   python scripts/make_layers.py   (numpy + Pillow + opencv)

Writes into public/layers/
  cracks_01.png       the cracks of the building in scene 1, as a lime line (it flashes along the real cracks)
  fg_NN.png           the figure in the foreground of scenes 1, 2, 6 and 7, cut out (GrabCut from a rectangle and a few seeds)
  plate_NN.png        the same scene with that figure painted out, so the figure can move a little in front of it (parallax)
  lights_07_N.png     the lit windows of scene 7 in groups, with the light off: the same pixels, grey and dark
                      (laid over the scene one group after the other, the lights go out)
and src/data/layers.json: where each part sits (fractions of its scene).

The figures themselves are never repainted: a cut-out is the original pixels, and only the strip of background
that it uncovers when it moves is filled in.
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = 3
OUT = os.path.join(ROOT, "public", "layers")
load = lambda n: np.asarray(Image.open(os.path.join(ROOT, "public", "scenes", f"scene_{n:02d}.png")).convert("RGB")).astype(np.float32)
yellow = lambda a: np.clip(np.minimum(a[..., 0], a[..., 1]) - a[..., 2], 0, 255)


def save_part(name, rgba, pad=10):
    a = rgba[..., 3] > 6
    ys, xs = np.where(a)
    h, w = a.shape
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(w, xs.max() + pad + 1), max(0, ys.min() - pad), min(h, ys.max() + pad + 1)
    Image.fromarray(np.clip(rgba[y0:y1, x0:x1], 0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, f"{name}.png"))
    return {"file": f"layers/{name}.png", "x": round(x0 / w, 5), "y": round(y0 / h, 5), "w": round((x1 - x0) / w, 5), "h": round((y1 - y0) / h, 5)}


# the figure in front: scene → (rectangle that holds it, sure areas inside it, sure areas of background), each area
# an ellipse (x, y, rx, ry) — fractions of the scene
FRONT = {
    1: ((0.0, 0.46, 0.49, 1.0), [(0.2, 0.67, 0.13, 0.1), (0.24, 0.9, 0.1, 0.08), (0.1, 0.92, 0.06, 0.06)], []),
    2: ((0.02, 0.4, 0.98, 1.0), [(0.3, 0.6, 0.1, 0.08), (0.52, 0.56, 0.08, 0.07), (0.76, 0.72, 0.09, 0.09), (0.3, 0.88, 0.1, 0.08), (0.75, 0.92, 0.1, 0.06)], [(0.86, 0.36, 0.16, 0.2)]),
    6: ((0.1, 0.2, 0.62, 0.99), [(0.3, 0.38, 0.1, 0.09), (0.3, 0.68, 0.07, 0.1), (0.47, 0.86, 0.04, 0.05), (0.26, 0.9, 0.05, 0.04)], []),
    7: ((0.04, 0.44, 0.4, 1.0), [(0.2, 0.62, 0.09, 0.08), (0.2, 0.86, 0.06, 0.09)], []),
}


def front(n):
    """cut the figure out with GrabCut; paint it out of the plate (only a rim of that paint is ever seen)"""
    a = load(n)
    h, w = a.shape[:2]
    (x0, y0, x1, y1), seeds, back = FRONT[n]
    small = cv2.resize(a.astype(np.uint8), (w // UP, h // UP), interpolation=cv2.INTER_AREA)
    sh, sw = small.shape[:2]
    m = np.full((sh, sw), cv2.GC_BGD, np.uint8)
    m[int(y0 * sh):int(y1 * sh), int(x0 * sw):int(x1 * sw)] = cv2.GC_PR_FGD
    for sx, sy, rx, ry in seeds:
        cv2.ellipse(m, (int(sx * sw), int(sy * sh)), (int(rx * sw), int(ry * sh)), 0, 0, 360, int(cv2.GC_FGD), -1)
    for sx, sy, rx, ry in back:
        cv2.ellipse(m, (int(sx * sw), int(sy * sh)), (int(rx * sw), int(ry * sh)), 0, 0, 360, int(cv2.GC_BGD), -1)
    cv2.grabCut(cv2.cvtColor(small, cv2.COLOR_RGB2BGR), m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    fg = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    n_, lab, st, _ = cv2.connectedComponentsWithStats(fg, 8)
    fg = np.isin(lab, [i for i in range(1, n_) if st[i, cv2.CC_STAT_AREA] > 0.004 * sh * sw]).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (7, 7)))
    big = cv2.resize(fg.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    alpha = np.clip((cv2.GaussianBlur(big, (0, 0), 2.2) - 0.42) / 0.3, 0, 1)
    hole = cv2.dilate((big > 0.3).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))
    k = 4                                                     # paint the figure out at a quarter of the size: smooth, and fast
    lo = cv2.inpaint(cv2.resize(a.astype(np.uint8), (w // k, h // k), interpolation=cv2.INTER_AREA), cv2.resize(hole, (w // k, h // k), interpolation=cv2.INTER_NEAREST), 6, cv2.INPAINT_TELEA)
    fill = cv2.GaussianBlur(cv2.resize(lo, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32), (0, 0), 5)
    soft = cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 5)[..., None]
    Image.fromarray(np.clip(a * (1 - soft) + fill * soft, 0, 255).astype(np.uint8)).save(os.path.join(OUT, f"plate_{n:02d}.png"))
    d = save_part(f"fg_{n:02d}", np.dstack([a, alpha * 255]), pad=6)
    return {"fg": d, "plate": f"layers/plate_{n:02d}.png"}


def main():
    os.makedirs(OUT, exist_ok=True)
    L = {}
    # scene 1 — the cracks: thin dark lines on the light wall of the building (not its windows)
    a = load(1)
    h, w = a.shape[:2]
    lum = a.mean(2)
    wall = np.zeros((h, w), np.uint8)
    poly = np.array([(0.615, 0.2), (0.7, 0.215), (0.83, 0.33), (0.875, 0.36), (0.875, 0.63), (0.93, 0.66), (0.93, 0.735), (0.83, 0.735), (0.8, 0.62), (0.62, 0.56)]) * (w, h)
    cv2.fillPoly(wall, [poly.astype(np.int32)], 1)
    local = cv2.GaussianBlur(lum, (0, 0), 14)                  # a crack is much darker than the wall around it
    dark = ((local - lum) > 34) & (lum < 120) & (wall > 0)
    n_, lab, st, _ = cv2.connectedComponentsWithStats(dark.astype(np.uint8), 8)
    keep = np.zeros_like(dark)
    for i in range(1, n_):
        if st[i, cv2.CC_STAT_AREA] > 70 and max(st[i, cv2.CC_STAT_WIDTH], st[i, cv2.CC_STAT_HEIGHT]) > 34:
            keep |= lab == i
    alpha = np.clip(cv2.GaussianBlur(cv2.dilate(keep.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.6) * 1.7, 0, 1)
    L["1"] = {"cracks": save_part("cracks_01", np.dstack([np.full((h, w), 214.0), np.full((h, w), 255.0), np.full((h, w), 40.0), alpha * 255]))}
    # scene 7 — the lit windows, grouped from the top of the building down to the entrance
    a = load(7)
    h, w = a.shape[:2]
    lit = (yellow(a) > 70) & (a[..., 1] > 150)
    lit[:, : int(0.3 * w)] = False
    n_, lab, st, cen = cv2.connectedComponentsWithStats(cv2.dilate(lit.astype(np.uint8), np.ones((9, 9), np.uint8)), 8)
    comps = sorted([i for i in range(1, n_) if st[i, cv2.CC_STAT_AREA] > 260], key=lambda i: cen[i][1])
    G = 5
    groups = [comps[k * len(comps) // G:(k + 1) * len(comps) // G] for k in range(G)]
    L["7"] = {"lights": []}
    for k, g in enumerate(groups):
        m = np.isin(lab, g)
        near = cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))).astype(np.float32)   # the glow around a window goes out with it
        al = np.clip(cv2.GaussianBlur(near, (0, 0), 9.0) * 1.3, 0, 1) * np.clip(cv2.GaussianBlur(yellow(a), (0, 0), 3) / 26, 0, 1)
        yn = np.clip(cv2.GaussianBlur(yellow(a), (0, 0), 1.2) / 140, 0, 1)
        dim = a.mean(2) * (1 - 0.64 * yn)                       # the same pixels with the light off: no yellow; the brighter the light was, the darker now
        cover = np.dstack([dim * 0.97, dim * 0.95, dim * 1.08, al * 255])
        L["7"]["lights"].append(save_part(f"lights_07_{k + 1}", cover))
    print("scene 7: lit window areas", len(comps), "→", G, "groups")
    for n in FRONT:
        L.setdefault(str(n), {}).update(front(n))
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(L, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
