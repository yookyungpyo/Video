"""The rabbit the designer draws on her tablet (panel 05), as pen strokes: the centre lines of its outline, in the order
a hand would draw them (ears first, then the face, the body, arms and legs) → src/art/strokes.json.
The film draws these strokes on, one after the other; when the drawing is complete the filled cut-out takes over.

    python scripts/centerline.py        # needs numpy, pillow, scipy, scikit-image
"""
import json, math
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parent.parent
UP = 6
BOX = (76, 374, 186, 488)                                   # the rabbit on the tablet, panel pixels


def walk(sk):
    """skeleton → polylines (pixel chains between ends and crossings)"""
    H, W = sk.shape
    nb = ndi.convolve(sk.astype(int), np.ones((3, 3), int), mode="constant") - 1
    node = sk & (nb != 2)
    used = np.zeros_like(sk)
    N8 = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
    out = []
    def follow(start, first):
        path = [start, first]; used[first] = True; prev, cur = start, first
        while True:
            nxt = None
            for dy, dx in N8:
                q = (cur[0] + dy, cur[1] + dx)
                if not (0 <= q[0] < H and 0 <= q[1] < W) or not sk[q] or q == prev: continue
                if node[q]:
                    if len(path) > 3 or q != start: return path + [q]
                    continue
                if not used[q]: nxt = q; break
            if nxt is None: return path
            used[nxt] = True; path.append(nxt); prev, cur = cur, nxt
    for y, x in zip(*np.nonzero(node)):
        for dy, dx in N8:
            q = (y + dy, x + dx)
            if 0 <= q[0] < H and 0 <= q[1] < W and sk[q] and not node[q] and not used[q]: out.append(follow((y, x), q))
    for y, x in zip(*np.nonzero(sk & ~node & ~used)):       # closed loops
        if used[y, x]: continue
        used[y, x] = True; path = [(y, x)]; cur = (y, x)
        while True:
            nxt = None
            for dy, dx in N8:
                q = (cur[0] + dy, cur[1] + dx)
                if 0 <= q[0] < H and 0 <= q[1] < W and sk[q] and not used[q]: nxt = q; break
            if nxt is None: break
            used[nxt] = True; path.append(nxt); cur = nxt
        out.append(path + [path[0]])
    return out


def main():
    panel = Image.open(ROOT / "public/assets/05.png").convert("L").crop(BOX)
    big = panel.resize((panel.width * UP, panel.height * UP), Image.BICUBIC)
    ink = ndi.binary_closing(ndi.gaussian_filter(np.asarray(big).astype(float), 1.2) < 120, iterations=1)
    width = float(np.median(ndi.distance_transform_edt(ink)[skeletonize(ink)])) * 2 / UP
    strokes = []
    for path in walk(skeletonize(ink)):
        p = np.array(path, float)
        if len(p) > 8:                                       # smooth the pixel stairs
            k = np.ones(7) / 7; pad = np.pad(p, ((3, 3), (0, 0)), mode="edge")
            p = np.stack([np.convolve(pad[:, 0], k, "valid"), np.convolve(pad[:, 1], k, "valid")], axis=1)
        p = p[::3] if len(p) > 9 else p
        pts = [(BOX[0] + x / UP, BOX[1] + y / UP) for y, x in p]
        length = sum(math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) for i in range(len(pts) - 1))
        if length < 2.5: continue
        strokes.append({"p": [round(v, 1) for q in pts for v in q], "len": round(length, 1), "top": min(q[1] for q in pts)})
    strokes.sort(key=lambda s: (round(s["top"] / 14), -s["len"]))
    for s in strokes: del s["top"]
    out = ROOT / "src/art/strokes.json"
    out.write_text(json.dumps({"rabbit": strokes, "width": round(width, 2)}, separators=(",", ":")))
    print(len(strokes), "strokes, line width", round(width, 2), "→", out)


if __name__ == "__main__":
    main()
