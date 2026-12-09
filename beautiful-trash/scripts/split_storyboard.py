#!/usr/bin/env python3
"""Split storyboard.png (2 × 4 panels separated by thin white lines) into eight scenes.

Run from beautiful-trash/:   python scripts/split_storyboard.py        (Python 3 + numpy + Pillow + opencv-python)

The panels are found in the pixels: the separators are the columns / rows of the sheet that are white from edge to edge
(one vertical, three horizontal). Each scene is cut between them, two more pixels are taken off on the separator
sides (their soft edge). Nothing is stretched, nothing is redrawn.

Writes  scenes/scene_01.png … scene_08.png      the scenes as cut from the sheet
        public/scenes/scene_NN.jpg              working copy for the film: 2× larger (Lanczos) and a little crisper — 1:1 on the 1080 px wide screen
        public/scenes/scene_NN_bg.jpg           (cut-outs with "plate": true) the picture without the figure, for parallax
        public/scenes/scene_NN_fg.png           (scenes listed in scripts/cutouts.json) the main figure cut out with a soft edge — lets the
                                                film put typography between background and figure
        src/data/scenes.json                    sizes, proportions, which scenes have a cut-out
"""
import json
import os

import cv2
import numpy as np
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "storyboard.png")
ROWS, COLS, UP = 4, 2, 2
# cut-outs: scene → (rectangle that surely contains the figure, in 0–1 of the scene; extra "surely background" boxes)
FG = json.load(open(os.path.join(ROOT, "scripts", "cutouts.json"))) if os.path.exists(os.path.join(ROOT, "scripts", "cutouts.json")) else {}


def runs(profile, thr=0.8):
    out = []
    for i in np.where(profile > thr)[0]:
        if out and i - out[-1][1] <= 1:
            out[-1][1] = int(i)
        else:
            out.append([int(i), int(i)])
    return out


def cutout(big, spec):
    """GrabCut on the enlarged scene. spec: {"rect": [x0,y0,x1,y1], "fg": [[x0,y0,x1,y1]…], "bg": […], "lum": minimum brightness counted as figure,
    "black": brightness below which a pixel is black background (0 = keep everything), "blackAbove": only above this line (0–1)}"""
    a = np.asarray(big)[:, :, ::-1].copy()
    h, w = a.shape[:2]
    mask = np.full((h, w), cv2.GC_BGD, np.uint8)
    x0, y0, x1, y1 = [int(v * s) for v, s in zip(spec["rect"], (w, h, w, h))]
    mask[y0:y1, x0:x1] = cv2.GC_PR_BGD
    lum = a.mean(2)
    if "lum" in spec:
        m = np.zeros((h, w), bool)
        m[y0:y1, x0:x1] = lum[y0:y1, x0:x1] > spec["lum"]
        mask[m] = cv2.GC_PR_FGD
    else:
        mask[y0:y1, x0:x1] = cv2.GC_PR_FGD
    for bx in spec.get("fg", []):
        mask[int(bx[1] * h):int(bx[3] * h), int(bx[0] * w):int(bx[2] * w)] = cv2.GC_FGD
    for bx in spec.get("bg", []):
        mask[int(bx[1] * h):int(bx[3] * h), int(bx[0] * w):int(bx[2] * w)] = cv2.GC_BGD
    cv2.grabCut(a, mask, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
    m = ((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD)).astype(np.uint8)
    # GrabCut takes black background along with a black suit. Black that is connected to the outside of the figure
    # (or to the top / side edges of the picture) is background: take it out again.
    dark = (lum < spec.get("black", 17)).astype(np.uint8)
    nd, labd = cv2.connectedComponents(dark)
    outside = cv2.dilate(1 - m, np.ones((3, 3), np.uint8))
    edge = np.zeros_like(m)
    edge[0, :] = edge[:, 0] = edge[:, -1] = 1
    drop = np.unique(labd[((outside == 1) | (edge == 1)) & (dark == 1)])
    gone = np.isin(labd, drop[drop > 0]) & (dark == 1)
    gone[int(spec.get("blackAbove", 1.0) * h):] = False       # below this line the black belongs to the suit
    m[gone] = 0
    for bx in spec.get("fg", []):
        m[int(bx[1] * h):int(bx[3] * h), int(bx[0] * w):int(bx[2] * w)] = 1
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    keep = np.zeros_like(m)
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] > 0.004 * w * h:
            keep[lab == i] = 1
    al = cv2.GaussianBlur(keep.astype(np.float32), (0, 0), 2.2)
    al = np.clip((al - 0.35) / 0.5, 0, 1)                    # pull the soft edge a little inwards: no halo of background
    rgba = np.dstack([np.asarray(big), (al * 255).astype(np.uint8)])
    return Image.fromarray(rgba, "RGBA"), float(keep.mean())


