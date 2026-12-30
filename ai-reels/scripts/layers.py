"""Which part of each storyboard panel is which thing (panel pixels: the grid of work/layers/NN.png; a panel is 291 × 519).

Two ways to take a thing out of a panel:
  "comp": True  — whole pieces. Every connected piece of ink that lies mostly inside the polygon belongs to the layer,
                  complete and untouched: a pupil, a brow, the star, a sheet, a whole figure. Nothing is cut.
  (default)     — a part that is drawn attached to something else (a leg at the hip, a hand at the cuff): everything
                  inside the polygon. The polygon is laid where the cut does not show.
Other keys: "prio" (who wins), "body": "holes" (white inside the layer's own lines; default) | "poly" | polygon(s) | None,
"closed": lines that only close a body where its outline is open, "open": panel edges that close a body, "grow": overlap
with the neighbours in 1/6 px, "noblue"/"noblack", "fillk": black to add, "copy": True (takes the pixels without taking
them away from the others), "screen": (x, y) → the convex shape of the blue screen / lens at that point (a clip path).
LAYERS[panel]["default"] names the layer that keeps the rest; "bleed" repeats the edge columns outwards."""
import math
R = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
def C(cx, cy, rx, ry=None, n=36):
    ry = ry or rx
    return [(cx + rx * math.cos(2 * math.pi * i / n), cy + ry * math.sin(2 * math.pi * i / n)) for i in range(n)]
D = lambda cx, cy, rx, ry: [(cx - rx, cy), (cx, cy - ry), (cx + rx, cy), (cx, cy + ry)]      # a diamond (the star's box)
P = lambda name, poly, prio=5, **kw: {"name": name, "poly": poly, "prio": prio, "comp": True, **kw}   # a whole piece
LAYERS = {}

LAYERS["01"] = {"default": "deco", "layers": [
    P("man", [(20, 335), (60, 262), (232, 262), (270, 335), (291, 400), (291, 519), (0, 519), (0, 400)], 2, open=["bottom"]),
    P("brush", [(28, 150), (60, 62), (104, 28), (128, 34), (120, 92), (45, 162)]),
    P("doc", [(163, 122), (194, 20), (282, 44), (282, 72), (256, 150)]),
    P("clapper", [(8, 220), (84, 186), (94, 204), (102, 218), (108, 270), (30, 290), (10, 242)]),
    P("phone", [(194, 276), (224, 193), (277, 207), (274, 226), (243, 294)]),
    P("star", D(149, 178, 66, 66)),
    P("pupilL", R(124, 304, 143, 324), 9, body=None),
    P("pupilR", R(162, 294, 179, 312), 9, body=None),
]}

LAYERS["02"] = {"default": "deco", "open": ["bottom", "left", "right"], "layers": [
    P("man", R(0, 150, 291, 519), 2),
    P("star", D(190, 118, 74, 70)),
    P("ticks", R(205, 174, 256, 233), 8, body=None),
    P("pupilL", R(92, 249, 110, 267), 9, body=None),
    P("pupilR", R(163, 214, 181, 232), 9, body=None),
    P("browL", R(62, 210, 100, 238), 9, body=None),
    P("browR", R(114, 184, 145, 210), 9, body=None),
]}

LAYERS["03"] = {"default": "deco", "layers": [
    P("lines", R(0, 140, 70, 420), 9, body=None),
    P("ticks", R(130, 62, 190, 100), 9, body=None),
    {"name": "mill", "prio": 1, "poly": [R(0, 419, 291, 496), [(232, 318), (268, 318), (262, 432), (236, 432)]], "fillk": [R(150, 420.5, 226, 425.5), R(150, 430.5, 226, 434)]},
    {"name": "console", "prio": 5, "poly": [(200, 283), (291, 276), (291, 326), (196, 326)]},
    {"name": "upper", "prio": 2, "poly": [(52, 100), (120, 84), (190, 96), (262, 170), (262, 218), (246, 306), (168, 306), (152, 297), (140, 290), (72, 310), (60, 300), (50, 270), (52, 180)],
     "closed": [[(72, 310), (140, 290)]], "grow": 8, "fill": [(68, 297), (140, 285), (160, 300), (156, 326), (112, 338), (72, 330)]},
    {"name": "legB", "prio": 3, "poly": [(0, 304), (40, 310), (66, 304), (68, 313), (98, 334), (100, 340), (88, 358), (70, 366), (30, 372), (0, 372)], "closed": [[(68, 313), (98, 334)]], "grow": 8},
    {"name": "legF", "prio": 4, "poly": [(72, 310), (140, 290), (152, 298), (172, 318), (184, 350), (192, 386), (226, 392), (226, 434), (150, 434), (146, 398), (137, 362), (128, 350), (98, 334), (68, 313)],
     "closed": [[(72, 310), (140, 290)]], "grow": 8},
]}

LAYERS["04"] = {"default": "deco", "open": ["bottom", "left"], "layers": [
    {"name": "man", "prio": 2, "poly": [(0, 236), (100, 236), (150, 262), (170, 300), (172, 362), (276, 362), (276, 476), (60, 480), (60, 519), (0, 519)]},
    {"name": "tile", "prio": 3, "poly": R(176, 292, 291, 360), "body": R(182, 292, 291, 360)},
    {"name": "hands", "prio": 6, "poly": [(60, 396), (120, 384), (186, 420), (186, 452), (120, 460), (76, 442)], "grow": 16},
    P("ticks", R(112, 238, 150, 276), 9, body=None),
]}

