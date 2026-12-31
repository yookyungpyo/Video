"""Storyboard → layered, skinned vector art.

Cuts the 5×2 storyboard into its ten panels (the frame and the dividers are left out), follows the centre of every
drawn line, sorts the lines into layers (the three people, props, background — see rigs.py), gives every point of a
figure its bone weights (so limbs bend at the joints without the lines coming apart) and writes src/art/art.json.
The film draws these lines itself: they stay sharp at any size, can be drawn on stroke by stroke and can be posed.

    python scripts/trace_storyboard.py            # writes src/art/art.json and assets/panels/pNN.png
    python scripts/trace_storyboard.py --debug    # also output/trace/pNN.png (layers and bones over a coordinate grid)
    python scripts/trace_storyboard.py --only p03 --debug

Needs numpy, pillow, scipy, scikit-image.
"""
import json, math, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from skimage.morphology import skeletonize

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "public/storyboard/storyboard.png"
OUT = ROOT / "src/art/art.json"
UP = 6                                   # the panels are traced at 6× their size
XS = [(8, 357), (368, 717), (729, 1078)]             # inside the thin grey frames
YS = [(11, 478), (490, 958), (969, 1437)]

from rigs import RIGS            # layers, bones and chains of every panel, see rigs.py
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



def dense(p, step=2.4):
    """the same line with a point at least every `step` pixels (so it can bend anywhere)"""
    p = np.array(p, float)
    out = [p[0]]
    for a, b in zip(p[:-1], p[1:]):
        n = max(1, int(math.ceil(np.hypot(*(b - a)) / step)))
        for i in range(1, n + 1):
            out.append(a + (b - a) * i / n)
    return np.array(out)


def seg_near(p, a, b):
    """distance from p to segment ab, and where along it (0 … 1)"""
    v = b - a; L2 = float(v @ v)
    t = 0.0 if L2 == 0 else float(np.clip((p - a) @ v / L2, 0, 1))
    return float(np.hypot(*(p - (a + v * t)))), t


def sm(t):
    t = min(1.0, max(0.0, t)); return t * t * (3 - 2 * t)


