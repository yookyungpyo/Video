"""Layers and bones of the ten storyboard panels (coordinates: panel pixels, the grid of output/trace/pNN.png; a panel is about 330 × 465).

RIGS[panel] = {
  "default": name of the layer that takes every line nobody claims,
  "layers": back-to-front list of {"name", "poly": polygon(s) that claim lines, "prio": claim order, "fill": True → a white
      body under the lines, "close": extra lines that only close that body, "bones": [(name, parent, pivot)],
      "fields": [{"bone", "a", "b": the share of that bone ramps from 0 at a to 1 at b, "in": only inside this polygon,
                  "near": (centre, r0, r1): full within r0, none beyond r1}]},
  "extend": lines the panel edge cut carry on past it (the 9:16 frame is wider than a panel) }
"""
R = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
EXT = {"extend": {"left": 42, "right": 42, "bottom": 14}, "extend_layers": "*", "straight": True}
RIGS = {}

# p01 · the face, looking up
RIGS["p01"] = {**EXT, "default": "man", "layers": [
    {"name": "lines", "prio": 3, "poly": R(250, 285, 327, 352)},
    {"name": "man", "bones": [("man", None, (150, 400)), ("man.head", "man", (155, 300))],
     "fields": [{"bone": "man.head", "a": (155, 325), "b": (155, 248)}]},
]}

# p02 · reports: typing, papers fly, the stack
RIGS["p02"] = {**EXT, "extend": {"right": 42, "bottom": 14}, "default": "man", "layers": [   # the left edge is outside the frame in this scene
    {"name": "desk", "prio": 2, "poly": R(140, 362, 331, 390)},
    {"name": "stack", "prio": 2, "poly": [(0, 340), (36, 334), (86, 345), (122, 351), (140, 356), (140, 404), (0, 404)]},
    {"name": "laptop", "prio": 2, "poly": [(225, 236), (326, 230), (326, 362), (138, 362), (138, 350), (188, 350), (205, 300)]},
    {"name": "paper1", "prio": 3, "poly": R(215, 55, 302, 125)},
    {"name": "paper2", "prio": 3, "poly": R(183, 135, 285, 202)},
    {"name": "lines", "prio": 3, "poly": R(155, 222, 212, 280)},
    {"name": "man", "bones": [("man", None, (40, 330)), ("man.head", "man", (70, 212)), ("man.hand", "man", (150, 325))],
     "fields": [{"bone": "man.head", "a": (60, 226), "b": (76, 204), "in": [(50, 105), (172, 105), (172, 232), (110, 240), (78, 238), (40, 212), (50, 180)]},
                {"bone": "man.hand", "near": ((172, 330), 22, 60)}]},
]}

# p03 · design: the canvas, the stylus
RIGS["p03"] = {**EXT, "default": "man", "layers": [
    {"name": "screen", "prio": 2, "poly": [[(160, 118), (331, 118), (331, 200), (320, 200), (322, 170), (178, 186), (160, 196)], [(126, 312), (166, 158), (180, 162), (142, 316)],
                                           [(198, 336), (310, 348), (322, 172), (331, 172), (331, 366), (198, 366)]]},
    {"name": "ui", "prio": 3, "poly": [R(160, 190, 204, 272), [(206, 186), (321, 177), (308, 296), (232, 290), (196, 262)], R(228, 300, 305, 345), R(128, 298, 172, 336)]},
    {"name": "man", "bones": [("man", None, (60, 400)), ("man.head", "man", (55, 245)), ("man.hand", "man", (185, 330))],
     "fields": [{"bone": "man.head", "a": (48, 262), "b": (60, 238), "in": [(20, 135), (142, 135), (142, 235), (110, 262), (60, 270), (20, 245)]},
                {"bone": "man.hand", "near": ((200, 290), 40, 72)}]},
]}

# p04 · programs: the code window, the laptop
RIGS["p04"] = {**EXT, "default": "man", "layers": [
    {"name": "desk", "prio": 2, "poly": R(145, 396, 331, 412)},
    {"name": "win", "prio": 1, "poly": [(148, 60), (331, 60), (331, 272), (238, 276), (236, 308), (148, 308)]},
    {"name": "code", "prio": 3, "poly": [(186, 140), (300, 140), (300, 280), (165, 280)]},
    {"name": "laptop", "prio": 2, "poly": [(230, 276), (331, 270), (331, 396), (156, 396), (156, 383), (206, 383), (206, 362)]},
    {"name": "man", "bones": [("man", None, (60, 400)), ("man.head", "man", (65, 250)), ("man.hand", "man", (160, 365))],
     "fields": [{"bone": "man.head", "a": (60, 268), "b": (72, 240), "in": [(45, 150), (165, 150), (165, 245), (125, 270), (70, 275), (40, 250)]},
                {"bone": "man.hand", "near": ((190, 365), 26, 58)}]},
]}

# p05 · leaning back: is that all?
RIGS["p05"] = {**EXT, "default": "man", "layers": [
    {"name": "q", "prio": 2, "poly": R(145, 5, 305, 228)},
    {"name": "ticks", "prio": 3, "poly": R(105, 145, 163, 195)},
    {"name": "man", "bones": [("man", None, (120, 400)), ("man.head", "man", (120, 305))],
     "fields": [{"bone": "man.head", "a": (112, 304), "b": (106, 284), "in": [(25, 195), (165, 195), (168, 262), (150, 285), (128, 308), (100, 302), (62, 300), (25, 290)]}]},
]}

