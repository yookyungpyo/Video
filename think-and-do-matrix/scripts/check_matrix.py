"""THINK × DO 매트릭스 — check the rendered film frame by frame.  Run from think-and-do-matrix/:  python scripts/check_matrix.py

The film has two layouts: the matrix in the middle of the screen (hook, ending) and the same matrix docked in the
upper half while the four types are explained on the stage below. The checks:

1. One matrix: in the hook and in the ending its lines are in exactly the same place.
2. Docked, it does not move: card, axes, dividers, axis arrows and labels are compared with the first docked frame
   over the whole time it is docked (light is drawn over some lines on purpose in hook and ending — not while docked).
3. All four cells are visible in every frame of the film.
4. Every effect stays where it belongs: while one type is explained, the other cells of the docked matrix do not
   change (two cells keep a quiet motion of their own after their scene — THINKERS circles on slowly, ACTERS thins
   out — inside their own cell; those are skipped), and nothing leaves the stage card: the area around it stands still.
Reads think_and_do_matrix_final.mp4 through Remotion's ffmpeg. Needs numpy + Pillow. Prints PASS / FAIL per check."""
import io
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, "scripts"))
from build_audio import find_ffmpeg  # noqa: E402

VIDEO = os.path.join(ROOT, "think_and_do_matrix_final.mp4")
timing = json.load(open(os.path.join(ROOT, "src", "data", "timing.json")))
S = {s["n"]: s for s in timing["scenes"]}
SIG = b"\x89PNG\r\n\x1a\n"
ok = True


def read(vf):
    """all frames of the film through a video filter, as one grey array (Remotion's ffmpeg has no raw video output,
    but it has PNG — the frames come as one stream of PNG images)"""
    raw = subprocess.run([find_ffmpeg(), "-loglevel", "error", "-i", VIDEO, "-vf", vf, "-pix_fmt", "gray", "-c:v", "png", "-f", "image2pipe", "-"], capture_output=True, check=True).stdout
    return np.stack([np.asarray(Image.open(io.BytesIO(SIG + part)).convert("L")) for part in raw.split(SIG)[1:]]).astype(np.int16)


def report(name, good, detail):
    global ok
    ok &= bool(good)
    print(f"{'PASS' if good else 'FAIL'}  {name}: {detail}")


# geometry of src/theme.ts (full size)
X0, Y0, MX, MY, X1, Y1 = 190, 560, 550, 920, 910, 1280        # PLOT, MID, END
CARD = (40, 520, 920, 880)
DOCK_S, DOCK_X, DOCK_Y = 0.6, 224, 366
STAGE = (40, 916, 920, 484)
centred = lambda x, y: (x, y)
docked = lambda x, y: (CARD[0] * 0 + DOCK_X + (x - CARD[0]) * DOCK_S, DOCK_Y + (y - CARD[1]) * DOCK_S)
CELL = {"ACTERS": (X0, Y0), "DOERS": (MX, Y0), "WATCHERS": (X0, MY), "THINKERS": (MX, MY)}
hook_end, flow, total = S[1]["to"], S[6]["chunks"][0]["start"], timing["totalFrames"]
DOCKED = (S[2]["from"] + 18, S[6]["from"] - 6)          # src/config/layout.ts
BACK = S[6]["from"] + 18                                # the matrix is back in the middle


def strip_of(place, x, y, w, h):
    """all frames of a rectangle given in matrix coordinates, in one of the two layouts, at full size.
    ffmpeg's crop snaps odd offsets to even ones (4:2:0 video), so an even-aligned box is read and cut exactly here."""
    (ax, ay), (bx, by) = place(x, y), place(x + w, y + h)
    ax, ay = round(ax), round(ay)
    cw, ch = max(2, round(bx) - ax), max(2, round(by) - ay)
    ex, ey = ax - ax % 2, ay - ay % 2
    ew, eh = cw + (ax - ex), ch + (ay - ey)
    return read(f"crop={ew + ew % 2}:{eh + eh % 2}:{ex}:{ey}")[:, ay - ey:ay - ey + ch, ax - ex:ax - ex + cw]


def steady(name, strip, a, b, ref=None):
    """the strip must look the same in frames a…b-1 as in frame `ref` (default: a).
    The measure is the mean difference over the strip. Thin lines carry H.264 noise, and where a bright effect plays
    right next to a line (a flash in the neighbouring cell) a little of it shows on the line's own pixels: that
    gives a mean of about 5. A line that moved by a single pixel gives 30 or more — the limit of 12 lies between."""
    base = strip[a if ref is None else ref]
    d = np.abs(strip[a:b] - base)
    per = d.mean(axis=(1, 2))
    mean, far, worst = per.max(), (d > 40).mean(axis=(1, 2)).max(), a + int(per.argmax())
    report(name, mean <= 12 and far <= 0.02, f"frames {a}–{b - 1}: mean difference at most {mean:.2f} of 255 (in frame {worst}), {far * 100:.2f} % of pixels off by more than 40")


