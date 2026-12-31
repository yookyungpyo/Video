"""Which part of each storyboard panel is which thing (panel pixels: the grid of work/layers/NN.png; a panel is 290 × 492).
See scripts/vectorize.py for the keys. P(...) takes whole connected pieces of the drawing; a plain layer is cut along its polygon."""
import math
R = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
P = lambda name, poly, prio=5, **kw: {"name": name, "poly": poly, "prio": prio, "comp": True, **kw}
def CR(side, a, b, W=289, depth=5.0, th=6.6, n=14):
    """the piece of outline a panel edge cut off: a bulge from y = a to y = b just outside the left / right edge"""
    outer, inner = [], []
    for i in range(n + 1):
        t = i / n; y = a + (b - a) * t; g = depth * math.sin(math.pi * t)
        cx = 1.5 - g if side == "L" else W - 1.5 + g
        outer.append((cx - th / 2 if side == "L" else cx + th / 2, y)); inner.append((cx + th / 2 if side == "L" else cx - th / 2, y))
    return outer + inner[::-1]
def CF(side, a, b, W=289, depth=5.0, n=14):
    """the colour inside such a bulge"""
    mid = [((1.5 - depth * math.sin(math.pi * i / n)) if side == "L" else (W - 1.5 + depth * math.sin(math.pi * i / n)), a + (b - a) * i / n) for i in range(n + 1)]
    x = 4 if side == "L" else W - 4
    return [(x, a)] + mid + [(x, b)]
MARGIN = {"left": 10, "right": 10, "white": True}
LAYERS = {}

LAYERS["01"] = {"default": "rest", "open": ["bottom", "left", "right"], "layers": [
    P("man", R(0, 60, 290, 495), 2),
    P("spark", R(215, 45, 288, 140), 8, body=None),
    P("ticks", R(8, 8, 132, 108), 8, body=None),
    P("browL", R(80, 126, 170, 160), 9, body=None),
]}
LAYERS["02"] = {"default": "rest", "open": ["bottom", "left", "right"], "layers": [
    P("man", R(0, 90, 290, 372), 2),
    P("paper", R(12, 368, 282, 472), 6),
    P("ticks", R(195, 52, 258, 112), 8, body=None),
    P("eyeL", R(98, 197, 133, 219), 9, body=None), P("eyeR", R(167, 189, 195, 209), 9, body=None),
]}
LAYERS["03"] = {"default": "rest", "open": ["bottom", "left", "right"], "bleed": MARGIN, "layers": [
    P("bubble", R(0, 0, 290, 272), 3, open=[], fillk=[CR("L", 84, 135, 288), CR("L", 148, 194, 288), CR("R", 70, 120, 288), CR("R", 142, 196, 288)]),
    P("swirl", R(30, 34, 272, 222), 6, body=None),
    P("plane", [(75, 68), (218, 62), (218, 162), (95, 162)], 8, only="black"),
    P("man", R(0, 262, 290, 495), 2),
    P("ticks", R(184, 278, 252, 336), 9, body=None),
]}
LAYERS["04"] = {"default": "rest", "open": ["bottom", "left", "right"], "layers": [
    P("man", R(0, 262, 290, 495), 2),
    P("ticks", R(196, 282, 272, 342), 9, body=None),
    P("dot", R(26, 252, 50, 278), 9, body=None),                 # a tail circle of the storyboard's bubble: not drawn
]}
LAYERS["05"] = {"default": "rest", "open": ["bottom", "left", "right"], "bleed": MARGIN, "cuts": [((30, 242), (59, 241)), ((59, 232), (59, 241)), ((143, 238), (143, 252)), ((216, 224), (216, 252))], "layers": [
    P("man", [(0, 239), (143, 239), (143, 252.5), (216, 262), (216, 285), (290, 285), (290, 495), (0, 495)], 2),
    P("bubble", [(0, 0), (290, 0), (290, 280), (216, 280), (216, 234), (44, 234), (44, 250), (0, 250)], 3, open=[], closed=[[(36, 231), (46, 240), (216, 241), (228, 236)]],
      fillk=[CR("L", 114, 172), CR("L", 182, 212), CR("R", 69, 124), CR("R", 132, 172)]),
    P("splash", R(8, 40, 285, 234), 6, body=None, only="blue"),
    P("plane", R(96, 26, 214, 202), 8, only="black"),
    P("ticks", R(238, 362, 290, 442), 9, body=None),
]}
LAYERS["06"] = {"default": "rest", "bleed": MARGIN, "layers": [
    P("man", [(0, 105), (160, 105), (160, 170), (192, 170), (192, 232), (160, 232), (160, 495), (0, 495)], 3,
      fillk=[CR("L", 276, 319, 290, 4.0), CR("L", 462, 479, 290, 2.0, 3.6)], fillb=CF("L", 279, 316, 290, 4.0)),
    P("second", [(160, 60), (290, 60), (290, 495), (160, 495), (160, 232), (192, 232), (192, 170), (160, 170)], 2),
    P("ticks", R(100, 52, 172, 122), 9, body=None),
]}
LAYERS["07"] = {"default": "rest", "bleed": MARGIN, "layers": [
    P("plane", R(178, 5, 290, 72), 8, only="black"),
    P("man", R(0, 232, 172, 495), 3, open=["bottom"], fillk=[CR("L", 390, 413, 289, 3.0)], fillb=CF("L", 392, 411, 289, 3.0)),
    P("second", R(172, 222, 290, 495), 2, open=["bottom"], noblue=True),
    P("ticksA", R(24, 232, 72, 278), 9, body=None), P("ticksB", R(104, 322, 152, 368), 9, body=None),
]}
LAYERS["08"] = {"default": "set", "layers": [
    {"name": "set", "body": "holes"},
]}
LAYERS["09"] = {"default": "hands", "open": ["top", "left", "right"], "layers": [
    {"name": "hands", "body": "holes"},
    P("ticks", R(0, 255, 50, 360), 9, body=None),
]}
LAYERS["10"] = {"default": "rest", "open": ["bottom"], "bleed": MARGIN, "layers": [
    P("man", [(52, 228), (140, 214), (168, 252), (196, 214), (252, 208), (288, 262), (232, 302), (192, 322), (236, 418), (290, 438), (290, 495), (0, 495), (0, 452), (28, 330), (38, 272)], 3, open=["bottom"], blue_inside=True),
    P("plane", [(98, 0), (290, 0), (290, 162), (216, 184), (118, 212)], 4, fillk=[(284.5, 2.5), (294, 8), (284.5, 13.8)], noblue=True),
]}
