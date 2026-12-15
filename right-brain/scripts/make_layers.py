#!/usr/bin/env python3
"""Scene 09 — take the scale apart so that it can really tip: the beam with the two brains turns on the fulcrum.

Run from right-brain/ after split_storyboard.py:   python scripts/make_layers.py     (numpy, Pillow, opencv-python)

public/scenes/scene_09.png  →  public/layers/plate_09.png     the room without beam and brains (a smooth background, fitted to the picture)
                               public/layers/seesaw_09.png    beam + grey brain + lime brain with its glow (transparent elsewhere)
                               public/layers/fulcrum_09.png   the triangle: it stands in front of the beam and does not move
                               src/data/layers.json           where the parts sit and the point the beam turns on
Nothing is redrawn: every pixel of a part is a pixel of the picture. Only the piece of the beam that the fulcrum hides
is filled in from the beam left and right of it.
"""
import json
import os

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# fractions of the picture, measured on it
TRI = [(0.412, 0.972), (0.44, 0.90), (0.498, 0.748), (0.507, 0.727), (0.525, 0.713), (0.543, 0.727), (0.553, 0.748), (0.632, 0.972)]
UP = lambda x: 0.79 - (x - 0.16) * 0.2552          # the upper edge of the beam
LO = lambda x: 0.84 - (x - 0.16) * 0.2414          # its lower edge
PIVOT = (0.525, 0.726)


def main():
    img = np.asarray(Image.open(os.path.join(ROOT, "public", "scenes", "scene_09.png")).convert("RGB")).astype(np.float64)
    H, W = img.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    fx, fy = xx / W, yy / H
    # the background: a smooth surface through everything that is neither object nor glow
    mx, mn = img.max(2), img.min(2)
    obj = ((mx - mn) > 26) | (mx < 178)
    far = cv2.dilate(obj.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (141, 141))) == 0
    far &= fy < 0.86
    A = np.stack([np.ones_like(fx), fx, fy, fx * fx, fx * fy, fy * fy, fx ** 3, fx * fx * fy, fx * fy * fy, fy ** 3], -1)
    bg = np.zeros_like(img)
    for c in range(3):
        coef, *_ = np.linalg.lstsq(A[far], img[..., c][far], rcond=None)
        bg[..., c] = A @ coef
    diff = np.abs(img - bg).max(2)
    alpha = np.clip((diff - 7) / 30, 0, 1)
    alpha = alpha * alpha * (3 - 2 * alpha)
    above = fy < LO(fx) + 0.012                                   # everything on or above the beam belongs to the scale
    alpha *= above
    alpha *= np.clip(fx / 0.06, 0, 1) * np.clip(fy / 0.07, 0, 1) * np.clip((1 - fx) / 0.03, 0, 1)   # the glow fades out towards the edge of the picture
    alpha = cv2.GaussianBlur(alpha, (0, 0), 1.2)
    # the fulcrum
    tri = Image.new("L", (W, H), 0)
    ImageDraw.Draw(tri).polygon([(x * W, y * H) for x, y in TRI], fill=255)
    tri_a = np.asarray(tri.filter(ImageFilter.GaussianBlur(1.6))).astype(np.float64) / 255
    # the scale: the picture's own colours, freed from the background
    a3 = np.maximum(alpha, 0.04)[..., None]
    fg = np.clip(bg + (img - bg) / a3, 0, 255)
    band = (fy > UP(fx) - 0.004) & (fy < LO(fx) + 0.004)
    hole = (np.asarray(tri) > 0) & (fy < LO(fx) + 0.02)           # the beam behind the fulcrum: continue it from both sides
    slope = -0.248 * H / W                                         # dy per dx along the beam, in pixels
    x0, x1 = int(0.484 * W), int(0.566 * W)
    ys, xs = np.where(hole)
    for y, x in zip(ys, xs):
        t = (x - x0) / (x1 - x0)
        ya, yb = int(round(y + (x0 - x) * slope)), int(round(y + (x1 - x) * slope))
        if 0 <= ya < H and 0 <= yb < H:
            fg[y, x] = (1 - t) * fg[ya, x0] + t * fg[yb, x1]
            alpha[y, x] = (1 - t) * alpha[ya, x0] + t * alpha[yb, x1]
    out = os.path.join(ROOT, "public", "layers")
    os.makedirs(out, exist_ok=True)
    Image.fromarray(np.dstack([fg, alpha * 255]).round().astype(np.uint8), "RGBA").save(os.path.join(out, "seesaw_09.png"))
    Image.fromarray(np.dstack([img, tri_a * 255]).round().astype(np.uint8), "RGBA").save(os.path.join(out, "fulcrum_09.png"))
    # the plate: the room, with the scale taken out (the floor and its shadows stay as they are)
    gone = cv2.GaussianBlur(cv2.dilate((alpha > 0.01).astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25))).astype(np.float64), (0, 0), 6)[..., None]
    plate = img * (1 - gone) + bg * gone
    Image.fromarray(plate.round().astype(np.uint8)).save(os.path.join(out, "plate_09.png"))
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump({"9": {"plate": "layers/plate_09.png", "seesaw": "layers/seesaw_09.png", "fulcrum": "layers/fulcrum_09.png", "pivot": list(PIVOT),
                         "tilt": round(float(np.degrees(np.arctan(0.248 * H / W))), 2)}}, f, indent=1)
        f.write("\n")
    print(f"scene 09: {W}x{H}   background fitted on {far.mean() * 100:.0f} % of the picture   the beam is tilted by {np.degrees(np.arctan(0.248 * H / W)):.1f}°")


if __name__ == "__main__":
    main()