# ---- 1. one matrix: hook and ending show it in the same place ----------------------------------------------
free = 66                                               # a hook frame in which no light crosses the dividers
for name, rect in {"vertical divider (WATCHERS | THINKERS)": (MX - 1, MY + 15, 2, Y1 - MY - 30), "horizontal divider (ACTERS / WATCHERS)": (X0 + 15, MY - 1, MX - X0 - 30, 2),
                   "card, top-left corner": (42, 522, 60, 26), "card, bottom edge": (90, 1384, 820, 14)}.items():
    steady(f"centred · same place in hook and ending · {name}", strip_of(centred, *rect), BACK, total, ref=free)

# ---- 2. docked: it does not move ----------------------------------------------------------------------------
a, b = DOCKED
lines = {
    "vertical divider, lower half": (MX - 1.5, MY + 15, 3, Y1 - MY - 30), "vertical divider, upper half": (MX - 1.5, Y0 + 15, 3, MY - Y0 - 30),
    "horizontal divider, left half": (X0 + 15, MY - 1.5, MX - X0 - 30, 3), "horizontal divider, right half": (MX + 15, MY - 1.5, X1 - MX - 30, 3),
    "left axis": (X0 - 1.5, Y0 + 15, 3, Y1 - Y0 - 30), "bottom axis": (X0 + 15, Y1 - 1.5, X1 - X0 - 30, 3),
    "DO arrow + label": (70, Y0, 74, Y1 - Y0), "THINK arrow + label": (X0, Y1 + 28, X1 - X0, 86),
    "card, top-left corner": (44, 524, 60, 26), "card, bottom edge": (90, 1380, 820, 14),
}
for name, rect in lines.items():
    steady(f"docked · fixed · {name}", strip_of(docked, *rect), a, b)

# ---- 3 + 4 at half size -------------------------------------------------------------------------------------
W, H = 540, 960
frames = read(f"scale={W}:{H}")
print(f"{len(frames)} frames read")
half = lambda place, x, y: tuple(int(round(v / 2)) for v in place(x, y))


def cell_box(place, q, inset):
    (x, y), (x2, y2) = half(place, *CELL[q]), half(place, CELL[q][0] + 360, CELL[q][1] + 360)
    return y + inset, y2 - inset, x + inset, x2 - inset


for q in CELL:                                          # every label keeps a visible contrast in every frame
    worst = 255
    for place, (fa, fb) in ((centred, (0, S[2]["from"] - 4)), (docked, DOCKED), (centred, (BACK, total))):
        y0, y1, x0, x1 = cell_box(place, q, 6)
        lab = frames[fa:fb, y0 + (y1 - y0) // 5:y0 + (y1 - y0) * 2 // 3, x0:x1]
        worst = min(worst, int((lab.max(axis=(1, 2)) - np.percentile(lab, 20, axis=(1, 2))).min()))
    report(f"visible · {q}", worst >= 18, f"weakest label contrast in any frame: {worst} of 255")

active = {2: "WATCHERS", 3: "THINKERS", 4: "ACTERS", 5: "DOERS"}
moves_on = {2: set(), 3: set(), 4: {"THINKERS"}, 5: {"THINKERS", "ACTERS"}}
sx, sy, sw, sh = (v // 2 for v in STAGE)
around = {"left of the stage": (sy, sy + sh, 0, sx - 3), "right of the stage": (sy, sy + sh, sx + sw + 3, W), "between matrix and stage": (449, sy - 2, 60, 480),
          "under the stage": (sy + sh + 2, sy + sh + 10, 0, W), "left of the matrix": (184, 446, 0, 109), "right of the matrix": (184, 446, 391, W)}
for n, q in active.items():
    fa, fb = max(S[n]["from"] + 14, DOCKED[0]), min(S[n]["to"] - 1, DOCKED[1])
    for other in CELL:
        if other == q or other in moves_on[n]:
            continue
        y0, y1, x0, x1 = cell_box(docked, other, 3)
        d = int(np.abs(np.diff(frames[fa:fb, y0:y1, x0:x1], axis=0)).max())
        report(f"S{n} {q} · matrix cell {other} untouched", d <= 10, f"largest frame-to-frame change: {d} of 255")
    for name, (y0, y1, x0, x1) in around.items():
        d = int(np.abs(np.diff(frames[fa:fb, y0:y1, x0:x1], axis=0)).max())
        report(f"S{n} {q} · {name} untouched", d <= 10, f"largest frame-to-frame change: {d} of 255")
print("\nALL CHECKS PASSED" if ok else "\nSOME CHECKS FAILED")
sys.exit(0 if ok else 1)
