#!/usr/bin/env python3
"""Take the moving parts out of the eight scenes so the film can animate them without redrawing a character.

Run from maker-vs-player/ after split_storyboard.py:   python scripts/make_layers.py   (numpy + Pillow + opencv)

For every scene it writes into public/layers/
  plate_NN.png     the scene without its moving parts (what is behind them is filled in from the surroundings)
  <part>_NN.png    the part alone, transparent around it: flame, glow (the light the flame throws on stones and
                   floor), smoke, the two question marks, the light bulb, the worry lines
and src/data/layers.json: where each part sits in its scene (fractions of the scene) and where a flame stands.

Laid over its plate, every part gives the original picture back exactly — nothing is repainted or stretched.
"""
import json
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UP = 3
OUT = os.path.join(ROOT, "public", "layers")


def load(n):
    small = np.asarray(Image.open(os.path.join(ROOT, "scenes", f"scene_{n:02d}.png")).convert("RGB")).astype(np.float32)
    big = np.asarray(Image.open(os.path.join(ROOT, "public", "scenes", f"scene_{n:02d}.png")).convert("RGB")).astype(np.float32)
    return small, big


def yellow(a):
    return np.clip(np.minimum(a[..., 0], a[..., 1]) - a[..., 2], 0, 255)


def rect_mask(shape, r):
    h, w = shape[:2]
    m = np.zeros((h, w), bool)
    r = [min(1.0, max(0.0, v)) for v in r]
    m[int(r[1] * h):int(r[3] * h), int(r[0] * w):int(r[2] * w)] = True
    return m


def grow(m, px):
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * px + 1, 2 * px + 1))
    return cv2.dilate(m.astype(np.uint8), k) > 0


def soft(m, px):
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), px)


def up(a):
    h, w = a.shape[:2]
    return cv2.resize(a, (w * UP, h * UP), interpolation=cv2.INTER_CUBIC)


def fill(small, mask, radius=6):
    """what is behind `mask`, guessed from around it"""
    return cv2.inpaint(np.clip(small, 0, 255).astype(np.uint8), mask.astype(np.uint8) * 255, radius, cv2.INPAINT_TELEA).astype(np.float32)


def unmix(img, plate, t=26.0):
    """the layer that, laid over `plate`, gives `img`: alpha from how far the two are apart"""
    d = np.abs(img - plate).max(2)
    a = np.clip(d / t, 0, 1)
    a = np.where(a < 0.06, 0, a)
    c = plate + (img - plate) / np.maximum(a, 1e-3)[..., None]
    return np.dstack([np.clip(c, 0, 255), a * 255])


def save_part(name, rgba, pad=8):
    """crop to what is visible; returns the box as fractions of the scene"""
    a = rgba[..., 3] > 6
    if not a.any():
        raise SystemExit(f"{name}: nothing found")
    ys, xs = np.where(a)
    h, w = a.shape
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(w, xs.max() + pad + 1), max(0, ys.min() - pad), min(h, ys.max() + pad + 1)
    Image.fromarray(np.clip(rgba[y0:y1, x0:x1], 0, 255).astype(np.uint8), "RGBA").save(os.path.join(OUT, f"{name}.png"))
    return {"file": f"layers/{name}.png", "x": round(x0 / w, 5), "y": round(y0 / h, 5), "w": round((x1 - x0) / w, 5), "h": round((y1 - y0) / h, 5)}


def components(mask, keep):
    """the connected parts of `mask` whose centre lies in the rectangle `keep`"""
    n, lab, st, cen = cv2.connectedComponentsWithStats(mask.astype(np.uint8), 8)
    h, w = mask.shape
    out = np.zeros_like(mask)
    big, area = 0, 0
    for i in range(1, n):
        cx, cy = cen[i][0] / w, cen[i][1] / h
        if keep[0] <= cx <= keep[2] and keep[1] <= cy <= keep[3] and st[i, cv2.CC_STAT_AREA] >= 3:
            out |= lab == i
            if st[i, cv2.CC_STAT_AREA] > area:
                big, area = i, st[i, cv2.CC_STAT_AREA]
    return out, (lab == big)


def unlight(a, weight):
    """take the yellow light of a fire off what it shines on; things that are yellow themselves (stick, bucket) stay"""
    y = yellow(a)
    amount = weight * np.clip((165 - y) / 45, 0, 1)            # light is pale yellow, objects are saturated
    out = a.copy()
    out[..., :2] *= (1 - 0.12 * amount * np.clip(y / 110, 0, 1))[..., None]
    target = np.minimum(out[..., 0], out[..., 1]) - 1
    out[..., 2] = a[..., 2] + 0.92 * amount * np.maximum(target - a[..., 2], 0)
    return out


