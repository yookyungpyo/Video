#!/usr/bin/env python3
"""The five pictures behind the film → public/photos/NN-*.jpg (9:16, 1350 × 2400, room for a slow push-in).

    python scripts/photos.py <folder with the originals>

Each entry: file, the 9:16 window to cut (x0, y0, height — in pixels of the upright original), and the name it gets.
The windows are set by hand: the person off the middle of the text where the picture allows it, phone chrome and
burnt-in captions of the screenshots left out."""
import sys
from pathlib import Path
from PIL import Image, ImageOps

OUT = Path(__file__).resolve().parent.parent / "public/photos"
SHOTS = [
    ("1343806e-image.jpg", (1010, 0, 1932), "01-summer"),        # IMG_4994 · on the lookout, seen from behind
    ("b12e55a7-image.jpg", (240, 0, 2576), "02-autumn"),         # IMG_5562 · in the gym, facing the camera
    ("ddeb277a-image.png", (100, 345, 1615), "03-late-autumn"),  # IMG_6966 · at the pull-up bar (a video frame; caption and close button cut off)
    ("8e24e58e-image.jpg", (90, 0, 1512), "04-early-winter"),    # IMG_7175 · the laptop by the window
    ("a5ab8eea-image.jpg", (240, 0, 2576), "05-winter"),         # IMG_7280 · mid-set
]

def main(src):
    OUT.mkdir(parents=True, exist_ok=True)
    for name, (x0, y0, h), out in SHOTS:
        im = ImageOps.exif_transpose(Image.open(Path(src) / name)).convert("RGB")
        w = round(h * 9 / 16); x0 = max(0, min(x0, im.width - w))
        im.crop((x0, y0, x0 + w, y0 + h)).resize((1350, 2400), Image.LANCZOS).save(OUT / f"{out}.jpg", quality=88)
        print(out, im.size, "→", (w, h))

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else ".")
