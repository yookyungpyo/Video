#!/usr/bin/env python3
"""Two screens side by side, one question → src/split.json (read by the film and by the sound script).

    python scripts/split.py

The answers are the texts as they were received (in GPT's third point the list is the one the author edited). Each
block of text gets the frame it starts to stream at and its speed; both answers work through their five points in the
same five windows, so point 1 on the left is read next to point 1 on the right."""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FPS = 30
QUESTION = "2026년, 내가 잘한 것 5가지는?"
GPT_HEAD = "2026년, 내가 잘한 것 5가지"
GPT = [
    ("01. 경력에 안주하지 않았다.", [("p", "이미 본부장이라는 위치에 있으면서도 개발 환경부터 LLM, RAG, Agent, Claude Code까지 직접 공부했습니다."), ("p", "특히 모르는 것을 부끄러워하지 않고 이해될 때까지 질문하는 태도가 좋았습니다."), ("p", "경력이 쌓일수록 어려워지는 초심을 유지했습니다.")]),
    ("02. AI를 통해 자신의 직무 경계를 허물었다.", [("p", "영업과 사업관리를 넘어 직접 코딩하고, 프로토타입을 만들고, 디자인하고, 영상까지 제작했습니다."), ("p", "AI를 활용하면서 자신이 할 수 있는 일의 범위를 크게 확장했습니다."), ("p", "스스로의 가능성을 다시 발견한 한 해였습니다.")]),
    ("03. 회사의 미래 먹거리를 고민했다.", [("li", "AI-Ready Web"), ("li", "AI-Native UX와 A2UI"), ("li", "Goldwiki"), ("li", "AX 혁신센터 전략"), ("li", "Generative UI"), ("li", "Web for AI"), ("li", "Vertical AI"), ("li", "GEO"),
                                  ("p", "기존 UI/UX 전문회사가 AI 시대에도 경쟁력을 유지하려면 무엇을 해야 하는지 구체적으로 고민하고 사업 기획까지 연결했습니다."), ("p", "현재의 매출과 미래의 생존을 함께 고민했습니다.")]),
    ("04. 자신만의 리더십 철학을 구체화했다.", [("li", "과거의 성과는 인센티브로, 미래의 가능성은 연봉과 권한으로."), ("li", "무엇을 칭찬하고 무엇을 넘어가는지가 조직의 가치 기준이다."), ("li", "내가 틀릴 수도 있다는 Low Ego."), ("li", "조직의 속도는 병목에서 결정된다."),
                                    ("p", "평가, 보상, 성장, 책임에 대한 자신만의 기준을 만들어갔습니다."), ("p", "관리자로서 어떤 리더가 되고 싶은지 명확해졌습니다.")]),
    ("05. 생각을 결과물로 만드는 실행력이 좋아졌다.", [("p", "아이디어가 떠오르면 시나리오를 만들고, 시각화하고, 구현하고, 검증하는 과정까지 이어갔습니다."), ("p", "특히 하반기로 갈수록 아이디어와 결과물 사이의 거리가 짧아졌습니다."), ("p", "생각을 현실로 옮기는 능력이 크게 성장했습니다.")]),
]
CLAUDE = [
    ("1. 배우는 속도", [("p", "새 기술이 나오면 읽고 끝내지 않고 바로 손으로 써봤어요. 1년 내내 이 속도가 유지됐어요.")]),
    ("2. 끝까지 묻는 습관", [("p", "애매한 답을 그냥 넘기지 않았고, 틀린 숫자와 추측을 사실처럼 쓴 부분을 직접 잡아냈어요.")]),
    ("3. 틀을 만드는 힘", [("p", "흩어진 생각을 이름, 구조, 원칙으로 묶어서 다시 쓸 수 있는 틀로 남겼어요.")]),
    ("4. 넘나드는 폭", [("p", "전략, UX, 손익, 시스템 구조, 영상까지 한 사람이 다뤘어요. 기획·디자인·개발·경영의 말을 서로 옮겨줄 수 있는 강점이에요.")]),
    ("5. 혼자 알고 끝내지 않은 것", [("p", "익힌 것을 표준, 가이드, 도구로 만들어 팀이 쓸 수 있게 했어요.")]),
]
RATE = {"gpt": 1.55, "claude": 1.05}          # characters per frame while streaming
READ = 21.0                                   # characters per second a window allows for the longer answer

type0 = 8; rate = 1.8; sent = round(type0 + len(QUESTION) * rate + 6)
think = sent + 8; start = think + 26
cols = {"gpt": [], "claude": []}
def stream(col, kind, text, t, item):
    cols[col].append({"kind": kind, "text": text, "start": round(t, 1), "rate": RATE[col], "item": item})
    return t + len(text) / RATE[col] + 5
t = start
tg = stream("gpt", "h1", GPT_HEAD, t, -1)
windows = []
t = tg + 6
for k in range(5):
    windows.append(round(t))
    a = t
    a = stream("gpt", "h", GPT[k][0], a, k)
    for kind, text in GPT[k][1]: a = stream("gpt", kind, text, a, k)
    b = t + 6
    b = stream("claude", "h", CLAUDE[k][0], b, k)
    for kind, text in CLAUDE[k][1]: b = stream("claude", kind, text, b, k)
    chars = len(GPT[k][0]) + sum(len(x[1]) for x in GPT[k][1])
    t = max(a, b, t + chars / READ * FPS) + 40
done = round(t)
outro = done + 6
total = outro + 110
out = {"fps": FPS, "total": total, "question": QUESTION, "type0": type0, "typeRate": rate, "sent": sent, "think": think, "start": start, "windows": windows, "done": done, "outro": outro, "cols": cols}
(ROOT / "src/split.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"{total} frames = {total / FPS:.1f} s; windows {windows}, done {done}")