# p06 · it used to take a hundred people
RIGS["p06"] = {**EXT, "default": "crowd", "layers": [
    {"name": "bld", "prio": 2, "poly": R(55, 55, 278, 160)},
    {"name": "crowd"},
    {"name": "front", "prio": 3, "fill": True, "poly": [(58, 240), (172, 240), (172, 345), (240, 400), (240, 465), (0, 465), (0, 400), (70, 345)],
     "bones": [("front", None, (118, 420)), ("front.head", "front", (118, 350))],
     "fields": [{"bone": "front.head", "a": (118, 358), "b": (118, 340), "in": [(55, 235), (175, 235), (175, 345), (150, 362), (85, 362), (55, 330)]}]},
]}

# p07 · one person and an AI
RIGS["p07"] = {**EXT, "default": "man", "layers": [
    {"name": "desk", "prio": 2, "poly": R(15, 370, 275, 392)},
    {"name": "ticks", "prio": 4, "poly": R(180, 95, 262, 140)},
    {"name": "robot", "prio": 3, "poly": [(160, 150), (331, 150), (331, 362), (240, 362), (226, 345), (244, 272), (190, 272), (186, 258), (160, 252)],
     "bones": [("robot", None, (260, 330)), ("robot.head", "robot", (228, 256))],
     "fields": [{"bone": "robot.head", "a": (228, 262), "b": (228, 250), "in": R(160, 150, 314, 262)}]},
    {"name": "laptop", "prio": 2, "poly": [(118, 268), (240, 266), (240, 285), (216, 368), (52, 368), (52, 355), (90, 355)]},
    {"name": "man", "bones": [("man", None, (40, 330)), ("man.head", "man", (55, 210)), ("man.hand", "man", (20, 350))],
     "fields": [{"bone": "man.head", "a": (50, 225), "b": (65, 200), "in": [(40, 105), (158, 105), (158, 215), (110, 232), (60, 238), (30, 212), (42, 180)]},
                {"bone": "man.hand", "near": ((60, 350), 30, 60)}]},
]}

# p08 · the hill, and the mountain behind it
RIGS["p08"] = {**EXT, "default": "ground", "layers": [
    {"name": "mtn", "prio": 2, "poly": [(15, 240), (130, 138), (225, 72), (262, 72), (331, 128), (331, 150), (300, 138), (262, 108), (228, 112), (165, 165), (40, 245)]},
    {"name": "flag", "prio": 4, "poly": R(232, 28, 292, 86), "bones": [("flag", None, (243, 60)), ("flag.tip", "flag", (243, 50))],
     "fields": [{"bone": "flag.tip", "a": (244, 50), "b": (285, 50), "in": R(244, 30, 292, 74)}]},
    {"name": "path", "prio": 2, "poly": R(198, 140, 331, 265)},
    {"name": "ground"},
    {"name": "hiker", "prio": 3, "fill": True, "poly": [(45, 188), (140, 188), (140, 240), (188, 262), (188, 300), (190, 370), (150, 378), (100, 432), (40, 432), (35, 300)],
     "bones": [("hiker", None, (100, 420)), ("hiker.head", "hiker", (115, 234))],
     "fields": [{"bone": "hiker.head", "a": (115, 240), "b": (115, 228), "in": R(92, 188, 140, 238)}]},
]}

# p09 · the world
RIGS["p09"] = {**EXT, "default": "hill", "layers": [
    {"name": "arc", "prio": 4, "poly": [(0, 178), (0, 150), (60, 100), (130, 72), (250, 56), (331, 64), (331, 84), (250, 76), (140, 92), (70, 118), (8, 178)]},
    {"name": "land", "prio": 2, "poly": R(5, 82, 331, 268)},
    {"name": "hill"},
    {"name": "hiker", "prio": 3, "fill": True, "poly": [(88, 230), (178, 230), (178, 408), (160, 410), (105, 410), (88, 340)]},
]}

# p10 · arms wide
RIGS["p10"] = {**EXT, "default": "hero", "layers": [
    {"name": "sun", "prio": 2, "poly": R(100, 105, 232, 166)},
    {"name": "rays", "prio": 3, "poly": R(60, 30, 300, 122)},
    {"name": "far", "prio": 2, "poly": [R(0, 140, 92, 168), R(272, 145, 326, 168)]},
    {"name": "mid", "prio": 2, "poly": [R(0, 292, 112, 324), R(203, 283, 326, 326)]},
    {"name": "near", "prio": 2, "poly": [R(0, 340, 112, 374), R(208, 340, 326, 376)]},
    {"name": "ground", "prio": 2, "poly": [(25, 465), (70, 436), (114, 428), (200, 410), (252, 404), (296, 428), (326, 438), (326, 465)]},
    {"name": "hero", "fill": True, "close": [[(114, 436), (141, 434), (177, 424), (201, 418)]],
     "bones": [("hero", None, (160, 420)), ("hero.head", "hero", (160, 228)), ("hero.armL", "hero", (138, 234)), ("hero.armR", "hero", (184, 234))],
     "fields": [{"bone": "hero.head", "a": (160, 234), "b": (160, 222), "in": R(136, 180, 184, 236)},
                {"bone": "hero.armL", "a": (140, 236), "b": (108, 232), "in": [(15, 180), (136, 180), (140, 236), (120, 266), (15, 266)]},
                {"bone": "hero.armR", "a": (182, 236), "b": (214, 232), "in": [(186, 180), (312, 180), (312, 270), (196, 270), (182, 236)]}]},
]}
