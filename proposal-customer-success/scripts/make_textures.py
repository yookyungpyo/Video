"""보상이 정확하지 않으면 조직은 무너진다 — film grain plates (public/textures/grain-1..4.png). Run from reward-system/:  python scripts/make_textures.py
Coarse monochrome grain, generated here; the film cycles the four plates (and their mirror images) every two frames."""
import numpy as np
from PIL import Image, ImageFilter

W, H = 540, 960            # shown at 2×, so the grain is coarse
rng = np.random.default_rng(1990)
for i in range(1, 5):
    fine = rng.normal(0, 1, (H, W))
    coarse = np.asarray(Image.fromarray(np.uint8(np.clip(rng.normal(128, 50, (H // 2, W // 2)), 0, 255))).resize((W, H), Image.BICUBIC), dtype=float) / 50 - 2.56
    g = 0.75 * fine + 0.55 * coarse
    img = Image.fromarray(np.uint8(np.clip(128 + 36 * g, 0, 255))).filter(ImageFilter.GaussianBlur(0.45))
    img.save(f"public/textures/grain-{i}.png", optimize=True)
    print(f"public/textures/grain-{i}.png")
