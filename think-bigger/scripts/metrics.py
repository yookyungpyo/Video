"""Advance widths of the characters the film sets, for both weights of Pretendard → src/type/metrics.json.
The captions are laid out word by word in code (each word is animated on its own), so the film has to know how wide they are.

    python scripts/metrics.py        # needs fonttools and brotli
"""
import json
from pathlib import Path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
TEXT = "AI를 쓰면서도 꿈의 크기는 그대로인가? 보고서를 더 빨리 만들고 디자인을 프로그램을 만든다. 그런데 고작 그게 전부인가? 예전에는 100명이 필요했던 일. 이제는 혼자서도 도전해 볼 수 있는 시대다. 10배. 100배. 1,000배. AI는 단순히 시간을 줄이는 도구가 아니다. AI 시대에 가장 먼저 업데이트해야 할 것은 당신의 목표다. THINK BIGGER ×0123456789"
out = {}
for weight, name in ((700, "Pretendard-Bold.woff2"), (800, "Pretendard-ExtraBold.woff2")):
    f = TTFont(ROOT / "public/assets/fonts" / name)
    cmap, hmtx, upm = f.getBestCmap(), f["hmtx"], f["head"].unitsPerEm
    os2 = f["OS/2"]
    out[str(weight)] = {"cap": round(getattr(os2, "sCapHeight", 0) / upm, 4), "adv": {ch: round(hmtx[cmap[ord(ch)]][0] / upm, 4) for ch in sorted(set(TEXT)) if ord(ch) in cmap}}
    missing = [ch for ch in set(TEXT) if ord(ch) not in cmap]
    print(weight, "cap", out[str(weight)]["cap"], "missing", missing)
(ROOT / "src/type").mkdir(parents=True, exist_ok=True)
(ROOT / "src/type/metrics.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print("→ src/type/metrics.json")