def fire(n, small, big, keep, layers):
    """flame (the yellow body and its sparks), glow (its light on what is around), and the plate without both"""
    h, w = small.shape[:2]
    y = yellow(small)
    body, main = components((y > 80) & rect_mask(small.shape, keep), keep)
    core = np.zeros_like(main)                                # the white-hot heart between the flame's feet
    for r in np.where(main.any(1))[0]:
        xs = np.where(main[r])[0]
        core[r, xs.min():xs.max() + 1] = True
    body |= core
    hole = grow(body, 3)
    p0 = fill(small, hole, 7)                                 # the scene without the flame, still lit by it
    ys, xs = np.where(main)
    cx, cy = xs.mean(), ys.max() - 0.25 * (ys.max() - ys.min())
    gx, gy = np.meshgrid(np.arange(w), np.arange(h))
    reach = 0.42 * w + 0.55 * (xs.max() - xs.min())            # how far the light is taken out, fading with distance
    lit = np.clip(1.25 * np.exp(-(((gx - cx) / reach) ** 2 + ((gy - cy) / (reach * 1.15)) ** 2) * 1.6), 0, 1).astype(np.float32)
    m3 = np.clip(up(soft(hole, 1.2)) * 1.6, 0, 1)[..., None]
    P0 = big * (1 - m3) + up(p0) * m3
    P1 = unlight(P0, np.clip(up(lit), 0, 1))
    flame = np.dstack([big, np.clip(up(soft(body, 0.8)) * 1.5 - 0.15, 0, 1) * 255])
    flame[..., 3] = np.where(up(grow(body, 2).astype(np.float32)) > 0.5, flame[..., 3], 0)
    glow = unmix(P0, P1, 40.0)
    base = [round(float(xs.mean()) / w, 4), round(float(ys.max()) / h, 4)]
    layers["flame"] = {**save_part(f"flame_{n:02d}", flame), "base": base, "top": round(float(ys.min()) / h, 4)}
    layers["glow"] = save_part(f"glow_{n:02d}", glow)
    return P1


