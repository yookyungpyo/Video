"""THINK × DO 매트릭스 — check the rendered film frame by frame.  Run from think-and-do-matrix/:  python scripts/check_matrix.py

1. The matrix stays: card, axes, dividers, axis arrows and axis labels are compared pixel by pixel with an earlier
   frame (light is drawn over some lines on purpose; each line is checked over the frames where nothing touches it).
2. Every effect stays in its own quadrant: while one type is explained, the three other cells may only change in
   brightness at the start of the scene; apart from that they must stand still. Two cells keep a quiet motion of
   their own after their scene (THINKERS goes on circling slowly, ACTERS thins out for 12 frames) — still inside
   their own cell — and are therefore checked against their neighbours' pixels, not their own.
Reads think_and_do_matrix_final.mp4 through Remotion's ffmpeg (grey, half size). Needs numpy + Pillow.
Prints PASS / FAIL per check."""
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
W, H = 540, 960                       # half size
SIG = b"\x89PNG\r\n\x1a\n"


def read(vf):
    """all frames of the film through a video filter, as one grey array (Remotion's ffmpeg has no raw video output,
    but it has PNG — the frames come as one stream of PNG images)"""
    raw = subprocess.run([find_ffmpeg(), "-loglevel", "error", "-i", VIDEO, "-vf", vf, "-pix_fmt", "gray", "-c:v", "png", "-f", "image2pipe", "-"], capture_output=True, check=True).stdout
    return np.stack([np.asarray(Image.open(io.BytesIO(SIG + part)).convert("L")) for part in raw.split(SIG)[1:]]).astype(np.int16)


frames = read(f"scale={W}:{H}")
print(f"{len(frames)} frames read")
S = {s["n"]: s for s in timing["scenes"]}
# geometry of src/theme.ts, at half size
PX, PY, HALF = 95, 280, 180
cell = {"ACTERS": (PX, PY), "DOERS": (PX + HALF, PY), "WATCHERS": (PX, PY + HALF), "THINKERS": (PX + HALF, PY + HALF)}
ok = True

def report(name, good, detail):
    global ok
    ok &= good
    print(f"{'PASS' if good else 'FAIL'}  {name}: {detail}")

# ---- 1. the matrix stays ------------------------------------------------------------------------------------
# Each line is read at full resolution, on the line itself (2 px), and compared with the same pixels in the first
# frame after the hook. Light is drawn over some lines on purpose — white along all of them in the hook, orange
# along the two axes and round DOERS in the ending — so every line is checked over the frames in which nothing is
# meant to touch it; the two divider halves that do not border DOERS are checked to the very last frame.
hook_end = S[1]["to"]
flow = S[6]["chunks"][0]["start"]                       # the orange flow starts
total = len(frames)
X0, Y0, MX, MY, X1, Y1 = 190, 560, 550, 920, 910, 1280    # src/theme.ts: PLOT, MID, END
lines = {                                               # name: (crop w:h:x:y at full size, first frame, last frame + 1)
    "vertical divider, lower half (WATCHERS | THINKERS)": (f"2:{Y1 - MY - 30}:{MX - 1}:{MY + 15}", hook_end, total),
    "horizontal divider, left half (ACTERS / WATCHERS)": (f"{MX - X0 - 30}:2:{X0 + 15}:{MY - 1}", hook_end, total),
    "vertical divider, upper half (ACTERS | DOERS)": (f"2:{MY - Y0 - 30}:{MX - 1}:{Y0 + 15}", hook_end, flow),
    "horizontal divider, right half (DOERS / THINKERS)": (f"{X1 - MX - 30}:2:{MX + 15}:{MY - 1}", hook_end, flow),
    "left axis": (f"2:{Y1 - Y0 - 30}:{X0 - 1}:{Y0 + 15}", hook_end, flow),
    "bottom axis": (f"{X1 - X0 - 30}:2:{X0 + 15}:{Y1 - 1}", hook_end, flow),
    "DO arrow + label": (f"74:{Y1 - Y0}:70:{Y0}", hook_end, flow),
    "THINK arrow + label": (f"{X1 - X0}:86:{X0}:{Y1 + 28}", hook_end, flow),
    "card, top-left corner": ("60:26:42:522", 0, total),
    "card, bottom edge": ("820:14:90:1384", 0, total),
}
for name, (crop, a, b) in lines.items():
    strip = read(f"crop={crop}")
    d = np.abs(strip[a:b] - strip[a])
    mean = d.mean(axis=(1, 2)).max()                     # a line that moved by one pixel would give a mean of 60 or more
    far = (d > 40).mean(axis=(1, 2)).max()
    report(f"fixed · {name}", mean <= 5 and far <= 0.01, f"frames {a}–{b - 1}: mean difference at most {mean:.2f} of 255, at most {far * 100:.2f} % of its pixels off by more than 40 (single pixels differ by up to {int(d.max())} — H.264 noise on thin lines)")
# every cell is always there: its label never drops below a visible level
for q, (x, y) in cell.items():
    lab = frames[:, y + 55:y + 125, x + 20:x + HALF - 20]
    contrast = lab.max(axis=(1, 2)) - np.percentile(lab, 20, axis=(1, 2))
    report(f"visible · {q}", int(contrast.min()) >= 18, f"weakest label contrast in any frame: {int(contrast.min())} of 255")

# ---- 2. effects stay in their own cell ----------------------------------------------------------------------
active = {2: "WATCHERS", 3: "THINKERS", 4: "ACTERS", 5: "DOERS"}
moves_on = {3: set(), 4: {"THINKERS"}, 5: {"THINKERS", "ACTERS"}, 2: set()}     # cells with a quiet motion of their own
for n, q in active.items():
    a, b = S[n]["from"] + 14, S[n]["to"] - 1              # after the brightness change at the start of the scene
    for other, (x, y) in cell.items():
        if other == q or other in moves_on[n]:
            continue
        box = frames[a:b, y + 4:y + HALF - 4, x + 4:x + HALF - 4]
        d = np.abs(np.diff(box, axis=0)).max()
        report(f"S{n} {q} active · {other} untouched", int(d) <= 10, f"largest frame-to-frame change inside {other}: {int(d)} of 255")
    # the area around the matrix (card margin left of the DO axis, right margin) must not react to the effect
    for name, (y0, y1, x0, x1) in {"left margin": (PY, PY + 2 * HALF, 22, 90), "right margin": (PY, PY + 2 * HALF, PX + 2 * HALF + 3, 478)}.items():
        d = np.abs(np.diff(frames[a:b, y0:y1, x0:x1], axis=0)).max()
        report(f"S{n} {q} active · {name} untouched", int(d) <= 10, f"largest frame-to-frame change: {int(d)} of 255")
print("\nALL CHECKS PASSED" if ok else "\nSOME CHECKS FAILED")
sys.exit(0 if ok else 1)
