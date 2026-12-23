"""Upscale the ten panels 4× (Real-ESRGAN x4plus-anime, CPU — it keeps flat colours and outlines crisp) and put every
pixel back on the three brand colours.

    python scripts/upscale.py [panel numbers]   ->  public/assets/storyboard/hd/panel_NN.png

Optional (the results are committed): pip install realesrgan-ncnn-py pillow numpy.  Without the package: Lanczos.
Every pixel is read as a mix of the storyboard's own black, white and blue and written again as the same mix of
#111111, #FFFFFF and #2455FF — edges stay smooth, the palette becomes exact.
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "public" / "assets" / "storyboard"
OUT = SRC / "hd"
OUT.mkdir(parents=True, exist_ok=True)
SRC_PAL = np.array([[7, 7, 7], [254, 254, 254], [2, 71, 251]], float)        # black, white, blue as painted
DST_PAL = np.array([[0x11, 0x11, 0x11], [255, 255, 255], [0x24, 0x55, 0xFF]], float)


def weights(img):
    """per pixel: how much black, white and blue (sums to 1, each 0–1)"""
    f = img.reshape(-1, 3).astype(float)
    A = np.vstack([SRC_PAL.T, np.ones(3)])                 # 4×3: colour equations + "sums to one"
    w = np.linalg.lstsq(A, np.hstack([f, np.ones((len(f), 1))]).T, rcond=None)[0].T
    w = np.clip(w, 0, 1)
    w /= w.sum(1, keepdims=True)
    # flat areas are exactly one colour
    w[w > 0.9] = 1
    w[w < 0.1] = 0
    w /= w.sum(1, keepdims=True)
    return w.reshape(img.shape[0], img.shape[1], 3)


def main():
    only = [int(x) for x in sys.argv[1:]] or range(1, 11)
    try:
        from realesrgan_ncnn_py import Realesrgan
        net = Realesrgan(gpuid=-1, model=3)
    except Exception as e:  # noqa
        print("Real-ESRGAN unavailable, using Lanczos:", e)
        net = None
    for n in only:
        im = Image.open(SRC / f"panel_{n:02d}.png").convert("RGB")
        big = net.process_pil(im) if net else im.resize((im.width * 4, im.height * 4), Image.LANCZOS)
        w = weights(np.asarray(big))
        np.save(OUT / f"panel_{n:02d}_w.npy", (w * 255).round().astype(np.uint8))
        Image.fromarray((w @ DST_PAL).round().astype(np.uint8)).save(OUT / f"panel_{n:02d}.png")
        print(f"panel_{n:02d}", big.size, flush=True)
    print("upscale done", flush=True)


if __name__ == "__main__":
    main()
