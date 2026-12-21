#!/usr/bin/env python3
"""Cut the pictures into depth layers (2.5D) and prepare the crack maps.

    python scripts/make_layers.py [scene numbers]        (numpy, Pillow, opencv-python)

reads   assets/scenes/hd/scene_NN.png   (4× upscale; falls back to assets/scenes/scene_NN.png × 4, Lanczos)
writes  assets/scenes/hd/scene_NN.jpg                  the plate the film uses
        assets/scenes/layers/NN_bg.jpg                 the plate with the near subjects filled in from what is around them
        assets/scenes/layers/NN_<name>.webp            a near subject alone (the picture's own pixels, transparent elsewhere)
        assets/scenes/layers/NN_glow.webp / NN_dim.jpg the glowing cracks alone / the plate with the glow put out
        assets/scenes/layers/07_heal.jpg, 07_crack.webp  the foundation before it cracks / the crack as a light map
        assets/fx/grain.png                            film grain tile
        src/config/layers.json                         sizes (px) of every plate

Nothing is redrawn: every layer is made of the pixels of the storyboard panel itself.
"""
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SC = os.path.join(ROOT, "assets", "scenes")
HD = os.path.join(SC, "hd")
LY = os.path.join(SC, "layers")
os.makedirs(LY, exist_ok=True)


def load(n):
    p = os.path.join(HD, f"scene_{n:02d}.png")
    if os.path.exists(p):
        return np.asarray(Image.open(p).convert("RGB"))
    j = os.path.join(HD, f"scene_{n:02d}.jpg")
    if os.path.exists(j):
        return np.asarray(Image.open(j).convert("RGB"))
    im = Image.open(os.path.join(SC, f"scene_{n:02d}.png")).convert("RGB")
    return np.asarray(im.resize((im.width * 4, im.height * 4), Image.LANCZOS))


def jpg(a, path, q=93):
    Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(path, quality=q, subsampling=0)


def webp(rgb, alpha, path):
    Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(alpha, 0, 1) * 255]).round().astype(np.uint8), "RGBA").save(path, quality=92, method=4)


def box(shape, r):
    H, W = shape[:2]
    return int(r[0] * W), int(r[1] * H), int(r[2] * W), int(r[3] * H)


