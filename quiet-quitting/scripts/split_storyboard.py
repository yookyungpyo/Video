"""Split the 5×2 storyboard into ten panels.

The white separators are found by measuring the picture (not assumed), and a
few pixels are trimmed on every side of each panel so no separator or outer
border survives.  Panels keep their own aspect ratio — nothing is stretched.

    python scripts/split_storyboard.py        ->  assets/scenes/scene_01.png … scene_10.png
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "storyboard.png"
OUT = ROOT / "assets" / "scenes"
COLS, ROWS, TRIM = 5, 2, 3


def gaps(profile, n, size):
    """Bright runs in the profile = separators; returns n (start, end) spans."""
    runs, s = [], None
    for i, v in enumerate(profile):
        if v > 0.85 and s is None:
            s = i
        if v <= 0.85 and s is not None:
            runs.append((s, i)); s = None
    if s is not None:
        runs.append((s, size))
    inner = [r for r in runs if r[0] > 4 and r[1] < size - 4]
    assert len(inner) == n - 1, f"expected {n - 1} separators, found {inner}"
    edges = [0] + [x for r in inner for x in r] + [size]
    return [(edges[2 * k], edges[2 * k + 1]) for k in range(n)]


def main():
    im = Image.open(SRC).convert("RGB")
    a = np.asarray(im).astype(int)
    white = a.min(axis=2) > 225
    xs = gaps(white.mean(axis=0), COLS, im.width)
    ys = gaps(white.mean(axis=1), ROWS, im.height)
    OUT.mkdir(parents=True, exist_ok=True)
    meta = []
    for r, (y0, y1) in enumerate(ys):
        for c, (x0, x1) in enumerate(xs):
            n = r * COLS + c + 1
            box = (x0 + TRIM, y0 + TRIM, x1 - TRIM, y1 - TRIM)
            p = im.crop(box)
            p.save(OUT / f"scene_{n:02d}.png")
            meta.append({"scene": n, "box": box, "size": p.size})
            print(f"scene_{n:02d}.png  {box}  {p.size[0]}x{p.size[1]}")
    (OUT / "panels.json").write_text(json.dumps({"storyboard": im.size, "panels": meta}, indent=1))


if __name__ == "__main__":
    main()
