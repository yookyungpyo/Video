"""Storyboard → vector strokes.

Cuts the 5×2 storyboard into its ten panels (the outer frame and the dividers are left out), follows the centre of
every drawn line and writes the result as polylines to src/art/strokes.json.  The film draws these strokes itself,
so the lines stay sharp at any zoom and can be drawn on stroke by stroke.

    python scripts/trace_storyboard.py            # writes src/art/strokes.json
    python scripts/trace_storyboard.py --debug    # also output/trace/pNN.png (traced strokes over a coordinate grid)

Needs numpy, pillow, scipy, scikit-image.
"""
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/assets/storyboard/storyboard.png"
OUT = ROOT / "src/art/strokes.json"
UP = 4                                   # the panels are traced at 4× their size
XS = [(4, 590), (608, 1195)]
YS = [(5, 265), (284, 534), (552, 778), (797, 1031), (1049, 1308)]

from groups import GROUPS, EXTRA_CUTS, EXTRA_STROKES, FILLS, USED, FILL_CLOSE   # which strokes belong to which thing, see groups.py
from skimage.measure import find_contours


def chains(sk):
    """skeleton → list of pixel chains (each a list of (y, x)); chains end at line ends and at crossings"""
    H, W = sk.shape
    nb = ndi.convolve(sk.astype(int), np.ones((3, 3), int), mode="constant") - 1
    node = sk & (nb != 2)
    lab, n = ndi.label(node, structure=np.ones((3, 3)))          # touching crossing pixels are one node
    cent = ndi.center_of_mass(node, lab, range(1, n + 1)) if n else []
    used = np.zeros_like(sk)
    N8 = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
    out = []

    def walk(start, first):
        path = [start, first]; used[first] = True
        prev, cur = start, first
        while True:
            nxt = None
            for dy, dx in N8:
                q = (cur[0] + dy, cur[1] + dx)
                if not (0 <= q[0] < H and 0 <= q[1] < W) or not sk[q] or q == prev:
                    continue
                if node[q]:
                    if lab[q] != (lab[start] if node[start] else -1) or len(path) > 3:
                        return path, q
                    continue
                if not used[q]:
                    nxt = q; break
            if nxt is None:
                return path, None
            used[nxt] = True; path.append(nxt); prev, cur = cur, nxt

    for y, x in zip(*np.nonzero(node)):
        for dy, dx in N8:
            q = (y + dy, x + dx)
            if 0 <= q[0] < H and 0 <= q[1] < W and sk[q] and not node[q] and not used[q]:
                path, end = walk((y, x), q)
                a = lab[y, x]; b = lab[end] if end is not None else 0
                pts = [cent[a - 1]] + path[1:] + ([cent[b - 1]] if b else [])
                out.append({"pts": pts, "a": a, "b": b})
    # nodes that touch nothing else: single dots
    for i in range(1, n + 1):
        if not any(c["a"] == i or c["b"] == i for c in out):
            out.append({"pts": [cent[i - 1], cent[i - 1]], "a": 0, "b": 0})
    # closed loops without any node
    for y, x in zip(*np.nonzero(sk & ~node & ~used)):
        if used[y, x]:
            continue
        used[y, x] = True
        path = [(y, x)]; cur = (y, x)
        while True:
            nxt = None
            for dy, dx in N8:
                q = (cur[0] + dy, cur[1] + dx)
                if 0 <= q[0] < H and 0 <= q[1] < W and sk[q] and not used[q] and not node[q]:
                    nxt = q; break
            if nxt is None:
                break
            used[nxt] = True; path.append(nxt); cur = nxt
        if len(path) > 6:
            out.append({"pts": path + [path[0]], "a": 0, "b": 0})
    return out


def direction(pts, end, k=14):
    """unit vector pointing away from the given end of a chain, measured k pixels in"""
    p = np.array(pts, float)
    if end == "a":
        v = p[min(k, len(p) - 1)] - p[0]
    else:
        v = p[max(-k - 1, -len(p))] - p[-1]
    n = np.hypot(*v)
    return v / n if n else v


