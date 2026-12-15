#!/usr/bin/env python3
"""Look at every frame of right_brain_final.mp4: is anything but background in the Instagram zones?

    python3 scripts/check_safe.py        (numpy, Pillow; ffmpeg comes with Remotion)

top 350 px and bottom 330 px: only background may be there (a smooth gradient). Type, labels and graphics have edges;
a smooth background has none — so the check looks for edges (differences between neighbouring pixels).
right of x 930: no type. The pictures themselves may reach the right edge, so there the check looks only at the type
area under the picture (y 1150–1590).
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


def main():
    with tempfile.TemporaryDirectory() as td:
        subprocess.run([FF, "-loglevel", "error", "-i", os.path.join(ROOT, "right_brain_final.mp4"), "-vf", "scale=540:960", "-c:v", "png", "-f", "image2", "-start_number", "0", os.path.join(td, "f%05d.png")], check=True)
        files = sorted(glob.glob(os.path.join(td, "f*.png")))
        worst = {"top": (0, -1), "bottom": (0, -1), "right": (0, -1)}
        bad = {"top": [], "bottom": [], "right": []}
        for i, p in enumerate(files):
            a = np.asarray(Image.open(p).convert("RGB"), dtype=np.int16)
            edge = lambda z: int(max(np.abs(np.diff(z, axis=1)).max(), np.abs(np.diff(z, axis=0)).max())) if z.size else 0
            for name, z in (("top", a[:175]), ("bottom", a[795:]), ("right", a[580:795, 468:])):
                e = edge(z)
                if e > worst[name][0]:
                    worst[name] = (e, i)
                if e > (40 if name == "right" else 14):    # the soft bubbles of the background drift through the right margin; type has hard edges
                    bad[name].append(i)
    print(f"{len(files)} frames checked")
    for name in ("top", "bottom", "right"):
        print(f"  {name:6s} strongest edge {worst[name][0]:3d} / 255 (frame {worst[name][1]}) — {'clean' if not bad[name] else f'{len(bad[name])} frames with something in it: ' + str(bad[name][:12])}")
    if any(bad.values()):
        sys.exit(1)


if __name__ == "__main__":
    main()
