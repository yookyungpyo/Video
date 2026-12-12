#!/usr/bin/env python3
"""Pretendard is large (about 780 KB per weight, all of Hangul). The film uses a few dozen characters of it, so the
weights it needs are cut down to exactly those characters — small files that load at once.

Run from quietly-fearlessly-2027/ after `npm install`:   python scripts/subset_fonts.py     (pip install fonttools brotli)
Change TEXT when the Korean or English copy set in Pretendard changes.
"""
import os

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "node_modules", "pretendard", "dist", "web", "static", "woff2")
TEXT = "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 .,·—-’'×:/"      # the film has no Korean copy any more
for weight in ("Light", "Regular", "Medium", "SemiBold"):
    font = TTFont(os.path.join(SRC, f"Pretendard-{weight}.woff2"))
    opt = subset.Options()
    opt.flavor = "woff2"
    opt.layout_features = ["kern", "liga", "ccmp", "locl"]
    sub = subset.Subsetter(opt)
    sub.populate(text=TEXT)
    sub.subset(font)
    out = os.path.join(ROOT, "public", "fonts", f"Pretendard-{weight}.woff2")
    font.flavor = "woff2"
    font.save(out)
    print(f"Pretendard-{weight}.woff2  {os.path.getsize(out) / 1024:.1f} KB")