def skin(pt, layer, bone_id):
    """(bone, second bone, weight of the first) for one point of a figure"""
    p = np.array(pt, float)
    fields = layer.get("fields")
    if fields:
        # a part that moves with its own bone (a head, a hand, an arm): its share is a smooth function of the place —
        # a ramp from a to b, inside a region, and/or fading with the distance from a centre. No border where a line could tear.
        best = (0.0, None)
        for f in fields:
            w = 1.0
            if "a" in f:
                a = np.array(f["a"], float); v = np.array(f["b"], float) - a
                w = sm(float(np.clip((p - a) @ v / float(v @ v), 0, 1)))
            if "in" in f and not inside(f["in"], p[0], p[1]): w = 0.0
            if "near" in f:
                (cx, cy), r0, r1 = f["near"]; w *= sm(1 - (math.hypot(p[0] - cx, p[1] - cy) - r0) / (r1 - r0))
            if w > best[0]: best = (w, f["bone"])
        base = bone_id[layer["bones"][0][0]]
        if best[1] is None: return base, base, 1.0
        return bone_id[best[1]], base, round(best[0], 3)
    chains = layer.get("chains", [])
    if not chains:
        b = bone_id[layer["bones"][0][0]]; return b, b, 1.0
    # an arm whose hand holds on to something: the nearer the hand, the more a point goes with it. The weight is a smooth
    # function of the place alone (no hard border anywhere), so a line can never be torn between two bones.
    soft = (0.0, None)
    for c in chains:
        if not c.get("soft"): continue
        cp = [np.array(q, float) for q in c["pts"]]
        d = min(seg_near(p, cp[i], cp[i + 1])[0] for i in range(1, len(cp) - 1)) / c["r"]
        (hx, hy), r0, r1 = c["soft"]
        u = min(1.0, max(0.0, 1 - (float(np.hypot(p[0] - hx, p[1] - hy)) - r0) / (r1 - r0)))
        w = sm(u) * sm(min(1.0, max(0.0, (1.5 - d) / 0.7)))
        if w > soft[0]: soft = (w, c)
    pick = None
    for poly, ci in layer.get("force", []):
        if inside(poly, p[0], p[1]):
            pick = ci; break
    if isinstance(pick, str):                                    # a bone by name: rigid
        b = bone_id[pick]
        if soft[0] > 0.002: return bone_id[soft[1]["bones"][-1]], b, round(soft[0], 3)
        return b, b, 1.0
    if pick is None:
        best = (1e9, None)
        for ci, c in enumerate(chains):
            if c.get("spine") or c.get("soft"): continue
            pts = [np.array(q, float) for q in c["pts"]]
            d = min(seg_near(p, pts[i], pts[i + 1])[0] for i in range(1, len(pts) - 1)) / c["r"]
            if d < best[0]: best = (d, ci)
        pick = best[1] if best[0] <= 1.0 else next(i for i, c in enumerate(chains) if c.get("spine"))
    c = chains[pick]
    pts = [np.array(q, float) for q in c["pts"]]
    k, t, dmin = 0, 0.0, 1e9
    for i in range(len(pts) - 1):
        d, tt = seg_near(p, pts[i], pts[i + 1])
        if d < dmin - 1e-9: k, t, dmin = i, tt, d
    L = float(np.hypot(*(pts[k + 1] - pts[k])))
    zone = c.get("zone", c["r"] * 1.1)
    n = len(pts) - 2                                             # index of the last bone of the chain
    wp = 0.5 * (1 - sm(t * L / zone)) if k >= 1 else 0.0         # share of the bone before the joint behind
    wn = 0.5 * (1 - sm((1 - t) * L / zone)) if k < n else 0.0    # share of the bone after the joint ahead
    names = c["bones"]
    main = bone_id[names[k]]
    if soft[0] > 0.002: return bone_id[soft[1]["bones"][-1]], main, round(soft[0], 3)
    if wp >= wn: return main, bone_id[names[max(0, k - 1)]], round(1 - wp, 3)
    return main, bone_id[names[k + 1]], round(1 - wn, 3)


def flat(p):
    return [round(float(v), 2) for q in p for v in q]