def grab(img, rect, sure=None, not_=(), iters=6, white=None):
    """GrabCut inside `rect` (fractions x0, y0, x1, y1). `sure`: rects that certainly belong to the subject,
    `not_`: rects that certainly do not. `white`: luminance above which a pale pixel in `sure` counts as subject."""
    s = 2
    small = cv2.resize(img, (img.shape[1] // s, img.shape[0] // s), interpolation=cv2.INTER_AREA)
    m = np.full(small.shape[:2], cv2.GC_BGD, np.uint8)
    x0, y0, x1, y1 = box(small.shape, rect)
    m[y0:y1, x0:x1] = cv2.GC_PR_FGD
    lum = small.astype(int).sum(2) / 3
    sat = small.max(2).astype(int) - small.min(2)
    for r in sure or ():
        a0, b0, a1, b1 = box(small.shape, r)
        if white is None:
            m[b0:b1, a0:a1] = cv2.GC_FGD
        else:
            sel = (lum[b0:b1, a0:a1] > white) & (sat[b0:b1, a0:a1] < 60)
            m[b0:b1, a0:a1][sel] = cv2.GC_FGD
    for r in not_:
        a0, b0, a1, b1 = box(small.shape, r)
        m[b0:b1, a0:a1] = cv2.GC_BGD
    bg, fg = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(small, m, None, bg, fg, iters, cv2.GC_INIT_WITH_MASK)
    a = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    a = cv2.morphologyEx(a, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    a = cv2.morphologyEx(a, cv2.MORPH_CLOSE, np.ones((13, 13), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(a)
    if n > 1:                                             # the subject is the largest piece (small islands are noise)
        keep = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 0.12 * st[1:, cv2.CC_STAT_AREA].max()]
        a = np.isin(lab, keep).astype(np.uint8)
    return cv2.resize(a, (img.shape[1], img.shape[0]), interpolation=cv2.INTER_LINEAR).astype(np.float64)


def feather(a, erode=2, sigma=2.2):
    if erode:
        a = cv2.erode(a, np.ones((2 * erode + 1, 2 * erode + 1), np.uint8))
    return np.clip(cv2.GaussianBlur(a, (0, 0), sigma), 0, 1)


def fill(img, hole, grow=14, radius=9, soften=5):
    """the plate with `hole` (0–1) filled from its surroundings"""
    H, W = img.shape[:2]
    big = cv2.dilate((hole > 0.05).astype(np.uint8), np.ones((2 * grow + 1, 2 * grow + 1), np.uint8))
    q = 4
    small = cv2.resize(img, (W // q, H // q), interpolation=cv2.INTER_AREA)
    msk = cv2.resize(big, (W // q, H // q), interpolation=cv2.INTER_NEAREST)
    inp = cv2.inpaint(small, msk * 255, radius, cv2.INPAINT_TELEA)
    inp = cv2.GaussianBlur(cv2.resize(inp, (W, H), interpolation=cv2.INTER_CUBIC).astype(np.float64), (0, 0), soften)
    k = cv2.GaussianBlur(big.astype(np.float64), (0, 0), 4)[..., None]
    return img * (1 - k) + inp * k


def cutouts(n, img, subjects):
    """subjects: {name: alpha}. Writes the layers and the filled plate."""
    union = np.zeros(img.shape[:2])
    for name, a in subjects.items():
        soft = feather(a)
        webp(img, soft, os.path.join(LY, f"{n:02d}_{name}.webp"))
        union = np.maximum(union, a)
    jpg(fill(img, union), os.path.join(LY, f"{n:02d}_bg.jpg"))
    return union


def scene2(img):
    f = img.astype(int)
    H, W = img.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    fx, fy = xx / W, yy / H
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    green = (g > r + 4) & (g > b + 18) | ((g > b + 30) & (r > b + 20) & (g > r - 25) & (g > 90))     # leaves, also the sun-lit yellow ones
    dark = (f.sum(2) < 150)                                                                        # branches and leaves in shadow
    zone = ((fx < 0.44) & (fy < 0.47) & (fx + fy * 0.5 < 0.52)) | ((fx < 0.40) & (fy > 0.60) & (fx < 0.40 - (0.74 - fy).clip(0) * 1.2))
    m = ((green | dark) & zone).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((31, 31), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    plant = cv2.GaussianBlur(m.astype(np.float64), (0, 0), 5)
    worker = grab(img, (0.30, 0.44, 0.76, 1.0), sure=[(0.40, 0.50, 0.62, 0.95)], not_=[(0.0, 0.0, 1.0, 0.44)], white=150)
    worker = worker * (1 - np.clip(plant * 1.5, 0, 1))
    return {"worker": worker, "plant": plant}


def scene3(img):
    left = grab(img, (0.0, 0.32, 0.25, 1.0), sure=[(0.02, 0.38, 0.17, 0.9)], white=110)
    right = grab(img, (0.70, 0.33, 1.0, 1.0), sure=[(0.78, 0.38, 0.97, 0.9)], white=110)
    return {"left": left, "right": right}


def desk(a, y):
    """the desk in front of the worker is as near as he is: everything under the line `y` joins his layer"""
    H = a.shape[0]
    a = a.copy()
    a[int(y * H):] = 1
    return a


def scene5(img):
    a = grab(img, (0.10, 0.17, 0.93, 0.87), sure=[(0.30, 0.22, 0.74, 0.80)], not_=[(0.0, 0.0, 0.19, 0.52), (0.77, 0.0, 1.0, 0.60), (0.0, 0.0, 1.0, 0.16)], white=175)
    return {"worker": desk(a, 0.835)}


def scene6(img):
    a = grab(img, (0.08, 0.18, 0.90, 0.86), sure=[(0.22, 0.24, 0.68, 0.80)], not_=[(0.0, 0.0, 0.20, 0.44), (0.74, 0.0, 1.0, 0.60), (0.0, 0.0, 1.0, 0.17)], white=175)
    return {"worker": desk(a, 0.815)}


def glow(n, img, y_min):
    """the red-hot cracks: `glow` = those pixels alone, `dim` = the plate with them cooled down"""
    f = img.astype(np.float64)
    H, W = img.shape[:2]
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    hot = np.clip((r - g * 0.9 - b * 0.1 - 42) / 45, 0, 1) * np.clip((r - 95) / 50, 0, 1)
    hot *= (np.mgrid[0:H, 0:W][0] / H > y_min)
    core = cv2.dilate(hot, np.ones((9, 9), np.uint8))
    a = np.clip(cv2.GaussianBlur(core, (0, 0), 7) * 1.6, 0, 1)
    lum = (0.3 * r + 0.59 * g + 0.11 * b)[..., None]
    hb = cv2.GaussianBlur(hot, (0, 0), 3)[..., None]
    cold = np.clip(lum * (0.34 - 0.24 * hb) * np.array([1.0, 0.9, 0.86]) + np.array([6, 5, 5]), 0, 255)   # dark, a little warm, like the rock around
    dim = f * (1 - a[..., None]) + cold * a[..., None]
    jpg(dim, os.path.join(LY, f"{n:02d}_dim.jpg"))
    webp(f, a, os.path.join(LY, f"{n:02d}_glow.webp"))
    # the light alone, for the bloom: black where nothing glows
    light = f * hot[..., None]
    jpg(cv2.GaussianBlur(light, (0, 0), 10) * 1.5, os.path.join(LY, f"{n:02d}_bloom.jpg"), 88)
    ys, xs = np.nonzero(hot > 0.5)
    print(f"  scene {n}: glow covers {100 * (a > 0.3).mean():.1f}% — centre ({xs.mean() / W:.2f}, {ys.mean() / H:.2f})")


def scene7(img):
    """the foundation: the crack is found (dark, thin, in the lit concrete), the concrete is healed under it"""
    f = img.astype(np.float64)
    H, W = img.shape[:2]
    yy, xx = np.mgrid[0:H, 0:W]
    fx, fy = xx / W, yy / H
    lum = f.sum(2) / 3
    local = cv2.GaussianBlur(lum, (0, 0), 26)
    zone = (fy > 0.485) & (fy < 0.765) & (fx > 0.27) & (fx < 0.92) & (local > 40)
    sm = cv2.GaussianBlur(lum, (0, 0), 2.5).astype(np.float32)
    hat_ = cv2.morphologyEx(sm, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (57, 57)))
    thin = (hat_ > 30) & (sm < 80) & zone
    m = cv2.morphologyEx(thin.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    keep = [i for i in range(1, n) if st[i, cv2.CC_STAT_AREA] > 500 and max(st[i, cv2.CC_STAT_WIDTH], st[i, cv2.CC_STAT_HEIGHT]) > 90]
    m = np.isin(lab, keep).astype(np.uint8)
    hole = cv2.dilate(m, np.ones((15, 15), np.uint8))
    healed = cv2.inpaint(img, hole * 255, 7, cv2.INPAINT_TELEA).astype(np.float64)
    # the filled strip is too smooth for concrete: give it the grain of the concrete next to it
    rng = np.random.default_rng(7)
    tex = cv2.GaussianBlur(rng.normal(0, 1, (H, W)), (0, 0), 1.6) * 16 + cv2.GaussianBlur(rng.normal(0, 1, (H, W)), (0, 0), 5) * 26
    k = cv2.GaussianBlur(hole.astype(np.float64), (0, 0), 3)[..., None]
    healed = healed + tex[..., None] * k * np.clip(local[..., None] / 150, 0, 0.8)
    jpg(f * (1 - k) + healed * k, os.path.join(LY, "07_heal.jpg"))
    line = cv2.GaussianBlur(m.astype(np.float64), (0, 0), 2.0)
    halo = cv2.GaussianBlur(m.astype(np.float64), (0, 0), 16) * 2.6
    a = np.clip(line * 1.3 + halo * 0.55, 0, 1)
    col = np.zeros((H, W, 3))
    col[..., 0] = 255
    col[..., 1] = 40 + 46 * np.clip(line * 1.5, 0, 1)            # red, a little orange in the core
    col[..., 2] = 40 + 14 * np.clip(line * 1.5, 0, 1)
    webp(col, a, os.path.join(LY, "07_crack.webp"))
    ys, xs = np.nonzero(m)
    print(f"  scene 7: crack {len(keep)} pieces, x {xs.min() / W:.2f}–{xs.max() / W:.2f}, y {ys.min() / H:.2f}–{ys.max() / H:.2f}")


def grain():
    os.makedirs(os.path.join(ROOT, "assets", "fx"), exist_ok=True)
    rng = np.random.default_rng(3)
    g = cv2.GaussianBlur(rng.normal(0, 1, (720, 720)), (0, 0), 0.75)
    g = np.clip(128 + g / g.std() * 30, 0, 255)
    Image.fromarray(g.astype(np.uint8), "L").save(os.path.join(ROOT, "assets", "fx", "grain.png"))


def main():
    only = [int(x) for x in sys.argv[1:]] or list(range(1, 11))
    sizes = {}
    lj = os.path.join(ROOT, "src", "config", "layers.json")
    if os.path.exists(lj):
        sizes = json.load(open(lj))
    for n in only:
        img = load(n)
        H, W = img.shape[:2]
        jpg(img, os.path.join(HD, f"scene_{n:02d}.jpg"))
        sizes[str(n)] = {"w": W, "h": H}
        print(f"scene {n}: {W}x{H}")
        cut = {2: scene2, 3: scene3, 5: scene5, 6: scene6}.get(n)
        if cut:
            subj = cut(img)
            cutouts(n, img, subj)
            for k_, a in subj.items():
                print(f"  {k_}: {100 * (a > 0.5).mean():.1f}% of the picture")
        if n == 7:
            scene7(img)
        if n in (8, 9, 10):
            glow(n, img, {8: 0.5, 9: 0.5, 10: 0.5}[n])
    grain()
    with open(lj, "w") as fjson:
        json.dump(dict(sorted(sizes.items(), key=lambda kv: int(kv[0]))), fjson, indent=1)
        fjson.write("\n")


if __name__ == "__main__":
    main()
