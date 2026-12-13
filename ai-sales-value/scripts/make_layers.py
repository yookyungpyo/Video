#!/usr/bin/env python3
"""Take the light out of three scenes so the film can switch it on in time with the music.

Run from ai-sales-value/ after split_storyboard.py:   python scripts/make_layers.py   (numpy + Pillow + opencv)

Writes into public/layers/
  plate_NN.png   the scene without the part that will be animated
  rays_01.png · rays_05.png   the lime rays over a head (cut out; what is behind them is filled in)
  light_01.png   the glow of the two connection points      light_02.png   the glow of the whole network
and src/data/layers.json: where each part sits (fractions of its scene) and the connection points of scene 2.

Laid over its plate, every part gives the original picture back — nothing is repainted or stretched.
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


def rect_mask(shape, r):
    h, w = shape[:2]
    m = np.zeros((h, w), bool)
    m[int(r[1] * h):int(r[3] * h), int(r[0] * w):int(r[2] * w)] = True
    return m


def grow(m, px):
    return cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * px + 1, 2 * px + 1))) > 0


soft = lambda m, px: cv2.GaussianBlur(m.astype(np.float32), (0, 0), px)
up = lambda a: cv2.resize(a, (a.shape[1] * UP, a.shape[0] * UP), interpolation=cv2.INTER_CUBIC)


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


def cut_lime(small, plate, keep, thr=95):
    """the saturated lime shapes inside `keep`: returns (plate without them, the layer)"""
    m = (yellow(small) > thr) & rect_mask(small.shape, keep)
    hole = grow(m, 5)
    p = cv2.inpaint(np.clip(small, 0, 255).astype(np.uint8), hole.astype(np.uint8) * 255, 8, cv2.INPAINT_TELEA).astype(np.float32)
    m3 = np.clip(up(soft(hole, 1.5)) * 1.6, 0, 1)[..., None]
    new = plate * (1 - m3) + up(p) * m3
    return new, unmix(plate, new, 30.0)


def unlight(a, weight):
    """take pale yellow light off what it shines on; things that are lime themselves stay"""
    y = yellow(a)
    amount = weight * np.clip((150 - y) / 50, 0, 1)
    out = a.copy()
    out[..., :2] *= (1 - 0.1 * amount * np.clip(y / 110, 0, 1))[..., None]
    target = np.minimum(out[..., 0], out[..., 1]) - 6           # the backdrop is a warm white: leave it a little warm
    out[..., 2] = a[..., 2] + 0.9 * amount * np.maximum(target - a[..., 2], 0)
    return out


def blob(shape, cx, cy, rx, ry):
    h, w = shape[:2]
    gx, gy = np.meshgrid(np.arange(w), np.arange(h))
    return np.clip(1.3 * np.exp(-(((gx - cx * w) / (rx * w)) ** 2 + ((gy - cy * h) / (ry * h)) ** 2) * 1.5), 0, 1).astype(np.float32)


def main():
    os.makedirs(OUT, exist_ok=True)
    data = {}
    for n in range(1, 6):
        small, big = load(n)
        L, plate = {}, big.copy()
        if n == 1:
            plate, rays = cut_lime(small, plate, (0.26, 0.08, 0.70, 0.245))
            L["rays"] = save_part("rays_01", rays)
            lit = plate
            plate = unlight(lit, blob(lit.shape, 0.515, 0.66, 0.30, 0.17))
            L["light"] = save_part("light_01", unmix(lit, plate, 36.0))
            L["points"] = [[0.462, 0.655], [0.572, 0.655]]
        if n == 2:
            lit = plate
            plate = unlight(lit, np.ones(lit.shape[:2], np.float32))
            L["light"] = save_part("light_02", unmix(lit, plate, 36.0))
            # the connection points (read off the picture), in the order they light up: outwards from the middle
            L["points"] = [[0.335, 0.560], [0.661, 0.544], [0.154, 0.603], [0.784, 0.463], [0.243, 0.400], [0.606, 0.312], [0.437, 0.309], [0.788, 0.733],
                           [0.283, 0.830], [0.782, 0.287], [0.207, 0.338], [0.150, 0.287], [0.342, 0.222], [0.517, 0.228], [0.905, 0.234]]
        if n == 5:
            plate, rays = cut_lime(small, plate, (0.30, 0.225, 0.70, 0.345))
            L["rays"] = save_part("rays_05", rays)
            # the seven people around: centre and radius of each bubble (read off the picture)
            L["bubbles"] = [[0.50, 0.135, 0.105], [0.82, 0.235, 0.10], [0.955, 0.435, 0.095], [0.83, 0.615, 0.10], [0.19, 0.615, 0.10], [0.105, 0.435, 0.095], [0.235, 0.24, 0.10]]
        Image.fromarray(np.clip(plate, 0, 255).astype(np.uint8)).save(os.path.join(OUT, f"plate_{n:02d}.png"))
        data[str(n)] = L
        print(f"scene {n}: " + (", ".join(L.keys()) or "plate only"))
    Image.new("RGBA", (8, 8), (0, 0, 0, 0)).save(os.path.join(OUT, "blank.png"))
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
