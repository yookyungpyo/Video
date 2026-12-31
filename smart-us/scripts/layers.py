"""Which part of each storyboard panel is which thing (panel pixels: the grid of work/layers/NN.png; a panel is 290 × 492).
See scripts/vectorize.py for the keys. P(...) takes whole connected pieces of the drawing; a plain layer is cut along its polygon."""
import math
R = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
P = lambda name, poly, prio=5, **kw: {"name": name, "poly": poly, "prio": prio, "comp": True, **kw}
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
LAYERS["03"] = {"default": "rest", "open": ["bottom", "left", "right"], "layers": [
    P("bubble", R(0, 0, 290, 272), 3, open=["left", "right"]),
    P("swirl", R(30, 34, 272, 222), 6, body=None),
    P("plane", [(75, 68), (218, 62), (218, 162), (95, 162)], 8),
    P("man", R(0, 262, 290, 495), 2),
    P("ticks", R(184, 278, 252, 336), 9, body=None),
]}
LAYERS["04"] = {"default": "rest", "open": ["bottom", "left", "right"], "layers": [
    P("man", R(0, 262, 290, 495), 2),
    P("ticks", R(196, 282, 272, 342), 9, body=None),
]}
LAYERS["05"] = {"default": "rest", "open": ["bottom", "left", "right"], "cuts": [((44, 226), (44, 252)), ((216, 224), (216, 252))], "layers": [
    P("man", [(0, 234), (216, 234), (216, 285), (290, 285), (290, 495), (0, 495)], 2),
    P("ticks", R(238, 362, 290, 442), 9, body=None),
]}
LAYERS["06"] = {"default": "rest", "layers": [
    P("man", [(0, 105), (160, 105), (160, 170), (192, 170), (192, 232), (160, 232), (160, 495), (0, 495)], 3),
    P("second", [(160, 60), (290, 60), (290, 495), (160, 495), (160, 232), (192, 232), (192, 170), (160, 170)], 2),
    P("ticks", R(100, 52, 172, 122), 9, body=None),
]}
LAYERS["07"] = {"default": "rest", "layers": [
    P("plane", R(178, 5, 290, 72), 8),
    P("man", R(0, 232, 172, 495), 3),
    P("second", R(172, 222, 290, 495), 2, open=["bottom"]),
    P("ticksA", R(24, 232, 72, 278), 9, body=None), P("ticksB", R(104, 322, 152, 368), 9, body=None),
]}
LAYERS["08"] = {"default": "set", "layers": [
    {"name": "set", "body": "holes"},
]}
LAYERS["09"] = {"default": "hands", "open": ["top", "left", "right"], "layers": [
    {"name": "hands", "body": "holes"},
    P("ticks", R(0, 255, 50, 360), 9, body=None),
]}
LAYERS["10"] = {"default": "rest", "open": ["bottom"], "layers": [
    P("man", [(52, 228), (140, 214), (168, 252), (196, 214), (252, 208), (288, 262), (232, 302), (192, 322), (236, 418), (290, 438), (290, 495), (0, 495), (0, 452), (28, 330), (38, 272)], 3, open=["bottom"]),
    P("plane", [(98, 4), (290, 4), (290, 162), (216, 184), (118, 212)], 4),
]}
