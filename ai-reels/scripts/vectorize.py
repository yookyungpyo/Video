"""Storyboard → layered vector art (filled shapes).

The storyboard is flat graphic art: white, black (#111) and one blue (#2455FF). Every panel is cut out of the sheet
(public/assets/NN.png, dividers left out), enlarged, and its black and blue areas are followed along their edges —
the result is the drawing as vector shapes, sharp at any size. layers.py says which part of a panel is which thing
(head, glasses, pupils, an arm, the phone, …); each thing becomes a layer with a white body, its blue and its black,
so the film can move it as a paper cut-out in front of whatever is behind it.

    python scripts/vectorize.py                 # → src/art/art.json, public/assets/01…10.png
    python scripts/vectorize.py --debug         # also work/layers/NN.png: the layers, tinted, over a coordinate grid
    python scripts/vectorize.py --only 03,05

Needs numpy, pillow, scipy, scikit-image.
"""
import json, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.measure import find_contours, approximate_polygon

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/assets/storyboard.png"
OUT = ROOT / "src/art/art.json"
XS = [(7, 299), (303, 593), (598, 889), (893, 1184), (1188, 1480)]      # inside the grey dividers
YS = [(7, 526), (531, 1050)]
UP = 6                                                                   # traced at six times the size
BLUE = (36, 85, 255)

from layers import LAYERS


def split():
    sheet = Image.open(SRC).convert("RGB"); out = {}
    for r, (y0, y1) in enumerate(YS):
        for c, (x0, x1) in enumerate(XS):
            key = f"{r * 5 + c + 1:02d}"
            p = ROOT / "public/assets" / f"{key}.png"
            if not p.exists() or "--resplit" in sys.argv: sheet.crop((x0, y0, x1, y1)).save(p)
            out[key] = Image.open(p).convert("RGB")
    return out


def fields(panel, bleed):
    """how black and how blue every point is (0 … 1), at UP times the size; `bleed` repeats the edge columns/rows outwards"""
    a = np.asarray(panel).astype(float)
    l, r, t, b = (bleed.get(k, 0) for k in ("left", "right", "top", "bottom"))
    if l or r or t or b: a = np.pad(a, ((t, b), (l, r), (0, 0)), mode="edge")
    im = Image.fromarray(a.astype(np.uint8)).resize((a.shape[1] * UP, a.shape[0] * UP), Image.BICUBIC)
    a = np.asarray(im).astype(float)
    mx = a.max(axis=2)
    blue = np.clip((a[:, :, 2] - np.maximum(a[:, :, 0], a[:, :, 1])) / 150.0, 0, 1)
    black = np.clip((215.0 - mx) / 170.0, 0, 1)
    return ndi.gaussian_filter(black, 1.6), ndi.gaussian_filter(blue, 1.6), (l, t)


def raster(polys, shape, off):
    """polygon(s) in panel pixels → mask at UP times the size"""
    if not polys: return np.zeros(shape, bool)
    if not isinstance(polys[0][0], (list, tuple)): polys = [polys]
    im = Image.new("L", (shape[1], shape[0]), 0); d = ImageDraw.Draw(im)
    for p in polys: d.polygon([((x + off[0]) * UP, (y + off[1]) * UP) for x, y in p], fill=255)
    return np.asarray(im) > 0


def outline(field, off):
    """the edge of everything above 0.5 in `field`, as closed lines in panel pixels"""
    f = np.pad(field, 2, constant_values=0.0)
    out = []
    for c in find_contours(f, 0.5):
        if len(c) < 8: continue
        c = approximate_polygon(c, 0.45)
        if len(c) < 4: continue
        out.append([(float(x - 2) / UP - off[0], float(y - 2) / UP - off[1]) for y, x in c])
    return out


