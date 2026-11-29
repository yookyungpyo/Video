"""결국, 사람 — the two layers for the parallax of scene 02 (public/plates/scene_02_fg.png, scene_02_bg.jpg).
Run from people-problem/ after `npm run split`:  python scripts/make_plates.py

The drawings are flat. For the pan across the faces, the back of the protagonist's head and his shoulders are lifted
off as a soft-edged foreground that slides a little against the camera (src/config/scenes.tsx, LOOK[2]). Under it,
the background plate has that region filled in from its surroundings (OpenCV inpainting), so that no second head
shows when the foreground slides. Nothing is redrawn: the fill is only ever seen as a thin dark sliver at the edge."""
import cv2
import numpy as np

img = cv2.imread("public/scenes/scene_02.jpg")
h, w = img.shape[:2]
px = lambda pts: np.array([[int(x * w), int(y * h)] for x, y in pts], np.int32)

# silhouette in picture coords: the head (hair included) and the shoulders down to the bottom edge
mask = np.zeros((h, w), np.uint8)
cv2.ellipse(mask, (int(0.53 * w), int(0.50 * h)), (int(0.285 * w), int(0.225 * h)), 0, 0, 360, 255, -1)
cv2.fillPoly(mask, [px([(0.36, 0.66), (0.70, 0.66), (0.80, 0.79), (1.0, 0.88), (1.0, 1.0), (0.0, 1.0), (0.0, 0.93), (0.24, 0.80)])], 255)
soft = cv2.GaussianBlur(mask, (0, 0), 9)
cv2.imwrite("public/plates/scene_02_fg.png", np.dstack([img, soft]), [cv2.IMWRITE_PNG_COMPRESSION, 9])

hole = cv2.dilate(mask, np.ones((19, 19), np.uint8))       # a little wider than the solid part of the soft edge
k = 4                                                       # fill at quarter size: faster, and the fill is soft anyway
small = cv2.resize(img, (w // k, h // k), interpolation=cv2.INTER_AREA)
fill = cv2.inpaint(small, cv2.resize(hole, (w // k, h // k), interpolation=cv2.INTER_NEAREST), 9, cv2.INPAINT_TELEA)
fill = cv2.GaussianBlur(cv2.resize(fill, (w, h), interpolation=cv2.INTER_CUBIC), (0, 0), 5)
fill = 0.3 * fill + 0.7 * np.array([24, 26, 28], np.float32)   # mostly the dark of the suits behind him: a sliver of it reads as shadow
a = (cv2.GaussianBlur(hole, (0, 0), 5).astype(np.float32) / 255)[..., None]
cv2.imwrite("public/plates/scene_02_bg.jpg", (img * (1 - a) + fill * a).astype(np.uint8), [cv2.IMWRITE_JPEG_QUALITY, 92])
print(f"public/plates/scene_02_fg.png, scene_02_bg.jpg  {w}×{h}")
