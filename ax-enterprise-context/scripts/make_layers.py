#!/usr/bin/env python3
"""Layers for the film, cut out of the nine scenes — nothing is redrawn, the characters are never changed.

Run from ax-enterprise-context/ after split_storyboard.py:   python scripts/make_layers.py

1. Objects on the plain grey backdrop (scenes 2, 3 and 8): the smooth backdrop is fitted (a polynomial through the
   pixels that belong to it), every pixel gets its opacity from its distance to that backdrop, and its colour is
   un-mixed from it. So the agent cards, the agents on their platforms and the context hub become free objects with
   their glow and shadow, and the fitted backdrop alone becomes the background of the scene (bg_NN.png).
2. The lime question marks of scenes 1 and 5: cut out by colour, and a plate of the scene without them.

Writes public/scenes/*.png and src/data/layers.json (positions in 0–1 of the scene).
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


def backdrop(a, grey=17):
    """the grey backdrop of a scene without its objects. Returns two versions and the share of plain backdrop:
    local  — every pixel that is plain backdrop (grey, not lit by a glow) keeps its colour, and what lies between
             is filled in from the backdrop around it: exact, for cutting the objects out
    smooth — one quadratic surface through the plain backdrop: clean, the background of the stage scenes"""
    h, w = a.shape[:2]
    s = cv2.resize(a, (w // 3, h // 3), interpolation=cv2.INTER_AREA)
    hs, ws = s.shape[:2]
    lum = s.mean(2)
    grey_px = s.max(2) - s.min(2) < grey
    hist, edges = np.histogram(lum[grey_px], bins=64, range=(0, 255))
    mode = edges[np.argmax(hist)] + 2
    plain = (np.abs(lum - mode) < 40) & grey_px
    plain = cv2.erode(plain.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.float32)
    num, den = np.zeros_like(s), np.zeros(s.shape[:2], np.float32)
    for sigma, wgt in ((12, 1.0), (40, 0.05), (140, 0.002)):          # near backdrop counts most; far backdrop fills large objects
        num += wgt * cv2.GaussianBlur(s * plain[..., None], (0, 0), sigma)
        den += wgt * cv2.GaussianBlur(plain, (0, 0), sigma)
    local = cv2.GaussianBlur(num / np.maximum(den, 1e-6)[..., None], (0, 0), 5)
    yy, xx = np.mgrid[0:hs, 0:ws]
    x, y = xx / ws - 0.5, yy / hs - 0.5
    A = np.stack([np.ones_like(x), x, y, x * x, y * y, x * y], -1).reshape(-1, 6)
    k = plain.reshape(-1) > 0
    coef = np.linalg.lstsq(A[k], s.reshape(-1, 3)[k], rcond=None)[0]
    smooth = (A @ coef).reshape(hs, ws, 3)
    up = lambda m: cv2.resize(m.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    return up(local), up(smooth), float(plain.mean())


def fill_holes(m):
    f = m.astype(np.uint8).copy()
    ff = np.zeros((f.shape[0] + 2, f.shape[1] + 2), np.uint8)
    inv = (1 - f).copy()
    cv2.floodFill(inv, ff, (0, 0), 0)
    return (f | inv).astype(bool)


def matte(a, bg):
    """opacity from the distance to the backdrop, colour un-mixed from it"""
    d = np.sqrt(((a - bg) ** 2).sum(2))
    al = np.clip((d - 10) / 26, 0, 1)
    solid = fill_holes(cv2.morphologyEx((al > 0.6).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)).astype(bool))
    inner = cv2.erode(solid.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool)
    al = np.where(inner, 1.0, al)
    al = cv2.GaussianBlur(al.astype(np.float32), (0, 0), 0.8)
    col = bg + (a - bg) / np.maximum(al, 0.15)[..., None]
    return np.dstack([np.clip(col, 0, 255), al * 255])


def crop(rgba, name, x0, y0, x1, y1, feather=10):
    """cut a box (0–1) out of the matte; the opacity runs out softly towards the edge of the box"""
    h, w = rgba.shape[:2]
    X0, X1, Y0, Y1 = int(x0 * w), int(x1 * w), int(y0 * h), int(y1 * h)
    out = rgba[Y0:Y1, X0:X1].copy()
    hh, ww = out.shape[:2]
    ramp = lambda n: np.minimum(1, np.minimum(np.arange(n), n - 1 - np.arange(n)) / feather)
    out[..., 3] *= np.outer(ramp(hh), ramp(ww))
    save(out, name)
    return {"file": f"scenes/{name}", "x": round(X0 / w, 5), "y": round(Y0 / h, 5), "w": round((X1 - X0) / w, 5), "h": round((Y1 - Y0) / h, 5), "pw": X1 - X0, "ph": Y1 - Y0}


def rim(rgba_path, x0, y0, x1, y1, soft):
    """keep the object inside the box (0–1 of the cut) and let everything outside it run out over `soft` pixels"""
    im = np.asarray(Image.open(os.path.join(PUB, rgba_path))).astype(np.float32)
    h, w = im.shape[:2]
    inside = np.zeros((h, w), np.uint8)
    cv2.ellipse(inside, (int((x0 + x1) / 2 * w), int((y0 + y1) / 2 * h)), (int((x1 - x0) / 2 * w * 1.08), int((y1 - y0) / 2 * h * 1.08)), 0, 0, 360, 1, -1)
    cv2.rectangle(inside, (int(x0 * w), int((y0 + 0.12) * h)), (int(x1 * w), int((y1 - 0.12) * h)), 1, -1)
    dist = cv2.distanceTransform(1 - inside, cv2.DIST_L2, 5)
    im[..., 3] *= np.clip(1 - dist / soft, 0, 1) ** 1.5
    save(im, rgba_path)


def yellow(a, strength=60):
    return (np.minimum(a[..., 0], a[..., 1]) - a[..., 2] > strength) & (a[..., 1] > 150)


def mark(a, n, box, name, reach, keep=()):
    """a lime mark cut out by colour (with its glow), and the scene without it. Nothing outside the box is touched,
    and nothing white (a character) inside it."""
    h, w = a.shape[:2]
    x0, y0, x1, y1 = box
    inbox = np.zeros((h, w), bool)
    inbox[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] = True
    for kx0, ky0, kx1, ky1 in keep:                          # parts of the box that belong to something else
        inbox[int(ky0 * h):int(ky1 * h), int(kx0 * w):int(kx1 * w)] = False
    m = fill_holes(cv2.morphologyEx((yellow(a) & inbox).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)).astype(bool))
    near = cv2.dilate(m.astype(np.uint8), np.ones((reach, reach), np.uint8)).astype(bool) & inbox
    # the glow: what is more yellow than the backdrop around the mark — but never the white of a character
    yl = np.minimum(a[..., 0], a[..., 1]) - a[..., 2]
    base = np.median(yl[inbox & ~near]) if (inbox & ~near).any() else np.median(yl[inbox & ~m])
    white = cv2.dilate(((a.min(2) > 178) & ~cv2.dilate(m.astype(np.uint8), np.ones((15, 15), np.uint8)).astype(bool)).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
    halo = near & (cv2.GaussianBlur(yl, (0, 0), 4) > base + 4) & ~white
    grown = (cv2.dilate((m | halo).astype(np.uint8), np.ones((13, 13), np.uint8)).astype(bool) & inbox & ~white).astype(np.uint8)
    small = cv2.resize(np.clip(a, 0, 255).astype(np.uint8), (w // 3, h // 3), interpolation=cv2.INTER_AREA)
    gs = cv2.dilate(cv2.resize(grown, (w // 3, h // 3), interpolation=cv2.INTER_NEAREST), np.ones((3, 3), np.uint8))
    fill = cv2.inpaint(small[:, :, ::-1].copy(), gs * 255, 12, cv2.INPAINT_TELEA)[:, :, ::-1]
    fill = cv2.resize(fill, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32)
    soft = cv2.GaussianBlur(fill, (0, 0), 10)                 # the filled part is plain backdrop: no texture
    core = cv2.erode(grown, np.ones((31, 31), np.uint8)).astype(np.float32)
    core = cv2.GaussianBlur(core, (0, 0), 8)[..., None]
    fill = soft * core + fill * (1 - core)
    edge = cv2.GaussianBlur(grown.astype(np.float32), (0, 0), 2.5)[..., None] * grown[..., None]
    plate = fill * edge + a * (1 - edge)
    save(plate, f"plate_{n:02d}.png")
    # the mark itself, with its glow: opacity from the difference to the plate
    d = np.sqrt(((a - plate) ** 2).sum(2))
    al = np.clip((d - 5) / 30, 0, 1) * grown
    al = np.where(cv2.erode(m.astype(np.uint8), np.ones((5, 5), np.uint8)) > 0, 1.0, al)
    al = cv2.GaussianBlur(al.astype(np.float32), (0, 0), 1.0)
    col = plate + (a - plate) / np.maximum(al, 0.2)[..., None]
    rgba = np.dstack([np.clip(col, 0, 255), al * 255])
    ys, xs = np.where(al > 0.02)
    return crop(rgba, name, max(0, xs.min() - 8) / w, max(0, ys.min() - 8) / h, min(w, xs.max() + 9) / w, min(h, ys.max() + 9) / h, feather=6)


def main():
    out = {}
    # scene 2 — the four agent cards; scene 3 — the four agents on their platforms; scene 8 — the context hub
    boxes = {
        2: {"sales": (0.075, 0.03, 0.475, 0.475), "planning": (0.52, 0.03, 0.925, 0.475), "design": (0.06, 0.49, 0.485, 0.965), "dev": (0.515, 0.49, 0.94, 0.965)},
        3: {"sales": (0.10, 0.0, 0.495, 0.445), "planning": (0.565, 0.02, 0.93, 0.44), "design": (0.07, 0.445, 0.49, 0.995), "dev": (0.535, 0.445, 0.945, 0.985)},
        8: {"hub": (0.355, 0.165, 0.665, 0.78)},
    }
    for n, bs in boxes.items():
        a = load(n)
        bg, smooth, share = backdrop(a, 30 if n == 8 else 17)
        save(smooth, f"bg_{n:02d}.png")
        rgba = matte(a, bg)
        out[str(n)] = {"bg": f"scenes/bg_{n:02d}.png", "cuts": {k: crop(rgba, f"cut_{n:02d}_{k}.png", *b) for k, b in bs.items()}}
        print(f"scene {n}: backdrop = {share:.0%} of the picture, centre {bg[bg.shape[0] // 2, bg.shape[1] // 2].round()}, corner {bg[8, 8].round()};  " + ", ".join(f"{k} {c['pw']}×{c['ph']}" for k, c in out[str(n)]["cuts"].items()))
    rim("cut_08_hub.png", 0.075, 0.13, 0.88, 0.90, 38)
    for n, box, key, reach, keep in ((1, (0.60, 0.02, 0.95, 0.632), "question", 121, ()), (5, (0.82, 0.03, 0.995, 0.335), "question", 75, ((0.82, 0.27, 0.875, 0.34), (0.82, 0.305, 0.90, 0.34)))):
        c = mark(load(n), n, box, f"cut_{n:02d}_{key}.png", reach, keep)
        out[str(n)] = {"plate": f"scenes/plate_{n:02d}.png", "cuts": {key: c}}
        print(f"scene {n}: {key} {c['pw']}×{c['ph']} at {c['x']:.3f}, {c['y']:.3f}")
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
