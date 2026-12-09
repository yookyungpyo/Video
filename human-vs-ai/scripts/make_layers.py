#!/usr/bin/env python3
"""Layers: the lime "spark" marks of scenes 1, 3 and 5 cut out of the picture (by colour), and plates without them —
so that the marks can pop on their own. Nothing else is cut out; the characters are never touched.

Run from human-vs-ai/ after split_storyboard.py:   python scripts/make_layers.py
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
    for n, bx in ((1, (0.42, 0.04, 0.66, 0.42)), (3, (0.46, 0.04, 0.70, 0.44)), (5, (0.66, 0.22, 0.88, 0.62))):
        a = load(n)
        marks = parts(box(yellow(a), *bx), min_area=120)
        L[str(n)] = {"marks": [layer(a, m, f"scene_{n:02d}_mark{i + 1}.png") for i, m in enumerate(marks)], "plate": f"scenes/scene_{n:02d}_plate.png"}
        plate(a, np.any(marks, 0), f"scene_{n:02d}_plate.png", grow=6, radius=8)
        print(n, len(marks), "marks")
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(L, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
