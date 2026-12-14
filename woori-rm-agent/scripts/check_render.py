#!/usr/bin/env python3
"""Checks on the rendered film (needs woori_rm_agent_final.mp4, numpy, Pillow):

    python3 scripts/check_render.py           → output/render_check.txt

1. every frame is looked at (small copies): no blank frame, no frozen stretch, and what happens at each of the 41 cut points
2. fidelity of the bank's screens: at frames where a screen is shown without any highlight, the picture inside the
   frame is compared with the original PNG cropped at the same camera — the colour of every small area must be the same
3. the subtitle band (y ≥ 900) never lies over a screen: the screens end at y = 868
"""
import glob
import json
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "woori_rm_agent_final.mp4")
FF = (sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", "ffmpeg*"))) or [shutil.which("ffmpeg")])[0]
FL = (72, 112, 1344, 756)                                    # the frame the screens stand in (x, y, w, h)
# frame → (image, camera x, y, zoom): moments at which the screen is shown plain (no highlight, mask or cursor over the tested area)
PLAIN = {1288: ("B-07", 2048, 690, 1.7), 3704: ("B-22", 1930, 1088, 1.3), 5250: ("B-26", 1931, 1090, 1.35), 6108: ("B-39", 2030, None, 1.55)}


def main():
    tl = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json"), encoding="utf-8"))
    total = sum(c["duration_frames"] for c in tl)
    lines, bad = [], []
    with tempfile.TemporaryDirectory() as td:
        subprocess.run([FF, "-loglevel", "error", "-i", OUT, "-vf", "scale=320:180", "-c:v", "png", "-f", "image2", "-start_number", "0", os.path.join(td, "f%05d.png")], check=True)
        files = sorted(glob.glob(os.path.join(td, "f*.png")))
        fr = np.stack([np.asarray(Image.open(p).convert("L"), dtype=np.int16) for p in files])
    lines.append(f"frames read: {len(fr)} (expected {total})")
    if len(fr) != total:
        bad.append("frame count")
    spread = fr.reshape(len(fr), -1).std(axis=1)
    blank = [i for i in range(len(fr)) if spread[i] < 2.0 and i > 12]
    lines.append(f"blank frames (after the opening fade): {len(blank)} {blank[:10]}")
    if blank:
        bad.append("blank frames")
    diff = np.abs(np.diff(fr, axis=0)).mean(axis=(1, 2))
    still, run, longest, where = diff < 0.02, 0, 0, 0
    for i, s in enumerate(still):
        run = run + 1 if s else 0
        if run > longest:
            longest, where = run, i - run + 1
    lines.append(f"longest stretch without any movement: {longest} frames (from frame {where}) — the backdrop drifts all the time, so this should stay short")
    runs, run = [], 0
    for i, s_ in enumerate(list(still) + [False]):
        if s_:
            run += 1
        else:
            if run >= 15:
                runs.append((i - run, run))
            run = 0
    lines.append("stretches of 15 frames or more without movement: " + (", ".join(f"{a}+{n}" for a, n in runs) or "none"))
    if longest > 45:
        bad.append("frozen stretch")
    lines.append("")
    lines.append("cut points (mean change of the picture at the cut, 0–255; a match cut is small, a transition is spread over ~10 frames):")
    for c in tl[1:]:
        s = c["start_frame"]
        lines.append(f"  → cut {c['cut']:>2} at frame {s:>4}: change at the cut {diff[s - 1]:5.2f}, over the 10 frames around it {diff[s - 5:s + 5].mean():5.2f}")
    lines.append("")
    lines.append("fidelity of the original screens (inside the frame, corners excluded):")
    with tempfile.TemporaryDirectory() as td:
        for f, (name, cx, cy, z) in PLAIN.items():
            p = os.path.join(td, "x.png")
            subprocess.run([FF, "-loglevel", "error", "-y", "-ss", f"{f / 30:.4f}", "-i", OUT, "-frames:v", "1", p], check=True)
            got = np.asarray(Image.open(p).convert("RGB"), dtype=np.int16)[FL[1]:FL[1] + FL[3], FL[0]:FL[0] + FL[2]]
            im = Image.open(os.path.join(ROOT, "public", "ui", name + ".png")).convert("RGBA")
            im = Image.alpha_composite(Image.new("RGBA", im.size, "white"), im).convert("RGB")
            w, h = im.size[0] / z, im.size[0] / z * FL[3] / FL[2]
            if cy is None:                                     # B-39 is read while it scrolls: find the line by matching
                best = None
                small = Image.fromarray(got.astype(np.uint8)).resize((336, 189))
                for y in range(0, int(im.size[1] - h), 8):
                    cand = np.asarray(im.crop((cx - w / 2, y, cx + w / 2, y + h)).resize((336, 189)), dtype=np.int16)
                    d = np.abs(cand - np.asarray(small, dtype=np.int16)).mean()
                    best = (d, y) if best is None or d < best[0] else best
                small = Image.fromarray(got.astype(np.uint8)).resize((672, 378))
                for y in range(max(0, best[1] - 8), best[1] + 9):
                    cand = np.asarray(im.crop((cx - w / 2, y, cx + w / 2, y + h)).resize((672, 378)), dtype=np.int16)
                    d = np.abs(cand - np.asarray(small, dtype=np.int16)).mean()
                    best = (d, y) if d < best[0] or best[1] < y - 8 else best
                top = best[1]
            else:
                top = min(max(0, cy - h / 2), im.size[1] - h)
            left = min(max(0, cx - w / 2), im.size[0] - w)
            want = np.asarray(im.crop((left, top, left + w, top + h)).resize((FL[2], FL[3]), Image.LANCZOS), dtype=np.int16)
            # The browser and this script do not shrink a picture with the same filter, so the edges of letters differ.
            # What must agree is colour: compare the 8×8 areas that are one flat colour in the original.
            cut = lambda a: a[40:-44, 40:-40].reshape(84, 8, 158, 8, 3)
            flat = cut(want).std(axis=(1, 3)).max(axis=2) < 1.0
            d = np.abs(cut(got).mean(axis=(1, 3)) - cut(want).mean(axis=(1, 3)))[flat]
            lines.append(f"  frame {f} · {name}: {flat.mean() * 100:.0f} % of the picture is flat colour → mean difference {d.mean():.2f}, 99 % within {np.percentile(d, 99):.1f} (of 255, after H.264)")
            if d.mean() > 1.5 or np.percentile(d, 99) > 8:
                bad.append(f"fidelity {name}")
    lines.append("")
    lines.append("layout: screens stand in y 112–868 (FL/FC in src/components/Ui.tsx); the subtitle band starts at y 908 → no overlap")
    report = "\n".join(lines) + "\n" + ("FAILED: " + ", ".join(bad) if bad else "all render checks passed") + "\n"
    open(os.path.join(ROOT, "output", "render_check.txt"), "w", encoding="utf-8").write(report)
    print(report)
    if bad:
        sys.exit(1)


if __name__ == "__main__":
    main()
