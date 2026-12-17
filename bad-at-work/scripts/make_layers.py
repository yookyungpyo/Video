#!/usr/bin/env python3
"""Parts that move on their own.   Run from bad-at-work/ after split_storyboard.py:   python scripts/make_layers.py

scene 06  the four pointing hands are cut out (hand_06_1…4) and the picture without them is made (plate_06), so the
          hands can come in one after the other
scene 08  the picture without bars and arrow (plate_08): the film lets them grow back out of the original
Every pixel of a part is a pixel of the picture; where something is taken out, the dark of its surroundings is spread in.
Writes public/layers/*.png and src/data/layers.json (positions in fractions of the picture).
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HANDS = [(0.0, 0.04, 0.275, 0.34), (0.76, 0.03, 1.0, 0.345), (0.0, 0.37, 0.275, 0.64), (0.835, 0.38, 1.0, 0.6)]   # x0, y0, x1, y1


def load(n):
    return np.asarray(Image.open(os.path.join(ROOT, "public", "scenes", f"scene_{n:02d}.png")).convert("RGB")).astype(np.float64)


def dark_fill(img, sigma=38):
    """the picture's darkness, spread: an average of the dark pixels only (hands, cuffs, bars are bright and stay out of it)"""
    luma = img @ np.array([0.3, 0.59, 0.11])
    w = (luma < 62).astype(np.float64)[..., None]
    return cv2.GaussianBlur(img * w, (0, 0), sigma) / np.maximum(cv2.GaussianBlur(w, (0, 0), sigma), 1e-3)[..., None]


def soft_box(shape, box, feather):
    H, W = shape
    m = np.zeros((H, W))
    x0, y0, x1, y1 = max(0, int(box[0] * W)), max(0, int(box[1] * H)), min(W, int(box[2] * W)), min(H, int(box[3] * H))
    m[y0:y1, x0:x1] = 1
    return cv2.GaussianBlur(m, (0, 0), feather)


def main():
    out = os.path.join(ROOT, "public", "layers")
    os.makedirs(out, exist_ok=True)
    data = {}
    # 06 — the hands
    img = load(6)
    H, W = img.shape[:2]
    fill = dark_fill(img)
    gone = np.zeros((H, W))
    parts = []
    for i, b in enumerate(HANDS):
        m = soft_box((H, W), b, 16)
        gone = np.maximum(gone, soft_box((H, W), (b[0] - 0.01, b[1] - 0.012, b[2] + 0.012, b[3] + 0.012), 14))
        x0, y0, x1, y1 = max(0, int(b[0] * W) - 40), max(0, int(b[1] * H) - 40), min(W, int(b[2] * W) + 40), min(H, int(b[3] * H) + 40)
        luma = img[y0:y1, x0:x1] @ np.array([0.3, 0.59, 0.11])
        solid = cv2.GaussianBlur(cv2.dilate((luma > 40).astype(np.uint8), np.ones((9, 9), np.uint8)).astype(np.float64), (0, 0), 5)   # the hand and sleeve, not the dark around them
        a = m[y0:y1, x0:x1] * np.clip(solid * 1.4, 0, 1)
        Image.fromarray(np.dstack([img[y0:y1, x0:x1], a * 255]).round().astype(np.uint8), "RGBA").save(os.path.join(out, f"hand_06_{i + 1}.png"))
        parts.append({"file": f"layers/hand_06_{i + 1}.png", "x": x0 / W, "y": y0 / H, "w": (x1 - x0) / W, "h": (y1 - y0) / H, "side": -1 if b[0] < 0.5 else 1})
    g3 = np.clip(gone, 0, 1)[..., None]
    Image.fromarray((img * (1 - g3) + fill * g3).round().astype(np.uint8)).save(os.path.join(out, "plate_06.png"))
    data["6"] = {"plate": "layers/plate_06.png", "hands": parts}
    # 08 — without bars and arrow
    img = load(8)
    H, W = img.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    fx, fy = xx / W, yy / H
    region = ((fx > 0.475) | ((fx > 0.405) & (fy > 0.5))).astype(np.float64)
    g3 = cv2.GaussianBlur(region, (0, 0), 20)[..., None]
    floor = dark_fill(img, 60)
    Image.fromarray((img * (1 - g3) + floor * g3).round().astype(np.uint8)).save(os.path.join(out, "plate_08.png"))
    data["8"] = {"plate": "layers/plate_08.png", "bars": [[0.415, 0.505, 0.66], [0.515, 0.61, 0.575], [0.615, 0.715, 0.49], [0.72, 0.812, 0.39], [0.812, 0.915, 0.285]], "base": 0.9}
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1)
        f.write("\n")
    print("layers: plate_06 + 4 hands, plate_08")


if __name__ == "__main__":
    main()
