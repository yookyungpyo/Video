"""Advance widths of the characters the film sets, for both weights of Pretendard → src/type/metrics.json.
The captions are laid out word by word in code (each word is animated on its own), so the film has to know how wide they are.

    python scripts/metrics.py        # needs fonttools and brotli
"""
import json
from pathlib import Path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
TEXT = "우리는 참 똑똑하다. 시작도 하기 전에 뭐가 문제일지 알고. 어디서 막힐지도 알고. 왜 실패할지도 안다. 심지어 해본 사람보다 더 잘 안다. 근데 참 이상하다. 그렇게 똑똑한데, 해본 게 없다. 안 되는 이유 말고, 그냥 좀 해보자!!!"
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
