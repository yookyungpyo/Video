#!/usr/bin/env python3
"""Is any type in the Instagram zones?  The pictures fill the whole screen, so the finished film cannot tell type
from picture. The film is therefore rendered once more with its typography alone, white on black
(props {"only":"type"}), at half size, and every frame of that is checked:

    top 356 px · bottom 380 px · left of x 90 · right of x 900  →  must be black

The caption layer is clipped to the safe area, so type can never reach into the zones — but a line that is too wide
or too low would be cut off at that edge. So the check also looks at the last 6 px inside the edge: type there for
more than a few frames (longer than an entrance animation) means a line is being cut.

    python scripts/check_safe.py [--browser-executable=/path/to/chrome-headless-shell]      (numpy, Pillow)
"""
import glob
import os
import shutil
import subprocess
import sys
import tempfile

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = (sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", "ffmpeg*"))) or [shutil.which("ffmpeg")])[0]


def runs(frames):
    """longest run of consecutive frame numbers"""
    best = cur = 0
    prev = None
    for f in frames:
        cur = cur + 1 if prev is not None and f == prev + 1 else 1
        best, prev = max(best, cur), f
    return best


def main():
    out = os.path.join(ROOT, "output", ".type-only.mp4")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(["npx", "remotion", "render", "src/index.ts", "ExpertiseAI", out, "--props", '{"only":"type"}', "--scale=0.5", "--muted", "--crf=18", "--log=error"] + sys.argv[1:], check=True, cwd=ROOT, shell=os.name == "nt")
    with tempfile.TemporaryDirectory() as td:
        subprocess.run([FF, "-loglevel", "error", "-i", out, "-c:v", "png", "-f", "image2", "-start_number", "0", os.path.join(td, "f%05d.png")], check=True)
        files = sorted(glob.glob(os.path.join(td, "f*.png")))
        worst = {"top": (0, -1), "bottom": (0, -1), "left": (0, -1), "right": (0, -1)}
        bad = {"top": [], "bottom": [], "left": [], "right": []}
        cut = {"top": [], "bottom": [], "left": [], "right": []}
        seen = 0
        box = [10 ** 6, 10 ** 6, 0, 0]
        for i, p in enumerate(files):
            a = np.asarray(Image.open(p).convert("L"), dtype=np.int16)
            if a.max() > 60:
                seen += 1
                ys, xs = np.nonzero(a > 60)
                box = [min(box[0], xs.min() * 2), min(box[1], ys.min() * 2), max(box[2], xs.max() * 2), max(box[3], ys.max() * 2)]
            for name, z in (("top", a[:178]), ("bottom", a[770:]), ("left", a[:, :45]), ("right", a[:, 450:])):
                m = int(z.max())
                if m > worst[name][0]:
                    worst[name] = (m, i)
                if m > 24:
                    bad[name].append(i)
            for name, z in (("top", a[178:181]), ("bottom", a[767:770]), ("left", a[:, 45:48]), ("right", a[:, 447:450])):
                if int(z.max()) > 110:
                    cut[name].append(i)
    print(f"{len(files)} frames of type checked ({seen} with type on screen); type lies within x {box[0]}–{box[2]}, y {box[1]}–{box[3]}")
    fail = seen < len(files) // 2
    for name in ("top", "bottom", "left", "right"):
        print(f"  zone {name:6s} brightest pixel {worst[name][0]:3d} / 255 (frame {worst[name][1]}) — {'clean' if not bad[name] else f'{len(bad[name])} frames with type in it: ' + str(bad[name][:40])}")
        fail |= bool(bad[name])
    for name in ("top", "bottom", "left", "right"):
        r = runs(cut[name])
        print(f"  edge {name:6s} {'no type at the edge' if not cut[name] else f'type touches the edge in {len(cut[name])} frames (longest run {r}): ' + str(cut[name][:30])}")
        fail |= r > 8
    os.remove(out)
    sys.exit(1 if fail else 0)


if __name__ == "__main__":
    main()
