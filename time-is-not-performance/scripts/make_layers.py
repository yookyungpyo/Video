#!/usr/bin/env python3
"""Prepare the parts of the pictures that move on their own.

Run from time-is-not-performance/ after split_storyboard.py:   python scripts/make_layers.py   (numpy + Pillow + opencv)

Writes into public/layers/
  q_01_1.png, q_01_2.png      the two question marks of picture 1, and plate_01.png without them (they pop up one by one)
  beam_07.png                 the beam of the scale of picture 7 with both pans, and plate_07.png with only the stand
                              (the beam tips towards the chart)
and src/data/layers.json: where each part sits (fractions of its picture), and the clocks of pictures 2, 3 and 5:
centre, radius of the face and its colour (the film lays a face of its own over them and turns the hands).

The characters are never repainted: a part is the original pixels, and only what it uncovers is filled in.
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "layers")
load = lambda n: np.asarray(Image.open(os.path.join(ROOT, "public", "scenes", f"scene_{n:02d}.png")).convert("RGB")).astype(np.float32)
yellow = lambda a: np.clip(np.minimum(a[..., 0], a[..., 1]) - a[..., 2], 0, 255)
ell = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))


def save_part(name, rgba, pad=8):
    ys, xs = np.where(rgba[..., 3] > 6)
    h, w = rgba.shape[:2]
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(w, xs.max() + pad + 1), max(0, ys.min() - pad), min(h, ys.max() + pad + 1)
    Image.fromarray(np.clip(rgba[y0:y1, x0:x1], 0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, f"{name}.png"))
    return {"file": f"layers/{name}.png", "x": round(x0 / w, 5), "y": round(y0 / h, 5), "w": round((x1 - x0) / w, 5), "h": round((y1 - y0) / h, 5)}


def paint_out(a, hole, name, k=4, soft=4.0):
    """fill the hole from its surroundings (at a fraction of the size: smooth), keep everything else"""
    h, w = a.shape[:2]
    lo = cv2.inpaint(cv2.resize(a.astype(np.uint8), (w // k, h // k), interpolation=cv2.INTER_AREA), cv2.resize(hole, (w // k, h // k), interpolation=cv2.INTER_NEAREST), 5, cv2.INPAINT_TELEA)
    fill = cv2.GaussianBlur(cv2.resize(lo, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32), (0, 0), soft)
    soft = np.clip(cv2.GaussianBlur(hole.astype(np.float32), (0, 0), soft) * 2, 0, 1)[..., None]
    Image.fromarray(np.clip(a * (1 - soft) + fill * soft, 0, 255).astype(np.uint8)).save(os.path.join(OUT, f"{name}.png"))
    return f"layers/{name}.png"


def marks():
    a = load(1)
    h, w = a.shape[:2]
    m = (yellow(a) > 40).astype(np.uint8)
    m[int(0.45 * h):] = 0
    m[:, : int(0.15 * w)] = 0                                 # the plant on the left edge is lime too
    n_, lab, st, cen = cv2.connectedComponentsWithStats(cv2.dilate(m, ell(41)), 8)
    comps = sorted([i for i in range(1, n_) if st[i, cv2.CC_STAT_AREA] > 0.004 * h * w], key=lambda i: cen[i][0])
    out = {"marks": []}
    for k, i in enumerate(comps):
        near = cv2.GaussianBlur((lab == i).astype(np.float32), (0, 0), 3)
        alpha = np.clip((cv2.GaussianBlur(yellow(a), (0, 0), 1.0) - 14) / 46, 0, 1) * near
        out["marks"].append(save_part(f"q_01_{k + 1}", np.dstack([a, alpha * 255])))
    hole = cv2.dilate(((yellow(a) > 12) & np.isin(lab, comps)).astype(np.uint8), ell(13))      # tight: the head is close by
    out["plate"] = paint_out(a, hole, "plate_01", k=2, soft=2.0)
    print("picture 1: question marks", len(comps))
    return out


def scale():
    """The scale is white and pale gold on white, so it is not found by colour alone: the beam with its two pans is
    everything inside a few plain shapes (with the white between the strings), soft-edged; the stand stays in the plate."""
    a = load(7)
    h, w = a.shape[:2]
    P = lambda pts: (np.array(pts) * (w, h)).astype(np.int32)
    g = np.zeros((h, w), np.uint8)
    cv2.fillPoly(g, [P([(0.18, 0.2), (0.3, 0.16), (0.455, 0.07), (0.57, 0.07), (0.7, 0.16), (0.8, 0.2), (0.8, 0.3), (0.2, 0.3), (0.18, 0.3)])], 1)      # the beam and its knob
    cv2.fillPoly(g, [P([(0.205, 0.2), (0.285, 0.2), (0.415, 0.6), (0.415, 0.79), (0.35, 0.895), (0.12, 0.895), (0.06, 0.8), (0.06, 0.6)])], 1)                  # left: strings, clock, pan
    cv2.fillPoly(g, [P([(0.72, 0.2), (0.8, 0.2), (0.96, 0.6), (0.96, 0.8), (0.9, 0.895), (0.68, 0.895), (0.6, 0.79), (0.6, 0.6)])], 1)                       # right: strings, chart, pan
    cv2.fillPoly(g, [P([(0.72, 0.02), (0.96, 0.02), (0.96, 0.4), (0.8, 0.4)])], 1)                                                                          # the rays above the chart
    col = np.zeros((h, w), np.uint8)
    cv2.rectangle(col, (int(0.482 * w), int(0.262 * h)), (int(0.543 * w), h), 1, -1)       # the column and the foot: they stay
    cv2.ellipse(col, (int(0.51 * w), int(0.9 * h)), (int(0.17 * w), int(0.11 * h)), 0, 0, 360, 1, -1)
    g[col > 0] = 0
    alpha = np.clip(cv2.GaussianBlur(g.astype(np.float32), (0, 0), 9) * 1.15 - 0.075, 0, 1)
    alpha[cv2.GaussianBlur(col.astype(np.float32), (0, 0), 2) > 0.5] = 0
    out = {"beam": save_part("beam_07", np.dstack([a, alpha * 255]))}
    hole = cv2.dilate(g, ell(45))
    hole[cv2.dilate(col, ell(5)) > 0] = 0
    out["plate"] = paint_out(a, hole, "plate_07", k=6, soft=10.0)
    out["pivot"] = [0.512, 0.17]
    return out


# the clocks: (picture, name, centre x, centre y, radius of the face) — fractions of the picture's width / height / width
CLOCKS = [(2, "clock", 0.7796, 0.3088, 0.119), (3, "clock", 0.76, 0.3196, 0.124), (5, "slow", 0.3217, 0.2645, 0.103), (5, "fast", 0.8257, 0.223, 0.084)]


def clock(n, cx, cy, r):
    """find the hub (the dark dot in the middle) and the edge of the face (where the grey rim begins)"""
    a = load(n)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot(xx - cx * w, yy - cy * h)
    hub = (d < 0.022 * w) & (a.mean(2) < 170) & ((a.max(2) - a.min(2)) < 30)
    if hub.sum() > 30:
        cx, cy = xx[hub].mean() / w, yy[hub].mean() / h
        d = np.hypot(xx - cx * w, yy - cy * h)
    plain = (yellow(a) < 25)
    face = np.median(a[(d > 0.3 * r * w) & (d < 0.75 * r * w) & plain & (a.mean(2) > 215)], axis=0)
    lum, edge = a.mean(2), r
    for rr in np.arange(0.8 * r, 1.25 * r, 0.002):
        ring = (np.abs(d - rr * w) < 0.002 * w) & plain
        if ring.sum() > 50 and np.median(lum[ring]) < face.mean() - 22:
            edge = rr
            break
    return {"x": round(float(cx), 5), "y": round(float(cy), 5), "r": round(float(edge), 5), "face": [int(v) for v in face]}


def main():
    os.makedirs(OUT, exist_ok=True)
    L = {"1": marks(), "7": scale()}
    for n, name, cx, cy, r in CLOCKS:
        L.setdefault(str(n), {})[name] = clock(n, cx, cy, r)
        print(f"picture {n} {name}:", L[str(n)][name])
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(L, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
