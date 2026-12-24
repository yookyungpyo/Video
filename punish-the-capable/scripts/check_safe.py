#!/usr/bin/env python3
"""Instagram safe areas (CLAUDE.md): top 350 px and bottom 330 px background only, no type right of x 930.

1. The film is rendered once more with its captions alone, white on black (props {"only":"type"}), at half size, and
   every frame is checked: type must stay inside x 84-930, y 356-1590.
2. The finished film (output/punish-the-capable-final.mp4, or the preview) is checked as a whole: no ink at all
   - neither type nor drawing - in the top 350 px or the bottom 330 px of any frame.

    python scripts/check_safe.py [--browser-executable=/path/to/chrome-headless-shell]      (numpy, Pillow, ffmpeg)
"""
import glob, os, shutil, subprocess, sys, tempfile
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FF = shutil.which("ffmpeg") or (sorted(glob.glob(os.path.join(ROOT, "node_modules", "@remotion", "compositor-*", "ffmpeg*"))) or [None])[0]


def frames_of(path, td, scale=None):
    vf = ["-vf", f"scale={scale}"] if scale else []
    subprocess.run([FF, "-loglevel", "error", "-i", path, *vf, "-c:v", "png", "-f", "image2", "-start_number", "0", os.path.join(td, "f%05d.png")], check=True)
    return sorted(glob.glob(os.path.join(td, "f*.png")))


def main():
    fail = False
    out = os.path.join(ROOT, "output", ".type-only.mp4")
    subprocess.run(["npx", "remotion", "render", "src/index.ts", "PunishTheCapable", out, "--props", '{"only":"type","music":false,"sfx":false}', "--scale=0.5", "--muted", "--crf=18", "--log=error"] + sys.argv[1:], check=True, cwd=ROOT)
    with tempfile.TemporaryDirectory() as td:
        files = frames_of(out, td)
        box = [10 ** 6, 10 ** 6, 0, 0]; bad = {"top": [], "bottom": [], "left": [], "right": []}; seen = 0
        for i, p in enumerate(files):
            a = np.asarray(Image.open(p).convert("L"), dtype=np.int16)
            if a.max() > 60:
                seen += 1
                ys, xs = np.nonzero(a > 60)
                box = [min(box[0], xs.min() * 2), min(box[1], ys.min() * 2), max(box[2], xs.max() * 2 + 1), max(box[3], ys.max() * 2 + 1)]
            for name, z in (("top", a[:178]), ("bottom", a[795:]), ("left", a[:, :42]), ("right", a[:, 465:])):
                if int(z.max()) > 24: bad[name].append(i)
    os.remove(out)
    print(f"type: {len(files)} frames checked ({seen} with type on screen); it lies within x {box[0]}-{box[2]}, y {box[1]}-{box[3]}")
    for name in bad:
        print(f"  zone {name:6s} {'clean' if not bad[name] else str(len(bad[name])) + ' frames with type in it: ' + str(bad[name][:30])}")
        fail |= bool(bad[name])
    fail |= seen < len(files) * 0.9
    film = next((p for p in (os.path.join(ROOT, "output", "punish-the-capable-final.mp4"), os.path.join(ROOT, "output", "punish-the-capable-preview.mp4")) if os.path.exists(p)), None)
    if film:
        with tempfile.TemporaryDirectory() as td:
            files = frames_of(film, td, "540:960")
            top, bottom, dark = [], [], 255
            for i, p in enumerate(files):
                a = np.asarray(Image.open(p).convert("L"), dtype=np.int16)
                if a[:175].min() < 215: top.append(i)
                if a[797:].min() < 215: bottom.append(i)
                dark = min(dark, int(a[:175].min()), int(a[797:].min()))
        print(f"film ({os.path.basename(film)}): {len(files)} frames; darkest pixel in the two zones {dark} / 255 (white is 255)")
        print(f"  top 350 px     {'background only' if not top else str(len(top)) + ' frames with ink: ' + str(top[:30])}")
        print(f"  bottom 330 px  {'background only' if not bottom else str(len(bottom)) + ' frames with ink: ' + str(bottom[:30])}")
        fail |= bool(top) or bool(bottom)
    sys.exit(1 if fail else 0)


if __name__ == "__main__":
    main()
