#!/usr/bin/env python3
"""Cut the parts of the scenes that move or light up on their own.

Run from ai-redesign/ after split_storyboard.py:   python scripts/make_layers.py   (numpy + Pillow + opencv)

The scenes stand on black, so a part is found by its brightness inside a rectangle. Writes into public/layers/
  icon_02_1…3.png    the three HUD icons above the taxi (route, dispatch, wheel)         + plate_02.png without them
  card_05_1…3.png    the three cards beside the laptop (organisation, process, model)    + plate_05.png
  mark_06.png, bubble_06_1…3.png   the question mark and the three thought bubbles      + plate_06.png
  erase_07.png       the notepad with the crossed-out chart rubbed out (laid over the scene by a moving mask)
  blank_07.png       the notepad before the highlighter: no lime, no new chart (taken off by a moving mask)
  char_08.png        the character of the last scene                                    + plate_08.png (arrow and skyline)
and src/data/layers.json: where each part sits (fractions of its scene).

The characters are never repainted: a part is the original pixels, and only what it uncovers is filled in.
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "layers")
load = lambda n: np.asarray(Image.open(os.path.join(ROOT, "public", "scenes", f"scene_{n:02d}.png")).convert("RGB")).astype(np.float32)
yellow = lambda a: np.clip(np.minimum(a[..., 0], a[..., 1]) - a[..., 2], 0, 255)
ell = lambda k: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (k, k))


def save_part(name, rgba, pad=8):
    ys, xs = np.where(rgba[..., 3] > 6)
    h, w = rgba.shape[:2]
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(w, xs.max() + pad + 1), max(0, ys.min() - pad), min(h, ys.max() + pad + 1)
    Image.fromarray(np.clip(rgba[y0:y1, x0:x1], 0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, f"{name}.png"))
    return {"file": f"layers/{name}.png", "x": round(x0 / w, 5), "y": round(y0 / h, 5), "w": round((x1 - x0) / w, 5), "h": round((y1 - y0) / h, 5)}


def fill(a, hole, k=4, soft=4.0):
    """the scene with the hole filled from its surroundings (at a fraction of the size: smooth)"""
    h, w = a.shape[:2]
    lo = cv2.inpaint(cv2.resize(a.astype(np.uint8), (w // k, h // k), interpolation=cv2.INTER_AREA), cv2.resize(hole, (w // k, h // k), interpolation=cv2.INTER_NEAREST), 5, cv2.INPAINT_TELEA)
    f = cv2.GaussianBlur(cv2.resize(lo, (w, h), interpolation=cv2.INTER_CUBIC).astype(np.float32), (0, 0), soft)
    s = np.clip(cv2.GaussianBlur(hole.astype(np.float32), (0, 0), soft) * 2, 0, 1)[..., None]
    return a * (1 - s) + f * s


def dark_fill(a, hole, soft=6.0):
    """on black: the hole takes the darkness around it (a wide average of the dark pixels outside it)"""
    okay = ((hole == 0) & (a.max(2) < 70)).astype(np.float32)
    back = cv2.GaussianBlur(a * okay[..., None], (0, 0), 70) / np.maximum(cv2.GaussianBlur(okay, (0, 0), 70), 1e-4)[..., None]
    s = np.clip(cv2.GaussianBlur(hole.astype(np.float32), (0, 0), soft) * 2, 0, 1)[..., None]
    return a * (1 - s) + back * s


def save_plate(n, img):
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(os.path.join(OUT, f"plate_{n:02d}.png"))
    return f"layers/plate_{n:02d}.png"


def bright_parts(n, rects, name, thr=34, glow=14, keep=9, lime=False):
    """one part for every rectangle (x0, y0, x1, y1): what is brighter in it than the black around it (lime: what
    is lime in it) — its `keep` largest pieces"""
    a = load(n)
    h, w = a.shape[:2]
    lum = cv2.GaussianBlur(yellow(a) * 1.6 if lime else a.max(2), (0, 0), 1.2)
    parts, hole = [], np.zeros((h, w), np.uint8)
    for k, (x0, y0, x1, y1) in enumerate(rects):
        box = np.zeros((h, w), np.float32)
        box[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)] = 1
        solid = (lum > thr).astype(np.uint8) * (box > 0)
        cnt, _ = cv2.findContours(solid.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        m = np.zeros((h, w), np.uint8)
        cv2.drawContours(m, sorted([c for c in cnt if cv2.contourArea(c) > 0.0004 * h * w], key=cv2.contourArea)[-keep:], -1, 1, -1)
        alpha = np.clip(cv2.GaussianBlur(cv2.dilate(m, ell(2 * glow + 1)).astype(np.float32), (0, 0), glow / 2.2), 0, 1) * np.clip((lum - 16) / (thr - 10), 0, 1) * cv2.GaussianBlur(box, (0, 0), 2)
        parts.append(save_part(f"{name}_{n:02d}_{k + 1}" if len(rects) > 1 else f"{name}_{n:02d}", np.dstack([a, alpha * 255])))
        hole |= cv2.dilate(m, ell(2 * glow + 31))
    return a, parts, hole


def main():
    os.makedirs(OUT, exist_ok=True)
    L = {}
    # scene 2 — the HUD icons
    a, parts, hole = bright_parts(2, [(0.06, 0.2, 0.41, 0.6), (0.42, 0.12, 0.72, 0.46), (0.72, 0.24, 0.98, 0.6)], "icon", keep=1)
    L["2"] = {"icons": parts, "plate": save_plate(2, dark_fill(a, hole))}
    # scene 5 — the cards
    a, parts, hole = bright_parts(5, [(0.55, 0.06, 0.97, 0.368), (0.44, 0.368, 0.97, 0.592), (0.585, 0.592, 0.97, 0.86)], "card", thr=60, keep=2)
    L["5"] = {"cards": parts, "plate": save_plate(5, dark_fill(a, hole))}
    # scene 6 — the question mark and the bubbles
    a, mark, hole1 = bright_parts(6, [(0.12, 0.04, 0.42, 0.42)], "mark", thr=40, glow=22, keep=2, lime=True)
    hole1[int(0.395 * a.shape[0]):] = 0                         # the head begins right under the mark
    _, parts, hole2 = bright_parts(6, [(0.455, 0.0, 1.0, 0.33), (0.5, 0.33, 1.0, 0.612), (0.5, 0.612, 1.0, 0.96)], "bubble", thr=70)
    L["6"] = {"mark": mark[0], "bubbles": parts, "plate": save_plate(6, dark_fill(a, hole1 | hole2))}
    # scene 7 — the notepad: rubbed out above, not yet written below
    a = load(7)
    h, w = a.shape[:2]
    P = lambda pts: (np.array(pts) * (w, h)).astype(np.int32)
    paper = cv2.GaussianBlur(a.max(2), (0, 0), 25)
    ink = ((a.max(2) < paper - 60)).astype(np.uint8)
    old = np.zeros((h, w), np.uint8)
    cv2.fillPoly(old, [P([(0.08, 0.24), (0.6, 0.14), (0.66, 0.5), (0.55, 0.6), (0.14, 0.56)])], 1)
    hole = cv2.dilate(ink & old, ell(13))
    erased = fill(a, hole, k=3, soft=2.5)
    L["7"] = {"erase": save_part("erase_07", np.dstack([erased, np.clip(cv2.GaussianBlur(cv2.dilate(hole, ell(21)).astype(np.float32), (0, 0), 6) * 1.4, 0, 1) * 255]))}
    new = np.zeros((h, w), np.uint8)
    cv2.fillPoly(new, [P([(0.16, 0.58), (0.4, 0.53), (0.4, 0.455), (0.56, 0.455), (0.6, 0.47), (0.9, 0.56), (0.92, 0.88), (0.3, 0.97), (0.16, 0.86)])], 1)      # with the little arrow
    tip = np.zeros((h, w), np.uint8)
    cv2.fillPoly(tip, [P([(0.6, 0.0), (1.0, 0.0), (1.0, 0.62), (0.72, 0.6), (0.6, 0.5)])], 1)       # the hand and the pen stay
    hole = cv2.dilate((((yellow(a) > 30) | (ink > 0)) & (new > 0) & (tip == 0)).astype(np.uint8), ell(15))
    hole[tip > 0] = 0
    okay = ((hole == 0) & (tip == 0) & (a.max(2) > 150) & (yellow(a) < 30)).astype(np.float32)                  # plain paper nearby
    sheet = cv2.GaussianBlur(a * okay[..., None], (0, 0), 110) / np.maximum(cv2.GaussianBlur(okay, (0, 0), 110), 1e-5)[..., None]
    s_ = np.clip(cv2.GaussianBlur(hole.astype(np.float32), (0, 0), 7) * 2, 0, 1)[..., None]
    blank = a * (1 - s_) + sheet * s_
    L["7"]["blank"] = save_part("blank_07", np.dstack([blank, np.clip(cv2.GaussianBlur(cv2.dilate(hole, ell(17)).astype(np.float32), (0, 0), 5) * 1.5, 0, 1) * 255]))
    # scene 8 — the character in front of the arrow and the skyline
    a = load(8)
    h, w = a.shape[:2]
    grey = cv2.GaussianBlur(a, (0, 0), 1.5)
    body = ((grey.min(2) > 58) & (yellow(grey) < 70)).astype(np.uint8)            # white and its shadows, not the lime behind it
    body[:, : int(0.1 * w)] = 0
    body[:, int(0.74 * w):] = 0
    body = cv2.morphologyEx(cv2.morphologyEx(body, cv2.MORPH_OPEN, ell(9)), cv2.MORPH_CLOSE, ell(31))
    cnt, _ = cv2.findContours(body, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    m = np.zeros((h, w), np.uint8)
    cv2.drawContours(m, [max(cnt, key=cv2.contourArea)], -1, 1, -1)
    alpha = np.clip((cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2.0) - 0.35) / 0.4, 0, 1)
    L["8"] = {"char": save_part("char_08", np.dstack([a, alpha * 255])), "plate": save_plate(8, fill(a, cv2.dilate(m, ell(23)), k=4, soft=5))}
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(L, f, ensure_ascii=False, indent=1)
        f.write("\n")
    print({k: list(v) for k, v in L.items()})


if __name__ == "__main__":
    main()