def haze(n, plate, keep, layers, name="smoke", t=1.6):
    """grey smoke on the plain backdrop: the backdrop behind it comes from the plain pixels around it"""
    h, w = plate.shape[:2]
    s = cv2.resize(plate, (w // UP, h // UP), interpolation=cv2.INTER_AREA)
    rs = rect_mask(s.shape, keep)
    lum = s.mean(2)
    sat = s.max(2) - s.min(2)
    ring = grow(rs, 26) & ~rs & (sat < 22) & (lum > 205) & (lum < 240)        # plain backdrop next to the smoke
    wgt = ring.astype(np.float32)
    sig = 22
    num = cv2.GaussianBlur(s * wgt[..., None], (0, 0), sig)
    den = cv2.GaussianBlur(wgt, (0, 0), sig)
    for _ in range(4):                                         # carry the backdrop into the middle of the smoke
        got = den > 1e-3
        est = num / np.maximum(den, 1e-6)[..., None]
        wgt = np.where(rs & got & (wgt == 0), 0.35, wgt).astype(np.float32)
        s2 = np.where((rs & got)[..., None], est, s)
        num = cv2.GaussianBlur(s2 * wgt[..., None], (0, 0), sig)
        den = cv2.GaussianBlur(wgt, (0, 0), sig)
    back = up(cv2.GaussianBlur(num / np.maximum(den, 1e-6)[..., None], (0, 0), 6))
    dark = cv2.GaussianBlur(back.mean(2) - plate.mean(2), (0, 0), 2.0)
    wgt3 = np.clip((dark - t) / 5.0, 0, 1) * np.clip(up(soft(rs, 5)) * 1.3, 0, 1)
    wgt3 = wgt3 * wgt3 * (3 - 2 * wgt3)
    out = plate + (back - plate) * wgt3[..., None]
    part = unmix(plate, out, 22.0)
    layers[name] = save_part(f"{name}_{n:02d}", part)
    return out


def main():
    os.makedirs(OUT, exist_ok=True)
    data = {}
    # where to look, as fractions of each scene (x0, y0, x1, y1)
    FIRE = {3: (0.60, 0.40, 1.0, 0.90), 4: (0.34, 0.03, 0.74, 0.90), 5: (0.58, 0.38, 1.0, 0.90), 6: (0.62, 0.45, 1.0, 0.90), 7: (0.66, 0.60, 0.95, 0.90), 8: (0.02, 0.42, 0.36, 0.90)}
    SMOKE = {6: (0.64, 0.14, 1.0, 0.60), 7: (0.62, 0.10, 0.98, 0.72), 8: (0.0, 0.12, 0.36, 0.64)}
    for n in range(1, 9):
        small, big = load(n)
        L = {}
        plate = big.copy()
        if n == 1:                                             # the two question marks
            y = yellow(small)
            for name, keep in (("q1", (0.15, 0.10, 0.38, 0.38)), ("q2", (0.60, 0.05, 0.88, 0.40))):
                m, _ = components(y > 45, keep)
                hole = grow(m, 5)
                p = fill(small, hole, 8)
                m3 = np.clip(up(soft(hole, 1.5)) * 1.6, 0, 1)[..., None]
                new = plate * (1 - m3) + up(p) * m3
                L[name] = save_part(f"{name}_{n:02d}", unmix(plate, new, 30.0))
                plate = new
        if n == 2:                                             # the white divider, then the light bulb
            h, w = small.shape[:2]
            white = (small.min(2) > 238) & rect_mask(small.shape, (0.28, 0.0, 0.72, 1.0))
            xs_top = np.where(white[2])[0]
            xs_bot = np.where(white[h - 3])[0]
            line = np.zeros((h, w), np.uint8)
            cv2.line(line, (int(xs_top.mean()), 0), (int(xs_bot.mean()), h - 1), 1, 9)
            hole = (line > 0)
            p = fill(small, hole, 5)
            m3 = np.clip(up(soft(hole, 1.0)) * 1.6, 0, 1)[..., None]
            plate = plate * (1 - m3) + up(p) * m3
            small = p
            L["divider"] = {"top": round(float(xs_top.mean()) / w, 4), "bottom": round(float(xs_bot.mean()) / w, 4)}
            y = yellow(small)
            m, _ = components(y > 28, (0.12, 0.02, 0.52, 0.34))
            base = np.zeros((h, w), np.uint8)                  # the bulb's socket is not yellow
            cv2.ellipse(base, (int(0.326 * w), int(0.325 * h)), (int(0.05 * w), int(0.052 * h)), 0, 0, 360, 1, -1)
            hole = grow(m | (base > 0), 4)
            p = fill(small, hole, 8)
            m3 = np.clip(up(soft(hole, 1.5)) * 1.6, 0, 1)[..., None]
            new = plate * (1 - m3) + up(p) * m3
            gx, gy = np.meshgrid(np.arange(w * UP), np.arange(h * UP))
            halo = np.clip(1.25 * np.exp(-(((gx / UP - 0.325 * w) / (0.27 * w)) ** 2 + ((gy / UP - 0.2 * h) / (0.27 * w)) ** 2) * 1.6), 0, 1).astype(np.float32)
            new = unlight(new, halo)                           # the bulb's halo goes with the bulb
            L["bulb"] = save_part(f"bulb_{n:02d}", unmix(plate, new, 30.0))
            plate = new
        if n == 6:                                             # the worry lines over the head
            dark = (small.mean(2) < 150) & rect_mask(small.shape, (0.30, 0.05, 0.54, 0.25))
            hole = grow(dark, 3)
            p = fill(small, hole, 6)
            m3 = np.clip(up(soft(hole, 1.2)) * 1.6, 0, 1)[..., None]
            new = plate * (1 - m3) + up(p) * m3
            L["worry"] = save_part(f"worry_{n:02d}", unmix(plate, new, 30.0))
            plate = new
            small = p
        if n in FIRE:
            plate = fire(n, small, plate, FIRE[n], L)
        if n in SMOKE:                                         # after the fire: a flame is darker than the backdrop too
            plate = haze(n, plate, SMOKE[n], L)
        Image.fromarray(np.clip(plate, 0, 255).astype(np.uint8)).save(os.path.join(OUT, f"plate_{n:02d}.png"))
        data[str(n)] = L
        print(f"scene {n}: " + ", ".join(L.keys()))
    Image.new("RGBA", (8, 8), (0, 0, 0, 0)).save(os.path.join(OUT, "blank.png"))     # a stage without a picture (for drawn lines)
    with open(os.path.join(ROOT, "src", "data", "layers.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write("\n")


if __name__ == "__main__":
    main()
