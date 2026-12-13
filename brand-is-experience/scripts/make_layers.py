#!/usr/bin/env python3
"""Prepare the parts of the scenes that move on their own, and take the old lettering off the last scene.

Run from brand-is-experience/ after split_storyboard.py:   python scripts/make_layers.py   (numpy + Pillow + opencv)

Writes into public/layers/
  plate_01.png · mark_01.png     scene 1 without the question mark · the question mark alone
  edge_02.png                    the outline of the logo tile (a light runs along it)
  plate_03.png · objects_03.png  scene 3: the backdrop alone · bag, box, cup and plinth alone (parallax)
  plate_10.png                   scene 10 without "Brand is Experience." (set again as live type)
  card_phone.png · card_barista.png · card_agent.png · card_cup.png   the four moments, cut out of scenes 7 and 3
and src/data/layers.json: where each part sits (fractions of its scene).

Nothing is repainted or stretched; what is behind a removed part is filled in from the plain backdrop around it.
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = 3
OUT = os.path.join(ROOT, "public", "layers")


def load(n):
    small = np.asarray(Image.open(os.path.join(ROOT, "scenes", f"scene_{n:02d}.png")).convert("RGB")).astype(np.float32)
    big = np.asarray(Image.open(os.path.join(ROOT, "public", "scenes", f"scene_{n:02d}.png")).convert("RGB")).astype(np.float32)
    return small, big


yellow = lambda a: np.clip(np.minimum(a[..., 0], a[..., 1]) - a[..., 2], 0, 255)
soft = lambda m, px: cv2.GaussianBlur(m.astype(np.float32), (0, 0), px)
up = lambda a: cv2.resize(a, (a.shape[1] * UP, a.shape[0] * UP), interpolation=cv2.INTER_CUBIC)
grow = lambda m, px: cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * px + 1, 2 * px + 1))) > 0


def rect_mask(shape, r):
    h, w = shape[:2]
    m = np.zeros((h, w), bool)
    m[int(r[1] * h):int(r[3] * h), int(r[0] * w):int(r[2] * w)] = True
    return m


def backdrop(small, hole, sig=14):
    """the plain backdrop behind `hole`, carried in from the pixels around it"""
    wgt = (~hole).astype(np.float32)
    est = small.copy()
    for _ in range(6):
        num = cv2.GaussianBlur(est * wgt[..., None], (0, 0), sig)
        den = cv2.GaussianBlur(wgt, (0, 0), sig)
        fill = num / np.maximum(den, 1e-5)[..., None]
        est = np.where((hole & (den > 1e-3))[..., None], fill, est)
        wgt = np.where(hole & (den > 1e-3), np.maximum(wgt, 0.25), wgt).astype(np.float32)
    return cv2.GaussianBlur(est, (0, 0), 3) * hole[..., None] + small * (~hole)[..., None]


def unmix(img, plate, t=26.0):
    """the layer that, laid over `plate`, gives `img`: alpha from how far the two are apart"""
    d = np.abs(img - plate).max(2)
    a = np.clip(d / t, 0, 1)
    a = np.where(a < 0.05, 0, a)
    c = plate + (img - plate) / np.maximum(a, 1e-3)[..., None]
    return np.dstack([np.clip(c, 0, 255), a * 255])


def save_part(name, rgba, pad=8):
    a = rgba[..., 3] > 6
    ys, xs = np.where(a)
    h, w = a.shape
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(w, xs.max() + pad + 1), max(0, ys.min() - pad), min(h, ys.max() + pad + 1)
    Image.fromarray(np.clip(rgba[y0:y1, x0:x1], 0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, f"{name}.png"))
    return {"file": f"layers/{name}.png", "x": round(x0 / w, 5), "y": round(y0 / h, 5), "w": round((x1 - x0) / w, 5), "h": round((y1 - y0) / h, 5)}


def save(name, rgb):
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(os.path.join(OUT, f"{name}.png"))


def card(n, name, r):
    """a rectangle of scene n, three times larger, as a picture of its own"""
    _, big = load(n)
    h, w = big.shape[:2]
    save(name, big[int(r[1] * h):int(r[3] * h), int(r[0] * w):int(r[2] * w)])
    return {"file": f"layers/{name}.png", "scene": n, "rect": list(r), "aspect": round((r[2] - r[0]) * w / ((r[3] - r[1]) * h), 4)}


def main():
    os.makedirs(OUT, exist_ok=True)
    L = {}
    # scene 1 — the question mark: lime and its glow, right of the face
    small, big = load(1)
    lime = (yellow(small) > 24) & rect_mask(small.shape, (0.56, 0.0, 0.97, 1.0))
    hole = grow(lime, 12)
    p = backdrop(small, hole)
    m3 = np.clip(up(soft(hole, 2.0)) * 1.5, 0, 1)[..., None]
    plate = big * (1 - m3) + up(p) * m3
    save("plate_01", plate)
    L["1"] = {"mark": save_part("mark_01", unmix(big, plate, 34.0))}
    # scene 2 — the outline of the tile: the rim of its lime shape
    small, big = load(2)
    lime3 = (yellow(big) > 90) & rect_mask(big.shape, (0.30, 0.05, 0.78, 0.90))
    n_, lab, st, _ = cv2.connectedComponentsWithStats(lime3.astype(np.uint8), 8)
    tile = lab == (1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])))
    tile = cv2.morphologyEx(tile.astype(np.uint8), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41)))
    cnts, _ = cv2.findContours(tile, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)        # the dark leaves are part of the tile
    tile = np.zeros_like(tile)
    cv2.drawContours(tile, cnts, -1, 1, -1)
    tile = tile > 0
    rim = grow(tile, 7) & ~cv2.erode(tile.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9))).astype(bool)
    a = np.clip(soft(rim, 2.5) * 1.6, 0, 1)
    edge = np.dstack([np.full(big.shape[:2], 246.0), np.full(big.shape[:2], 255.0), np.full(big.shape[:2], 170.0), a * 255])
    ys, xs = np.where(tile)
    L["2"] = {"edge": save_part("edge_02", edge), "centre": [round(float(xs.mean()) / big.shape[1], 4), round(float(ys.mean()) / big.shape[0], 4)]}
    # scene 3 — the objects (everything lit) apart from the dark backdrop
    small, big = load(3)
    lum = small.mean(2)
    obj = (lum > 96) | (yellow(small) > 70) | rect_mask(small.shape, (0.072, 0.915, 0.908, 1.0))      # … and the whole plinth
    obj = cv2.morphologyEx(obj.astype(np.uint8), cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3)))
    n_, lab, st, _ = cv2.connectedComponentsWithStats(obj, 8)
    keep = np.zeros_like(obj, bool)
    for i in range(1, n_):
        if st[i, cv2.CC_STAT_AREA] > 300:
            keep |= lab == i
    cnts, _ = cv2.findContours(keep.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)      # the dark leaves on the bag belong to it
    solid = np.zeros_like(obj)
    cv2.drawContours(solid, cnts, -1, 1, -1)
    solid = solid > 0
    p = backdrop(small, grow(solid, 6), 18)
    plate = up(p)
    save("plate_03", plate)
    a3 = np.clip(up(soft(solid, 0.8)) * 1.5 - 0.25, 0, 1)
    L["3"] = {"objects": save_part("objects_03", np.dstack([big, a3 * 255]))}
    # scene 10 — the old lettering off: white and lime letters in the upper half
    small, big = load(10)
    text = ((small.min(2) > 150) | (yellow(small) > 110)) & rect_mask(small.shape, (0.05, 0.18, 0.97, 0.47))
    hole = grow(text, 7)
    p = backdrop(small, hole, 16)
    m3 = np.clip(up(soft(hole, 2.0)) * 1.5, 0, 1)[..., None]
    save("plate_10", big * (1 - m3) + up(p) * m3)
    # the four moments
    L["cards"] = {"phone": card(7, "card_phone", (0.0, 0.10, 0.295, 0.93)), "barista": card(7, "card_barista", (0.385, 0.0, 0.655, 0.86)),
                  "agent": card(7, "card_agent", (0.755, 0.04, 1.0, 0.90)), "cup": card(3, "card_cup", (0.615, 0.24, 0.885, 1.0))}
    Image.new("RGBA", (8, 8), (0, 0, 0, 0)).save(os.path.join(OUT, "blank.png"))     # a stage without a picture (for a layer alone)
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(L, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print(json.dumps(L, ensure_ascii=False))


if __name__ == "__main__":
    main()