def join(ch):
    """at a crossing, the two branches that run straight through each other become one stroke"""
    ch = [c for c in ch if not ((c["a"] == 0) != (c["b"] == 0) and len(c["pts"]) < 9)]      # tiny spurs off a line
    ends = {}
    for i, c in enumerate(ch):
        if c["a"]:
            ends.setdefault(c["a"], []).append((i, "a"))
        if c["b"]:
            ends.setdefault(c["b"], []).append((i, "b"))
    link = {}
    for nodeid, es in ends.items():
        cand = []
        for i in range(len(es)):
            for j in range(i + 1, len(es)):
                if es[i][0] == es[j][0]:
                    continue
                d = float(np.dot(direction(ch[es[i][0]]["pts"], es[i][1]), direction(ch[es[j][0]]["pts"], es[j][1])))
                cand.append((d, es[i], es[j]))
        taken = set()
        for d, e1, e2 in sorted(cand):
            if d > -0.80 or e1 in taken or e2 in taken:
                continue
            taken |= {e1, e2}; link[e1] = e2; link[e2] = e1
    done, strokes = set(), []
    for i in range(len(ch)):
        if i in done:
            continue
        # walk back to the start of the stroke this chain belongs to
        cur, end, seen = i, "a", {i}
        while (cur, end) in link:
            nxt, nend = link[(cur, end)]
            if nxt in seen:
                break
            seen.add(nxt); cur, end = nxt, ("b" if nend == "a" else "a")
        pts, seen2 = [], set()
        e_in = end
        while True:
            seen2.add(cur); done.add(cur)
            p = ch[cur]["pts"] if e_in == "a" else ch[cur]["pts"][::-1]
            pts += p if not pts else p[1:]
            out_end = "b" if e_in == "a" else "a"
            if (cur, out_end) not in link:
                break
            nxt, nend = link[(cur, out_end)]
            if nxt in seen2:
                break
            cur, e_in = nxt, nend
        strokes.append(pts)
    return strokes


def smooth(pts, sigma=2.2):
    p = np.array(pts, float)
    if len(p) < 5:
        return p
    closed = np.allclose(p[0], p[-1])
    if closed:
        return np.vstack([ndi.gaussian_filter1d(p[:-1], sigma, axis=0, mode="wrap"), ndi.gaussian_filter1d(p[:-1], sigma, axis=0, mode="wrap")[:1]])
    q = ndi.gaussian_filter1d(p, sigma, axis=0, mode="nearest")
    w = np.clip(np.minimum(np.arange(len(p)), np.arange(len(p))[::-1]) / (2.5 * sigma), 0, 1)[:, None]     # the ends stay where they are
    return p * (1 - w) + q * w


def rdp(p, eps):
    if len(p) < 3:
        return p
    keep = np.zeros(len(p), bool); keep[0] = keep[-1] = True
    stack = [(0, len(p) - 1)]
    while stack:
        a, b = stack.pop()
        if b <= a + 1:
            continue
        seg = p[b] - p[a]; n = np.hypot(*seg)
        r = p[a + 1:b] - p[a]
        d = np.abs(seg[0] * r[:, 1] - seg[1] * r[:, 0]) / n if n else np.hypot(r[:, 0], r[:, 1])
        i = int(np.argmax(d))
        if d[i] > eps:
            keep[a + 1 + i] = True; stack += [(a, a + 1 + i), (a + 1 + i, b)]
    return p[keep]


def inside(poly, x, y):
    c = False
    for i in range(len(poly)):
        (x1, y1), (x2, y2) = poly[i], poly[(i + 1) % len(poly)]
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            c = not c
    return c


def cut_at(strokes, cuts):
    """split strokes where they cross a cut line (so one stroke never belongs to two things)"""
    def side(c, p):
        (x1, y1), (x2, y2) = c
        return (x2 - x1) * (p[1] - y1) - (y2 - y1) * (p[0] - x1)
    def within(c, p):
        (x1, y1), (x2, y2) = c
        t = ((p[0] - x1) * (x2 - x1) + (p[1] - y1) * (y2 - y1)) / ((x2 - x1) ** 2 + (y2 - y1) ** 2)
        return -0.02 <= t <= 1.02
    for c in cuts:
        nxt = []
        for s in strokes:
            cur = [s["p"][0]]
            for a, b in zip(s["p"][:-1], s["p"][1:]):
                if side(c, a) * side(c, b) < 0 and within(c, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)):
                    cur.append(b)
                    nxt.append({**s, "p": cur}); cur = [b]
                else:
                    cur.append(b)
            nxt.append({**s, "p": cur})
        strokes = [s for s in nxt if len(s["p"]) >= 2]
    return strokes


