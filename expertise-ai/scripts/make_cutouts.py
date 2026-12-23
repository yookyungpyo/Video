#!/usr/bin/env python3
"""Cut the characters out of the storyboard panels (their own pixels, nothing redrawn).

    python scripts/make_cutouts.py [names]        (numpy, Pillow, opencv-python)

reads   public/assets/storyboard/hd/panel_NN_w.npy    per pixel: how much black / white / blue (from upscale.py)
writes  public/assets/characters/<name>.png           the cut-out, transparent background, exact brand colours
        src/config/cutouts.json                        size of every cut-out and its anchor points (px)

How: the panel's background colour is flooded in from the panel's border (and from `holes`: background that is
enclosed by the figures); what the flood does not reach is the figure. On the outline the pixel is un-mixed, so the
edge stays smooth on any background. `keep` is a polygon (fractions of the panel) that limits the cut to one figure;
`drop` polygons are taken away; small loose pieces (sparkles, action lines) go unless they touch a `also` point.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HD = os.path.join(ROOT, "public", "assets", "storyboard", "hd")
OUT = os.path.join(ROOT, "public", "assets", "characters")
os.makedirs(OUT, exist_ok=True)
PAL = np.array([[0x11, 0x11, 0x11], [255, 255, 255], [0x24, 0x55, 0xFF]], float)   # black, white, blue
K, W_, B = 0, 1, 2

# name: panel, background colour, keep polygon, holes (enclosed background), drop polygons, also (loose pieces to keep),
#       anchors (named points, fractions of the panel) — used by the scenes to place and to turn the figure
CUTS = {
    "senior_stand": dict(panel=1, bg=B, walls=[("B", 0.0, 0.6), ("L", 0.5, 1.0)], keep=[(0, 0.19), (0.545, 0.19), (0.545, 0.44), (0.558, 0.5), (0.592, 0.53), (0.592, 0.69), (0.565, 0.73), (0.555, 1), (0, 1)],
                         ink=[[(0.592, 0.535), (0.592, 0.685)]],
                         holes=[(0.5, 0.82), (0.265, 0.93)], bars=[((0.555, 0.54), (0.615, 0.54)), ((0.55, 0.676), (0.6, 0.676))], anchors=dict(feet=(0.26, 1.0), head=(0.3, 0.33))),
    "junior_stand": dict(panel=1, bg=B, keep=[(0.545, 0.19), (1, 0.19), (1, 1), (0.555, 1), (0.565, 0.73), (0.6, 0.7), (0.6, 0.53), (0.565, 0.5), (0.545, 0.44)],
                         ink=[[(0.572, 0.505), (0.604, 0.535), (0.604, 0.7), (0.578, 0.728)]],
                         holes=[(0.5, 0.82)], bars=[((0.555, 0.54), (0.615, 0.54)), ((0.55, 0.676), (0.6, 0.676))], walls=[("R", 0.55, 0.745), ("B", 0.5, 1.0)], anchors=dict(feet=(0.78, 1.0), head=(0.76, 0.35), mouth=(0.815, 0.392))),
    "senior_desk": dict(panel=2, bg=W_, walls=[("L", 0.3, 0.9), ("R", 0.6, 0.9)], keep=[(0, 0.1), (1, 0.1), (1, 0.885), (0, 0.885)], anchors=dict(desk=(0.5, 0.875), head=(0.56, 0.28))),
    "junior_laptop": dict(panel=3, bg=B, bars=[((0.515, 0.518), (0.59, 0.518))], walls=[("L", 0.3, 0.84), ("R", 0.4, 0.84)], keep=[(0, 0.17), (1, 0.17), (1, 0.835), (0, 0.835)], drop=[[(0.55, 0), (1, 0), (1, 0.215), (0.83, 0.215), (0.72, 0.19), (0.55, 0.17)]],
                          anchors=dict(desk=(0.5, 0.825), head=(0.72, 0.33), robot=(0.855, 0.615), hand=(0.72, 0.72))),
    "robot": dict(panel=4, bg=W_, keep=[(0.555, 0.03), (0.99, 0.03), (0.99, 0.435), (0.555, 0.435)], anchors=dict(centre=(0.775, 0.27))),
    "highfive": dict(panel=9, bg=W_, bars=[((0.288, 0.338), (0.316, 0.368)), ((0.288, 0.368), (0.316, 0.338))], walls=[("L", 0.5, 1.0), ("B", 0.0, 0.1), ("R", 0.4, 1.0)], keep=[(0, 0.185), (1, 0.185), (1, 1), (0, 1)], holes=[(0.47, 0.5), (0.47, 0.42)],
                     anchors=dict(feet=(0.5, 0.99), hands=(0.5, 0.25))),
    "senior_walk": dict(panel=9, bg=W_, bars=[((0.288, 0.338), (0.316, 0.368)), ((0.288, 0.368), (0.316, 0.338))], keep=[(0, 0.185), (0.5, 0.185), (0.5, 0.33), (0.515, 0.45), (0.5, 0.57), (0.5, 0.62), (0.52, 0.66), (0.52, 0.86), (0.66, 0.86), (0.66, 1), (0, 1)],
                        walls=[("L", 0.5, 1.0), ("B", 0.0, 0.1), ("R", 0.4, 1.0)], holes=[(0.47, 0.42)], anchors=dict(feet=(0.3, 0.99), hip=(0.2, 0.6), hand=(0.47, 0.22))),
    "hikers": dict(panel=10, bg=B, key=True, keep=[(0, 0.57), (0.1, 0.57), (0.12, 0.44), (0.4, 0.44), (0.42, 0.57), (0.6, 0.57), (0.62, 0.485), (0.95, 0.485), (0.96, 0.57), (1, 0.57), (1, 1), (0, 1)],
                   anchors=dict(ground=(0.5, 0.93))),
    "laptop": dict(panel=8, bg=B, keep=[(0, 0.38), (1, 0.38), (1, 0.93), (0, 0.93)], anchors=dict(screen=(0.52, 0.63), base=(0.45, 0.88))),
}


def poly_mask(shape, pts):
    H, W = shape
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.array([(round(x * W), round(y * H)) for x, y in pts], np.int32)], 1)
    return m.astype(bool)


def cut(name, c):
    w = np.load(os.path.join(HD, f"panel_{c['panel']:02d}_w.npy")).astype(float) / 255
    H, W = w.shape[:2]
    bg = c["bg"]
    loose = w[..., bg] > 0.55
    # `bars`: short lines that close a real opening in an outline (a blue hoodie on the blue background is drawn open
    # where it meets something else) — the flood stops there, the pixels themselves stay as they are
    bar = np.zeros((H, W), np.uint8)
    for (ax, ay), (bx, by) in c.get("bars", []):
        cv2.line(bar, (round(ax * W), round(ay * H)), (round(bx * W), round(by * H)), 1, 7)
    # thin places in an outline must not let the flood through: it runs in a slightly shrunken background …
    isbg = cv2.erode((w[..., bg] > 0.8).astype(np.uint8), np.ones((c.get("seal", 9), c.get("seal", 9)), np.uint8)) & (1 - bar)
    # flood the background in from the border of the panel (and from the enclosed pockets)
    n, lab = cv2.connectedComponents(isbg, connectivity=4)
    # where a figure leaves the panel, the border is a wall: the flood must not come in through the figure itself
    edge = {"T": lab[0].copy(), "B": lab[-1].copy(), "L": lab[:, 0].copy(), "R": lab[:, -1].copy()}
    for e, a, b in c.get("walls", []):
        m = len(edge[e])
        edge[e][int(a * m): int(b * m) + 1] = 0
    border = set(np.concatenate(list(edge.values())).tolist())
    for fx, fy in c.get("holes", []):
        border.add(int(lab[min(H - 1, int(fy * H)), min(W - 1, int(fx * W))]))
    border.discard(0)
    flood = np.isin(lab, list(border))
    # … and is then grown back to the real edge of the background
    for _ in range(c.get("seal", 9)):
        flood = cv2.dilate(flood.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool) & loose
    bgw = w[..., bg]
    if c.get("key"):                                         # no flood: simply everything of that colour goes (the film's own background shows there)
        flood = w[..., bg] > 0.55
    near = cv2.dilate(flood.astype(np.uint8), np.ones((7, 7), np.uint8)).astype(bool)
    alpha = np.where(near, 1 - bgw, 1.0)
    alpha[flood] = np.minimum(alpha[flood], 1 - bgw[flood])
    keep = poly_mask((H, W), c["keep"])
    for d in c.get("drop", []):
        keep &= ~poly_mask((H, W), d)
    alpha *= cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 1.2)
    # loose pieces: only the figure (the largest piece) and what is asked for stays
    solid = (alpha > 0.5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid, connectivity=8)
    if n > 2:
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))
        ok = {big} | {int(lab[int(fy * H), int(fx * W)]) for fx, fy in c.get("also", [])}
        ok |= {i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 0.25 * st[big, cv2.CC_STAT_AREA]}
        ok.discard(0)
        stay = cv2.dilate(np.isin(lab, list(ok)).astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool)
        alpha *= stay
    # `ink`: where a figure was cut free from its neighbour the cut gets the outline it would have had
    inked = np.zeros((H, W), np.uint8)
    for line in c.get("ink", []):
        cv2.polylines(inked, [np.array([(round(x * W), round(y * H)) for x, y in line], np.int32)], False, 1, 15, cv2.LINE_AA)
    inked = cv2.GaussianBlur(inked.astype(np.float32), (0, 0), 1.0) * (alpha > 0.5)
    # un-mix: the colour of the figure alone (on the edge that is the outline's black)
    fg = w.copy()
    fg[..., bg] = np.where(near, 0, fg[..., bg])
    s = fg.sum(-1, keepdims=True)
    rgb = np.where(s > 0.02, (fg / np.maximum(s, 1e-6)) @ PAL, PAL[K])
    rgb = rgb * (1 - inked[..., None]) + PAL[K] * inked[..., None]
    ys, xs = np.nonzero(alpha > 0.02)
    x0, x1, y0, y1 = max(0, xs.min() - 4), min(W, xs.max() + 5), max(0, ys.min() - 4), min(H, ys.max() + 5)
    out = np.dstack([rgb, alpha * 255])[y0:y1, x0:x1]
    Image.fromarray(np.clip(out, 0, 255).round().astype(np.uint8), "RGBA").save(os.path.join(OUT, name + ".png"))
    anchors = {k: [round(fx * W - x0, 1), round(fy * H - y0, 1)] for k, (fx, fy) in c.get("anchors", {}).items()}
    print(f"{name:14s} panel {c['panel']:2d}  {x1 - x0}x{y1 - y0}")
    return {"w": int(x1 - x0), "h": int(y1 - y0), "anchors": anchors}


def main():
    only = sys.argv[1:] or list(CUTS)
    p = os.path.join(ROOT, "src", "config", "cutouts.json")
    meta = json.load(open(p)) if os.path.exists(p) else {}
    for name in only:
        meta[name] = cut(name, CUTS[name])
    json.dump(meta, open(p, "w"), indent=1)


if __name__ == "__main__":
    main()
