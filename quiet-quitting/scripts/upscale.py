"""Upscale the ten panels 4× (Real-ESRGAN x4plus, CPU) -> assets/scenes/hd/scene_NN.png

Optional: the upscaled pictures are committed, so this only has to be run again
when the storyboard changes.  Needs `pip install realesrgan-ncnn-py pillow`.
Without the package it falls back to Lanczos (softer).
"""
from pathlib import Path
import sys
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC, OUT = ROOT / "assets" / "scenes", ROOT / "assets" / "scenes" / "hd"
OUT.mkdir(parents=True, exist_ok=True)
only = [int(x) for x in sys.argv[1:]] or range(1, 11)
try:
    from realesrgan_ncnn_py import Realesrgan
    net = Realesrgan(gpuid=-1, model=4)
except Exception as e:  # noqa
    print("Real-ESRGAN unavailable, using Lanczos:", e)
    net = None
for n in only:
    im = Image.open(SRC / f"scene_{n:02d}.png").convert("RGB")
    big = net.process_pil(im) if net else im.resize((im.width * 4, im.height * 4), Image.LANCZOS)
    big.save(OUT / f"scene_{n:02d}.png")
    print(f"scene_{n:02d}", big.size, flush=True)
print("upscale done", flush=True)