def trace(panel, key):
    rig = RIGS.get(key, {"layers": [{"name": "bg"}]})
    rgb = np.asarray(panel.convert("RGB").resize((panel.width * UP, panel.height * UP), Image.LANCZOS)).astype(float)
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    blue = (rgb[:, :, 2] - np.maximum(rgb[:, :, 0], rgb[:, :, 1])) > 55          # the one blue line of the film is traced on its own
    near_blue = ndi.binary_dilation(blue, iterations=5)
    ink = (lum < 125) & ~near_blue
    for poly in rig.get("soft", []):                              # a figure drawn in light grey (the runner's past self): a softer threshold there
        m = Image.new("L", (panel.width * UP, panel.height * UP), 0); ImageDraw.Draw(m).polygon([(x * UP, y * UP) for x, y in poly], fill=255)
        ink |= (lum < 226) & (np.asarray(m) > 0) & ~near_blue
    ink = ndi.binary_closing(ink, iterations=1)
    dt = ndi.distance_transform_edt(ink)
    sk = skeletonize(ink)
    base = float(np.median(dt[sk])) * 2 / UP                      # the usual line width, in panel pixels
    # areas filled in black (hair, a sole) are not lines: they are taken out and kept as shapes
    half = base * UP / 2
    solid = ndi.binary_dilation(dt > half * 2.3, iterations=int(half * 2.3) + 1) & ink
    lab, n = ndi.label(solid)
    if n:
        area = ndi.sum(solid, lab, range(1, n + 1))
        solid = np.isin(lab, [i + 1 for i, a in enumerate(area) if a > (half * 9) ** 2])
    solids = []
    if solid.any():
        for c in find_contours(np.pad(ndi.gaussian_filter(solid.astype(float), 1.4), 2), 0.5):
            if len(c) < 12: continue
            c = rdp(c, 0.6)
            solids.append([[float(x - 2) / UP, float(y - 2) / UP] for y, x in c])
        ink = ink & ~ndi.binary_erosion(solid, iterations=2)
        dt = ndi.distance_transform_edt(ink); sk = skeletonize(ink)
    bl = ndi.binary_closing(blue, iterations=2); bdt = ndi.distance_transform_edt(bl)
    blues = []
    for pts in join(chains(skeletonize(bl))):
        raw = np.array(pts, float)
        p = rdp(smooth(raw), 0.45)[:, ::-1] / UP
        length = float(np.hypot(*np.diff(p, axis=0).T).sum()) if len(p) > 1 else 0.0
        if length < 4: continue
        iy = np.clip(raw[:, 0].round().astype(int), 0, bl.shape[0] - 1); ix = np.clip(raw[:, 1].round().astype(int), 0, bl.shape[1] - 1)
        blues.append({"p": [[float(x), float(y)] for x, y in p], "g": "blue", "w": round(float(np.median(bdt[iy, ix])) * 2 / UP, 2)})
    strokes = []
    for pts in join(chains(sk)):
        raw = np.array(pts, float)
        iy = np.clip(raw[:, 0].round().astype(int), 0, ink.shape[0] - 1); ix = np.clip(raw[:, 1].round().astype(int), 0, ink.shape[1] - 1)
        width = float(np.median(dt[iy, ix])) * 2 / UP
        p = rdp(smooth(raw), 0.45)[:, ::-1] / UP                  # → (x, y) in panel pixels
        length = float(np.hypot(*np.diff(p, axis=0).T).sum()) if len(p) > 1 else 0.0
        if length < 1.2 and width < base * 0.9:
            continue                                              # specks
        s = {"p": [[float(x), float(y)] for x, y in p]}
        if width > base * 1.35:
            s["w"] = round(width, 2)                              # a dot or a filled bit: keeps its own weight
        strokes.append(s)
    strokes = cut_at(strokes, rig.get("cuts", []))
    layers = rig["layers"]                                        # back to front; "bg" takes what nobody claims
    claim = sorted([l for l in layers if l.get("poly")], key=lambda l: l.get("prio", 0), reverse=True)
    for s in strokes:
        mx = sum(q[0] for q in s["p"]) / len(s["p"]); my = sum(q[1] for q in s["p"]) / len(s["p"])
        s["g"] = rig.get("default", "bg")
        for l in claim:
            polys = l["poly"] if isinstance(l["poly"][0][0], (list, tuple)) else [l["poly"]]
            n_in = sum(any(inside(poly, q[0], q[1]) for poly in polys) for q in s["p"])
            if n_in * 2 > len(s["p"]) or (len(s["p"]) <= 2 and any(inside(poly, mx, my) for poly in polys)):
                if l.get("min_len") and sum(math.hypot(s["p"][i + 1][0] - s["p"][i][0], s["p"][i + 1][1] - s["p"][i][1]) for i in range(len(s["p"]) - 1)) < l["min_len"]: continue
                s["g"] = l["name"]; break
    strokes += blues
    if blues and not any(l["name"] == "blue" for l in layers): layers.append({"name": "blue"})
    for name, pts in rig.get("extra", []):
        strokes.append({"p": [[float(x), float(y)] for x, y in pts], "g": name})
    strokes = [s for s in strokes if not any(inside(poly, sum(q[0] for q in s["p"]) / len(s["p"]), sum(q[1] for q in s["p"]) / len(s["p"])) for poly in rig.get("drop", []))]
    # lines of the land that the panel edge cut off carry straight on past it (the 16:9 frame is wider than the panel)
    for side, far in rig.get("extend", {}).items():
        for st in strokes:
            if (rig.get("extend_layers", ["bg"]) != "*" and st["g"] not in rig.get("extend_layers", ["bg"])) or len(st["p"]) < 3: continue
            for end in (0, -1):
                q = st["p"][end]
                hit = (side == "left" and q[0] < 4) or (side == "right" and q[0] > panel.width - 5) or (side == "bottom" and q[1] > panel.height - 5)
                if not hit: continue
                pts = st["p"] if end == -1 else st["p"][::-1]
                i = len(pts) - 2
                while i > 0 and math.hypot(pts[-1][0] - pts[i][0], pts[-1][1] - pts[i][1]) < 9: i -= 1
                dx, dy = pts[-1][0] - pts[i][0], pts[-1][1] - pts[i][1]; n = math.hypot(dx, dy) or 1
                land = st["g"] in ("bg", "far") and not rig.get("straight")
                if rig.get("straight"): far_ = far                # the frame is wider than the panel: what the panel cut simply carries on
                elif not land:                                    # a figure the panel cut: its lines trail off short, each a little differently
                    far_ = min(far, 46) * (0.3 + 0.4 * ((int(q[0] * 7 + q[1] * 13) % 10) / 9.0))
                elif rig.get("trail"): far_ = far * (0.15 + 0.6 * ((int(q[0] * 7 + q[1] * 13) % 10) / 9.0))
                else: far_ = far
                # … and settle into the level (the horizon carries on), whatever direction the line left the panel in
                a0 = math.atan2(dy, dx); a1 = {"right": 0.0, "left": math.pi, "bottom": math.pi / 2}[side]
                da = (a1 - a0 + math.pi) % (2 * math.pi) - math.pi
                add, cur = [], [q[0], q[1]]
                for k in range(1, 13):
                    u = min(1.0, (k / 12) / 0.3); u = u * u * (3 - 2 * u)
                    a = a0 + (da * u if land else 0.0)
                    cur = [cur[0] + math.cos(a) * far_ / 12, cur[1] + math.sin(a) * far_ / 12]
                    add.append(cur)
                st["p"] = (st["p"] + add) if end == -1 else (add[::-1] + st["p"])
    # bones: every layer has at least its own; figures have a tree
    bones, bone_id = [], {}
    for l in layers:
        l.setdefault("bones", [(l["name"], None, None)])
        for name, parent, at in l["bones"]:
            if at is None:
                pts = [q for s in strokes if s["g"] == l["name"] for q in s["p"]] or [[panel.width / 2, panel.height / 2]]
                at = (sum(q[0] for q in pts) / len(pts), sum(q[1] for q in pts) / len(pts))
            bone_id[name] = len(bones)
            bones.append({"n": name, "p": bone_id[parent] if parent else -1, "x": round(at[0], 1), "y": round(at[1], 1)})
    out_layers = []
    for l in layers:
        mine = [s for s in strokes if s["g"] == l["name"]]
        mine.sort(key=lambda s: (round(min(q[1] for q in s["p"]) / 40), -len(s["p"])))
        ls = []
        for s in mine:
            p = dense(s["p"])
            sk3 = [skin(q, l, bone_id) for q in p]
            length = float(np.hypot(*np.diff(p, axis=0).T).sum()) if len(p) > 1 else 0.0
            o = {"p": flat(p), "len": round(length, 1), "b": [a for a, _, _ in sk3], "c": [b for _, b, _ in sk3], "k": [w for _, _, w in sk3]}
            if "w" in s: o["w"] = s["w"]
            if len(set(o["b"])) == 1 and all(w == 1.0 for w in o["k"]): o["b"] = o["b"][0]; del o["c"]; del o["k"]     # rigid: one bone
            ls.append(o)
        fills = []
        if l.get("fill"):
            for poly in body([{**s, "g": l["name"]} for s in mine] + [{"p": c, "g": l["name"]} for c in l.get("close", [])], l["name"], panel.size, base):
                p = dense(poly + [poly[0]])[:-1]
                sk3 = [skin(q, l, bone_id) for q in p]
                fills.append({"p": flat(p), "b": [a for a, _, _ in sk3], "c": [b for _, b, _ in sk3], "k": [w for _, _, w in sk3]})
        mine_solids = []
        for poly in solids:
            cx = sum(q[0] for q in poly) / len(poly); cy = sum(q[1] for q in poly) / len(poly)
            owner = rig.get("default", "bg")
            for c in claim:
                polys = c["poly"] if isinstance(c["poly"][0][0], (list, tuple)) else [c["poly"]]
                if any(inside(pp, cx, cy) for pp in polys): owner = c["name"]; break
            if owner != l["name"]: continue
            p = dense(poly); sk3 = [skin(q, l, bone_id) for q in p]
            mine_solids.append({"p": flat(p), "b": [a for a, _, _ in sk3], "c": [b for _, b, _ in sk3], "k": [w for _, _, w in sk3]})
        out_layers.append({"n": l["name"], "strokes": ls, "fills": fills, "solids": mine_solids})
    return {"w": panel.width, "h": panel.height, "sw": round(base, 2), "bones": bones, "layers": out_layers, "_rig": rig}


