#!/usr/bin/env python3
"""Take the graphic marks out of three pictures, so that only sand, sea and light are left:

    04  the three drawn rays above the crystal
    05  the three icon tiles (what is left is the sand they stood on — the quiet ground of scene 5)
    10  the map pin in the middle of the rings

Run from ai-sand/ after split_storyboard.py:   python scripts/clean_panels.py     (numpy, Pillow, opencv-python)

Small regions are filled in from their surroundings (OpenCV inpainting), the icon band of 05 with the sand below it,
at the picture's own size; then the working copy
in public/scenes/ is made again exactly as split_storyboard.py makes it. scenes/ keeps the pictures as cut.
"""
import os

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = 4
# picture → regions (ellipses: cx, cy, rx, ry in fractions of the picture), inpainting radius
JOBS = {
    4: ([(0.52, 0.30, 0.19, 0.085)], 5),
    10: ([(0.515, 0.515, 0.085, 0.085)], 5),
}


def clone_band(im, y0, y1, feather=14):
    """Fill the rows y0–y1 with the sand under them (turned upside down, so it joins on without a step), matched in
    brightness and feathered at both edges — for a region too large to be filled in from its rim."""
    h = y1 - y0
    src = im[y1:y1 + h][::-1].astype(np.float32)
    above, below = im[max(0, y0 - 10):y0].astype(np.float32).mean((0, 1)), im[y1:y1 + 10].astype(np.float32).mean((0, 1))
    t = np.linspace(0, 1, h)[:, None, None]
    src = src * ((above * (1 - t) + below * t) / np.maximum(src.mean((0, 1)), 1))      # the light falls off towards the top, as around it
    a = np.clip(np.minimum(np.arange(h), np.arange(h)[::-1]) / feather, 0, 1)[:, None, None]
    out = im.copy()
    out[y0:y1] = np.clip(src * a + im[y0:y1].astype(np.float32) * (1 - a), 0, 255).astype(np.uint8)
    return out


def main():
    name = "scene_05.png"                                      # the icon tiles: a band across the whole picture
    im = cv2.imread(os.path.join(ROOT, "scenes", name))
    h, w = im.shape[:2]
    out = clone_band(im, int(0.375 * h), int(0.675 * h))
    Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB)).resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.4, percent=70, threshold=2)).save(os.path.join(ROOT, "public", "scenes", name))
    print(f"{name}: icon band replaced by sand")
    for n, (regions, radius) in JOBS.items():
        name = f"scene_{n:02d}.png"
        im = cv2.imread(os.path.join(ROOT, "scenes", name))
        h, w = im.shape[:2]
        mask = np.zeros((h, w), np.uint8)
        for cx, cy, rx, ry in regions:
            cv2.ellipse(mask, (int(cx * w), int(cy * h)), (int(rx * w), int(ry * h)), 0, 0, 360, 255, -1)
        out = cv2.inpaint(im, mask, radius, cv2.INPAINT_TELEA)
        # the filled part has no grain of its own: give it the grain of the sand around it, so it does not read as a smear
        noise = cv2.GaussianBlur(np.random.default_rng(n).normal(0, 1, (h, w)).astype(np.float32), (0, 0), 0.7)
        soft = cv2.GaussianBlur(mask.astype(np.float32) / 255, (0, 0), 3)[..., None]
        local = cv2.GaussianBlur(np.abs(im.astype(np.float32) - cv2.GaussianBlur(im.astype(np.float32), (0, 0), 2)).mean(2), (0, 0), 12)
        out = np.clip(out.astype(np.float32) + soft * (noise * local.mean() * (2.2 if n != 4 else 0.4))[..., None], 0, 255).astype(np.uint8)
        pil = Image.fromarray(cv2.cvtColor(out, cv2.COLOR_BGR2RGB))
        pil.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.4, percent=70, threshold=2)).save(os.path.join(ROOT, "public", "scenes", name))
        print(f"{name}: {len(regions)} region(s) filled")


if __name__ == "__main__":
    main()
