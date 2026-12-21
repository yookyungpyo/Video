#!/usr/bin/env python3
"""Is any type in the Instagram zones? The 3D line fills the whole screen, so the finished video cannot tell type from
picture. The film is therefore rendered once more with its type alone, white on black (--props='{"only":"type"}',
the 3D world is not drawn in that pass), at half size, and every frame of that is checked:

    top 350 px · bottom 330 px · right of x 930  →  must be black

    python3 scripts/check_safe.py [--browser-executable=/path/to/chrome-headless-shell]      (numpy, Pillow)

The pictures (monitors), the target, the hourglass and the scan line are placed inside y 356–1590 by their own
coordinates (src/Overlay.tsx); flashes, rings and the glow of the gates are light and are not type.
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
FF = (sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*-gnu", "ffmpeg"))) or [shutil.which("ffmpeg")])[0]


def main():
    out = os.path.join(ROOT, "output", "type-only.mp4")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    subprocess.run(["npx", "remotion", "render", "src/index.ts", "Bottleneck", out, "--props", '{"only":"type"}', "--scale=0.5", "--gl=swangle", "--muted", "--crf=20", "--log=error", "--concurrency=4"] + sys.argv[1:], check=True, cwd=ROOT)
    with tempfile.TemporaryDirectory() as td:
        subprocess.run([FF, "-loglevel", "error", "-i", out, "-c:v", "png", "-f", "image2", "-start_number", "0", os.path.join(td, "f%05d.png")], check=True)
        files = sorted(glob.glob(os.path.join(td, "f*.png")))
        worst = {"top": (0, -1), "bottom": (0, -1), "right": (0, -1)}
        bad = {"top": [], "bottom": [], "right": []}
        seen = 0
        for i, p in enumerate(files):
            a = np.asarray(Image.open(p).convert("L"), dtype=np.int16)
            if a.max() > 60:
                seen += 1
            for name, z in (("top", a[:175]), ("bottom", a[795:]), ("right", a[:, 465:])):
                m = int(z.max())
                if m > worst[name][0]:
                    worst[name] = (m, i)
                if m > 24:
                    bad[name].append(i)
    print(f"{len(files)} frames of type checked ({seen} with type on screen)")
    for name in ("top", "bottom", "right"):
        print(f"  {name:6s} brightest pixel {worst[name][0]:3d} / 255 (frame {worst[name][1]}) — {'clean' if not bad[name] else f'{len(bad[name])} frames with type in it: ' + str(bad[name][:40])}")
    os.remove(out)
    if any(bad.values()) or seen < len(files) // 2:
        sys.exit(1)


if __name__ == "__main__":
    main()
