"""Advance widths of the characters the film sets, for both weights of Pretendard → src/type/metrics.json.
The captions are laid out word by word in code (each word is animated on its own), so the film has to know how wide they are.

    python scripts/metrics.py        # needs fonttools and brotli
"""
import json
from pathlib import Path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
TEXT = "기업은 매트리스를 판다. 고객은 개운한 아침을 산다. 기업은 운동화를 판다. 고객은 어제보다 나아진 자신을 산다. 기업은 카메라를 판다. 고객은 다시 돌아오지 않을 순간을 산다. 기업이 파는 것과 고객이 사는 것은 다르다. 그 사이를 연결하는 일. 그것이 마케팅이다."
out = {}
for weight, name in ((700, "Pretendard-Bold.woff2"), (800, "Pretendard-ExtraBold.woff2")):
    f = TTFont(ROOT / "public/fonts" / name)
    cmap, hmtx, upm = f.getBestCmap(), f["hmtx"], f["head"].unitsPerEm
    os2 = f["OS/2"]
    out[str(weight)] = {"cap": round(getattr(os2, "sCapHeight", 0) / upm, 4), "adv": {ch: round(hmtx[cmap[ord(ch)]][0] / upm, 4) for ch in sorted(set(TEXT)) if ord(ch) in cmap}}
    missing = [ch for ch in set(TEXT) if ord(ch) not in cmap]
    print(weight, "cap", out[str(weight)]["cap"], "missing", missing)
(ROOT / "src/type").mkdir(parents=True, exist_ok=True)
(ROOT / "src/type/metrics.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
print("→ src/type/metrics.json")
