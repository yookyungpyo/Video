#!/usr/bin/env python3
"""Glyph metrics of the display fonts → src/data/metrics.json (in em), so that the layout can place words, letters
and the full stop exactly (lock-ups justified to one width, a word that travels into its place in a sentence).

Run from quietly-fearlessly-2027/:   python scripts/measure_fonts.py     (Python 3 + Pillow)
"""
import json
import os

from PIL import ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EM = 2000


def table(file, chars):
    f = ImageFont.truetype(os.path.join(ROOT, "public", "fonts", file), EM)
    asc, desc = f.getmetrics()
    adv = {c: round(f.getlength(c) / EM, 5) for c in chars}
    box = {}
    for c in chars:
        l, t, r, b = f.getbbox(c, anchor="ls")              # relative to the baseline
        box[c] = [round(v / EM, 5) for v in (l, t, r, b)]
    return {"ascent": asc / EM, "descent": desc / EM, "adv": adv, "ink": box}, f


out = {}
out["anton"], f = table("Anton-Regular.woff2", "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,’' ")
kern = {s: round(f.getlength(s) / EM - sum(out["anton"]["adv"][c] for c in s), 5) for s in ("TO PROVE.", "KEEP MY", "TO MYSELF.", "FEAR", "LY.", "PROVE", "LOUD", "2027", "NO NEED")}
out["anton"]["cap"] = -out["anton"]["ink"]["H"][1]
out["bodoni"], _ = table("BodoniModa-Medium.woff2", "0123456789.,’ Imready")
out["bodoniItalic"], _ = table("BodoniModa-MediumItalic.woff2", "0123456789.,’ Imready")
out["bodoni"]["digit"] = -out["bodoni"]["ink"]["2"][1]
with open(os.path.join(ROOT, "src", "data", "metrics.json"), "w", encoding="utf-8") as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
print("Anton: ascent", out["anton"]["ascent"], "descent", out["anton"]["descent"], "cap height", out["anton"]["cap"])
print("kerning (string − sum of letters, em):", kern)
print("Anton '.':", out["anton"]["adv"]["."], out["anton"]["ink"]["."], " 'O':", out["anton"]["adv"]["O"], out["anton"]["ink"]["O"], " space:", out["anton"]["adv"][" "])
print("Bodoni: ascent", out["bodoni"]["ascent"], "descent", out["bodoni"]["descent"], "digit height", out["bodoni"]["digit"], "adv 2,0,7,.:", [out["bodoni"]["adv"][c] for c in "207."])
