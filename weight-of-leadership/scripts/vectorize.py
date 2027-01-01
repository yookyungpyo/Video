#!/usr/bin/env python3
"""Storyboard → cut-outs as vector shapes (src/art.json).   python scripts/vectorize.py [--debug]

The 3 × 3 board is split into its panels (public/assets/pNN.png); the figures the film needs are cut out of them and
traced as four flat layers — paper (whatever the ink encloses), red, dark red (the folds), black — like the plates of
a screen print. Coordinates stay in panel pixels; the film scales them. Needs numpy, scipy, scikit-image, Pillow."""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageChops
from scipy import ndimage as ndi
from skimage import measure

ROOT = Path(__file__).resolve().parent.parent
XS = [(9, 337), (348, 677), (689, 1017)]; YS = [(10, 508), (519, 1018), (1030, 1528)]
UP = 4
under = lambda d=0: [(-5, 172 + d), (24, 194 + d), (40, 193 + d), (95, 204 + d), (125, 212 + d), (235, 212 + d), (262, 196 + d), (300, 190 + d), (333, 170 + d)]   # the slab's underside in panel 9
CUTS = {
    # name: panel, region polygon (None = whole panel), options
    "profile": (1, None, {"thin": 7, "open": "lb", "dark": 132, "fill": [(168, 214), (250, 214), (262, 290), (255, 346), (205, 346), (182, 300), (162, 250)]}),
    "back": (2, [(150, 300), (196, 300), (203, 345), (199, 372), (230, 392), (246, 499), (90, 499), (108, 392), (146, 372), (144, 345)], {"open": "b", "thin": 5}),
    "hand": (3, None, {"thin": 7, "open": "lb", "dark": 138, "fill": [(75, 207), (120, 182), (150, 152), (205, 112), (255, 85), (263, 96), (228, 136), (228, 170), (215, 214), (160, 236), (130, 262), (95, 240)]}),
    "stand": (5, [(125, 214), (198, 214), (198, 381), (125, 381)], {}),
    "upper": (9, under(-6) + [(333, 300), (250, 300), (150, 404), (30, 404), (-5, 300)], {"black": "near_red", "dark": 128, "also": [(20, 180), (310, 180), (310, 268), (20, 268)]}),
    "legs": (9, [(-5, 272), (333, 272), (333, 457), (-5, 457)], {"red": False, "body": False}),
}

def panel(n):
    im = Image.open(ROOT / "public/reference/storyboard.png").convert("RGB"); c, r = (n - 1) % 3, (n - 1) // 3
    return im.crop((XS[c][0], YS[r][0], XS[c][1], YS[r][1]))

def raster(poly, shape):
    im = Image.new("L", (shape[1], shape[0]), 0); ImageDraw.Draw(im).polygon([(x * UP, y * UP) for x, y in poly], fill=255); return np.asarray(im) > 0

def trace(mask, soft=None):
    """closed outlines of a mask → SVG path data (even-odd), in panel pixels"""
    f = ndi.gaussian_filter(mask.astype(float), 1.0) if soft is None else soft
    f = np.pad(f, 2)
    d = []
    for c in measure.find_contours(f, 0.5):
        if len(c) < 8: continue
        a = 0.5 * abs(np.dot(c[:, 0], np.roll(c[:, 1], 1)) - np.dot(c[:, 1], np.roll(c[:, 0], 1)))
        if a < 14: continue
        p = measure.approximate_polygon(c, 0.85)
        if len(p) < 4: continue
        d.append("M" + "L".join(f"{(x - 2) / UP:.2f} {(y - 2) / UP:.2f}" for y, x in p[:-1]) + "Z")
    return "".join(d)

def cut(name):
    n, region, o = CUTS[name]
    im = panel(n); w, h = im.size
    a = np.asarray(im.resize((w * UP, h * UP), Image.LANCZOS)).astype(float)
    a = ndi.gaussian_filter(a, (1.1, 1.1, 0))
    R, G, B = a[..., 0], a[..., 1], a[..., 2]; luma = 0.299 * R + 0.587 * G + 0.114 * B
    red = (R - np.maximum(G, B)) > 62
    black = (luma < o.get("dark", 112)) & ~red
    m = raster(region, red.shape) if region else np.ones_like(red)
    if o.get("thin"): red = ndi.binary_opening(red, iterations=o["thin"])          # the thin red lines drawn in the panels are not part of the figure
    red &= m
    if o.get("red") is False: red[:] = False
    solid = ndi.binary_fill_holes(ndi.binary_closing(np.pad(red, 8), iterations=5)[8:-8, 8:-8])
    if o.get("black") == "near_red":
        keep = ndi.binary_dilation(solid, iterations=14)
        if o.get("also"): keep |= raster(o["also"], red.shape)
        black &= keep
    black &= m
    ink = red | black
    walls = np.zeros_like(ink)
    if "l" in o.get("open", ""): walls[:, :3] = True
    if "b" in o.get("open", ""): walls[-3:, :] = True
    body = ndi.binary_fill_holes(ndi.binary_closing(np.pad(ink | walls, 12), iterations=6)[12:-12, 12:-12]) & m
    if o.get("fill"): body |= raster(o["fill"], red.shape)
    if o.get("body") is False: body = ink.copy()
    lab, k = ndi.label(body)                                                       # specks that belong to nothing are dropped
    if k > 1:
        size = ndi.sum(body, lab, range(1, k + 1)); body = np.isin(lab, [i + 1 for i, s in enumerate(size) if s > 0.02 * size.max()])
        red &= ndi.binary_dilation(body, iterations=2); black &= ndi.binary_dilation(body, iterations=2)
    dred = red & (luma < 86)
    return {"w": w, "h": h, "body": "" if o.get("body") is False else trace(ndi.binary_erosion(body, iterations=2)), "red": trace(red), "dred": trace(dred), "black": trace(black)}

def main():
    out = {k: cut(k) for k in CUTS}
    (ROOT / "src/art.json").write_text(json.dumps(out, separators=(",", ":")))
    print({k: sum(len(v[x]) for x in ("body", "red", "dred", "black")) // 1000 for k, v in out.items()}, "kB")
    if "--debug" in sys.argv:
        Z = 3; tiles = []
        for k, v in out.items():
            im = Image.new("RGB", (v["w"] * Z, v["h"] * Z), (255, 170, 200))
            for key, col in (("body", (243, 235, 221)), ("red", (230, 55, 32)), ("dred", (166, 33, 19)), ("black", (17, 17, 15))):
                acc = Image.new("L", im.size, 0)
                for sub in v[key].split("M")[1:]:
                    pts = [tuple(float(q) * Z for q in p.split(" ")) for p in sub.rstrip("Z").split("L")]
                    t = Image.new("L", im.size, 0); ImageDraw.Draw(t).polygon(pts, fill=255); acc = ImageChops.difference(acc, t)
                im.paste(col, mask=acc)
            tiles.append(im)
        s = Image.new("RGB", (sum(t.width for t in tiles) + 10 * len(tiles), max(t.height for t in tiles)), (80, 80, 80)); x = 0
        for t in tiles: s.paste(t, (x, 0)); x += t.width + 10
        s.save(ROOT / "work/cuts.png"); print(s.size)

if __name__ == "__main__":
    main()
