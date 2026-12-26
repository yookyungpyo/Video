"""Letter outlines for the type that is drawn by line (2026, 2027, REDESIGN) → src/art/glyphs.json.

The outlines of Inter Display Bold (a modern grotesque, the nearest free relative of Helvetica Neue Bold; SIL Open Font
License) are flattened to polylines, y pointing down, in units of 1/1000 em.  The film draws them itself, so the numbers
can be drawn on, morphed (6 → 7) and assembled from the lines of the picture.

    python scripts/glyphs.py [path to an .otf/.ttf]
"""
import json, sys
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.recordingPen import DecomposingRecordingPen

ROOT = Path(__file__).resolve().parent.parent
FONT = sys.argv[1] if len(sys.argv) > 1 else "/usr/share/fonts/opentype/inter/InterDisplay-Bold.otf"
CHARS = "0123456789REDSIGN"


def bez(p0, p1, p2, p3, n=14):
    out = []
    for i in range(1, n + 1):
        t = i / n; u = 1 - t
        out.append((u ** 3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t ** 3 * p3[0], u ** 3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t ** 3 * p3[1]))
    return out


def main():
    font = TTFont(FONT); gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font["head"].unitsPerEm; k = 1000 / upm
    out = {"font": font["name"].getDebugName(4), "cap": round(font["OS/2"].sCapHeight * k, 1), "glyphs": {}}
    for ch in CHARS:
        name = cmap[ord(ch)]; pen = DecomposingRecordingPen(gs); gs[name].draw(pen)
        contours, cur = [], []
        for op, args in pen.value:
            if op == "moveTo": cur = [args[0]]
            elif op == "lineTo": cur.append(args[0])
            elif op == "curveTo": cur += bez(cur[-1], *args)
            elif op == "qCurveTo":
                pts = [cur[-1], *args]
                for i in range(1, len(pts) - 1):
                    a = pts[0] if i == 1 else ((pts[i - 1][0] + pts[i][0]) / 2, (pts[i - 1][1] + pts[i][1]) / 2)
                    b = pts[-1] if i == len(pts) - 2 else ((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2)
                    c = pts[i]
                    cur += bez(a, (a[0] + 2 / 3 * (c[0] - a[0]), a[1] + 2 / 3 * (c[1] - a[1])), (b[0] + 2 / 3 * (c[0] - b[0]), b[1] + 2 / 3 * (c[1] - b[1])), b)
            elif op in ("closePath", "endPath"):
                if len(cur) > 2: contours.append([round(v * k * (1 if i % 2 == 0 else -1), 1) for q in cur for i, v in enumerate(q)])
                cur = []
        out["glyphs"][ch] = {"adv": round(gs[name].width * k, 1), "c": contours}
    (ROOT / "src/art/glyphs.json").write_text(json.dumps(out, separators=(",", ":")))
    print(out["font"], "cap", out["cap"], {c: (g["adv"], len(g["c"])) for c, g in out["glyphs"].items()})


if __name__ == "__main__":
    main()