def body(strokes, name, size, base, K=4):
    """the white body of a thing: everything its lines enclose (the panel edge closes what it cut off)"""
    pad = 40
    ys = [q[1] for s in strokes if s["g"] == name for q in s["p"]]
    if not ys: return []
    H = int(max(size[1], max(ys) + 6)) + 2 * pad; W = size[0] + 2 * pad
    im = Image.new("L", (W * K, H * K), 0); d = ImageDraw.Draw(im)
    lw = max(2, round(base * K))
    for s in strokes:
        if s["g"] != name:
            continue
        d.line([((x + pad) * K, (y + pad) * K) for x, y in s["p"]], fill=255, width=lw, joint="curve")
        for x, y in (s["p"][0], s["p"][-1]):
            d.ellipse([(x + pad) * K - lw / 2, (y + pad) * K - lw / 2, (x + pad) * K + lw / 2, (y + pad) * K + lw / 2], fill=255)
    ink = np.asarray(im) > 0
    # the panel edge closes open outlines: left, right and bottom edge count as lines where the figure touches them
    edge = np.zeros_like(ink)
    x0, x1, y1 = pad * K, (size[0] - 1 + pad) * K, (size[1] - 1 + pad) * K
    edge[pad * K:y1 + lw, x0 - lw:x0 + lw] = True; edge[pad * K:y1 + lw, x1 - lw:x1 + lw] = True; edge[y1 - lw:y1 + lw, x0:x1] = True
    touch = ndi.binary_dilation(ink, iterations=3 * K)
    ink2 = ink | (edge & ndi.binary_dilation(touch & edge, iterations=1))
    for sl in (np.s_[pad * K:y1 + lw, x0 - lw:x0 + lw], np.s_[pad * K:y1 + lw, x1 - lw:x1 + lw]):
        col = (touch[sl]).any(axis=1); idx = np.nonzero(col)[0]
        if len(idx) > 1: ink2[sl][idx[0]:idx[-1]] = True
    row = touch[y1 - lw:y1 + lw, x0:x1].any(axis=0); idx = np.nonzero(row)[0]
    if len(idx) > 1 and max(ys) > size[1] - 4: ink2[y1 - lw:y1 + lw, x0 + idx[0]:x0 + idx[-1]] = True
    closed = ndi.binary_closing(ink2, iterations=2 * K)
    lab, n = ndi.label(~closed)
    outside = lab == lab[0, 0]
    inner = ndi.binary_erosion(~outside, iterations=max(1, lw // 2 - 1))
    inner = ndi.binary_opening(inner, iterations=K)
    polys = []
    for c in find_contours(inner.astype(float), 0.5):
        if len(c) < 40: continue
        p = rdp(np.array(c), 1.2)[:, ::-1] / K - pad
        area = 0.5 * abs(float(np.dot(p[:, 0], np.roll(p[:, 1], 1)) - np.dot(p[:, 1], np.roll(p[:, 0], 1))))
        if area > 60: polys.append([[round(float(x), 1), round(float(y), 1)] for x, y in p])
    return polys


PAL = [(17, 17, 17), (200, 40, 40), (30, 120, 220), (20, 150, 70), (200, 120, 0), (140, 40, 180), (0, 150, 160), (120, 90, 60), (230, 60, 150), (90, 90, 200), (150, 170, 0), (0, 110, 90)]


def debug(key, panel, data, scale=3.0, by="layer"):
    im = Image.new("RGB", (int(panel.width * scale), int(panel.height * scale)), "white")
    d = ImageDraw.Draw(im)
    for v in range(0, panel.width, 10):
        d.line([(v * scale, 0), (v * scale, im.height)], fill=(236, 236, 246) if v % 50 else (175, 175, 225))
        if v % 50 == 0: d.text((v * scale + 2, 2), str(v), fill=(90, 90, 200))
    for v in range(0, panel.height, 10):
        d.line([(0, v * scale), (im.width, v * scale)], fill=(236, 236, 246) if v % 50 else (175, 175, 225))
        if v % 50 == 0: d.text((2, v * scale + 2), str(v), fill=(90, 90, 200))
    for li, l in enumerate(data["layers"]):
        for f in l["fills"]:
            d.polygon([(f["p"][i] * scale, f["p"][i + 1] * scale) for i in range(0, len(f["p"]), 2)], fill=(255, 246, 205) if li % 2 else (228, 244, 255))
    for li, l in enumerate(data["layers"]):
        for s in l["strokes"]:
            pts = [(s["p"][i] * scale, s["p"][i + 1] * scale) for i in range(0, len(s["p"]), 2)]
            w = max(2, round(s.get("w", data["sw"]) * scale * 0.8))
            if by == "layer" or isinstance(s["b"], int) and not data["_rig"]["layers"][li].get("chains"):
                col = PAL[li % len(PAL)]
                if len(pts) < 2 or s["len"] < 0.7: d.ellipse([pts[0][0] - w / 2, pts[0][1] - w / 2, pts[0][0] + w / 2, pts[0][1] + w / 2], fill=col)
                else: d.line(pts, fill=col, width=w, joint="curve")
            else:
                bs = [s["b"]] * len(pts) if isinstance(s["b"], int) else s["b"]
                ks = [1.0] * len(pts) if isinstance(s["b"], int) else s["k"]
                cs = bs if isinstance(s["b"], int) else s["c"]
                for i in range(len(pts) - 1):
                    c1, c2 = PAL[(bs[i] * 5 + 1) % len(PAL)], PAL[(cs[i] * 5 + 1) % len(PAL)]
                    col = tuple(int(c1[j] * ks[i] + c2[j] * (1 - ks[i])) for j in range(3))
                    d.line([pts[i], pts[i + 1]], fill=col, width=w)
    if by == "bone":
        for l in data["_rig"]["layers"]:
            for c in l.get("chains", []):
                d.line([(x * scale, y * scale) for x, y in c["pts"]], fill=(255, 0, 255), width=1)
                for x, y in c["pts"][1:-1]:
                    d.ellipse([x * scale - 4, y * scale - 4, x * scale + 4, y * scale + 4], outline=(255, 0, 255), width=2)
    (ROOT / "work/trace").mkdir(parents=True, exist_ok=True)
    im.save(ROOT / f"work/trace/{key}{'_bones' if by == 'bone' else ''}.png")


def main():
    sheet = Image.open(SRC).convert("RGB")
    only = sys.argv[sys.argv.index("--only") + 1].split(",") if "--only" in sys.argv else None
    out = json.loads(OUT.read_text()) if only and OUT.exists() else {}
    (ROOT / "public/illustrations").mkdir(parents=True, exist_ok=True)
    for r, (y0, y1) in enumerate(YS):
        for c, (x0, x1) in enumerate(XS):
            key = f"p{r * 3 + c + 1:02d}"
            Image.open(SRC).convert("RGB").crop((x0, y0, x1, y1)).save(ROOT / f"public/illustrations/{key}.png")
            if only and key not in only: continue
            panel = sheet.crop((x0, y0, x1, y1))
            data = trace(panel, key)
            print(key, panel.size, "line", data["sw"], "bones", len(data["bones"]), {l["n"]: (len(l["strokes"]), len(l["fills"])) for l in data["layers"]})
            if "--debug" in sys.argv:
                debug(key, panel, data); debug(key, panel, data, by="bone")
            del data["_rig"]; out[key] = data
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, separators=(",", ":")))
    print("→", OUT, f"{OUT.stat().st_size / 1024:.0f} kB")


if __name__ == "__main__":
    main()
