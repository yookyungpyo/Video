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
XS = [(7, 297), (316, 605), (624, 912), (932, 1220), (1240, 1529)]      # inside the black frames
YS = [(8, 500), (521, 1016)]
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
    if l or r or t or b: a = np.pad(a, ((t, b), (l, r), (0, 0)), mode="constant", constant_values=255) if bleed.get("white") else np.pad(a, ((t, b), (l, r), (0, 0)), mode="edge")
    im = Image.fromarray(a.astype(np.uint8)).resize((a.shape[1] * UP, a.shape[0] * UP), Image.BICUBIC)
    a = np.asarray(im).astype(float)
    mx = a.max(axis=2)
    blue = np.clip((a[:, :, 2] - np.maximum(a[:, :, 0], a[:, :, 1])) / 150.0, 0, 1)
    black = np.clip((215.0 - mx) / 170.0, 0, 1)
    return ndi.gaussian_filter(black, 2.0), ndi.gaussian_filter(blue, 2.0), (l, t)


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


def hull(mask):
    """the convex outline of a mask (for a screen or a lens: the shape the game is shown in)"""
    ys, xs = np.nonzero(mask)
    pts = sorted(set(zip(xs[::7].tolist(), ys[::7].tolist())))
    def half(seq):
        out = []
        for p in seq:
            while len(out) >= 2 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0: out.pop()
            out.append(p)
        return out
    lo, up = half(pts), half(pts[::-1])
    return lo[:-1] + up[:-1]