LAYERS["05"] = {"default": "set", "open": ["bottom", "left"], "layers": [
    {"name": "set", "body": "holes", "pad_screen": (218, 100, 6), "fill": [(48, 374), (246, 356), (214, 503), (18, 499), (22, 470)]},
    {"name": "screen", "screen": (218, 100)},
    P("ticks", R(116, 20, 156, 66), 9, body=None),
    P("prabbit", [(190, 122), (214, 106), (262, 130), (272, 160), (262, 180), (212, 192), (196, 170)], 8, noblue=True, close=5),
    P("arrow", R(184, 286, 266, 384), 9, body=None),
    P("trabbit", R(76, 374, 186, 488), 8),
    P("tticks", [R(55, 425, 80, 455), R(178, 400, 204, 430)], 9, body=None),
    {"name": "penhand", "prio": 7, "poly": [(41, 305), (50, 294), (60, 298), (84, 346), (96, 357), (102, 392), (104, 422), (92, 424), (72, 412), (40, 414), (22, 400), (18, 372), (22, 352), (40, 343), (56, 346)], "body": "poly", "grow": 8},
]}

LAYERS["06"] = {"default": "deco", "open": ["bottom", "left", "right"], "layers": [
    P("man", [(0, 100), (150, 100), (160, 225), (184, 232), (198, 265), (200, 372), (186, 430), (160, 519), (0, 519)], 2, pad_screen=(143, 337, 4)),
    P("designer", [(160, 100), (291, 100), (291, 519), (160, 519), (186, 430), (200, 372), (198, 265), (184, 232), (160, 225)], 2),
    {"name": "screen", "screen": (143, 337)},
    P("ticks", [R(65, 82, 144, 138), R(154, 230, 180, 256)], 9, body=None),
    P("pupilL", R(62, 206, 81, 227), 9, body=None),
    P("pupilR", R(104, 211, 120, 230), 9, body=None),
    P("mouth", R(50, 244, 93, 296), 9),
]}

LAYERS["07"] = {"default": "body", "open": ["bottom", "left", "right"], "layers": [
    {"name": "body", "body": "holes", "pad_screen": (253, 266, 3), "closed": [[(150, 259), (200, 257.5)]]},
    {"name": "screen", "screen": (253, 266)},
    P("bticks", R(16, 116, 86, 156), 9, body=None),
    P("star", D(48, 204, 48, 50), 9),
    P("sparks", [R(6, 160, 28, 186), R(9, 230, 32, 255)], 9, body=None),
    {"name": "head", "prio": 3, "poly": [(78, 98), (282, 98), (282, 205), (236, 212), (226, 216), (214, 240), (200, 257.5), (150, 259), (138, 262), (110, 264), (84, 250)], "closed": [[(150, 259), (200, 257.5)]], "grow": 6},
]}

LAYERS["08"] = {"default": "face", "open": ["bottom", "left", "right"], "layers": [
    {"name": "face", "body": "holes"},
    {"name": "lensL", "screen": (105, 226)},
    {"name": "lensR", "screen": (180, 292)},
    P("browL", R(32, 124, 94, 162), 9, body=None),
    P("browR", R(190, 126, 256, 160), 9, body=None),
    P("mouth", R(112, 364, 168, 462), 9, body=None),
    P("ticks", [R(36, 16, 98, 76), [(192, 20), (272, 20), (272, 96), (240, 80), (192, 70)]], 9, body=None),
]}

LAYERS["09"] = {"default": "ring", "layers": [
    {"name": "desk", "prio": 3, "poly": [(84, 160), (216, 160), (222, 205), (232, 238), (238, 290), (232, 328), (222, 343), (132, 366), (118, 350), (82, 338), (74, 300), (74, 222), (84, 200)], "close": 5,
     "fill": [(86, 228), (100, 222), (150, 250), (205, 236), (228, 228), (234, 284), (131, 328), (76, 284)]},
    P("star", D(200, 199, 29, 30), 9),
    P("sparks", R(162, 170, 188, 196), 9, body=None),
    {"name": "pile", "prio": 4, "poly": [(100, 402), (113, 360), (172, 360), (186, 402), (186, 519), (100, 519)], "body": "poly"},
]}

LAYERS["10"] = {"default": "wall", "bleed": {"left": 150, "right": 80}, "rows": (4, 26, 28, 428), "layers": [
    {"name": "leaf", "prio": 4, "poly": [(211, 80), (284, 34), (291, 34), (291, 418), (284, 418), (211, 388)]},
    P("rays", R(76, 76, 212, 200), 6, body=None),
    P("squig", R(150, 240, 212, 316), 6, body=None),
    P("star", D(138, 143, 31, 32), 8),
    P("rabbit", R(136, 165, 204, 232), 8, close=5),
    P("doc", [(138, 456), (172, 410), (244, 430), (216, 496)], 8),
    P("tick", R(92, 444, 124, 474), 8, body=None),
    {"name": "man", "prio": 6, "poly": [(56, 214), (66, 208), (90, 205), (114, 211), (132, 230), (140, 250), (146, 262), (142, 280), (130, 290), (118, 296), (132, 304), (140, 328), (146, 338), (160, 338), (168, 350), (168, 400), (173, 418), (170, 442), (118, 446), (110, 414), (100, 402), (96, 440), (92, 480), (88, 512), (30, 514), (30, 484), (36, 430), (36, 392), (40, 340), (46, 304), (56, 296), (52, 285), (42, 278), (37, 262), (40, 248), (49, 244), (50, 228)],
     "close": 10, "fill": [[(114, 344), (132, 342), (135, 372), (128, 391), (118, 389)], [(126, 352), (138, 348), (156, 350), (158, 362), (150, 400), (130, 400), (126, 372)]]},
]}
