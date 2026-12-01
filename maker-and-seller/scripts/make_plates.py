"""만드는 사람, 선택하게 만드는 사람 — foreground / background layers for the 2.5D scenes (public/plates/).
Run from maker-and-seller/ after `npm run split`:  python scripts/make_plates.py

The scenes are flat pictures. In three of them the main figures are lifted off as a soft-edged foreground
(scene_XX_fg.png) that moves a little differently from the rest when the camera moves. Under it, the background
plate (scene_XX_bg.jpg) has that region filled in from its surroundings (OpenCV inpainting), so no second copy of
the figure shows when the foreground slides. Nothing is redrawn: the fill is only ever seen as a thin sliver
beside the figure. The outlines below are rough on purpose — they follow the figures with some margin."""
import cv2
import numpy as np

# picture coords (0–1): ellipses (cx, cy, rx, ry) and polygons that together cover the foreground
SHAPES = {
    1: {"ellipses": [(0.265, 0.50, 0.125, 0.15)],                                   # the man looking at the question mark
        "polys": [[(0.06, 1.0), (0.09, 0.78), (0.17, 0.68), (0.30, 0.63), (0.40, 0.66), (0.44, 0.74), (0.50, 0.90), (0.51, 1.0)]]},
    5: {"ellipses": [(0.50, 0.38, 0.085, 0.10), (0.72, 0.21, 0.07, 0.10)],          # the two at the laptop, with their platform
        "polys": [[(0.34, 0.74), (0.37, 0.52), (0.44, 0.44), (0.58, 0.44), (0.63, 0.36), (0.66, 0.26), (0.78, 0.26), (0.86, 0.42), (0.84, 0.74), (0.90, 0.76), (0.92, 0.96), (0.10, 0.96), (0.11, 0.74)]]},
    11: {"ellipses": [(0.435, 0.14, 0.04, 0.075), (0.565, 0.145, 0.04, 0.075)],      # the two on the stage, with the stage
         "polys": [[(0.36, 0.20), (0.64, 0.20), (0.655, 0.46), (0.63, 0.76), (0.74, 0.78), (0.87, 0.90), (0.87, 1.0), (0.11, 1.0), (0.11, 0.90), (0.24, 0.78), (0.37, 0.76), (0.345, 0.46)]]},
}
for n, sh in SHAPES.items():
    img = cv2.imread(f"public/scenes/scene_{n:02d}.jpg")
    h, w = img.shape[:2]
    mask = np.zeros((h, w), np.uint8)
    for cx, cy, rx, ry in sh["ellipses"]:
        cv2.ellipse(mask, (int(cx * w), int(cy * h)), (int(rx * w), int(ry * h)), 0, 0, 360, 255, -1)
    for poly in sh["polys"]:
        cv2.fillPoly(mask, [np.array([[int(x * w), int(y * h)] for x, y in poly], np.int32)], 255)
    soft = cv2.GaussianBlur(mask, (0, 0), 9)
    cv2.imwrite(f"public/plates/scene_{n:02d}_fg.png", np.dstack([img, soft]), [cv2.IMWRITE_PNG_COMPRESSION, 9])
    hole = cv2.dilate(mask, np.ones((23, 23), np.uint8))
    k = 4                                                   # fill at quarter size: faster, and the fill is soft anyway
    small = cv2.resize(img, (w // k, h // k), interpolation=cv2.INTER_AREA)
    fill = cv2.inpaint(small, cv2.resize(hole, (w // k, h // k), interpolation=cv2.INTER_NEAREST), 9, cv2.INPAINT_TELEA)
    fill = cv2.GaussianBlur(cv2.resize(fill, (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 6)
    a = (cv2.GaussianBlur(hole, (0, 0), 5).astype(np.float32) / 255)[..., None]
    cv2.imwrite(f"public/plates/scene_{n:02d}_bg.jpg", (img * (1 - a) + fill * a).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(f"scene {n:02d}: public/plates/scene_{n:02d}_fg.png + _bg.jpg  {w}×{h}")
