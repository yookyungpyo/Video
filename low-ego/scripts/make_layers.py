#!/usr/bin/env python3
"""Scene 05 — the two arrows that go round: cut the ring out so that it can really turn (and slow down, and stop).

Run from low-ego/ after split_storyboard.py:   python scripts/make_layers.py     (numpy, Pillow, opencv-python)

public/scenes/scene_05.png → public/layers/plate_05.png   the picture without the ring (its place is filled from what lies around it)
                             public/layers/ring_05.png    the ring alone (the picture's own pixels, transparent elsewhere)
                             public/layers/front_05.png   a mask: the ring passes behind the head
                             src/data/layers.json         the point the ring turns on
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CX, CY, R0, R1 = 0.765, 0.215, 0.105, 0.225      # centre of the ring, its inner and outer radius (fractions of the picture's width)


def main():
    img = np.asarray(Image.open(os.path.join(ROOT, "public", "scenes", "scene_05.png")).convert("RGB")).astype(np.float64)
    H, W = img.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    r = np.hypot(xx - CX * W, yy - CY * H) / W
    # the head stands in front of the ring: it is white (no more green than blue) and round
    inside = ((xx - 0.425 * W) / (0.345 * W)) ** 2 + ((yy - 0.505 * H) / (0.325 * H)) ** 2 < 1
    head = inside & ((img[..., 1] - img[..., 2]) < 24) & (img.max(2) > 165)
    head = cv2.GaussianBlur(cv2.morphologyEx(head.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8)).astype(np.float64), (0, 0), 2.5)
    ring = ((r > R0) & (r < R1) & (head < 0.5)).astype(np.uint8)
    small = cv2.resize(img.astype(np.uint8), (W // 4, H // 4), interpolation=cv2.INTER_AREA)
    fill = cv2.inpaint(small, cv2.resize(ring, (W // 4, H // 4), interpolation=cv2.INTER_NEAREST) * 255, 9, cv2.INPAINT_TELEA)
    fill = cv2.GaussianBlur(cv2.resize(fill, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float64), (0, 0), 9)
    soft = cv2.GaussianBlur(ring.astype(np.float64), (0, 0), 6)[..., None]
    plate = img * (1 - soft) + fill * soft
    diff = np.abs(img - plate).max(2)
    a = np.clip((diff - 6) / 26, 0, 1) * np.clip((r - R0 + 0.012) / 0.02, 0, 1) * np.clip((R1 + 0.012 - r) / 0.02, 0, 1)
    a = cv2.GaussianBlur(a, (0, 0), 1.2) * (1 - head)
    out = os.path.join(ROOT, "public", "layers")
    os.makedirs(out, exist_ok=True)
    fg = np.clip(plate + (img - plate) / np.maximum(a, 0.05)[..., None], 0, 255)
    out = os.path.join(ROOT, "public", "layers")
    os.makedirs(out, exist_ok=True)
    Image.fromarray(plate.round().astype(np.uint8)).save(os.path.join(out, "plate_05.png"))
    # the part of the ring behind the head is not in the picture: the ring has two like halves, so the opposite half fills it in
    M = cv2.getRotationMatrix2D((CX * W, CY * H), 180, 1)
    fg2, a2 = cv2.warpAffine(fg, M, (W, H), flags=cv2.INTER_LINEAR), cv2.warpAffine(a, M, (W, H), flags=cv2.INTER_LINEAR)
    k = (head * np.clip((r - R0 + 0.012) / 0.02, 0, 1) * np.clip((R1 + 0.012 - r) / 0.02, 0, 1))[..., None]
    fg, a = fg * (1 - k) + fg2 * k, a * (1 - k[..., 0]) + a2 * k[..., 0]
    Image.fromarray(np.dstack([fg, a * 255]).round().astype(np.uint8), "RGBA").save(os.path.join(out, "ring_05.png"))
    Image.fromarray(np.dstack([np.zeros((H, W, 3)), (1 - head) * 255]).round().astype(np.uint8), "RGBA").save(os.path.join(out, "front_05.png"))   # where the ring may show: everywhere but on the head
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump({"5": {"plate": "layers/plate_05.png", "ring": "layers/ring_05.png", "front": "layers/front_05.png", "pivot": [CX, CY * H / H]}}, f, indent=1)
        f.write("\n")
    print(f"scene 05: ring cut out ({W}x{H})")


if __name__ == "__main__":
    main()