def trace(panel, key):
    spec = LAYERS.get(key, {"layers": []})
    black, blue, off = fields(panel, spec.get("bleed", {}))
    shape = black.shape
    kmask, bmask = black > 0.5, blue > 0.5
    bext = bmask | (ndi.binary_dilation(bmask, iterations=7) & kmask)          # blue runs on under its black outline: no white seam
    layers = spec["layers"]; default = spec.get("default", "rest")
    names = [l["name"] for l in layers]
    if default not in names: layers = [{"name": default}] + layers; names = [default] + names
    # the drawing as connected pieces of ink; "cuts" are short lines that separate two things drawn touching
    ink_all = kmask | bmask
    if spec.get("cuts"):
        im = Image.new("L", (shape[1], shape[0]), 0); d = ImageDraw.Draw(im)
        for (x0, y0), (x1, y1) in spec["cuts"]: d.line([((x0 + off[0]) * UP, (y0 + off[1]) * UP), ((x1 + off[0]) * UP, (y1 + off[1]) * UP)], fill=255, width=5)
        ink_all = ink_all & ~(np.asarray(im) > 0)
    cutmask = ~ink_all & (kmask | bmask)
    # black and blue are labelled apart: a blue arrow that touches a black frame is still its own piece
    labk, nk = ndi.label(kmask & ~cutmask, structure=np.ones((3, 3)))
    labb, nb = ndi.label(bmask & ~kmask & ~cutmask, structure=np.ones((3, 3)))
    lab = np.where(labk > 0, labk, np.where(labb > 0, labb + nk, 0)); n = nk + nb
    size = np.bincount(lab.ravel(), minlength=n + 1)
    comp_owner = np.full(n + 1, -1, np.int16)
    owner = np.full(shape, names.index(default), np.int16)
    order = sorted(enumerate(layers), key=lambda t: t[1].get("prio", 1))
    for i, l in order:                                                          # parts attached to something else: cut along the polygon
        if l.get("poly") and not l.get("comp") and not l.get("copy") and not l.get("screen"): owner[raster(l["poly"], shape, off)] = i
    for i, l in reversed(order):                                                # whole pieces: every piece of ink that lies mostly inside the polygon
        if not (l.get("poly") and l.get("comp")): continue
        inside = np.bincount(lab[raster(l["poly"], shape, off)], minlength=n + 1)
        take = (inside > 0.5 * size) & (np.arange(n + 1) > 0) & (comp_owner < 0)
        if l.get("only") == "blue": take &= np.arange(n + 1) > nk          # only the blue pieces (a splash inside a black outline)
        if l.get("only") == "black": take &= np.arange(n + 1) <= nk
        comp_owner[take] = i
    claimed = comp_owner[lab] >= 0
    owner[claimed] = comp_owner[lab][claimed]
    out = []
    for i, l in enumerate(layers):
        mine = raster(l["poly"], shape, off) if l.get("copy") else owner == i
        if l.get("screen"):                                                     # the shape of a screen / a lens: its blue, made convex
            sx, sy = l["screen"]; blab, _ = ndi.label(bmask)
            yy, xx = int((sy + off[1]) * UP), int((sx + off[0]) * UP)
            near = blab[max(0, yy - 60): yy + 60, max(0, xx - 60): xx + 60]; ids = near[near > 0]
            c = int(np.bincount(ids).argmax()) if len(ids) else 0
            pts = hull(blab == c) if c else []
            out.append({"n": l["name"], "k": "", "b": "", "s": to_d([[(x / UP - off[0], y / UP - off[1]) for x, y in pts] + [(pts[0][0] / UP - off[0], pts[0][1] / UP - off[1])]]) if pts else ""})
            continue
        wide = ndi.binary_dilation(mine, iterations=l.get("grow", 3))           # neighbours of one colour overlap by a hair: no seam between cut-outs
        if not l.get("comp") and not l.get("copy"): wide &= ~ndi.binary_dilation(claimed & (owner != i), iterations=6)   # … but never the rim of a whole piece that belongs to someone else
        k = np.where(wide, black, 0.0); b = np.where(wide, np.maximum(blue, bext.astype(float) * 0.75), 0.0)
        if l.get("fillb"): b = np.maximum(b, raster(l["fillb"], shape, off).astype(float))
        if l.get("fillk"): k = np.maximum(k, raster(l["fillk"], shape, off).astype(float))   # black that was hidden under another layer
        if l.get("noblue"): b = b * 0.0
        if l.get("blue_inside"):                                                # a figure standing on a blue ground: only the blue its own outline encloses
            kk = ndi.binary_closing(np.pad(k > 0.5, 12, constant_values=False), iterations=3)[12:-12, 12:-12]
            ww = np.zeros_like(kk); bl = spec.get("bleed", {})
            for side in l.get("open", spec.get("open", [])):
                if side == "bottom": ww[-15:, :] = True
                if side == "top": ww[:15, :] = True
                if side == "left": ww[:, max(0, bl.get("left", 0) * UP - 15): max(15, bl.get("left", 0) * UP)] = True
                if side == "right": ww[:, kk.shape[1] - bl.get("right", 0) * UP: kk.shape[1] - bl.get("right", 0) * UP + 15] = True
            b = np.where(ndi.binary_fill_holes(kk | ww), b, 0.0)
        if l.get("noblack"): k = k * 0.0
        ink = (k > 0.5) | (b > 0.5)
        if not ink.any() and not l.get("body"): continue
        body = None
        mode = l.get("body", "holes" if l["name"] != default else None)
        if mode == "holes":                                                     # whatever the thing's own lines enclose (the panel edge closes what it cut)
            src = ink.copy()
            if l.get("closed"): src |= raster_lines(l["closed"], shape, off)   # lines that only close the body where its outline is open
            shut = ndi.binary_closing(np.pad(src, 12, constant_values=False), iterations=l.get("close", 3))[12:-12, 12:-12]
            wall = np.zeros_like(shut); T = 15                                  # the panel edges that cut the thing close it: a wall 2.5 px thick, just outside the panel
            bl = spec.get("bleed", {}); x0 = bl.get("left", 0) * UP; x1 = shut.shape[1] - bl.get("right", 0) * UP; y0 = bl.get("top", 0) * UP; y1 = shut.shape[0] - bl.get("bottom", 0) * UP
            for side in l.get("open", spec.get("open", [])):
                if side == "bottom": wall[y1 - T if y1 == shut.shape[0] else y1: y1 if y1 == shut.shape[0] else y1 + T, :] = True
                if side == "top": wall[0 if y0 == 0 else y0 - T: T if y0 == 0 else y0, :] = True
                if side == "left": wall[:, 0 if x0 == 0 else x0 - T: T if x0 == 0 else x0] = True
                if side == "right": wall[:, x1 - T if x1 == shut.shape[1] else x1: x1 if x1 == shut.shape[1] else x1 + T] = True
            inner = ndi.binary_fill_holes(shut | wall) & ~wall
            body = inner | (ndi.binary_dilation(inner, iterations=T + 2) & wall)   # … and of the wall only what lies against the thing
            if not l.get("comp") and l.get("poly"): body &= (wide | ink)
            body = ndi.binary_erosion(body, iterations=3)                       # the white stays a hair inside its own outline: no light fringe on black
            if l.get("pad_screen"):                                             # the rim of a phone: the screen's shape, a little larger
                sx, sy, px = l["pad_screen"]; blab, _ = ndi.label(bmask)
                yy, xx = int((sy + off[1]) * UP), int((sx + off[0]) * UP)
                near = blab[max(0, yy - 60): yy + 60, max(0, xx - 60): xx + 60]; ids = near[near > 0]
                if len(ids):
                    hp = hull(blab == int(np.bincount(ids).argmax()))
                    body |= ndi.binary_dilation(raster([(x / UP - off[0], y / UP - off[1]) for x, y in hp], shape, off), iterations=int(px * UP))
            if l.get("fill"): body |= raster(l["fill"], shape, off)            # white the lines do not enclose on their own
        elif mode == "poly": body = mine
        elif mode: body = raster(mode, shape, off)                              # an explicit shape
        d = {"n": l["name"], "k": to_d(outline(k, off)), "b": to_d(outline(b, off))}
        if body is not None and body.any(): d["w"] = to_d(outline(ndi.gaussian_filter(body.astype(float), 1.2), off))
        ys, xs = np.nonzero(ink if ink.any() else body)
        d["box"] = [round(float(xs.min()) / UP - off[0], 1), round(float(ys.min()) / UP - off[1], 1), round(float(xs.max()) / UP - off[0], 1), round(float(ys.max()) / UP - off[1], 1)]
        out.append(d)
    data = {"w": panel.width, "h": panel.height, "layers": out}
    if spec.get("rows"):                                                        # where the horizontal lines of a wall are: [y, thickness]
        x0, x1, y0, y1 = spec["rows"]
        col = kmask[:, int((x0 + off[0]) * UP): int((x1 + off[0]) * UP)].mean(axis=1) > 0.5
        rows, start = [], None
        for y in range(int((y0 + off[1]) * UP), int((y1 + off[1]) * UP)):
            if col[y] and start is None: start = y
            if not col[y] and start is not None:
                rows.append([round((start + y) / 2 / UP - off[1], 2), round((y - start) / UP, 2)]); start = None
        data["rows"] = rows
    return data, owner, off


