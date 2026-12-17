#!/usr/bin/env python3
"""Look at every frame of bad_at_work_final.mp4: is anything but black in the Instagram zones?

    python3 scripts/check_safe.py        (numpy, Pillow; ffmpeg comes with Remotion)

top 350 px and bottom 330 px must stay background (#080808); right of x 930 no type — checked in the type area
(y 1260–1590), where everything bright is type. Also reports the brightest thing found in each zone.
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
FF = (sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-linux-x64-gnu", "ffmpeg"))) + sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", "ffmpeg*"))) + [shutil.which("ffmpeg")])[0]


def main():
    with tempfile.TemporaryDirectory() as td:
        subprocess.run([FF, "-loglevel", "error", "-i", os.path.join(ROOT, "bad_at_work_final.mp4"), "-vf", "scale=540:960", "-c:v", "png", "-f", "image2", "-start_number", "0", os.path.join(td, "f%05d.png")], check=True)
        files = sorted(glob.glob(os.path.join(td, "f*.png")))
        zones = {"top": (slice(0, 175), slice(None)), "bottom": (slice(795, None), slice(None)), "right": (slice(632, 795), slice(468, None))}
        worst = {k: (0, -1) for k in zones}
        bad = {k: [] for k in zones}
        tl = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json"), encoding="utf-8"))["scenes"][2]
        cover = range(tl["cues"]["cover"], tl["to"])          # the crosses that close scene 3 cover the whole type area on purpose (graphics, not type)
        for i, p in enumerate(files):
            a = np.asarray(Image.open(p).convert("RGB"), dtype=np.int16).max(2)
            for name, (ys, xs) in zones.items():
                v = int(a[ys, xs].max())
                if v > worst[name][0]:
                    worst[name] = (v, i)
                if v > 60 and not (name == "right" and i in cover):
                    bad[name].append(i)
    print(f"{len(files)} frames checked")
    for name in zones:
        print(f"  {name:6s} brightest pixel {worst[name][0]:3d} / 255 (frame {worst[name][1]}) — {'clean' if not bad[name] else f'{len(bad[name])} frames with something in it: ' + str(bad[name][:14])}")
    if any(bad.values()):
        sys.exit(1)


if __name__ == "__main__":
    main()