def to_d(paths):
    return "".join("M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in p[:-1]) + "Z" for p in paths)


def trace(panel, key):
    spec = LAYERS.get(key, {"layers": []})
    black, blue, off = fields(panel, spec.get("bleed", {}))
    shape = black.shape
    kmask, bmask = black > 0.5, blue > 0.5
    bext = bmask | (ndi.binary_dilation(bmask, iterations=7) & kmask)          # blue runs on under its black outline: no white seam
    layers = spec["layers"]; default = spec.get("default", "rest")
    names = [l["name"] for l in layers]
    if default not in names: layers = [{"name": default}] + layers; names = [default] + names
    owner = np.full(shape, names.index(default), np.int16)
    for i, l in sorted(enumerate(layers), key=lambda t: t[1].get("prio", 1)):
        if l.get("poly"): owner[raster(l["poly"], shape, off)] = i
    out = []
    for i, l in enumerate(layers):
        mine = owner == i
        if l.get("also"): mine = mine | raster(l["also"], shape, off)           # a region shared with another layer (drawn in both)
        wide = ndi.binary_dilation(mine, iterations=3)                         # neighbours of one colour overlap by a hair: no seam between cut-outs
        k = np.where(wide, black, 0.0); b = np.where(wide, np.maximum(blue, bext.astype(float) * 0.75), 0.0)
        if l.get("fillk"): k = np.maximum(k, raster(l["fillk"], shape, off).astype(float))   # black that was hidden under another layer
        if l.get("noblue"): b = b * 0.0
        if l.get("noblack"): k = k * 0.0
        ink = (k > 0.5) | (b > 0.5)
        if not ink.any() and not l.get("body"): continue
        body = None
        mode = l.get("body", "holes" if l["name"] != default else None)
        if mode == "holes":                                                     # whatever the thing's own lines enclose (the panel edge closes what it cut)
            pad = np.pad(ink, 1, constant_values=False)
            for side in l.get("open", spec.get("open", [])):
                if side == "bottom": pad[-1, :] = True
                if side == "top": pad[0, :] = True
                if side == "left": pad[:, 0] = True
                if side == "right": pad[:, -1] = True
            body = ndi.binary_fill_holes(ndi.binary_closing(pad, iterations=l.get("close", 2)))[1:-1, 1:-1] & (mine | ink)
            body = ndi.binary_erosion(body, iterations=3)                         # the white stays a hair inside its own outline: no light fringe on black
        elif mode == "poly": body = mine
        elif mode: body = raster(mode, shape, off)                              # an explicit shape
        d = {"n": l["name"], "k": to_d(outline(k, off)), "b": to_d(outline(b, off))}
        if body is not None and body.any(): d["w"] = to_d(outline(ndi.gaussian_filter(body.astype(float), 1.2), off))
        ys, xs = np.nonzero(ink if ink.any() else body)
        d["box"] = [round(float(xs.min()) / UP - off[0], 1), round(float(ys.min()) / UP - off[1], 1), round(float(xs.max()) / UP - off[0], 1), round(float(ys.max()) / UP - off[1], 1)]
        out.append(d)
    return {"w": panel.width, "h": panel.height, "layers": out}, owner, off


def debug(key, panel, owner, off, names):
    K = 3
    tints = [(255, 255, 255), (255, 210, 210), (210, 235, 255), (215, 255, 215), (255, 240, 190), (240, 215, 255), (200, 250, 245), (255, 220, 240), (230, 230, 200), (220, 220, 255), (255, 225, 200), (205, 245, 215), (245, 205, 205), (215, 215, 235), (250, 250, 180), (190, 230, 230)]
    ow = owner[off[1] * UP: off[1] * UP + panel.height * UP, off[0] * UP: off[0] * UP + panel.width * UP]
    ow = np.asarray(Image.fromarray(ow.astype(np.uint8)).resize((panel.width * K, panel.height * K), Image.NEAREST))
    base = np.asarray(panel.resize((panel.width * K, panel.height * K), Image.BICUBIC)).astype(float)
    tint = np.array(tints)[ow % len(tints)].astype(float)
    im = Image.fromarray((base * tint / 255).astype(np.uint8)); d = ImageDraw.Draw(im)
    for x in range(0, panel.width, 10): d.line([x * K, 0, x * K, im.height], fill=(150, 150, 230) if x % 50 == 0 else (215, 215, 240))
    for y in range(0, panel.height, 10): d.line([0, y * K, im.width, y * K], fill=(150, 150, 230) if y % 50 == 0 else (215, 215, 240))
    for x in range(0, panel.width, 50): d.text((x * K + 2, 2), str(x), fill=(200, 0, 0))
    for y in range(0, panel.height, 50): d.text((2, y * K + 2), str(y), fill=(200, 0, 0))
    (ROOT / "work/layers").mkdir(parents=True, exist_ok=True)
    im.save(ROOT / "work/layers" / f"{key}.png")


def main():
    panels = split()
    only = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else None
    out = json.loads(OUT.read_text()) if only and OUT.exists() else {}
    for key, panel in panels.items():
        if only and key not in only: continue
        data, owner, off = trace(panel, key)
        out[key] = data
        print(key, panel.size, {l["n"]: len(l["k"]) // 1000 + len(l["b"]) // 1000 for l in data["layers"]})
        if "--debug" in sys.argv: debug(key, panel, owner, off, [l["n"] for l in data["layers"]])
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, separators=(",", ":")))
    print("→", OUT, f"{OUT.stat().st_size / 1024:.0f} kB")


if __name__ == "__main__":
    main()