def raster_lines(lines, shape, off):
    im = Image.new("L", (shape[1], shape[0]), 0); d = ImageDraw.Draw(im)
    for pts in lines: d.line([((x + off[0]) * UP, (y + off[1]) * UP) for x, y in pts], fill=255, width=9)
    return np.asarray(im) > 0


def debug(key, panel, owner, off, names):
    """the layers over a coordinate grid: every layer's ink in its own colour (the default layer stays as drawn)"""
    K = 3
    cols = [(0, 0, 0), (220, 40, 40), (30, 150, 60), (230, 140, 0), (150, 60, 200), (0, 160, 170), (200, 60, 140), (120, 120, 0), (90, 90, 230), (200, 100, 60), (60, 140, 110), (170, 30, 90), (100, 70, 40), (40, 110, 200), (180, 160, 40), (110, 40, 150)]
    ow = owner[off[1] * UP: off[1] * UP + panel.height * UP, off[0] * UP: off[0] * UP + panel.width * UP]
    ow = np.asarray(Image.fromarray(ow.astype(np.uint8)).resize((panel.width * K, panel.height * K), Image.NEAREST))
    base = np.asarray(panel.resize((panel.width * K, panel.height * K), Image.BICUBIC)).astype(float)
    dark = (base.max(axis=2) < 150) | (base[:, :, 2] - np.maximum(base[:, :, 0], base[:, :, 1]) > 60)
    img = np.where(dark[:, :, None], base * 0.35 + 255 * 0.3, base)
    col = np.array(cols)[ow % len(cols)].astype(float)
    paint = dark & (ow > 0)
    img = np.where(paint[:, :, None], col, img)
    light = (~dark) & (ow > 0)
    img = np.where(light[:, :, None], img * 0.82 + col * 0.18, img)
    im = Image.fromarray(img.astype(np.uint8)); d = ImageDraw.Draw(im)
    for x in range(0, panel.width, 10): d.line([x * K, 0, x * K, im.height], fill=(150, 150, 230) if x % 50 == 0 else (225, 225, 245))
    for y in range(0, panel.height, 10): d.line([0, y * K, im.width, y * K], fill=(150, 150, 230) if y % 50 == 0 else (225, 225, 245))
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