def main():
    sheet = Image.open(SRC).convert("RGB")
    lum = np.asarray(sheet).astype(float).mean(2)
    vs, hs = runs((lum > 200).mean(0)), runs((lum > 200).mean(1))
    if len(vs) != COLS - 1 or len(hs) != ROWS - 1:
        raise SystemExit(f"found {len(vs)} vertical and {len(hs)} horizontal separators instead of {COLS - 1} and {ROWS - 1}")
    W, H = sheet.size
    xs = [(0, vs[0][0] - 3)] + [(vs[i][1] + 3, vs[i + 1][0] - 3) for i in range(COLS - 2)] + [(vs[-1][1] + 3, W - 1)]
    ys = [(0, hs[0][0] - 3)] + [(hs[i][1] + 3, hs[i + 1][0] - 3) for i in range(ROWS - 2)] + [(hs[-1][1] + 3, H - 1)]
    os.makedirs(os.path.join(ROOT, "scenes"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "scenes"), exist_ok=True)
    scenes, n = [], 0
    for y0, y1 in ys:
        for x0, x1 in xs:
            n += 1
            cut = sheet.crop((x0, y0, x1 + 1, y1 + 1))
            w, h = cut.size
            name = f"scene_{n:02d}"
            cut.save(os.path.join(ROOT, "scenes", f"{name}.png"))
            big = cut.resize((w * UP, h * UP), Image.LANCZOS).filter(ImageFilter.UnsharpMask(radius=2.2, percent=85, threshold=2))
            big.save(os.path.join(ROOT, "public", "scenes", f"{name}.jpg"), quality=95, subsampling=0)
            fg = plate = None
            if str(n) in FG:
                img, share = cutout(big, FG[str(n)])
                img.save(os.path.join(ROOT, "public", "scenes", f"{name}_fg.png"), optimize=True)
                fg = f"scenes/{name}_fg.png"
                if FG[str(n)].get("plate"):                  # the same picture without the figure, for parallax
                    im = np.asarray(big)[:, :, ::-1].copy()
                    m = cv2.dilate((np.asarray(img)[:, :, 3] > 20).astype(np.uint8) * 255, np.ones((15, 15), np.uint8))
                    sm = cv2.inpaint(cv2.resize(im, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA), cv2.resize(m, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_NEAREST), 9, cv2.INPAINT_TELEA)
                    sm = cv2.GaussianBlur(cv2.resize(sm, (im.shape[1], im.shape[0]), interpolation=cv2.INTER_CUBIC), (0, 0), 6)
                    al = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), 5)[..., None]
                    cv2.imwrite(os.path.join(ROOT, "public", "scenes", f"{name}_bg.jpg"), (im * (1 - al) + sm * al).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 93])
                    plate = f"scenes/{name}_bg.jpg"
            scenes.append({"n": n, "file": f"scenes/{name}.jpg", "fg": fg, "plate": plate, "srcW": w, "srcH": h, "aspect": round(w / h, 4)})
            print(f"{name}  x {x0}–{x1}  y {y0}–{y1}  →  {w}x{h}  aspect {w / h:.3f}" + (f"  cut-out {share * 100:.0f}% of the picture" if fg else ""))
    with open(os.path.join(ROOT, "src", "data", "scenes.json"), "w", encoding="utf-8") as f:
        json.dump({"storyboard": "storyboard.png", "up": UP, "scenes": scenes}, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