def trace(panel, key):
    g = panel.resize((panel.width * UP, panel.height * UP), Image.LANCZOS)
    ink = np.asarray(g) < 125
    ink = ndi.binary_closing(ink, iterations=1)
    dt = ndi.distance_transform_edt(ink)
    sk = skeletonize(ink)
    base = float(np.median(dt[sk])) * 2 / UP                      # the usual line width, in panel pixels
    strokes = []
    for pts in join(chains(sk)):
        raw = np.array(pts, float)
        iy = np.clip(raw[:, 0].round().astype(int), 0, ink.shape[0] - 1); ix = np.clip(raw[:, 1].round().astype(int), 0, ink.shape[1] - 1)
        width = float(np.median(dt[iy, ix])) * 2 / UP
        p = rdp(smooth(raw), 0.45)[:, ::-1] / UP                  # → (x, y) in panel pixels
        length = float(np.hypot(*np.diff(p, axis=0).T).sum()) if len(p) > 1 else 0.0
        if length < 1.2 and width < base * 0.9:
            continue                                              # specks
        s = {"p": [[round(float(x), 2), round(float(y), 2)] for x, y in p], "len": round(length, 1)}
        if width > base * 1.35:
            s["w"] = round(width, 2)                              # a dot or a filled bit: keeps its own weight
        strokes.append(s)
    strokes = cut_at(strokes, EXTRA_CUTS.get(key, []))
    for s in strokes:                                             # name the thing each stroke belongs to
        s["len"] = round(float(sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(s["p"][:-1], s["p"][1:]))), 1)
        mx = sum(q[0] for q in s["p"]) / len(s["p"]); my = sum(q[1] for q in s["p"]) / len(s["p"])
        s["g"] = "rest"
        for name, poly in GROUPS.get(key, []):
            n_in = sum(inside(poly, q[0], q[1]) for q in s["p"])
            if n_in * 2 > len(s["p"]) or (len(s["p"]) <= 2 and inside(poly, mx, my)):
                s["g"] = name; break
    for name, pts in EXTRA_STROKES.get(key, []):
        strokes.append({"p": [[float(x), float(y)] for x, y in pts], "len": round(float(sum(math.hypot(b[0] - a[0], b[1] - a[1]) for a, b in zip(pts[:-1], pts[1:]))), 1), "g": name})
    # drawing order: thing by thing, each from the top down, long lines first within a band
    order = {name: i for i, (name, _) in enumerate(GROUPS.get(key, []))}
    strokes.sort(key=lambda s: (order.get(s["g"], 99), round(min(q[1] for q in s["p"]) / 40), -s["len"]))
    fills = {name: body(strokes + [{'p': c, 'g': name} for c in FILL_CLOSE.get(key, {}).get(name, [])], name, panel.size, base) for name in FILLS.get(key, [])}
    return {"w": panel.width, "h": panel.height, "sw": round(base, 2), "strokes": strokes, "fills": fills}


