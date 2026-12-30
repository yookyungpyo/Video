"""Which part of each storyboard panel is which thing (panel pixels: the grid of work/layers/NN.png; a panel is 291 × 519).

LAYERS[panel] = {"default": name of the layer that keeps what nobody claims, "bleed": edge columns repeated outwards,
  "layers": back-to-front list of {"name", "poly": polygon(s) that cut the layer out of the panel, "prio": who wins where
  polygons overlap, "body": "holes" (white inside the layer's own lines, the default) | "poly" | polygon(s) | None,
  "open": panel edges that close a body, "noblue"/"noblack": leave that colour out, "fillk": black to add (what another
  layer covered in the drawing)}}"""
import math
R = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def C(cx, cy, rx, ry=None, n=36):
    ry = ry or rx
    return [(cx + rx * math.cos(2 * math.pi * i / n), cy + ry * math.sin(2 * math.pi * i / n)) for i in range(n)]
D = lambda cx, cy, rx, ry: [(cx - rx, cy), (cx, cy - ry), (cx + rx, cy), (cx, cy + ry)]      # a diamond (the star's box)
LAYERS = {}

LAYERS["01"] = {"default": "deco", "layers": [
    {"name": "deco"},
    {"name": "body", "prio": 1, "poly": R(0, 396, 291, 519), "open": ["bottom"]},
    {"name": "brush", "prio": 3, "poly": [(28, 150), (60, 62), (104, 28), (128, 34), (120, 92), (45, 162)]},
    {"name": "doc", "prio": 3, "poly": [(163, 122), (194, 20), (282, 44), (282, 72), (256, 150)]},
    {"name": "clapper", "prio": 3, "poly": [(8, 220), (84, 186), (94, 204), (102, 218), (108, 270), (30, 290), (10, 242)]},
    {"name": "phone", "prio": 3, "poly": [(194, 276), (224, 193), (277, 207), (274, 226), (243, 294)]},
    {"name": "star", "prio": 4, "poly": D(149, 178, 66, 66)},
    {"name": "sparks", "prio": 5, "poly": [R(86, 110, 124, 152), R(70, 144, 97, 174), R(186, 140, 210, 164)]},
    {"name": "head", "prio": 4, "poly": [(56, 342), (74, 300), (108, 272), (150, 266), (192, 276), (216, 300), (230, 340), (230, 388), (206, 402), (190, 414), (160, 422), (120, 420), (84, 402), (56, 388)]},
    {"name": "pupilL", "prio": 9, "poly": R(124, 304, 143, 324), "body": None},
    {"name": "pupilR", "prio": 9, "poly": R(162, 294, 179, 312), "body": None},
    {"name": "ticks", "prio": 3, "poly": [R(24, 352, 58, 406), R(228, 338, 264, 392)], "body": None},
]}

LAYERS["02"] = {"default": "body", "open": ["bottom", "left", "right"], "layers": [
    {"name": "body", "fillk": [(104, 394), (172, 402), (172, 519), (96, 519)]},
    {"name": "star", "prio": 4, "poly": D(190, 118, 74, 70)},
    {"name": "sparks", "prio": 5, "poly": [R(208, 22, 250, 60), R(234, 52, 264, 84), R(127, 55, 159, 88), R(95, 80, 126, 111)]},
    {"name": "ticks", "prio": 3, "poly": R(205, 174, 256, 233), "body": None},
    {"name": "head", "prio": 3, "poly": [(0, 296), (6, 240), (36, 190), (88, 158), (142, 158), (184, 182), (204, 228), (206, 296), (194, 346), (170, 356), (140, 372), (108, 382), (60, 366), (0, 350)],
     "body": [C(102, 262, 98) + [], [(0, 290), (30, 290), (30, 350), (0, 350)]]},
    {"name": "pupilL", "prio": 9, "poly": R(92, 249, 110, 267), "body": None},
    {"name": "pupilR", "prio": 9, "poly": R(163, 214, 181, 232), "body": None},
    {"name": "browL", "prio": 9, "poly": R(62, 210, 100, 238), "body": None},
    {"name": "browR", "prio": 9, "poly": R(114, 184, 145, 210), "body": None},
    {"name": "arm", "prio": 7, "poly": [(126, 338), (165, 330), (188, 348), (186, 375), (176, 395), (180, 432), (168, 452), (150, 470), (138, 519), (95, 519), (96, 440), (108, 395), (118, 372)], "open": ["bottom"]},
]}

