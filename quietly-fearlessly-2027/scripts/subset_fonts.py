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
TEXT = (
    "2027년이 다가온다. 요란한 다짐은 하지 않는다. 굳이 증명하려 하지 않는다. 나 자신과의 약속을 지킨다. "
    "조용하게. 그러나 담대하게. 2027년, 나는 준비됐다. "
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789 .,·—-’'×:/"
)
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
