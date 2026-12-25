"""Which strokes of a panel belong to which thing.

GROUPS[panel] is an ordered list of (name, polygon); a stroke goes to the first polygon that holds most of its points,
everything left over is "rest" (the lettering, the robot and the result cards of the storyboard: those are rebuilt as
vectors because they have to move).  Coordinates are panel pixels — the grid of output/trace/pNN.png.
EXTRA_CUTS splits strokes where they cross a line, EXTRA_STROKES adds hand-drawn lines,
FILLS lists the groups that get a white body under their lines (so things can pass behind them).
"""
R = lambda x0, y0, x1, y1: [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
LAP = lambda x0, x1, top, bot: [(x0 + 30, top - 8), (x1 + 6, top - 8), (x1 + 6, bot + 4), (x0 - 8, bot + 4), (x0 - 8, bot - 20), (x0 + 12, bot - 44)]

GROUPS = {
    "p02": [
        ("rays", R(50, 10, 145, 95)),
        ("laptop", LAP(204, 356, 162, 258)),
        ("man", R(0, 55, 224, 262)),
    ],
    "p03": [
        ("sweat", R(70, 18, 146, 124)),
        ("legs", [(30, 170), (100, 166), (157, 174), (157, 160), (300, 160), (300, 262), (30, 262)]),
        ("man", [(30, 35), (204, 35), (207, 95), (247, 100), (247, 152), (222, 154), (205, 262), (30, 262)]),
    ],
    "p04": [
        ("laptop", LAP(190, 342, 172, 256)),
        ("man", R(30, 45, 214, 258)),
    ],
    "p05": [
        ("rays", R(8, 15, 62, 55)),
        ("man", R(0, 35, 192, 240)),
    ],
    "p06": [
        ("scribble", R(196, 8, 272, 88)),
        ("gear", R(298, 52, 366, 114)),
        ("man", R(30, 60, 212, 232)),
    ],
    "p07": [
        ("f_tl", R(104, 14, 178, 96)), ("f_tr", R(212, 12, 288, 96)),
        ("f_bl", R(104, 114, 182, 202)), ("f_br", R(216, 116, 294, 200)),
    ],
    "p08": [
        ("rays", R(148, 2, 252, 44)),
        ("laptop", [(121, 158.5), (254, 158.5), (252, 164), (232, 244), (96, 244)]),
        ("manL", [(0, 22), (152, 22), (152, 158), (119, 160), (97, 244), (0, 244)]),
        ("manR", [(182, 38), (336, 38), (336, 244), (233, 244), (253, 161), (182, 161)]),
    ],
    "p09": [
        ("man", [(0, 70), (70, 22), (120, 4), (262, 4), (277, 60), (278, 112), (266, 165), (242, 218), (100, 254), (0, 254)]),
    ],
}
EXTRA_CUTS = {"p03": [((85, 160), (125, 168)), ((157, 160), (157, 184))], "p09": [((262, 113), (284, 119))]}
EXTRA_STROKES = {}
FILLS = {"p02": ["man", "laptop"], "p03": ["man"], "p04": ["man", "laptop"], "p05": ["man"], "p06": ["man"],
         "p07": ["f_tl", "f_tr", "f_bl", "f_br"], "p08": ["manL", "manR", "laptop"], "p09": ["man"]}
FILL_CLOSE = {
    "p02": {"man": [[(18, 259), (204, 259)], [(218, 208), (204, 259)]]},
    "p03": {"man": [[(103, 164), (120, 164)]]},
    "p04": {"man": [[(36, 251), (192, 251)], [(207, 205), (192, 251)]]},
    "p08": {"manL": [[(0, 150), (0, 241), (98, 241), (120, 161), (146, 160)]], "manR": [[(196, 160), (252, 162), (232, 241), (330, 241)]]},
    "p09": {"man": [[(60, 247), (232, 247), (231, 183)], [(268, 100), (273, 108), (277, 122)], [(88, 236), (92, 249)], [(48, 170), (56, 164)], [(90, 150), (96, 146)], [(130, 128), (143, 120)], [(190, 151), (199, 135)], [(196, 138), (206, 133)]]},
}
USED = ["p02", "p03", "p04", "p05", "p06", "p07", "p08", "p09"]
