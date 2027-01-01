#!/usr/bin/env python3
"""The conversation as a schedule → src/chat.json (read by the film and by the sound script).

    python scripts/chat.py

One question, then five rounds: I ask, GPT answers on the left, Claude on the right. Every message gets the frame it
is typed / sent / starts to stream at, and its height in the thread (lines are broken by hand, so heights are known)."""
import json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FPS = 30
# heights (px) — the same numbers style the bubbles in src/Chat.tsx
PAD_T, NAME, TITLE_LH, TB, BODY_LH, PAD_B = 22, 42, 60, 8, 52, 24
ASK_H, DOTS_H, GAP, CHIP_ROW, FINAL_H = 74, 74, 20, 56, 470

G = [
    ("01", ["경력에 안주하지 않았다."], ["본부장이라는 위치에 있으면서도", "개발 환경부터 [직접 공부]했습니다.", "모르는 것을 부끄러워하지 않고", "[이해될 때까지 질문]하는 초심."]),
    ("02", ["AI를 통해 자신의", "직무 경계를 허물었다."], ["영업과 사업관리를 넘어", "직접 [코딩]하고, [프로토타입]을 만들고,", "[디자인]하고, [영상]까지 제작했습니다."]),
    ("03", ["회사의 미래 먹거리를 고민했다."], ["UI/UX 전문회사가 AI 시대에도", "경쟁력을 유지하려면 무엇을 해야 하는지.", "[현재의 매출]과 [미래의 생존]을", "함께 고민했습니다."]),
    ("04", ["자신만의 리더십 철학을", "구체화했다."], ["[평가, 보상, 성장, 책임]에 대한", "자신만의 기준을 만들어갔습니다."]),
    ("05", ["생각을 결과물로 만드는", "실행력이 좋아졌다."], ["아이디어가 떠오르면 시나리오, 시각화,", "구현, 검증까지 이어갔습니다.", "하반기로 갈수록 [아이디어와 결과물]", "[사이의 거리가 짧아졌습니다.]"]),
]
C = [
    ("1", ["배우는 속도"], ["새 기술이 나오면 읽고 끝내지 않고", "[바로 손으로] 써봤어요.", "1년 내내 이 속도가 유지됐어요."]),
    ("2", ["끝까지 묻는 습관"], ["애매한 답을 그냥 넘기지 않았고,", "[틀린 숫자]와 [추측]을 사실처럼 쓴 부분을", "직접 잡아냈어요."]),
    ("3", ["틀을 만드는 힘"], ["흩어진 생각을", "[이름, 구조, 원칙]으로 묶어서", "다시 쓸 수 있는 틀로 남겼어요."]),
    ("4", ["넘나드는 폭"], ["전략, UX, 손익, 시스템 구조, 영상까지", "[한 사람이] 다뤘어요.", "기획·디자인·개발·경영의 말을", "서로 옮겨줄 수 있는 강점이에요."]),
    ("5", ["혼자 알고 끝내지 않은 것"], ["익힌 것을 [표준, 가이드, 도구]로 만들어", "팀이 쓸 수 있게 했어요."]),
]
ASK = ["2026년, 내가 잘한 것 5가지는?", "두 번째는?", "세 번째는?", "네 번째는?", "마지막 다섯 번째는?"]
CHIPS = ["AI-Ready Web", "AI-Native UX와 A2UI", "Goldwiki", "AX 혁신센터 전략", "Generative UI", "Web for AI", "Vertical AI", "GEO"]
QUOTES = [["과거의 성과는 [인센티브]로,", "미래의 가능성은 [연봉과 권한]으로."], ["무엇을 칭찬하고 무엇을 넘어가는지가", "[조직의 가치 기준]이다."], ["내가 틀릴 수도 있다는 [Low Ego.]"], ["조직의 속도는 [병목]에서 결정된다."]]
FINAL = "2026년, 잘했다."
PHOTOS = ["photos/01-summer.jpg", "photos/02-autumn.jpg", "photos/03-late-autumn.jpg", "photos/04-early-winter.jpg", "photos/05-winter.jpg"]

plain = lambda lines: sum(len(re.sub(r"[\\[\\]]", "", l)) for l in lines)
msgs, rounds = [], []
t = 6.0

def ask(text, rate, final=False):
    global t
    type0 = t; t += len(text) * rate + 5; sent = round(t)
    msgs.append({"who": "me", "kind": "final" if final else "ask", "text": text, "type0": round(type0, 1), "rate": rate, "show": sent, "h": FINAL_H if final else ASK_H})
    t = sent + (8 if not final else 0)

def answer(who, num, title, body):
    global t
    dots = round(t); show = dots + 15; n = plain(title) + plain(body); stream = min(34, n / 2.3)
    msgs.append({"who": who, "kind": "answer", "num": num, "title": title, "body": body, "dots": dots, "show": show, "stream": round(stream, 1),
                 "h": PAD_T + NAME + TITLE_LH * len(title) + TB + BODY_LH * len(body) + PAD_B})
    t = show + stream + (34 + 9 * len(body) if who == "gpt" else 42 + 10 * len(body))

for r in range(5):
    rounds.append(round(t) if r else 0)
    ask(ASK[r], 1.8 if r == 0 else 1.5)
    answer("gpt", *G[r])
    if r == 2:                                   # the names of what he thought up: one bubble of chips
        show = round(t); msgs.append({"who": "gpt", "kind": "chips", "chips": CHIPS, "show": show, "h": 20 + 3 * CHIP_ROW + 2 * 10 + 20}); t = show + 8 * 5 + 46
    if r == 3:                                   # his four sentences, sent one after the other
        for q in QUOTES:
            show = round(t); msgs.append({"who": "gpt", "kind": "quote", "body": q, "show": show, "stream": round(plain(q) / 2.6, 1), "h": 20 + BODY_LH * len(q) + 20}); t = show + 38 + 12 * len(q)
    answer("claude", *C[r])
    t += 8
outro = round(t)
ask(FINAL, 2.2, final=True)
total = msgs[-1]["show"] + 126
photos = [{"src": PHOTOS[r], "from": rounds[r], "to": rounds[r + 1] if r < 4 else outro, "season": r} for r in range(5)] + [{"src": PHOTOS[0], "from": outro, "to": total, "season": 4}]
out = {"fps": FPS, "total": total, "outro": outro, "final": msgs[-1]["show"], "rounds": rounds, "gap": GAP, "dotsH": DOTS_H, "messages": msgs, "photos": photos}
(ROOT / "src/chat.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))
print(f"{len(msgs)} messages, {total} frames = {total / FPS:.1f} s; rounds at {rounds}, outro {outro}, final {msgs[-1]['show']}")
