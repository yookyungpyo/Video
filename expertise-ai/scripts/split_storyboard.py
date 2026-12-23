"""Split the 5×2 storyboard into ten panels (black separators are measured, then trimmed away).

    python scripts/split_storyboard.py   ->  public/assets/storyboard/panel_01.png … panel_10.png
"""
from pathlib import Path
import json
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "assets" / "storyboard"
COLS, ROWS, TRIM = 5, 2, 3


def spans(profile, n, size):
    runs, s = [], None
    for i, v in enumerate(profile):
        if v > 0.9 and s is None:
            s = i
        if v <= 0.9 and s is not None:
            runs.append((s, i)); s = None
    inner = [r for r in runs if r[0] > 4 and r[1] < size - 4]
    assert len(inner) == n - 1, f"expected {n - 1} separators, found {inner}"
    edges = [0] + [x for r in inner for x in r] + [size]
    return [(edges[2 * k], edges[2 * k + 1]) for k in range(n)]


def main():
    im = Image.open(OUT / "storyboard.png").convert("RGB")
    a = np.asarray(im).astype(int)
    dark = a.max(axis=2) < 60
    xs, ys = spans(dark.mean(axis=0), COLS, im.width), spans(dark.mean(axis=1), ROWS, im.height)
    meta = []
    for r, (y0, y1) in enumerate(ys):
        for c, (x0, x1) in enumerate(xs):
            n = r * COLS + c + 1
            box = (x0 + TRIM, y0 + TRIM, x1 - TRIM, y1 - TRIM)
            p = im.crop(box)
            p.save(OUT / f"panel_{n:02d}.png")
            meta.append({"panel": n, "box": box, "size": p.size})
            print(f"panel_{n:02d}.png  {box}  {p.size[0]}x{p.size[1]}")
    (OUT / "panels.json").write_text(json.dumps(meta, indent=1))


if __name__ == "__main__":
    main()