def body(strokes, name, size, base, K=4):
    """the white body of a thing: everything its lines enclose (the panel edge closes what it cut off)"""
    pad = 40
    ys = [q[1] for s in strokes if s["g"] == name for q in s["p"]]
    H = int(max(size[1], max(ys) + 6)) + 2 * pad; W = size[0] + 2 * pad
    im = Image.new("L", (W * K, H * K), 0); d = ImageDraw.Draw(im)
    lw = max(2, round(base * K))
    for s in strokes:
        if s["g"] != name:
            continue
        d.line([((x + pad) * K, (y + pad) * K) for x, y in s["p"]], fill=255, width=lw, joint="curve")
        for x, y in (s["p"][0], s["p"][-1]):
            d.ellipse([(x + pad) * K - lw / 2, (y + pad) * K - lw / 2, (x + pad) * K + lw / 2, (y + pad) * K + lw / 2], fill=255)
            for edge, at in ((0, x < 1.5), (size[0] - 1, x > size[0] - 2.5)):         # a line the panel edge cut: closed along the edge
                pass
    ink = np.asarray(im) > 0
    # the panel edge closes open outlines: left, right and bottom edge count as lines where the figure touches them
    edge = np.zeros_like(ink)
    x0, x1, y1 = pad * K, (size[0] - 1 + pad) * K, (size[1] - 1 + pad) * K
    edge[pad * K:y1 + lw, x0 - lw:x0 + lw] = True; edge[pad * K:y1 + lw, x1 - lw:x1 + lw] = True; edge[y1 - lw:y1 + lw, x0:x1] = True
    touch = ndi.binary_dilation(ink, iterations=3 * K)
    ink2 = ink | (edge & ndi.binary_dilation(touch & edge, iterations=1))
    # only the stretch of the edge between the outermost lines that reach it
    for sl in (np.s_[pad * K:y1 + lw, x0 - lw:x0 + lw], np.s_[pad * K:y1 + lw, x1 - lw:x1 + lw]):
        col = (touch[sl]).any(axis=1); idx = np.nonzero(col)[0]
        if len(idx) > 1: ink2[sl][idx[0]:idx[-1]] = True
    row = touch[y1 - lw:y1 + lw, x0:x1].any(axis=0); idx = np.nonzero(row)[0]
    if len(idx) > 1 and max(ys) > size[1] - 4 and max(ys) < size[1] + 3: ink2[y1 - lw:y1 + lw, x0 + idx[0]:x0 + idx[-1]] = True
    closed = ndi.binary_closing(ink2, iterations=2 * K)
    lab, n = ndi.label(~closed)
    outside = lab == lab[0, 0]
    inside = ndi.binary_erosion(~outside, iterations=max(1, lw // 2 - 1))
    inside = ndi.binary_opening(inside, iterations=K)
    polys = []
    for c in find_contours(inside.astype(float), 0.5):
        if len(c) < 40: continue
        p = rdp(np.array(c), 1.2)[:, ::-1] / K - pad
        area = 0.5 * abs(float(np.dot(p[:, 0], np.roll(p[:, 1], 1)) - np.dot(p[:, 1], np.roll(p[:, 0], 1))))
        if area > 60: polys.append([[round(float(x), 1), round(float(y), 1)] for x, y in p])
    return polys


def debug(key, panel, data, scale=2.4):
    tall = int(max(panel.height, max(q[1] for s in data["strokes"] for q in s["p"]) + 8))
    im = Image.new("RGB", (int(panel.width * scale), int(tall * scale)), "white")
    d = ImageDraw.Draw(im)
    for v in range(0, panel.width, 20):
        d.line([(v * scale, 0), (v * scale, im.height)], fill=(225, 225, 240) if v % 100 else (170, 170, 220))
        if v % 40 == 0: d.text((v * scale + 2, 2), str(v), fill=(90, 90, 200))
    for v in range(0, tall, 20):
        d.line([(0, v * scale), (im.width, v * scale)], fill=(225, 225, 240) if v % 100 else (170, 170, 220))
        if v % 40 == 0: d.text((2, v * scale + 2), str(v), fill=(90, 90, 200))
    for gname, polys in data.get("fills", {}).items():
        for poly in polys:
            d.polygon([(x * scale, y * scale) for x, y in poly], fill=(255, 244, 200))
    palette = [(17, 17, 17), (200, 40, 40), (30, 120, 220), (20, 150, 70), (200, 120, 0), (140, 40, 180), (0, 150, 160), (120, 90, 60)]
    names = ["rest"] + [n for n, _ in GROUPS.get(key, [])]
    for s in data["strokes"]:
        col = palette[names.index(s["g"]) % len(palette)]
        w = max(2, round(s.get("w", data["sw"]) * scale))
        pts = [(x * scale, y * scale) for x, y in s["p"]]
        if len(pts) == 2 and pts[0] == pts[1]:
            d.ellipse([pts[0][0] - w / 2, pts[0][1] - w / 2, pts[0][0] + w / 2, pts[0][1] + w / 2], fill=col)
        else:
            d.line(pts, fill=col, width=w, joint="curve")
    (ROOT / "output/trace").mkdir(parents=True, exist_ok=True)
    im.save(ROOT / f"output/trace/{key}.png")


def main():
    sheet = Image.fromarray(np.asarray(Image.open(SRC).convert("RGB")).max(axis=2).astype(np.uint8))   # only black counts as line: the blue, orange and red of the storyboard are bright in one channel
    out = {}
    for r, (y0, y1) in enumerate(YS):
        for c, (x0, x1) in enumerate(XS):
            key = f"p{r * 2 + c + 1:02d}"
            if key not in USED: continue
            panel = sheet.crop((x0, y0, x1, y1))
            out[key] = trace(panel, key)
            n = len(out[key]["strokes"]); pts = sum(len(s["p"]) for s in out[key]["strokes"])
            print(key, panel.size, "line width", out[key]["sw"], "strokes", n, "points", pts, {g: sum(1 for s in out[key]["strokes"] if s["g"] == g) for g in sorted({s["g"] for s in out[key]["strokes"]})})
            if "--debug" in sys.argv:
                debug(key, panel, out[key])
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, separators=(",", ":")))
    print("→", OUT, f"{OUT.stat().st_size / 1024:.0f} kB")


if __name__ == "__main__":
    main()
