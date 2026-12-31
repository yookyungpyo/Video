"""Layers and bones of the nine storyboard panels (panel pixels: the grid of work/trace/pNN.png; a panel is 349 × 467).

RIGS[panel] = {"default": layer that keeps what nobody claims, "soft": regions drawn in light grey,
  "layers": back-to-front list of {"name", "poly": polygon(s) that claim lines, "prio", "fill": white body under the lines,
  "bones": [(name, parent, pivot)], "fields": [{"bone", "a", "b": that bone's share ramps from 0 at a to 1 at b, "in": polygon}]}}
The blue line of every panel is traced on its own (layer "blue")."""
import math
R = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def C(cx, cy, r, n=28): return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]
RIGS = {}

RIGS["p01"] = {"default": "mat", "layers": [{"name": "mat"}]}

MAN2 = [(0, 150), (40, 150), (100, 185), (135, 150), (150, 132), (215, 132), (232, 180), (268, 168), (305, 105), (349, 100), (349, 140), (295, 200), (285, 262), (300, 340), (349, 375), (349, 467), (120, 467), (118, 400), (135, 330), (120, 270), (95, 228), (60, 215), (0, 192)]
RIGS["p02"] = {"default": "room", "layers": [
    {"name": "room"},
    {"name": "rays", "prio": 4, "poly": R(78, 45, 205, 100)},
    {"name": "curtL", "prio": 2, "poly": [(0, 0), (80, 0), (80, 135), (60, 280), (0, 280)]},
    {"name": "curtR", "prio": 2, "poly": [(205, 0), (349, 0), (349, 310), (290, 310), (290, 200), (240, 60)]},
    {"name": "bed", "prio": 1, "poly": R(0, 325, 349, 467)},
    {"name": "man", "prio": 5, "fill": True, "poly": MAN2,
     "bones": [("man", None, (200, 420)), ("man.head", "man", (190, 208)), ("man.armL", "man", (100, 204)), ("man.armR", "man", (262, 190))],
     "fields": [{"bone": "man.head", "a": (192, 210), "b": (196, 192), "in": [(118, 130), (228, 130), (228, 200), (198, 216), (160, 214), (118, 192)]},
                {"bone": "man.armL", "a": (104, 206), "b": (64, 190), "in": [(0, 148), (45, 148), (112, 186), (104, 238), (60, 218), (0, 195)]},
                {"bone": "man.armR", "a": (258, 192), "b": (290, 152), "in": [(252, 184), (300, 100), (349, 98), (349, 145), (300, 212), (272, 218)]}]},
]}

RIGS["p03"] = {"default": "shoe", "layers": [{"name": "shoe"}]}

NOW = [(165, 40), (290, 40), (290, 80), (320, 90), (320, 120), (300, 150), (322, 170), (305, 228), (312, 262), (245, 264), (232, 215), (215, 240), (180, 290), (172, 342), (128, 342), (132, 292), (168, 250), (185, 215), (192, 180), (168, 172), (168, 108), (205, 92)]
RIGS["p04"] = {"default": "past", "soft": [R(0, 130, 150, 420)], "layers": [
    {"name": "past"},
    {"name": "now", "prio": 3, "fill": True, "poly": NOW,
     "bones": [("now", None, (228, 200)), ("now.head", "now", (258, 96)), ("now.armF", "now", (265, 105)), ("now.armB", "now", (217, 108)), ("now.legF", "now", (240, 186)), ("now.legB", "now", (222, 205))],
     "fields": [{"bone": "now.head", "a": (258, 99), "b": (260, 88), "in": [(232, 42), (288, 42), (288, 92), (262, 101), (238, 94)]},
                {"bone": "now.armF", "a": (266, 108), "b": (278, 128), "in": [(258, 99), (275, 98), (288, 122), (296, 90), (320, 90), (314, 116), (298, 150), (278, 150)]},
                {"bone": "now.armB", "a": (215, 110), "b": (198, 113), "in": [(222, 98), (222, 126), (198, 130), (197, 168), (168, 172), (170, 108), (200, 95)]},
                {"bone": "now.legF", "a": (245, 186), "b": (270, 179), "in": [(238, 166), (300, 150), (322, 172), (304, 226), (312, 262), (245, 264), (262, 216), (240, 202)]},
                {"bone": "now.legB", "a": (216, 212), "b": (200, 236), "in": [(190, 200), (236, 206), (216, 238), (178, 292), (172, 342), (128, 342), (133, 290), (170, 250)]}]},
]}

RIGS["p05"] = {"default": "body", "layers": [
    {"name": "body"},
    {"name": "lens", "prio": 3, "poly": C(262, 247, 86)},
]}

RIGS["p06"] = {"default": "dad", "layers": [
    {"name": "dad", "fill": True},
    {"name": "girl", "prio": 3, "fill": True, "poly": [(112, 0), (349, 0), (349, 318), (268, 318), (258, 238), (236, 205), (246, 150), (238, 96), (204, 92), (165, 168), (118, 150)],
     "bones": [("girl", None, (215, 120)), ("girl.pony", "girl", (246, 48))],
     "fields": [{"bone": "girl.pony", "a": (248, 50), "b": (272, 36), "in": [(238, 0), (312, 0), (312, 82), (262, 76), (244, 54)]}]},
    {"name": "arms", "prio": 5, "fill": True, "poly": [(152, 258), (166, 172), (198, 96), (240, 96), (250, 150), (236, 216), (216, 268)],
     "bones": [("arms", None, (180, 250)), ("arms.tip", "arms", (215, 130))],
     "fields": [{"bone": "arms.tip", "a": (178, 246), "b": (208, 160)}]},
]}

RIGS["p07"] = {"default": "rest", "layers": [
    {"name": "rest"},
    {"name": "mat", "prio": 2, "poly": R(0, 88, 132, 178)}, {"name": "shoe", "prio": 2, "poly": R(0, 200, 132, 282)}, {"name": "cam", "prio": 2, "poly": R(0, 292, 132, 405)},
    {"name": "sun", "prio": 2, "poly": R(215, 84, 349, 160)}, {"name": "run", "prio": 2, "poly": R(232, 178, 349, 300)}, {"name": "fam", "prio": 2, "poly": R(222, 288, 349, 422)},
]}

RIGS["p08"] = {"default": "handL", "layers": [
    {"name": "handL", "fill": True}, {"name": "handR", "prio": 2, "fill": True, "poly": R(230, 100, 349, 340)},
]}

RIGS["p09"] = {"default": "rest", "layers": [
    {"name": "rest"},
    {"name": "bag", "prio": 2, "poly": R(30, 170, 126, 292)}, {"name": "man", "prio": 2, "poly": R(204, 138, 342, 300)},
]}