LAYERS["03"] = {"default": "lines", "layers": [
    {"name": "lines"},
    {"name": "mill", "prio": 1, "poly": [R(0, 414, 291, 496), R(234, 300, 264, 430), R(198, 278, 291, 322)]},
    {"name": "ticks", "prio": 2, "poly": R(130, 62, 190, 100), "body": None},
    {"name": "legB", "prio": 2, "poly": [(0, 300), (62, 314), (108, 314), (104, 346), (62, 374), (0, 378)]},
    {"name": "torso", "prio": 3, "poly": [(54, 178), (112, 168), (146, 190), (152, 262), (168, 300), (152, 320), (60, 320)]},
    {"name": "legF", "prio": 4, "poly": [(100, 322), (150, 302), (176, 330), (194, 372), (224, 395), (218, 432), (160, 434), (150, 382), (120, 366)]},
    {"name": "papers", "prio": 6, "poly": [(138, 206), (168, 150), (260, 172), (258, 216), (242, 302), (166, 302), (150, 262)]},
    {"name": "head", "prio": 5, "poly": C(116, 141, 56), "body": C(116, 141, 50)},
]}

LAYERS["04"] = {"default": "body", "open": ["bottom", "left"], "layers": [
    {"name": "body"},
    {"name": "deco", "prio": 2, "poly": [R(0, 20, 291, 262), R(140, 262, 291, 290)], "body": None},
    {"name": "star", "prio": 4, "poly": D(62, 74, 48, 48)},
    {"name": "sparks", "prio": 5, "poly": R(8, 26, 42, 70)},
    {"name": "tile", "prio": 3, "poly": R(176, 292, 291, 360), "body": R(182, 292, 289, 360)},
    {"name": "stack", "prio": 2, "poly": [(172, 262), (291, 262), (291, 462), (276, 462), (276, 362), (172, 362)]},
    {"name": "doctop", "prio": 5, "poly": [(174, 272), (198, 196), (282, 204), (280, 256), (264, 278)]},
    {"name": "docfly", "prio": 5, "poly": [(92, 82), (150, 56), (212, 112), (150, 143), (110, 143)]},
    {"name": "laptop", "prio": 4, "poly": [(170, 362), (276, 362), (276, 472), (82, 474), (82, 448), (165, 448)], "body": [(176, 368), (272, 366), (268, 466), (86, 468), (86, 452), (168, 450)]},
    {"name": "hands", "prio": 6, "poly": [(60, 396), (120, 384), (186, 420), (186, 452), (120, 460), (76, 442)]},
    {"name": "head", "prio": 5, "poly": C(64, 305, 66), "body": C(64, 305, 58)},
    {"name": "ticks", "prio": 6, "poly": R(112, 238, 150, 276), "body": None},
]}

LAYERS["05"] = {"default": "designer", "open": ["bottom", "left"], "layers": [
    {"name": "designer"},
    {"name": "ticks", "prio": 3, "poly": R(116, 20, 156, 66), "body": None},
    {"name": "phone", "prio": 3, "poly": R(148, 34, 289, 288), "noblue": True, "body": None},
    {"name": "screen", "prio": 4, "poly": R(161, 52, 275, 270), "body": None},
    {"name": "prabbit", "prio": 6, "poly": [(190, 122), (214, 106), (262, 130), (272, 160), (262, 180), (212, 192), (196, 170)], "noblue": True},
    {"name": "arrow", "prio": 5, "poly": R(184, 286, 266, 384), "body": None},
    {"name": "tablet", "prio": 4, "poly": [(36, 364), (256, 343), (264, 386), (260, 504), (215, 514), (8, 508), (10, 470)], "body": [(46, 372), (250, 352), (254, 500), (212, 508), (14, 502), (18, 470)]},
    {"name": "trabbit", "prio": 6, "poly": R(76, 374, 186, 488)},
    {"name": "tticks", "prio": 6, "poly": [R(55, 425, 80, 455), R(178, 400, 204, 430)], "body": None},
    {"name": "penhand", "prio": 7, "poly": [(18, 342), (44, 332), (40, 300), (58, 294), (102, 396), (102, 422), (86, 422), (72, 402), (30, 410)]},
]}

