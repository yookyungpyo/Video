"""The paper grain of the film (public/paper.png): soft noise with a fixed seed, laid over the picture at about 3 %."""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

rng = np.random.default_rng(7)
fine = ndi.gaussian_filter(rng.standard_normal((1920, 1080)), 0.7)
fibre = ndi.gaussian_filter(rng.standard_normal((1920, 1080)), (1.2, 5))
n = fine / fine.std() * 0.7 + fibre / fibre.std() * 0.5
alpha = np.clip(0.028 + 0.012 * n, 0, 0.06)                       # how much each point darkens
rgba = np.zeros((1920, 1080, 4), np.uint8); rgba[..., :3] = (88, 78, 60); rgba[..., 3] = (alpha * 255).astype(np.uint8)
out = Path(__file__).resolve().parent.parent / "public/paper.png"
Image.fromarray(rgba, "RGBA").save(out); print("→", out)
