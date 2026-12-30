"""Advance widths of the characters the film sets, for both weights of Pretendard → src/type/metrics.json.
The captions are laid out word by word in code (each word is animated on its own), so the film has to know how wide they are.

    python scripts/metrics.py        # needs fonttools and brotli
"""
import json
from pathlib import Path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
TEXT = "AI가 못하는 일이 점점 없어진다. 그런데 이상하다. 내가 못하는 일은 여전히 그대로다. 나도 매일 AI를 쓴다. 기획서도 더 빨리 쓰고, 자료도 더 빨리 찾는다. 그런데 디자이너인 내 친구는 자기가 그린 캐릭터로 게임을 만들어 왔다. “야, 너 코딩 못하잖아?” “응. 그래서 AI 썼는데?” 그 순간 깨달았다. 나는 AI한테도 내가 할 줄 아는 일만 시키고 있었다. AI가 못하는 일은 점점 줄어드는데, 당신이 못하는 일도 줄어들고 있는가?"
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