LAYERS["06"] = {"default": "body", "open": ["bottom", "left", "right"], "layers": [
    {"name": "body"},
    {"name": "ticks", "prio": 3, "poly": [R(65, 82, 144, 138), R(154, 230, 180, 256)], "body": None},
    {"name": "designer", "prio": 3, "poly": [(160, 100), (291, 100), (291, 519), (160, 519), (186, 430), (200, 372), (198, 265), (184, 232), (160, 225)]},
    {"name": "head", "prio": 4, "poly": [(0, 118), (60, 118), (126, 150), (152, 200), (152, 234), (130, 264), (102, 264), (94, 300), (40, 312), (0, 302)], "body": [C(40, 215, 90), R(0, 130, 40, 300)]},
    {"name": "pupilL", "prio": 9, "poly": R(62, 206, 81, 227), "body": None},
    {"name": "pupilR", "prio": 9, "poly": R(104, 211, 120, 230), "body": None},
    {"name": "mouth", "prio": 9, "poly": R(50, 244, 93, 296)},
    {"name": "phone", "prio": 6, "poly": [(108, 256), (196, 268), (198, 330), (196, 408), (172, 418), (90, 404)]},
    {"name": "point", "prio": 5, "poly": [(30, 312), (100, 308), (104, 340), (82, 372), (50, 380), (26, 350)]},
]}

LAYERS["07"] = {"default": "body", "open": ["bottom", "left", "right"], "layers": [
    {"name": "body"},
    {"name": "bticks", "prio": 3, "poly": R(16, 116, 86, 156), "body": None},
    {"name": "star", "prio": 4, "poly": D(48, 204, 48, 50)},
    {"name": "sparks", "prio": 5, "poly": [R(6, 160, 28, 186), R(9, 230, 32, 255)]},
    {"name": "head", "prio": 3, "poly": [(78, 98), (282, 98), (282, 212), (238, 250), (226, 270), (150, 274), (110, 264), (84, 250)]},
    {"name": "phone", "prio": 6, "poly": [(230, 212), (291, 222), (291, 330), (262, 330), (214, 306)]},
]}

LAYERS["08"] = {"default": "face", "open": ["bottom", "left", "right"], "layers": [
    {"name": "face"},
    {"name": "lensL", "prio": 4, "poly": C(57, 270, 79), "body": None},
    {"name": "lensR", "prio": 4, "poly": C(232, 269, 68), "body": None},
    {"name": "browL", "prio": 5, "poly": R(32, 124, 94, 162), "body": None},
    {"name": "browR", "prio": 5, "poly": R(190, 126, 256, 160), "body": None},
    {"name": "mouth", "prio": 5, "poly": R(112, 364, 168, 462), "body": None},
    {"name": "ticks", "prio": 5, "poly": [R(36, 16, 98, 76), [(192, 20), (272, 20), (272, 96), (240, 80), (192, 70)]], "body": None},
]}

LAYERS["09"] = {"default": "ring", "layers": [
    {"name": "ring"},
    {"name": "desk", "prio": 3, "poly": [(84, 160), (216, 160), (222, 205), (232, 238), (238, 290), (232, 328), (222, 343), (132, 366), (118, 350), (82, 338), (74, 300), (74, 222), (84, 200)], "body": "poly"},
    {"name": "star", "prio": 5, "poly": D(200, 199, 29, 30)},
    {"name": "sparks", "prio": 5, "poly": R(162, 170, 188, 196)},
    {"name": "head", "prio": 4, "poly": C(116, 199, 36), "body": C(116, 199, 31)},
    {"name": "pile", "prio": 4, "poly": [(100, 402), (113, 360), (172, 360), (186, 402), (186, 519), (100, 519)], "body": "poly"},
]}

LAYERS["10"] = {"default": "wall", "bleed": {"left": 150, "right": 80}, "layers": [
    {"name": "wall"},
    {"name": "inside", "prio": 2, "poly": R(66, 66, 214, 386), "body": "poly", "noblack": False},
    {"name": "leaf", "prio": 4, "poly": [(212, 80), (284, 34), (291, 34), (291, 418), (284, 418), (212, 388)]},
    {"name": "rays", "prio": 3, "poly": R(100, 76, 212, 196), "body": None},
    {"name": "squig", "prio": 3, "poly": R(150, 240, 212, 316), "body": None},
    {"name": "star", "prio": 5, "poly": D(138, 143, 31, 32)},
    {"name": "rabbit", "prio": 6, "poly": R(136, 165, 204, 232)},
    {"name": "doc", "prio": 5, "poly": [(138, 456), (172, 410), (244, 430), (216, 496)]},
    {"name": "man", "prio": 6, "poly": [(52, 214), (90, 204), (128, 214), (142, 240), (142, 272), (134, 296), (146, 300), (152, 350), (118, 372), (96, 372), (92, 400), (92, 502), (28, 514), (30, 420), (34, 300), (46, 296), (38, 272), (38, 240)]},
    {"name": "leg", "prio": 7, "poly": [(96, 372), (118, 372), (152, 350), (162, 395), (170, 442), (115, 446), (100, 426), (92, 400)]},
    {"name": "tick", "prio": 5, "poly": R(92, 444, 124, 474), "body": None},
]}
